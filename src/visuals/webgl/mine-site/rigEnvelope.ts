import * as THREE from 'three'
import {createRig} from './rig'

/** Conservative full static silhouette envelope, measured from actual authoring
 * vertices. It is not a supported travel volume or a narrow-phase clearance test. */
export function staticRigEnvelope() {
 const shared={line:new THREE.LineBasicMaterial(),dot:new THREE.ShaderMaterial(),fill:new THREE.MeshLambertMaterial()}
 const {root}=createRig({kind:'rig',w:11,d:5,h:10},{structure:shared,terrain:shared,activity:shared},.75)
 root.updateMatrixWorld(true);const bounds=new THREE.Box3(),vertex=new THREE.Vector3()
 root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments||o instanceof THREE.Points){const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++)bounds.expandByPoint(vertex.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));o.geometry.dispose()}})
 Object.values(shared).forEach(m=>m.dispose());return bounds
}
