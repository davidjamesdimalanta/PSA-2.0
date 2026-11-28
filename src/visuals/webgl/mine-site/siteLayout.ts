import type {V3} from './linework'
import {sourceScale} from './coordinates'
export {sourceToWorld,sourceScale} from './coordinates'

/** Expand the landscape, roads and placement anchors while preserving model sizes. */
export const siteScale=1.5
export const sitePixelScale=sourceScale/siteScale
export function siteToWorld(x:number,y:number,height=0):V3 {
  const sx=(x-4800)/sitePixelScale,sy=(y-2050)/sitePixelScale+height
  return [sx/Math.sqrt(3)+sy,height,sy-sx/Math.sqrt(3)]
}
export function expandSiteAnchor(position: number[]):V3 {
  const [x,y,z]=position
  return [(x-y)*siteScale+y,y,(z-y)*siteScale+y]
}
