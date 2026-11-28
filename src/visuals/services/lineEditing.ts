import { gridLineInterval, lineId, studyGridAxes, studyGridPitch, type FacePoint, type LineId, type LineOffsets, type StudyGrid, type StudyId, type StudyLinework } from './studies'

export type StudyLineEdits = { offsets: LineOffsets; removed: readonly LineId[] }
export type LineEdits = Partial<Record<StudyId | `${StudyId}:v${number}`, StudyLineEdits>>

export function parseLineEdits(value: unknown): LineEdits {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(Object.entries(value).flatMap(([study, saved]) => {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return []
    const record = saved as Record<string, unknown>
    const offsets = record.offsets && typeof record.offsets === 'object' ? record.offsets : record
    const valid = Object.entries(offsets).filter(([vertex, point]) => /^-?\d+,-?\d+,-?\d+$/.test(vertex)
      && Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))
    const removed = Array.isArray(record.removed)
      ? [...new Set(record.removed.filter((id): id is LineId => typeof id === 'string' && /^\d+:\d+$/.test(id)))] : []
    return [[study, { offsets: Object.fromEntries(valid), removed }]]
  }))
}

export type EditableLine = {
  id: LineId
  element: number
  points: readonly FacePoint[]
  vertices: readonly string[]
}

export type LineEnd = { id: 'start' | 'end'; point: FacePoint; vertex: string }
export type LineSelectionBox = { left: number; top: number; right: number; bottom: number }

export function lineSelectionBox([ax, ay]: FacePoint, [bx, by]: FacePoint): LineSelectionBox {
  return { left: Math.min(ax, bx), top: Math.min(ay, by), right: Math.max(ax, bx), bottom: Math.max(ay, by) }
}

export function lineEnds(line: EditableLine): LineEnd[] {
  const last = line.points.length - 1
  if (line.vertices[0] === line.vertices[last]) return []
  return [
    { id: 'start', point: line.points[0], vertex: line.vertices[0] },
    { id: 'end', point: line.points[last], vertex: line.vertices[last] },
  ]
}

export function editableLines(drawing: StudyLinework): EditableLine[] {
  return drawing.flatMap((stroke, element) => {
    if (stroke.kind !== 'stroke') return []
    const sourceIndex = stroke.elementIndex ?? element
    if (stroke.moveAsPath) return stroke.removedSegments?.has(0) ? [] : [{ id: lineId(sourceIndex, 0), element, points: stroke.points, vertices: stroke.vertices }]
    return stroke.points.slice(1).flatMap((end, index) => stroke.removedSegments?.has(index) ? [] : [{
      id: lineId(sourceIndex, index), element, points: [stroke.points[index], end], vertices: stroke.vertices.slice(index, index + 2),
    }])
  })
}

function insideFace([x, y]: FacePoint, points: readonly FacePoint[]) {
  let inside = false
  for (let i = 0, previous = points.length - 1; i < points.length; previous = i++) {
    const [ax, ay] = points[previous], [bx, by] = points[i]
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside
  }
  return inside
}

function occludingPoints(element: StudyLinework[number]) {
  if (element.kind === 'face' || (element.kind === 'stroke' && element.fill && !element.removedSegments?.has(0))) {
    return element.points
  }
}

function clipToBox(a: FacePoint, b: FacePoint, box: LineSelectionBox): [FacePoint, FacePoint] | undefined {
  let start = 0, end = 1
  for (const [origin, delta, min, max] of [
    [a[0], b[0] - a[0], box.left, box.right],
    [a[1], b[1] - a[1], box.top, box.bottom],
  ]) {
    if (delta === 0) {
      if (origin < min || origin > max) return
      continue
    }
    const entry = (min - origin) / delta, exit = (max - origin) / delta
    start = Math.max(start, Math.min(entry, exit))
    end = Math.min(end, Math.max(entry, exit))
    if (end < start) return
  }
  return [pointAlong(a, b, start), pointAlong(a, b, end)]
}

function pointAlong([ax, ay]: FacePoint, [bx, by]: FacePoint, t: number): FacePoint {
  return [ax + (bx - ax) * t, ay + (by - ay) * t]
}

function hasVisiblePart([a, b]: [FacePoint, FacePoint], faces: readonly (readonly FacePoint[])[]) {
  const covered = (point: FacePoint) => faces.some(face => insideFace(point, face))
  if (!covered(a) || !covered(b)) return true
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const cuts = [0, 1]
  // A connector can emerge between two faces even when both ends are hidden.
  for (const face of faces) {
    for (let i = 0, previous = face.length - 1; i < face.length; previous = i++) {
      const [px, py] = face[previous], [qx, qy] = face[i]
      const sx = qx - px, sy = qy - py
      const divisor = dx * sy - dy * sx
      if (divisor === 0) continue
      const t = ((px - a[0]) * sy - (py - a[1]) * sx) / divisor
      const u = ((px - a[0]) * dy - (py - a[1]) * dx) / divisor
      if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t)
    }
  }
  cuts.sort((left, right) => left - right)
  return cuts.some((cut, i) => i > 0 && cut > cuts[i - 1] && !covered(pointAlong(a, b, (cut + cuts[i - 1]) / 2)))
}

