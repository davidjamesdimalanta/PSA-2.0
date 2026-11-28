import { expressiveStandardProgress } from '../../lib/expressiveMotion'
import { gridLineInterval, studyGridAxes, studyGridPitch, studyHeight, studyWidth, type Dot, type FaceRole, type StudyGrid, type StudyId, type StudyLinework } from './studies'

const DURATION = 300
const DOT_ARRIVAL = 240
const LINE_REVEAL_START = 204
const LINE_REVEAL_END = 270
const OUTGOING_FADE_END = 54
const DOT_DIAMETER = 2
export type DotSurface = 'dark' | 'light'
export const artefactCompositionScale = .98
const palettes = {
  dark: [[42, 77, 114], [60, 158, 244], [146, 245, 255]],
  light: [[83, 105, 126], [0, 63, 145], [0, 21, 121]],
}
const lerp = (a: number, b: number, p: number) => a + (b - a) * p
const toneOpacity = (tone: number) => tone < .3 ? .62 : 1
function makeColorRamp([low, mid, high]: number[][]) {
  return Array.from({ length: 129 }, (_, index) => {
    const [from, to] = index <= 64 ? [low, mid] : [mid, high]
    const t = (index <= 64 ? index : index - 64) / 64
    return 'rgb(' + from.map((value, i) => Math.round(lerp(value, to[i], t))).join(',') + ')'
  })
}
const colorRamps = { dark: makeColorRamp(palettes.dark), light: makeColorRamp(palettes.light) }
// A fixed light above the scene gives each cuboid the same hierarchy of faces.
const faceColors: Record<DotSurface, Record<FaceRole, string>> = {
  dark: { top: '#193451', front: '#142940', side: '#102237' },
  light: { top: '#F8FAFC', front: '#EDF4FF', side: '#DCE8FB' },
}

function prepareLinework(linework: StudyLinework) {
  return linework.map(element => {
    if (element.kind === 'mark') return element
    const path = new Path2D()
    path.moveTo(...element.points[0])
    for (const [index, point] of element.points.slice(1).entries()) {
      if (element.kind === 'stroke' && element.removedSegments?.has(index)) path.moveTo(...point)
      else path.lineTo(...point)
    }
    if (element.kind === 'face') path.closePath()
    return { ...element, path }
  })
}

type InkLayer = { drawing: ReturnType<typeof prepareLinework>; lineOpacity: number; faceOpacity: number }

