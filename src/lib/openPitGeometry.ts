import type { WaveConfig } from '../types'
import { selectOpenPitRamp } from './openPitRamp'

const TAU = Math.PI * 2

export function buildOpenPit(config: WaveConfig, target: Float32Array, highlights: Float32Array, rampEdges?: Float32Array) {
  const count = target.length / 3
  const columns = Math.max(1, Math.round(config.columns * Math.sqrt(count / Math.max(config.columns * config.rows, 1))))
  const rows = Math.max(2, Math.ceil(count / columns))
  const inner = config.fieldWidth * .055, outer = config.fieldWidth * .39
  const depth = config.fieldWidth * .245, benchWidth = (outer - inner) / 8, benchHeight = depth / 8

  for (let row = 0; row < rows; row++) {
    const progress = row / (rows - 1), stair = progress * 8, bench = Math.min(7, Math.floor(stair))
    const local = stair - Math.floor(stair), onBench = local < .68
    const baseRadius = progress === 1 ? outer : onBench
      ? inner + (bench + local / .68 * .78) * benchWidth : inner + (bench + .78) * benchWidth
    const baseHeight = progress === 1 ? 0 : onBench ? -depth + bench * benchHeight
      : -depth + (bench + (local - .68) / .32) * benchHeight
    const path = selectOpenPitRamp(columns, progress, baseRadius, config.fieldWidth)
    for (let column = 0; column < columns; column++) {
      const i = row * columns + column
      if (i >= count) break
      const angle = column / columns * TAU
      const variation = 1 + Math.sin(angle * 3 + progress * 1.7) * .065 + Math.sin(angle * 7 - progress * 2.4) * .028
      const radius = baseRadius * variation
      // Every sample stays on the tiered pit surface, including orange and transparent dots.
      const point = [Math.cos(angle) * radius, baseHeight + depth * .47, Math.sin(angle) * radius]
      const flags = path.classify(column)
      highlights[i] = flags.ramp
      if (rampEdges) rampEdges[i] = flags.edge
      for (let axis = 0; axis < 3; axis++) {
        const offset = axis === 0 ? config.morphOffsetX : axis === 1 ? config.morphOffsetY : config.morphOffsetZ
        target[i * 3 + axis] = point[axis] * config.morphScale + offset
      }
    }
  }
}
