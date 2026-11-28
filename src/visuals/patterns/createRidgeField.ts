import * as THREE from 'three'
import vertexShader from './ridges.vert.glsl?raw'
import fragmentShader from './ridges.frag.glsl?raw'
import { ridgeDuration, ridgeTrack, ridgeTracks } from './ridgeTimeline'
import type { PatternConfig } from './settings'
import type { PatternFrame } from './createPatternField'

/** The source masks share one coordinate system through the intro and pointer state. */
export function createRidgeField(host: HTMLDivElement, initial: PatternConfig, initialFrame: PatternFrame, initialPaused: boolean) {
  let config=initial,view=initialFrame,paused=initialPaused,disposed=false,visible=true,ready=false
  let frame=0,last=0,time=0,activity=0,hover=false,down=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  if(reduced.matches||view!=='pointer')time=ridgeDuration
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement)
  const scene=new THREE.Scene(),camera=new THREE.Camera(),geometry=new THREE.PlaneGeometry(2,2)
  const uniforms={
    uPhoto:{value:null as THREE.Texture|null},uRidge:{value:null as THREE.Texture|null},uGrid:{value:null as THREE.Texture|null},uOutline:{value:null as THREE.Texture|null},uTopRadial:{value:null as THREE.Texture|null},uBottomRadial:{value:null as THREE.Texture|null},
    uSurface:{value:new THREE.Color(config.surfaceColor)},uLine:{value:new THREE.Color(config.lineColor)},uAccent:{value:new THREE.Color(config.accentColor)},
    uCrop:{value:new THREE.Vector2(1,1)},uOffset:{value:new THREE.Vector2()},uPointer:{value:new THREE.Vector2(.75,.15)},
    uZoom:{value:config.zoom},uRadius:{value:config.radius/24},uActivity:{value:0},uStrength:{value:config.lineOpacity},
    uPhotoOpacity:{value:1},uTrace:{value:0},uRadialScale:{value:.001},uRadialOpacity:{value:0},
  }
  const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false})
  scene.add(new THREE.Mesh(geometry,material))
  const textures:THREE.Texture[]=[]
  const loader=new THREE.TextureLoader()
  const assets=[['uPhoto','landscape.png'],['uRidge','ridge-mask.svg'],['uGrid','grid-mask.svg'],['uOutline','outline.svg'],['uTopRadial','top-radial.svg'],['uBottomRadial','bottom-radial.svg']] as const
  const loads=assets.map(([key,file])=>loader.loadAsync('/assets/patterns/ridges/'+file).then(texture=>{
    if(disposed){texture.dispose();return}
    texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter
    if(key==='uPhoto')texture.colorSpace=THREE.SRGBColorSpace
    textures.push(texture);uniforms[key].value=texture
  }))
  // All promises settle before reporting an error; late textures are still disposed.
  void Promise.allSettled(loads).then(results=>{
    if(disposed)return
    const failed=results.find(result=>result.status==='rejected')
    if(failed){const message='Could not load the ridge artwork. Reload to retry.';host.dataset.sceneError=message;const alert=document.createElement('p');alert.setAttribute('role','alert');alert.textContent=message;host.append(alert);return}
    ready=true;last=0;wake()
  })
  function draw(){
    const end=reduced.matches||view!=='pointer',t=end?ridgeDuration:time
    uniforms.uPhotoOpacity.value=ridgeTrack(ridgeTracks.photo,t)
    uniforms.uTrace.value=ridgeTrack(ridgeTracks.trace,t)
    uniforms.uRadialScale.value=ridgeTrack(ridgeTracks.scale,t)
    uniforms.uRadialOpacity.value=ridgeTrack(ridgeTracks.opacity,t)
    const interactive=t>=ridgeDuration
    uniforms.uActivity.value=interactive?(view==='rest'||reduced.matches?0:view==='overview'?1:activity):0
    host.dataset.phase=interactive?'interactive':'intro';host.dataset.sceneTime=t.toFixed(4);host.dataset.activity=uniforms.uActivity.value.toFixed(4)
    host.dataset.photoOpacity=uniforms.uPhotoOpacity.value.toFixed(4);host.dataset.trace=uniforms.uTrace.value.toFixed(4)
    renderer.render(scene,camera);host.dataset.ready='true'
  }
  function tick(now:number){
    frame=0;if(disposed||!visible||document.hidden||!ready)return
    const dt=Math.max(0,last?(now-last)/1000:0);last=now
    if(!paused&&!reduced.matches&&view==='pointer'){
      time=Math.min(ridgeDuration,time+dt*config.speed)
      activity+=((hover&&time>=ridgeDuration?1:0)-activity)*(1-Math.exp(-dt*12))
    }
    draw()
    if(!paused&&!reduced.matches&&view==='pointer'&&(time<ridgeDuration||Math.abs((hover?1:0)-activity)>.0001))wake()
  }
  function wake(){if(!frame&&!disposed&&ready&&visible&&!document.hidden)frame=requestAnimationFrame(tick)}
  function resize(){
    const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight),aspect=width/height,source=896/504
    // Cover keeps the ridges at the frame edges; narrow viewports use a central crop.
    uniforms.uCrop.value.set(aspect<source?aspect/source:1,aspect<source?1:source/aspect)
    renderer.setSize(width,height);last=0;wake()
  }
  function move(event:PointerEvent){
    if(paused||reduced.matches||view!=='pointer')return
    const rect=host.getBoundingClientRect(),crop=uniforms.uCrop.value
    uniforms.uPointer.value.set(((event.clientX-rect.left)/rect.width-.5)*crop.x/config.zoom+.5-config.offsetX/100,(.5-(event.clientY-rect.top)/rect.height)*crop.y/config.zoom+.5-config.offsetY/100)
    hover=event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;if(!frame)last=0;wake()
  }
  function leave(){if(!down){hover=false;if(!frame)last=0;wake()}}
  function press(event:PointerEvent){if(event.button!==0||paused||reduced.matches||view!=='pointer')return;down=true;host.setPointerCapture(event.pointerId);move(event)}
  function release(event:PointerEvent){down=false;if(host.hasPointerCapture(event.pointerId))host.releasePointerCapture(event.pointerId);if(event.pointerType!=='mouse'||event.type==='pointercancel')hover=false;wake()}
  function lost(){if(down){down=false;hover=false;wake()}}
  function visibility(){last=0;if(document.hidden){cancelAnimationFrame(frame);frame=0}else wake()}
  function motion(){last=0;if(reduced.matches){activity=0;time=ridgeDuration}wake()}
  const observer=new ResizeObserver(resize);observer.observe(host)
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;if(visible)wake();else{cancelAnimationFrame(frame);frame=0}});intersection.observe(host)
  host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave);host.addEventListener('pointerdown',press);host.addEventListener('pointerup',release);host.addEventListener('pointercancel',release);host.addEventListener('lostpointercapture',lost)
  reduced.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility)
  resize()
  return {
    configure(next:PatternConfig,nextFrame:PatternFrame,stop:boolean){
      config=next;view=nextFrame;paused=stop
      if(view!=='pointer')time=ridgeDuration
      uniforms.uSurface.value.set(config.surfaceColor);uniforms.uLine.value.set(config.lineColor);uniforms.uAccent.value.set(config.accentColor)
      uniforms.uOffset.value.set(config.offsetX/100,config.offsetY/100);uniforms.uZoom.value=config.zoom;uniforms.uRadius.value=config.radius/24;uniforms.uStrength.value=config.lineOpacity
      last=0;wake()
    },
    dispose(){
      disposed=true;cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect()
      host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerdown',press);host.removeEventListener('pointerup',release);host.removeEventListener('pointercancel',release);host.removeEventListener('lostpointercapture',lost)
      reduced.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility)
      textures.forEach(texture=>texture.dispose());geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()
      delete host.dataset.ready;delete host.dataset.sceneError
    },
  }
}
