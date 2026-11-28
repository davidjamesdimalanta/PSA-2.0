import * as THREE from 'three'
import {siteToWorld as sourceToWorld} from './siteLayout'

/** The authoring rig uses three units per originating illustration unit.
 * Physical scene geometry uses two; the application map expands anchors only. This adapter keeps
 * physical authoring coordinates separate from the exact Figma scene placement.
 * The raw instance coordinates and model dimensions remain unchanged. */
export const rigSceneScale=2/3
export const rigSceneYaw=-Math.PI/2
export const rigSourceRootPixel=[221.95625,324.135075] as const
export function rigScenePosition(item:{x:number;y:number}) {
 return sourceToWorld(item.x+rigSourceRootPixel[0],item.y+rigSourceRootPixel[1],.06)
}
export function rigSceneMatrix(position:number[],heading=0,scale=1) {
 return new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(heading)+rigSceneYaw),new THREE.Vector3().setScalar(rigSceneScale*scale))
}
