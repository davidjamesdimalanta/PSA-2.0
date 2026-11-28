import * as THREE from 'three'
import source from './sourceInstances.json'
import partData from './servicesParts.json'
import{outsideReceivingColumn}from'./groundSurfaceCuts'
import {servicesScenePosition} from './siteServicesPlacement'
import type {MineSiteConfig} from '../config/validateMineSiteConfig'
import type {Linework,V3} from './linework'
/** Exact collar ring footprints from current physical enclosure buffers. */
function enclosureSeats(config:MineSiteConfig,heightAt?:(x:number,z:number)=>number){
 const seats:{polygon:V3[];bottom:number;bundPosition:V3;matrix:THREE.Matrix4}[]=[]
 for(const seat of partData.sceneFoundationReceivers){
  if(config.objects[seat.mountedSourceInstanceId]?.visible===false||config.objects[seat.hostSourceInstanceId]?.visible===false)continue
  const host=source.items.find(i=>i.id===seat.hostSourceInstanceId);if(!host||!source.items.some(i=>i.id===seat.mountedSourceInstanceId))continue;const position=servicesScenePosition(host)!;if(heightAt)position[1]=heightAt(position[0],position[2]);const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(config.objects[host.id]?.heading??0)),new THREE.Vector3(1,1,1)),raw=seat.nativeFootprint.map(([u,v])=>new THREE.Vector3(2*(u-3),2*seat.bottomNativeHeight,2*(v-2.25)).applyMatrix4(matrix)),center=raw.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/raw.length)
  // A .0001app excavation allowance retains contacts at Float32 ring extrema.
  const polygon=raw.map(p=>{const d=p.clone().sub(center);d.y=0;return p.clone().addScaledVector(d.normalize(),.0001).toArray() as V3})
  seats.push({polygon,bottom:position[1]+2*seat.bottomNativeHeight,bundPosition:position,matrix})
 }
 return seats
}
/** Subtract the actual convex mouths from nominal grade/pavement. The sump
 * remains open below grade; the bund floor supplies its own retained surface. */
export function clearServicesOpenings(work:Linework,config:MineSiteConfig){
 const cuts:THREE.Vector2[][]=[]
 for(const item of source.items){
  if(config.objects[item.id]?.visible===false)continue
  const extents=item.master==='5550:7483'?[2.5,1.75]:item.master==='5550:7482'?[6,4.5]:item.master==='5550:7484'?[1.5,1.5]:null,position=servicesScenePosition(item);if(!extents||!position)continue
  const [w,d]=extents,matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(config.objects[item.id]?.heading??0)),new THREE.Vector3(1,1,1))
  cuts.push([[-w,-d],[w,-d],[w,d],[-w,d]].map(([x,z])=>{const p=new THREE.Vector3(x,0,z).applyMatrix4(matrix);return new THREE.Vector2(p.x,p.z)}))
 }
 for(const seat of enclosureSeats(config))cuts.push(seat.polygon.map(p=>new THREE.Vector2(p[0],p[2])))
 const cross=(a:THREE.Vector2,b:THREE.Vector2,p:V3)=>(b.x-a.x)*(p[2]-a.y)-(b.y-a.y)*(p[0]-a.x)
 const clip=(poly:V3[],a:THREE.Vector2,b:THREE.Vector2,inside:boolean)=>{const out:V3[]=[];if(!poly.length)return out;let p=poly.at(-1)!;for(const q of poly){const dp=cross(a,b,p),dq=cross(a,b,q),ip=inside?dp>=0:dp<=0,iq=inside?dq>=0:dq<=0;if(ip!==iq){const t=dp/(dp-dq);out.push(p.map((v,k)=>v+(q[k]-v)*t) as V3)}if(iq)out.push(q);p=q}return out}
 for(const layer of Object.values(work.layers)){
  const faces=layer.faces,colors=layer.faceColors;layer.faces=[];layer.faceColors=[];layer.faceNormals=[]
  const keep=(polygon:V3[])=>{let pieces=[polygon];for(const cut of cuts){const next:V3[][]=[];for(const piece of pieces){let remaining=piece;for(let i=0;i<cut.length;i++){const a=cut[i],b=cut[(i+1)%cut.length],outside=clip(remaining,a,b,false);if(outside.length>=3)next.push(outside);remaining=clip(remaining,a,b,true);if(!remaining.length)break}}pieces=next}return pieces}
  const ink=Object.entries(work.layers).find(([,v])=>v===layer)![0] as 'terrain'|'structure'|'activity'
  for(let i=0;i<faces.length;i+=9)for(const p of keep([faces.slice(i,i+3),faces.slice(i+3,i+6),faces.slice(i+6,i+9)] as V3[]))work.face(p,ink,colors[i]??1)
  const dots=layer.dots;layer.dots=[];for(let i=0;i<dots.length;i+=3){const p=dots.slice(i,i+3) as V3;if(!cuts.some(c=>c.every((a,j)=>cross(a,c[(j+1)%c.length],p)>0)))layer.dots.push(...p)}
  // Existing source boundary/contour strokes are kept; surfaces establish depth.
 }
}
/** Actual nominal excavated bearing surfaces follow retained source geometry.
 * This defines only illustration grade/contact, without a geological claim. */
