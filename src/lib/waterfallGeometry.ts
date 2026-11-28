export { motionProgress as waterfallProgress } from './motionProgress'
import type { WaveConfig } from '../types'
import { getStackedAreaData } from './stackedAreaGeometry'
import { buildWaterfallStructure } from './waterfallStructure'

type WaterfallConfig = { spacing: number; seed: number; structure?: 'box' | 'topology'; densityContrast?: number; holdSeconds: number; morphSeconds: number } & Partial<Pick<WaveConfig, 'morphBezierX1' | 'morphBezierY1' | 'morphBezierX2' | 'morphBezierY2'>>

export const modelExtent = [9.6, 4.8, 4.8] as const
export const modelRotation = [0.30, -0.50, -0.14] as const
export const chartBounds = { left: -6, right: 6, bottom: -2, top: 2 }

// Trace the supplied reference: two descending steps, then a rising staircase.
// Every bar floats between consecutive cumulative values, including the first.
export const waterfallBars = [
  { value: -100, start: 310, end: 210, type: 'initial' },
  { value: -200, start: 210, end: 10, type: 'decrease' },
  { value: 32, start: 10, end: 42, type: 'increase' },
  { value: 102, start: 42, end: 144, type: 'increase' },
  { value: -4, start: 144, end: 140, type: 'decrease' },
  { value: 76, start: 140, end: 216, type: 'increase' },
  { value: 114, start: 216, end: 330, type: 'increase' },
  { value: 40, start: 330, end: 370, type: 'increase' },
  { value: 26, start: 370, end: 396, type: 'increase' },
  { value: 40, start: 396, end: 436, type: 'increase' },
  { value: 1, start: 436, end: 437, type: 'increase' },
  { value: 20, start: 437, end: 457, type: 'increase' },
  { value: 53, start: 457, end: 510, type: 'increase' },
  { value: 58, start: 510, end: 568, type: 'increase' },
  { value: 3, start: 568, end: 571, type: 'increase' },
  { value: 2, start: 571, end: 573, type: 'increase' },
] as const

export const barWidth = 0.60
export const barX = (index: number) => -5.925 + index * 0.75
export const chartY = (value: number) => chartBounds.bottom + value / 600 * (chartBounds.top - chartBounds.bottom)

// Bent volumetric lenses, matching the separated bodies in the supplied reference.
// Each tuple is centre x/y/z, radii x/y/z, dip, and curvature phase.
const deposits = [
  [0.0, -0.25, 0.35, 3.65, 0.63, 0.69, -0.19, 0.4],
  [-2.65, 1.40, -0.90, 1.48, 0.46, 0.53, -0.24, 1.3],
  [0.30, 1.00, -1.22, 1.45, 0.34, 0.38, -0.28, 2.5],
  [3.0, 1.45, -1.25, 1.14, 0.40, 0.46, -0.22, 0.8],
  [-2.55, -1.58, 1.17, 0.90, 0.29, 0.32, -0.21, 2.0],
  [3.5, -1.92, 0.85, 0.98, 0.22, 0.32, -0.04, 1.8],
] as const

function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state += 0x6D2B79F5
    let n = Math.imul(state ^ state >>> 15, 1 | state)
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n)
    return ((n ^ n >>> 14) >>> 0) / 4294967296
  }
}

export function oreDensity(x: number, y: number, z: number, contrast = 1.65) {
  let density = 0
  for (const [cx, cy, cz, rx, ry, rz, dip, phase] of deposits) {
    const u = (x - cx) / rx
    if (Math.abs(u) > 1.08) continue
    const centreY = cy + dip * (x - cx) + 0.12 * Math.sin(u * 3.5 + phase)
    const centreZ = cz + 0.15 * Math.sin(u * 3.0 + phase)
    const v = (y - centreY) / ry, w = (z - centreZ) / rz
    const radius = u * u + v * v + w * w
    const edge = 1 + 0.07 * Math.sin(x * 8 + y * 5) * Math.cos(z * 7)
    if (radius > edge) continue
    // Grade controls occupancy; the same grade also drives per-dot opacity.
    const grade = Math.max(0, 1 - radius / edge)
    density = Math.max(density, 0.025 + 0.975 * Math.pow(grade, contrast))
  }
  return density
}

/** Every bar gets a complete grid, including all four corners and full final rows. */
export function buildWaterfallChart(spacing: number) {
  const positions: number[] = [], types: number[] = []
  const bars: { offset: number; columns: number; rows: number }[] = []
  waterfallBars.forEach((bar, index) => {
    const low = chartY(Math.min(bar.start, bar.end)), high = chartY(Math.max(bar.start, bar.end))
    const columns = Math.max(2, Math.ceil(barWidth / spacing) + 1)
    const rows = Math.max(2, Math.ceil((high - low) / spacing) + 1)
    bars.push({ offset: types.length, columns, rows })
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      positions.push(barX(index) + column / (columns - 1) * barWidth, low + row / (rows - 1) * (high - low), 0)
      types.push(['increase', 'decrease', 'initial'].indexOf(bar.type))
    }
  })
  return { positions, types, bars }
}

