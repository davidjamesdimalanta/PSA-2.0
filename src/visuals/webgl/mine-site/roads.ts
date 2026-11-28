import {isEquipmentMaster,equipmentScenePosition,equipmentSceneEnvelope} from './equipmentPlacement'
import {isServicesMaster,servicesScenePosition,servicesSceneEnvelope} from './siteServicesPlacement'
import{vehicleScenePosition,vehicleSceneMatrix,vehicleEnvelope,isVehicleKind}from'./vehiclePlacement'
import {isIndustrialMaster,industrialScenePosition,industrialSceneEnvelope} from './industrialPlacement'
import {isStorageMaster,storageScenePosition,storageSceneEnvelope} from './storagePlacement'
import {modularScenePosition,modularSceneMatrix,modularEnvelope} from './modularPlacement'
import {isModularSpec} from './modularBuildings'
import {coreStorageScenePosition,coreStorageSceneMatrix,coreStorageEnvelope,isCoreStorageKind} from './coreStoragePlacement'
import {rigScenePosition,rigSceneMatrix} from './rigPlacement'
import {staticRigEnvelope} from './rigEnvelope'
import * as THREE from 'three'
import source from './sourceInstances.json'
import { modelSpecs } from './models'
import { siteToWorld as sourceToWorld, sitePixelScale as sourceScale, siteScale } from './siteLayout'
import {nearestClearPoint,detourSegment} from './roadRouting'

export type RoadNode={id:string;point:THREE.Vector3}
export type RoadEdge={from:string;to:string;length:number;lane:boolean}
export const roadNodes=new Map<string,RoadNode>()
export const roadEdges:RoadEdge[]=[]
// Two four-unit-wide support trucks plus a centre gap and outer shoulders.
export const roadHalfWidth=4.8
export const laneOffset=2.2
export const replacedParkedTrucks=new Set(['5661:22879'])
function node(id:string,point:number[]){roadNodes.set(id,{id,point:new THREE.Vector3(...sourceToWorld(point[0],point[1],.13))});return id}
function edge(a:string,b:string,lane=true,both=true){
  const length=roadNodes.get(a)!.point.distanceTo(roadNodes.get(b)!.point)
  roadEdges.push({from:a,to:b,length,lane});if(both)roadEdges.push({from:b,to:a,length,lane})
}
function chain(prefix:string,points:(string|number[])[],lane=true,both=true){
  const ids=points.map((p,i)=>typeof p==='string'?p:node(`${prefix}-${i}`,p))
  for(let i=1;i<ids.length;i++)edge(ids[i-1],ids[i],lane,both)
  return ids
}
// Shared junctions and centre lines taken from the Figma road outlines.
node('camp-j',[1325,1448]);node('warehouse-j',[2074,1880]);node('fuel-j',[3589,2754]);node('south-j',[4007,2996])
node('office-j',[4267,1974]);node('prospect-j',[4810,2502]);node('west-j',[6775,794.7]);node('central-j',[7349,1126]);node('east-j',[6409,2080])
// Give the core-yard climb a longer lowland approach after the 3x elevation
// change, retaining the fixed receiving-lot levels and all equipment footprints.
roadNodes.get('south-j')!.point.set(52,.13,92)
node('warehouse-aisle',[2014,2345]);node('workshop-aisle',[2180,2441]);node('core-aisle',[3440,2428]);node('fuel-aisle',[3630,3028]);node('camp-aisle',[2670,1681])
node('west-aisle',[6485,1000]);node('central-aisle',[7060,1293]);node('east-aisle',[6096,1840])
node('warehouse-return',[3066,2453])
chain('main',[[194,1202],[638,1224],[979,1369],'camp-j','warehouse-j','warehouse-return','fuel-j','south-j'])
chain('camp',['camp-j',[1740,1185],[1790,1180],'camp-aisle',[2910,1819]])
chain('office',['south-j',[4770,2551],'prospect-j',[4793,2477],'office-j',[3536,1548]])
chain('warehouse',['warehouse-j',[1774,2068],[1745,2110],[1774,2148],'warehouse-aisle','workshop-aisle',[2610,2685],[2668,2696],[2700,2690],[3066,2588],'warehouse-return'])
chain('core',['south-j',[4111,2935],[3947,2720],'core-aisle',[2962,2151]])
chain('fuel',['fuel-j',[3458,2842],[3418,2887],[3458,2928],'fuel-aisle',[3758,3083],[3790,3081],[3954,3026],'south-j'])
chain('prospect',['office-j',[4890,1550],[5160,1152],[6239,517],[6271,517],'west-j','central-j',[7590,1507],[7560,1541],[6987,1878],'east-j',[6040,2210],'prospect-j'])
chain('west',['west-j',[6670,855],'west-aisle'])
chain('central',['central-j',[7192,1216],'central-aisle'])
chain('east',['east-j',[6409,1970],[6252,1890],'east-aisle'])

