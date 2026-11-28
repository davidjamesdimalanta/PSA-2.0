import type { WaveConfig } from '../types'

export const MAX_SOURCE_POINT_COUNT = 64_512

export function getSourcePointCount(config: WaveConfig) {
  const baseCount = config.columns * config.rows
  if (config.surfaceShape !== 'cloud') return baseCount
  return Math.min(
    MAX_SOURCE_POINT_COUNT,
    Math.max(1, Math.round(baseCount * config.cloudDensity)),
  )
}
