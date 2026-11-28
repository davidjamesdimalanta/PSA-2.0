import * as THREE from 'three'
import {servicesScenePosition as nativePosition,servicesSceneEnvelope as nativeEnvelope} from './servicesPlacement'
import {expandSiteAnchor} from './siteLayout'
export {isServicesMaster} from './servicesPlacement'
export function servicesScenePosition(item:Parameters<typeof nativePosition>[0]) {
  const p=nativePosition(item)
  return p?expandSiteAnchor(p):null
}
export function servicesSceneEnvelope(item:Parameters<typeof nativeEnvelope>[0],heading=0) {
  const p=nativePosition(item)!,expanded=expandSiteAnchor(p)
  return nativeEnvelope(item,heading).translate(new THREE.Vector3(...expanded).sub(new THREE.Vector3(...p)))
}
