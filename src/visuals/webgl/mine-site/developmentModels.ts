import { paintedRanges } from './paletteLinework'
import type { MineSiteConfig } from '../config/validateMineSiteConfig'
import type { emitProductionLayout } from './productionLayout'
import { productionTargets } from './productionPlacements'
import { Color, Vector3 } from 'three'
import stockpiles from './developmentStockpiles.json'
import { Linework, type Ink, type V3 } from './linework'
import { productionPoint } from './productionCoordinates'
import { siteToWorld } from './siteLayout'
import { developmentOccurrence, developmentOccurrences, occurrenceGroundPoint, type DevelopmentOccurrence } from './developmentLayout'
import { emitDevelopmentFacility } from './developmentFacilities'
import { developmentProcessingSource, emitDevelopmentProcessing, type DevelopmentProcessingKind } from './developmentProcessing'
import { minePartColour, recolourMineFaces } from './figmaMaterials'
import type { MineColourRole, MinePalette } from './mineHiFiPalette'
import { correctDevelopmentExcavatorMesh, developmentExcavatorParts } from './developmentExcavatorMotion'
import { developmentRampTruckParts } from './developmentRampMotion'
import { developmentRampTruckScale } from './developmentRampRoute'
import { developmentVehicleSource, emitDevelopmentVehicle, mountDevelopmentVehicle, settleDevelopmentVehicle, type DevelopmentVehicleKind } from './developmentVehicles'

// Keep these route keys stable for saved stops and exported Website artifacts.
export const developmentTargets = {
  excavator: '9204:8709',
  plant: '9204:8777',
  crusher: '9204:8749',
  steel: '9204:8774',
  feed: '9204:8758',
  office: '9204:8725',
  truck: '9204:8750',
} as const
export type DevelopmentTarget = typeof developmentTargets[keyof typeof developmentTargets]

/** Physical parts use the shared linework renderer and depth policy. Paint only
 * the faces emitted by a part so the preset still owns dots and line ink. */
function paint(work:Linework, color:string, build:()=>void, ink:Ink='structure') {
  const buffer=work.layers[ink].faceColors,start=buffer.length,{r,g,b}=new Color(color)
  build()
  for(let i=start;i<buffer.length;i+=3){buffer[i]=r;buffer[i+1]=g;buffer[i+2]=b}
}
const paintwork={steel:'#A8BBC7',concrete:'#B4C5D0',dark:'#587382'}
const plus=(a:V3,b:V3):V3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
function frame(origin:V3) {
  return (x:number,y:number,z:number):V3=>plus(origin,[x,y,z])
}
type Pose = ReturnType<typeof frame>
function box(w:Linework, at:Pose, x:number,y:number,z:number, width:number,height:number,depth:number,color:string,ink:Ink='structure') {
  const lo=[at(x,y,z),at(x+width,y,z),at(x+width,y,z+depth),at(x,y,z+depth)]
  const hi=[at(x,y+height,z),at(x+width,y+height,z),at(x+width,y+height,z+depth),at(x,y+height,z+depth)]
  shell(w,lo,hi,color,ink)
}
function shell(w:Linework, lo:V3[],hi:V3[],color:string,ink:Ink='structure',bottom=true,top=true) {
  paint(w,color,()=>{
    if(bottom)w.face(lo,ink)
    if(top)w.face([...hi].reverse(),ink)
    lo.forEach((p,i)=>{const j=(i+1)%lo.length;w.face([p,hi[i],hi[j],lo[j]],ink);w.line(p,hi[i],ink)})
    w.path(lo,ink,true).path(hi,ink,true)
  },ink)
}
function bar(w:Linework,a:V3,b:V3,thickness:number,color:string=paintwork.steel,ink:Ink='structure',thicknessY=thickness){
  const length=Math.hypot(b[0]-a[0],b[2]-a[2]), dx=length?(b[2]-a[2])/length*thickness/2:thickness/2, dz=length?(a[0]-b[0])/length*thickness/2:thickness/2
  if(length<1e-4){
    const base=a[1]<=b[1]?a:b
    box(w,frame(base),-thickness/2,0,-thickness/2,thickness,Math.abs(b[1]-a[1]),thickness,color,ink)
    return
  }
  const off:V3=[dx,0,dz],neg:V3=[-dx,0,-dz],up:V3=[0,thicknessY,0]
  const lo=[plus(a,off),plus(a,neg),plus(b,neg),plus(b,off)]
  shell(w,lo,lo.map(p=>plus(p,up)),color,ink)
}
/** Each staged beam has a finite concave I-section. */
function structuralSteelBundle(w:Linework,item:DevelopmentOccurrence,at:Pose) {
  for(const [i,u] of [.75,4.25].entries()){
    ownAssembly(w,item,()=>box(w,at,u,0,-.125,.25,.25,2.25,paintwork.concrete),'dunnage-'+(i+1))
  }
  const section=[
    [.25,0],[.25,.375],[.375,.375],[.375,.25],[.75,.25],[.75,.375],
    [.875,.375],[.875,0],[.75,0],[.75,.125],[.375,.125],[.375,0],
  ]
  for(const [i,v] of [0,.5,1,1.5].entries()){
    const ends=[0,5.5].map(u=>section.map(([y,z])=>at(u,y,v+z)))
    ownAssembly(w,item,()=>shell(w,ends[0],ends[1],paintwork.steel),'beam-'+(i+1))
  }
  for(const [i,u] of [1.5,4].entries()){
    const top=[at(u,.877,0),at(u,.877,1.877),at(u+.125,.877,1.877),at(u+.125,.877,0)]
    const near=[at(u,.25,1.877),at(u+.125,.25,1.877),top[2],top[1]]
    ownAssembly(w,item,()=>paint(w,paintwork.dark,()=>w.face(top).face(near).path(top,'structure',true).path(near,'structure',true)),'retaining-strap-'+(i+1))
  }
  return at(2.75,.875,1.1875)
}

