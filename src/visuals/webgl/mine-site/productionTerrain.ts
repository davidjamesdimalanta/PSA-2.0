import source from './productionTerrainData.json'
import { productionWorld } from './productionCoordinates'
import { Linework, type V3 } from './linework'
import { outsideReceivingColumn } from './groundSurfaceCuts'
import { instanceArtefactSettings } from './artefactSettings'
import { productionDrill } from './productionPlacements'
import { rigDrillEntryFootprint } from './rigGround'
import type { MineSiteConfig } from '../config/validateMineSiteConfig'
import type { getSiteLandform } from './siteLandform'

type Region = 'terrain' | 'earth' | 'road' | 'lot' | 'water'
type Group = {owner:string; name:string; color:string; region:Region; triangles:number[]; edges:number[]}
const groups = source.groups as Group[]
const regionRoles = {terrain:'terrain', earth:'earth', road:'roads', lot:'pads', water:'water'} as const
const tintByGroup = groups.map(({color,region,name})=>{
  // The master groups both loose rock and compacted haul surfaces as earth.
  const workingDeck=name.endsWith(' / Working deck with integral rising access') ||
    name.endsWith(' / Compacted reversing surface')
  const looseRock=/^(ROM stock|Broken ore|Worked lower lift and catch bench|Advancing upper lift and connected haul deck|Fresh short-dumped rock load) \//.test(name)
  const role=workingDeck?'roads':looseRock?'rock':regionRoles[region]
  return {color,region,role} as const
})
const hiddenRoadPaint = {color:'#e5edf1',region:'terrain',role:'terrain'} as const
const defaultEarthPaint = {color:'#d6e0e7',region:'earth',role:'earth'} as const

/** The face buffer temporarily holds a source paint index until the renderer
 * applies the selected Original/Hi-Fi/transition palette. */
export function productionTerrainColor(shade:number,showRoads=true) {
  const paint=tintByGroup[shade] ?? defaultEarthPaint
  return !showRoads && paint.role==='roads' ? hiddenRoadPaint : paint
}

export const productionHaulRoutes = source.routes as Record<keyof typeof source.routes,V3[]>
export const productionLandformChecks = source.checks

type SurveyPoint = {height:number; region:Region; owner:string; part:string}
type Triangle = {a:V3;b:V3;c:V3;group:Group}
const binSize = 12

/** Bake-time constrained triangulation partitions the natural ground, bench
 * rings, both ramps, dump lifts, stock, roads and slabs. Query those same
 * triangles for tyres and footings; water trenches are real openings. */
