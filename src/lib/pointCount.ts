import { isMorphChartSurface } from './morphChart'
import type { WaveConfig } from '../types'
import { buildIcebergData } from './icebergGeometry'
import { getWaterfallData } from './waterfallGeometry'

export const MAX_SOURCE_POINT_COUNT = 64_512

export function getSourcePointCount(config: WaveConfig) {
  if (config.surfaceShape === 'price') return config.pricePointCount ?? 3200
  if (isMorphChartSurface(config.surfaceShape)) return getWaterfallData(config).count
  if (config.surfaceShape === 'iceberg') {
    const data = buildIcebergData(config.icebergDensity ?? 1.45, config.icebergTipDensity ?? 0.25)
    return (data.tip.dots.position.length + data.body.dots.position.length) / 3
  }
  const baseCount = config.columns * config.rows
  if (config.surfaceShape === 'deswikPeaks') {
    return Math.min(
      MAX_SOURCE_POINT_COUNT,
      Math.max(1, Math.round(baseCount * config.terrainLayers)),
    )
  }
  if (config.surfaceShape !== 'cloud') return baseCount
  return Math.min(
    MAX_SOURCE_POINT_COUNT,
    Math.max(1, Math.round(baseCount * config.cloudDensity)),
  )
}