type Ground=(x:number,z:number)=>number
const lift=([x,y,z]:V3)=>([u,v,h]:V3):V3=>[x+3*u,y+3*h,z+3*v]

function atDatum(item:DevelopmentOccurrence,ground:Ground,anchor=item.groundAnchor){
  const point=occurrenceGroundPoint(item,anchor)
  point[1]=ground(point[0],point[2])
  return point
}

function ownAssembly(work:Linework,item:Pick<DevelopmentOccurrence,'id'|'master'|'name'|'key'>,run:()=>void,partId=item.key){
  const layer=work.layers.structure,primitives=['faces','lines','dots'] as const
  const before=primitives.map(key=>layer[key].length/3)
  run()
  for(const [i,key] of primitives.entries()){
    const start=before[i],count=layer[key].length/3-start
    if(count)(work.ranges.structure[key]??=[]).push({sourceInstanceId:item.id,masterId:item.master,partId,sourcePath:item.name,start,count})
  }
}

/** Approved utility alignment from stage-continuity allocation/generate.py.
 * Footings query the finished Development landform independently of the pipes. */
function buildWaterCrossing(spacing:number,ground:Ground){
  const work=new Linework(spacing)
  const point=(u:number,v:number,h:number):V3=>{
    const [x,,z]=siteToWorld(3850+52.225*(u-v),1850+30.1521*(u+v))
    return [x,h*3,z]
  }
  const posts=[[65,-12],[63,-7],[58,0],[48,2],[48,14],[36,14],[36,18]]
  const pipe=[[62.5,-14,1.25],[65,-14,1.25],[65,-14,4.5],[65,-12,4.5],[63,-7,4.5],[58,0,4.5],[48,2,4.5],[48,14,4.5],[36,14,4.5],[36,18.5,4.5],[36,18.5,1.25]]
  for(const [u,v] of posts){
    const [x,,z]=point(u,v,0),base=ground(x,z)
    const at=frame([x,base,z])
    box(work,at,-.75,0,-.75,1.5,.375,1.5,paintwork.concrete)
    bar(work,[x,base+.375,z],point(u,v,4.25),.375)
    bar(work,point(u-.125,v-.125,4.25),point(u+1.125,v+1.125,4.25),.32)
  }
  for(const offset of [0,.5]){
    const points=pipe.map(([u,v,h],i)=>{
      const p=point(u+offset,v+offset,h)
      if(i===0||i===pipe.length-1)p[1]=ground(p[0],p[2])+1.1
      return p
    })
    for(let i=1;i<points.length;i++)bar(work,points[i-1],points[i],.34)
  }
  return work
}

