import type { SurfaceShape } from '../types'

export function isMorphChartSurface(shape: SurfaceShape) {
  return shape === 'waterfall' || shape === 'stackedArea'
}
