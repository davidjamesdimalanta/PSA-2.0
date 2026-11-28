import { developmentPoint } from '../visuals/webgl/mine-site/developmentTerrain'
import { productionCameraTargets, productionTargets } from '../visuals/webgl/mine-site/productionPlacements'
import copy from './productionCopy.json'
import type { ExplorationAnnotation } from './explorationTrack'
import { parseWebsite, type Camera, type MineWebsiteSettings } from './mineWebsite'
import { compositionAtWidth, migrateResponsiveCompositions } from './mineResponsive'

export const productionPage = copy.page

const record = (target: string, title: string, ...fields: [string,string][]): ExplorationAnnotation => ({target,title,fields})
const records = [
  record(productionTargets.pit, 'Load and haul', ['Cost centre','MIN-HAUL'], ['Period','Sep 2026'], ['Actual','$482,600'], ['Budget','$465,000']),
  record(productionTargets.haulTruck, 'Work order WO-4821', ['Plant item','HT-01'], ['Description','2,000-hour service'], ['Status','Planned'], ['Due date','18 Sep 2026']),
  record(productionTargets.stores, 'Engine service kit', ['Item code','KIT-HT01'], ['Warehouse','MAIN'], ['Available','0 EA'], ['On order','2 EA']),
  record(productionTargets.receiving, 'Purchase order PO-1764', ['Item code','KIT-HT01'], ['Whse','MAIN'], ['Ordered','2 EA'], ['Received','2 EA']),
  record(productionTargets.haulTruck, 'Work order WO-4821', ['Plant item','HT-01'], ['Labour','$840'], ['Materials','$1,260'], ['Total cost','$2,100']),
  record(productionTargets.plant, 'Processing cost report', ['Period','Sep 2026'], ['Tonnes processed','185,000 t'], ['Actual cost','$1,998,000'], ['Cost per tonne','$10.80/t']),
]
const camera = (x:number,y:number,cameraZoom:number):Camera => ({target:developmentPoint(x,y),cameraAzimuth:45,cameraElevation:35.264,cameraZoom})
// Coordinates on the 2048-wide source review projection. Frame the subject beside the desktop record.
const subjects = ['pit','haulTruck','stores','receiving','haulTruck','plant'] as const
const questionCamera = (index:number, dx:number, dy:number, zoom:number):Camera => {
  const center=productionCameraTargets[subjects[index]], offset=developmentPoint(1024+dx,2050*2048/9600+dy)
  return {...camera(0,0,zoom),target:[center[0]+offset[0],center[1],center[2]+offset[2]]}
}
const wide=camera(1024,462,1.05)
export const productionWebsite:MineWebsiteSettings = {
  enabled:true,width:100,x:0,y:0,pageAfter:0,start:camera(675,450,.9),end:wide,endEasing:'ease-in-out',
  stops:[
    {id:'requirements',name:'Operating Requirements',camera:camera(840,140,.82)},
    ...copy.stops.map((s,i)=>({id:s.id,name:s.name,camera:questionCamera(i,-130,5,2.8),easing:'ease-in-out' as const,content:{
      title:s.title,body:s.body,records:[records[i]],annotations:[],cardColumn:1,
    }})),
  ],
}

// Checksums of the six former factory cards, in stop order.
const formerCopy=[2502133241, 3043740519, 3574543278, 2058373341, 2827686017, 3324000101]

// Old Studio sessions cached the factory route on first visit. Keep edited routes intact.
export function restoreProductionWebsite(value:unknown):MineWebsiteSettings {
  const saved=parseWebsite(value)
  const previous={...productionWebsite,start:wide,stops:productionWebsite.stops.map(stop=>
    stop.id==='requirements'?{...stop,camera:camera(1024,324,1.05)}:stop)}
  const updated={...saved,stops:saved.stops.map(stop=>{
    const index=copy.stops.findIndex(item=>item.id===stop.id)
    const content=stop.content, original=content?.records?.[0]
    if (!content||!original||content.records?.length!==1||original.target!==records[index]?.target) return stop
    // Match the exact former factory wording and fields, preserving edits and camera placement.
    const text=JSON.stringify([content.title,content.body,original.title,original.fields])
    let hash=2166136261
    for(let i=0;i<text.length;i++) hash=Math.imul(hash^text.charCodeAt(i),16777619)
    if ((hash>>>0)!==formerCopy[index]) return stop
    return {...stop,content:{...content,title:copy.stops[index].title,body:copy.stops[index].body,records:[records[index]]}}
  })}
  return JSON.stringify(updated)===JSON.stringify(previous)?structuredClone(productionWebsite):updated
}

export function productionCompositions(website:MineWebsiteSettings){
  const result=migrateResponsiveCompositions(website)
  const desktop=result.profiles.desktop
  for(const profile of ['phone','tablet','mobileLandscape'] as const){
    const portrait=profile!=='mobileLandscape'
    const zoom=profile==='phone'?1.35:profile==='tablet'?1.85:2.65
    const frame=structuredClone(desktop)
    frame.start.camera=portrait?camera(1024,462,profile==='tablet'?.56:1.02):camera(-310,980,.52)
    frame.end.camera=camera(1024,435,portrait?profile==='phone'?.40:.62:1.02)
    for(const stop of website.stops){
      const index=copy.stops.findIndex(s=>s.id===stop.id)
      if(stop.id==='requirements')frame.stops[stop.id].camera=portrait?camera(1024,324,frame.end.camera.cameraZoom):camera(-390,465,.49)
      else if(index>=0)frame.stops[stop.id].camera=questionCamera(index,portrait?0:-128,profile==='phone'?365:portrait?110:5,zoom)
    }
    result.profiles[profile]=frame
  }
  return result
}
export function productionStill(step:number,settings:MineWebsiteSettings,width:number){
  const id=step===0?'opening':settings.stops[step-1]?.id??'end'
  const known=id==='opening'||id==='end'||productionWebsite.stops.some(s=>s.id===id)
  return `/assets/production/walkthrough/${compositionAtWidth(width)}/${known?id:'requirements'}.webp`
}
