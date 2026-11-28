import { buildCoreRigTarget } from './coreRigGeometry'
import type { WaterfallConfig } from '../config/validateWaterfallConfig'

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

export function oreDensity(x: number, y: number, z: number) {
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
    // Equal-sized, equal-coloured dots: sample occupancy alone encodes grade.
    const grade = Math.max(0, 1 - radius / edge)
    density = Math.max(density, 0.025 + 0.975 * Math.pow(grade, 1.65))
  }
  return density
}

export function buildWaterfallData(config: WaterfallConfig) {
  if (config.target === 'core-rig') {
    const rig = buildCoreRigTarget(config.spacing)
    return { ...buildWaterfallChart(rig.count), ore: rig.positions, targetMaterials: rig.materials, targetShades: rig.shades, edges: rig.lines }
  }
  const random = seededRandom(config.seed)
  const ore: number[] = []
  const [width, height, depth] = modelExtent
  const s = config.spacing
  for (let iz = 1; iz < Math.floor(depth / s); iz++) {
    for (let iy = 1; iy < Math.floor(height / s); iy++) {
      for (let ix = 1; ix < Math.floor(width / s); ix++) {
        const x = -width / 2 + ix * s, y = -height / 2 + iy * s, z = -depth / 2 + iz * s
        const density = oreDensity(x, y, z)
        if (!density || random() > density) continue
        const jitter = () => (random() - 0.5) * s * 0.16
        ore.push(x + jitter(), y + jitter(), z + jitter())
      }
    }
  }
  const count = ore.length / 3
  if (count < waterfallBars.length * 2 || count > 64_512) throw new Error(`Ore geometry exceeds the point budget: ${count}.`)
  const chartData = buildWaterfallChart(count)
  // Pair nearby horizontal positions to keep the transformation coherent.
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => ore[a * 3] - ore[b * 3])
  const target = new Float32Array(count * 3)
  order.forEach((source, i) => target.set(ore.slice(source * 3, source * 3 + 3), i * 3))
  return { ...chartData, ore: target, targetMaterials: new Uint8Array(count), targetShades: new Float32Array(count).fill(1), edges: undefined }
}

function buildWaterfallChart(count: number) {
  const chart = new Float32Array(count * 3)
  const types = new Uint8Array(count)
  const totalArea = waterfallBars.reduce((sum, bar) => sum + Math.abs(bar.end - bar.start), 0)
  let offset = 0
  waterfallBars.forEach((bar, index) => {
    const n = index === waterfallBars.length - 1 ? count - offset : 2 + Math.floor((count - waterfallBars.length * 2) * Math.abs(bar.end - bar.start) / totalArea)
    const low = chartY(Math.min(bar.start, bar.end)), high = chartY(Math.max(bar.start, bar.end))
    // The tiny steps read as connectors: use one row instead of overlapping
    // the top and bottom rows of a shallow bar.
    const connector = Math.abs(bar.value) <= 4
    const columns = connector ? n : Math.min(n, Math.max(2, Math.round(Math.sqrt(n * barWidth / (high - low)))))
    const rows = Math.ceil(n / columns)
    for (let i = 0; i < n; i++) {
      chart.set([barX(index) + (i % columns) / (columns - 1) * barWidth, rows === 1 ? (low + high) / 2 : low + Math.floor(i / columns) / (rows - 1) * (high - low), 0], (offset + i) * 3)
      types[offset + i] = connector ? 3 : ['increase', 'decrease', 'initial'].indexOf(bar.type)
    }
    offset += n
  })
  return { chart, types, count }
}

export function waterfallProgress(seconds: number, config: WaterfallConfig) {
  const hold = config.holdSeconds, duration = config.morphSeconds
  const phase = seconds % (2 * (hold + duration))
  const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  if (phase < hold) return 0
  if (phase < hold + duration) return smooth((phase - hold) / duration)
  if (phase < 2 * hold + duration) return 1
  return 1 - smooth((phase - 2 * hold - duration) / duration)
}

// Select existing particles for the sparse Figma hero chart. The unselected
// particles reappear during the morph, preserving the full ore deposit model.
export function heroChartVisibility(chart: Float32Array) {
  const visibility = new Float32Array(chart.length / 3)
  waterfallBars.forEach((bar, barIndex) => {
    const left = barX(barIndex)
    const candidates: number[] = []
    for (let i = 0; i < visibility.length; i++) {
      if (chart[i * 3] >= left - 0.001 && chart[i * 3] <= left + barWidth + 0.001) candidates.push(i)
    }
    const low = chartY(Math.min(bar.start, bar.end)), high = chartY(Math.max(bar.start, bar.end))
    const rows = Math.max(1, Math.round((high - low) / 0.104) + 1)
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < 7; column++) {
        const x = left + column / 6 * barWidth
        const y = rows === 1 ? (low + high) / 2 : low + row / (rows - 1) * (high - low)
        let nearest = -1, distance = Infinity
        for (const i of candidates) {
          const squared = (chart[i * 3] - x) ** 2 + (chart[i * 3 + 1] - y) ** 2
          if (squared < distance) { nearest = i; distance = squared }
        }
        if (nearest >= 0) visibility[nearest] = 1
      }
    }
  })
  return visibility
}
