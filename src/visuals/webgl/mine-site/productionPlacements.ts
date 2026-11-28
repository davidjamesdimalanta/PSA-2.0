import { productionPoint } from './productionCoordinates'
import { productionWeighbridgePosition, westYardPoint } from './productionSupportLayout'

/** Production continues the approved Development coordinates, in Studio X/Z.
 * New occurrence IDs belong to Studio. Reused Figma master IDs retain their source identity. */
export const productionTargets = {
  pit: '9204:8709',
  haulTruck: 'production-ht-01',
  stores: '9315:454912',
  receiving: 'production-receiving-scale',
  plant: 'production-grinding-line',
} as const

export const productionNativePlacements = [
  { id: productionTargets.receiving, master: 'receiving-weighbridge', name:'Main Stores / Inbound vehicle weighbridge', x:productionWeighbridgePosition[0], z:productionWeighbridgePosition[2], heading:0 },
  { id:'production-reclaim-pump', master:'reclaim-pump-skid', name:'Process water / Reclaim pump and motor', x:75.139661, z:75.461228, heading:0 },
  { id: productionTargets.plant, master:'production-grinding-mill', name:'Processing / Grinding mill', x:128.889682, z:-29.043799, heading:90 },
] as const

// Centre of the retained rod's grade section relative to the installed carrier.
const collar = productionPoint(6105.62,1514.808275,-5.875)
export const productionDrill = {
  id:'production-grade-control-rig', master:'5447:2031',
  name:'Mine operations / Grade-control core sampling on the working floor',
  x:collar[0]+.75, z:collar[2]-8.25,
} as const

export const productionCameraTargets = {
  pit: productionPoint(6644,1650,-5.875), haulTruck:westYardPoint(18,13,2), stores:westYardPoint(25.5,4.875,2.1),
  receiving:productionWeighbridgePosition, plant:[128.89,9,-29.04],
} as const

export function productionDefaultHeading(id:string) {
  return productionNativePlacements.find(item=>item.id===id)?.heading ?? 0
}
export function isProductionNativeMaster(master:string) {
  return productionNativePlacements.some(item=>item.master===master)
}