// Traffic destinations retain their authored road coordinates. Null object IDs
// identify destinations whose historical parked source truck is absent.
export const stations=[
  {id:'western-pad',label:'Western drill pad',join:'west-aisle',object:'5661:22879',source:[6618,991]},
  {id:'central-pad',label:'Central drill pad',join:'central-aisle',object:null,source:[7205,1480]},
  {id:'eastern-pad',label:'Eastern drill pad',join:'east-aisle',object:null,source:[5756,1744]},
  {id:'warehouse',label:'Warehouse receiving',join:'warehouse-aisle',object:'5661:25267',source:[2040,2360]},
  {id:'workshop',label:'Maintenance workshop',join:'workshop-aisle',object:'5661:25940',source:[2180,2441]},
  {id:'core',label:'Core logging and dispatch',join:'core-aisle',object:'5661:24792',source:[3440,2428]},
  {id:'fuel',label:'Fuel services',join:'fuel-aisle',object:'5661:27883',source:[3630,3028]},
  {id:'camp',label:'Camp services',join:'camp-aisle',object:'5661:22260',source:[2670,1681]},
] as const
export type StationId=typeof stations[number]['id']
export const stationIds=new Set<string>(stations.map(s=>s.id))
const solidKinds=new Set(['module','office','mess','warehouse','workshop','logging','ablution','shed','shade','archive','container','tank','drum','rig','generator','treatment','fuel','sump','rack','crate','truck','utility','forklift','dozer','bund','bore'])
const rigBounds=staticRigEnvelope()
const obstacles=source.items.flatMap(item=>{
  const spec=modelSpecs[item.master];if((!solidKinds.has(spec.kind)&&!isEquipmentMaster(item.master))||replacedParkedTrucks.has(item.id))return []
  const p=isVehicleKind(spec.kind)?vehicleScenePosition(item,spec.kind):spec.kind==='rig'?rigScenePosition(item):isModularSpec(spec)?modularScenePosition(item):isCoreStorageKind(spec.kind)?coreStorageScenePosition(item,spec.kind):isStorageMaster(item.master)?storageScenePosition(item):isIndustrialMaster(item.master)?industrialScenePosition(item):isEquipmentMaster(item.master)?equipmentScenePosition(item):servicesScenePosition(item)??sourceToWorld(item.x+item.w/2,item.y+item.h-(spec.w+spec.d)*sourceScale/4)
  if(isVehicleKind(spec.kind)){const b=vehicleEnvelope(spec.kind).applyMatrix4(vehicleSceneMatrix(p)),margin=.9;return[new THREE.Box2(new THREE.Vector2(b.min.x-margin,b.min.z-margin),new THREE.Vector2(b.max.x+margin,b.max.z+margin))]}
  if(spec.kind==='rig'){const b=rigBounds.clone().applyMatrix4(rigSceneMatrix(p));return [new THREE.Box2(new THREE.Vector2(b.min.x-2.4,b.min.z-2.4),new THREE.Vector2(b.max.x+2.4,b.max.z+2.4))]}
  if(isModularSpec(spec)){const b=modularEnvelope(item.master).applyMatrix4(modularSceneMatrix(p)),margin=.9;return [new THREE.Box2(new THREE.Vector2(b.min.x-margin,b.min.z-margin),new THREE.Vector2(b.max.x+margin,b.max.z+margin))]}
  if(isCoreStorageKind(spec.kind)){const b=coreStorageEnvelope(spec.kind).applyMatrix4(coreStorageSceneMatrix(p)),margin=.9;return [new THREE.Box2(new THREE.Vector2(b.min.x-margin,b.min.z-margin),new THREE.Vector2(b.max.x+margin,b.max.z+margin))]}
  if(isIndustrialMaster(item.master)){const b=industrialSceneEnvelope(item.master,p);return [new THREE.Box2(new THREE.Vector2(b.min.x-2.4,b.min.z-2.4),new THREE.Vector2(b.max.x+2.4,b.max.z+2.4))]}
  if(isStorageMaster(item.master)){const b=storageSceneEnvelope(item.master,p);return [new THREE.Box2(new THREE.Vector2(b.min.x-2.4,b.min.z-2.4),new THREE.Vector2(b.max.x+2.4,b.max.z+2.4))]}
  if(isEquipmentMaster(item.master)){const b=equipmentSceneEnvelope(item.master,p);return [new THREE.Box2(new THREE.Vector2(b.min.x-2.4,b.min.z-2.4),new THREE.Vector2(b.max.x+2.4,b.max.z+2.4))]}
  if(isServicesMaster(item.master)){const b=servicesSceneEnvelope(item),margin=2.5;return [new THREE.Box2(new THREE.Vector2(b.min.x-margin,b.min.z-margin),new THREE.Vector2(b.max.x+margin,b.max.z+margin))]}
  return [new THREE.Box2(new THREE.Vector2(p[0]-spec.w/2-.9,p[2]-spec.d/2-.9),new THREE.Vector2(p[0]+spec.w/2+.9,p[2]+spec.d/2+.9))]
})
const clearanceEnvelopes=new Map<number,THREE.Box2[]>()
export function pathClearanceHits(points:THREE.Vector3[],clearance=0){
  let boxes=clearanceEnvelopes.get(clearance)
  if(!boxes){boxes=obstacles.map(b=>b.clone().expandByScalar(clearance));clearanceEnvelopes.set(clearance,boxes)}
  let count=0
  for(let i=1;i<points.length;i++){
    const steps=Math.ceil(points[i].distanceTo(points[i-1])/.5)
    for(let j=0;j<=steps;j++){const p=points[i-1].clone().lerp(points[i],j/Math.max(1,steps));if(boxes.some(b=>b.containsPoint(new THREE.Vector2(p.x,p.z))))count++}
  }
  return count
}
// Resolve the original diagram's icon/road overlaps before building either pavement or routes.
const roadObstacles=obstacles.map(box=>box.clone().expandByScalar(roadHalfWidth))
// Keep distinct registered junctions on distinct half-unit grid points. Large
// combined envelopes can otherwise map adjacent nodes to one point, producing
// a zero-length rendered segment and undefined route tangents.
const occupiedJunctions:THREE.Box2[]=[]
for(const n of roadNodes.values()){
 n.point.copy(nearestClearPoint(new THREE.Vector3(Math.round(n.point.x*2)/2,n.point.y,Math.round(n.point.z*2)/2),[...roadObstacles,...occupiedJunctions]))
 occupiedJunctions.push(new THREE.Box2(new THREE.Vector2(n.point.x-.249,n.point.z-.249),new THREE.Vector2(n.point.x+.249,n.point.z+.249)))
}
const originalEdges=roadEdges.splice(0),detoured=new Set<string>()
for(const original of originalEdges){
  const key=[original.from,original.to].sort().join(':');if(detoured.has(key))continue;detoured.add(key)
  // Keep the camp aisle on its raised terrace. The old lower detour crossed the
  // wastewater platform and the warehouse throat, forcing a 3.75-unit drop in
  // about 15 units. Route around the upper side so the main road has ramp length.
  const campApproach=[original.from,original.to].includes('camp-2')&&[original.from,original.to].includes('camp-aisle')
  const reservedApproach=new THREE.Box2(new THREE.Vector2(-123,47),new THREE.Vector2(-60,76))
  const path=detourSegment(roadNodes.get(original.from)!.point,roadNodes.get(original.to)!.point,campApproach?[...roadObstacles,reservedApproach]:roadObstacles)
  const ids=path.map((p,i)=>{if(!i)return original.from;if(i===path.length-1)return original.to;const id=`detour-${detoured.size}-${i}`;roadNodes.set(id,{id,point:p});return id})
  for(let i=1;i<ids.length;i++)edge(ids[i-1],ids[i],original.lane)
}
export const stationBays=new Map<string,{point:THREE.Vector3;heading:number;clearanceHits:number}>()
// Each dock has a one-way arrival/departure loop. Trucks keep their heading at the stop.
for(const station of stations){
  const join=roadNodes.get(station.join)!.point,original=new THREE.Vector3(...sourceToWorld(station.source[0],station.source[1],.13))
  let best:{points:THREE.Vector3[];score:number;heading:number;collisions:number}|undefined
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const side of [-1,1])for(const offset of [0,2,-2,4,-4,6,-6,8,-8,12,-12,16,-16,24,-24])for(const advance of [0,3,-3,6,-6,9,-9,12,-12,18,-18,24,-24]){
    const forward=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle)),right=new THREE.Vector3(-forward.z,0,forward.x)
    const dock=original.clone().addScaledVector(right,offset).addScaledVector(forward,advance)
    const points=[join.clone(),dock.clone().addScaledVector(forward,-3.5*siteScale),dock,dock.clone().addScaledVector(forward,3.5*siteScale),dock.clone().addScaledVector(forward,3.5*siteScale).addScaledVector(right,side*2.2*siteScale),join.clone()]
    const collisions=pathClearanceHits(points,roadHalfWidth),score=collisions*10000+(Math.abs(offset)+Math.abs(advance))*4+points.reduce((n,p,i)=>i?n+p.distanceTo(points[i-1]):0,0)
    if(!best||score<best.score)best={points,score,heading:-angle,collisions}
  }
  const bay=best!,routed=[bay.points[0]]
  // A corrected rig footprint can expose an old bay's connecting segment.
  // Detour that segment while retaining its dock point and straight stop/departure.
  for(let i=1;i<bay.points.length;i++){try{routed.push(...detourSegment(bay.points[i-1],bay.points[i],roadObstacles).slice(1))}catch(error){throw new Error(`Cannot connect ${station.id} bay segment ${i}; candidate clearance hits ${bay.collisions}`,{cause:error})}}
  const ids=routed.map((p,i)=>{
    if(i===0||i===routed.length-1)return station.join
    const id=p.equals(bay.points[2])?station.id:`${station.id}-bay-${i}`;roadNodes.set(id,{id,point:p});return id
  })
  for(let i=1;i<ids.length;i++)edge(ids[i-1],ids[i],false,false)
  stationBays.set(station.id,{point:bay.points[2],heading:bay.heading,clearanceHits:pathClearanceHits(routed)})
}

