import { parseMineSiteConfig, type MineSiteConfig } from '../visuals/webgl/config/validateMineSiteConfig'
import { mineHiFiLineColours } from '../visuals/webgl/mine-site/mineHiFiPalette'
import type { MineVisualVariant } from './mineWebsiteArtifact'

export function mineSitePresets(base:MineSiteConfig):Record<Exclude<MineVisualVariant, 'full-to-dark'>,MineSiteConfig>{
  const hiFi=parseMineSiteConfig({...base,name:'Hi-Fi',siteLayout:'hi-fi',terrainOpacity:1,terrainRelief:.65,terrainColor:mineHiFiLineColours.terrain,structureColor:mineHiFiLineColours.structure})
  const dark=parseDarkTechnicalPreset({...hiFi,name:'Dark technical',backgroundColor:'#303D47',surfaceColor:'#303D47',structureColor:'#0094F8',equipmentLineColor:'#0094F8',dotColor:'#0094F8',terrainColor:'#0094F8',activityColor:'#0094F8',terrainFillMix:.1})
  return {
    original:base,
    blue:parseMineSiteConfig({...base,name:'Blue terrain',terrainFillMix:.3,terrainColor:'#007FCF',terrainOpacity:1,equipmentLineColor:'#007FCF'}),
    full:parseMineSiteConfig({...base,name:'Full colour',colorTreatment:'full',structureColor:mineHiFiLineColours.structure,terrainColor:mineHiFiLineColours.terrain,terrainOpacity:1}),
    'hi-fi':{...hiFi,colorTreatment:'hi-fi'},
    'dark-technical':dark,
  }
}

export function productionMinePresets(base:MineSiteConfig) {
  const original={...base,name:'Production mine site',trafficCount:0,showRoutes:false,
    backgroundColor:'#FFFFFF',terrainOpacity:.38,lineOpacity:.62}
  const presets=mineSitePresets(original)
  // Keep the registered relief and the Development line weight throughout the walk.
  const appearance={terrainRelief:base.terrainRelief,lineOpacity:base.lineOpacity}
  return {...presets,
    'hi-fi':{...presets['hi-fi'],...appearance,backgroundColor:base.backgroundColor},
    'dark-technical':{...presets['dark-technical'],...appearance},
  }
}

export function parseHiFiPreset(value:unknown):MineSiteConfig {
  const config=parseMineSiteConfig(value)
  // Migrate the former blue-grey defaults without replacing authored colours.
  return {...config,colorTreatment:'hi-fi',
    terrainColor:config.terrainColor.toUpperCase()==='#B4C4CF'?mineHiFiLineColours.terrain:config.terrainColor,
    structureColor:config.structureColor.toUpperCase()==='#718591'?mineHiFiLineColours.structure:config.structureColor,
  }
}

export function parseDarkTechnicalPreset(value:unknown):MineSiteConfig {
  return {...parseMineSiteConfig(value),technicalLandmarks:true}
}

/** Old Studio sessions wrote every factory preset to storage, even before it was selected. */
export function restoreProductionAppearance(value:unknown,preset:MineSiteConfig):MineSiteConfig {
  const hiFi=preset.colorTreatment==='hi-fi'
  const saved=hiFi?parseHiFiPreset(value):parseDarkTechnicalPreset(value)
  const previous={...preset,backgroundColor:hiFi?'#FFFFFF':preset.backgroundColor,lineOpacity:.62,terrainRelief:.65}
  return JSON.stringify(saved)===JSON.stringify(previous)?preset:saved
}
