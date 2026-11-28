import type { WaveConfig } from '../types'

export const STUDIO_RENDERER_VERSION = 5 as const
export const STUDIO_REFERENCE_WIDTH = 880 as const
export const STUDIO_PIXEL_RATIO_CAP = 2 as const

export type ExportedWaveConfig = WaveConfig & {
  runtime: {
    renderer: 'morph-field-studio'
    version: typeof STUDIO_RENDERER_VERSION
    deformation: 'price-galaxy' | 'stacked-area-mine' | 'waterfall-ore' | 'iceberg-volume' | 'simplex-twist' | 'sphere-union-dot-volume' | 'bar-chart-blanket-current' | 'pronto-parametric'
    projection: 'orthographic-reference-width' | 'perspective-volume'
    referenceWidth: typeof STUDIO_REFERENCE_WIDTH
    pixelRatioCap: typeof STUDIO_PIXEL_RATIO_CAP
  }
}

export function createExportConfig(config: WaveConfig): ExportedWaveConfig {
  return {
    ...config,
    runtime: {
      renderer: 'morph-field-studio',
      version: STUDIO_RENDERER_VERSION,
      deformation: config.surfaceShape === 'price' ? 'price-galaxy' : config.surfaceShape === 'stackedArea' ? 'stacked-area-mine' : config.surfaceShape === 'waterfall' ? 'waterfall-ore' : config.surfaceShape === 'iceberg' ? 'iceberg-volume' : config.surfaceShape === 'deswikPeaks'
        ? 'sphere-union-dot-volume'
        : config.surfaceShape === 'barChart'
          ? 'bar-chart-blanket-current'
          : ['insight', 'assetOrbit', 'supplyFlow', 'inventory'].includes(config.surfaceShape)
            ? 'pronto-parametric'
            : 'simplex-twist',
      projection: config.surfaceShape === 'price' ? 'perspective-volume' : 'orthographic-reference-width',
      referenceWidth: STUDIO_REFERENCE_WIDTH,
      pixelRatioCap: STUDIO_PIXEL_RATIO_CAP,
    },
  }
}

export function serializeExportConfig(config: WaveConfig) {
  return JSON.stringify(createExportConfig(config), null, 2)
}
