import * as THREE from 'three'
import {siteToWorld as sourceToWorld} from './siteLayout'
import {industrialDefinitions,industrialEnvelope} from './industrial'
export const industrialSceneScale=2/3
export const industrialSceneYaw=-Math.PI/2
export const isIndustrialMaster=(master:string)=>master in industrialDefinitions
/** Source datum is the slab top. Actual slab bottom sits on the rendered pad. */
export function industrialScenePosition(item:{master:string;x:number;y:number}){
 const d=industrialDefinitions[item.master];if(!d)throw Error('Unknown industrial source '+item.master)
 return sourceToWorld(item.x+d.groundPixel[0],item.y+d.groundPixel[1],.06+2*d.slabThickness)
}
export function industrialSceneMatrix(position:number[],heading=0){return new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(heading)+industrialSceneYaw),new THREE.Vector3().setScalar(industrialSceneScale))}
export function industrialSceneEnvelope(master:string,position:number[],heading=0){return industrialEnvelope(master).applyMatrix4(industrialSceneMatrix(position,heading))}
