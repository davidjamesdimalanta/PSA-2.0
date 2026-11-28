import * as THREE from 'three'
import {siteToWorld as sourceToWorld} from './siteLayout'
import {storageDefinitions,storageEnvelope} from './storage'
export const storageSceneScale=2/3
export const storageSceneYaw=-Math.PI/2
export const isStorageMaster=(master:string)=>master in storageDefinitions
/** Exact source root/ground datum; raw instance coordinates and sourceScale stay fixed. */
export function storageScenePosition(item:{master:string;x:number;y:number}){
 const def=storageDefinitions[item.master];if(!def)throw new Error('Unknown storage source '+item.master)
 return sourceToWorld(item.x+def.groundPixel[0],item.y+def.groundPixel[1],.06)
}
export function storageSceneMatrix(position:number[],heading=0){return new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(heading)+storageSceneYaw),new THREE.Vector3().setScalar(storageSceneScale))}
export function storageSceneEnvelope(master:string,position:number[],heading=0){return storageEnvelope(master).applyMatrix4(storageSceneMatrix(position,heading))}
