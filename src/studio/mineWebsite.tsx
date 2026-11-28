import { createContext, useContext } from 'react'
import type { MineSiteConfig } from '../visuals/webgl/config/validateMineSiteConfig'
import { mineCameraElevation, mineCameraZoom } from '../visuals/webgl/config/mineCameraBounds'
import type { ExplorationAnnotation } from './explorationTrack'
import { parseOpeningGlow, type OpeningGlowProfiles } from './mineOpeningGlow'

export type Camera = Pick<MineSiteConfig, 'cameraZoom'|'cameraAzimuth'|'cameraElevation'> & { target?: [number, number, number]; followVehicle?: number; followOffset?: [number, number, number] }
export type CameraEasing = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out'
export type TrackAnnotation = { label:string; value:string; column:number; row:number }
export type TrackContent = { title:string; body:string; cardColumn:number; cardRow?:number; annotations:TrackAnnotation[]; records?:ExplorationAnnotation[] }
export type CameraStop = { id:string; name:string; camera:Camera; easing?:CameraEasing; content?:TrackContent }
export type MineWebsiteSettings = { enabled:boolean; pageAfter:number; width:number; x:number; y:number; start:Camera; end:Camera; endEasing?:CameraEasing; stops:CameraStop[]; openingGlow?:OpeningGlowProfiles }
export function cameraOf(config:MineSiteConfig):Camera { return {cameraZoom:config.cameraZoom,cameraAzimuth:config.cameraAzimuth,cameraElevation:config.cameraElevation} }
export function defaultWebsite(config:MineSiteConfig):MineWebsiteSettings { return {enabled:false,pageAfter:200,width:100,x:0,y:0,start:cameraOf(config),end:cameraOf(config),stops:[]} }
export function parseWebsite(value:unknown):MineWebsiteSettings {
  const v=value as MineWebsiteSettings
  const pageAfter=v?.pageAfter ?? 0, stops=v?.stops ?? []
  const number=(n:unknown,min:number,max:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max
  const easing=(value:unknown)=>value===undefined||typeof value==='string'&&['linear','ease-in','ease-out','ease-in-out'].includes(value)
  const records=(items:unknown)=>items===undefined||Array.isArray(items)&&items.length<=3&&items.every(a=>a&&typeof a.target==='string'&&/^(?:\d+:\d+|production-[a-z0-9-]{1,64})$/.test(a.target)&&typeof a.title==='string'&&a.title.length<=100&&Array.isArray(a.fields)&&a.fields.length<=6&&a.fields.every((f:unknown)=>Array.isArray(f)&&f.length===2&&f.every(v=>typeof v==='string'&&v.length<=100)))
  const content=(c:TrackContent|undefined)=>c===undefined||!!c&&typeof c==='object'&&typeof c.title==='string'&&c.title.length<=100&&typeof c.body==='string'&&c.body.length<=600&&Number.isInteger(c.cardColumn)&&c.cardColumn>=1&&c.cardColumn<=8&&(c.cardRow===undefined||Number.isInteger(c.cardRow)&&c.cardRow>=1&&c.cardRow<=8)&&records(c.records)&&Array.isArray(c.annotations)&&c.annotations.length<=2&&c.annotations.every(a=>!!a&&typeof a.label==='string'&&a.label.length<=80&&typeof a.value==='string'&&a.value.length<=100&&Number.isInteger(a.column)&&a.column>=1&&a.column<=10&&Number.isInteger(a.row)&&a.row>=2&&a.row<=9)
  const camera=(c:Camera)=>c&&number(c.cameraZoom,mineCameraZoom.min,mineCameraZoom.max)&&number(c.cameraAzimuth,-180,180)&&number(c.cameraElevation,mineCameraElevation.min,mineCameraElevation.max)&&(c.followVehicle===undefined||Number.isInteger(c.followVehicle)&&c.followVehicle>=0&&c.followVehicle<12)&&(c.followOffset===undefined||(Array.isArray(c.followOffset)&&c.followOffset.length===3&&c.followOffset.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=100)))&&(c.target===undefined||(Array.isArray(c.target)&&c.target.length===3&&c.target.every(n=>typeof n==='number'&&Number.isFinite(n))))
  if(!v||typeof v.enabled!=='boolean'||!number(pageAfter,0,2000)||!number(v.width,25,150)||!number(v.x,-100,100)||!number(v.y,-100,100)||!camera(v.start)||!camera(v.end)||!easing(v.endEasing)||!Array.isArray(stops)||stops.length>25) throw Error('Invalid website settings.')
  const ids=new Set<string>()
  for(const stop of stops){
    if(!stop||typeof stop.id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(stop.id)||ids.has(stop.id)||typeof stop.name!=='string'||stop.name.length<1||stop.name.length>40||!camera(stop.camera)||!easing(stop.easing)||!content(stop.content)) throw Error('Invalid scroll stops.')
    ids.add(stop.id)
  }
  // Legacy timing fields are deliberately discarded; ordering and authored content survive.
  const {height: _height,openingGlow,...rest}=v as MineWebsiteSettings & {height?:number}
  return {...rest,pageAfter,...(openingGlow===undefined?{}:{openingGlow:parseOpeningGlow(openingGlow)}),stops:stops.map(stop=>{const {at:_at,hold:_hold,...step}=stop as CameraStop & {at?:number;hold?:number};return step})}
}
export function reorderCameraStops(stops: CameraStop[], from: number, to: number): CameraStop[] {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= stops.length || to >= stops.length || from === to) return stops
  const ordered = [...stops]
  ordered.splice(to, 0, ordered.splice(from, 1)[0])
  return ordered
}

