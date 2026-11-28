import { productionDrill, productionNativePlacements } from '../mine-site/productionPlacements'
import { mineHiFiColours, type MinePalette } from '../mine-site/mineHiFiPalette'
import { mineCameraElevation, mineCameraZoom } from './mineCameraBounds'
import {parseArtefactOverrides,type ArtefactOverrides} from '../mine-site/artefactSettings'
import type { ConfigIssue } from './validateWaveConfig'
import source from '../mine-site/sourceInstances.json'
import approvedDevelopment from '../mine-site/developmentLayout.json'
import defaults from './mineSiteConfig.json'
import {stationIds} from '../mine-site/roads'
import { budgetGroundKey, mineSitePointCount } from '../mine-site/metrics'

export const mineNumberControls = {
  pointSize: { label: 'Dot size', min: 0.5, max: 4, step: 0.05 },
  dotSpacing: { label: 'Structure spacing', min: 0.7, max: 2, step: 0.05 },
  lineOpacity: { label: 'Line opacity', min: 0, max: 1, step: 0.01 },
  terrainFillMix: { label: 'Terrain fill', min: 0, max: 1, step: 0.05 },
  terrainOpacity: { label: 'Terrain opacity', min: 0, max: 1, step: 0.01 },
  terrainRelief: { label: 'Terrain relief', min: 0, max: 2, step: 0.05 },
  terrainSpacing: { label: 'Terrain spacing', min: 1.5, max: 5, step: 0.25 },
  trafficCount: { label: 'Moving vehicles', min: 0, max: 12, step: 1 },
  trafficScale: { label: 'Vehicle & machine scale', min: 0.3, max: 1, step: 0.01 },
  trafficSpeed: { label: 'Traffic speed', min: 0, max: 3, step: 0.05 },
  machineSpeed: { label: 'Machine speed', min: 0, max: 3, step: 0.05 },
  microMotion: { label: 'Motion amplitude', min: 0, max: 2, step: 0.05 },
  cameraAzimuth: { label: 'Camera rotation', min: -180, max: 180, step: 1 },
  cameraElevation: { label: 'Camera elevation', ...mineCameraElevation, step: 1 },
  cameraZoom: { label: 'Camera zoom', ...mineCameraZoom, step: 0.05 },
} as const
export type MineNumber = keyof typeof mineNumberControls
export type MineFocus = 'site' | 'camp' | 'core' | 'drills' | 'services'
export type MineObjectSetting = { visible: boolean; activity: number; heading: number }
export type MineStop = {station:string;duration:number}
export type MineRoute = { id: string; name: string; speed: number; stops: MineStop[] }
export type MineSiteConfig = Record<MineNumber, number> & {
  kind: 'mine-site'; schemaVersion:5; name: string
  equipmentLineColor: string | null; colorTreatment: 'source' | 'full' | 'hi-fi'; hiFiColours?: Partial<MinePalette>; technicalLandmarks?: true; siteLayout: 'original' | 'hi-fi'
  backgroundColor: string; surfaceColor:string; structureColor: string; dotColor: string; terrainColor: string; activityColor: string
  showFills:boolean; showDots: boolean; showLines: boolean; showTerrain: boolean; showVegetation: boolean; showRoads: boolean; showRoutes: boolean
  focus: MineFocus
  artefacts: ArtefactOverrides
  objects: Record<string, MineObjectSetting>
  routes: MineRoute[]
}
const colors = ['surfaceColor','backgroundColor', 'structureColor', 'dotColor', 'terrainColor', 'activityColor'] as const
const toggles = ['showFills','showDots', 'showLines', 'showTerrain', 'showVegetation', 'showRoads', 'showRoutes'] as const
const objectIds = new Set([productionDrill.id, ...productionNativePlacements.map(item=>item.id), ...source.items.map(item => item.id), ...approvedDevelopment.objects.filter(item=>item.runtimeMaster&&!item.legacyId).map(item=>item.id)])
// Several editor presets coexist. Keep their expensive geometry counts instead of
// rebuilding the entire scene whenever validation alternates between presets.
const budgetCounts=new Map<string,number>()
const budgetCacheLimit=24
export function validateMineSiteConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: '$', message: 'Expected a mine-site preset.' }]
  const data = value as Record<string, unknown>, issues: ConfigIssue[] = []
  const add = (field: string, message: string) => issues.push({ field, message })
  if(data.schemaVersion!==5)add('schemaVersion','Expected version 5.')
  try{parseArtefactOverrides(data.artefacts)}catch(error){add('artefacts',String(error))}
  if (data.kind !== 'mine-site') add('kind', 'Expected mine-site.')
  if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 80) add('name', 'Expected 1–80 characters.')
  for (const [key, rule] of Object.entries(mineNumberControls)) {
    const n = data[key]
    if (typeof n !== 'number' || !Number.isFinite(n) || n < rule.min || n > rule.max || key === 'trafficCount' && !Number.isInteger(n)) add(key, `Expected ${rule.min}–${rule.max}${key === 'trafficCount' ? ' (integer)' : ''}.`)
  }
  colors.forEach(key => { if (typeof data[key] !== 'string' || !/^#[\da-f]{6}$/i.test(data[key])) add(key, 'Expected six-digit hex colour.') })
  if (data.equipmentLineColor !== null && (typeof data.equipmentLineColor !== 'string' || !/^#[\da-f]{6}$/i.test(data.equipmentLineColor))) add('equipmentLineColor', 'Expected a six-digit hex colour or null.')
  if (!['original','hi-fi'].includes(String(data.siteLayout))) add('siteLayout', 'Expected original or hi-fi.')
  if (!['source','full','hi-fi'].includes(String(data.colorTreatment))) add('colorTreatment', 'Expected source, full or hi-fi.')
  if (data.technicalLandmarks !== undefined && data.technicalLandmarks !== true) add('technicalLandmarks', 'Expected true or an omitted field.')
  if (data.hiFiColours !== undefined) {
    if (!data.hiFiColours || typeof data.hiFiColours !== 'object' || Array.isArray(data.hiFiColours)) add('hiFiColours', 'Expected a colour palette.')
    else for (const [role, colour] of Object.entries(data.hiFiColours)) {
      if (!Object.hasOwn(mineHiFiColours, role)) add(`hiFiColours.${role}`, 'Unknown colour role.')
      else if (typeof colour !== 'string' || !/^#[\da-f]{6}$/i.test(colour)) add(`hiFiColours.${role}`, 'Expected six-digit hex colour.')
    }
  }
  toggles.forEach(key => { if (typeof data[key] !== 'boolean') add(key, 'Expected a boolean.') })
  if (!['site', 'camp', 'core', 'drills', 'services'].includes(String(data.focus))) add('focus', 'Unknown camera view.')
  if (!data.objects || typeof data.objects !== 'object' || Array.isArray(data.objects)) add('objects', 'Expected object settings.')
  else for (const [id, setting] of Object.entries(data.objects)) {
    if (!objectIds.has(id)) add(`objects.${id}`, 'Unknown Figma instance.')
    if (!setting || typeof setting !== 'object') { add(`objects.${id}`, 'Invalid object setting.'); continue }
    const s = setting as Record<string, unknown>
    if (typeof s.visible !== 'boolean' || typeof s.activity !== 'number' || !Number.isFinite(s.activity) || s.activity < 0 || s.activity > 2 || typeof s.heading !== 'number' || !Number.isFinite(s.heading) || Math.abs(s.heading) > 180 || Object.keys(s).some(k => !['visible', 'activity', 'heading'].includes(k))) add(`objects.${id}`, 'Expected visible, activity (0–2), heading (−180–180).')
  }
  if (!Array.isArray(data.routes) || data.routes.length < 1 || data.routes.length > 8) add('routes', 'Expected 1–8 routes.')
  else {
    const ids = new Set<string>()
    data.routes.forEach((route, i) => {
      const field = `routes.${i}`
      if (!route || typeof route !== 'object') { add(field, 'Invalid route.'); return }
      const r = route as MineRoute
      if (typeof r.id !== 'string' || !/^[a-z][\w-]{0,30}$/.test(r.id) || ids.has(r.id)) add(field, 'Expected a unique route ID.')
      ids.add(r.id)
      if (typeof r.name !== 'string' || !r.name.trim() || r.name.length > 80 || typeof r.speed !== 'number' || !Number.isFinite(r.speed) || r.speed < .1 || r.speed > 6) add(field, 'Invalid route name or speed (0.1–6).')
      if(!Array.isArray(r.stops)||r.stops.length<2||r.stops.length>8)add(field,'Expected 2–8 named stops.')
      else r.stops.forEach((stop,j)=>{
        if(!stop||typeof stop!=='object'||!stationIds.has(stop.station)||typeof stop.duration!=='number'||!Number.isFinite(stop.duration)||stop.duration<1||stop.duration>60||Object.keys(stop).some(k=>!['station','duration'].includes(k)))add(`${field}.stops.${j}`,'Expected a known station and dwell time of 1–60 seconds.')
        else if(stop.station===r.stops[(j+1)%r.stops.length]?.station)add(`${field}.stops.${j}`,'Consecutive stops must be different.')
      })
      if (Object.keys(r).some(k => !['id', 'name', 'speed', 'stops'].includes(k))) add(field, 'Unknown route field.')
    })
  }
  const known = new Set(['kind', 'schemaVersion','name', 'focus', 'objects', 'artefacts', 'routes', 'equipmentLineColor', 'colorTreatment', 'hiFiColours', 'technicalLandmarks', 'siteLayout', ...Object.keys(mineNumberControls), ...colors, ...toggles])
  Object.keys(data).forEach(key => { if (!known.has(key)) add(key, 'Unknown preset field.') })
  if(!issues.length){
    const config=data as MineSiteConfig,key=JSON.stringify([budgetGroundKey(config),config.trafficCount,config.routes.map(route=>route.stops.map(stop=>stop.station))])
    let budgetCount=budgetCounts.get(key)
    if(budgetCount===undefined){
      budgetCount=mineSitePointCount(config);budgetCounts.set(key,budgetCount)
      if(budgetCounts.size>budgetCacheLimit)budgetCounts.delete(budgetCounts.keys().next().value!)
    }
    if(budgetCount>64512)add('point budget',`This preset uses ${budgetCount.toLocaleString()} dots; increase spacing or reduce vehicles to stay within 64,512.`)
  }
  return issues
}
export function parseMineSiteConfig(value: unknown): MineSiteConfig {
  if(value&&typeof value==='object'&&!Array.isArray(value)&&'kind'in value&&value.kind==='mine-site'&&!('schemaVersion'in value)){
    // Upgrade the original free-form routes while retaining the user's visual settings.
    value={...value,schemaVersion:4,showFills:true,surfaceColor:defaults.surfaceColor,trafficScale:defaults.trafficScale,routes:structuredClone(defaults.routes)}
  }
  if(value&&typeof value==='object'&&!Array.isArray(value)&&'kind'in value&&value.kind==='mine-site'&&'schemaVersion'in value&&(value.schemaVersion===2||value.schemaVersion===3)){
    // Upgrade the old preview palette to the requested native paint treatment.
    // Retain camera, geometry, routes and version-3 vehicle/machine proportions.
    value={...value,schemaVersion:4,trafficScale:value.schemaVersion===2?defaults.trafficScale:('trafficScale'in value?value.trafficScale:defaults.trafficScale),...Object.fromEntries([...colors,'lineOpacity','terrainOpacity','showDots'].map(key=>[key,defaults[key as keyof typeof defaults]]))}
  }
  if(value&&typeof value==='object'&&!Array.isArray(value)&&'kind'in value&&value.kind==='mine-site'&&'schemaVersion'in value&&value.schemaVersion===4)value={...value,schemaVersion:5,artefacts:{}}
  if(value && typeof value==='object' && !Array.isArray(value) && !('terrainFillMix' in value)) value={...value,terrainFillMix:1}
  if(value && typeof value==='object' && !Array.isArray(value) && !('equipmentLineColor' in value)) value={...value,equipmentLineColor:null}
  if(value && typeof value==='object' && !Array.isArray(value) && !('colorTreatment' in value)) value={...value,colorTreatment:'source'}
  if(value && typeof value==='object' && !Array.isArray(value) && !('siteLayout' in value)) value={...value,siteLayout:'original'}
  const issues = validateMineSiteConfig(value)
  if (issues.length) throw new Error(issues.map(i => `${i.field}: ${i.message}`).join('\n'))
  return value as MineSiteConfig
}