function buildStockpiles(work:Linework,ground:Ground){
  const tiers=[
    {name:'Starter waste rock / Lower lift',base:0,top:.375},
    {name:'Starter waste rock / Active lift',base:.375,top:2.625},
    {name:'Rehabilitation topsoil / Shallow windrow',base:0,top:.75},
    {name:'ROM / Run-of-mine surge stockpile',base:0,top:3.75},
  ]
  for(const {name,base,top} of tiers){
    const faces=stockpiles.faces.filter(f=>f.name.startsWith(name))
    const sides=faces.filter(f=>f.name.includes('/ Batter'))
    const ring=sides.map(f=>siteToWorld(...f.points[0] as [number,number],base))
    const datum=ground(ring.reduce((sum,p)=>sum+p[0]/ring.length,0),ring.reduce((sum,p)=>sum+p[2]/ring.length,0))
    for(const f of faces){
      const cap=f.name.endsWith('/ Crest')
      const points=f.points.map(([x,y],i)=>{
        const height=cap||i>=2?top:base
        const p=siteToWorld(x,y,height)
        p[1]+=height===0?ground(p[0],p[2]):datum
        return p
      })
      const a=new Vector3(...points[0]),b=new Vector3(...points[1]),c=new Vector3(...points[2])
      if(b.sub(a).cross(c.sub(a)).y<0)points.reverse()
      ownAssembly(work,{
        id:stockpiles.sourceNode,master:stockpiles.sourceNode,key:f.id,name:f.name,
      },()=>paint(work,f.fill,()=>work.face(points).path(points,'structure',true,false)))
    }
    for(const p of ring)p[1]+=base===0?ground(p[0],p[2]):datum
    paint(work,'#bccbd1',()=>work.face(ring))
  }
}

function buildElectricalBarrier(work:Linework,ground:Ground){
  const owner={id:'9316:458061',master:'9316:458061',name:'Electrical equipment / Roadside barrier',key:'roadside-barrier'}
  const tops:V3[]=[]
  const feet=[[8739.57,3127.70],[8635.12,3188],[8530.67,3248.30],[8426.22,3308.61]]
  for(const [i,[x,y]] of feet.entries()){
    const [u,,v]=siteToWorld(x,y),h=ground(u,v)
    const bottom:V3=[u,h,v],top:V3=[u,h+1.5,v]
    ownAssembly(work,owner,()=>bar(work,bottom,top,.24),'9316:'+(458080+i))
    tops.push([u,h+1.125,v])
  }
  ownAssembly(work,owner,()=>tops.slice(1).forEach((p,i)=>bar(work,tops[i],p,.18)),'9316:458084')
}

const developmentKeys = new Map(developmentOccurrences.map(item=>[item.id,item.key]))
export function paintDevelopmentModels(works:Linework[],waterCrossing:Linework,palette:MinePalette,shaded:boolean){
  for(const work of works)for(const {sourceInstanceId,sourcePath,partId,hiFiRole,start,count} of paintedRanges(work,'structure').faces??[]){
    const key=sourceInstanceId===productionTargets.haulTruck?'mine-haul-truck':developmentKeys.get(sourceInstanceId??'')??''
    const part=sourcePath?.split('/').at(-1)?.toLowerCase()??''
    const fallback:MineColourRole=key in developmentVehicleSource||key==='tower-crane'?'machinery':
      key==='cabin-administration'||key==='shed-substation-building'?'buildings':
      sourceInstanceId===stockpiles.sourceNode||key==='aggregate-stockpile'?'rock':'metal'
    // Use the leaf name so a tyre's rim or a tank's footing keeps its own material.
    let role=minePartColour(part+' '+(partId?.split('.').at(-1)??''),fallback)
    if(sourceInstanceId==='production-reclaim-pool')role=/waterline|operating reclaim pool/i.test(part)?'water':'earth'
    if(sourceInstanceId==='production-sediment-sump')role=/operating water/i.test(part)?'water':/riser/i.test(part)?'metal':'earth'
    recolourMineFaces(work.layers.structure.faceColors,start,count,palette[shaded&&hiFiRole?hiFiRole:role],shaded)
  }
  const colours=waterCrossing.layers.structure.faceColors
  recolourMineFaces(colours,0,colours.length/3,palette.metal,shaded)
}