export function addServicesBearingBeds(grade:Linework,config:MineSiteConfig,heightAt?:(x:number,z:number)=>number){
 const seats=enclosureSeats(config,heightAt),cuts=seats.map(seat=>({footprint:seat.polygon.map(v=>[v[0],v[2]]as const),bottom:seat.bottom})),addFace=(polygon:V3[])=>{let pieces=[polygon];for(const cut of cuts)pieces=pieces.flatMap(p=>outsideReceivingColumn(p,cut.footprint,cut.bottom));for(const p of pieces)grade.face(p,'terrain')}
 const clip=(poly:V3[],axis:0|2,bound:number,greater:boolean)=>{const result:V3[]=[];if(!poly.length)return result;let a=poly.at(-1)!;for(const b of poly){const da=a[axis]-bound,db=b[axis]-bound,ia=greater?da>=0:da<=0,ib=greater?db>=0:db<=0;if(ia!==ib){const t=da/(da-db);result.push(a.map((v,k)=>v+(b[k]-v)*t) as V3)}if(ib)result.push(b);a=b}return result}
 for(const seat of enclosureSeats(config,heightAt)){
  const inverse=seat.matrix.clone().invert();let remaining=seat.polygon.map(p=>new THREE.Vector3(...p).applyMatrix4(inverse).toArray() as V3)
  for(const[axis,bound,greater]of[[0,-6,true],[0,6,false],[2,-4.5,true],[2,4.5,false]]as const){const outside=clip(remaining,axis,bound,!greater);if(outside.length>=3)grade.face([...outside].reverse().map(p=>new THREE.Vector3(...p).applyMatrix4(seat.matrix).toArray() as V3),'terrain');remaining=clip(remaining,axis,bound,greater);if(!remaining.length)break}
 }
 for(const item of source.items){
  if(config.objects[item.id]?.visible===false)continue
  const position=servicesScenePosition(item);if(!position||!['5550:7482','5550:7483','5550:7484'].includes(item.master))continue
  if(heightAt)position[1]=heightAt(position[0],position[2]);const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(config.objects[item.id]?.heading??0)),new THREE.Vector3(1,1,1))
  const point=(p:V3)=>new THREE.Vector3(...p).applyMatrix4(matrix).toArray() as V3
  if(item.master==='5550:7484'){addFace([[-1.5,0,1.5],[1.5,0,1.5],[1.5,0,-1.5],[-1.5,0,-1.5]].map(p=>point(p as V3)))}else if(item.master==='5550:7482'){
   const top:V3[]=[[-6,0,-4.5],[6,0,-4.5],[6,0,4.5],[-6,0,4.5]],bed=top.map(([x,,z])=>[x,-.12,z]as V3)
   addFace([...bed].reverse().map(point));for(let i=0;i<4;i++){const j=(i+1)%4;addFace([top[i],bed[i],bed[j],top[j]].map(point))}
  }else{
   const mouth:V3[]=[[-2.5,-.016,-1.75],[2.5,-.016,-1.75],[2.5,-.016,1.75],[-2.5,-.016,1.75]],floor:V3[]=[[-1.98,-1.056,-1.23],[1.98,-1.056,-1.23],[1.98,-1.056,1.23],[-1.98,-1.056,1.23]]
   addFace([...floor].reverse().map(point));for(let i=0;i<4;i++){const j=(i+1)%4;addFace([mouth[i],floor[i],floor[j],mouth[j]].map(point));const a=mouth[i],b=mouth[j];addFace([[a[0],0,a[2]],a,b,[b[0],0,b[2]]].map(p=>point(p as V3)))}
  }
 }
}
