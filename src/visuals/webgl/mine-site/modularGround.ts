import*as THREE from'three'
import source from'./sourceInstances.json'
import{modularByMaster}from'./modularBuildings'
import{modularSceneMatrix,modularScenePosition,modularPhysicalEnvelope}from'./modularPlacement'
import type{MineSiteConfig}from'../config/validateMineSiteConfig'
import type{Linework,V3}from'./linework'

/** Generated pavement must not occupy the source props' actual bearing footprints.
 * The diagram's pad datum remains .06; road routes and source anchors are retained. */
export function clearModularBearingFootprints(work:Linework,config:MineSiteConfig){
 const footprints:THREE.Box2[]=[]
 for(const item of source.items){
  if(!modularByMaster(item.master)||config.objects[item.id]?.visible===false)continue
  const matrix=modularSceneMatrix(modularScenePosition(item),config.objects[item.id]?.heading??0)
  for(const support of modularPhysicalEnvelope(item.master).bearings){const bounds=support.bounds.clone().applyMatrix4(matrix);footprints.push(new THREE.Box2(new THREE.Vector2(bounds.min.x,bounds.min.z),new THREE.Vector2(bounds.max.x,bounds.max.z)).expandByScalar(1e-4))}
 }
 const data=work.layers.terrain,old=data.faces,colors=data.faceColors;data.faces=[];data.faceColors=[];data.faceNormals=[]
 const clip=(poly:V3[],axis:0|2,bound:number,keepGreater:boolean)=>{const out:V3[]=[];if(!poly.length)return out;const inside=(p:V3)=>keepGreater?p[axis]>=bound:p[axis]<=bound,intersect=(a:V3,b:V3):V3=>{const t=(bound-a[axis])/(b[axis]-a[axis]);return a.map((v,k)=>v+(b[k]-v)*t)as V3};let a=poly[poly.length-1];for(const b of poly){if(inside(b)){if(!inside(a))out.push(intersect(a,b));out.push(b)}else if(inside(a))out.push(intersect(a,b));a=b}return out}
 for(let i=0;i<old.length;i+=9){
  const triangle=[old.slice(i,i+3),old.slice(i+3,i+6),old.slice(i+6,i+9)]as V3[];let pieces=[triangle]
  if(triangle.every(p=>p[1]>.0601))for(const box of footprints){const next:V3[][]=[];for(const piece of pieces){const bounds=new THREE.Box2().setFromPoints(piece.map(p=>new THREE.Vector2(p[0],p[2])));if(!bounds.intersectsBox(box)){next.push(piece);continue}let inside=piece;for(const[axis,bound,greater]of[[0,box.min.x,true],[0,box.max.x,false],[2,box.min.y,true],[2,box.max.y,false]]as const){const outside=clip(inside,axis,bound,!greater);if(outside.length>=3)next.push(outside);inside=clip(inside,axis,bound,greater);if(!inside.length)break}}pieces=next;if(!pieces.length)break}
  for(const piece of pieces)work.face(piece,'terrain',colors[i]??1)
 }
}
