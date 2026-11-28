import {mineHiFiLineColours} from '../mine-site/mineHiFiPalette'
import { terrainBoundarySegments } from '../../drawing-reveal/strokePaths'
import { createDrawingPass } from '../../drawing-reveal/createDrawingPass'
import type { DrawingRevealState } from '../../drawing-reveal/timeline'
import { resolveMineHiFiPalette } from '../mine-site/mineHiFiPalette'
import {coverFrame,frameBounds,drawingBuffer,watchPixelRatio,type ViewportCover} from '../../../frame-policy.mjs'
import {createAnnotationCardObserver} from './annotationCardObserver'
import {instanceArtefactSettings} from '../mine-site/artefactSettings'
import {masterForObject,styleArtefactMaterials,artefactPrimitiveVisible} from '../mine-site/artefactInstanceStyle'
import {applyFigmaModelPaint,applyFullColorModel,applyHiFiModel,fullColourPalette,paintFullColorTerrain,prepareNaturalTerrainPaint,paintSiteSurfaces,figmaPalette,recolourSourceShade} from '../mine-site/figmaMaterials'
import { productionSiteView, productionMasterAspect } from '../mine-site/productionCoordinates'
type ProductionStage = typeof import('../mine-site/productionLayout')
import {isProductionNativeMaster,productionDefaultHeading} from '../mine-site/productionPlacements'
import {buildDevelopmentModels,developmentTargets,paintDevelopmentModels} from '../mine-site/developmentModels'
import {excavatorLoading,mountDevelopmentExcavator} from '../mine-site/developmentExcavatorMotion'
import {mountDevelopmentExcavatorSpoil} from '../mine-site/developmentExcavatorSpoil'
import {mountDevelopmentRampTruck} from '../mine-site/developmentRampMotion'
import {developmentRampRoute} from '../mine-site/developmentRampRoute'
import {activityStroke,haulPlaybackRate,sampleDevelopmentHaulCycle} from '../mine-site/developmentMotion'
import {createDevelopmentConveyorMotion} from '../mine-site/developmentConveyorMotion'
import {createDevelopmentWaterMotion} from '../mine-site/developmentWaterMotion'
import {getSiteLandform,landformTopology} from '../mine-site/siteLandform'
import {sourceModelPose,seatedRootHeight} from '../mine-site/modelPlacement'
import {applyReadableOutlines} from '../mine-site/readableOutlines'
import {seatTrafficVehicle} from '../mine-site/vehicleGroundPose'
import { applyMachineScale } from '../mine-site/machineScale'
import {isEquipmentMaster,equipmentSceneScale,equipmentSceneYaw} from '../mine-site/equipmentPlacement'
import{vehicleSceneScale,vehicleSceneYaw,vehicleScenePosition,vehicleRootPixel,vehicleBearingDatum,isVehicleKind}from'../mine-site/vehiclePlacement'
import{batchVehicleRuntime}from'../mine-site/batchVehicle'
import {isIndustrialMaster,industrialSceneScale,industrialSceneYaw} from '../mine-site/industrialPlacement'
import {isStorageMaster,storageSceneScale,storageSceneYaw} from '../mine-site/storagePlacement'
import {modularSceneScale,modularSceneYaw,modularRootPixel} from '../mine-site/modularPlacement'
import {isModularSpec} from '../mine-site/modularBuildings'
import {coreStorageSceneScale,coreStorageSceneYaw,coreStorageRootPixel,isCoreStorageKind} from '../mine-site/coreStoragePlacement'
import {rigSceneScale,rigSceneYaw} from '../mine-site/rigPlacement'
import * as THREE from 'three'
import { placeAnnotation, type AnnotationBox } from '../mine-site/annotationLayout'
import { explorationOpening, explorationSteps } from '../../../studio/explorationTrack'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { MineSiteConfig } from '../config/validateMineSiteConfig'
import { mineCameraElevation, mineCameraZoom } from '../config/mineCameraBounds'
import { Linework, addLinework, type V3, type Ink, type InkMaterials } from '../mine-site/linework'
import { addPaintedLinework, appendFaceColors, paintedLayer } from '../mine-site/paletteLinework'
import { animatedKinds, createModel, modelSpecs, type Model } from '../mine-site/models'
import { prepareSiteGround, buildRouteLine, cameraViews, siteObjects, siteObjectsForLayout, developmentSharedSiteObjects, productionSharedSiteObjects } from '../mine-site/siteGeometry'
import { batchRigRuntime } from '../mine-site/batchRig'
import {replacedParkedTrucks} from '../mine-site/roads'
import {planTrafficRoute,createTrafficAgent,resetTrafficAgent,advanceTraffic,type TrafficAgent} from '../mine-site/traffic'
import { createMineMaterials } from './mineSiteMaterials'
import { bindMinePalette, createMinePaletteUniforms, mineDarkColor, mineWeatherLeg } from './minePaletteTransition'

export type MinePaletteBlend = { opening: MineSiteConfig; closing: MineSiteConfig; amount: number }

const paintKey=(config:MineSiteConfig)=>config.colorTreatment==='hi-fi'?
  JSON.stringify(resolveMineHiFiPalette(config.hiFiColours)):config.colorTreatment
const paletteKey=(config:MineSiteConfig,blend?:MinePaletteBlend)=>blend?
  paintKey(blend.opening)+'/'+paintKey(blend.closing):paintKey(config)
const weatherStationMaster='5550:7487'
import {findAnnotationTrack,annotationCardBox} from './annotationTrack'

/** Extend the buried face of a footing to the terrain below each corner. */
function seatDevelopmentFootings(root:THREE.Group,names:string[],bottom:number,heightAt:(x:number,z:number)=>number) {
  root.updateMatrixWorld(true)
  const vertex=new THREE.Vector3()
  for(const name of names){
    root.getObjectByName(name)?.traverse(object=>{
      if(!(object instanceof THREE.Mesh||object instanceof THREE.LineSegments||object instanceof THREE.Points))return
      const points=object.geometry.getAttribute('position')
      for(let i=0;i<points.count;i++){
        if(Math.abs(points.getY(i)-bottom)>1e-7)continue
        object.localToWorld(vertex.fromBufferAttribute(points,i))
        vertex.y=Math.min(vertex.y,heightAt(vertex.x,vertex.z)-.02)
        object.worldToLocal(vertex)
        points.setXYZ(i,vertex.x,vertex.y,vertex.z)
      }
      points.needsUpdate=true
      if(object instanceof THREE.Mesh)object.geometry.computeVertexNormals()
    })
  }
}

