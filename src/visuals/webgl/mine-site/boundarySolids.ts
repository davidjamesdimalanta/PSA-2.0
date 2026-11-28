import * as THREE from 'three'
import {Linework,type V3,type Ink} from './linework'
export type PointMap=(p:V3)=>V3
/** Closed extrusion of a shared profile, including true void boundaries. */
export function extrudeU(g:Linework,point:PointMap,u0:number,u1:number,outline:number[][],holes:number[][][]=[],ink:Ink='structure') {
 const area=(p:number[][])=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)
 const outer=area(outline)>0?outline:[...outline].reverse(),inner=holes.map(p=>area(p)<0?p:[...p].reverse()),loops=[outer,...inner],all=loops.flat(),vs=all.map(p=>new THREE.Vector2(...p as [number,number])),tri=THREE.ShapeUtils.triangulateShape(outer.map(p=>new THREE.Vector2(...p as [number,number])),inner.map(l=>l.map(p=>new THREE.Vector2(...p as [number,number]))))
 const at=(u:number,p:number[])=>point([u,p[0],p[1]])
 for(const t of tri){g.face(t.map(i=>at(u0,vs[i].toArray())),ink);g.face([...t].reverse().map(i=>at(u1,vs[i].toArray())),ink)}
 for(const loop of loops){for(let i=0;i<loop.length;i++){const a=loop[i],b=loop[(i+1)%loop.length];g.face([at(u0,a),at(u1,a),at(u1,b),at(u0,b)],ink)}g.path(loop.map(p=>at(u0,p)),ink,true,false).path(loop.map(p=>at(u1,p)),ink,true,false)}
}
export function annulusU(g:Linework,point:PointMap,u0:number,u1:number,v:number,h:number,r:number,bore:number,ink:Ink='structure',n:number|number[]=48) {
 const angles=typeof n==='number'?Array.from({length:n},(_,i)=>i/n*Math.PI*2):n,ring=(radius:number)=>angles.map(a=>[v+radius*Math.cos(a),h+radius*Math.sin(a)])
 extrudeU(g,point,u0,u1,ring(r),bore>0?[ring(bore)]:[],ink)
}
/** Finite rectangular strip swept along a sampled path. No camera-facing runtime logic. */
export function ribbon(g:Linework,points:THREE.Vector3[],width:number,thickness:number,reference:THREE.Vector3,ink:Ink='activity') {
 const rings:V3[][]=[]
 for(let i=0;i<points.length;i++){const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize(),lateral=reference.clone().cross(tangent).normalize().multiplyScalar(width/2),normal=tangent.clone().cross(lateral).normalize().multiplyScalar(thickness/2),p=points[i];rings.push([p.clone().sub(lateral).sub(normal).toArray(),p.clone().sub(lateral).add(normal).toArray(),p.clone().add(lateral).add(normal).toArray(),p.clone().add(lateral).sub(normal).toArray()])}
 for(let i=1;i<rings.length;i++){const a=rings[i-1],b=rings[i];for(let j=0;j<4;j++){const k=(j+1)%4;g.face([a[j],b[j],b[k]],ink).face([a[j],b[k],a[k]],ink)}}
 g.face(rings[0],ink).face([...rings[rings.length-1]].reverse(),ink)
}
/** Closed finite circular wire, sharing each bend ring between adjacent segments. */
export function wire(g:Linework,points:THREE.Vector3[],radius:number,reference:THREE.Vector3,ink:Ink='structure',segments=8,closed=false) {
 const rings:V3[][]=[],count=points.length
 for(let i=0;i<count;i++){
  const tangent=points[closed?(i+1)%count:Math.min(i+1,count-1)].clone().sub(points[closed?(i+count-1)%count:Math.max(0,i-1)]).normalize(),b=reference.clone().addScaledVector(tangent,-reference.dot(tangent)).normalize(),c=b.clone().cross(tangent)
  rings.push(Array.from({length:segments},(_,j)=>points[i].clone().addScaledVector(b,Math.cos(j/segments*Math.PI*2)*radius).addScaledVector(c,Math.sin(j/segments*Math.PI*2)*radius).toArray()))
 }
 for(let i=0;i<(closed?count:count-1);i++)for(let j=0;j<segments;j++){const k=(j+1)%segments,a=rings[i],b=rings[(i+1)%count];g.face([a[j],b[j],b[k]],ink).face([a[j],b[k],a[k]],ink)}
 if(!closed)g.face(rings[0],ink).face([...rings[count-1]].reverse(),ink)
}
