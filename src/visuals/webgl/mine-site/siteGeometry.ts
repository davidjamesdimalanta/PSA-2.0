import type { buildProductionEarthworks } from './productionTerrain'
import { productionSupportOccurrences } from './productionSupportLayout'
import {productionDrill,productionNativePlacements} from './productionPlacements'
import { paintedLayer } from './paletteLinework'
import {sourceItemForLayout} from './siteLayoutPreset'
import * as THREE from 'three'
import {buildDevelopmentEarthworks} from './developmentTerrain'
import {developmentNature,developmentOccurrences,occurrenceGroundPoint} from './developmentLayout'
import {buildLandform,getSiteLandform} from './siteLandform'
import {clearServicesOpenings,addServicesBearingBeds} from './servicesGround'
import {clearRigDrillingEntries} from './rigGround'
import {isEquipmentMaster,equipmentScenePosition} from './equipmentPlacement'
import {servicesScenePosition} from './siteServicesPlacement'
import {vehicleScenePosition,isVehicleKind} from './vehiclePlacement'
import {isIndustrialMaster,industrialScenePosition} from './industrialPlacement'
import {isStorageMaster,storageScenePosition} from './storagePlacement'
import {modularScenePosition} from './modularPlacement'
import {isModularSpec} from './modularBuildings'
import {coreStorageScenePosition,isCoreStorageKind} from './coreStoragePlacement'
import {boundaryScenePosition} from './siteBoundaryPlacement'
import {rigScenePosition} from './rigPlacement'
import terrain from './sourceTerrain.json'
import nature from './sourceNature.json'
import source from './sourceInstances.json'
import { Linework, type V3 } from './linework'
import { modelSpecs } from './models'
import {planTrafficRoute} from './traffic'
import {siteToWorld as sourceToWorld,sitePixelScale as sourceScale,siteScale} from './siteLayout'
export {siteToWorld as sourceToWorld,sitePixelScale as sourceScale} from './siteLayout'
import type { MinePalette } from './mineHiFiPalette'
import type { MineSiteConfig, MineRoute } from '../config/validateMineSiteConfig'

type SiteItem={id:string;name:string;master:string;x:number;y:number;w:number;h:number;figmaId?:string;figmaMaster?:string}
function placeSiteItem(item:SiteItem){
  const spec=modelSpecs[item.master]
  if(!spec)throw new Error(`Missing mine-site model for ${item.master}: ${item.name}`)
  const position=isVehicleKind(spec.kind)?vehicleScenePosition(item,spec.kind):spec.kind==='rig'?rigScenePosition(item):isModularSpec(spec)?modularScenePosition(item):isCoreStorageKind(spec.kind)?coreStorageScenePosition(item,spec.kind):isStorageMaster(item.master)?storageScenePosition(item):isIndustrialMaster(item.master)?industrialScenePosition(item):isEquipmentMaster(item.master)?equipmentScenePosition(item):boundaryScenePosition(item)??servicesScenePosition(item)??sourceToWorld(item.x+item.w/2,item.y+item.h-(spec.w+spec.d)*sourceScale/4)
  return {...item,spec,position}
}
export function siteObjectsForLayout(layout:MineSiteConfig['siteLayout']) {
  return source.items.map(item=>placeSiteItem(sourceItemForLayout(item,layout)))
}
export const siteObjects = siteObjectsForLayout('original')

function sharedSiteObjects(occurrences: typeof developmentOccurrences) {
  const items=occurrences.flatMap(item=>item.runtimeMaster?[
    placeSiteItem({...item,id:item.legacyId??item.id,master:item.runtimeMaster,figmaId:item.id,figmaMaster:item.master})
  ]:[])
  const containment=items.find(item=>item.figmaId==='9315:457597')!
  return items.map(item=>item.figmaId==='9315:457617'?
    {...item,position:[containment.position[0],item.position[1],containment.position[2]] as V3}:item)
}
export const developmentSharedSiteObjects=sharedSiteObjects(developmentOccurrences)

