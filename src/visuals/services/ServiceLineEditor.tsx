import { useMemo, useRef, useState, type Dispatch, type KeyboardEvent, type PointerEvent, type SetStateAction } from 'react'
import DotMorph from './DotMorph'
import { artefactCompositionScale } from './createDotField'
import { editableLines, findLineAt, lineEnds, lineSelectionBox, linesInSelectionBox, moveLine, moveLineEnd, moveLineSelection, snapLineMove, type EditableLine, type LineEnd, type LineSelectionBox } from './lineEditing'
import { buildStudy, gridLineInterval, studyGridPitch, studyHeight, studyWidth, type FacePoint, type LineId, type LineOffsets, type ServiceStudy } from './studies'
import type { Capability } from './capabilities'

type Props = {
  capability: Capability
  study: ServiceStudy
  offsets: LineOffsets
  removed: readonly LineId[]
  selected: LineId[]
  setSelected: Dispatch<SetStateAction<LineId[]>>
  onCommit: (offsets: LineOffsets) => void
  onDelete: () => void
}

type PointerDrag = { pointerId: number; origin: FacePoint; id?: LineId }
type BoxDrag = PointerDrag & { kind: 'box'; add: boolean }
type MoveDrag = PointerDrag & { kind: 'move'; lines: EditableLine[]; end?: LineEnd }
type Drag = BoxDrag | MoveDrag
type Marquee = { box: LineSelectionBox; selection: LineId[] }

function pointerPosition(event: PointerEvent<SVGSVGElement>) {
  const matrix = event.currentTarget.getScreenCTM()
  if (!matrix) return
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  return { point: [point.x, point.y] as FacePoint, scale: Math.hypot(matrix.a, matrix.b) }
}

const arrowDirections = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
} as const

