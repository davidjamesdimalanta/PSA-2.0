import*as THREE from'three'
import terrain from'./sourceTerrain.json'
import{siteToWorld as sourceToWorld,sitePixelScale as sourceScale}from'./siteLayout'
import{createVehicle,vehicleSources,isVehicleKind}from'./vehicles'
import type{ModelSpec}from'./models'
export{isVehicleKind}
export const vehicleSceneScale=2/3,vehicleSceneYaw=-Math.PI/2
const cache=new Map<string,{bounds:THREE.Box3;bearings:{partId:string;bounds:THREE.Box3;points:THREE.Vector3[]}[]}>()
/** Physical envelopes and actual zero-datum supports come from emitted triangles. */
export function vehiclePhysicalEnvelope(kind:string){
 let cached=cache.get(kind);if(cached)return cached
 if(!isVehicleKind(kind))throw Error('Unknown vehicle kind '+kind)
 const shared={line:new THREE.LineBasicMaterial(),dot:new THREE.ShaderMaterial(),fill:new THREE.MeshLambertMaterial()},model=createVehicle({kind:kind as ModelSpec['kind'],w:0,d:0,h:0},{structure:shared,terrain:shared,activity:shared},1),bounds=new THREE.Box3(),bearings:{partId:string;bounds:THREE.Box3;points:THREE.Vector3[]}[]=[]
 model.root.traverse(o=>{if(o instanceof THREE.Mesh&&!o.userData.featureId){const p=o.geometry.getAttribute('position')as THREE.BufferAttribute,b=new THREE.Box3().setFromBufferAttribute(p);bounds.union(b);if(Math.abs(b.min.y)<1e-6){const points:THREE.Vector3[]=[],seen=new Set<string>();for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i);if(Math.abs(v.y)>1e-6)continue;const key=v.toArray().join(',');if(!seen.has(key)){seen.add(key);points.push(v)}}bearings.push({partId:o.userData.partId,bounds:b,points})}}if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments||o instanceof THREE.Points)o.geometry.dispose()});Object.values(shared).forEach(m=>m.dispose());cached={bounds,bearings};cache.set(kind,cached);return cached
}
export const vehicleEnvelope=(kind:string)=>vehiclePhysicalEnvelope(kind).bounds.clone()
export function vehicleRootPixel(kind:string){const d=vehicleSources[kind];if(!d)throw Error('Unknown vehicle source '+kind);return[d.origin[0]+52.225*(d.center[0]-d.center[1]),d.origin[1]+30.1521*(d.center[0]+d.center[1])]}
export function vehicleSceneMatrix(position:number[],heading=0,scale=1){return new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),vehicleSceneYaw+THREE.MathUtils.degToRad(heading)),new THREE.Vector3().setScalar(vehicleSceneScale*scale))}
const pads=terrain.roads.filter(r=>r.sourceRole==='lot-hardstand').flatMap(r=>r.paths)
function inside(x:number,y:number,poly:number[][]){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/Math.max(1e-20,dx*dx+dy*dy)));if(Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<.01)return true;if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
/** A rigid vehicle uses one bearing datum. If any source support lies off the pad,
 * it bears on nominal grade and higher pavement is relieved beneath its supports.
 * sourceToWorld's depth-ray shift preserves the source projected anchor. */
export function vehicleBearingDatum(item:{x:number;y:number},kind:string,heading=0,scale=1){const rp=vehicleRootPixel(kind),matrix=vehicleSceneMatrix(sourceToWorld(item.x+rp[0],item.y+rp[1],0),heading,scale),supports=vehiclePhysicalEnvelope(kind).bearings.flatMap(b=>b.points);if(!supports.length)throw Error('Vehicle has no emitted bearing supports '+kind);return supports.every(local=>{const p=local.clone().applyMatrix4(matrix),x=(p.x-p.z)*Math.sqrt(3)*sourceScale/2+4800,y=(p.x+p.z)*sourceScale/2+2050;return pads.some(poly=>inside(x,y,poly))})?.06:-.18}
export function vehicleScenePosition(item:{x:number;y:number},kind:string,heading=0,scale=1){const rp=vehicleRootPixel(kind);return sourceToWorld(item.x+rp[0],item.y+rp[1],vehicleBearingDatum(item,kind,heading,scale))}
