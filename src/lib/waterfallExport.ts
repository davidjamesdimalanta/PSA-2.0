import { createFillRuntime } from './fillRuntime'
import type { WaveConfig } from '../types'
import { createExportConfig } from './configExport'
import { getWaterfallData, waterfallProgress } from './waterfallGeometry'
import { createWaterfallScene } from './waterfallScene'
import { createWaterfallCameraControls } from './waterfallCamera'
import { createWaterfallPointer } from './waterfallPointer'
import { waterfallShaders } from './waterfallShaders'

export function createWaterfallEmbed(config: WaveConfig) {
  const id = `waterfall-${Date.now().toString(36)}`
  const label = config.surfaceShape === 'stackedArea'
    ? 'stacked area chart. Blue financial and orange mining operation dots morph into the existing open mine pit. Illustrative monthly indices.'
    : `A floating waterfall dot chart transforms into orange ore deposits with a dotted ${config.waterfallStructure === 'topology' ? 'box with a connected terrain mesh top' : 'extent box'}`
  return `<!-- ${label} -->
<div id="${id}" role="img" aria-label="${label}" style="position:relative;touch-action:none;width:100%;height:100%;min-height:480px;overflow:hidden;background:transparent"></div>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.178.0/build/three.module.js"}}</script>
<script type="module">
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.178.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.178.0/examples/jsm/controls/OrbitControls.js';
const config = ${JSON.stringify(createExportConfig(config))};
const data = ${JSON.stringify(getWaterfallData(config))};
const shaders = ${JSON.stringify(waterfallShaders)};
const model = (${createWaterfallScene.toString()})(THREE, data, shaders);
const progressAt = (${waterfallProgress.toString()});
const createPointer = (${createWaterfallPointer.toString()});
const createCamera = (${createWaterfallCameraControls.toString()});
const host = document.getElementById('${id}');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(config.backgroundColor, config.colorOpacity?.backgroundColor ?? 1);
renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const fillRuntime = (${createFillRuntime.toString()})(THREE, scene); fillRuntime.update(config); scene.add(model.group);
const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mode=config.waterfallPreviewMode??'hover';
let elapsed=0, frameId=0, last=0, visible=true, width=1, height=1;
let lockedOre=false, interacting=false, settle=0, rendering=false;
const cameraRig=createCamera(THREE,OrbitControls,camera,renderer.domElement,
  pose=>{ Object.assign(config,pose); settle=1.6; requestRender(); },
  active=>{ interacting=active; if(active) lockedOre=true; settle=1.6; requestRender(); });
const pointer=createPointer(renderer.domElement,requestRender);
function requestRender() {
  if (!rendering && !frameId && visible && !document.hidden) { last=performance.now(); frameId=requestAnimationFrame(frame); }
}
function frame(now) {
  frameId=0;
  if (!visible || document.hidden) return;
  rendering=true;
  const delta=Math.min((now-last)/1000,.05); last=now;
  elapsed+=delta; settle=Math.max(0,settle-delta);
  const progress=mode==='source'?0:mode==='target'||lockedOre||reduced.matches?1:progressAt(elapsed,{...config,holdSeconds:config.waterfallHoldSeconds??3.5,morphSeconds:config.morphDuration});
  const interactive=progress===1;
  cameraRig.sync(config,interactive,width,height);
  cameraRig.update(); camera.updateMatrixWorld();
  renderer.domElement.style.cursor=interactive?'grab':'default';
  model.update(config,progress,renderer.getPixelRatio());
  const state=pointer.update(delta,config,reduced.matches,interacting);
  model.setPointer(state.x,state.y,state.influence,state.aspect,config);
  renderer.domElement.dataset.waterfallMorph=progress.toFixed(4);
  renderer.render(scene,camera);
  rendering=false;
  if ((mode==='hover'&&!lockedOre&&!reduced.matches)||interacting||settle>0||pointer.active) frameId=requestAnimationFrame(frame);
}
function resize() {
  width=Math.max(1,host.clientWidth); height=Math.max(1,host.clientHeight);
  renderer.setSize(width,height); requestRender();
}
new ResizeObserver(resize).observe(host);
new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; requestRender(); }).observe(host);
document.addEventListener('visibilitychange',requestRender);
reduced.addEventListener('change',requestRender);
resize();
</script>`
}
