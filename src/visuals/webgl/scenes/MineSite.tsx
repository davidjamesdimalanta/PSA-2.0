import {useArtefactLibrary} from '../mine-site/useArtefactLibrary'
import { forwardRef, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import preset from '../config/mineSiteConfig.json'
import { parseMineSiteConfig, type MineSiteConfig } from '../config/validateMineSiteConfig'
import type { ExplorationAnnotation } from '../../../studio/explorationTrack'
import type { VehicleFollow } from '../../../studio/mineWebsite'
import { createPortal } from 'react-dom'
import { MineAnnotationCard } from '../../../studio/MineAnnotationCard'
import { MineAnnotationPortalContext } from '../../../studio/mineAnnotationPortal'
import { useMineWebsite } from '../../../studio/mineWebsite'
import { createMineSiteField, type MinePaletteBlend } from '../core/createMineSiteField'

export const mineSitePreset=parseMineSiteConfig(preset)
export type MineSiteHandle={capture:()=>Promise<Blob|null>;inspect:()=>ReturnType<ReturnType<typeof createMineSiteField>['inspect']>|undefined;restart:()=>void;resetCamera:()=>void}
const MineSite=forwardRef<MineSiteHandle,{config?:MineSiteConfig;paletteBlend?:MinePaletteBlend;development?:boolean|'production';compactAnnotations?:boolean;onUnavailable?:(unavailable:boolean)=>void;paused?:boolean;linkedArtefacts?:boolean;cameraEnabled?:boolean;transparent?:boolean;responsiveFrame?:boolean;allowPan?:boolean;cameraTool?:'orbit'|'pan';cameraEditScope?:string;cameraTarget?:readonly [number,number,number];cameraFollow?:VehicleFollow[];annotations?:ExplorationAnnotation[];vehicleSelection?:boolean;onVehicleSelect?:(vehicle:number)=>void;onCameraChange?:(camera:{cameraZoom:number;cameraAzimuth:number;cameraElevation:number;target?:[number,number,number];followOffset?:[number,number,number]})=>void}>(function MineSite({config:sceneConfig=mineSitePreset,paletteBlend,development=false,compactAnnotations=false,onUnavailable,paused=false,linkedArtefacts=true,cameraEnabled=true,transparent=false,responsiveFrame=false,allowPan=false,cameraTool='orbit',cameraEditScope,cameraTarget,cameraFollow,annotations=[],vehicleSelection=false,onVehicleSelect,onCameraChange},ref){
  const library=useArtefactLibrary()
  const viewport=useContext(MineAnnotationPortalContext), website=useMineWebsite()
  const annotationStage=viewport?.stage
  const config=useMemo(()=>linkedArtefacts?{...sceneConfig,artefacts:library}:sceneConfig,[sceneConfig,library,linkedArtefacts])
  const annotationLayer=useRef<HTMLDivElement>(null)
  const host=useRef<HTMLDivElement>(null),runtime=useRef<ReturnType<typeof createMineSiteField>|null>(null)
  const latest=useRef({config,paletteBlend,paused,transparent,cameraTarget,cameraFollow,vehicleSelection,onVehicleSelect,cameraEnabled,onCameraChange,allowPan,cameraTool,cameraEditScope})
  latest.current={config,paletteBlend,paused,transparent,cameraTarget,cameraFollow,vehicleSelection,onVehicleSelect,cameraEnabled,onCameraChange,allowPan,cameraTool,cameraEditScope}
  const placement = responsiveFrame && annotationStage ? website?.settings : undefined
  const coverWidth = placement?.width, coverX = placement?.x, coverY = placement?.y, opening = viewport?.opening
  const cover = useMemo(() => coverWidth === undefined ? null : {width:coverWidth,x:coverX??0,y:coverY??0,opening}, [coverWidth,coverX,coverY,opening])
  const coverRef=useRef(cover);coverRef.current=cover
  const [error,setError]=useState(''), [loading,setLoading]=useState(true)
  useImperativeHandle(ref,()=>({capture:()=>runtime.current?.capture()??Promise.resolve(null),inspect:()=>runtime.current?.inspect(),restart:()=>runtime.current?.restart(),resetCamera:()=>runtime.current?.resetCamera()}),[])
  useEffect(()=>{
    const node=host.current
    if(!node)return
    let cancelled=false, frame=0
    let pending:ReturnType<typeof createMineSiteField>|undefined
    setLoading(true)
    setError('')
    async function activate(){
      if(cancelled||!node)return
      try{
        const initial=latest.current
        const deferred=development==='production'||responsiveFrame||!!initial.paletteBlend
        pending=createMineSiteField(node,parseMineSiteConfig(initial.config),initial.transparent,responsiveFrame,{target:initial.cameraTarget,follow:initial.cameraFollow},development,initial.paletteBlend,deferred)
        if(deferred&&!await pending.prepareInitialBuild(()=>!cancelled))return
        if(cancelled)return
        const current=latest.current
        runtime.current=pending
        pending.configure(current.paletteBlend?current.config:parseMineSiteConfig(current.config),current.paletteBlend)
        pending.setTransparent(current.transparent)
        pending.setCameraTarget(current.cameraTarget)
        pending.setCameraFollow(current.cameraFollow)
        pending.setViewportCover(coverRef.current)
        pending.pause(current.paused)
        pending.setAnnotationLayer(annotationLayer.current)
        pending.setVehicleSelection(current.vehicleSelection,current.onVehicleSelect)
        pending.setCameraInteraction(current.cameraEnabled,current.onCameraChange,current.allowPan,current.cameraTool,current.cameraEditScope)
        if(import.meta.env.DEV)Object.assign(node,{
          __inspectMineSite:(geometry=true)=>runtime.current?.inspect(geometry),
          __captureMineSite:(...args:Parameters<ReturnType<typeof createMineSiteField>['capture']>)=>runtime.current?.capture(...args),
          __freezeMineSiteForCapture:()=>{
            runtime.current?.pause(true)
            runtime.current?.restart()
          },
        })
      }catch(error){
        pending?.dispose()
        if(runtime.current===pending)runtime.current=null
        if(!cancelled)setError(error instanceof Error?error.message:'WebGL could not start.')
      }
      if(!cancelled)setLoading(false)
    }
    // Give the browser a frame to paint the loading indicator before preparation.
    frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>void activate())})
    return()=>{
      cancelled=true
      cancelAnimationFrame(frame)
      pending?.dispose()
      if(runtime.current===pending)runtime.current=null
    }
  },[responsiveFrame,development])
  useEffect(()=>{
    const node=host.current
    if(!node||!onUnavailable)return
    const report=()=>onUnavailable(node.dataset.webglUnavailable==='true')
    const observer=new MutationObserver(report)
    observer.observe(node,{attributes:true,attributeFilter:['data-webgl-unavailable']})
    report()
    return ()=>observer.disconnect()
  },[onUnavailable])
  useEffect(()=>{runtime.current?.configure(paletteBlend?config:parseMineSiteConfig(config),paletteBlend)},[config,paletteBlend])
  useEffect(()=>{runtime.current?.pause(paused)},[paused])
  useEffect(()=>{runtime.current?.setTransparent(transparent)},[transparent])
  useEffect(()=>{runtime.current?.setCameraTarget(cameraTarget)},[cameraTarget?.[0],cameraTarget?.[1],cameraTarget?.[2]])
  useEffect(()=>{runtime.current?.setCameraFollow(cameraFollow)},[JSON.stringify(cameraFollow)])
  useEffect(()=>{runtime.current?.setVehicleSelection(vehicleSelection,onVehicleSelect)},[vehicleSelection,onVehicleSelect])
  useEffect(()=>{runtime.current?.setAnnotationLayer(annotationLayer.current)},[annotations,annotationStage,compactAnnotations])
  useLayoutEffect(()=>{
    runtime.current?.setViewportCover(cover)
  },[cover])
  useLayoutEffect(()=>{runtime.current?.setCameraInteraction(cameraEnabled,onCameraChange,allowPan,cameraTool,cameraEditScope)},[cameraEnabled,onCameraChange,allowPan,cameraTool,cameraEditScope])
  const annotation=<div ref={annotationLayer} className="mine-site-annotation-layer" data-compact-annotations={compactAnnotations?'':undefined} aria-label="Scene annotations" style={{position:'absolute',inset:0,pointerEvents:'none',overflow:'hidden',zIndex:1}}>
      <svg aria-hidden="true" style={{position:'absolute',inset:0,width:'100%',height:'100%',overflow:'visible'}}>{annotations.map((item,i)=><g key={`${item.target}-${i}`} data-annotation-line={i} visibility="hidden">{!compactAnnotations&&<line stroke="#40d4ff" strokeWidth="2"/>}<circle r={compactAnnotations?9:3} fill="#40d4ff"/>{compactAnnotations&&<text dominantBaseline="central" textAnchor="middle" fontSize="11" fontWeight="700" fill="#14252e">{i+1}</text>}</g>)}</svg>
      {annotations.map((record,index)=><MineAnnotationCard key={`${record.target}-${index}`} record={record} anchor={{index,compact:compactAnnotations}}/>)}
    </div>
  return <div style={{position:'relative',width:'100%',height:'100%',background:transparent?'transparent':config.backgroundColor}}>
    <div ref={host} data-mine-site data-webgl-unavailable={error?'true':undefined} style={{position:'absolute',inset:0}}/>
    {responsiveFrame&&annotationStage?createPortal(annotation,annotationStage):annotation}
    {loading&&<div className="mine-scene-loading" role="status" aria-label="Loading mine site"><span className="mine-scene-spinner" aria-hidden="true"/><span>Loading mine site…</span><progress aria-label="Mine site loading progress" /></div>}
    {error&&!onUnavailable&&<p role="alert" data-scene-error={error}>Unable to display mine site: {error}</p>}
  </div>
})
export default MineSite
