import*as THREE from'three'
import source from'./sourceInstances.json'
import{boundaryScenePosition}from'./siteBoundaryPlacement'
import type{MineSiteConfig}from'../config/validateMineSiteConfig'
import type{Linework,V3}from'./linework'
/** Pavement/working surfaces terminate at these actual bearing footprints.
 * Their source geometry and road node/routes remain intact. */
export function clearBoundaryBearingFootprints(work:Linework,config:MineSiteConfig){
 const footprints:{box:THREE.Box2;above:number}[]=[]
 for(const item of source.items){
  if(config.objects[item.id]?.visible===false)continue
  const ranges=item.master==='5552:7481'?[[-.5,.5,-2.5,-1.5],[-.5,.5,2.5,3.5]]:item.id==='5661:27872'?[[-3,3,-1.5,1.5]]:[]
  const position=boundaryScenePosition(item);if(!ranges.length||!position)continue
  const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(config.objects[item.id]?.heading??0)),new THREE.Vector3(1,1,1))
  for(const[x0,x1,z0,z1]of ranges){const box=new THREE.Box2();for(const x of[x0,x1])for(const z of[z0,z1]){const p=new THREE.Vector3(x,0,z).applyMatrix4(matrix);box.expandByPoint(new THREE.Vector2(p.x,p.z))}footprints.push({box:box.expandByScalar(1e-4),above:-.1799})}
 }
 const data=work.layers.terrain,old=data.faces,colors=data.faceColors;data.faces=[];data.faceColors=[];data.faceNormals=[]
 const clip=(poly:V3[],axis:0|2,bound:number,keepGreater:boolean)=>{const out:V3[]=[];if(!poly.length)return out;const inside=(p:V3)=>keepGreater?p[axis]>=bound:p[axis]<=bound,intersect=(a:V3,b:V3):V3=>{const t=(bound-a[axis])/(b[axis]-a[axis]);return a.map((v,k)=>v+(b[k]-v)*t)as V3};let a=poly[poly.length-1];for(const b of poly){if(inside(b)){if(!inside(a))out.push(intersect(a,b));out.push(b)}else if(inside(a))out.push(intersect(a,b));a=b}return out}
 for(let i=0;i<old.length;i+=9){
  const triangle=[old.slice(i,i+3),old.slice(i+3,i+6),old.slice(i+6,i+9)]as V3[];let pieces=[triangle]
  if(triangle.every(p=>p[1]>-.1799))for(const{box,above}of footprints){if(!triangle.every(p=>p[1]>above))continue;const next:V3[][]=[];for(const piece of pieces){const bounds=new THREE.Box2().setFromPoints(piece.map(p=>new THREE.Vector2(p[0],p[2])));if(!bounds.intersectsBox(box)){next.push(piece);continue}let inside=piece;for(const[axis,bound,greater]of[[0,box.min.x,true],[0,box.max.x,false],[2,box.min.y,true],[2,box.max.y,false]]as const){const outside=clip(inside,axis,bound,!greater);if(outside.length>=3)next.push(outside);inside=clip(inside,axis,bound,greater);if(!inside.length)break}}pieces=next;if(!pieces.length)break}
  for(const piece of pieces)work.face(piece,'terrain',colors[i]??1)
 }
}