export const milestoneDistance = 1600
export const milestoneHold = .2

export function milestoneProgress(progress:number, count:number):number {
  const n=Math.max(1,count),position=Math.max(0,Math.min(1,progress))*n,index=Math.min(Math.floor(position),n-1)
  const t=Math.max(0,Math.min(1,(position-index-milestoneHold)/(1-2*milestoneHold)))
  const transition=t*t*(3-2*t)
  return (index+transition)/n
}
export function cameraAt(settings:MineWebsiteSettings, progress:number, fallbackTarget?:readonly [number, number, number]):Camera {
  const points=[settings.start,...settings.stops.map(stop=>stop.camera),settings.end]
  const position=Math.max(0,Math.min(1,progress))*(points.length-1)
  const index=Math.min(Math.floor(position),points.length-2)
  const easing=index<settings.stops.length?settings.stops[index].easing:settings.endEasing
  return interpolate(points[index],points[index+1],easeProgress(position-index,easing),fallbackTarget)
}
export type VehicleFollow = { vehicle:number; weight:number; azimuth:number; elevation:number; offset?:[number,number,number] }
export function cameraFollowAt(settings:MineWebsiteSettings, progress:number):VehicleFollow[] {
  const points=[settings.start,...settings.stops.map(stop=>stop.camera),settings.end]
  const position=Math.max(0,Math.min(1,progress))*(points.length-1)
  const index=Math.min(Math.floor(position),points.length-2)
  const t=easeProgress(position-index,index<settings.stops.length?settings.stops[index].easing:settings.endEasing)
  const result:VehicleFollow[]=[]
  for(const [camera,weight] of [[points[index],1-t],[points[index+1],t]] as const) if(camera.followVehicle!==undefined&&weight>0) result.push({vehicle:camera.followVehicle,weight,azimuth:camera.cameraAzimuth,elevation:camera.cameraElevation,offset:camera.followOffset})
  return result
}
function easeProgress(t:number,easing:CameraEasing='linear'):number {
  if(easing==='ease-in')return t*t
  if(easing==='ease-out')return 1-(1-t)*(1-t)
  if(easing==='ease-in-out')return t<.5?2*t*t:1-2*(1-t)*(1-t)
  return t
}
function interpolate(a:Camera,b:Camera,t:number,fallback?:readonly [number,number,number]):Camera {
  const result:Camera={cameraZoom:a.cameraZoom+(b.cameraZoom-a.cameraZoom)*t,cameraAzimuth:a.cameraAzimuth+(b.cameraAzimuth-a.cameraAzimuth)*t,cameraElevation:a.cameraElevation+(b.cameraElevation-a.cameraElevation)*t}
  const from=a.target??fallback, to=b.target??fallback
  if(from&&to&&(a.target||b.target)) result.target=from.map((n,i)=>n+(to[i]-n)*t) as [number,number,number]
  return result
}
export const MineWebsiteContext=createContext<{settings:MineWebsiteSettings;editing:boolean;darkTechnical:boolean;backgroundColor:string;openingDarkness?:number;routePreset:'custom'|'financial'|'exploration'|'development'|'production';staticScene?:boolean;setProgress:(n:number)=>void;openingPlacement?:{width:number;x:number;y:number};setTrackProgress:(n:number)=>void;seek:{progress:number;serial:number}|null;viewport?:{width:number;height:number};setViewport?:(size:{width:number;height:number})=>void;compositionLabel?:string}|null>(null)
export const useMineWebsite=()=>useContext(MineWebsiteContext)
