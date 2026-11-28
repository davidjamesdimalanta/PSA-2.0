import models from '../webgl/mine-site/modelCatalog.json'
export type DrawingRevealConfig = { kind: 'isometric-drawing'; subject: string; duration: number; direction: 'down' | 'right' }
export const drawingSubjects = [
  { value: 'exploration', label: 'Exploration mine site' },
  { value: 'development', label: 'Development mine site' },
  ...models.map(model => ({ value: 'model:' + model.master, label: model.name })),
]
export function parseDrawingRevealConfig(value: unknown): DrawingRevealConfig {
  const data = value as Partial<DrawingRevealConfig> | null
  if (!data || data.kind !== 'isometric-drawing') throw Error('Expected an isometric drawing preset.')
  // Preserve the previous kind-only preset, including saved JSON.
  const subject = data.subject ?? 'exploration', duration = data.duration ?? 5.6, direction = data.direction ?? 'down'
  if (!drawingSubjects.some(item => item.value === subject)) throw Error('Unknown drawing subject.')
  if (!Number.isFinite(duration) || duration < 2 || duration > 15) throw Error('Duration must be 2–15 seconds.')
  if (direction !== 'down' && direction !== 'right') throw Error('Unknown swipe direction.')
  return { kind: 'isometric-drawing', subject, duration, direction }
}
const clamp = (value: number) => Math.max(0, Math.min(1, value))
export type DrawingRevealState = { ink: number; wipe: number; direction: 'down' | 'right' }
/** A single reversible playhead drives guides, native strokes, and the final wipe. */
export function drawingFrame(progress: number, direction: DrawingRevealState['direction'] = 'down') {
  const p = clamp(progress), swipe = clamp((p - .72) / .25)
  return {
    ink: clamp((p - .16) / .46),
    wipe: swipe * swipe * (3 - 2 * swipe),
    direction,
    grid: [0, 1, 2, 3].map(level => clamp((p - level * .035) / .17)),
    phase: p >= .97 ? 'finished' : p >= .72 ? 'swipe' : p >= .62 ? 'drawing' : p >= .16 ? 'tracing' : 'grid',
  }
}

export type DrawingLayer = 'terrain' | 'roads' | 'structures'
/** Each completed layer stays drawn while the next one is traced. */
export function drawingLayerInk(ink: number, layer: DrawingLayer) {
  const [start, end] = layer === 'terrain' ? [0, .4] : layer === 'roads' ? [.4, .65] : [.65, 1]
  return clamp((ink - start) / (end - start))
}

/** Reversible opacity ramp at the beginning of a drawing phase. */
export function drawingFillOpacity(phase: number, end = .35) {
  const t = clamp((phase - .015) / (end - .015))
  return t * t * (3 - 2 * t)
}
