import type { V3 } from './linework'
import { siteToWorld } from './siteLayout'

/** Registered Production drawing, in illustration units throughout. */
export function productionProjection(u: number, v: number, elevation: number): [number, number] {
  return [3850 + 52.225 * (u - v), 1850 + 30.1521 * (u + v) - 60.3042 * elevation]
}

/** A measured site pixel and its known authored elevation, in Three.js Y-up space. */
export function productionPoint(x: number, y: number, elevation: number): V3 {
  return siteToWorld(x, y, 3 * elevation)
}

export function productionWorld(u: number, v: number, elevation: number): V3 {
  const [x, y] = productionProjection(u, v, elevation)
  return productionPoint(x, y, elevation)
}

// The master is 9600 × 4200 pixels viewed at the PSA orthographic isometric angle.
const left = productionPoint(0, 2100, 0)
const right = productionPoint(9600, 2100, 0)
const width = Math.hypot(right[0] - left[0], right[2] - left[2])
export const productionSiteView = { target: productionPoint(4800, 2100, 0), span: width }
export const productionMasterAspect = 9600 / 4200
