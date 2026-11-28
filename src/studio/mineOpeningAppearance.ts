import { Color } from 'three'
import type { MineSiteConfig } from '../visuals/webgl/config/validateMineSiteConfig'

/** Copy appearance only; object layout, motion, routes and camera stay with the selected scene. */
export function withOpeningAppearance(scene:MineSiteConfig,light:MineSiteConfig):MineSiteConfig {
  const {hiFiColours: _oldColours,technicalLandmarks: _oldLandmarks,...base}=scene
  return {...base,backgroundColor:light.backgroundColor,surfaceColor:light.surfaceColor,structureColor:light.structureColor,dotColor:light.dotColor,terrainColor:light.terrainColor,activityColor:light.activityColor,equipmentLineColor:light.equipmentLineColor,terrainFillMix:light.terrainFillMix,terrainOpacity:light.terrainOpacity,colorTreatment:light.colorTreatment,...(light.technicalLandmarks?{technicalLandmarks:light.technicalLandmarks}:{}),...(light.hiFiColours?{hiFiColours:light.hiFiColours}:{})}
}
export function isLightOpening(step:number):boolean {return step<2}

/** Blend from the introduction stop to the first annotated stop. */
export function openingDarkness(progress:number, stopCount:number):number {
  const t=Math.max(0,Math.min(1,progress*(stopCount+1)-1))
  return t*t*(3-2*t)
}

export function blendOpeningAppearance(scene:MineSiteConfig,light:MineSiteConfig,amount:number):MineSiteConfig {
  const t=Math.max(0,Math.min(1,amount))
  if(t===0)return withOpeningAppearance(scene,light)
  if(t===1)return scene
  const color=(a:string,b:string)=>'#'+new Color(a).lerp(new Color(b),t).getHexString()
  const mix=(a:number,b:number)=>a+(b-a)*t
  return {...(t<.5?withOpeningAppearance(scene,light):scene),
    backgroundColor:color(light.backgroundColor,scene.backgroundColor),
    surfaceColor:color(light.surfaceColor,scene.surfaceColor),
    structureColor:color(light.structureColor,scene.structureColor),
    dotColor:color(light.dotColor,scene.dotColor),
    terrainColor:color(light.terrainColor,scene.terrainColor),
    activityColor:color(light.activityColor,scene.activityColor),
    equipmentLineColor:color(light.equipmentLineColor??light.structureColor,scene.equipmentLineColor??scene.structureColor),
    terrainFillMix:mix(light.terrainFillMix,scene.terrainFillMix),
    terrainOpacity:mix(light.terrainOpacity,scene.terrainOpacity),
  }
}