export function linesInSelectionBox(lines: EditableLine[], drawing: StudyLinework, box: LineSelectionBox) {
  const faces = drawing.flatMap((element, index) => {
    const points = occludingPoints(element)
    return points ? [{ points, index }] : []
  })
  const selected: number[] = []
  for (const [index, line] of lines.entries()) {
    const occluders = faces.filter(face => face.index > line.element).map(face => face.points)
    for (let point = 1; point < line.points.length; point++) {
      const segment = clipToBox(line.points[point - 1], line.points[point], box)
      if (!segment || !hasVisiblePart(segment, occluders)) continue
      selected.push(index)
      break
    }
  }
  return selected
}

export function findLineAt(lines: EditableLine[], drawing: StudyLinework, [x, y]: FacePoint, radius: number) {
  let selected = -1, closest = radius * radius
  for (let index = lines.length - 1; index >= 0; index--) {
    const { points, element } = lines[index]
    for (let segment = 1; segment < points.length; segment++) {
      const [ax, ay] = points[segment - 1], [bx, by] = points[segment]
      const dx = bx - ax, dy = by - ay
      const length = dx * dx + dy * dy
      const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length))
      const nearest: FacePoint = [ax + t * dx, ay + t * dy]
      const distance = (x - nearest[0]) ** 2 + (y - nearest[1]) ** 2
      if (distance >= closest) continue
      // The renderer paints later fills over the hidden ends of connectors.
      if (drawing.some((shape, i) => {
        const points = i > element ? occludingPoints(shape) : undefined
        return points !== undefined && insideFace(nearest, points)
      })) continue
      closest = distance
      selected = index
    }
  }
  return selected
}

export function snapLineMove(line: EditableLine, [dx, dy]: FacePoint, grid: StudyGrid, scale: number): FacePoint {
  const [ax, ay] = line.points[0], [bx, by] = line.points[Math.floor(line.points.length / 2)]
  const segment = line.points.length === 2
  const x = (segment ? (ax + bx) / 2 : bx) + dx - grid.x
  const y = (segment ? (ay + by) / 2 : by) + dy - grid.y
  const pitch = studyGridPitch(grid.step)
  const visiblePitch = pitch * gridLineInterval(pitch * scale)
  let correction: FacePoint = [0, 0], shortest = Infinity
  for (const [axisX, axisY] of studyGridAxes) {
    const normalX = -axisY, normalY = axisX
    const distance = x * normalX + y * normalY
    const snap = Math.round(distance / visiblePitch) * visiblePitch - distance
    const move: FacePoint = [snap * normalX, snap * normalY]
    // A straight isometric edge belongs on the parallel guide along its full length.
    if (segment && Math.abs((bx - ax) * normalX + (by - ay) * normalY) < 1e-6) {
      correction = move
      break
    }
    if (Math.abs(snap) < shortest) {
      correction = move
      shortest = Math.abs(snap)
    }
  }
  return [dx + correction[0], dy + correction[1]]
}

export function moveLine(offsets: LineOffsets, line: EditableLine, [dx, dy]: FacePoint, grid: StudyGrid): LineOffsets {
  return moveVertices(offsets, line.vertices, [dx, dy], grid)
}

export function moveLineSelection(offsets: LineOffsets, lines: EditableLine[], delta: FacePoint, grid: StudyGrid, scale: number): LineOffsets {
  const snapped = snapGridIntersection(delta, { x: 0, y: 0, step: grid.step }, scale)
  return moveVertices(offsets, lines.flatMap(line => line.vertices), snapped, grid)
}

export function snapGridIntersection([x, y]: FacePoint, grid: StudyGrid, scale: number): FacePoint {
  const step = grid.step * gridLineInterval(studyGridPitch(grid.step) * scale)
  const pitch = studyGridPitch(step)
  const column = Math.floor((x - grid.x) / pitch)
  // The two neighbouring columns have rows offset by half a step.
  const nearestInColumn = (index: number): FacePoint => {
    const rowOrigin = grid.y + index * step / 2
    return [grid.x + index * pitch, rowOrigin + Math.round((y - rowOrigin) / step) * step]
  }
  const distance = ([px, py]: FacePoint) => (px - x) ** 2 + (py - y) ** 2
  const left = nearestInColumn(column), right = nearestInColumn(column + 1)
  return distance(left) <= distance(right) ? left : right
}

export function moveLineEnd(offsets: LineOffsets, end: LineEnd, [dx, dy]: FacePoint, grid: StudyGrid, scale: number): LineOffsets {
  const [x, y] = end.point
  const [snappedX, snappedY] = snapGridIntersection([x + dx, y + dy], grid, scale)
  return moveVertices(offsets, [end.vertex], [snappedX - x, snappedY - y], grid)
}

function moveVertices(offsets: LineOffsets, vertices: readonly string[], [dx, dy]: FacePoint, grid: StudyGrid): LineOffsets {
  if (Math.hypot(dx, dy) < 1e-6) return offsets
  const next = { ...offsets }
  for (const vertex of new Set(vertices)) {
    const [x, y] = offsets[vertex] ?? [0, 0]
    const offset: FacePoint = [x + dx / grid.step, y + dy / grid.step]
    if (Math.hypot(...offset) < 1e-6) delete next[vertex]
    else next[vertex] = offset
  }
  return next
}