export function buildDevelopmentModels(spacing:number,ground:Ground,floorHeight:number,rampTruck:V3,rampDirection:number,articulate=false,production?:typeof emitProductionLayout,settings?:Pick<MineSiteConfig,'objects'|'artefacts'>){
  const work=new Linework(spacing),anchored=new Map<string,V3>()
  const trolley=articulate&&!production?new Linework(spacing):undefined
  let excavator:ReturnType<typeof developmentExcavatorParts>|undefined
  let rampMotion:ReturnType<typeof developmentRampTruckParts>|undefined
  function stageDatum(item:DevelopmentOccurrence,anchor=item.groundAnchor,elevation=1){
    if(!production)return atDatum(item,ground,anchor)
    const point=productionPoint(item.x+anchor[0],item.y+anchor[1],elevation)
    point[1]=ground(point[0],point[2])
    return point
  }
  const vehicle=(kind:DevelopmentVehicleKind)=>{
    const item=developmentOccurrence(kind),definition=developmentVehicleSource[kind]
    const origin=stageDatum(item,definition.groundAnchor)
    let mount=kind==='mine-haul-truck-descending'?
      mountDevelopmentVehicle(kind,ground,floorHeight,rampTruck,rampDirection):
      settleDevelopmentVehicle(kind,ground,{origin,yaw:0})
    if(articulate&&kind==='excavator-tracked'){
      excavator=developmentExcavatorParts(work,mount.origin)
      return emitDevelopmentVehicle(work,kind,item.id,mount,excavator.workFor,correctDevelopmentExcavatorMesh).anchors
    }
    if(articulate&&kind==='mine-haul-truck-descending'){
      mount=settleDevelopmentVehicle(kind,ground,{...mount,scale:developmentRampTruckScale})
      rampMotion=developmentRampTruckParts(spacing,mount)
      return emitDevelopmentVehicle(rampMotion.body,kind,item.id,mount,rampMotion.workFor).anchors
    }
    return emitDevelopmentVehicle(work,kind,item.id,mount).anchors
  }

  if(!production){
    anchored.set(developmentTargets.excavator,vehicle('excavator-tracked').body!)
    vehicle('mine-haul-truck-descending')
    anchored.set(developmentTargets.truck,vehicle('mine-haul-truck').cab!)
    vehicle('wheel-loader-compact')
    vehicle('mobile-telescopic-crane')
  }
  const crusher=vehicle('crusher-and-conveyor')
  anchored.set(developmentTargets.crusher,crusher.body!)

  const screenKind='screen-transfer-conveyor'
  const screenItem=developmentOccurrence(screenKind)
  const screenOrigin=stageDatum(screenItem,developmentProcessingSource[screenKind].groundAnchor)
  const processing=(kind:DevelopmentProcessingKind)=>{
    const item=developmentOccurrence(kind)
    const origin=stageDatum(item,developmentProcessingSource[kind].groundAnchor)
    // The three frames share one slab datum at the material interfaces.
    origin[1]=screenOrigin[1]
    return emitDevelopmentProcessing(work,kind,lift(origin))
  }
  processing(screenKind)
  anchored.set(developmentTargets.feed,processing('crusher-to-screen-feed').body)
  if(!production)processing('aggregate-stockpile')

  for(const key of ['plant-steel-frame','tower-crane','cabin-administration','shed-substation-building','paired-process-vessels','circular-process-thickener','transformer']){
    if(production&&['tower-crane','plant-steel-frame','circular-process-thickener'].includes(key))continue
    const item=developmentOccurrence(key),mount=lift(stageDatum(item,item.groundAnchor,key==='cabin-administration'?2:1))
    emitDevelopmentFacility(work,item,mount,key==='tower-crane'?trolley:undefined)
    if(key==='plant-steel-frame')anchored.set(developmentTargets.plant,mount([6.5,4.5,6.5]))
    if(key==='cabin-administration')anchored.set(developmentTargets.office,mount([3.625,.75,1.25]))
  }
  if(production){
    production(work,ground,anchored,settings)
  }else{
    const steel=developmentOccurrence('structural-steel-bundle'),steelMount=lift(atDatum(steel,ground))
    anchored.set(developmentTargets.steel,structuralSteelBundle(work,steel,(u,h,v)=>steelMount([u,v,h])))
  }
  if(!production)buildStockpiles(work,ground)
  buildElectricalBarrier(work,ground)
  const waterCrossing=production?new Linework(spacing):buildWaterCrossing(spacing,ground)
  return {work,anchored,waterCrossing,excavator,rampMotion,trolley}
}
