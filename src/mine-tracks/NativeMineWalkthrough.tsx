import React,{useEffect,useRef} from 'react'
import {milestoneProgress} from '../studio/mineWebsite'
import { createAnnotationPresentation, createChapterPresentation,createChapterController} from './chapter-controller.mjs'
import { walkthroughArrowStyles } from './walkthrough-arrows'
type Scene=Awaited<ReturnType<typeof import('./development/sceneRuntime').prepareDevelopment>>

/** Native Webflow sections own every word, anchor and record. Only their scene is enhanced. */
type PrepareScene = typeof import('./development/sceneRuntime').prepareDevelopment

export function NativeMineWalkthrough({controls, prepareScene, pageName, heroId, milestoneDistance}: {
 controls?: import('./walkthrough-controls').WalkthroughControls
 prepareScene: PrepareScene
 pageName: string
 heroId: string
 milestoneDistance?: number
}){
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const island=ref.current;if(!island)return
  const doc=island.ownerDocument,view=doc.defaultView!
  let node:Element=island,track:HTMLElement|null=null
  while(node){track=node.closest<HTMLElement>('[data-development-track]');if(track)break;const root=node.getRootNode();if(!(root instanceof view.ShadowRoot))break;node=root.host}
  if(!track||track.dataset.developmentBound)return
  const owner=track;owner.dataset.developmentBound='true'
  const stage=owner.querySelector<HTMLElement>('[data-development-stage]')!
  const surround=owner.closest<HTMLElement>('[data-mine-surround]')
  const surroundColor=surround?.style.getPropertyValue('background-color')??''
  const surroundPriority=surround?.style.getPropertyPriority('background-color')??''
  let paintedSurround=''
  function paintSurround(color:string){if(!surround||color===paintedSurround)return;if(color||surroundColor)surround.style.setProperty('background-color',color||surroundColor,color?'':surroundPriority);else surround.style.removeProperty('background-color');paintedSurround=color}
  const hadPreviewClass=owner.classList.contains('exploration-preview'),hadMediaClass=stage.classList.contains('exploration-media')
  owner.classList.add('exploration-preview');stage.classList.add('exploration-media')
  const host=doc.createElement('div');host.className='development-canvas';stage.prepend(host)
  const overlay=doc.createElement('div');overlay.className='development-live-panels scrolling-track-grid';stage.append(overlay)
  const annotations=doc.createElement('div');annotations.className='development-annotations mine-site-annotation-layer';annotations.setAttribute('aria-label','Scene records');stage.append(annotations)
  const points=Array.from(owner.querySelectorAll<HTMLElement>('[data-development-point]'))
  const liveStart=milestoneDistance ? owner.querySelector<HTMLElement>('[data-production-live-start]') : null
  const glow=liveStart ? points[0]?.querySelector<HTMLElement>('[data-production-opening-glow]') : null
  if(liveStart)owner.style.setProperty('--production-milestone-distance',milestoneDistance+'px')
  const chapterStyle=doc.createElement('style')
  chapterStyle.textContent=walkthroughArrowStyles+`
[data-development-track][data-development-ready] .development-chapter {
  height: clamp(720px, var(--development-height), 1100px);
  min-height: clamp(720px, var(--development-height), 1100px);
}
.development-live-panels :is(.development-panel > :not(.development-card-group), .development-card-group > :not(.development-controls)) {
  opacity: var(--development-chapter-opacity, 0);
  translate: 0 var(--development-chapter-rise, 0px);
}
.development-live-panels:not([data-chapter-content-visible]) :is(.development-panel > :not(.development-card-group), .development-card-group > :not(.development-controls)) {
  visibility: hidden;
}
[data-production-track][data-development-ready] .development-chapter {
  height: var(--production-milestone-distance);
  min-height: var(--production-milestone-distance);
}
`
  owner.append(chapterStyle)
  const presentAnnotations=createAnnotationPresentation()
  const presentChapter=createChapterPresentation()
  let contentRise=''
  const chapters=createChapterController(points,owner)
  const panels=Array.from(owner.querySelectorAll<HTMLElement>('[data-development-panel]'))
  const homes=new Map(panels.map(panel=>[panel,panel.parentElement!]))
  const records=new Map(panels.map(panel=>[panel,Array.from(panel.querySelectorAll<HTMLElement>('[data-development-record],.mine-annotation[data-annotation-target]'))]))
  const recordHomes=new Map(Array.from(records.values()).flat().map(el=>[el,{parent:el.parentElement!,style:el.getAttribute('style'),target:el.getAttribute('data-annotation-target'),index:el.getAttribute('data-annotation-index'),sceneTarget:el.dataset.developmentTarget??el.dataset.annotationTarget!}]))
  const generatedPins:HTMLElement[]=[]
  for(const current of records.values())current.forEach((record,i)=>{
   const title=record.querySelector<HTMLElement>('.mine-annotation-title')
   if(title&&!title.querySelector('.development-pin')){const pin=doc.createElement('span');pin.className='development-pin';pin.setAttribute('aria-hidden','true');pin.textContent=String(i+1);title.prepend(pin);generatedPins.push(pin)}
  })
  const nav=doc.querySelector<HTMLElement>(`[data-product-navigation=${JSON.stringify(pageName)}]`)
  const media=view.matchMedia('(prefers-reduced-motion: reduce)')
  let inset=0,width=0,height=0,top=0,bottom=0,progress=0,active=-1,openingWidth=0,openingHeight=0,openingTop=0,copyHeight=0
  let field:Scene=null,disposed=false,generation=0,loading=false,near=false,frame=0,measureFrame=0,pendingFocus:number|null=null
  const start=view.performance.now()
  function restoreRecords(){for(const [record,home] of recordHomes){home.parent.append(record);for(const [name,value] of [['style',home.style],['data-annotation-target',home.target],['data-annotation-index',home.index]]){if(value===null)record.removeAttribute(name!);else record.setAttribute(name!,value!)}}annotations.replaceChildren()}
  function restorePanels(){restoreRecords();for(const [panel,parent] of homes){parent.append(panel);panel.hidden=false;panel.inert=false;panel.removeAttribute('aria-hidden')}active=-1}
  function reflow(change:()=>void){
   const offset=view.scrollY+inset-top
   const preserve=Boolean(liveStart&&!disposed&&owner.isConnected&&offset>=chapters.start(1))
   const position=preserve?chapters.position(offset):0
   const tail=preserve?Math.max(0,offset-chapters.offset(position)):0
   change()
   if(preserve){
    measure(false)
    view.scrollTo({top:top-inset+chapters.offset(position)+tail,behavior:'instant'})
   }
  }
  function teardown(){
   generation++;loading=false;field?.dispose();field=null;paintSurround('')
   if(owner.hasAttribute('data-development-ready'))reflow(()=>{
    delete owner.dataset.developmentReady
    restorePanels()
    if(glow){
     points[0].prepend(glow)
     glow.style.removeProperty('--production-glow-travel')
     glow.style.removeProperty('--production-glow-opacity')
    }
   })
  }
  function status(phase:string,reason=''){owner.dataset.developmentPhase=phase;owner.dataset.developmentReason=reason}
  function select(index:number,opacity:number){
   const compact=width<=991
   const key=`${index}/${compact}`
   if(owner.dataset.developmentSelection!==key){
    restoreRecords();owner.dataset.developmentSelection=key;active=index
    panels.forEach((panel,i)=>{const hidden=i!==index;panel.hidden=hidden;panel.inert=hidden;panel.setAttribute('aria-hidden',String(hidden));panel.querySelector('.development-card-group')?.classList.toggle('scrolling-track-card-group',i===index)})
    const panel=panels[index]
    if(panel){
     const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','development-connectors');svg.setAttribute('width','100%');svg.setAttribute('height','100%');svg.setAttribute('aria-hidden','true');annotations.append(svg)
     const current=records.get(panel)??[]
     if(compact)annotations.setAttribute('data-compact-annotations','');else annotations.removeAttribute('data-compact-annotations')
     current.forEach((record,i)=>{
      const anchor=compact?doc.createElement('div'):record
      anchor.dataset.annotationTarget=recordHomes.get(record)!.sceneTarget;anchor.dataset.annotationIndex=String(i)
      if(compact){anchor.style.display='none';anchor.setAttribute('aria-hidden','true')}
      annotations.append(anchor)
      const g=doc.createElementNS(svg.namespaceURI,'g');g.setAttribute('data-annotation-line',String(i));g.setAttribute('visibility','hidden')
      g.innerHTML=compact?`<circle r="10" fill="#40d4ff"/><text text-anchor="middle" dy="4" fill="#14252e" font-size="11">${i+1}</text>`:'<line stroke="#40d4ff" stroke-width="2"/><circle r="3" fill="#40d4ff"/>'
      svg.append(g)
     })
    }
    field?.setAnnotationLayer(annotations)
   }
   const alpha=String(Math.round(opacity*1000)/1000)
   const visible=alpha!=='0'
   if(overlay.style.getPropertyValue('--development-chapter-opacity')!==alpha){
    overlay.style.setProperty('--development-chapter-opacity',alpha)
    overlay.toggleAttribute('data-chapter-content-visible',visible)
   }
  }
  function update(){
   frame=0;if(disposed||width<=0||view.innerHeight<=0)return
   const offsetFromTrack=view.scrollY+inset-top
   const position=chapters.position(offsetFromTrack)
   const intervals=Math.max(1,points.length-1)
   progress=milestoneProgress(position/intervals,intervals)
   const presentationPosition=liveStart?progress*intervals:position
   const {step,opacity,rise,animating}=presentChapter(presentationPosition,controls?.motion,media.matches)
   const annotation=presentAnnotations(presentationPosition,controls?.motion,media.matches)
   annotations.style.opacity=String(step>0?annotation.opacity:0)
   annotations.inert=step===0||annotation.opacity===0
   if(animating||annotation.animating) schedule()
   owner.dataset.developmentStep=points[step]?.id??'overview';owner.dataset.developmentProgress=progress.toFixed(5)
   if(!field)return
   const state=field.update(progress,width,view.innerHeight,controls?.responsive)
   stage.style.backgroundColor=state.background
   paintSurround(state.darkness>0?state.background:'')
   const openingTravel=Math.min(1,position)
   const blend=openingTravel*openingTravel*(3-2*openingTravel)
   const fullWidth=openingWidth*state.placement.width/100,artHeight=fullWidth*9/16
   const artTop=Math.max(liveStart?-91:-Infinity,copyHeight-artHeight*(width<=479?.31:.4),openingHeight-artHeight*.73)
   const scrolledOpening=Math.max(0,offsetFromTrack-openingTop)
   const pinDistance=Math.min(160,openingHeight/4)
   const openingBlend=liveStart?Math.min(1,Math.max(0,(scrolledOpening-pinDistance)/Math.max(1,chapters.start(0)-openingTop-pinDistance))):blend
   const openingOffset=liveStart?Math.min(scrolledOpening,pinDistance):scrolledOpening
   if(glow){
    glow.style.setProperty('--production-glow-travel',openingOffset+'px')
    glow.style.setProperty('--production-glow-opacity',String(1-Math.min(1,scrolledOpening/Math.max(1,pinDistance))))
   }
   field.setViewportCover(openingBlend<1&&fullWidth>0?{...state.placement,opening:{fullWidth,offsetX:-fullWidth*state.placement.x/100,offsetY:openingOffset-artTop-artHeight*state.placement.y/100,blend:openingBlend}}:state.placement)
   field.pause(view.scrollY+view.innerHeight<top||view.scrollY>bottom)
   const offset=rise.toFixed(2)+'px'
   if(contentRise!==offset){overlay.style.setProperty('--development-chapter-rise',offset);contentRise=offset}
   const intro=Boolean(liveStart&&step<=1&&offsetFromTrack>=chapters.start(0))
   select(intro?0:step-1,intro?1:step>0?opacity:0)
   owner.querySelectorAll<HTMLAnchorElement>('[data-development-progress-link]').forEach(link=>{
    if(link.hash===`#${points[step]?.id}`)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current')
   })
   if(pendingFocus===step&&step>0&&opacity>.99){const panel=panels[step-1],target=panel?.querySelector<HTMLElement>('[aria-current="step"]')??panel?.querySelector<HTMLElement>('h2,h3');if(target){if(!target.matches('a'))target.tabIndex=-1;target.focus({preventScroll:true})}pendingFocus=null}
  }
  function schedule(){if(!frame)frame=view.requestAnimationFrame(update)}
  function measure(allowLoad=true){
   measureFrame=0;if(disposed)return
   // Designer prepares its next Preview frame at zero height before showing it.
   if(view.innerWidth<=0||view.innerHeight<=0){field?.pause(true);return}
   const r=owner.getBoundingClientRect();top=r.top+view.scrollY;bottom=top+r.height
   inset=nav&&view.getComputedStyle(nav).position==='sticky'?nav.getBoundingClientRect().height+(parseFloat(view.getComputedStyle(nav).top)||0):0
   width=view.innerWidth;height=Math.max(160,view.innerHeight-inset)
   const hero=owner.querySelector<HTMLElement>(`#${heroId}`)??points[0]
   openingWidth=hero.clientWidth;openingHeight=hero.offsetHeight;copyHeight=hero.querySelector<HTMLElement>('.hero-layout')?.offsetHeight??0
   openingTop=liveStart?hero.getBoundingClientRect().top-r.top:0
   if(glow){
    const artHeight=openingWidth*9/16
    owner.style.setProperty('--production-opening-art-top',Math.max(-91,copyHeight-artHeight*(width<=479?.31:.4),openingHeight-artHeight*.73)+'px')
   }
   owner.style.setProperty('--development-inset',inset+'px');owner.style.setProperty('--development-height',height+'px')
   chapters.measure(r.top,liveStart?.offsetHeight?liveStart:undefined)
   schedule();if(allowLoad)void load()
  }
  function invalidate(){if(!measureFrame)measureFrame=view.requestAnimationFrame(()=>measure())}
  async function load(){
   if(disposed||loading||field||!near||media.matches||height<300||width<=0||view.innerHeight<=0)return
   loading=true;const token=++generation,started=view.performance.now();status('loading')
   try{
    const next=await prepareScene(host,()=>!disposed&&token===generation,width,view.innerHeight,progress)
    if(!next)return
    if(disposed||token!==generation){next.dispose();return}
    field=next
    reflow(()=>{
     panels.forEach(panel=>overlay.append(panel))
     if(glow)stage.insertBefore(glow,host)
     owner.dataset.developmentReady='true';active=-1;delete owner.dataset.developmentSelection
    })
    owner.dataset.developmentLoadMs=(view.performance.now()-started).toFixed(1);owner.dataset.developmentReadyAtMs=(view.performance.now()-start).toFixed(1)
    status('ready');measure()
   }catch(error){teardown();status('fallback',String(error));console.error(`${pageName} mine:`,error)}finally{if(token===generation)loading=false}
  }
  function motionChanged(){if(media.matches){teardown();status('fallback','reduced-motion')}else{status('waiting');void load()}invalidate()}
  function hashChanged(){const target=doc.getElementById(view.location.hash.slice(1));if(target&&owner.contains(target))target.scrollIntoView({block:'start',behavior:'instant'});schedule()}
  function click(event:MouseEvent){
   if(event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
   const link=(event.target as Element)?.closest<HTMLAnchorElement>('a[href^="#"]');if(!link)return
   if(link.getAttribute('aria-disabled')==='true'){event.preventDefault();event.stopPropagation();return}
   const target=doc.getElementById(link.hash.slice(1));if(!target||!owner.contains(target))return
   event.preventDefault();event.stopPropagation();view.history.pushState(null,'',link.hash)
   if(event.detail===0&&field)pendingFocus=points.indexOf(target)
   // Long jumps can leave an in-flight smooth scroll crossing several chapters.
   // Land directly so the next wheel or touch input starts at the destination.
   const far=Math.abs(target.getBoundingClientRect().top-inset)>view.innerHeight*1.5
   target.scrollIntoView({block:'start',behavior:media.matches||far?'instant':'smooth'})
   if(event.detail===0&&!field){const panel=panels[points.indexOf(target)-1],heading=panel?.querySelector<HTMLElement>('h2,h3');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}}
  }
  const resize=new view.ResizeObserver(invalidate);resize.observe(owner);if(nav)resize.observe(nav)
  for(const point of points)resize.observe(point)
  const intersection=new view.IntersectionObserver(([entry])=>{near=entry.isIntersecting;void load()},{rootMargin:'800px'});intersection.observe(owner)
  view.addEventListener('scroll',schedule,{passive:true});view.addEventListener('resize',invalidate,{passive:true});view.visualViewport?.addEventListener('resize',invalidate,{passive:true})
  view.addEventListener('hashchange',hashChanged);view.addEventListener('pageshow',invalidate);doc.addEventListener('click',click,true);doc.addEventListener('load',invalidate,true);doc.fonts?.addEventListener('loadingdone',invalidate);media.addEventListener('change',motionChanged)
  status(media.matches?'fallback':'waiting',media.matches?'reduced-motion':'');measure()
  return()=>{chapterStyle.remove();disposed=true;teardown();generatedPins.forEach(pin=>pin.remove());if(!hadPreviewClass)owner.classList.remove('exploration-preview');if(!hadMediaClass)stage.classList.remove('exploration-media');view.cancelAnimationFrame(frame);view.cancelAnimationFrame(measureFrame);resize.disconnect();intersection.disconnect();host.remove();overlay.remove();annotations.remove();delete owner.dataset.developmentBound;delete owner.dataset.developmentSelection;view.removeEventListener('scroll',schedule);view.removeEventListener('resize',invalidate);view.visualViewport?.removeEventListener('resize',invalidate);view.removeEventListener('hashchange',hashChanged);view.removeEventListener('pageshow',invalidate);doc.removeEventListener('click',click,true);doc.removeEventListener('load',invalidate,true);doc.fonts?.removeEventListener('loadingdone',invalidate);media.removeEventListener('change',motionChanged)}
 },[controls,prepareScene,pageName,heroId,milestoneDistance])
 return <div ref={ref} aria-hidden="true" style={{display:'none'}}/>
}
