import * as THREE from 'three'
import type { PatternConfig } from './settings'
import type { PatternFrame } from './createPatternField'
import { makeGrid, clamp } from './geometry'
import { retainTerrainStroke } from './terrainRevealMotion'
import { advanceTerrainSprings, buildTerrainContours } from './terrainRevealState'
import { loadStaticMineReveal } from './loadStaticMineReveal'
import sampleShader from './terrainRevealSample.glsl?raw'
import lineVertex from './terrainRevealLine.vert.glsl?raw'
import lineFragment from './terrainRevealLine.frag.glsl?raw'
import groundFragment from './terrainRevealGround.frag.glsl?raw'
import { terrainGroundBounds } from './terrainRevealGround'
import { advanceScrollTerraform, scrollTerraformProgress, terraformEndMs } from './scrollTerraform'

import type { MineSiteConfig } from '../webgl/config/validateMineSiteConfig'
import { coverFrame, frameBounds } from '../../frame-policy.mjs'

export type TerrainRevealView = { azimuth:number; elevation:number; zoom:number; target:readonly [number,number,number] }
type TerrainRevealOptions = { mine?:{config:MineSiteConfig;development:boolean|'production'}; view?:TerrainRevealView; cover?:boolean; trigger?:'pointer'|'scroll' }

type StrokePoint = {x:number;y:number;pressed:boolean;start:boolean}

