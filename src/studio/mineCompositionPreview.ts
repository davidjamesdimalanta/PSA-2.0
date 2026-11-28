import { cameraAt, type CameraEasing, type MineWebsiteSettings } from './mineWebsite'
import { createCompositionResolver, type CompositionId, type CompositionPoint, type Placement, type ResponsiveCompositions, type ResolvedFrame } from './mineResponsive'

const ease=(t:number,e?:CameraEasing)=>e==='ease-in'?t*t:e==='ease-out'?1-(1-t)*(1-t):e==='ease-in-out'?(t<.5?2*t*t:1-2*(1-t)*(1-t)):t
/** Prepare after route, profile or viewport changes; use progress without revalidating or layout reads. */
export function createCompositionPreview(website:MineWebsiteSettings, responsive:ResponsiveCompositions, profile:CompositionId|'auto', width:number, height:number, fallbackTarget:[number,number,number]) {
  const resolve=createCompositionResolver(responsive,website)
  const pointFrame=(point:CompositionPoint):ResolvedFrame=>{
    if(profile==='auto') return resolve(point,width,height,fallbackTarget)
    const selected=responsive.profiles[profile]
    if(!selected) throw Error('Composition does not exist.')
    const frame=point.type==='stop'?selected.stops[point.id]:selected[point.type]
    if(!frame) throw Error('Unknown stop.')
    const {followVehicle,followOffset,...camera}=frame.camera
    return {camera,placement:frame.placement,weights:{[profile]:1},follow:followVehicle===undefined?[]:[{vehicle:followVehicle,weight:1,azimuth:camera.cameraAzimuth,elevation:camera.cameraElevation,offset:followOffset}]}
  }
  const points:CompositionPoint[]=[{type:'start'},...website.stops.map(stop=>({type:'stop' as const,id:stop.id})),{type:'end'}]
  const frames=points.map(pointFrame)
  const adapted:MineWebsiteSettings={...website,start:frames[0].camera,end:frames.at(-1)!.camera,stops:website.stops.map((stop,i)=>({...stop,camera:frames[i+1].camera}))}
  function at(progress:number){
    const n=frames.length-1,position=Math.max(0,Math.min(1,progress))*n,index=Math.min(Math.floor(position),n-1)
    const t=ease(position-index,index<website.stops.length?website.stops[index].easing:website.endEasing)
    const a=frames[index],b=frames[index+1],mix=(a:number,b:number)=>a+(b-a)*t
    const placement:Placement={width:mix(a.placement.width,b.placement.width),x:mix(a.placement.x,b.placement.x),y:mix(a.placement.y,b.placement.y)}
    return {camera:cameraAt(adapted,progress,fallbackTarget),placement,follow:[...a.follow.map(f=>({...f,weight:f.weight*(1-t)})),...b.follow.map(f=>({...f,weight:f.weight*t}))].filter(f=>f.weight>0)}
  }
  return {at,pointFrame,adapted}
}