export function buildWaterfallData(config: Pick<WaterfallConfig, 'spacing' | 'seed' | 'structure' | 'densityContrast'>) {
  const random = seededRandom(config.seed)
  const ore: number[] = [], oreGrades: number[] = []
  const densityContrast = Math.max(.3, Math.min(4, config.densityContrast ?? 1.65))
  const [width, height, depth] = modelExtent
  const s = config.spacing
  for (let iz = 1; iz < Math.floor(depth / s); iz++) {
    for (let iy = 1; iy < Math.floor(height / s); iy++) {
      for (let ix = 1; ix < Math.floor(width / s); ix++) {
        const x = -width / 2 + ix * s, y = -height / 2 + iy * s, z = -depth / 2 + iz * s
        const density = oreDensity(x, y, z, densityContrast)
        if (!density || random() > density) continue
        const jitter = () => (random() - 0.5) * s * 0.16
        ore.push(x + jitter(), y + jitter(), z + jitter())
        oreGrades.push(Math.pow(Math.max(0, (density - .025) / .975), 1 / densityContrast))
      }
    }
  }
  const source = buildWaterfallChart(s)
  const structure = buildWaterfallStructure(s, config.structure ?? 'box', modelExtent)
  const oreCount = ore.length / 3, structureCount = structure.positions.length / 3
  const sourceCount = source.types.length, targetCount = oreCount + structureCount
  const count = Math.max(sourceCount, targetCount)
  if (count > 64_512) throw new Error(`Waterfall geometry exceeds the point budget: ${count}.`)
  const targets = [...ore, ...structure.positions]
  const sourceOrder = Array.from({ length: sourceCount }, (_, i) => i).sort((a, b) => source.positions[a * 3] - source.positions[b * 3])
  const targetOrder = Array.from({ length: targetCount }, (_, i) => i).sort((a, b) => targets[a * 3] - targets[b * 3])
  const chart = new Float32Array(count * 3), target = new Float32Array(count * 3)
  const types = new Uint8Array(count), targetKinds = new Uint8Array(count)
  const sourceUses = new Uint32Array(sourceCount), targetUses = new Uint32Array(targetCount)
  // Split/coalesce particles at shared positions, rather than truncating either shape.
  for (let i = 0; i < count; i++) {
    sourceUses[Math.floor(i * sourceCount / count)]++
    targetUses[Math.floor(i * targetCount / count)]++
  }
  const multiplicity = new Float32Array(count * 2), grades = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const sourceSlot = Math.floor(i * sourceCount / count), targetSlot = Math.floor(i * targetCount / count)
    const a = sourceOrder[sourceSlot], b = targetOrder[targetSlot]
    chart.set(source.positions.slice(a * 3, a * 3 + 3), i * 3)
    target.set(targets.slice(b * 3, b * 3 + 3), i * 3)
    types[i] = source.types[a]; targetKinds[i] = b >= oreCount ? 1 : 0
    grades[i] = b < oreCount ? oreGrades[b] : 1
    multiplicity.set([sourceUses[sourceSlot], targetUses[targetSlot]], i * 2)
  }
  return { chart, target, types, targetKinds, multiplicity, grades, count, sourceCount, targetCount, oreCount, structureCount }
}


export type WaterfallSceneData = {
  chart: number[]; target: number[]; types: number[]; targetKinds: number[]; multiplicity: number[]; grades: number[]
  count: number; sourceCount: number; targetCount: number; oreCount: number; structureCount: number
  rotation: number[]; targetOffset?: number[]
  chartSeries?: { type: number; positions: number[] }[]
  chartMarkers?: number[]
  chartTopEdges?: number[]
  /** "ramp dots": 1 only for the open-pit target's spiral haul ramp. */
  rampDots?: number[]
  /** "ramp edge dots": transparent pit-side borders on both sides of the ramp. */
  rampEdgeDots?: number[]
}
let cached: { key: string; data: WaterfallSceneData } | undefined
export function getWaterfallData(config: WaveConfig): WaterfallSceneData {
  if (config.surfaceShape === 'stackedArea') return getStackedAreaData(config)
  const spacing = Math.max(0.065, Math.min(0.6, config.waterfallSpacing ?? 0.078))
  const seed = config.waterfallSeed ?? 864
  const structure = config.waterfallStructure ?? 'box'
  const densityContrast = config.waterfallDensityContrast ?? 1.65
  const key = `${spacing}:${seed}:${structure}:${densityContrast}`
  if (cached?.key === key) return cached.data
  const data = buildWaterfallData({ spacing, seed, structure, densityContrast })
  const result = { ...data, chart: Array.from(data.chart), target: Array.from(data.target), types: Array.from(data.types), targetKinds: Array.from(data.targetKinds), multiplicity: Array.from(data.multiplicity), grades: Array.from(data.grades), rotation: [...modelRotation] }
  cached = { key, data: result }
  return result
}