export function shortestRoadPath(from:string,to:string){
  const distance=new Map<string,number>([[from,0]]),previous=new Map<string,RoadEdge>(),pending=new Set(roadNodes.keys())
  while(pending.size){
    let current:string|undefined,best=Infinity
    for(const id of pending){const d=distance.get(id)??Infinity;if(d<best){best=d;current=id}}
    if(!current)break
    if(current===to)break
    pending.delete(current)
    for(const edge of roadEdges.filter(e=>e.from===current)){
      const next=best+edge.length
      if(next<(distance.get(edge.to)??Infinity)){distance.set(edge.to,next);previous.set(edge.to,edge)}
    }
  }
  if(!distance.has(to))throw new Error(`No road between ${from} and ${to}`)
  const path:RoadEdge[]=[];let current=to
  while(current!==from){const edge=previous.get(current)!;path.unshift(edge);current=edge.from}
  return path
}

export function roundedRoadCurve(points:THREE.Vector3[],radius=.85*siteScale){
  const curve=new THREE.CurvePath<THREE.Vector3>();let last=points[0].clone()
  for(let i=1;i<points.length-1;i++){
    const p=points[i],before=points[i-1],after=points[i+1]
    const trim=Math.min(radius,p.distanceTo(before)*.22,p.distanceTo(after)*.22)
    const entry=p.clone().lerp(before,trim/Math.max(1e-8,p.distanceTo(before))),exit=p.clone().lerp(after,trim/Math.max(1e-8,p.distanceTo(after)))
    if(last.distanceTo(entry)>1e-6)curve.add(new THREE.LineCurve3(last,entry))
    if(entry.distanceTo(exit)>1e-6)curve.add(new THREE.QuadraticBezierCurve3(entry,p.clone(),exit))
    last=exit
  }
  if(last.distanceTo(points[points.length-1])>1e-6)curve.add(new THREE.LineCurve3(last,points[points.length-1].clone()))
  return curve
}
export function roadLeg(from:string,to:string){
  const path=shortestRoadPath(from,to),nodes=[path[0].from,...path.map(e=>e.to)]
  const centre=nodes.map(id=>roadNodes.get(id)!.point.clone())
  for(const laneWidth of [laneOffset,.6*siteScale,0]){
    const points=centre.map(p=>p.clone())
    for(let i=1;i<points.length-1;i++)if(path[i-1].lane&&path[i]?.lane){
      const tangent=centre[i+1].clone().sub(centre[i-1]).normalize()
      points[i].x+=tangent.z*laneWidth;points[i].z-=tangent.x*laneWidth
    }
    const curve=roundedRoadCurve(points,laneWidth?1.8*siteScale:.2)
    if(!pathClearanceHits(curve.getSpacedPoints(Math.ceil(curve.getLength()/.3))))return curve
  }
  throw new Error(`Road clearance failed between ${from} and ${to}`)

}
