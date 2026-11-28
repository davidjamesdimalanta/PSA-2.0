import * as THREE from 'three'
import type { WaterfallConfig } from '../config/validateWaterfallConfig'
import { buildWaterfallData, heroChartVisibility, modelExtent, modelRotation, waterfallBars, waterfallProgress } from '../lib/waterfallGeometry'
import vertexShader from '../shaders/waterfall.vert.glsl?raw'
import fragmentShader from '../shaders/waterfall.frag.glsl?raw'
import extentVertexShader from '../shaders/waterfallExtent.vert.glsl?raw'
import extentFragmentShader from '../shaders/waterfallExtent.frag.glsl?raw'

export function createWaterfallField(host: HTMLDivElement, config: WaterfallConfig, onProgress?: (progress: number) => void, framing: 'scene' | 'hero' = 'scene') {
  const data = buildWaterfallData(config)
  const isRig = config.target === 'core-rig'
  const rotation = isRig ? new THREE.Matrix4() : new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...modelRotation))
  if (!isRig && framing === 'hero') rotation.scale(new THREE.Vector3(0.52, 0.52, 0.52))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(data.chart, 3))
  geometry.setAttribute('aChartVisibility', new THREE.BufferAttribute(framing === 'hero' || isRig ? heroChartVisibility(data.chart) : new Float32Array(data.count).fill(1), 1))
  const ore = new THREE.BufferAttribute(data.ore, 3)
  ore.applyMatrix4(rotation)
  geometry.setAttribute('aOre', ore)
  const palette = [config.increaseColor, config.decreaseColor, config.initialColor, '#C7D0D6'].map((color) => new THREE.Color(color))
  const colors = new Float32Array(data.count * 3)
  data.types.forEach((type, index) => {
    const barIndex = Math.min(15, Math.max(0, Math.floor((data.chart[index * 3] + 5.926) / 0.75)))
    const colorIndex = framing === 'hero' && type === 3 ? (waterfallBars[barIndex].type === 'decrease' ? 1 : 0) : type
    palette[colorIndex].toArray(colors, index * 3)
  })
  geometry.setAttribute('aChartColor', new THREE.BufferAttribute(colors, 3))
  const targetPalette = (isRig ? [config.wireColor, config.oreColor] : [config.oreColor]).map((color) => new THREE.Color(color))
  const targetColors = new Float32Array(data.count * 3)
  data.targetMaterials.forEach((type, index) => targetPalette[type].clone().multiplyScalar(data.targetShades[index]).toArray(targetColors, index * 3))
  geometry.setAttribute('aTargetColor', new THREE.BufferAttribute(targetColors, 3))
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'), antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(config.backgroundColor)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  const uniforms = { uMorph: { value: 0 }, uPointSize: { value: config.pointSize } }
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(points)
  let rigEdges: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial> | undefined
  if (data.edges) {
    const edgeGeometry = new THREE.BufferGeometry()
    edgeGeometry.setAttribute('position', new THREE.BufferAttribute(data.edges.positions, 3))
    const edgeColors = new Float32Array(data.edges.positions.length)
    data.edges.materials.forEach((type, i) => {
      const color = targetPalette[type].clone().multiplyScalar(type === 1 ? 0.8 : 0.48)
      color.toArray(edgeColors, i * 6); color.toArray(edgeColors, i * 6 + 3)
    })
    edgeGeometry.setAttribute('color', new THREE.BufferAttribute(edgeColors, 3))
    rigEdges = new THREE.LineSegments(edgeGeometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }))
    rigEdges.renderOrder = 1
    rigEdges.visible = false
    scene.add(rigEdges)
  }
  const box = new THREE.BoxGeometry(...modelExtent)
  const edges = new THREE.EdgesGeometry(box)
  box.dispose()
  edges.applyMatrix4(rotation)
  const edgePositions = edges.getAttribute('position')
  const extentPositions: number[] = []
  const start = new THREE.Vector3(), end = new THREE.Vector3(), sample = new THREE.Vector3()
  for (let edge = 0; edge < edgePositions.count; edge += 2) {
    start.fromBufferAttribute(edgePositions, edge)
    end.fromBufferAttribute(edgePositions, edge + 1)
    const steps = Math.ceil(start.distanceTo(end) / 0.1)
    for (let step = 0; step < steps; step++) {
      sample.lerpVectors(start, end, step / steps)
      extentPositions.push(sample.x, sample.y, sample.z)
    }
  }
  edges.dispose()
  const extentGeometry = new THREE.BufferGeometry()
  extentGeometry.setAttribute('position', new THREE.Float32BufferAttribute(extentPositions, 3))
  const extentUniforms = { uColor: { value: new THREE.Color(config.wireColor) }, uOpacity: { value: 0 }, uPointSize: { value: 1.8 } }
  const extentMaterial = new THREE.ShaderMaterial({ vertexShader: extentVertexShader, fragmentShader: extentFragmentShader, uniforms: extentUniforms, transparent: true, depthWrite: false })
  const extent = new THREE.Points(extentGeometry, extentMaterial)
  extent.frustumCulled = false
  if (!isRig) scene.add(extent)
  const camera = new THREE.OrthographicCamera(-6.4, 6.4, 4.3, -4.3, 0.1, 40)
  camera.position.set(0, 0, 14)
  camera.lookAt(0, 0, 0)
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let manual: number | undefined
  let paused = false, dirty = true, inView = true, lost = false
  let elapsed = 0, lastFrame = performance.now(), lastProgressUpdate = 0
  let pointSize = config.pointSize

  function resize() {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight)
    // The product hero uses the full page rail; the isolated editor leaves
    // breathing room around the model. Both retain the fixed camera.
    const halfHeight = isRig ? Math.max(4.65, 6.45 / (width / height)) : framing === 'hero' ? Math.max(2.4, 6.15 / (width / height)) : Math.max(5.0, 6.8 / (width / height))
    camera.left = -halfHeight * width / height; camera.right = -camera.left
    camera.top = halfHeight; camera.bottom = -halfHeight
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    const pointScale = isRig ? Math.max(0.55, Math.min(width / 1200, height / 820)) : framing === 'hero' ? Math.min(width / 1440, height / 564) * 1.4 : Math.min(width / 1100, height / 740)
    pointSize = config.pointSize * renderer.getPixelRatio() * pointScale
    extentUniforms.uPointSize.value = pointSize * (framing === 'hero' ? 0.25 : 0.75)
    dirty = true
  }
  function motionChanged() { dirty = true }
  function contextLost(event: Event) { event.preventDefault(); lost = true; host.dataset.webglUnavailable = 'true' }
  function contextRestored() { lost = false; delete host.dataset.webglUnavailable; dirty = true }
  const resizeObserver = new ResizeObserver(resize)
  const intersectionObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; dirty = true })
  host.appendChild(renderer.domElement)
  host.dataset.pointCount = String(data.count)
  renderer.domElement.addEventListener('webglcontextlost', contextLost)
  renderer.domElement.addEventListener('webglcontextrestored', contextRestored)
  motion.addEventListener('change', motionChanged)
  resizeObserver.observe(host); intersectionObserver.observe(host)
  resize()
  renderer.setAnimationLoop((now) => {
    const delta = Math.min((now - lastFrame) / 1000, 0.05)
    lastFrame = now
    if (lost || !inView || document.hidden) return
    const moving = manual === undefined && !motion.matches && !paused
    if (moving) elapsed += delta
    if (!moving && !dirty) return
    const progress = manual ?? (motion.matches ? 1 : waterfallProgress(elapsed, config))
    uniforms.uPointSize.value = pointSize * (isRig ? THREE.MathUtils.lerp(1.8, 1, progress) : framing === 'hero' ? THREE.MathUtils.lerp(1, 0.34, progress) : 1)
    uniforms.uMorph.value = progress
    if (rigEdges) {
      rigEdges.material.opacity = 0.65 * THREE.MathUtils.smoothstep(progress, 0.75, 0.98)
      rigEdges.visible = rigEdges.material.opacity > 0
    }
    extentUniforms.uOpacity.value = 0.75 * THREE.MathUtils.smoothstep(progress, 0.25, 0.8)
    host.dataset.morph = progress.toFixed(4)
    if (dirty || now - lastProgressUpdate >= 100) { onProgress?.(progress); lastProgressUpdate = now }
    renderer.render(scene, camera)
    dirty = false
  })
  return {
    update(progress?: number, isPaused = false) { manual = progress; paused = isPaused; dirty = true },
    replay() { elapsed = 0; dirty = true },
    dispose() {
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect(); intersectionObserver.disconnect()
      motion.removeEventListener('change', motionChanged)
      renderer.domElement.removeEventListener('webglcontextlost', contextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', contextRestored)
      rigEdges?.geometry.dispose(); rigEdges?.material.dispose()
      geometry.dispose(); material.dispose(); extentGeometry.dispose(); extentMaterial.dispose()
      renderer.dispose(); renderer.domElement.remove()
    },
  }
}
