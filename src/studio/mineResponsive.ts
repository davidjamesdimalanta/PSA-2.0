import { cameraAt, cameraFollowAt, parseWebsite, type Camera, type MineWebsiteSettings } from './mineWebsite'
import { mineCameraElevation, mineCameraZoom } from '../visuals/webgl/config/mineCameraBounds'

export const compositionIds = ['desktop', 'tablet', 'mobileLandscape', 'phone'] as const
export type CompositionId = typeof compositionIds[number]
export type Placement = { width: number; x: number; y: number }
export type CompositionFrame = { camera: Camera; placement: Placement }
export type MineComposition = { start: CompositionFrame; end: CompositionFrame; stops: Record<string, CompositionFrame> }
export const compositionNames: Record<CompositionId, string> = {
  desktop: 'Desktop', tablet: 'Tablet', mobileLandscape: 'Mobile landscape', phone: 'Mobile portrait',
}
export const compositionBreakpoints = Object.freeze({ phone: 479, mobileLandscape: 767, tablet: 991 })
export function compositionAtWidth(width: number): CompositionId {
  if (width <= compositionBreakpoints.phone) return 'phone'
  if (width <= compositionBreakpoints.mobileLandscape) return 'mobileLandscape'
  if (width <= compositionBreakpoints.tablet) return 'tablet'
  return 'desktop'
}
export type ResponsiveCompositions = {
  version: 2
  breakpoints: typeof compositionBreakpoints
  profiles: { desktop: MineComposition } & Partial<Record<Exclude<CompositionId, 'desktop'> | 'tallDesktop', MineComposition>>
}
export type CompositionPoint = { type: 'start' | 'end' } | { type: 'stop'; id: string }
export type ProfileWeights = Partial<Record<CompositionId, number>>
export type WeightedFollow = { vehicle: number; weight: number; azimuth: number; elevation: number; offset?: [number, number, number] }
export type ResolvedFrame = { camera: Camera; placement: Placement; follow: WeightedFollow[]; weights: ProfileWeights }

/** Bound the active route widths at this viewport; scroll interpolation stays inside this host. */
export function compositionCanvasBaseWidth(value: ResponsiveCompositions, viewportWidth:number, _viewportHeight:number, profile:CompositionId|'auto'='auto'): number {
  const active = profile === 'auto' ? compositionAtWidth(viewportWidth) : profile
  const { start, end, stops } = value.profiles[active] ?? value.profiles.desktop
  return Math.max(100, start.placement.width, end.placement.width, ...Object.values(stops).map(frame => frame.placement.width))
}