export const productionSharedSiteObjects = [
  ...sharedSiteObjects(productionSupportOccurrences(developmentOccurrences)),
  ...[productionDrill,...productionNativePlacements].map(item=>({
    id:item.id, master:item.master, name:item.name, x:0, y:0, w:0, h:0,
    spec:modelSpecs[item.master], position:[item.x,.06,item.z] as V3,
    figmaId:undefined, figmaMaster:undefined,
  })),
]

type NatureColours=Pick<MinePalette,'vegetation'|'rock'>
const sourceNatureColours:NatureColours={vegetation:'#d2dfe8',rock:'#dce5eb'}
const fullNatureColours:NatureColours={vegetation:'#789362',rock:'#958775'}

function paintLandmark(work:Linework,start:number,role:keyof NatureColours,light:NatureColours,dark?:NatureColours){
  const layer=paintedLayer(work,'terrain'),colour=new THREE.Color(light[role])
  const alternate=dark?new THREE.Color(dark[role]):undefined
  if(alternate)layer.darkFaceColors??=[]
  for(let i=start;i<layer.faceColors.length;i+=3){
    colour.toArray(layer.faceColors,i)
    if(alternate)alternate.toArray(layer.darkFaceColors!,i)
  }
}

// The revised warehouse apron and outside haul bend remove two Development landmarks.
const retiredProductionLandmarks=new Set(['9315:455541','9315:454849'])
function addDevelopmentLandmarks(work:Linework,field:{surfaceAt:(x:number,z:number)=>{height:number}|null|undefined},top:number,light:NatureColours,dark?:NatureColours,production=false){
  const layer=work.layers.terrain
  for(const item of developmentNature){
    if(production&&retiredProductionLandmarks.has(item.id))continue
    const [u,,v]=occurrenceGroundPoint(item)
    // Follow the orthographic depth ray to keep the stem on the visible ridge.
    // At zero relief, a source point can fall just beyond the lowered perimeter.
    let best:V3|undefined,error=Infinity
    for(let t=top;t>=-1;t-=.2){
      const surface=field.surfaceAt(u+t,v+t)
      if(!surface)continue
      const distance=Math.abs(surface.height-t)
      if(distance<error){error=distance;best=[u+t,surface.height,v+t]}
      if(distance<.025)break
    }
    if(!best)continue
    const [x,height,z]=best
    const p=(u:number,h:number,v:number):V3=>[x+u,height+h,z+v]
    const start={faces:layer.faces.length/3,lines:layer.lines.length/3,dots:layer.dots.length/3}
    const tree=item.key.startsWith('tree-')
    if(tree){
      const width=item.key.endsWith('small')?.75:item.key.endsWith('medium')?1.5:2.25
      const loop=[p(-width/2,2.25,-width/2),p(width/2,2.25,-width/2),p(width/2,2.25,width/2),p(-width/2,2.25,width/2)]
      const tip=p(0,4.5,0)
      work.line(p(0,0,0),p(0,2.3,0),'terrain',false)
      work.face(loop,'terrain')
      loop.forEach((a,i)=>work.face([a,tip,loop[(i+1)%4]],'terrain').line(a,tip,'terrain',false))
      work.path(loop,'terrain',true,false)
    }else{
      const width=item.key.endsWith('small')?.75:1.5
      const loop=[p(-width/2,0,-width/2),p(width/2,0,-width/2),p(width/2,0,width/2),p(-width/2,0,width/2)]
      const ridge=p(width*.3,width*.8,-width*.15)
      work.face(loop,'terrain')
      loop.forEach((a,i)=>work.face([a,ridge,loop[(i+1)%4]],'terrain'))
      work.path(loop,'terrain',true,false)
    }
    paintLandmark(work,start.faces*3,tree?'vegetation':'rock',light,dark)
    for(const primitive of ['faces','lines','dots'] as const){
      const count=layer[primitive].length/3-start[primitive]
      if(count)(work.ranges.terrain[primitive]??=[]).push({sourceInstanceId:item.id,masterId:item.master,partId:item.key,start:start[primitive],count})
    }
  }
}

function sampleGroundDots(ground:Linework,field:ReturnType<typeof getSiteLandform>){
  const step=ground.spacing*sourceScale*siteScale
  for(let y=180;y<3850;y+=step*.86)for(let x=200;x<9400;x+=step){
    const p=sourceToWorld(x,y),surface=field.surfaceAt(p[0],p[2]);if(surface?.region!=='natural')continue
    p[1]=surface.height+.012;ground.layers.terrain.dots.push(...p)
  }
}

