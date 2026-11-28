import * as THREE from 'three'
import { createModel, modelSpecs } from './models'
import { countExplorationGroundDots, buildRouteLine, siteObjects } from './siteGeometry'
import type { InkMaterials } from './linework'
import type { MineSiteConfig } from '../config/validateMineSiteConfig'

// Budget validation runs during editing. Cache independent geometry counts so
// changing the traffic count does not rebuild terrain and every model each time.
const modelCounts=new Map<string,number>()
const groundCounts=new Map<string,number>()
const routeCounts=new Map<string,number>()
function remember(cache:Map<string,number>,key:string,value:number,limit:number){
  cache.set(key,value)
  if(cache.size>limit)cache.delete(cache.keys().next().value!)
  return value
}
export function budgetGroundKey(config:MineSiteConfig){
  const objects=Object.entries(config.objects).map(([id,setting])=>[id,setting.visible,setting.heading]).sort(([a],[b])=>String(a).localeCompare(String(b)))
  return JSON.stringify([config.dotSpacing,config.terrainSpacing,config.terrainRelief,config.trafficScale,config.siteLayout,objects])
}
/** CPU geometry inspection only; GPU evidence comes from visuals render. */
export function mineSitePointCount(config:MineSiteConfig) {
  const shared={line:new THREE.LineBasicMaterial(),dot:new THREE.ShaderMaterial(),fill:new THREE.MeshLambertMaterial()}
  const materials={structure:shared,terrain:shared,activity:shared} as InkMaterials
  function count(master:string) {
    const key=JSON.stringify([master,config.dotSpacing]),cached=modelCounts.get(key)
    if(cached!==undefined)return cached
    const {root}=createModel(modelSpecs[master],materials,config.dotSpacing)
    let points=0
    root.traverse(object=>{
      if(object instanceof THREE.Points)points+=object.geometry.getAttribute('position').count
      if(object instanceof THREE.Points||object instanceof THREE.LineSegments||object instanceof THREE.Mesh)object.geometry.dispose()
    })
    return remember(modelCounts,key,points,1024)
  }
  try {
    let points=siteObjects.reduce((n,item)=>n+count(item.master),0)
    for(let i=0;i<config.trafficCount;i++)points+=count(i%3===2?'5447:2000':'5447:2014')
    const groundKey=budgetGroundKey(config)
    let ground=groundCounts.get(groundKey)
    if(ground===undefined){
      ground=countExplorationGroundDots(config)
      remember(groundCounts,groundKey,ground,24)
    }
    points+=ground
    for(const route of config.routes){
      const key=JSON.stringify([config.dotSpacing,route.stops.map(stop=>stop.station)])
      let routePoints=routeCounts.get(key)
      if(routePoints===undefined){routePoints=0;for(const layer of Object.values(buildRouteLine(route,config.dotSpacing*1.6).layers))routePoints+=layer.dots.length/3;remember(routeCounts,key,routePoints,64)}
      points+=routePoints
    }
    return points
  } finally {shared.line.dispose();shared.dot.dispose();shared.fill.dispose()}
}