const numeric = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const vec = (v: unknown): v is [number, number, number] => Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && Number.isFinite(n))
const keysOnly = (value: Record<string, unknown>, allowed: readonly string[]) => {
  if (Object.keys(value).some(key => !allowed.includes(key))) throw Error('Unknown responsive composition field.')
}
const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid responsive composition.')
  return value as Record<string, unknown>
}
function validateFrame(value: unknown) {
  const f=record(value); keysOnly(f,['camera','placement'])
  const c=record(f.camera), p=record(f.placement)
  // Legacy website validation permits extra camera fields. Keep them in the
  // authored object for lossless round trips; only known fields affect framing.
  keysOnly(p,['width','x','y'])
  if (!numeric(c.cameraZoom,mineCameraZoom.min,mineCameraZoom.max) || !numeric(c.cameraAzimuth,-180,180) || !numeric(c.cameraElevation,mineCameraElevation.min,mineCameraElevation.max) || (c.target!==undefined && !vec(c.target)) || (c.followVehicle!==undefined && (!Number.isInteger(c.followVehicle) || !numeric(c.followVehicle,0,11))) || (c.followOffset!==undefined && (!vec(c.followOffset) || c.followOffset.some(n=>Math.abs(n)>100))) || !numeric(p.width,25,150) || !numeric(p.x,-100,100) || !numeric(p.y,-100,100)) throw Error('Invalid responsive frame.')
}
/** Reject unknown fields and mismatched stop IDs, rather than silently losing future data. */
export function parseResponsiveCompositions(value: unknown, website: MineWebsiteSettings): ResponsiveCompositions {
  const root=record(value)
  if(root.version!==1 && root.version!==2) throw Error('Unsupported responsive composition version.')
  keysOnly(root,root.version===1?['version','profiles']:['version','breakpoints','profiles'])
  if (root.version===2) {
    const breakpoints=record(root.breakpoints)
    const keys=Object.keys(compositionBreakpoints) as (keyof typeof compositionBreakpoints)[]
    keysOnly(breakpoints,keys)
    if (keys.some(key=>breakpoints[key]!==compositionBreakpoints[key])) throw Error('Unsupported responsive breakpoints.')
  }
  // Keep the saved tall desktop frames for round trips. Desktop now owns all desktop widths.
  const profiles=record(root.profiles); keysOnly(profiles,[...compositionIds,'tallDesktop']); if(!profiles.desktop) throw Error('Missing desktop composition.')
  const expected=website.stops.map(stop=>stop.id).sort()
  for(const profile of Object.values(profiles)) {
    const p=record(profile); keysOnly(p,['start','end','stops']); validateFrame(p.start); validateFrame(p.end)
    const stops=record(p.stops), actual=Object.keys(stops).sort()
    if(JSON.stringify(actual)!==JSON.stringify(expected)) throw Error('Composition stop IDs do not match the route.')
    Object.values(stops).forEach(validateFrame)
  }
  return {version:2,breakpoints:compositionBreakpoints,profiles:structuredClone(profiles) as ResponsiveCompositions['profiles']}
}
/** Build an independent baseline. The supplied website object is never mutated. */
export function migrateResponsiveCompositions(website: MineWebsiteSettings): ResponsiveCompositions {
  const valid=parseWebsite(website), placement={width:valid.width,x:valid.x,y:valid.y}
  const frame=(camera:Camera):CompositionFrame=>({camera:structuredClone(camera),placement:{...placement}})
  const result={version:2,breakpoints:compositionBreakpoints,profiles:{desktop:{start:frame(valid.start),end:frame(valid.end),stops:Object.fromEntries(valid.stops.map(stop=>[stop.id,frame(stop.camera)]))}}}
  return parseResponsiveCompositions(result,valid)
}
export function duplicateComposition(value: ResponsiveCompositions, source: CompositionId, target: Exclude<CompositionId,'desktop'>, website: MineWebsiteSettings): ResponsiveCompositions {
  const result=parseResponsiveCompositions(value,website)
  if(result.profiles[target]) throw Error('Composition already exists.')
  const original=result.profiles[source]; if(!original) throw Error('Source composition does not exist.')
  result.profiles[target]=structuredClone(original)
  return result
}
export function setCompositionFrame(value: ResponsiveCompositions, profile: CompositionId, point: CompositionPoint, frame: CompositionFrame, website: MineWebsiteSettings): ResponsiveCompositions {
  const result=parseResponsiveCompositions(value,website), target=result.profiles[profile]
  if(!target) throw Error('Composition does not exist.')
  validateFrame(frame)
  if(point.type==='stop') { if(!Object.hasOwn(target.stops,point.id)) throw Error('Unknown stop.'); target.stops[point.id]=structuredClone(frame) }
  else target[point.type]=structuredClone(frame)
  return result
}
export function resetCompositionFrame(value: ResponsiveCompositions, profile: Exclude<CompositionId,'desktop'>, point: CompositionPoint, website: MineWebsiteSettings): ResponsiveCompositions {
  return setCompositionFrame(value,profile,point,frameAt(value.profiles.desktop,point),website)
}
/** Reconcile only after an explicit route edit; deletion requires an explicit opt-in. */
export function reconcileCompositionStops(value: ResponsiveCompositions, previous: MineWebsiteSettings, next: MineWebsiteSettings, removeDeleted=false, insertion?:{progress:number;fallbackTarget:readonly [number,number,number]}): ResponsiveCompositions {
  const result=parseResponsiveCompositions(value,previous)
  const nextIds=new Set(next.stops.map(stop=>stop.id))
  const removed=previous.stops.filter(stop=>!nextIds.has(stop.id))
  if(removed.length&&!removeDeleted) throw Error('Removing stops would remove their composition frames.')
  const oldIds=new Set(previous.stops.map(stop=>stop.id))
  for(const profile of Object.values(result.profiles)) {
    for(const stop of removed) delete profile.stops[stop.id]
    for(const stop of next.stops) if(!oldIds.has(stop.id)) {
      if(!insertion){profile.stops[stop.id]={camera:structuredClone(stop.camera),placement:structuredClone(profile.start.placement)};continue}
      const frames=[profile.start,...previous.stops.map(item=>profile.stops[item.id]),profile.end]
      const adapted={...previous,start:frames[0].camera,end:frames.at(-1)!.camera,stops:previous.stops.map((item,i)=>({...item,camera:frames[i+1].camera}))}
      const progress=Math.max(0,Math.min(1,insertion.progress)), position=progress*(frames.length-1),index=Math.min(Math.floor(position),frames.length-2)
      const raw=position-index,easing=index<previous.stops.length?previous.stops[index].easing:previous.endEasing
      const t=easing==='ease-in'?raw*raw:easing==='ease-out'?1-(1-raw)*(1-raw):easing==='ease-in-out'?(raw<.5?2*raw*raw:1-2*(1-raw)*(1-raw)):raw
      const a=frames[index].placement,b=frames[index+1].placement,mix=(x:number,y:number)=>x+(y-x)*t
      const camera=cameraAt(adapted,progress,insertion.fallbackTarget),follow=cameraFollowAt(adapted,progress).sort((x,y)=>y.weight-x.weight)[0]
      if(follow){camera.followVehicle=follow.vehicle;camera.followOffset=follow.offset}
      profile.stops[stop.id]={camera,placement:{width:mix(a.width,b.width),x:mix(a.x,b.x),y:mix(a.y,b.y)}}
    }
  }
  return parseResponsiveCompositions(result,next)
}
function frameAt(profile: MineComposition, point: CompositionPoint): CompositionFrame {
  if(point.type==='stop' && !Object.hasOwn(profile.stops,point.id)) throw Error('Unknown stop.')
  const frame=point.type==='stop'?profile.stops[point.id]:profile[point.type]
  if(!frame) throw Error('Unknown stop.')
  return frame
}
/** Missing authored profiles inherit Desktop without creating data. */
export function compositionWeights(width: number, height: number, value: ResponsiveCompositions): ProfileWeights {
  if(!numeric(width,1,100000) || !numeric(height,1,100000)) throw Error('Invalid viewport dimensions.')
  const profile=compositionAtWidth(width)
  return {[value.profiles[profile]?profile:'desktop']:1}
}

export function createCompositionResolver(value: ResponsiveCompositions, website: MineWebsiteSettings) {
  const safe=parseResponsiveCompositions(value,website)
  return (point: CompositionPoint, width: number, height: number, _fallbackTarget?: [number,number,number]): ResolvedFrame => {
    const profile=compositionAtWidth(width), selected=safe.profiles[profile]
    const {camera:{followVehicle,followOffset,...camera},placement}=structuredClone(frameAt(selected??safe.profiles.desktop,point))
    return {
      camera,placement,
      weights:compositionWeights(width,height,safe),
      follow:followVehicle===undefined?[]:[{vehicle:followVehicle,weight:1,azimuth:camera.cameraAzimuth,elevation:camera.cameraElevation,offset:followOffset}],
    }
  }
}

export function resolveCompositionFrame(value: ResponsiveCompositions, website: MineWebsiteSettings, point: CompositionPoint, width: number, height: number, fallbackTarget?: [number,number,number]): ResolvedFrame {
  return createCompositionResolver(value,website)(point,width,height,fallbackTarget)
}
