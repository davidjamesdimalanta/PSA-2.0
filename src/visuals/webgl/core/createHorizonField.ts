import * as THREE from 'three'
import { horizonNumberKeys, type HorizonConfig } from '../config/horizonControls'
import { buildHorizonGeometry } from '../lib/horizonGeometry'
import { AnchoredCursor, anchoredCursorUniforms, withAnchoredCursor } from '../lib/anchoredCursor'
import vertexShader from '../shaders/horizon.vert.glsl?raw'
import fragmentShader from '../shaders/horizon.frag.glsl?raw'

const uniformName = (key: string) => `u${key[0].toUpperCase()}${key.slice(1)}`

export function createHorizonField(host: HTMLDivElement, initial: HorizonConfig) {
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'), antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.domElement.setAttribute('aria-hidden', 'true')
  const gl = renderer.getContext()
  const uniforms: Record<string, THREE.IUniform> = {
    ...anchoredCursorUniforms(),
    uTime: { value: 0 }, uStatic: { value: 0 }, uAspect: { value: 1 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uMaxPointSize: { value: gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] },
    uMotion: { value: 0 }, uCursorMode: { value: 0 },
    uCursor: { value: new THREE.Vector2(-10, -10) }, uCursorInfluence: { value: 0 },
    uGradientStops: { value: Array.from({ length: 6 }, () => new THREE.Color()) },
    uStopCount: { value: 4 },
  }
  for (const key of horizonNumberKeys) uniforms[uniformName(key)] = { value: initial[key] }
  const material = new THREE.ShaderMaterial({ vertexShader: withAnchoredCursor(vertexShader), fragmentShader, uniforms, transparent: true, depthWrite: false, depthTest: false })
  const points = new THREE.Points(buildHorizonGeometry(initial), material)
  points.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(points)
  let anchoredCursor = new AnchoredCursor(renderer, points, host)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  const target = new THREE.Vector3()
  const spherical = new THREE.Spherical()
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  let config = initial
  let paused = false
  let dirty = true
  let inView = true
  let pointerActive = false
  let lost = false
  let elapsed = 0
  let lastFrame = performance.now()

  function updateCamera() {
    target.set(config.cameraTargetX, config.cameraTargetY, config.cameraTargetZ)
    spherical.set(8, THREE.MathUtils.degToRad(90 - config.cameraElevation), THREE.MathUtils.degToRad(config.cameraAzimuth))
    camera.position.setFromSpherical(spherical).add(target)
    camera.lookAt(target)
    camera.zoom = config.cameraZoom
    camera.updateProjectionMatrix()
  }
  function update(next: HorizonConfig, isPaused: boolean) {
    if (next.railCount !== config.railCount || next.rows !== config.rows || next.columns !== config.columns || next.railStyles !== config.railStyles) {
      anchoredCursor.dispose()
      const old = points.geometry
      points.geometry = buildHorizonGeometry(next)
      old.dispose()
      anchoredCursor = new AnchoredCursor(renderer, points, host)
    }
    config = next
    paused = isPaused
    for (const key of horizonNumberKeys) uniforms[uniformName(key)].value = config[key]
    uniforms.uMotion.value = ['solid', 'trails', 'pulse'].indexOf(config.motion)
    uniforms.uCursorMode.value = config.cursorForceMode === 'water' ? 1 : 0
    uniforms.uStopCount.value = config.gradientStops.length
    const stops = uniforms.uGradientStops.value as THREE.Color[]
    stops.forEach((stop, i) => stop.set(config.gradientStops[Math.min(i, config.gradientStops.length - 1)]))
    points.rotation.set(...[config.rotationX, config.rotationY, config.rotationZ + config.angle].map(THREE.MathUtils.degToRad) as [number, number, number])
    points.scale.set(config.scale * config.scaleX, config.scale * config.scaleY, config.scale * config.scaleZ)
    renderer.setClearColor(config.backgroundColor, 1)
    updateCamera()
    dirty = true
  }
  function resize() {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight)
    renderer.setSize(width, height, false)
    uniforms.uAspect.value = width / height
    camera.left = -width / height
    camera.right = width / height
    updateCamera()
    dirty = true
  }
  function pointerMove(event: PointerEvent) {
    if (!config.cursorForceEnabled || motionQuery.matches) return
    const rect = host.getBoundingClientRect()
    uniforms.uCursor.value.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2)
    pointerActive = true
    dirty = true
  }
  function pointerLeave() { pointerActive = false; dirty = true }
  function motionChanged() { uniforms.uCursorInfluence.value = 0; pointerActive = false; dirty = true }
  function contextLost(event: Event) {
    event.preventDefault()
    lost = true
    host.dataset.webglUnavailable = 'true'
  }
  function contextRestored() { lost = false; anchoredCursor.reset(); delete host.dataset.webglUnavailable; dirty = true }
  const resizeObserver = new ResizeObserver(resize)
  const intersectionObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; dirty = true })
  host.appendChild(renderer.domElement)
  host.addEventListener('pointermove', pointerMove)
  host.addEventListener('pointerleave', pointerLeave)
  renderer.domElement.addEventListener('webglcontextlost', contextLost)
  renderer.domElement.addEventListener('webglcontextrestored', contextRestored)
  motionQuery.addEventListener('change', motionChanged)
  resizeObserver.observe(host)
  intersectionObserver.observe(host)
  update(initial, false)
  resize()
  renderer.setAnimationLoop((now) => {
    const delta = Math.min((now - lastFrame) / 1000, 0.05)
    lastFrame = now
    if (lost || !inView || document.hidden) return
    const reduced = motionQuery.matches
    const moving = !reduced && !paused
    if (moving) elapsed += delta
    uniforms.uTime.value = reduced ? 0 : elapsed
    uniforms.uStatic.value = reduced ? 1 : 0
    const influence = uniforms.uCursorInfluence.value as number
    const wanted = pointerActive && config.cursorForceEnabled && config.cursorForceMode !== 'anchored' && !reduced ? 1 : 0
    uniforms.uCursorInfluence.value = THREE.MathUtils.damp(influence, wanted, config.cursorForceReturn, delta)
    const bending = anchoredCursor.step(camera, delta, config, !reduced, 2)
    if (moving || dirty || bending || Math.abs(influence - wanted) > 0.001) renderer.render(scene, camera)
    dirty = false
  })
  return {
    update,
    dispose() {
      renderer.setAnimationLoop(null)
      anchoredCursor.dispose()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      motionQuery.removeEventListener('change', motionChanged)
      host.removeEventListener('pointermove', pointerMove)
      host.removeEventListener('pointerleave', pointerLeave)
      renderer.domElement.removeEventListener('webglcontextlost', contextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', contextRestored)
      points.geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
