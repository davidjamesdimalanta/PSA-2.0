/** Coordinates are in the Figma grid's 836 × 600 viewBox. */
export type Point2 = { x: number; y: number }
const slope = 30.1521 / 52.225
const pitchX = 52.225 / 4
const pitchY = 60.3042 / 4

/** Place both endpoints on the nearest quarter-step line in the closest grid direction. */
export function gridOriginSegment(a: Point2, b: Point2): [Point2, Point2] {
  const dx = b.x - a.x, dy = b.y - a.y
  const length = Math.hypot(dx, dy)
  const directions = [{ x: 0, y: 1 }, { x: 1, y: slope }, { x: 1, y: -slope }]
  let direction = directions[0], best = -1
  for (const candidate of directions) {
    const score = length ? Math.abs((dx * candidate.x + dy * candidate.y) / (length * Math.hypot(candidate.x, candidate.y))) : 0
    if (score > best) { best = score; direction = candidate }
  }
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  let anchor: Point2
  if (!direction.x) anchor = { x: Math.round(mid.x / pitchX) * pitchX, y: mid.y }
  else {
    const intercept = Math.round((mid.y - direction.y * mid.x) / pitchY) * pitchY
    const delta = (mid.y - direction.y * mid.x - intercept) / (1 + direction.y * direction.y)
    anchor = { x: mid.x + direction.y * delta, y: mid.y - delta }
  }
  const denominator = direction.x * direction.x + direction.y * direction.y
  const project = (point: Point2): Point2 => {
    const distance = ((point.x - anchor.x) * direction.x + (point.y - anchor.y) * direction.y) / denominator
    return { x: anchor.x + direction.x * distance, y: anchor.y + direction.y * distance }
  }
  return [project(a), project(b)]
}

export type GridStroke = { key: string; from: Point2; to: Point2 }
/** Split each guide at its midpoint so ink grows inward and retracts outward. */
export function gridStrokes(): GridStroke[][] {
  const levels: GridStroke[][] = [[], [], [], []]
  const add = (key: string, index: number, a: Point2, b: Point2) => {
    const level = index % 8 === 0 ? 0 : index % 4 === 0 ? 1 : index % 2 === 0 ? 2 : 3
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    levels[level].push({ key: key + 'a', from: a, to: middle }, { key: key + 'b', from: b, to: middle })
  }
  const width = 836, height = 600, eighthX = 52.225 / 8, eighthY = 60.3042 / 8
  for (let i = 0; i * eighthX <= width; i++) add('v' + i, i, { x: i * eighthX, y: 0 }, { x: i * eighthX, y: height })
  for (const sign of [-1, 1]) {
    const m = sign * slope, min = Math.min(0, -m * width), max = Math.max(height, height - m * width)
    for (let i = Math.ceil(min / eighthY); i <= Math.floor(max / eighthY); i++) {
      const c = i * eighthY
      const candidates = [{ x: 0, y: c }, { x: width, y: m * width + c }, { x: -c / m, y: 0 }, { x: (height - c) / m, y: height }]
      const points = candidates.filter(p => p.x >= -1e-6 && p.x <= width + 1e-6 && p.y >= -1e-6 && p.y <= height + 1e-6)
        .filter((p, index, all) => all.findIndex(q => Math.hypot(q.x - p.x, q.y - p.y) < 1e-6) === index)
      if (points.length === 2) add(sign + ':' + i, i, points[0], points[1])
    }
  }
  return levels
}