export function buildProductionEarthworks(
  spacing:number, _base:ReturnType<typeof getSiteLandform>, _surface:Linework[], relief=1,
  config?:Pick<MineSiteConfig,'objects'|'artefacts'|'trafficScale'|'showRoads'>,
) {
  const work = new Linework(spacing)
  const terrain = work.layers.terrain
  const cells = new Map<string,Triangle[]>()
  const floorHeight=productionWorld(18,-29.5,-5.875)[1]
  const rig=config?.objects[productionDrill.id]
  const collar=config && rig?.visible!==false
    ? rigDrillEntryFootprint([productionDrill.x,floorHeight,productionDrill.z],floorHeight,
        instanceArtefactSettings(config.artefacts[productionDrill.master],rig).heading,config.trafficScale*1.5)
    : []
  // Hold finished grades when the terrain relief control changes. Vertices
  // shared with a ramp, slab or waterline remain on the engineered datum.
  const held = new Set<number>()
  if(relief!==1) for(const group of groups){
    if(!group.name.startsWith('Geological relief /'))for(const id of group.triangles)held.add(id)
  }
  const vertices = source.vertices.map(([u,v,z],i)=>
    productionWorld(u,v,relief===1 || held.has(i)? z : 1+(z-1)*relief))
  const faceRanges = work.ranges.terrain.faces = [] as NonNullable<typeof work.ranges.terrain.faces>
  const lineRanges = work.ranges.terrain.lines = [] as NonNullable<typeof work.ranges.terrain.lines>
  for(const [shade,group] of groups.entries()){
    const start = terrain.faces.length/3
    const lineStart = terrain.lines.length/3
    const owner = {sourceInstanceId:group.owner,masterId:'9587:61502',partId:group.name,sourcePath:group.name}
    function emitTriangle(a:V3,b:V3,c:V3){
      terrain.faces.push(...a,...b,...c)
      terrain.faceColors.push(shade,shade,shade,shade,shade,shade,shade,shade,shade)
      // Exclude risers and vertical closures from the ground query.
      if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))<1e-8)return
      const triangle = {a,b,c,group}
      const minX=Math.floor(Math.min(a[0],b[0],c[0])/binSize),maxX=Math.floor(Math.max(a[0],b[0],c[0])/binSize)
      const minZ=Math.floor(Math.min(a[2],b[2],c[2])/binSize),maxZ=Math.floor(Math.max(a[2],b[2],c[2])/binSize)
      for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){
        const key=x+','+z
        const cell=cells.get(key)
        if(cell)cell.push(triangle)
        else cells.set(key,[triangle])
      }
    }
    for(let i=0;i<group.triangles.length;i+=3){
      const a=vertices[group.triangles[i]],b=vertices[group.triangles[i+1]],c=vertices[group.triangles[i+2]]
      if(collar.length && a[1]===floorHeight && b[1]===floorHeight && c[1]===floorHeight){
        for(const poly of outsideReceivingColumn([a,b,c],collar)){
          for(let j=1;j+1<poly.length;j++)emitTriangle(poly[0],poly[j],poly[j+1])
        }
      }else emitTriangle(a,b,c)
    }
    const showEdges=group.region!=='road' || config?.showRoads!==false
    for(let i=0;showEdges && i<group.edges.length;i+=2){
      const a=vertices[group.edges[i]],b=vertices[group.edges[i+1]]
      work.line([a[0],a[1]+.008,a[2]],[b[0],b[1]+.008,b[2]],'terrain',false)
    }
    if(terrain.faces.length/3>start)faceRanges.push({...owner,start,count:terrain.faces.length/3-start})
    if(terrain.lines.length/3>lineStart)lineRanges.push({...owner,start:lineStart,count:terrain.lines.length/3-lineStart})
  }
  function surfaceAt(x:number,z:number):SurveyPoint|undefined{
    const cell=cells.get(Math.floor(x/binSize)+','+Math.floor(z/binSize))
    let best:SurveyPoint|undefined
    if(cell)for(const {a,b,c,group} of cell){
      const determinant=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
      const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/determinant
      const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/determinant
      const w=1-u-v
      if(Math.min(u,v,w)<-1e-6)continue
      const height=a[1]*u+b[1]*v+c[1]*w
      if(!best||height>best.height)best={height,region:group.region,owner:group.owner,part:group.name}
    }
    return best
  }
  // Source-style survey stipple stops at every prepared surface and opening.
  const step=Math.max(2.25,spacing*2.7)
  for(let z=-200,row=0;z<211;z+=step*.866,row++){
    for(let x=-195+(row%2)*step/2;x<226;x+=step){
      const hit=surfaceAt(x,z)
      if(hit?.region==='terrain' && hit.part.startsWith('Geological relief /'))terrain.dots.push(x,hit.height+.012,z)
    }
  }
  work.ranges.terrain.dots=[{sourceInstanceId:'9587:61504',masterId:'9587:61502',
    partId:'Terrain / Survey dots',start:0,count:terrain.dots.length/3}]
  const heightAt=(x:number,z:number)=>surfaceAt(x,z)?.height??0
  const rampTruck=productionWorld(3,-29.5,-2.625)
  const perimeterSegments=source.perimeter.flatMap(i=>vertices[i])
  return {work,vertices,perimeterSegments,surfaceAt,heightAt,floorHeight,rampTruck,rampDirection:-Math.PI/2}
}
