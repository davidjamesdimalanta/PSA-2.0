import {isVehicleKind,vehicleSceneScale,vehicleSceneYaw,vehicleBearingDatum} from './vehiclePlacement'
import {isEquipmentMaster,equipmentSceneScale,equipmentSceneYaw} from './equipmentPlacement'
import {isIndustrialMaster,industrialSceneScale,industrialSceneYaw} from './industrialPlacement'
import {isStorageMaster,storageSceneScale,storageSceneYaw} from './storagePlacement'
import {isModularSpec} from './modularBuildings'
import {modularSceneScale,modularSceneYaw} from './modularPlacement'
import {isCoreStorageKind,coreStorageSceneScale,coreStorageSceneYaw} from './coreStoragePlacement'
import {rigSceneScale,rigSceneYaw} from './rigPlacement'
import type {ModelSpec} from './models'

type PlacedSource={master:string;x:number;y:number;spec:ModelSpec;position:number[]}
/** The same physical scale/orientation is used by the plan exporter and scene. */
export function sourceModelPose(item:PlacedSource){
 if(isVehicleKind(item.spec.kind))return{scale:vehicleSceneScale,yaw:vehicleSceneYaw}
 if(item.spec.kind==='rig')return{scale:rigSceneScale,yaw:rigSceneYaw}
 if(isModularSpec(item.spec))return{scale:modularSceneScale,yaw:modularSceneYaw}
 if(isCoreStorageKind(item.spec.kind))return{scale:coreStorageSceneScale,yaw:coreStorageSceneYaw}
 if(isStorageMaster(item.master))return{scale:storageSceneScale,yaw:storageSceneYaw}
 if(isIndustrialMaster(item.master))return{scale:industrialSceneScale,yaw:industrialSceneYaw}
 if(isEquipmentMaster(item.master))return{scale:equipmentSceneScale,yaw:equipmentSceneYaw}
 return{scale:1,yaw:0}
}
/** Root height can include a slab thickness or buried anchors. Move its authored
 * bearing datum onto finished grade, preserving those internal relationships. */
export function sourceGroundDatum(item:PlacedSource,heading=0,scale=1){
 if(isVehicleKind(item.spec.kind))return vehicleBearingDatum(item,item.spec.kind,heading,scale)
 return ['stake','gate','bore'].includes(item.spec.kind)?item.position[1]:.06
}
export function seatedRootHeight(item:PlacedSource,authoredRoot:number[],heightAt:(x:number,z:number)=>number,heading=0,scale=1){
 return authoredRoot[1]+heightAt(authoredRoot[0],authoredRoot[2])-sourceGroundDatum(item,heading,scale)
}
