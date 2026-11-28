import*as THREE from'three'
import{siteToWorld as sourceToWorld}from'./siteLayout'
import{modularByMaster,createModularBuilding}from'./modularBuildings'
export const modularSceneScale=2/3,modularSceneYaw=-Math.PI/2
export function modularRootPixel(master:string){const entry=modularByMaster(master);if(!entry)throw Error('Unknown modular master');const s=entry[1];return[s.origin[0]+52.225*(s.L-s.W)/2,s.origin[1]+30.1521*(s.L+s.W)/2]}
export function modularScenePosition(item:{x:number;y:number;master:string}){const p=modularRootPixel(item.master);return sourceToWorld(item.x+p[0],item.y+p[1],.06)}
export function modularSceneMatrix(position:number[],heading=0){return new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),modularSceneYaw+THREE.MathUtils.degToRad(heading)),new THREE.Vector3().setScalar(modularSceneScale))}
const cache=new Map<string,{bounds:THREE.Box3;bearings:{partId:string;bounds:THREE.Box3}[]}>()
/** Obtain bounds and actual zero-datum bearing parts from the emitted physical mesh. */
export function modularPhysicalEnvelope(master:string){let entry=cache.get(master);if(!entry){const shared={line:new THREE.LineBasicMaterial(),dot:new THREE.ShaderMaterial(),fill:new THREE.MeshLambertMaterial()},model=createModularBuilding({kind:'module',sourceMaster:master,w:0,d:0,h:0},{structure:shared,terrain:shared,activity:shared},1),bounds=new THREE.Box3(),bearings:{partId:string;bounds:THREE.Box3}[]=[];model.root.traverse(o=>{if(o instanceof THREE.Mesh){const b=new THREE.Box3().setFromBufferAttribute(o.geometry.getAttribute('position')as THREE.BufferAttribute);bounds.union(b);if(Math.abs(b.min.y)<1e-6)bearings.push({partId:o.userData.partId,bounds:b})}if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments||o instanceof THREE.Points)o.geometry.dispose()});Object.values(shared).forEach(m=>m.dispose());entry={bounds,bearings};cache.set(master,entry)}return entry}
export const modularEnvelope=(master:string)=>modularPhysicalEnvelope(master).bounds.clone()
