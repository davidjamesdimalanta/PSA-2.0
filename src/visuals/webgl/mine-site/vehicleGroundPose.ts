import * as THREE from 'three'
import {vehiclePhysicalEnvelope} from './vehiclePlacement'

const contacts=new Map<string,THREE.Vector3[]>()
function wheelContacts(kind:string){
 let points=contacts.get(kind)
 if(!points){points=vehiclePhysicalEnvelope(kind).bearings.map(b=>b.points.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).multiplyScalar(1/b.points.length));contacts.set(kind,points)}
 return points
}

/** Fit the rigid chassis to its front/rear axles and both tyre tracks. Starting
 * from heading on each call keeps pause/reduced-motion poses deterministic. */
export function seatTrafficVehicle(root:THREE.Object3D,kind:string,tangent:THREE.Vector3,heightAt:(x:number,z:number)=>number){
 const local=wheelContacts(kind),scale=root.scale.x,forward=new THREE.Vector3(tangent.x,0,tangent.z).normalize(),up=new THREE.Vector3(0,1,0),right=forward.clone().cross(up),matrix=new THREE.Matrix4()
 root.quaternion.setFromRotationMatrix(matrix.makeBasis(forward,up,right))
 const middle=local.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/local.length)
 const mean=(points:THREE.Vector3[])=>points.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/points.length)
 for(let pass=0;pass<2;pass++){
  const samples=local.map(p=>{const offset=p.clone().multiplyScalar(scale).applyQuaternion(root.quaternion);const x=root.position.x+offset.x,z=root.position.z+offset.z;return new THREE.Vector3(x,heightAt(x,z),z)})
  const front=mean(samples.filter((_,i)=>local[i].x>middle.x)),rear=mean(samples.filter((_,i)=>local[i].x<middle.x)),left=mean(samples.filter((_,i)=>local[i].z<middle.z)),outer=mean(samples.filter((_,i)=>local[i].z>middle.z))
  forward.copy(front).sub(rear).normalize();up.copy(outer).sub(left).cross(forward).normalize();right.copy(forward).cross(up).normalize();up.copy(right).cross(forward).normalize()
  root.quaternion.setFromRotationMatrix(matrix.makeBasis(forward,up,right))
  root.position.y=local.reduce((sum,p,i)=>sum+samples[i].y-p.clone().multiplyScalar(scale).applyQuaternion(root.quaternion).y,0)/local.length
 }
}
