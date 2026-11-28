import type { WaveConfig } from '../types'
import type { WaterfallSceneData } from './waterfallGeometry'
import { buildOpenPit } from './openPitGeometry'
import { connectStackedAreas } from './stackedAreaConnections'

// Illustrative monthly indices: both series share a dimensionless scale.
export const financialsIndex = [38, 43, 40, 51, 56, 53, 75, 110, 145, 105, 52, 14]
export const miningOpsIndex = [68, 76, 84, 94, 104, 112, 118, 120, 112, 100, 86, 70]
export const stackedAreaBounds = { left: -6, right: 6, bottom: -2.8, top: 1.4 }

export function validateStackedSeries(financials: number[], miningOps: number[]) {
  if (financials.length !== miningOps.length || financials.length < 2 || financials.length > 48
    || [...financials, ...miningOps].some(value => !Number.isFinite(value) || value < 0)
    || !financials.some((value, i) => value + miningOps[i] > 0)) {
    throw new Error('Stacked area requires 2–48 paired, finite, nonnegative index values and a positive total.')
  }
}

/** Shared-baseline areas: blue financials cover orange mining at the same x positions. */
export function buildStackedAreaChart(spacing: number, financials = financialsIndex, miningOps = miningOpsIndex, miningSpacing = spacing) {
  validateStackedSeries(financials, miningOps)
  if ([spacing, miningSpacing].some(value => !Number.isFinite(value) || value < .065 || value > .6)) throw new Error('Invalid stacked area spacing.')
  const positions: number[] = [], types: number[] = [], topEdges: number[] = []
  const b = stackedAreaBounds
  const max = Math.max(...financials, ...miningOps) * 1.08
  const height = (b.top - b.bottom) / max
  const interpolate = (series: number[], t: number) => {
    const q = t * (series.length - 1), i = Math.min(series.length - 2, Math.floor(q))
    return series[i] + (series[i + 1] - series[i]) * (q - i)
  }
  // Each area samples its own grid; the blue envelope masks orange regardless of grid spacing.
  for (const [type, step] of [spacing, miningSpacing].entries()) {
    const columns = Math.ceil((b.right - b.left) / step)
    for (let col = 0; col <= columns; col++) {
      const t = col / columns, x = b.left + t * (b.right - b.left)
      const financialHeight = interpolate(financials, t) * height
      const upper = type === 0 ? financialHeight : interpolate(miningOps, t) * height
      for (let row = 0; row * step <= upper + 1e-8; row++) {
        const y = row * step
        if (type === 1 && y <= financialHeight + 1e-8) continue
        positions.push(x, b.bottom + y, 0)
        types.push(type)
        topEdges.push(type === 0 && (row + 1) * step > upper + 1e-8 ? 1 : 0)
      }
    }
  }
  return { positions, types, topEdges }
}