function addExplorationLandmarks(vegetation:Linework,field:ReturnType<typeof getSiteLandform>,lightNature?:NatureColours,darkNature?:NatureColours,paired=false){
  nature.forEach(item=>{
    const [x,,z]=sourceToWorld(item.x+item.w/2,item.y+item.h-20),surface=field.surfaceAt(x,z)
    if(!surface||surface.region==='road'||surface.region==='lot')return
    const size=item.w/70,land=surface.height,beginLine=vegetation.layers.terrain.lines.length,beginDot=vegetation.layers.terrain.dots.length
    const leafPaint=lightNature??darkNature
    if(leafPaint){
      const start=vegetation.layers.terrain.faceColors.length
      if(item.tree){const top:[number,number,number]=[x,land+4*size,z];const base:[[number,number,number],[number,number,number],[number,number,number],[number,number,number]]=[[x-size,land+1.6*size,z],[x,land+1.6*size,z-size],[x+size,land+1.6*size,z],[x,land+1.6*size,z+size]];for(let i=0;i<4;i++)vegetation.face([top,base[i],base[(i+1)%4]],'terrain')}
      else vegetation.face([[x-size,land,z],[x-.3,land+1.3*size,z-.5],[x+.8*size,land+.8*size,z],[x+size,land,z+.6]],'terrain')
      paintLandmark(vegetation,start,item.tree?'vegetation':'rock',leafPaint,paired?darkNature??leafPaint:undefined)
    }
    if(item.tree){
      vegetation.line([x,0,z],[x,2.5*size,z],'terrain')
      vegetation.path([[x-1.1*size,1.6*size,z],[x,4*size,z],[x+1.1*size,1.6*size,z],[x,1.6*size,z-1.1*size],[x,4*size,z],[x,1.6*size,z+1.1*size],[x-1.1*size,1.6*size,z]],'terrain')
    }else vegetation.path([[x-size,0,z],[x-.3,1.3*size,z-.5],[x+.8*size,.8*size,z],[x+size,0,z+.6],[x-size,0,z]],'terrain')
    for(let i=beginLine+1;i<vegetation.layers.terrain.lines.length;i+=3)vegetation.layers.terrain.lines[i]+=land
    for(let i=beginDot+1;i<vegetation.layers.terrain.dots.length;i+=3)vegetation.layers.terrain.dots[i]+=land
  })
}

/** Only the contour survey samples and vegetation add dots to Exploration ground. */
export function countExplorationGroundDots(config:MineSiteConfig){
  const field=getSiteLandform(config.terrainRelief)
  const ground=new Linework(config.terrainSpacing),vegetation=new Linework(config.dotSpacing*1.5)
  sampleGroundDots(ground,field)
  addExplorationLandmarks(vegetation,field)
  return (ground.layers.terrain.dots.length+vegetation.layers.terrain.dots.length)/3
}

type SiteGround = Record<'ground' | 'roads' | 'vegetation' | 'grade' | 'earthworks', Linework>
type SiteGroundWithDevelopment = SiteGround & { developmentEarthworks?: ReturnType<typeof buildDevelopmentEarthworks> & {perimeterSegments?:number[];surfaceAt?:(x:number,z:number)=>{height:number}|undefined} }

export function buildSiteGround(config:MineSiteConfig): SiteGround
export function buildSiteGround(config:MineSiteConfig, development:boolean, palette?:MinePalette, darkPalette?:MinePalette|null): SiteGroundWithDevelopment
export function buildSiteGround(config:MineSiteConfig, development=false, palette?:MinePalette, darkPalette?:MinePalette|null): SiteGroundWithDevelopment {
  const work=prepareSiteGround(config,development,palette,darkPalette)
  let step=work.next()
  while(!step.done)step=work.next()
  return step.value
}

