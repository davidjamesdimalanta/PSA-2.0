import {boundaryScenePosition as nativePosition} from './boundaryPlacement'
import {expandSiteAnchor} from './siteLayout'
export function boundaryScenePosition(item:Parameters<typeof nativePosition>[0]) {
  const p=nativePosition(item)
  return p?expandSiteAnchor(p):null
}
