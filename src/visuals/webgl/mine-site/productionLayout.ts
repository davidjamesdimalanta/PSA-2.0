import type { MineSiteConfig } from '../config/validateMineSiteConfig'
import type { Linework, V3 } from './linework'
import { emitProductionIndustrial } from './productionIndustrial'
import { emitProductionSupport } from './productionSupport'

export { buildProductionEarthworks, productionTerrainColor } from './productionTerrain'

export function emitProductionLayout(work: Linework, ground: (x:number,z:number)=>number,
  anchors: Map<string,V3>, settings?: Pick<MineSiteConfig,'objects'|'artefacts'>) {
  emitProductionIndustrial(work, ground, anchors, settings)
  emitProductionSupport(work, ground, anchors, settings)
}
