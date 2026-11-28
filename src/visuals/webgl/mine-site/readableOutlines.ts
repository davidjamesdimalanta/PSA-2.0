import * as THREE from 'three'
import industrial from './industrialParts.json'
import equipment from './equipmentParts.json'
import {Linework,addLinework,type InkMaterials,type V3} from './linework'

type BandFeature={id:string;points:number[][];bandTriangles:number[][][];sourceStrokeWidthPx:number}
const features=new Map<string,BandFeature>([...industrial.features,...equipment.features].map(f=>[f.id,f as BandFeature]))

/** Clip the source centreline to its retained paint triangles. The line follows
 * the actual host plane/offset and never bridges a clipped opening or cut edge. */
export function bandCentreSegments(points:number[][],triangles:number[][][]){
 const segments:[V3,V3][]=[],planes=new Map<string,{offset:THREE.Vector3;intervals:[number,number][]}>()
 for(let j=1;j<points.length;j++){
  planes.clear();const a=new THREE.Vector3(...points[j-1]),b=new THREE.Vector3(...points[j]),direction=b.clone().sub(a)
  if(direction.lengthSq()<1e-14)continue
  for(const raw of triangles){
   const tri=raw.map(p=>new THREE.Vector3(...p)),normal=tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0]))
   if(normal.lengthSq()<1e-18)continue;normal.normalize()
   const distance=normal.dot(a.clone().sub(tri[0]))
   if(Math.abs(distance)>.001||Math.abs(normal.dot(direction))>1e-5)continue
   const offset=normal.clone().multiplyScalar(-distance),start=a.clone().add(offset);let lo=0,hi=1
   for(let k=0;k<3;k++){
    const edge=tri[(k+1)%3].clone().sub(tri[k]),d0=edge.clone().cross(start.clone().sub(tri[k])).dot(normal),delta=edge.clone().cross(direction).dot(normal)
    if(Math.abs(delta)<1e-12){if(d0<-1e-8){lo=1;hi=0;break}}else if(delta>0)lo=Math.max(lo,-d0/delta);else hi=Math.min(hi,-d0/delta)
   }
   if(hi-lo<1e-8)continue
   const key=[normal.x,normal.y,normal.z,normal.dot(tri[0])].map(n=>n.toFixed(5)).join(',')
   if(!planes.has(key))planes.set(key,{offset,intervals:[]});planes.get(key)!.intervals.push([lo,hi])
  }
  for(const{offset,intervals}of planes.values()){
   intervals.sort((p,q)=>p[0]-q[0]);const merged:[number,number][]=[]
   for(const interval of intervals){const previous=merged.at(-1);if(previous&&interval[0]<=previous[1]+1e-7)previous[1]=Math.max(previous[1],interval[1]);else merged.push([...interval])}
   for(const[lo,hi]of merged)segments.push([a.clone().addScaledVector(direction,lo).add(offset).toArray(),a.clone().addScaledVector(direction,hi).add(offset).toArray()])
  }
 }
 return segments
}

/** The finite furrow strips are simple paired triangles. Recover their painted
 * centre axes from the emitted buffers instead of duplicating source dimensions. */
function furrowSegments(mesh:THREE.Mesh){
 const p=mesh.geometry.getAttribute('position'),segments:[V3,V3][]=[]
 for(let i=0;i<p.count;i+=6){
  const vertices=[...new Map(Array.from({length:6},(_,j)=>new THREE.Vector3().fromBufferAttribute(p,i+j)).map(v=>[v.toArray().join(','),v])).values()]
  if(vertices.length!==4)continue
  const pairs:THREE.Vector3[][]=[];for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)pairs.push([vertices[a],vertices[b]])
  pairs.sort((a,b)=>a[0].distanceToSquared(a[1])-b[0].distanceToSquared(b[1]))
  const first=pairs[0],second=pairs.find(pair=>pair.every(v=>!first.includes(v)));if(!second)continue
  segments.push([first[0].clone().add(first[1]).multiplyScalar(.5).toArray(),second[0].clone().add(second[1]).multiplyScalar(.5).toArray()])
 }
 return segments
}

/** Runtime presentation only. Physical meshes and native surface bands stay
 * intact; a depth-tested one-pixel centreline matches the other scene outlines.
 * Attach before batching so source ownership and moving hosts remain intact. */
export function applyReadableOutlines(root:THREE.Group,materials:InkMaterials){
 if(root.userData.readableOutlines)return root.userData.readableOutlines as {features:number;segments:number}
 const targets:{mesh:THREE.Mesh;id:string;segments:[V3,V3][]}[]=[]
 root.traverse(o=>{
  if(!(o instanceof THREE.Mesh)||o.userData.ink!=='structure')return
  const id=o.userData.featureId??o.parent?.userData.featureId,feature=features.get(id)
  if(feature)targets.push({mesh:o,id,segments:bandCentreSegments(feature.points,feature.bandTriangles)})
  else if(id==='windrow/furrows')targets.push({mesh:o,id,segments:furrowSegments(o)})
 })
 let count=0
 for(const{mesh,id,segments}of targets){
  if(!segments.length)throw new Error('Source paint has no readable centreline: '+id)
  const work=new Linework();for(const[a,b]of segments)work.line(a,b,'structure',false)
  const group=new THREE.Group();group.name=id+'/screen-outline';group.userData.featureId=id;group.userData.hostPartId=mesh.userData.hostPartId??mesh.userData.partId??mesh.parent?.userData.hostPartId
  addLinework(group,work,materials)
  for(const child of group.children){child.userData.featureId=id;child.userData.partId=group.userData.hostPartId;child.userData.hostPartId=group.userData.hostPartId;child.userData.readableOutline=true}
  mesh.parent!.add(group);count+=segments.length
 }
 const stats={features:targets.length,segments:count};root.userData.readableOutlines=stats;return stats
}
