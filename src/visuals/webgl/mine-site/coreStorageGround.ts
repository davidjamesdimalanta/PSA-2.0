import*as THREE from'three'
import source from'./sourceInstances.json'
import{coreStorageSources,type CoreStorageKind}from'./coreStorage'
import{coreStorageSceneMatrix,coreStorageScenePosition}from'./coreStoragePlacement'
import type{MineSiteConfig}from'../config/validateMineSiteConfig'
import type{Linework,V3}from'./linework'

/** Generated pavement must not occupy the source props' actual bearing footprints.
 * The diagram's pad datum remains .06; road routes and source anchors are retained. */
export function clearCoreStorageBearingFootprints(work:Linework,config:MineSiteConfig){
 const footprints:THREE.Box2[]=[]
 for(const item of source.items){
  const entry=Object.entries(coreStorageSources).find(([,s])=>s.masterId===item.master);if(!entry||config.objects[item.id]?.visible===false)continue
  const kind=entry[0]as CoreStorageKind,s=entry[1],matrix=coreStorageSceneMatrix(coreStorageScenePosition(item,kind),config.objects[item.id]?.heading??0)
  const ranges=kind==='rack'?[[0,2.25,.25,.5],[0,2.25,2.25,2.5]]:kind==='crate'?[[0,1.25,0,.25],[0,1.25,.75,1]]:[[0,s.u,0,s.v]]
  for(const[u0,u1,v0,v1]of ranges){const b=new THREE.Box2();for(const u of[u0,u1])for(const v of[v0,v1]){const p=new THREE.Vector3((v-s.v/2)*3,0,(s.u/2-u)*3).applyMatrix4(matrix);b.expandByPoint(new THREE.Vector2(p.x,p.z))}footprints.push(b.expandByScalar(1e-4))}
 }
 const data=work.layers.terrain,old=data.faces,colors=data.faceColors;data.faces=[];data.faceColors=[];data.faceNormals=[]
 const clip=(poly:V3[],axis:0|2,bound:number,keepGreater:boolean)=>{const out:V3[]=[];if(!poly.length)return out;const inside=(p:V3)=>keepGreater?p[axis]>=bound:p[axis]<=bound,intersect=(a:V3,b:V3):V3=>{const t=(bound-a[axis])/(b[axis]-a[axis]);return a.map((v,k)=>v+(b[k]-v)*t)as V3};let a=poly[poly.length-1];for(const b of poly){if(inside(b)){if(!inside(a))out.push(intersect(a,b));out.push(b)}else if(inside(a))out.push(intersect(a,b));a=b}return out}
 for(let i=0;i<old.length;i+=9){
  const triangle=[old.slice(i,i+3),old.slice(i+3,i+6),old.slice(i+6,i+9)]as V3[];let pieces=[triangle]
  if(triangle.every(p=>p[1]>.0601))for(const box of footprints){const next:V3[][]=[];for(const piece of pieces){const bounds=new THREE.Box2().setFromPoints(piece.map(p=>new THREE.Vector2(p[0],p[2])));if(!bounds.intersectsBox(box)){next.push(piece);continue}let inside=piece;for(const[axis,bound,greater]of[[0,box.min.x,true],[0,box.max.x,false],[2,box.min.y,true],[2,box.max.y,false]]as const){const outside=clip(inside,axis,bound,!greater);if(outside.length>=3)next.push(outside);inside=clip(inside,axis,bound,greater);if(!inside.length)break}}pieces=next;if(!pieces.length)break}
  for(const piece of pieces)work.face(piece,'terrain',colors[i]??1)
 }
}