export default function ServiceLineEditor({ capability, study, offsets, removed, selected, setSelected, onCommit, onDelete }: Props) {
  const [draft, setDraft] = useState<LineOffsets>()
  const [hovered, setHovered] = useState<LineId>()
  const [marquee, setMarquee] = useState<Marquee>()
  const drag = useRef<Drag | null>(null)
  const geometry = useMemo(() => draft ? buildStudy(capability.id, draft, removed) : study, [capability.id, draft, removed, study])
  const lines = useMemo(() => editableLines(geometry.linework), [geometry])
  const linesById = useMemo(() => new Map(lines.map(line => [line.id, line])), [lines])
  const selectedLine = !marquee && selected.length === 1 ? linesById.get(selected[0]) : undefined
  const ends = selectedLine ? lineEnds(selectedLine) : []

  function hit(point: FacePoint, scale: number) {
    return lines[findLineAt(lines, geometry.linework, point, 7 / scale)]?.id
  }

  function hitEnd([x, y]: FacePoint, scale: number) {
    let nearest: LineEnd | undefined
    let distance = 10 / scale
    for (const end of ends) {
      const next = Math.hypot(end.point[0] - x, end.point[1] - y)
      if (next >= distance) continue
      nearest = end
      distance = next
    }
    return nearest
  }

  function dragDelta(position: NonNullable<ReturnType<typeof pointerPosition>>, current: Drag): FacePoint | undefined {
    const dx = position.point[0] - current.origin[0], dy = position.point[1] - current.origin[1]
    if (Math.hypot(dx, dy) * position.scale >= 3) return [dx, dy]
  }

  function translate(selection: EditableLine[], delta: FacePoint, scale: number, end?: LineEnd) {
    if (end) return moveLineEnd(offsets, end, delta, study.grid, scale)
    if (selection.length > 1) return moveLineSelection(offsets, selection, delta, study.grid, scale)
    const [line] = selection
    return moveLine(offsets, line, snapLineMove(line, delta, study.grid, scale), study.grid)
  }

  function selectBox(current: BoxDrag, point: FacePoint): Marquee {
    const box = lineSelectionBox(current.origin, point)
    const matches = linesInSelectionBox(lines, geometry.linework, box).map(index => lines[index].id)
    return { box, selection: current.add ? [...new Set([...selected, ...matches])] : matches }
  }

  function selectClick(id: LineId | undefined, add: boolean) {
    if (!add) setSelected(id === undefined ? [] : [id])
    else if (id !== undefined) setSelected(current => current.includes(id) ? current.filter(line => line !== id) : [...current, id])
  }

  function cancelDrag() {
    drag.current = null
    setDraft(undefined)
    setMarquee(undefined)
  }

  function onPointerCancel(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerId === drag.current?.pointerId) cancelDrag()
  }

  function onKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === 'Escape') {
      if (!drag.current) setSelected([])
      cancelDrag()
      setHovered(undefined)
      event.currentTarget.focus({ preventScroll: true })
      return
    }
    if (drag.current || event.altKey || !lines.length) return
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a') {
      event.preventDefault()
      setSelected(lines.map(line => line.id))
      event.currentTarget.focus({ preventScroll: true })
      return
    }
    if (event.metaKey || event.ctrlKey) return
    if ((event.key === 'Delete' || event.key === 'Backspace') && selected.length) {
      event.preventDefault()
      setHovered(undefined)
      event.currentTarget.focus({ preventScroll: true })
      onDelete()
      return
    }
    if (event.key === 'PageDown' || event.key === 'PageUp') {
      event.preventDefault()
      const step = event.key === 'PageDown' ? 1 : -1
      setSelected(current => {
        const last = lines.findIndex(line => line.id === current.at(-1))
        const index = last < 0 ? 0 : (last + lines.length + step) % lines.length
        const { id } = lines[index]
        return event.shiftKey ? [...current.filter(line => line !== id), id] : [id]
      })
      event.currentTarget.focus({ preventScroll: true })
      return
    }
    const direction = arrowDirections[event.key as keyof typeof arrowDirections]
    const matrix = event.currentTarget.getScreenCTM()
    if (!direction || !selected.length || !matrix) return
    event.preventDefault()
    const scale = Math.hypot(matrix.a, matrix.b)
    const [dx, dy] = direction
    const step = study.grid.step * gridLineInterval(studyGridPitch(study.grid.step) * scale)
    const handle = (event.target as Element).getAttribute('data-line-end')
    const end = ends.find(item => item.id === handle)
    const next = translate(selected.map(id => linesById.get(id)!), [dx * step, dy * step], scale, end)
    if (next !== offsets) onCommit(next)
  }

  const highlights = marquee?.selection ?? (selected.length ? selected : hovered === undefined ? [] : [hovered])
  return <div className="service-line-editor">
    <DotMorph capability={capability} study={geometry} endpoint="end"/>
    <svg className="service-line-editor__overlay" viewBox={`0 0 ${studyWidth} ${studyHeight}`}
      style={{ inset: `${(1 - artefactCompositionScale) * 50}%`, width: `${artefactCompositionScale * 100}%`, height: `${artefactCompositionScale * 100}%` }}
      data-service-line-editor="" data-hovered={hovered !== undefined || undefined} data-dragging={draft != null || undefined} data-selecting={marquee != null || undefined}
      tabIndex={0} role="group" aria-label="Edit drawing lines. Page Up or Page Down selects a line. Hold Shift to add lines. Arrow keys move the selection. Delete removes selected lines."
      onKeyDown={onKeyDown}
      onPointerDown={event => {
        if (event.button !== 0 || drag.current) return
        const position = pointerPosition(event)
        if (!position) return
        const end = event.shiftKey ? undefined : hitEnd(position.point, position.scale)
        const id = end ? selected[0] : hit(position.point, position.scale)
        event.preventDefault()
        const handle = end && event.currentTarget.querySelector<SVGCircleElement>(`[data-line-end="${end.id}"]`)
        const focusTarget = handle || event.currentTarget
        focusTarget.focus({ preventScroll: true })
        event.currentTarget.setPointerCapture(event.pointerId)
        const start = { pointerId: event.pointerId, origin: position.point, id }
        if (event.shiftKey || id === undefined) {
          drag.current = { ...start, kind: 'box', add: event.shiftKey }
          return
        }
        const selection = selected.includes(id) ? selected : [id]
        setSelected(selection)
        drag.current = { ...start, kind: 'move', lines: selection.map(line => linesById.get(line)!), end }
      }}
      onPointerMove={event => {
        const position = pointerPosition(event)
        if (!position) return
        const current = drag.current
        if (current) {
          if (event.pointerId !== current.pointerId) return
          const delta = dragDelta(position, current)
          if (current.kind === 'box') setMarquee(delta && selectBox(current, position.point))
          else {
            const next = delta && translate(current.lines, delta, position.scale, current.end)
            setDraft(next === offsets ? undefined : next)
          }
          return
        }
        setHovered(hitEnd(position.point, position.scale) ? selected[0] : hit(position.point, position.scale))
      }}
      onPointerLeave={() => setHovered(undefined)}
      onPointerUp={event => {
        const current = drag.current
        if (!current || current.pointerId !== event.pointerId) return
        const position = pointerPosition(event)
        cancelDrag()
        if (!position) return
        const delta = dragDelta(position, current)
        if (!delta) {
          selectClick(current.id, current.kind === 'box' && current.add)
          return
        }
        if (current.kind === 'box') {
          setSelected(selectBox(current, position.point).selection)
          return
        }
        const next = translate(current.lines, delta, position.scale, current.end)
        if (next !== offsets) onCommit(next)
      }}
      onPointerCancel={onPointerCancel} onLostPointerCapture={onPointerCancel}>
      {highlights.map(id => linesById.get(id)).map(line => line && <polyline key={line.id} className="service-line-editor__highlight" vectorEffect="non-scaling-stroke"
        points={line.points.map(point => point.join(',')).join(' ')} aria-hidden="true"/>)}
      {ends.map(({ id, point: [x, y] }) => <circle key={id} className="service-line-editor__end" data-line-end={id}
        cx={x} cy={y} r={4} vectorEffect="non-scaling-stroke" tabIndex={0} role="group"
        aria-label={id === 'start' ? 'Start point' : 'End point'} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"/>)}
      {marquee && <rect className="service-line-editor__marquee" x={marquee.box.left} y={marquee.box.top}
        width={marquee.box.right - marquee.box.left} height={marquee.box.bottom - marquee.box.top}
        vectorEffect="non-scaling-stroke" aria-hidden="true"/>}
    </svg>
  </div>
}