function fadeBetween(elapsed: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (elapsed - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

function drawIsometricGrid(ctx: CanvasRenderingContext2D, width: number, height: number, grid: StudyGrid, surface: DotSurface) {
  const pitch = studyGridPitch(grid.step)
  const interval = gridLineInterval(pitch)
  const length = Math.hypot(width, height)
  const minor = new Path2D(), major = new Path2D()
  for (const [axisX, axisY] of studyGridAxes) {
    const normalX = -axisY, normalY = axisX
    const center = (width / 2 - grid.x) * normalX + (height / 2 - grid.y) * normalY
    const extent = (Math.abs(normalX) * width + Math.abs(normalY) * height) / 2
    const first = Math.floor((center - extent) / pitch)
    const last = Math.ceil((center + extent) / pitch)
    for (let index = first; index <= last; index++) {
      const strong = index % 4 === 0
      if (index % interval !== 0) continue
      const offset = index * pitch - center
      const x = width / 2 + normalX * offset, y = height / 2 + normalY * offset
      const path = strong ? major : minor
      path.moveTo(x - axisX * length, y - axisY * length)
      path.lineTo(x + axisX * length, y + axisY * length)
    }
  }
  ctx.lineWidth = 1
  ctx.strokeStyle = surface === 'dark' ? '#79a6d21a' : '#257cff09'
  ctx.stroke(minor)
  ctx.strokeStyle = surface === 'dark' ? '#79a6d238' : '#257cff23'
  ctx.stroke(major)
}

function closest(dot: Dot, candidates: Dot[], used?: Uint8Array) {
  let index = 0, best = Infinity
  for (let i = 0; i < candidates.length; i++) {
    if (used?.[i]) continue
    const other = candidates[i]
    const distance = (dot.x - other.x) ** 2 + (dot.y - other.y) ** 2
    if (distance < best) {
      best = distance
      index = i
    }
  }
  return index
}

/** Reassign from the frame on screen so a new selection can interrupt a morph. */
export function pairDots(from: Dot[], to: Dot[]) {
  if (!from.length) return to.map(target => ({ source: { ...target, opacity: 0 }, target }))
  if (!to.length) return from.map(source => ({ source, target: { ...source, opacity: 0 } }))
  const used = new Uint8Array(Math.max(from.length, to.length))
  if (from.length <= to.length) {
    const pairs = from.map(source => {
      const index = closest(source, to, used)
      used[index] = 1
      return { source, target: to[index] }
    })
    to.forEach((target, i) => {
      if (!used[i]) pairs.push({ source: { ...from[closest(target, from)], opacity: 0 }, target })
    })
    return pairs
  }
  const pairs = to.map(target => {
    const index = closest(target, from, used)
    used[index] = 1
    return { source: from[index], target }
  })
  from.forEach((source, i) => {
    if (!used[i]) pairs.push({ source, target: { ...to[closest(source, to)], opacity: 0 } })
  })
  return pairs
}

export function createDotField(canvas: HTMLCanvasElement, surface: DotSurface, backdrop?: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const backdropContext = backdrop?.getContext('2d')
  const colorRamp = colorRamps[surface]
  const compositionScale = surface === 'light' ? 1.14 : artefactCompositionScale
  let visible: Dot[] = []
  let ink: InkLayer[] = []
  let studyGrid: StudyGrid | undefined
  let frame = 0
  let activeStudy: StudyId | undefined
  let pixelRatio = 1
  let width = 0, height = 0
  let backdropWidth = 0, backdropHeight = 0

  function getTransform() {
    const scale = Math.min(width / studyWidth, height / studyHeight) * compositionScale
    return { scale, offsetX: (width - studyWidth * scale) / 2, offsetY: (height - studyHeight * scale) / 2 }
  }

  function paintBackdrop() {
    if (!backdrop || !backdropContext || !studyGrid || !width || !height || !backdropWidth || !backdropHeight) return
    const bounds = backdrop.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const art = canvas.getBoundingClientRect()
    const { scale, offsetX, offsetY } = getTransform()
    // Convert the DOM positions back to page pixels when Studio scales its preview.
    const left = (art.left - bounds.left) * backdropWidth / bounds.width
    const top = (art.top - bounds.top) * backdropHeight / bounds.height
    backdropContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    backdropContext.clearRect(0, 0, backdropWidth, backdropHeight)
    drawIsometricGrid(backdropContext, backdropWidth, backdropHeight, {
      x: left + offsetX + studyGrid.x * scale,
      y: top + offsetY + studyGrid.y * scale,
      step: studyGrid.step * scale,
    }, 'light')
  }

  function draw() {
    if (!ctx || !width || !height) return
    const { scale, offsetX, offsetY } = getTransform()
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    ctx.clearRect(0, 0, width, height)
    if (surface === 'dark' && studyGrid) {
      drawIsometricGrid(ctx, width, height, {
        x: offsetX + studyGrid.x * scale,
        y: offsetY + studyGrid.y * scale,
        step: studyGrid.step * scale,
      }, 'dark')
    }
    const dotOpacity = Math.max(0, 1 - ink.reduce((sum, layer) => sum + layer.lineOpacity, 0))
    for (const dot of visible) {
      if (dot.opacity * dotOpacity < .005) continue
      const x = Math.round((offsetX + dot.x * scale - DOT_DIAMETER / 2) * pixelRatio) / pixelRatio
      const y = Math.round((offsetY + dot.y * scale - DOT_DIAMETER / 2) * pixelRatio) / pixelRatio
      ctx.fillStyle = colorRamp[Math.round(dot.tone * 128)]
      ctx.globalAlpha = dot.opacity * dotOpacity * toneOpacity(dot.tone)
      ctx.fillRect(x, y, DOT_DIAMETER, DOT_DIAMETER)
    }
    if (ink.length) {
      ctx.setTransform(pixelRatio * scale, 0, 0, pixelRatio * scale, offsetX * pixelRatio, offsetY * pixelRatio)
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      for (const { drawing, lineOpacity, faceOpacity } of ink) {
        for (const element of drawing) {
          if (element.kind === 'mark') {
            ctx.globalAlpha = lineOpacity
            ctx.fillStyle = colorRamp[Math.round(element.tone * 128)]
            ctx.beginPath()
            ctx.arc(...element.point, .8 / scale, 0, 2 * Math.PI)
            ctx.fill()
            continue
          }
          const fill = element.kind === 'face' ? element.role : element.fill
          if (fill && faceOpacity > 0) {
            ctx.globalAlpha = faceOpacity
            ctx.fillStyle = faceColors[surface][fill]
            ctx.fill(element.path)
          }
          if (element.kind === 'stroke') {
            ctx.strokeStyle = colorRamp[Math.round(element.tone * 128)]
            ctx.lineWidth = (element.tone >= .8 ? 1.65 : 1) / scale
            ctx.globalAlpha = lineOpacity * toneOpacity(element.tone)
            ctx.stroke(element.path)
          }
        }
      }
    }
    ctx.globalAlpha = 1
    if ((visible.length || ink.length) && !canvas.dataset.ready) canvas.dataset.ready = 'true'
  }

  const observer = new ResizeObserver(entries => {
    for (const { target, contentRect } of entries) {
      if (target === canvas) {
        width = contentRect.width
        height = contentRect.height
      } else {
        backdropWidth = contentRect.width
        backdropHeight = contentRect.height
      }
    }
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    for (const [element, w, h] of [[canvas, width, height], [backdrop, backdropWidth, backdropHeight]] as const) {
      if (!element) continue
      const pixelWidth = Math.max(1, Math.round(w * pixelRatio)), pixelHeight = Math.max(1, Math.round(h * pixelRatio))
      if (element.width !== pixelWidth) element.width = pixelWidth
      if (element.height !== pixelHeight) element.height = pixelHeight
    }
    paintBackdrop()
    draw()
  })
  observer.observe(canvas)
  if (backdrop) observer.observe(backdrop)

  function stop() {
    cancelAnimationFrame(frame)
    activeStudy = undefined
  }
  function settle(dots: Dot[], layer?: InkLayer) {
    stop()
    visible = dots
    ink = layer ? [layer] : []
    draw()
  }

  function show(dots: Dot[], linework?: StudyLinework) {
    settle(dots, linework && { drawing: prepareLinework(linework), lineOpacity: 1, faceOpacity: 1 })
  }

  function morph(study: StudyId, target: Dot[], linework: StudyLinework, start?: Dot[], onSettled?: () => void) {
    if (study === activeStudy && !start) return
    stop()
    const origin = start ?? visible.filter(dot => dot.opacity >= .005)
    const targetInk = { drawing: prepareLinework(linework), lineOpacity: 1, faceOpacity: 1 }
    if (!origin.length) {
      settle(target, targetInk)
      onSettled?.()
      return
    }
    const pairs = pairDots(origin, target)
    const outgoingInk = ink
    visible = origin
    draw()
    const started = performance.now()
    function tick(now: number) {
      const elapsed = now - started
      if (elapsed >= DURATION) {
        settle(target, targetInk)
        onSettled?.()
        return
      }
      const eased = expressiveStandardProgress(elapsed / DOT_ARRIVAL)
      visible = pairs.map(({ source, target }) => ({
        x: lerp(source.x, target.x, eased),
        y: lerp(source.y, target.y, eased),
        tone: target.tone,
        opacity: lerp(source.opacity, target.opacity, eased),
      }))
      const outgoingOpacity = 1 - fadeBetween(elapsed, 0, OUTGOING_FADE_END)
      ink = outgoingOpacity > 0
        ? outgoingInk.map(layer => ({
          ...layer,
          lineOpacity: layer.lineOpacity * outgoingOpacity,
          faceOpacity: layer.faceOpacity * outgoingOpacity,
        }))
        : []
      const lineOpacity = fadeBetween(elapsed, LINE_REVEAL_START, LINE_REVEAL_END)
      const faceOpacity = fadeBetween(elapsed, DOT_ARRIVAL, DURATION)
      if (lineOpacity > 0) ink.push({ ...targetInk, lineOpacity, faceOpacity })
      draw()
      frame = requestAnimationFrame(tick)
    }
    activeStudy = study
    frame = requestAnimationFrame(tick)
  }

  function dispose() {
    stop()
    observer.disconnect()
    delete canvas.dataset.ready
  }

  return { show, morph, dispose, setGrid: (grid: StudyGrid) => { studyGrid = grid; paintBackdrop() } }
}
