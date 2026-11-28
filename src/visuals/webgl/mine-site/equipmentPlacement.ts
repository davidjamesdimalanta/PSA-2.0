import * as THREE from 'three'
import {siteToWorld as sourceToWorld} from './siteLayout'
import {equipmentDefinitions,equipmentEnvelope} from './equipment'
export const equipmentSceneScale=2/3
export const equipmentSceneYaw=-Math.PI/2
export const isEquipmentMaster=(master:string)=>master in equipmentDefinitions
/** Actual native bearing datum h0 is on the current compacted pad; weather anchors bury below it. */
export function equipmentScenePosition(item:{master:string;x:number;y:number}){
 const d=equipmentDefinitions[item.master];if(!d)throw Error('Unknown equipment source '+item.master)
 return sourceToWorld(item.x+d.groundPixel[0],item.y+d.groundPixel[1],.06)
}
export function equipmentSceneMatrix(position:number[],heading=0){return new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(heading)+equipmentSceneYaw),new THREE.Vector3().setScalar(equipmentSceneScale))}
export function equipmentSceneEnvelope(master:string,position:number[],heading=0){return equipmentEnvelope(master).applyMatrix4(equipmentSceneMatrix(position,heading))}
