import * as THREE from 'three'
import type { PriceConfig } from '../config/validatePriceConfig'
import { buildPriceGalaxy, priceProgress } from '../lib/priceGeometry'
import vertexShader from '../shaders/price.vert.glsl?raw'
import fragmentShader from '../shaders/price.frag.glsl?raw'

export function createPriceField(host: HTMLDivElement, config: PriceConfig, target: Float32Array, onProgress?: (value: number) => void) {
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'), antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(config.backgroundColor)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  const galaxy = buildPriceGalaxy(config)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(galaxy.positions, 3))
  geometry.setAttribute('aPrice', new THREE.BufferAttribute(target, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(galaxy.seeds, 1))
  const uniforms = {
    uMorph: { value: 0 }, uTime: { value: 0 }, uPointSize: { value: config.pointSize },
    uGalaxyColor: { value: new THREE.Color(config.galaxyColor) }, uPriceColor: { value: new THREE.Color(config.priceColor) },
  }
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(points)
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 150)
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let manual: number | undefined
  let paused = false, dirty = true, inView = true, lost = false
  let elapsed = 0, lastFrame = performance.now(), lastProgressUpdate = 0

  function resize() {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight)
    camera.aspect = width / height
    // Fit the whole volume on narrow previews, keeping the price large on desktop.
    const halfHeight = Math.max(config.spread * 0.34, config.spread * 0.54 / camera.aspect)
    camera.position.set(0, 0, Math.max(30, halfHeight / Math.tan(THREE.MathUtils.degToRad(21))))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    uniforms.uPointSize.value = config.pointSize * renderer.getPixelRatio() * Math.max(0.6, Math.min(width / 1200, height / 760))
    dirty = true
  }
  function motionChanged() { dirty = true }
  function visibilityChanged() { lastFrame = performance.now(); dirty = true }
  function contextLost(event: Event) { event.preventDefault(); lost = true; host.dataset.webglUnavailable = 'true' }
  function contextRestored() {
    lost = false
    delete host.dataset.webglUnavailable
    renderer.setClearColor(config.backgroundColor)
    resize()
  }
  const resizeObserver = new ResizeObserver(resize)
  const intersectionObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; dirty = true })
  host.appendChild(renderer.domElement)
  host.dataset.pointCount = String(config.pointCount)
  host.dataset.font = 'Lato 700'
  renderer.domElement.addEventListener('webglcontextlost', contextLost)
  renderer.domElement.addEventListener('webglcontextrestored', contextRestored)
  motion.addEventListener('change', motionChanged)
  document.addEventListener('visibilitychange', visibilityChanged)
  resizeObserver.observe(host); intersectionObserver.observe(host)
  resize()
  renderer.setAnimationLoop((now) => {
    const delta = Math.min((now - lastFrame) / 1000, 0.05)
    lastFrame = now
    if (lost || !inView || document.hidden) return
    const moving = manual === undefined && !motion.matches && !paused
    if (moving) elapsed += delta
    if (!moving && !dirty) return
    const progress = manual ?? (motion.matches ? 1 : priceProgress(elapsed, config))
    uniforms.uMorph.value = progress
    // Manual endpoints and reduced-motion captures have deterministic poses.
    uniforms.uTime.value = manual !== undefined || motion.matches ? 0 : elapsed
    host.dataset.morph = progress.toFixed(4)
    if (dirty || now - lastProgressUpdate >= 100) { onProgress?.(progress); lastProgressUpdate = now }
    renderer.render(scene, camera)
    dirty = false
  })
  return {
    update(progress?: number, isPaused = false) { manual = progress === undefined ? undefined : THREE.MathUtils.clamp(progress, 0, 1); paused = isPaused; dirty = true },
    replay() { elapsed = 0; dirty = true },
    dispose() {
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect(); intersectionObserver.disconnect()
      motion.removeEventListener('change', motionChanged)
      document.removeEventListener('visibilitychange', visibilityChanged)
      renderer.domElement.removeEventListener('webglcontextlost', contextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', contextRestored)
      geometry.dispose(); material.dispose(); renderer.dispose(); renderer.domElement.remove()
      delete host.dataset.morph; delete host.dataset.pointCount; delete host.dataset.font
    },
  }
}
