import * as THREE from 'three'
import adjustments from './sceneInterfacePlacements.json'
import {siteToWorld as sourceToWorld}from'./siteLayout'
import {coreStorageSources,isCoreStorageKind,type CoreStorageKind}from'./coreStorage'
export {isCoreStorageKind}
export const coreStorageSceneScale=2/3,coreStorageSceneYaw=-Math.PI/2
export function coreStorageRootPixel(kind:CoreStorageKind){const s=coreStorageSources[kind];return[s.origin[0]+52.225*(s.u-s.v)/2,s.origin[1]+30.1521*(s.u+s.v)/2]}
export function coreStorageScenePosition(item:{x:number;y:number;id?:string},kind:CoreStorageKind){const p=coreStorageRootPixel(kind),position=sourceToWorld(item.x+p[0],item.y+p[1],.06),adjustment=item.id?(adjustments as Record<string,{offset:number[]}>)[item.id]:undefined;return adjustment?position.map((v,i)=>v+adjustment.offset[i])as[number,number,number]:position}
export function coreStorageSceneMatrix(position:number[],heading=0){return new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),coreStorageSceneYaw+THREE.MathUtils.degToRad(heading)),new THREE.Vector3().setScalar(coreStorageSceneScale))}
/** Actual current static geometry envelope; never the obsolete generic W/D shortcut. */
export function coreStorageEnvelope(kind:CoreStorageKind){const s=coreStorageSources[kind],lo=new THREE.Vector3(-s.v*1.5,0,-s.u*1.5),hi=new THREE.Vector3(s.v*1.5,s.h*3,s.u*1.5);if(kind==='crate'){lo.x-=.003125*3;hi.x+=.00625*3;lo.z-=.003125*3;hi.z+=.003125*3;hi.y+=.00625*3}return new THREE.Box3(lo,hi)}
