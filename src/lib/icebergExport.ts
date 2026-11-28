import { createFillRuntime } from './fillRuntime'
import { motionProgress } from './motionProgress'
import type { WaveConfig } from '../types'
import { createExportConfig } from './configExport'
import { buildIcebergData } from './icebergGeometry'
import { createIcebergScene } from './icebergScene'
import { icebergShaders } from './icebergShaders'

/** Keep geometry, materials, colors and reveal timing identical to the Studio. */
export function createIcebergEmbed(config: WaveConfig) {
  const id = `iceberg-${Date.now().toString(36)}`
  const data = buildIcebergData(config.icebergDensity ?? 1.45, config.icebergTipDensity ?? 0.25)
  return `<!-- Iceberg · slate tip, brand body, outline-first reveal -->
<div id="${id}" role="img" aria-label="A dense blue dot-volume iceberg with a detached, sparser slate tip" style="position:relative;width:100%;height:100%;min-height:480px;overflow:hidden;background:transparent"></div>
<script type="module">
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.178.0/build/three.module.js';
const config = ${JSON.stringify(createExportConfig(config))};
const data = ${JSON.stringify(data)};
const shaders = ${JSON.stringify(icebergShaders)};
const model = (${createIcebergScene.toString()})(THREE, data, shaders);
const host = document.getElementById('${id}');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(config.backgroundColor, config.colorOpacity?.backgroundColor ?? 1);
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const fillRuntime = (${createFillRuntime.toString()})(THREE, scene); fillRuntime.update(config);
scene.add(model.group);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
const target = new THREE.Vector3(config.cameraTargetX, config.cameraTargetY, config.cameraTargetZ);
camera.position.setFromSpherical(new THREE.Spherical(Math.hypot(15, 22), THREE.MathUtils.degToRad(90 - config.cameraElevation), THREE.MathUtils.degToRad(config.cameraAzimuth))).add(target);
camera.lookAt(target);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const duration = config.morphDuration;
const motionProgress = ${motionProgress.toString()};
let elapsed = 0, frameId = 0, last = 0, visible = true;
function requestRender() {
  if (!frameId && visible && !document.hidden) {
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  }
}
function frame(now) {
  frameId = 0;
  if (document.hidden || !visible) return;
  elapsed = Math.min(duration, elapsed + Math.min((now - last) / 1000, 0.05));
  last = now;
  model.update(config, reduced.matches || duration <= 0 || elapsed >= duration ? 1 : motionProgress(elapsed, { ...config, holdSeconds: 0, morphSeconds: duration }), renderer.getPixelRatio());
  renderer.render(scene, camera);
  if (!reduced.matches && elapsed < duration) frameId = requestAnimationFrame(frame);
}
function resize() {
  const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
  camera.left = -width / 2; camera.right = width / 2;
  camera.top = height / 2; camera.bottom = -height / 2;
  camera.zoom = config.cameraZoom * Math.min(1, width / 880);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  requestRender();
}
const resizer = new ResizeObserver(resize);
resizer.observe(host);
const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; requestRender(); });
observer.observe(host);
document.addEventListener('visibilitychange', requestRender);
reduced.addEventListener('change', requestRender);
resize();
</script>`
}
