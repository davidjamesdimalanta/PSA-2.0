import * as THREE from 'three'
import {siteToWorld as sourceToWorld} from './siteLayout'
import type {Linework,V3} from './linework'

/** The native road has one outer loop and one EVENODD inner opening.
 * Its nominal illustration height uses the same working datum as the pads. */
export function appendSourceRunningSurface(work:Linework,paths:number[][][],height:number){
 const loops=paths.map(points=>points.map(p=>sourceToWorld(p[0],p[1],height))).map(points=>{
  if(points.length>2&&points[0].every((v,i)=>Math.abs(v-points.at(-1)![i])<1e-8))points.pop()
  return points
 }).filter(p=>p.length>=3)
 if(!loops.length)return
 for(const points of loops)work.path(points,'terrain',true)
 const vertices=loops.flat(),contours=loops.map(points=>points.map(p=>new THREE.Vector2(p[0],p[2])))
 for(const triangle of THREE.ShapeUtils.triangulateShape(contours[0],contours.slice(1))){
  const points=triangle.map(i=>vertices[i]) as V3[]
  const a=new THREE.Vector3(...points[0]),b=new THREE.Vector3(...points[1]),c=new THREE.Vector3(...points[2])
  if(b.sub(a).cross(c.sub(a)).y<0)points.reverse()
  work.face(points,'terrain',.94)
 }
}