export function createMineSiteField(host:HTMLDivElement,initial:MineSiteConfig, transparent=false, responsiveFrame=false, initialCamera?:{target?:readonly [number,number,number];follow?:{vehicle:number;weight:number;azimuth:number;elevation:number;offset?:[number,number,number]}[]}, stage:boolean|'production'=false, initialBlend?:MinePaletteBlend, deferInitialBuild=false) {
  let productionStage:ProductionStage|undefined
  const production=stage==='production', development=Boolean(stage)
  let config=initial, paletteBlend=initialBlend
  let cameraFollow:{vehicle:number;weight:number;azimuth:number;elevation:number;offset?:[number,number,number]}[]=initialCamera?.follow??[]
  let cameraDragging=false, selectingVehicle=false, vehicleSelected:((index:number)=>void)|undefined
  let cameraTarget=initialCamera?.target
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:location.pathname.startsWith('/studio/')})
  renderer.outputColorSpace=THREE.SRGBColorSpace
  const view=host.ownerDocument.defaultView!
  if(!responsiveFrame) renderer.setPixelRatio(Math.min(view.devicePixelRatio,2))
  const gl=renderer.getContext(),maxSize=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),viewportLimit=gl.getParameter(gl.MAX_VIEWPORT_DIMS)
  let viewportWidth=0,viewportHeight=0,viewportRatio=0
  let viewportCover:ViewportCover|null=null
  renderer.domElement.setAttribute('aria-label',production?'Production mine site with operating pit, processing plant, stores and reclaim water':development?'Development and Construction mine site with filled surfaces, dots and outlines':'Exploration mine site with filled surfaces, dots and outlines')
  renderer.domElement.setAttribute('role','img')
  if(responsiveFrame)Object.assign(renderer.domElement.style,{display:'block',width:'100%',height:'100%'})
  if(deferInitialBuild)renderer.domElement.style.visibility='hidden'
  host.appendChild(renderer.domElement)
  let ready=false
  let revealHeightAt=(x:number,z:number)=>getSiteLandform(config.terrainRelief,development).heightAt(x,z)
  let revealContains=(x:number,z:number)=>Boolean(getSiteLandform(config.terrainRelief,development).surfaceAt(x,z))
  const scene=new THREE.Scene(),content=new THREE.Group(),ground=new THREE.Group(),roads=new THREE.Group(),nature=new THREE.Group(),routes=new THREE.Group()
  ground.userData.drawingLayer='terrain'; roads.userData.drawingLayer='roads'; nature.userData.drawingLayer='terrain'
  let productionPerimeter:number[]|undefined
  function drawingBoundary(){
    const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(productionPerimeter??terrainBoundarySegments(getSiteLandform(config.terrainRelief,development).vertices,landformTopology.triangles),3))
    const boundary=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial());boundary.name='Technical terrain / continuous perimeter';boundary.userData.drawingLayer='terrain';return boundary
  }
  let drawingPass: ReturnType<typeof createDrawingPass> | undefined, drawingState: DrawingRevealState | undefined
  scene.add(content,new THREE.HemisphereLight('#ffffff','#9FB2C3',2))
  const sun=new THREE.DirectionalLight('#ffffff',1.2);sun.position.set(-60,100,30);scene.add(sun)
  const camera=new THREE.OrthographicCamera(-160,160,100,-100,.1,1800)
  const controls=new OrbitControls(camera,renderer.domElement)
  controls.enableDamping=false;controls.enablePan=true;controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI
  controls.minZoom=mineCameraZoom.min;controls.maxZoom=mineCameraZoom.max;controls.zoomToCursor=true
  const natureLine=new THREE.LineBasicMaterial({color:figmaPalette.nature,transparent:true,opacity:1,depthWrite:false})
  const materials=createMineMaterials(),gradeMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true})
  const paletteUniforms=createMinePaletteUniforms()
  const roadFill=materials.terrain.fill.clone(), natureFill=materials.terrain.fill.clone()
  const roadMaterials={...materials,terrain:{...materials.terrain,fill:roadFill}}
  const natureMaterials={...materials,terrain:{...materials.terrain,fill:natureFill,line:natureLine}}
  const crossingMaterials=development&&!production?createMineMaterials():undefined
  const rampTruckMaterials=development&&!production?createMineMaterials():undefined
  let rampTruckOpacity=1
  function setRampTruckOpacity(opacity:number){
    rampTruckOpacity=opacity
    if(!rampTruckMaterials)return
    for(const ink of Object.keys(rampTruckMaterials) as Ink[]){
      const {fill,line,dot}=rampTruckMaterials[ink]
      const hashed=opacity<1
      if(fill.alphaHash!==hashed){
        fill.alphaHash=hashed
        fill.needsUpdate=true
      }
      fill.opacity=opacity
      line.opacity=materials[ink].line.opacity*opacity
      dot.uniforms.uOpacity.value=materials[ink].dot.uniforms.uOpacity.value*opacity
    }
  }
  const shadowMaterial=new THREE.MeshBasicMaterial({color:'#718591',transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide})
  const masterMaterials=new Map<string,InkMaterials>()
  const machineKinds=new Set(['truck','utility','rig','generator','forklift','dozer'])
  // Separate machine batches allow ink changes without rebuilding model geometry.
  const usesMachineColor=(master:string)=>machineKinds.has(modelSpecs[master]?.kind)
  const ownMaterials=(master:string)=>master===weatherStationMaster||!!config.artefacts[master]||usesMachineColor(master)
  function materialsForMaster(master:string){
    if(!ownMaterials(master))return materials
    let set=masterMaterials.get(master)
    if(!set){set=createMineMaterials();masterMaterials.set(master,set)}
    return set
  }
  function disposeMasterMaterials(){for(const set of masterMaterials.values())Object.values(set).forEach(m=>{m.fill.dispose();m.line.dispose();m.dot.dispose()});masterMaterials.clear()}
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  let time=0,machineTime=0,trafficTime=0,paused=false,lost=false,visible=true,dirty=true,previous=performance.now(),disposed=false,lastStats=-1,reduced=motion.matches
  const annotationIds=new Set([...explorationOpening,...explorationSteps.flatMap(step=>step.annotations)].map(item=>item.target))
  const annotationAnchors=new Map<string,THREE.Vector3>()
  let annotationLayer:HTMLElement|null=null
  let paintCoverage:unknown[]=[]
  let natureFaces:THREE.Mesh|undefined
  let models:{id:string;model:Model;phase:number;baseYaw:number}[]=[]
  let developmentWater:ReturnType<typeof createDevelopmentWaterMotion>|undefined
  const developmentMotion:((time:number,activity:number)=>void)[]=[]
  let traffic:{model:Model;agent:TrafficAgent;kind:string;master:string}[]=[],agents:TrafficAgent[]=[]
  function disposeGeometry(group:THREE.Object3D) {
    const geometries=new Set<THREE.BufferGeometry>()
    group.traverse(object=>{if(object instanceof THREE.LineSegments||object instanceof THREE.Points||object instanceof THREE.Mesh)geometries.add(object.geometry)})
    geometries.forEach(g=>g.dispose());group.clear()
  }
  function* buildSteps() {
    drawingPass?.dispose();drawingPass=undefined
    const savedClocks=agents.map(agent=>agent.time)
    developmentMotion.length=0
    developmentWater?.dispose();developmentWater=undefined
    disposeGeometry(content);disposeMasterMaterials();[ground,roads,nature,routes].forEach(group=>group.clear())
    content.add(ground,nature,routes);ground.add(roads);ground.name='Mine terrain / connected landform';models=[];traffic=[];paintCoverage=[];annotationAnchors.clear()
    const opening=paletteBlend?.opening??config
    const closing=paletteBlend&&paintKey(opening)!==paintKey(paletteBlend.closing)?paletteBlend.closing:undefined
    const paletteFor=(paint:MineSiteConfig)=>paint.colorTreatment==='full'?fullColourPalette:
      paint.colorTreatment==='hi-fi'?resolveMineHiFiPalette(paint.hiFiColours):undefined
    const palette=paletteFor(opening), darkPalette=closing&&paletteFor(closing)
    const paired=closing!==undefined

    function paintModel(model:Model,kind:Parameters<typeof applyFigmaModelPaint>[1]){
      function paint(recipe:MineSiteConfig,colours:typeof palette){
        if(recipe.colorTreatment==='hi-fi'&&colours)applyHiFiModel(model.root,kind,colours)
        else if(recipe.colorTreatment==='full')applyFullColorModel(model.root,kind)
      }
      if(closing){
        const meshes:{geometry:THREE.BufferGeometry;source:THREE.BufferAttribute}[]=[]
        model.root.traverse(object=>{
          if(object instanceof THREE.Mesh){
            const source=object.geometry.getAttribute('color') as THREE.BufferAttribute
            if(source)meshes.push({geometry:object.geometry,source})
          }
        })
        if(!darkPalette){
          for(const {geometry,source} of meshes)geometry.setAttribute(mineDarkColor,source.clone())
        }else{
          for(const {geometry,source} of meshes)geometry.setAttribute('color',source.clone())
          paint(closing,darkPalette)
          for(const {geometry,source} of meshes){
            geometry.setAttribute(mineDarkColor,geometry.getAttribute('color'))
            geometry.setAttribute('color',source)
          }
        }
      }
      paint(opening,palette)
    }

    function* paintTerrain(work:Linework,kind:'natural'|'site'|'earth'){
      function* paint(recipe:MineSiteConfig,colours:typeof palette,keepSource=false){
        if(recipe.colorTreatment==='full')paintFullColorTerrain(work,kind)
        else if(kind==='natural')yield* prepareNaturalTerrainPaint(work,colours,keepSource)
        else paintSiteSurfaces(work,kind==='earth',colours,keepSource)
      }
      const layer=paintedLayer(work,'terrain')
      if(closing&&opening.colorTreatment==='hi-fi'&&closing.colorTreatment==='source'){
        // Hi-Fi uses the authored source shading, so derive both paints in one pass.
        yield* paint(opening,palette,true)
        return
      }
      if(closing){
        const primary=layer.faceColors.slice()
        yield* paint(closing,darkPalette)
        layer.darkFaceColors=layer.faceColors
        layer.faceColors=primary
      }
      yield* paint(opening,palette)
    }

    const data=yield* prepareSiteGround({...config,colorTreatment:opening.colorTreatment},development,palette,paired?darkPalette??null:undefined,productionStage?.buildProductionEarthworks)
    const landform=getSiteLandform(config.terrainRelief,development)
    productionPerimeter=data.developmentEarthworks?.perimeterSegments
    revealHeightAt=data.developmentEarthworks?.heightAt??landform.heightAt
    const surfaceAt=data.developmentEarthworks?.surfaceAt??landform.surfaceAt
    revealContains=(x,z)=>Boolean(surfaceAt(x,z))
    yield* paintTerrain(data.grade,'natural')
    yield* paintTerrain(data.roads,config.showRoads?'site':'natural')
    yield* paintTerrain(data.earthworks,config.showRoads?'earth':'natural')
    addPaintedLinework(ground,data.grade,{...materials,terrain:{...materials.terrain,fill:gradeMaterial as unknown as THREE.MeshLambertMaterial}})
    addLinework(ground,data.ground,materials)
    addPaintedLinework(roads,data.roads,roadMaterials)
    addPaintedLinework(roads,data.earthworks,roadMaterials)
    addPaintedLinework(nature,data.vegetation,natureMaterials)
    natureFaces=nature.children.find((object):object is THREE.Mesh=>object instanceof THREE.Mesh)
    const fadeNature=!development&&paired&&((opening.colorTreatment==='source')!==(closing.colorTreatment==='source'))
    if(natureFill.transparent!==fadeNature){natureFill.transparent=fadeNature;natureFill.needsUpdate=true}
    yield
    if(data.developmentEarthworks){
      const {work,floorHeight,rampTruck,rampDirection,heightAt}=data.developmentEarthworks
      const terrain=paintedLayer(work,'terrain')
      function paintPit(shades:number[],colours:typeof palette,hiFi:boolean){
        if(productionStage){
          const lookup=new Map<number,THREE.Color>()
          const result=new Array<number>(shades.length)
          for(let i=0;i<shades.length;i+=3){
            const index=shades[i]
            let color=lookup.get(index)
            if(!color){
              const source=productionStage.productionTerrainColor(index,config.showRoads)
              color=new THREE.Color(source.color)
              if(colours){
                const target=new THREE.Color(colours[source.role])
                const midpoint=source.role==='terrain'?.83:source.role==='water'?.53:.72
                color=hiFi?recolourSourceShade(color,target,midpoint):target
              }
              lookup.set(index,color)
            }
            color.toArray(result,i)
          }
          return result
        }
        const base=new THREE.Color(colours?.earth??'#D5E0E7')
        const cut=colours?base.clone().multiplyScalar(.65):new THREE.Color('#A6B9C7')
        const water=new THREE.Color(colours?.water??'#A3C3D2')
        const color=new THREE.Color(), output=new Array<number>(shades.length)
        for(let i=0;i<shades.length;i+=3){
          const shade=shades[i]
          const paint=shade===.78?water:color.copy(cut).lerp(base,THREE.MathUtils.clamp((shade-.75)/.2,0,1))
          paint.toArray(output,i)
        }
        return output
      }
      if(closing)terrain.darkFaceColors=paintPit(terrain.faceColors,darkPalette,closing.colorTreatment==='hi-fi')
      terrain.faceColors=paintPit(terrain.faceColors,palette,opening.colorTreatment==='hi-fi')
      const pitFirst=roads.children.length
      addPaintedLinework(roads,work,{...materials,terrain:{...materials.terrain,fill:gradeMaterial as unknown as THREE.MeshLambertMaterial}})
      roads.children.slice(pitFirst).forEach(object=>{object.userData.drawingLayer='terrain'})
      const {work:assemblies,anchored,waterCrossing,excavator,rampMotion,trolley}=buildDevelopmentModels(config.dotSpacing,heightAt,floorHeight,rampTruck,rampDirection,true,productionStage?.emitProductionLayout,config)
      const works=[assemblies,...Object.values(excavator?.parts??{})]
      if(rampMotion)works.push(rampMotion.body,...rampMotion.wheels.map(wheel=>wheel.work))
      if(trolley)works.push(trolley)
      if(paired){
        const layers=[...works,waterCrossing].map(work=>paintedLayer(work,'structure'))
        const openingColours=layers.map(layer=>layer.faceColors.slice())
        if(darkPalette)paintDevelopmentModels(works,waterCrossing,darkPalette,closing.colorTreatment==='hi-fi')
        layers.forEach((layer,i)=>{layer.darkFaceColors=layer.faceColors;layer.faceColors=openingColours[i]})
      }
      if(palette)paintDevelopmentModels(works,waterCrossing,palette,opening.colorTreatment==='hi-fi')
      const group=new THREE.Group();group.name=production?'Production / Operating mine and process plant':'Development / Pit, processing circuit and construction';addPaintedLinework(group,assemblies,materials);content.add(group)
      if(crossingMaterials){
        const crossing=new THREE.Group()
        crossing.name='Development / Elevated process-water crossing'
        addPaintedLinework(crossing,waterCrossing,crossingMaterials)
        content.add(crossing)
      }
      for(const [id,point] of anchored)annotationAnchors.set(id,new THREE.Vector3(...point))
      if(!production){
        developmentWater=createDevelopmentWaterMotion(heightAt)
        ground.add(developmentWater.root)
        developmentMotion.push(developmentWater.animate)
      }
      developmentMotion.push(createDevelopmentConveyorMotion(group,assemblies,materials))
      if(rampMotion&&excavator&&rampTruckMaterials){
        const truck=mountDevelopmentRampTruck(group,rampTruckMaterials,rampMotion,developmentRampRoute,heightAt)
        const arm=mountDevelopmentExcavator(group,materials,excavator,annotationAnchors.get(developmentTargets.excavator)!)
        const loading=excavatorLoading
        const spot=new THREE.Vector3(-.75,0,10.65)
          .applyAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(loading.digYaw))
          .add(new THREE.Vector3(...excavator.origin))
        const spoil=mountDevelopmentExcavatorSpoil(group,materials,heightAt,excavator.origin,arm.bucket,[spot.x,spot.z],truck.loadFrame,loading.bedRun,rampTruckMaterials)
        developmentMotion.push((time,activity)=>{
          const {sequence,phase,pass,opacity,active}=sampleDevelopmentHaulCycle(time*haulPlaybackRate,activity,truck.arrivalTime,loading)
          truck.animate(sequence)
          truck.root.visible=opacity>0
          if(opacity!==rampTruckOpacity)setRampTruckOpacity(opacity)
          arm.animate(phase,1)
          const pickup=THREE.MathUtils.clamp((phase-loading.pickupStart)/(loading.pickupEnd-loading.pickupStart),0,1)
          const dump=THREE.MathUtils.clamp((phase-loading.dumpStart)/(loading.dumpEnd-loading.dumpStart),0,1)
          spoil(pickup,dump,active,pass)
        })
      }
      if(trolley){
        const carriage=new THREE.Group()
        carriage.name='Development tower crane / carriage and hook'
        addPaintedLinework(carriage,trolley,materials)
        carriage.children.forEach(child=>{child.name=carriage.name+' / '+child.name})
        group.add(carriage)
        developmentMotion.push((time,activity)=>{
          carriage.position.x=-4.5*THREE.MathUtils.clamp(activity,0,1)*activityStroke(time%14,2.5,4,1.5,4)
        })
      }
    }
    const staticWork=new Linework(config.dotSpacing),masterWork=new Map<string,Linework>(),vertex=new THREE.Vector3()
    const placedObjects=production?productionSharedSiteObjects:development?developmentSharedSiteObjects:siteObjectsForLayout(config.siteLayout)
    for(const [index,item] of placedObjects.entries()){
      yield
      if(config.trafficCount>0&&!development&&replacedParkedTrucks.has(item.id)&&config.objects[item.id]?.visible!==true)continue
      const modelMaterials=materialsForMaster(item.master),model=createModel(item.spec,modelMaterials,config.dotSpacing)
      paintCoverage.push({id:item.id,...applyFigmaModelPaint(model.root,item.spec.kind),outlines:applyReadableOutlines(model.root,modelMaterials)})
      paintModel(model,item.spec.kind)
      if(item.spec.kind==='rig')batchRigRuntime(model.root,modelMaterials,config.dotSpacing)
      model.root.name=item.name;model.root.position.set(...item.position);model.root.userData.figmaId=item.figmaId??item.id;model.root.userData.masterId=item.master
      const setting={...config.objects[item.id],...instanceArtefactSettings(config.artefacts[item.master],config.objects[item.id])}
      const stageYaw=production?THREE.MathUtils.degToRad(productionDefaultHeading(item.id)):0
      model.root.rotation.y=stageYaw+THREE.MathUtils.degToRad(setting?.heading??0)+(isVehicleKind(item.spec.kind)?vehicleSceneYaw:item.spec.kind==='rig'?rigSceneYaw:isModularSpec(item.spec)?modularSceneYaw:isCoreStorageKind(item.spec.kind)?coreStorageSceneYaw:isStorageMaster(item.master)?storageSceneYaw:isIndustrialMaster(item.master)?industrialSceneYaw:isEquipmentMaster(item.master)?equipmentSceneYaw:0)
      if(isVehicleKind(item.spec.kind)){const position=vehicleScenePosition(item,item.spec.kind,setting?.heading??0,config.trafficScale);model.root.position.set(...position);model.root.scale.setScalar(vehicleSceneScale);model.root.userData.sourcePlacement={scale:vehicleSceneScale,yaw:vehicleSceneYaw,anchor:position,sourceRootPixel:vehicleRootPixel(item.spec.kind),surfaceHeight:vehicleBearingDatum(item,item.spec.kind,setting?.heading??0,config.trafficScale),scope:'Current native illustration projection; fixed internal pose, unresolved movement'}}
      if(item.spec.kind==='rig'){model.root.scale.setScalar(rigSceneScale);model.root.userData.sourcePlacement={scale:rigSceneScale,yaw:rigSceneYaw,anchor:item.position,sourceRootPixel:[221.95625,324.135075],surfaceHeight:.06,scope:'source illustration projection; not manufacturer metres'}}
      if(isModularSpec(item.spec)){model.root.scale.setScalar(modularSceneScale);model.root.userData.sourcePlacement={scale:modularSceneScale,yaw:modularSceneYaw,anchor:item.position,sourceRootPixel:modularRootPixel(item.master),surfaceHeight:.06,scope:'current source illustration geometry and exact source anchor; closed static state'}}
      if(isCoreStorageKind(item.spec.kind)){model.root.scale.setScalar(coreStorageSceneScale);model.root.userData.sourcePlacement={scale:coreStorageSceneScale,yaw:coreStorageSceneYaw,anchor:item.position,sourceRootPixel:coreStorageRootPixel(item.spec.kind),surfaceHeight:.06,scope:'current source illustration geometry and exact source anchor'}}
      if(isStorageMaster(item.master)){model.root.scale.setScalar(storageSceneScale);model.root.userData.sourcePlacement={scale:storageSceneScale,yaw:storageSceneYaw,anchor:item.position,surfaceHeight:.06,scope:'source-derived storage ground datum; illustration units, not manufacturer metres'}}
      if(isIndustrialMaster(item.master)){model.root.scale.setScalar(industrialSceneScale);model.root.userData.sourcePlacement={scale:industrialSceneScale,yaw:industrialSceneYaw,anchor:item.position,surfaceHeight:.06,scope:'Source slab-top datum; finite slab bottom anchored to pad. Source illustration units, not metres.'}}
      if(isEquipmentMaster(item.master)){model.root.scale.setScalar(equipmentSceneScale);model.root.userData.sourcePlacement={scale:equipmentSceneScale,yaw:equipmentSceneYaw,anchor:item.position,surfaceHeight:.06,scope:'Actual bearing datum on compacted source pad; weather anchor tips buried below datum. Illustration units, not metres.'}}
      applyMachineScale(model.root,item.spec.kind,config.trafficScale)
      const authoredPosition=model.root.position.toArray()
      const field=landform,heightAt=data.developmentEarthworks?.heightAt??field.heightAt
      const seat=seatedRootHeight(item,authoredPosition,heightAt,setting?.heading??0,config.trafficScale)
      if(development&&!isProductionNativeMaster(item.master)){
        // Shared part builders are authored at two Studio units per source unit.
        // This stage retains the full drawing scale of three units.
        model.root.scale.multiplyScalar(1.5)
        const groundHeight=heightAt(authoredPosition[0],authoredPosition[2])
        model.root.position.y=groundHeight+1.5*(seat-groundHeight)
        if(item.spec.kind==='gate')seatDevelopmentFootings(model.root,['gate/foundation','gate/receiver-plinth'],0,heightAt)
        if(item.spec.kind==='module')seatDevelopmentFootings(model.root,['module.floor'],0,heightAt)
        // The containment liner and the tank it supports share the same
        // finished datum. Keep the floor above coplanar terrain paint.
        if(item.spec.kind==='bund'||item.figmaId==='9315:457974'||item.figmaId==='9315:457617')model.root.position.y+=.015
      }else model.root.position.y=seat
      model.root.userData.landformSeat={height:heightAt(model.root.position.x,model.root.position.z),triangle:field.surfaceAt(model.root.position.x,model.root.position.z)?.triangle}
      model.root.userData.sourcePlacement={...model.root.userData.sourcePlacement,authoredAnchor:authoredPosition,anchor:model.root.position.toArray(),surfaceHeight:model.root.userData.landformSeat.height}
      if((production||annotationIds.has(item.id))&&setting?.visible!==false){
        model.root.updateMatrixWorld(true)
        const bounds=new THREE.Box3().setFromObject(model.root)
        if(!bounds.isEmpty())annotationAnchors.set(item.id,new THREE.Vector3((bounds.min.x+bounds.max.x)/2,bounds.max.y,(bounds.min.z+bounds.max.z)/2))
      }
      if(config.siteLayout==='hi-fi' && setting?.visible!==false && config.showFills){
        model.root.updateMatrixWorld(true)
        const bounds=new THREE.Box3().setFromObject(model.root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3())
        if(Number.isFinite(size.x) && size.x>0 && size.z>0){
          const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,32),shadowMaterial)
          shadow.name='Contact shadow / '+item.name;shadow.rotation.x=-Math.PI/2
          shadow.scale.set(size.x*.52,size.z*.52,1)
          shadow.position.set(center.x+size.y*.08,heightAt(center.x,center.z)+.025,center.z+size.y*.06)
          content.add(shadow)
        }
      }
      const fork=development&&item.spec.kind==='forklift'?model.root.getObjectByName('forklift/fork-carriage'):undefined
      if(fork instanceof THREE.Group){
        const liftRod=model.root.getObjectByName('forklift.lift-rod')!
        const crosshead=model.root.getObjectByName('forklift.rod-crosshead')!
        const actuator=new THREE.Group()
        actuator.name='forklift/lift-actuator/rod and crosshead'
        actuator.add(liftRod,crosshead)
        fork.removeFromParent()
        batchVehicleRuntime(model.root,modelMaterials,config.dotSpacing)
        for(const moving of [fork,actuator]){
          batchVehicleRuntime(moving,modelMaterials,config.dotSpacing)
          moving.children.forEach(child=>{if(child.userData.primitive)child.name=moving.name+'/'+child.name})
          model.root.add(moving)
        }
        // A short unloaded carriage check. The visible rod remains seated
        // inside its fixed barrel; the source does not show the reeving.
        model.animate=(time,activity)=>{
          const stroke=.54*THREE.MathUtils.clamp(activity,0,1)*activityStroke(time%19,4.2,2,1.8,2.6)
          fork.position.y=stroke
          actuator.position.y=stroke*.5
        }
      }
      if(fork||animatedKinds.includes(item.spec.kind)&&!isEquipmentMaster(item.master)){
        content.add(model.root);models.push({id:item.id,model,phase:fork?0:index*.73,baseYaw:stageYaw+sourceModelPose(item).yaw})
      }else {
        // Batch parked vehicles and buildings; retain separate assemblies for moving parts.
        let work=staticWork
        if(ownMaterials(item.master)){
          if(!masterWork.has(item.master))masterWork.set(item.master,new Linework(config.dotSpacing))
          work=masterWork.get(item.master)!
        }
        model.root.updateMatrixWorld(true)
        if(setting?.visible!==false)model.root.traverse(object=>{
          if(!(object instanceof THREE.LineSegments||object instanceof THREE.Points||object instanceof THREE.Mesh))return
          const positions=object.geometry.getAttribute('position'),ink=object.userData.ink as Ink
          const primitive=object instanceof THREE.Points?'dots':object instanceof THREE.Mesh?'faces':'lines'
          const target=work.layers[ink][primitive]
          const ranges=work.ranges[ink][primitive]??=[]
          const owned=(key:string)=>{let node:THREE.Object3D|null=object;while(node){if(typeof node.userData[key]==='string')return node.userData[key];if(node===model.root)break;node=node.parent}return null};const path:string[]=[];let ancestor:THREE.Object3D|null=object;while(ancestor&&ancestor!==model.root){path.unshift(ancestor.name);ancestor=ancestor.parent}ranges.push({sourceInstanceId:item.figmaId??item.id,masterId:item.figmaMaster??item.master,partId:owned('partId')??owned('hostPartId'),featureId:owned('featureId'),hostPartId:owned('hostPartId'),sourcePath:path.join('/'),start:target.length/3,count:positions.count})
          for(let i=0;i<positions.count;i++){vertex.fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld);target.push(vertex.x,vertex.y,vertex.z)}
          if(object instanceof THREE.Mesh){
            appendFaceColors(work.layers[ink],object.geometry)
            // Preserve ideal transformed authoring normals rather than infer them from
            // already-rounded world-space Float32 positions on thin surfaces.
            const normals=object.geometry.getAttribute('normal'),normalMatrix=new THREE.Matrix3().getNormalMatrix(object.matrixWorld)
            for(let i=0;i<normals.count;i++){vertex.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();work.layers[ink].faceNormals.push(vertex.x,vertex.y,vertex.z)}
          }
        })
        disposeGeometry(model.root)
      }
    }
    yield
    addPaintedLinework(content,staticWork,materials)
    for(const[master,work]of masterWork){const group=new THREE.Group();group.name='Artefact instances / '+master;group.userData.masterId=master;addPaintedLinework(group,work,materialsForMaster(master));content.add(group)}
    if(!development)config.routes.forEach(route=>addLinework(routes,buildRouteLine(route,config.dotSpacing*1.6,config.terrainRelief),materials))
    const plans=development?[]:config.routes.map(planTrafficRoute)
    for(let i=0;i<(development?0:config.trafficCount);i++){
      yield
      const routeIndex=i%config.routes.length,route=config.routes[routeIndex],plan=plans[routeIndex]
      const master=i%3===2?'5447:2000':'5447:2014',spec=modelSpecs[master],modelMaterials=materialsForMaster(master)
      const model=createModel(spec,modelMaterials,config.dotSpacing);paintCoverage.push({id:'traffic-'+i,...applyFigmaModelPaint(model.root,spec.kind),outlines:applyReadableOutlines(model.root,modelMaterials)});paintModel(model,spec.kind);batchVehicleRuntime(model.root,modelMaterials,config.dotSpacing);model.root.userData.masterId=master
      model.root.name=`Traffic / ${route.name} / ${i+1}`;content.add(model.root)
      const slots=Math.ceil((config.trafficCount-routeIndex)/config.routes.length),phase=Math.floor(i/config.routes.length)/slots
      traffic.push({model,agent:createTrafficAgent(plan,phase,savedClocks[i]??trafficTime),kind:spec.kind,master})
    }
    for(const vehicle of traffic){vehicle.model.root.scale.setScalar(vehicleSceneScale);applyMachineScale(vehicle.model.root,'truck',config.trafficScale)}
    agents=traffic.map(vehicle=>vehicle.agent)
    const weatherFill=masterMaterials.get(weatherStationMaster)?.structure.fill
    const fillSets=[materials,...masterMaterials.values()]
    if(crossingMaterials)fillSets.push(crossingMaterials)
    if(rampTruckMaterials)fillSets.push(rampTruckMaterials)
    for(const set of fillSets)for(const {fill} of Object.values(set))bindMinePalette(fill,paletteUniforms,{paired,weather:fill===weatherFill})
    bindMinePalette(gradeMaterial,paletteUniforms,{paired,terrain:true})
    bindMinePalette(roadFill,paletteUniforms,{paired,terrain:true})
    bindMinePalette(natureFill,paletteUniforms,{paired})
    if(paired||weatherFill)content.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return
      const geometry=object.geometry,colour=geometry.getAttribute('color')
      if(!colour)return
      if(paired&&!geometry.hasAttribute(mineDarkColor))geometry.setAttribute(mineDarkColor,colour)
      if(object.material===weatherFill){
        const mask=new Float32Array(colour.count)
        for(const range of object.userData.partRanges??[]){
          if(!range.featureId&&/^equipment\.weather-station\.tripod-leg-[123]$/.test(range.partId??''))mask.fill(1,range.start,range.start+range.count)
        }
        geometry.setAttribute(mineWeatherLeg,new THREE.BufferAttribute(mask,1))
      }
    })
    applyStyle();applyContentSettings();pose();publishStats(true);dirty=true
  }
  function build(){for(const _ of buildSteps()){}}
  const natureLineDark=new THREE.Color()
  const natureFillDark=new THREE.Color()
  // Existing-site marks stay readable on slate without competing with cyan infrastructure.
  const technicalLandmarkFill='#78909B'
  const technicalLandmarkLine='#7D96A6'
  const natureLinePaint=(appearance:MineSiteConfig)=>appearance.technicalLandmarks?technicalLandmarkLine:appearance.colorTreatment==='full'||appearance.colorTreatment==='hi-fi'?mineHiFiLineColours.vegetation:figmaPalette.nature
  function applyStyle() {
    renderer.setClearColor(config.backgroundColor,transparent?0:1)
    const amount=paletteBlend?.amount??0
    paletteUniforms.amount.value=amount
    paletteUniforms.terrainBackdrop.value.set(config.backgroundColor)
    paletteUniforms.terrainFillMix.value=config.terrainFillMix
    const opening=paletteBlend?.opening??config
    natureLine.color.set(natureLinePaint(opening))
    natureFill.color.set(opening.technicalLandmarks?technicalLandmarkFill:'#FFFFFF')
    if(paletteBlend){
      natureLine.color.lerp(natureLineDark.set(natureLinePaint(paletteBlend.closing)),amount)
      natureFill.color.lerp(natureFillDark.set(paletteBlend.closing.technicalLandmarks?technicalLandmarkFill:'#FFFFFF'),amount)
    }
    if(natureFaces){
      const opacity=natureFill.transparent&&paletteBlend?(paletteBlend.opening.colorTreatment==='source'?amount:1-amount):1
      natureFill.opacity=opacity
      natureFill.depthWrite=opacity===1
      natureFaces.visible=opacity>0&&config.showFills
    }
    const viewportScale=Math.min(1,Math.max(.4,viewportWidth/1200))
    styleArtefactMaterials(materials,config,{},viewportScale,renderer.getPixelRatio())
    if(rampTruckMaterials){
      styleArtefactMaterials(rampTruckMaterials,config,{},viewportScale,renderer.getPixelRatio())
      setRampTruckOpacity(rampTruckOpacity)
    }
    if(crossingMaterials){
      // The accepted Development drawing de-emphasizes this elevated utility.
      styleArtefactMaterials(crossingMaterials,config,{},viewportScale,renderer.getPixelRatio())
      for(const {fill,line,dot} of Object.values(crossingMaterials)){
        fill.transparent=true
        fill.depthWrite=false
        fill.opacity=.45
        line.opacity*=.45
        dot.uniforms.uOpacity.value*=.45
      }
    }
    for(const[master,set]of masterMaterials)styleArtefactMaterials(set,config,{...config.artefacts[master],lineColor:config.artefacts[master]?.lineColor ?? (usesMachineColor(master)?config.equipmentLineColor??undefined:undefined)},viewportScale,renderer.getPixelRatio())
    const weatherFill=masterMaterials.get(weatherStationMaster)?.structure.fill
    if(weatherFill){
      const target=paletteUniforms.weatherLegColour.value.set(config.artefacts[weatherStationMaster]?.lineColor??config.structureColor)
      const tint=weatherFill.color
      target.setRGB(tint.r?target.r/tint.r:0,tint.g?target.g/tint.g:0,tint.b?target.b/tint.b:0)
    }
    dirty=true
  }
  function applyContentSettings(){
    content.traverse(object=>{
      const master=masterForObject(object),override=master?config.artefacts[master]:undefined
      const visible=artefactPrimitiveVisible(object.userData.primitive,config,override)
      if(visible!==undefined)object.visible=visible
    })
    if(natureFaces)natureFaces.visible=config.showFills&&natureFill.opacity>0
    ground.visible=config.showTerrain;nature.visible=config.showVegetation;roads.visible=true;routes.visible=config.showRoutes
    for(const {id,model,baseYaw} of models){const setting=config.objects[id];model.root.visible=setting?.visible??true;model.root.rotation.y=THREE.MathUtils.degToRad(instanceArtefactSettings(config.artefacts[String(model.root.userData.masterId)],setting).heading)+baseYaw}
    dirty=true
  }
  const viewForFocus=()=>production&&!responsiveFrame&&config.focus==='site'?productionSiteView:cameraViews[config.focus]
  const fitHeight=()=>production&&!responsiveFrame&&config.focus==='site'?1/productionMasterAspect:.58
  function frameCamera() {
    const view=viewForFocus()
    if(responsiveFrame){const b=frameBounds(view.span);camera.left=b.left;camera.right=b.right;camera.top=b.top;camera.bottom=b.bottom}
    else {
      const aspect=Math.max(1,host.clientWidth)/Math.max(1,host.clientHeight)
      const horizontal=Math.max(view.span,view.span*fitHeight()*aspect),vertical=horizontal/aspect
      camera.left=-horizontal/2;camera.right=horizontal/2;camera.top=vertical/2;camera.bottom=-vertical/2
    }
    const target=new THREE.Vector3(...(cameraTarget??view.target)),azimuth=THREE.MathUtils.degToRad(config.cameraAzimuth),elevation=THREE.MathUtils.degToRad(config.cameraElevation)
    camera.position.set(Math.sin(azimuth)*500*Math.cos(elevation),500*Math.sin(elevation),Math.cos(azimuth)*500*Math.cos(elevation)).add(target)
    camera.zoom=config.cameraZoom;controls.target.copy(target);camera.lookAt(target);camera.updateProjectionMatrix();controls.update();dirty=true
  }
  function followCamera() {
    if(!cameraFollow.length||cameraDragging)return
    const view=viewForFocus(),target=new THREE.Vector3(...(cameraTarget??view.target))
    const azimuth=THREE.MathUtils.degToRad(config.cameraAzimuth),elevation=THREE.MathUtils.degToRad(config.cameraElevation)
    const position=new THREE.Vector3(Math.sin(azimuth)*500*Math.cos(elevation),500*Math.sin(elevation),Math.cos(azimuth)*500*Math.cos(elevation)).add(target)
    const basePosition=position.clone(),baseTarget=target.clone()
    for(const follow of cameraFollow){
      const vehicle=traffic[follow.vehicle]
      if(!vehicle)continue
      const forward=vehicle.agent.tangent.clone().setY(0).normalize()
      if(forward.lengthSq()<.001)continue
      const right=new THREE.Vector3(forward.z,0,-forward.x),offset=follow.offset??[0,0,0]
      const focus=vehicle.model.root.position.clone().addScaledVector(forward,4+offset[0]).addScaledVector(right,offset[2]).add(new THREE.Vector3(0,2+offset[1],0))
      const azimuth=THREE.MathUtils.degToRad(follow.azimuth),elevation=THREE.MathUtils.degToRad(follow.elevation)
      const direction=forward.clone().multiplyScalar(-Math.cos(azimuth)).addScaledVector(right,Math.sin(azimuth)).multiplyScalar(Math.cos(elevation)).add(new THREE.Vector3(0,Math.sin(elevation),0))
      const behind=focus.clone().addScaledVector(direction,500)
      position.addScaledVector(behind.sub(basePosition),follow.weight)
      target.addScaledVector(focus.sub(baseTarget),follow.weight)
    }
    camera.position.copy(position);controls.target.copy(target);camera.lookAt(target);camera.updateMatrixWorld();dirty=true
  }
  function resize() {
    invalidateAnnotationMetrics()
    const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight)
    const buffer=responsiveFrame?drawingBuffer(width,height,view.devicePixelRatio||1,Math.min(maxSize,viewportLimit[0]),Math.min(maxSize,viewportLimit[1])):undefined
    const ratio=buffer?.ratio??renderer.getPixelRatio()
    if(width===viewportWidth&&height===viewportHeight&&ratio===viewportRatio)return false
    viewportWidth=width;viewportHeight=height;viewportRatio=ratio
    if(buffer)renderer.setDrawingBufferSize(width,height,ratio);else renderer.setSize(width,height,false)
    // Retain orbit orientation on resize; update only the fit bounds.
    const sceneView=viewForFocus(),aspect=width/height,span=Math.max(sceneView.span,sceneView.span*fitHeight()*aspect)
    if(responsiveFrame){const b=frameBounds(sceneView.span);camera.left=b.left;camera.right=b.right;camera.top=b.top;camera.bottom=b.bottom}
    else {camera.left=-span/2;camera.right=span/2;camera.top=span/aspect/2;camera.bottom=-span/aspect/2}
    updateViewportCover()
    applyStyle();dirty=true
    return true
  }
  function updateViewportCover() {
    if (viewportCover && viewportWidth && viewportHeight) {
      const frame = coverFrame(viewportWidth, viewportHeight, viewportCover)
      camera.setViewOffset(frame.fullWidth, frame.fullHeight, frame.offsetX, frame.offsetY, frame.width, frame.height)
    } else {
      camera.clearViewOffset()
    }
    dirty = true
  }
  function pose() {
    for(const animate of developmentMotion)animate(machineTime,config.microMotion)
    for(const {id,model,phase} of models)model.animate(machineTime+phase,config.microMotion*instanceArtefactSettings(config.artefacts[String(model.root.userData.masterId)],config.objects[id]).activity,0)
    for(const vehicle of traffic){
      vehicle.model.root.position.copy(vehicle.agent.position)
      seatTrafficVehicle(vehicle.model.root,vehicle.kind,vehicle.agent.tangent,getSiteLandform(config.terrainRelief).heightAt)
      vehicle.model.animate(time,config.microMotion*(config.artefacts[vehicle.master]?.activity??1),vehicle.agent.state.travel/config.trafficScale)
    }
  }
  function publishStats(force=false) {
    if(!force&&time-lastStats<.5)return
    lastStats=time
    let points=0,segments=0,meshes=0
    content.traverse(object=>{
      if(object instanceof THREE.Points)points+=object.geometry.getAttribute('position').count
      if(object instanceof THREE.LineSegments)segments+=object.geometry.getAttribute('position').count/2
      if(object instanceof THREE.Mesh)meshes++
    })
    host.dataset.pointCount=String(points);host.dataset.lineCount=String(segments);host.dataset.meshCount=String(meshes)
    host.dataset.sceneTime=time.toFixed(3);host.dataset.trafficCount=String(traffic.length);host.dataset.machineCount=String(siteObjects.length)
    host.dataset.motion=motion.matches?'reduced':paused?'paused':'playing'
    host.dataset.trafficPosition=traffic[0]?.model.root.position.toArray().map(n=>n.toFixed(3)).join(',')??''
    host.dataset.trafficState=traffic[0]?.agent.state.status??'';host.dataset.trafficStation=traffic[0]?.agent.state.station??''
    host.dataset.trafficStates=JSON.stringify(traffic.map(v=>({state:v.agent.state.status,station:v.agent.state.station,remaining:v.agent.state.remaining,position:v.model.root.position.toArray()})))
    host.dataset.drawCalls=String(renderer.info.render.calls)
  }
  type AnnotationMetrics={rect:{left:number;top:number;width:number;height:number};width:number;height:number;occupied:AnnotationBox[];elements:HTMLElement[];sizes:Map<HTMLElement,{width:number;height:number}>}
  let annotationMetrics:AnnotationMetrics|undefined,annotationMeasureFrame=0
  let annotationObserver:ResizeObserver|undefined,annotationMutation:MutationObserver|undefined,annotationCardObserver:ReturnType<typeof createAnnotationCardObserver>|undefined
  const annotationObserved=new Set<Element>()
  function invalidateAnnotationMetrics(){annotationMetrics=undefined;if(!responsiveFrame||!annotationLayer||annotationMeasureFrame)return;annotationMeasureFrame=view.requestAnimationFrame(()=>{annotationMeasureFrame=0;measureAnnotationMetrics()})}
  function measureAnnotationMetrics(){
    const layer=annotationLayer;if(!layer||disposed)return
    const rect=layer.getBoundingClientRect(),width=layer.clientWidth,height=layer.clientHeight
    if(!width||!height||!rect.width||!rect.height)return
    const {region,grid,card}=findAnnotationTrack(layer)
    annotationCardObserver?.setTrack(grid,region,card)
    const occupied:AnnotationBox[]=[],cardBox=annotationCardBox(card,rect,width,height);if(cardBox)occupied.push(cardBox)
    const elements=Array.from(layer.querySelectorAll<HTMLElement>('[data-annotation-target]')),sizes=new Map<HTMLElement,{width:number;height:number}>()
    for(const el of elements){const r=el.getBoundingClientRect();sizes.set(el,{width:r.width*width/rect.width,height:r.height*height/rect.height})}
    annotationMetrics={rect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height},width,height,occupied,elements,sizes}
    for(const node of [layer,host,...(card?[card]:[]),...elements])if(!annotationObserved.has(node)){annotationObserved.add(node);annotationObserver?.observe(node)}
    dirty=true
  }
  function setCachedAnnotationLayer(layer:HTMLElement|null){
    annotationObserver?.disconnect();annotationObserver=undefined;annotationObserved.clear();annotationMutation?.disconnect();annotationMutation=undefined;annotationCardObserver?.disconnect();annotationCardObserver=undefined
    if(annotationMeasureFrame)view.cancelAnimationFrame(annotationMeasureFrame);annotationMeasureFrame=0;annotationMetrics=undefined;annotationLayer=layer
    if(responsiveFrame&&layer){annotationObserver=new ResizeObserver(()=>invalidateAnnotationMetrics());annotationMutation=new MutationObserver(()=>invalidateAnnotationMetrics());annotationCardObserver=createAnnotationCardObserver(invalidateAnnotationMetrics);annotationMutation.observe(layer,{childList:true,characterData:true,subtree:true});invalidateAnnotationMetrics()}
    dirty=true
  }
  function draw() {if(!lost&&!disposed){
    if(drawingState){drawingPass??=createDrawingPass(renderer,scene,camera,content,drawingBoundary());drawingPass.render(drawingState)}
    else renderer.render(scene,camera)
    if(annotationLayer){
      camera.updateMatrixWorld()
      const layer=annotationLayer,cache=responsiveFrame?annotationMetrics:undefined
      if(responsiveFrame&&!cache){invalidateAnnotationMetrics();dirty=false;return}
      const rect=cache?.rect??layer.getBoundingClientRect(),width=cache?.width??layer.clientWidth,height=cache?.height??layer.clientHeight
      const occupied:AnnotationBox[]=cache?cache.occupied.slice():[]
      const root=layer.getRootNode(),card=root instanceof Document||root instanceof ShadowRoot?root.querySelector('.scrolling-track-card-group'):null
      if(!cache&&card&&width&&height&&rect.width&&rect.height){const r=card.getBoundingClientRect();occupied.push({x:(r.left-rect.left)*width/rect.width,y:(r.top-rect.top)*height/rect.height,width:r.width*width/rect.width,height:r.height*height/rect.height})}
      const elements=cache?.elements??Array.from(layer.querySelectorAll<HTMLElement>('[data-annotation-target]'))
      // The walkthrough canvas and annotation layer share the stage rectangle.
      const measured=elements.map(el=>{const anchor=annotationAnchors.get(el.dataset.annotationTarget??'');const point=anchor?.clone().project(camera);const size=cache?.sizes.get(el);return {el,width:size?.width??el.offsetWidth,height:size?.height??el.offsetHeight,point}}).sort((a,b)=>Number(!!b.point&&(Math.abs(b.point.x)>1||Math.abs(b.point.y)>1))-Number(!!a.point&&(Math.abs(a.point.x)>1||Math.abs(a.point.y)>1)))
      for(const {el,width:w,height:h,point} of measured){
        const line=layer.querySelector<SVGGElement>(`[data-annotation-line="${el.dataset.annotationIndex}"]`)
        if(!point||!width||!height){el.style.visibility='hidden';line?.setAttribute('visibility','hidden');continue}
        if(layer.hasAttribute('data-compact-annotations')){
          const x=(point.x+1)*width/2,y=(1-point.y)*height/2
          const outside=x<9||x>width-9||y<9||y>height-9||Math.abs(point.z)>1
          el.dataset.offscreen=String(outside)
          line?.setAttribute('visibility',outside?'hidden':'visible')
          line?.setAttribute('transform',`translate(${x} ${y})`)
          continue
        }
        line?.removeAttribute('transform')
        const status = el.querySelector<HTMLElement>('[data-annotation-offscreen]')
        const mobile = width <= 767
        const outside = Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || Math.abs(point.z) > 1
        // The offscreen label may appear before the observer measures its height.
        const labelHeight = mobile ? Math.min(height - 16, h + (outside && status?.hidden ? 24 : 0)) : h
        const reservedHeight = labelHeight + (mobile ? 4 : development ? 64 : 28)
        const subjects=development?measured.flatMap(item=>item.el!==el&&item.point?[{x:(item.point.x+1)*width/2-35,y:(1-item.point.y)*height/2-35,width:70,height:70}]:[]):[]
        const placement = placeAnnotation(point, {width:w,height:reservedHeight}, {width,height}, [...occupied,...subjects],development&&el.dataset.annotationTarget===developmentTargets.plant?'left':undefined)
        const {x,y,tipX,tipY,offscreen}=placement
        occupied.push({x,y,width:w,height:reservedHeight})
        el.style.left = `${x}px`
        el.style.top = `${y}px`
        el.style.visibility = 'visible'
        el.dataset.offscreen = String(offscreen)
        if (status) {
          status.hidden = !offscreen
          status.style.display = offscreen ? 'block' : 'none'
        }
        if (line) {
          line.setAttribute('visibility','visible')
          const segment = line.querySelector('line'), dot = line.querySelector('circle')
          const startX = Math.max(x, Math.min(x + w, tipX)), startY = Math.max(y, Math.min(y + labelHeight, tipY))
          segment?.setAttribute('x1', String(startX))
          segment?.setAttribute('y1', String(startY))
          segment?.setAttribute('x2', String(tipX))
          segment?.setAttribute('y2', String(tipY))
          dot?.setAttribute('cx', String(tipX))
          dot?.setAttribute('cy', String(tipY))
          if (offscreen) segment?.setAttribute('stroke-dasharray', '5 4')
          else segment?.removeAttribute('stroke-dasharray')
        }
      }
    }
    dirty=false
  }}
  function contextLost(event:Event){event.preventDefault();lost=true;host.dataset.webglUnavailable='true';disposeGeometry(content)}
  function contextRestored(){lost=false;delete host.dataset.webglUnavailable;if(ready)build();dirty=true}
  function motionChanged(){reduced=motion.matches;if(reduced){time=0;machineTime=0;trafficTime=0;agents.forEach(resetTrafficAgent);pose()}dirty=true;publishStats(true)}
  let cameraEdited:((camera:{cameraZoom:number;cameraAzimuth:number;cameraElevation:number;target?:[number,number,number];followOffset?:[number,number,number]})=>void)|undefined
  let cameraPan=false, cameraEditScope:string|undefined
  let gestureChanged=false, gestureCancelled=false
  function orbitChanged(){dirty=true;if(cameraDragging)gestureChanged=true}
  function orbitStarted(){cameraDragging=true;gestureChanged=false;gestureCancelled=false}
  function orbitEnded(){
    if(!cameraEdited||!gestureChanged||gestureCancelled){
      cameraDragging=false
      if(gestureCancelled)frameCamera()
      return
    }
    const offset=camera.position.clone().sub(controls.target),spherical=new THREE.Spherical().setFromVector3(offset)
    const follow=cameraFollow.length===1&&cameraFollow[0].weight===1?cameraFollow[0]:undefined, vehicle=follow&&traffic[follow.vehicle]
    if(vehicle){
      const forward=vehicle.agent.tangent.clone().setY(0).normalize(),right=new THREE.Vector3(forward.z,0,-forward.x)
      const base=vehicle.model.root.position.clone().addScaledVector(forward,4).add(new THREE.Vector3(0,2,0)),pan=controls.target.clone().sub(base)
      cameraEdited({cameraZoom:THREE.MathUtils.clamp(camera.zoom,mineCameraZoom.min,mineCameraZoom.max),cameraAzimuth:THREE.MathUtils.radToDeg(Math.atan2(offset.dot(right),-offset.dot(forward))),cameraElevation:THREE.MathUtils.clamp(90-THREE.MathUtils.radToDeg(spherical.phi),mineCameraElevation.min,mineCameraElevation.max),followOffset:[THREE.MathUtils.clamp(pan.dot(forward),-100,100),THREE.MathUtils.clamp(pan.y,-100,100),THREE.MathUtils.clamp(pan.dot(right),-100,100)]})
    }else cameraEdited({cameraZoom:THREE.MathUtils.clamp(camera.zoom,mineCameraZoom.min,mineCameraZoom.max),cameraAzimuth:THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(spherical.theta),-180,180),cameraElevation:THREE.MathUtils.clamp(90-THREE.MathUtils.radToDeg(spherical.phi),mineCameraElevation.min,mineCameraElevation.max),...(cameraPan?{target:controls.target.toArray() as [number,number,number]}:{})})
    cameraDragging=false
  }
  controls.addEventListener('start',orbitStarted)
  controls.addEventListener('end',orbitEnded)
  controls.addEventListener('change',orbitChanged)
  let selectionDown:{x:number;y:number}|null=null
  function selectionStart(event:PointerEvent){if(selectingVehicle&&event.button===0)selectionDown={x:event.clientX,y:event.clientY}}
  function selectionEnd(event:PointerEvent){
    const down=selectionDown;selectionDown=null
    if(!selectingVehicle||!down||Math.hypot(event.clientX-down.x,event.clientY-down.y)>5)return
    const rect=renderer.domElement.getBoundingClientRect(),point=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2)
    const ray=new THREE.Raycaster();ray.setFromCamera(point,camera);ray.params.Line.threshold=1
    const hit=ray.intersectObjects(traffic.map(v=>v.model.root),true)[0]
    if(hit){let object:THREE.Object3D|null=hit.object;while(object&&object.parent!==content)object=object.parent;const index=traffic.findIndex(v=>v.model.root===object);if(index>=0)vehicleSelected?.(index)}
  }
  renderer.domElement.addEventListener('pointerdown',selectionStart)
  renderer.domElement.addEventListener('pointerup',selectionEnd)
  renderer.domElement.addEventListener('webglcontextlost',contextLost)
  renderer.domElement.addEventListener('webglcontextrestored',contextRestored)
  motion.addEventListener('change',motionChanged)
  // A slot change reallocates the buffer. Redraw responsive frames before
  // paint, including when the canvas returns to its uncropped hero slot.
  function resizeForViewport(){if(ready&&!disposed&&!lost&&resize()&&responsiveFrame)draw()}
  const observer=new ResizeObserver(resizeForViewport),intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true})
  observer.observe(host);intersection.observe(host)
  const stopWatchingDpr=responsiveFrame?watchPixelRatio(view,resizeForViewport):()=>{}
  if(responsiveFrame)view.addEventListener('resize',resizeForViewport)
  function dispose(){
    if(disposed)return
    disposed=true;drawingPass?.dispose();renderer.setAnimationLoop(null);observer.disconnect();intersection.disconnect();setCachedAnnotationLayer(null);stopWatchingDpr();view.removeEventListener('resize',resizeForViewport);controls.removeEventListener('change',orbitChanged);controls.removeEventListener('start',orbitStarted);controls.removeEventListener('end',orbitEnded);renderer.domElement.removeEventListener('pointerdown',selectionStart);renderer.domElement.removeEventListener('pointerup',selectionEnd);controls.dispose()
    motion.removeEventListener('change',motionChanged);renderer.domElement.removeEventListener('webglcontextlost',contextLost);renderer.domElement.removeEventListener('webglcontextrestored',contextRestored)
    developmentWater?.dispose();developmentWater=undefined;developmentMotion.length=0
    disposeGeometry(content);disposeMasterMaterials();Object.values(materials).forEach(m=>{m.line.dispose();m.dot.dispose();m.fill.dispose()});if(crossingMaterials)Object.values(crossingMaterials).forEach(m=>{m.line.dispose();m.dot.dispose();m.fill.dispose()});if(rampTruckMaterials)Object.values(rampTruckMaterials).forEach(m=>{m.line.dispose();m.dot.dispose();m.fill.dispose()});gradeMaterial.dispose();roadFill.dispose();natureFill.dispose();natureLine.dispose();shadowMaterial.dispose();renderer.dispose();renderer.domElement.remove()
  }
  function finishInitialBuild(){
    frameCamera();resize();followCamera();draw()
    ready=true
    renderer.domElement.style.visibility=''
    renderer.setAnimationLoop(now=>{
      const delta=Math.max(0,Math.min((now-previous)/1000,.05));previous=now
      // Some browser/media emulation paths update matches without dispatching change.
      if(reduced!==motion.matches)motionChanged()
      if(disposed||lost||!visible||document.hidden)return
      if(!paused&&!reduced){time+=delta;machineTime+=delta*config.machineSpeed;trafficTime+=delta*config.trafficSpeed;advanceTraffic(agents,delta*config.trafficSpeed,config.trafficScale);pose();dirty=true}
      followCamera()
      if(dirty)draw()
      publishStats()
    })
  }
  let initialPreparation:Promise<boolean>|undefined
  async function prepareInitialBuild(isCurrent:()=>boolean){
    if(ready)return true
    if(production){
      productionStage=await import('../mine-site/productionLayout')
      if(disposed||!isCurrent())return false
    }
    let sliceStart=performance.now()
    for(const _ of buildSteps()){
      if(disposed||!isCurrent())return false
      if(lost)throw Error('The mine site lost its WebGL context while loading.')
      if(performance.now()-sliceStart<12)continue
      await new Promise<void>(resolve=>view.setTimeout(resolve,0))
      if(disposed||!isCurrent())return false
      if(lost)throw Error('The mine site lost its WebGL context while loading.')
      sliceStart=performance.now()
    }
    finishInitialBuild()
    return true
  }
  function prepare(isCurrent:()=>boolean){
    initialPreparation??=prepareInitialBuild(isCurrent).finally(()=>{initialPreparation=undefined})
    return initialPreparation
  }
  if(!deferInitialBuild){
    if(production)void prepare(()=>!disposed).catch(()=>{host.dataset.webglUnavailable='true';dispose()})
    else try{build();finishInitialBuild()}catch(error){dispose();throw error}
  }
  return {
    prepareInitialBuild:prepare,
    configure(next:MineSiteConfig,nextBlend?:MinePaletteBlend){
      const objectLayout=(c:MineSiteConfig)=>Object.entries(c.objects).map(([id,s])=>[id,s.visible,s.heading])
      const masterLayout=(c:MineSiteConfig)=>Object.keys(c.artefacts).sort().map(id=>[id,c.artefacts[id].heading??0])
      const objectsChanged=next.objects!==config.objects&&JSON.stringify(next.objects)!==JSON.stringify(config.objects)
      const artefactsChanged=next.artefacts!==config.artefacts&&JSON.stringify(next.artefacts)!==JSON.stringify(config.artefacts)
      const changed=(keys:readonly (keyof MineSiteConfig)[])=>keys.some(key=>next[key]!==config[key])
      const nextPaint=nextBlend?.opening??next, previousPaint=paletteBlend?.opening??config
      const stablePaint=nextPaint.colorTreatment===previousPaint.colorTreatment&&nextPaint.hiFiColours===previousPaint.hiFiColours&&
        nextBlend?.closing.colorTreatment===paletteBlend?.closing.colorTreatment&&nextBlend?.closing.hiFiColours===paletteBlend?.closing.hiFiColours
      const rebuild=(!stablePaint&&paletteKey(next,nextBlend)!==paletteKey(config,paletteBlend))||
        (artefactsChanged&&JSON.stringify(masterLayout(next))!==JSON.stringify(masterLayout(config)))||
        (objectsChanged&&JSON.stringify(objectLayout(next))!==JSON.stringify(objectLayout(config)))||
        (next.routes!==config.routes&&JSON.stringify(next.routes)!==JSON.stringify(config.routes))||
        changed(['dotSpacing','terrainSpacing','terrainRelief','siteLayout','trafficCount','trafficScale','showRoads','showFills'])
      const cameraChanged=changed(['focus','cameraAzimuth','cameraElevation','cameraZoom'])
      const contentChanged=artefactsChanged||objectsChanged||changed(['showFills','showLines','showDots','showTerrain','showVegetation','showRoutes'])
      const styleChanged=artefactsChanged||nextBlend?.amount!==paletteBlend?.amount||
        nextBlend?.opening.terrainColor!==paletteBlend?.opening.terrainColor||
        nextBlend?.closing.terrainColor!==paletteBlend?.closing.terrainColor||
        nextBlend?.opening.technicalLandmarks!==paletteBlend?.opening.technicalLandmarks||
        nextBlend?.closing.technicalLandmarks!==paletteBlend?.closing.technicalLandmarks||
        changed(['backgroundColor','surfaceColor','structureColor','equipmentLineColor','activityColor','dotColor','terrainColor','pointSize','lineOpacity','terrainOpacity','terrainFillMix','technicalLandmarks'])
      const poseChanged=artefactsChanged||objectsChanged||next.microMotion!==config.microMotion
      config=next
      paletteBlend=nextBlend
      if(rebuild)build()
      else{
        if(styleChanged)applyStyle()
        if(contentChanged)applyContentSettings()
        if(poseChanged){pose();dirty=true}
      }
      if(cameraChanged)frameCamera()
    },
    setTransparent(value:boolean){transparent=value;renderer.setClearColor(config.backgroundColor,value?0:1);dirty=true},
    setDrawingReveal(state:DrawingRevealState){drawingState=state;if(ready)draw();else dirty=true},
    pause(value:boolean){paused=value;dirty=true;publishStats(true)},
    restart(){time=0;machineTime=0;trafficTime=0;agents.forEach(resetTrafficAgent);pose();dirty=true;publishStats(true)},
    detachStaticRevealContent(){
      renderer.setAnimationLoop(null)
      scene.remove(content)
      return {root:content,heightAt:(x:number,z:number)=>revealHeightAt(x,z),contains:(x:number,z:number)=>revealContains(x,z)}
    },
    resetCamera:frameCamera,
    setCameraTarget(target?:readonly [number,number,number]){
      if(JSON.stringify(cameraTarget)===JSON.stringify(target))return
      cameraTarget=target;frameCamera()
    },
    setCameraFollow(value?:{vehicle:number;weight:number;azimuth:number;elevation:number;offset?:[number,number,number]}[]){cameraFollow=value??[];frameCamera();followCamera()},
    setAnnotationLayer(layer:HTMLElement|null){setCachedAnnotationLayer(layer)},
    setViewportCover(next:ViewportCover|null){
      const handoff = Boolean(viewportCover) !== Boolean(next)
      viewportCover = next
      updateViewportCover()
      if (handoff) {
        // The portal moves between scroll ancestors. Reobserve its new position
        // so Chrome resumes drawing when the pinned canvas is visible.
        intersection.unobserve(host)
        intersection.observe(host)
        draw()
      }
    },
    setVehicleSelection(value:boolean,onSelect?:typeof vehicleSelected){selectingVehicle=value;vehicleSelected=onSelect;renderer.domElement.style.cursor=value?'crosshair':''},
    setCameraInteraction(enabled:boolean, onChange?:typeof cameraEdited, allowPan=false, tool:'orbit'|'pan'='orbit', scope?:string){
      if(cameraDragging && (scope!==cameraEditScope||!enabled)){
        gestureCancelled=true
        cameraDragging=false
        frameCamera()
      }
      cameraEditScope=scope
      controls.enabled=enabled;cameraEdited=onChange;cameraPan=allowPan
      renderer.domElement.style.touchAction = enabled ? 'none' : 'auto'
      // Editor camera values are portable; pan and cursor-centred zoom change the target,
      // which is not part of the saved camera schema.
      controls.enablePan=allowPan||!onChange;controls.zoomToCursor=!onChange
      controls.mouseButtons.LEFT=allowPan&&tool==='pan'?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE
      controls.touches.ONE=allowPan&&tool==='pan'?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE
      controls.minZoom=mineCameraZoom.min;controls.maxZoom=mineCameraZoom.max
      controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI
    },
    inspect(includeGeometry=true){
      content.updateMatrixWorld(true);camera.updateMatrixWorld(true)
      const objects:unknown[]=[]
      content.traverse(object=>{
        if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments||object instanceof THREE.Points)objects.push({
          material:(()=>{const m=Array.isArray(object.material)?object.material[0]:object.material;return {color:'color'in m?'#'+(m.color as THREE.Color).getHexString():null,dotColor:m instanceof THREE.ShaderMaterial?'#'+m.uniforms.uColor.value.getHexString():null}})(),masterId:masterForObject(object),name:object.name, primitive:object.userData.primitive, ink:object.userData.ink,
          visible:object.visible,matrixWorld:object.matrixWorld.toArray(), samplePosition:Array.from(object.geometry.getAttribute('position').array.slice(0,3)),normals:includeGeometry&&object.geometry.getAttribute('normal')?Array.from(object.geometry.getAttribute('normal').array):null,colors:includeGeometry&&object.geometry.getAttribute('color')?Array.from(object.geometry.getAttribute('color').array):null,positions:includeGeometry?Array.from(object.geometry.getAttribute('position').array):[],
          partId:(()=>{let n:THREE.Object3D|null=object;while(n){if(n.userData.partId)return n.userData.partId;if(n.userData.hostPartId)return n.userData.hostPartId;n=n.parent}return null})(),featureId:(()=>{let n:THREE.Object3D|null=object;while(n){if(n.userData.featureId)return n.userData.featureId;n=n.parent}return null})(),hostPartId:(()=>{let n:THREE.Object3D|null=object;while(n){if(n.userData.hostPartId)return n.userData.hostPartId;n=n.parent}return null})(),sourceInstanceId:(()=>{let n:THREE.Object3D|null=object;while(n){if(n.userData.figmaId)return n.userData.figmaId;n=n.parent}return null})(), partRanges:object.userData.partRanges??[],
        })
      })
      return {config:structuredClone(config),paintCoverage,time,machineTime,trafficTime,paused,reduced,
        camera:{position:camera.position.toArray(),target:controls.target.toArray(),up:camera.up.toArray(),viewMatrix:camera.matrixWorldInverse.toArray(),projectionMatrix:camera.projectionMatrix.toArray(),near:camera.near,far:camera.far,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,zoom:camera.zoom},
        viewport:{width:host.clientWidth,height:host.clientHeight,dpr:renderer.getPixelRatio()},objects,
        materials:Object.fromEntries(Object.entries(materials).map(([ink,m])=>[ink,{fill:{color:m.fill.color.toArray(),side:m.fill.side,depthTest:m.fill.depthTest,depthWrite:m.fill.depthWrite,polygonOffset:m.fill.polygonOffset,vertexColors:m.fill.vertexColors},line:{color:m.line.color.toArray(),opacity:m.line.opacity,depthTest:m.line.depthTest,depthWrite:m.line.depthWrite},dot:{vertexShader:m.dot.vertexShader,fragmentShader:m.dot.fragmentShader,pointSize:m.dot.uniforms.uPointSize.value,color:m.dot.uniforms.uColor.value.toArray(),opacity:m.dot.uniforms.uOpacity.value}}])),
      }
    },
    async capture(pose?:{target:V3;azimuth:number;elevation:number;span:number}){
      if(!pose){draw();return new Promise<Blob|null>(resolve=>renderer.domElement.toBlob(resolve,'image/png'))}
      // Photograph the installed, paused scene from a drawing-space viewpoint.
      // This separate camera leaves orbit controls and saved settings intact.
      const captureCamera=camera.clone()
      const az=THREE.MathUtils.degToRad(pose.azimuth),el=THREE.MathUtils.degToRad(pose.elevation)
      const target=new THREE.Vector3(...pose.target),aspect=host.clientWidth/Math.max(1,host.clientHeight)
      captureCamera.clearViewOffset()
      captureCamera.left=-pose.span/2;captureCamera.right=pose.span/2
      captureCamera.top=pose.span/aspect/2;captureCamera.bottom=-captureCamera.top;captureCamera.zoom=1
      captureCamera.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(500).add(target)
      captureCamera.lookAt(target);captureCamera.updateProjectionMatrix()
      renderer.render(scene,captureCamera)
      const blob=new Promise<Blob|null>(resolve=>renderer.domElement.toBlob(resolve,'image/png'))
      draw()
      return blob
    },
    dispose,
  }
}