let cached: { key: string; data: WaterfallSceneData } | undefined
export function getStackedAreaData(config: WaveConfig): WaterfallSceneData {
  const spacing = Math.max(.065, Math.min(.6, config.waterfallSpacing ?? .14))
  const financialSpacing = Math.max(.065, Math.min(.6, config.stackedAreaFinancialSpacing ?? spacing))
  const miningSpacing = Math.max(.065, Math.min(.6, config.stackedAreaMiningSpacing ?? spacing))
  const financials = config.stackedAreaFinancials ?? financialsIndex
  const miningOps = config.stackedAreaMiningOps ?? miningOpsIndex
  const key = JSON.stringify([financialSpacing, miningSpacing, financials, miningOps, !!config.stackedAreaConnectedPoints])
  if (cached?.key === key) return cached.data
  const source = buildStackedAreaChart(financialSpacing, financials, miningOps, miningSpacing)
  const connections = config.stackedAreaConnectedPoints
    ? connectStackedAreas(source, financials.length, [financialSpacing, miningSpacing], stackedAreaBounds.left, stackedAreaBounds.right)
    : undefined
  // The same eight-bench model and spiral haul road as the existing Open pit mine preset.
  const desiredCount = Math.max(800, Math.round(110 / Math.min(financialSpacing, miningSpacing) ** 2))
  const columns = Math.max(32, Math.round(Math.sqrt(desiredCount * 2)))
  const rows = Math.max(8, Math.round(desiredCount / columns))
  const targetCount = columns * rows
  const pit = new Float32Array(targetCount * 3)
  // "ramp dots" preserve the existing model's spiral haul-ramp classification.
  const pitRampDots = new Float32Array(targetCount)
  const pitRampEdges = new Float32Array(targetCount)
  buildOpenPit({ ...config, fieldWidth: 12, columns, rows, morphScale: 1,
    morphOffsetX: 0, morphOffsetY: 0, morphOffsetZ: 0 }, pit, pitRampDots, pitRampEdges)
  const targetPoints = Array.from({ length: targetCount }, (_, i) => [...pit.slice(i * 3, i * 3 + 3), pitRampDots[i], pitRampEdges[i]])
  targetPoints.sort((a, b) => b[4] - a[4] || a[1] - b[1] || a[0] - b[0] || a[2] - b[2])
  const sourceCount = source.types.length, count = Math.max(sourceCount, targetCount)
  // Keep source series ordering stable; the target ramp flags determine mine colour.
  const sourceOrder = Array.from({ length: sourceCount }, (_, i) => i)
    .sort((a, b) => source.topEdges[b] - source.topEdges[a] || source.types[a] - source.types[b] || source.positions[a * 3] - source.positions[b * 3])
  if (count > 64_512) throw new Error('Stacked area exceeds the GPU point budget.')
  const chart: number[] = [], target: number[] = [], types: number[] = [], multiplicity: number[] = [], chartTopEdges: number[] = [], chartMarkers: number[] = [], rampDots: number[] = [], rampEdgeDots: number[] = []
  // Route the transparent chart dots to the mine's ramp edges, keeping complete endpoints.
  const sourceEdgeCount = source.topEdges.filter(Boolean).length
  const targetEdgeCount = pitRampEdges.reduce((sum, edge) => sum + edge, 0)
  const edgeSlots = Math.ceil(targetEdgeCount * count / targetCount)
  const canMatchEdges = edgeSlots >= sourceEdgeCount && count - edgeSlots >= sourceCount - sourceEdgeCount
  const sourceSlotAt = (i: number) => canMatchEdges
    ? i < edgeSlots ? Math.floor(i * sourceEdgeCount / edgeSlots)
      : sourceEdgeCount + Math.floor((i - edgeSlots) * (sourceCount - sourceEdgeCount) / (count - edgeSlots))
    : Math.floor(i * sourceCount / count)
  const sourceUses = new Uint32Array(sourceCount), targetUses = new Uint32Array(targetCount)
  for (let i = 0; i < count; i++) {
    sourceUses[sourceSlotAt(i)]++
    targetUses[Math.floor(i * targetCount / count)]++
  }
  for (let i = 0; i < count; i++) {
    const sourceSlot = sourceSlotAt(i), b = Math.floor(i * targetCount / count)
    const a = sourceOrder[sourceSlot]
    chart.push(...source.positions.slice(a * 3, a * 3 + 3))
    target.push(...targetPoints[b].slice(0, 3)); types.push(source.types[a])
    rampDots.push(targetPoints[b][3])
    rampEdgeDots.push(targetPoints[b][4])
    chartTopEdges.push(source.topEdges[a])
    chartMarkers.push(connections?.markers[a] ?? 0)
    multiplicity.push(sourceUses[sourceSlot], targetUses[b])
  }
  const data: WaterfallSceneData = { chart, target, types, multiplicity, chartTopEdges, rampDots, rampEdgeDots, count, sourceCount, targetCount,
    targetKinds: Array(count).fill(0), grades: Array(count).fill(1), oreCount: 0, structureCount: 0,
    rotation: [.95, -.175, 0] }
  if (connections) { data.chartSeries = connections.series; data.chartMarkers = chartMarkers }
  cached = { key, data }
  return data
}
