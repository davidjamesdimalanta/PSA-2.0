import*as THREE from'three'
import source from'./sourceInstances.json'
import{vehiclePhysicalEnvelope,vehicleBearingDatum,vehicleSceneMatrix,vehicleScenePosition,isVehicleKind}from'./vehiclePlacement'
import{modelSpecs}from'./models'
import{replacedParkedTrucks}from'./roads'
import type{MineSiteConfig}from'../config/validateMineSiteConfig'
import type{Linework,V3}from'./linework'
/** Higher generated pavement must clear actual bearing parts; the source pad and
 * grade datums stay fixed. This uses actual tyre/belt/blade geometry, not spec boxes. */
export function clearVehicleBearingFootprints(work:Linework,config:MineSiteConfig){
 const footprints:{box:THREE.Box2;datum:number}[]=[]
 for(const item of source.items){const kind=modelSpecs[item.master].kind;if(!isVehicleKind(kind)||config.objects[item.id]?.visible===false||config.trafficCount>0&&replacedParkedTrucks.has(item.id)&&config.objects[item.id]?.visible!==true)continue;const heading=config.objects[item.id]?.heading??0,matrix=vehicleSceneMatrix(vehicleScenePosition(item,kind,heading,config.trafficScale),heading,config.trafficScale),datum=vehicleBearingDatum(item,kind,heading,config.trafficScale);for(const support of vehiclePhysicalEnvelope(kind).bearings){const b=support.bounds.clone().applyMatrix4(matrix);footprints.push({box:new THREE.Box2(new THREE.Vector2(b.min.x,b.min.z),new THREE.Vector2(b.max.x,b.max.z)).expandByScalar(1e-4),datum})}}
 const data=work.layers.terrain,old=data.faces,colors=data.faceColors;data.faces=[];data.faceColors=[];data.faceNormals=[]
 const clip=(poly:V3[],axis:0|2,bound:number,greater:boolean)=>{if(!poly.length)return[];const out:V3[]=[],inside=(p:V3)=>greater?p[axis]>=bound:p[axis]<=bound,intersection=(a:V3,b:V3):V3=>{const t=(bound-a[axis])/(b[axis]-a[axis]);return a.map((v,k)=>v+(b[k]-v)*t)as V3};let a=poly[poly.length-1];for(const b of poly){if(inside(b)){if(!inside(a))out.push(intersection(a,b));out.push(b)}else if(inside(a))out.push(intersection(a,b));a=b}return out}
 for(let i=0;i<old.length;i+=9){const triangle=[old.slice(i,i+3),old.slice(i+3,i+6),old.slice(i+6,i+9)]as V3[];let pieces=[triangle]
  for(const{box,datum}of footprints){if(!triangle.every(p=>p[1]>datum+1e-4))continue;const next:V3[][]=[];for(const piece of pieces){const b=new THREE.Box2().setFromPoints(piece.map(p=>new THREE.Vector2(p[0],p[2])));if(!b.intersectsBox(box)){next.push(piece);continue}let inner=piece;for(const[axis,bound,greater]of[[0,box.min.x,true],[0,box.max.x,false],[2,box.min.y,true],[2,box.max.y,false]]as const){const outside=clip(inner,axis,bound,!greater);if(outside.length>=3)next.push(outside);inner=clip(inner,axis,bound,greater);if(!inner.length)break}}pieces=next;if(!pieces.length)break}
  for(const piece of pieces)work.face(piece,'terrain',colors[i]??1)
 }
}
