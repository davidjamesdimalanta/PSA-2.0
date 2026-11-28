import * as THREE from 'three'
import type { ConvergenceConfig } from '../config/validateConvergenceConfig'
import { buildConvergenceData } from '../lib/convergenceGeometry'
import { AnchoredCursor, anchoredCursorUniforms, withAnchoredCursor } from '../lib/anchoredCursor'
import vertexShader from '../shaders/convergence.vert.glsl?raw'
import fragmentShader from '../shaders/convergence.frag.glsl?raw'

export function createConvergenceField(host: HTMLDivElement, labelElements: HTMLElement[], config: ConvergenceConfig) {
  const data = buildConvergenceData(config)
  const positions: number[] = [], colors: number[] = []
  const needleEndpoints: number[] = [], needleFractions: number[] = [], anchorIndices: number[] = []
  const endpoints = new Float32Array(data.length * 3), endpointColors = new Float32Array(data.length * 3)
  const segments = 100
  data.forEach((item, index) => {
    const color = new THREE.Color(item.color)
    endpoints.set(item.endpoint, index * 3); color.toArray(endpointColors, index * 3)
    for (let i = 0; i < segments; i++) for (const t of [i / segments, (i + 1) / segments]) {
      positions.push(...item.endpoint.map((v) => v * t)); color.toArray(colors, colors.length)
      needleEndpoints.push(...item.endpoint); needleFractions.push(t); anchorIndices.push(index)
    }
  })
  const lineGeometry = new THREE.BufferGeometry()
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  lineGeometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3))
  lineGeometry.setAttribute('aNeedleEndpoint', new THREE.Float32BufferAttribute(needleEndpoints, 3))
  lineGeometry.setAttribute('aNeedleFraction', new THREE.Float32BufferAttribute(needleFractions, 1))
  lineGeometry.setAttribute('aAnchorIndex', new THREE.Float32BufferAttribute(anchorIndices, 1))
  const dotGeometry = new THREE.BufferGeometry()
  dotGeometry.setAttribute('position', new THREE.BufferAttribute(endpoints, 3))
  dotGeometry.setAttribute('aColor', new THREE.BufferAttribute(endpointColors, 3))
  const uniforms = {
    ...anchoredCursorUniforms(),
    uPointSize: { value: config.pointSize }, uOpacity: { value: config.lineOpacity },
    uFadeInner: { value: config.fadeInner }, uFadeRange: { value: config.fadeRange },
    uBezier: { value: new THREE.Vector4(config.bezierX1, config.bezierY1, config.bezierX2, config.bezierY2) },
  }
  // Both materials read the dot's one bend state; the needle pivots at the logo.
  const lineMaterial = new THREE.ShaderMaterial({ vertexShader: withAnchoredCursor(vertexShader), fragmentShader, defines: { CONNECTED_NEEDLE: 1 }, uniforms, transparent: true, depthWrite: false })
  const dotMaterial = new THREE.ShaderMaterial({ vertexShader: withAnchoredCursor(vertexShader), fragmentShader, defines: { ENDPOINT_DOT: 1 }, uniforms: { ...uniforms, uOpacity: { value: 1 } }, transparent: true, depthWrite: false })
  const scene = new THREE.Scene(), field = new THREE.Group()
  const points = new THREE.Points(dotGeometry, dotMaterial)
  points.frustumCulled = false
  field.add(new THREE.LineSegments(lineGeometry, lineMaterial), points)
  scene.add(field)
  field.rotation.set(THREE.MathUtils.degToRad(config.pitch), THREE.MathUtils.degToRad(config.yaw), 0)
  const camera = new THREE.PerspectiveCamera(38, 1200 / 760, .1, 50)
  camera.position.z = 14
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'), antialias: true, alpha: true })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(config.backgroundColor, 0)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  const anchoredCursor = new AnchoredCursor(renderer, points, host)
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let paused = false, dirty = true, lost = false, inView = true, previous = performance.now()
  const projected = new THREE.Vector3()
  const bends = new Float32Array(data.length)
  const width = () => Math.max(1, host.clientWidth), height = () => Math.max(1, host.clientHeight)
  function resize() {
    camera.aspect = width() / height()
    // Fit the full labeled radial composition even in portrait captures.
    camera.position.z = Math.max(14, 14 * (1200 / 760) / camera.aspect) * Math.max(1, 900 / width())
    camera.updateProjectionMatrix()
    renderer.setSize(width(), height(), false)
    uniforms.uPointSize.value = config.pointSize * renderer.getPixelRatio() * Math.min(width() / 1200, height() / 760)
    dirty = true
  }
  function motionChanged() { dirty = true }
  function contextLost(event: Event) { event.preventDefault(); lost = true; host.dataset.webglUnavailable = 'true' }
  function contextRestored() { lost = false; anchoredCursor.reset(); delete host.dataset.webglUnavailable; dirty = true }
  const observer = new ResizeObserver(resize)
  const intersection = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; dirty = true })
  host.appendChild(renderer.domElement)
  host.dataset.pointCount = String(data.length); host.dataset.needleCount = String(data.length)
  renderer.domElement.addEventListener('webglcontextlost', contextLost)
  renderer.domElement.addEventListener('webglcontextrestored', contextRestored)
  motion.addEventListener('change', motionChanged)
  observer.observe(host); intersection.observe(host); resize()
  renderer.setAnimationLoop((now) => {
    const delta = Math.min((now - previous) / 1000, .05); previous = now
    if (lost || !inView || document.hidden) return
    const bending = anchoredCursor.step(camera, delta, config, !paused && !motion.matches)
    if (!dirty && !bending) return
    field.updateMatrixWorld()
    camera.updateMatrixWorld()
    // Only this fifteen-dot scene reads its tiny packed state for DOM labels.
    // Dot, line endpoint and label therefore use the same bend in this frame.
    anchoredCursor.readBends(bends)
    data.forEach((item, index) => {
      const label = labelElements[index]
      if (!label) return
      projected.set(...item.endpoint).applyMatrix4(field.matrixWorld).project(camera)
      const x = (projected.x * .5 + .5) * width(), y = (-projected.y * .5 + .5) * height()
      const centerX = width() / 2, centerY = height() / 2
      const topBottom = Math.abs(x - centerX) < width() * .1
      const displacementX = bends[index] * config.cursorForceStrength * height() / 2
      const displacementY = Math.abs(bends[index]) * config.cursorForceStrength / .7 * .25 * height() / 2
      label.style.left = `${x + displacementX}px`; label.style.top = `${y + displacementY}px`
      const labelScale = Math.min(1, width() / 1200)
      label.style.fontSize = `${Math.max(10, 14 * labelScale)}px`
      label.style.lineHeight = `${Math.max(13, 19 * labelScale)}px`
      label.style.maxWidth = `${Math.max(90, 155 * labelScale)}px`
      label.style.transform = topBottom ? `translate(-50%, ${y < centerY ? 'calc(-100% - 8px)' : '8px'})` : `translate(${x < centerX ? 'calc(-100% - 8px)' : '8px'}, -50%)`
      label.style.opacity = String(.75 + (1 - projected.z) * .25)
    })
    host.dataset.viewYaw = field.rotation.y.toFixed(5)
    renderer.render(scene, camera); dirty = false
  })
  return {
    update(isPaused: boolean) { paused = isPaused; dirty = true },
    dispose() {
      renderer.setAnimationLoop(null); observer.disconnect(); intersection.disconnect()
      anchoredCursor.dispose()
      motion.removeEventListener('change', motionChanged)
      renderer.domElement.removeEventListener('webglcontextlost', contextLost); renderer.domElement.removeEventListener('webglcontextrestored', contextRestored)
      lineGeometry.dispose(); dotGeometry.dispose(); lineMaterial.dispose(); dotMaterial.dispose(); renderer.dispose(); renderer.domElement.remove()
    },
  }
}