/** Stable geometry, one shared float field, and one native Full Colour endpoint. */
export function createTerrainRevealField(host: HTMLDivElement, initial: PatternConfig, initialFrame: PatternFrame, initialPaused: boolean, options:TerrainRevealOptions = {}) {
  let mineSettings=options.mine,view=options.view,loadVersion=0
  let config=initial, frame=initialFrame, paused=initialPaused, disposed=false, visible=true, ready=false, loading=false
  let raf=0,last=0,time=0,force=true,inspectSnap=initialFrame!=='pointer',hover=false,pressed=false
  let previous:{x:number;z:number}|undefined, newStroke=true, activity=0, builds=0,uploads=0,cursorNode=-1
  const scrollTriggered=options.trigger==='scroll'
  let fullyVisible=false,terraformElapsed=0
  const pending:StrokePoint[]=[]
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0xffffff,0)
  renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement)
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-12,12,7.1,-7.1,.1,120)
  camera.position.set(22,22.6,22);camera.lookAt(0,.6,0);camera.updateMatrixWorld()
  const light=new THREE.DirectionalLight(0xffffff,1.5);light.position.set(-3,8,5)
  scene.add(light,new THREE.AmbientLight(0xffffff,2))
  const {datum,indices,edges,count}=makeGrid(initial.density)
  const nx=initial.density+1,nz=count/nx
  const values=new Float32Array(count),velocities=new Float32Array(count),retained=new Float32Array(count),targets=new Float32Array(count),relief=new Float32Array(count),footprint=new Float32Array(count)
  const texture=new THREE.DataTexture(values,nx,nz,THREE.RedFormat,THREE.FloatType)
  const linear=renderer.extensions.has('OES_texture_float_linear')
  texture.minFilter=texture.magFilter=linear?THREE.LinearFilter:THREE.NearestFilter;texture.needsUpdate=true
  const uniforms={
    terrainRevealMap:{value:texture},terrainRevealSize:{value:new THREE.Vector2(nx,nz)},terrainRevealLinear:{value:linear?1:0},
    terrainRevealBounds:{value:new THREE.Vector4(datum[0],datum[2],datum[(nx-1)*3]-datum[0],datum[(count-1)*3+2]-datum[2])},
    terrainRevealSurface:{value:new THREE.Color(config.surfaceColor)},terrainRevealElevation:{value:config.elevation},
    lineColor:{value:new THREE.Color(config.lineColor)},accentColor:{value:new THREE.Color(config.accentColor)},lineOpacity:{value:config.lineOpacity},contourLayer:{value:0},
  }
  const wireGeometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(datum,3)).setAttribute('targetHeight',new THREE.BufferAttribute(relief,1)).setAttribute('footprint',new THREE.BufferAttribute(footprint,1))
  wireGeometry.setIndex(edges)
  const wireMaterial=new THREE.ShaderMaterial({uniforms,vertexShader:sampleShader+lineVertex,fragmentShader:sampleShader+lineFragment,transparent:true,depthWrite:false})
  const wire=new THREE.LineSegments(wireGeometry,wireMaterial);wire.frustumCulled=false;scene.add(wire)
  // Extend the lot with one procedural plane, keeping mine/reveal resolution and scale fixed.
  const groundGeometry=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const groundMaterial=new THREE.ShaderMaterial({
    uniforms:{...uniforms,groundSpacing:{value:18/initial.density}},
    vertexShader:`varying vec2 vGround;
      void main(){vec4 world=modelMatrix*vec4(position,1.0);vGround=world.xz;gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader:groundFragment,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  })
  const ground=new THREE.Mesh(groundGeometry,groundMaterial)
  ground.frustumCulled=false;ground.renderOrder=-1;scene.add(ground)
  const contours:THREE.LineSegments<THREE.BufferGeometry,THREE.ShaderMaterial>[]=[]
  let asset:Awaited<ReturnType<typeof loadStaticMineReveal>>,mineDatum=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),hit=new THREE.Vector3(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0)
  function clearContours(){for(const line of contours){line.removeFromParent();line.geometry.dispose();line.material.dispose()}contours.length=0}
  function rebuildContours(){
    clearContours()
    const data=buildTerrainContours(datum,indices,relief,config.elevation>0?.24/config.elevation:.24)
    for(const positions of [data.minor,data.major]){
      const n=positions.length/3,heights=new Float32Array(n),points=new Float32Array(positions),inside=new Float32Array(n).fill(1)
      for(let i=0;i<n;i++){heights[i]=points[i*3+1];points[i*3+1]=0}
      const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(points,3)).setAttribute('targetHeight',new THREE.BufferAttribute(heights,1)).setAttribute('footprint',new THREE.BufferAttribute(inside,1))
      const material=new THREE.ShaderMaterial({uniforms:{...uniforms,contourLayer:{value:1},lineOpacity:{value:config.lineOpacity*(contours.length?1.2:.75)}},vertexShader:sampleShader+lineVertex,fragmentShader:sampleShader+lineFragment,transparent:true,depthWrite:false})
      const line=new THREE.LineSegments(geometry,material);line.frustumCulled=false;contours.push(line);scene.add(line)
    }
    host.dataset.contourSegments=String((data.minor.length+data.major.length)/6);host.dataset.contourBuilds=String(++builds)
  }
  function scaleMine(){if(asset){asset.root.scale.set(1/38,config.elevation/38,1/38);asset.root.position.y=(-mineDatum/38+.05)*config.elevation}}
  async function loadMine(){
    const version=++loadVersion
    loading=true;host.dataset.ready='false'
    const mine=await loadStaticMineReveal(host,()=>!disposed&&version===loadVersion,mineSettings)

    if(!mine)return
    if(disposed||version!==loadVersion){mine.dispose();return}
    ready=false
    asset?.root.removeFromParent();asset?.dispose()
    asset=mine;mineDatum=Infinity;footprint.fill(0);relief.fill(0)
    for(let i=0;i<count;i++)if(mine.contains(datum[i*3]*38,datum[i*3+2]*38)){footprint[i]=1;mineDatum=Math.min(mineDatum,mine.heightAt(datum[i*3]*38,datum[i*3+2]*38))}
    for(let i=0;i<count;i++)relief[i]=footprint[i]?((mine.heightAt(datum[i*3]*38,datum[i*3+2]*38)-mineDatum)/38+.05):0
    wireGeometry.getAttribute('targetHeight').needsUpdate=true;wireGeometry.getAttribute('footprint').needsUpdate=true
    scaleMine();rebuildContours()
    const patched=new Set<THREE.Material>()
    mine.root.traverse(object=>{
      if(!(object instanceof THREE.Mesh||object instanceof THREE.LineSegments))return
      for(const material of Array.isArray(object.material)?object.material:[object.material]){
        if(patched.has(material))continue;patched.add(material)
        const original=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey.bind(material),fill=object instanceof THREE.Mesh
        material.onBeforeCompile=(shader:Parameters<THREE.Material['onBeforeCompile']>[0],gl:THREE.WebGLRenderer)=>{
          original(shader,gl);Object.assign(shader.uniforms,uniforms)
          const declarations=sampleShader+'\nvarying vec2 vTerrainRevealUv;\n'
          shader.vertexShader=declarations+shader.vertexShader.replace('#include <project_vertex>',`
            vec4 terrainWorld=modelMatrix*vec4(transformed,1.0);
            vTerrainRevealUv=terrainNodeUv(terrainWorld.xz);
            terrainWorld.y*=terrainRevealAt(vTerrainRevealUv);
            gl_Position=projectionMatrix*viewMatrix*terrainWorld;
          `)
          shader.fragmentShader=declarations+shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,`void main(){
            float terrainAmount=terrainRevealAt(vTerrainRevealUv);
            if(any(lessThan(vTerrainRevealUv,vec2(0.0)))||any(greaterThan(vTerrainRevealUv,vec2(1.0)))||terrainAmount<${fill?'.12':'.025'})discard;
          `)
          if(fill)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(terrainRevealSurface,diffuseColor.rgb,terrainPigment(terrainAmount));')
        }
        material.customProgramCacheKey=()=>key()+':terrain-float-phased:'+fill;material.needsUpdate=true
      }
    })
    scene.add(mine.root)
    await renderer.compileAsync(scene,camera)
    if(disposed||version!==loadVersion)return
    ready=true;loading=false;force=true;last=0;host.dataset.ready='true'
    host.dataset.mineSource=mineSettings?.development==='production'?'native-production-geometry':mineSettings?.development===false?'native-exploration-geometry':'native-development-geometry';host.dataset.revealMode='shared-3d-terrain'
    host.dataset.mineMeshes=String(mine.root.children.length);host.dataset.revealPhases='lines-volume-pigment';host.dataset.revealPrecision='float32';host.dataset.revealFiltering=linear?'linear':'bilinear-fallback'
    resize();wake()
  }
  const reportError=(error:unknown)=>{if(!disposed){host.dataset.sceneError=String(error);console.error(error)}}
  const initialReady=loadMine().catch(error=>{reportError(error);throw error})
  // The generic Pattern runtime does not consume readiness; card runtimes do.
  void initialReady.catch(()=>{})
  function input(){
    if(!pending.length)return
    const rect=host.getBoundingClientRect()
    for(const point of pending){
      if(point.start)previous=undefined
      pointer.set((point.x-rect.left)/rect.width*2-1,-(point.y-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera)
      if(raycaster.ray.intersectPlane(plane,hit)){
        hover=Math.abs(hit.x)<=9&&Math.abs(hit.z)<=6
        if(hover){const b=uniforms.terrainRevealBounds.value;cursorNode=Math.round(clamp((hit.z-b.y)/b.w)*(nz-1))*nx+Math.round(clamp((hit.x-b.x)/b.z)*(nx-1))}
        if(hover||previous)retainTerrainStroke(datum,retained,previous?.x??hit.x,previous?.z??hit.z,hit.x,hit.z,config.radius,point.pressed)
        previous=hover?{x:hit.x,z:hit.z}:undefined
      }
    }
    pending.length=0
  }
  function tick(now:number){
    raf=0;if(disposed||!visible||document.hidden)return
    const started=performance.now(),dt=last?(now-last)/1000:1/60;last=now
    if(!paused&&!reduced.matches&&!scrollTriggered)input()
    let changed=false,unsettled=false,maxHeight=0
    if(ready){
      if(scrollTriggered&&reduced.matches)terraformElapsed=terraformEndMs
      if(inspectSnap||reduced.matches||frame!=='pointer'){
        const scrollAmount=scrollTerraformProgress(terraformElapsed)
        for(let i=0;i<count;i++){const target=frame==='rest'?0:reduced.matches||frame==='overview'?1:scrollTriggered?scrollAmount:Math.max(config.reveal,retained[i]);changed=changed||values[i]!==target;values[i]=target;velocities[i]=0}
        inspectSnap=false
      }else if(scrollTriggered){
        if(!paused)terraformElapsed=advanceScrollTerraform(terraformElapsed,fullyVisible,dt*1000)
        const amount=scrollTerraformProgress(terraformElapsed)
        for(let i=0;i<count;i++){changed=changed||values[i]!==amount;values[i]=amount;velocities[i]=0}
        unsettled=(fullyVisible||terraformElapsed>0)&&terraformElapsed<terraformEndMs
      }else if(!paused){
        for(let i=0;i<count;i++)targets[i]=Math.max(config.reveal,retained[i])
        const result=advanceTerrainSprings(values,velocities,targets,dt);changed=result.changed;unsettled=result.unsettled
      }
      for(let i=0;i<count;i++)maxHeight=Math.max(maxHeight,relief[i]*config.elevation*values[i])
    }
    if(changed){texture.needsUpdate=true;host.dataset.textureUploads=String(++uploads)}
    if(!paused&&!reduced.matches)time+=dt
    if(changed||force){renderer.render(scene,camera);force=false}
    activity=hover?1:0
    if(cursorNode>=0)host.dataset.cursorReveal=values[cursorNode].toFixed(6)
    host.dataset.maxHeight=maxHeight.toFixed(4);host.dataset.activity=String(activity);host.dataset.sceneTime=time.toFixed(4);host.dataset.ready=String(ready&&!loading)
    if(scrollTriggered){host.dataset.terraformProgress=scrollTerraformProgress(terraformElapsed).toFixed(6);host.dataset.revealTrigger='scroll'}
    host.dataset.drawCalls=String(renderer.info.render.calls);host.dataset.triangles=String(renderer.info.render.triangles);host.dataset.cpuFrameMs=(performance.now()-started).toFixed(3)
    if(!paused&&!reduced.matches&&ready&&(unsettled||pending.length))wake()
    else last=0
  }
  function wake(){if(!raf&&!disposed&&visible&&!document.hidden)raf=requestAnimationFrame(tick)}
  function resize(){
    const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight),aspect=width/height,vertical=Math.max(6.5,11/aspect)/config.zoom
    if(view){
      const target=new THREE.Vector3(view.target[0]/38,(view.target[1]-mineDatum)/38+.05,view.target[2]/38)
      const azimuth=THREE.MathUtils.degToRad(view.azimuth),elevation=THREE.MathUtils.degToRad(view.elevation)
      camera.position.set(Math.sin(azimuth)*30*Math.cos(elevation),30*Math.sin(elevation),Math.cos(azimuth)*30*Math.cos(elevation)).add(target)
      camera.lookAt(target);camera.zoom=view.zoom
      if(options.cover){
        const bounds=frameBounds(510/38);Object.assign(camera,bounds)
        const crop=coverFrame(width,height,{width:100,x:0,y:0})
        camera.setViewOffset(crop.fullWidth,crop.fullHeight,crop.offsetX,crop.offsetY,crop.width,crop.height)
      }else{
        const horizontal=Math.max(510/38,510/38*.58*aspect)
        camera.left=-horizontal/2;camera.right=horizontal/2;camera.top=horizontal/aspect/2;camera.bottom=-horizontal/aspect/2;camera.clearViewOffset()
      }
    }else{
      camera.left=-vertical*aspect;camera.right=vertical*aspect;camera.top=vertical;camera.bottom=-vertical
      camera.setViewOffset(width,height,-config.offsetX/100*width,-config.offsetY/100*height,width,height)
    }
    camera.updateProjectionMatrix()
    const lot=terrainGroundBounds(camera)
    const size=lot.bounds.getSize(new THREE.Vector3()),center=lot.bounds.getCenter(new THREE.Vector3())
    ground.position.set(center.x,.012,center.z);ground.scale.set(size.x,1,size.z)
    camera.near=lot.near;camera.far=lot.far;camera.updateProjectionMatrix()
    renderer.setSize(width,height)
    previous=undefined;newStroke=true;force=true;wake()
  }
  function move(event:PointerEvent){if(scrollTriggered||paused||reduced.matches||frame!=='pointer')return;pending.push({x:event.clientX,y:event.clientY,pressed,start:newStroke});newStroke=false;wake()}
  function leave(){if(!pressed){hover=false;newStroke=true;wake()}}
  function press(event:PointerEvent){if(scrollTriggered||event.button!==0||paused||reduced.matches||frame!=='pointer')return;pressed=true;move(event);host.setPointerCapture(event.pointerId)}
  function release(event:PointerEvent){pressed=false;if(host.hasPointerCapture(event.pointerId))host.releasePointerCapture(event.pointerId);if(event.pointerType!=='mouse'||event.type==='pointercancel'){hover=false;newStroke=true}wake()}
  function lost(){pressed=false;hover=false;newStroke=true;wake()}
  function motion(){inspectSnap=true;last=0;force=true;wake()}
  function visibility(){last=0;previous=undefined;newStroke=true;if(document.hidden){cancelAnimationFrame(raf);raf=0}else{force=true;wake()}}
  const observer=new ResizeObserver(resize);observer.observe(host)
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;previous=undefined;newStroke=true;if(visible){force=true;wake()}else{cancelAnimationFrame(raf);raf=0}});intersection.observe(host)
  host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave);host.addEventListener('pointerdown',press);host.addEventListener('pointerup',release);host.addEventListener('pointercancel',release);host.addEventListener('lostpointercapture',lost)
  reduced.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility)
  resize()
  return {
    ready:initialReady,
    setScrollReveal(value:boolean){if(fullyVisible===value)return;fullyVisible=value;last=0;force=true;wake()},
    setView(next:TerrainRevealView){view=next;resize()},
    setMineConfig(next:MineSiteConfig){
      if(!mineSettings)return
      const paintKey=(c:MineSiteConfig)=>JSON.stringify({...c,cameraAzimuth:0,cameraElevation:0,cameraZoom:1})
      if(paintKey(next)===paintKey(mineSettings.config))return
      mineSettings={...mineSettings,config:next};void loadMine().catch(reportError)
    },
    setBackground(colour:string,transparent:boolean){renderer.setClearColor(colour,transparent?0:1);force=true;wake()},
    configure(next:PatternConfig,nextFrame:PatternFrame,nextPaused:boolean){
      if(frame!==nextFrame)inspectSnap=nextFrame!=='pointer'
      const heightChanged=config.elevation!==next.elevation
      config=next;frame=nextFrame
      if(paused!==nextPaused){last=0;pending.length=0;previous=undefined;newStroke=true}
      paused=nextPaused
      uniforms.lineColor.value.set(config.lineColor);uniforms.accentColor.value.set(config.accentColor);uniforms.lineOpacity.value=config.lineOpacity
      uniforms.terrainRevealSurface.value.set(config.surfaceColor);uniforms.terrainRevealElevation.value=config.elevation
      contours.forEach((line,i)=>{line.material.uniforms.lineOpacity.value=config.lineOpacity*(i?1.2:.75)})
      scaleMine();if(heightChanged&&asset)rebuildContours();force=true;resize()
    },
    dispose(){
      disposed=true;cancelAnimationFrame(raf);observer.disconnect();intersection.disconnect()
      host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerdown',press);host.removeEventListener('pointerup',release);host.removeEventListener('pointercancel',release);host.removeEventListener('lostpointercapture',lost)
      reduced.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility)
      clearContours();groundGeometry.dispose();groundMaterial.dispose();wireGeometry.dispose();wireMaterial.dispose();texture.dispose();asset?.root.removeFromParent();asset?.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()
    },
  }
}