export function* prepareSiteGround(config:MineSiteConfig,development:boolean,palette?:MinePalette,darkPalette?:MinePalette|null,production?:typeof buildProductionEarthworks):Generator<void,SiteGroundWithDevelopment> {
  const field=getSiteLandform(config.terrainRelief,development)
  const lightNature=palette??(config.colorTreatment==='full'?fullNatureColours:sourceNatureColours)
  const secondNature=darkPalette===undefined?undefined:darkPalette??sourceNatureColours
  const ground=new Linework(config.terrainSpacing),vegetation=new Linework(config.dotSpacing*1.5)
  if(production){
    const grade=new Linework(config.terrainSpacing),roads=new Linework(config.terrainSpacing),earthworks=new Linework(config.terrainSpacing)
    const terrain=production(config.terrainSpacing,field,[ground,grade,roads,earthworks],config.terrainRelief,config)
    yield
    addDevelopmentLandmarks(vegetation,terrain,terrain.vertices.reduce((h,p)=>Math.max(h,p[1]),0)+1,lightNature,secondNature,true)
    return {ground,vegetation,grade,roads,earthworks,developmentEarthworks:terrain}
  }
  const {grade,roads,earthworks}=buildLandform(config.terrainSpacing,config.terrainRelief,development)
  const beds=new Linework(config.terrainSpacing)
  yield
  // Retain native survey contours only on undisturbed land. A cut or fill replaces
  // the underlying terrain; contour lines must never cross a finished platform.
  for(const contour of terrain.contours)for(const path of contour.paths){
    yield
    for(let i=1;i<path.length;i++){
      const a=sourceToWorld(path[i-1][0],path[i-1][1],contour.elevation),b=sourceToWorld(path[i][0],path[i][1],contour.elevation),n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.7))
      for(let j=0;j<n;j++){
        const p=a.map((v,k)=>v+(b[k]-v)*j/n)as V3,q=a.map((v,k)=>v+(b[k]-v)*(j+1)/n)as V3
        if(![p,q].every(v=>{const r=field.surfaceAt(v[0],v[2])?.region;return r==='natural'||r==='water'}))continue
        p[1]=field.heightAt(p[0],p[2])+.012;q[1]=field.heightAt(q[0],q[2])+.012;ground.line(p,q,'terrain',false)
      }
    }
  }
  sampleGroundDots(ground,field)
  if(development)addDevelopmentLandmarks(vegetation,field,field.vertices.reduce((high,p)=>Math.max(high,p[1]),0)+1,lightNature,secondNature)
  else addExplorationLandmarks(vegetation,field,palette??(config.colorTreatment==='full'?fullNatureColours:undefined),darkPalette??undefined,darkPalette!==undefined)
  // Only actual service excavations and finite drill entries open the connected
  // landform. Slabs, sleepers and tyres now bear on flat lots without patch cuts.
  if(!development){
    for(const work of [grade,roads,earthworks]){yield;clearServicesOpenings(work,config)}
    addServicesBearingBeds(beds,config,field.heightAt)
    for(const work of [grade,roads,earthworks,beds]){yield;clearRigDrillingEntries(work,config,(x,z)=>field.heightAt(x,z)-.06)}
  }
  for(const ink of ['terrain','structure','activity']as const)for(const key of ['faces','faceColors','lines','dots']as const)for(const v of beds.layers[ink][key])earthworks.layers[ink][key].push(v)
  const base={ground,roads,vegetation,grade,earthworks}
  if (!development) return base
  yield
  return {...base,developmentEarthworks:buildDevelopmentEarthworks(config.terrainSpacing,field,[ground,grade,roads,earthworks])}
}

export function buildRouteLine(route:MineRoute,spacing:number,relief=1) {
  const g=new Linework(spacing),plan=planTrafficRoute(route),field=getSiteLandform(relief)
  for(const leg of plan.legs)g.path(leg.curve.getSpacedPoints(Math.ceil(leg.profile.length/1.5)).map(p=>[p.x,field.heightAt(p.x,p.z)+.04,p.z] as V3),'activity')
  return g
}

export const cameraViews = {
  site: {target:sourceToWorld(4700,2020),span:340*siteScale},
  camp: {target:sourceToWorld(2840,1400),span:105*siteScale},
  core: {target:sourceToWorld(3600,2210),span:100*siteScale},
  drills: {target:sourceToWorld(6450,1330),span:115*siteScale},
  services: {target:sourceToWorld(2450,2510),span:110*siteScale},
} as const
