import * as THREE from 'three'
import { getFibonacciGeographicCoordinate, geographicCoordinateToUnitVector, NATURAL_EARTH_LAND_MASK_URL } from '../../lib/globeGeography'
import logoSource from '../../../public/assets/mep/4314-39469-imgLogo.svg?raw'
import vertexShader from './globe.vert.glsl?raw'
import fragmentShader from './globe.frag.glsl?raw'
import type { GlobalSupportConfig } from './settings'
import radialPalette from '../patterns/brand/radial-spectrum.json'
const RADIUS = 2
const POINTS = 60000
const brandColours = [radialPalette.primaryColor, radialPalette.secondaryColor, radialPalette.accentColor, radialPalette.warmColor]
const position = (latitude: number, longitude: number, radius = RADIUS) => {
  const p = geographicCoordinateToUnitVector(latitude, longitude)
  return new THREE.Vector3(p.x, p.y, p.z).multiplyScalar(radius)
}
// Reuse the existing PSA symbol paths and gradients; omit the wordmark at this scale.
const logoSvg = logoSource.replace(/<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="116" viewBox="0 0 31.7625 28.8">')
  .replace(/<g id="PSA Wordmark">[\s\S]*?<\/g>/, '')
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error('Could not load globe geography or PSA logo.')); image.src = url })
}
export async function createGlobalSupport(host: HTMLElement, initial: GlobalSupportConfig, initiallyPaused: boolean, signal: AbortSignal, onViewChange?: (view: { longitude: number; latitude: number; roll: number }) => void) {
  // Load before allocating GPU resources so an interrupted selection cannot leak them.
  const [mask, logo] = await Promise.all([loadImage(NATURAL_EARTH_LAND_MASK_URL), loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSvg))])
  if (signal.aborted) return null
  let config = initial, paused = initiallyPaused, disposed = false, visible = true, inViewport = true, frame = 0, elapsed = 0, last = 0, rotation = 0
  let drag: { x: number; y: number; id: number } | null = null
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.append(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 40)
  camera.position.z = 10.36
  const tilt = new THREE.Group(), world = new THREE.Group(); scene.add(tilt); tilt.add(world)
  // Keep an invisible depth surface so rear-side dots and arcs stay occluded
  // while the globe's interior remains transparent over the website section.
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(RADIUS - .006, 96, 64), new THREE.MeshBasicMaterial({ colorWrite: false }))
  world.add(sphere)
  const mapCanvas = document.createElement('canvas'); mapCanvas.width = mask.width; mapCanvas.height = mask.height
  const mapContext = mapCanvas.getContext('2d', { willReadFrequently: true })!; mapContext.drawImage(mask, 0, 0)
  const pixels = mapContext.getImageData(0, 0, mask.width, mask.height).data
  const positions = new Float32Array(POINTS * 3), land = new Float32Array(POINTS)
  for (let i = 0; i < POINTS; i++) {
    const { latitude, longitude } = getFibonacciGeographicCoordinate(i, POINTS)
    position(latitude, longitude).toArray(positions, i * 3)
    const x = Math.min(mask.width - 1, Math.floor((longitude + 180) / 360 * mask.width))
    const y = Math.min(mask.height - 1, Math.floor((90 - latitude) / 180 * mask.height))
    land[i] = pixels[(y * mask.width + x) * 4] / 255
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.setAttribute('aLand', new THREE.BufferAttribute(land, 1))
  const dotsMaterial = new THREE.ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false, uniforms: { uSize: { value: config.dotSize }, uDpr: { value: renderer.getPixelRatio() }, uPrimary: { value: new THREE.Color(radialPalette.primaryColor) }, uSecondary: { value: new THREE.Color(radialPalette.secondaryColor) }, uAccent: { value: new THREE.Color(radialPalette.accentColor) }, uWarm: { value: new THREE.Color(radialPalette.warmColor) } } })
  world.add(new THREE.Points(geometry, dotsMaterial))
  const badgeCanvas = document.createElement('canvas'); badgeCanvas.width = badgeCanvas.height = 128
  const badge = badgeCanvas.getContext('2d')!; badge.shadowColor = 'rgba(0,20,60,.28)'; badge.shadowBlur = 12; badge.shadowOffsetY = 3
  badge.fillStyle = '#ffffff'; badge.beginPath(); badge.roundRect(11, 11, 106, 106, 31); badge.fill(); badge.shadowBlur = 0; badge.shadowOffsetY = 0
  badge.drawImage(logo, 31, 34, 66, 60)
  const badgeTexture = new THREE.CanvasTexture(badgeCanvas); badgeTexture.colorSpace = THREE.SRGBColorSpace
  const markers = new THREE.Group(), arcs = new THREE.Group(); world.add(markers, arcs)
  const markerMaterial = new THREE.SpriteMaterial({ map: badgeTexture, depthTest: true, depthWrite: false })
  const anchorGeometry = new THREE.SphereGeometry(.014, 10, 8), anchorMaterial = new THREE.MeshBasicMaterial({ color: '#40d4ff' })
  const markerSprites: { sprite: THREE.Sprite; surface: THREE.Vector3 }[] = []
  const packets: { mesh: THREE.Mesh; curve: THREE.Curve<THREE.Vector3>; offset: number }[] = []
  const packetGeometry = new THREE.SphereGeometry(.012, 8, 6), packetMaterial = new THREE.MeshBasicMaterial({ color: '#bfffff' })
  function clearGroup(group: THREE.Group) {
    group.traverse(object => { if (object instanceof THREE.Mesh || object instanceof THREE.Line) { if (![anchorGeometry, packetGeometry].includes(object.geometry)) object.geometry.dispose(); if (![anchorMaterial, packetMaterial].includes(object.material)) (object.material as THREE.Material).dispose() } })
    group.clear()
  }
  function rebuild() {
    clearGroup(markers); clearGroup(arcs); markerSprites.length = 0; packets.length = 0
    config.locations.forEach(location => {
      const surface = position(location.latitude, location.longitude)
      const sprite = new THREE.Sprite(markerMaterial); sprite.position.copy(surface.clone().multiplyScalar(1.022)); sprite.scale.setScalar(.145 * config.markerSize); sprite.name = location.id
      markers.add(sprite); markerSprites.push({ sprite, surface })
      const anchor = new THREE.Mesh(anchorGeometry, anchorMaterial); anchor.position.copy(surface.clone().multiplyScalar(1.004)); markers.add(anchor)
    })
    // Illustrative links between supplied anchors, not asserted support routes.
    const pairs = [[1, 6], [2, 4], [3, 10], [4, 19], [6, 7], [6, 9], [6, 15], [10, 14], [14, 18], [16, 20], [19, 21], [8, 22], [21, 23]]
    for (const [arcIndex, [i, j]] of pairs.entries()) {
      if (!config.locations[i] || !config.locations[j]) continue
      const a = config.locations[i], b = config.locations[j], start = position(a.latitude, a.longitude, 2.015), end = position(b.latitude, b.longitude, 2.015)
      const angle = start.angleTo(end), lift = .1 + angle * .32
      class Arc extends THREE.Curve<THREE.Vector3> { constructor() { super() } getPoint(t: number, target = new THREE.Vector3()) { const sine = Math.sin(angle); if (Math.abs(sine) < .001) return target.copy(start).lerp(end, t).normalize().multiplyScalar(2.015); return target.copy(start).multiplyScalar(Math.sin((1 - t) * angle) / sine).addScaledVector(end, Math.sin(t * angle) / sine).normalize().multiplyScalar(2.015 + Math.sin(Math.PI * t) * lift) } }
      const curve = new Arc(), geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(100))
      const material = new THREE.LineBasicMaterial({ color: brandColours[arcIndex % brandColours.length], transparent: true, opacity: config.arcOpacity, depthWrite: false })
      arcs.add(new THREE.Line(geometry, material))
      const mesh = new THREE.Mesh(packetGeometry, packetMaterial); arcs.add(mesh); packets.push({ mesh, curve, offset: (i * .173) % 1 })
    }
    arcs.visible = config.showArcs
  }
  rebuild()
  const temp = new THREE.Vector3(), normal = new THREE.Vector3(), view = new THREE.Vector3()
  function draw(time: number) {
    if (disposed) return
    const dt = last ? Math.min((time - last) / 1000, .06) : 0; last = time
    if (!paused && !reduce.matches && visible && !drag) { elapsed += dt; rotation += dt * config.rotationSpeed }
    tilt.rotation.set(config.latitude * Math.PI / 180, 0, config.roll ?? -.08, 'XZY')
    world.rotation.y = -(90 + config.longitude) * Math.PI / 180 - rotation
    scene.updateMatrixWorld(true)
    // Keep each badge attached to its geographic anchor and hide the far side.
    for (const { sprite, surface } of markerSprites) {
      temp.copy(surface).applyMatrix4(world.matrixWorld); normal.copy(temp).normalize(); view.copy(camera.position).sub(temp).normalize()
      sprite.visible = normal.dot(view) > .075
      if (!sprite.visible) continue
      sprite.position.copy(surface).multiplyScalar(1.025)
      sprite.scale.setScalar(.145 * config.markerSize)
    }
    for (const { mesh, curve, offset } of packets) mesh.position.copy(curve.getPoint((elapsed * .15 + offset) % 1))
    renderer.render(scene, camera)
    host.dataset.sceneTime = elapsed.toFixed(3); host.dataset.globeRotation = rotation.toFixed(4)
    if (!paused && !reduce.matches && visible) frame = requestAnimationFrame(draw)
  }
  function requestDraw() { cancelAnimationFrame(frame); last = 0; frame = requestAnimationFrame(draw) }
  function resize() { const w = Math.max(host.clientWidth, 1), h = Math.max(host.clientHeight, 1); renderer.setSize(w, h); camera.aspect = w / h; camera.position.z = camera.aspect < 1 ? 10.36 / camera.aspect : 10.36; camera.updateProjectionMatrix(); requestDraw() }
  const observer = new ResizeObserver(resize); observer.observe(host)
  const intersection = new IntersectionObserver(([entry]) => { inViewport = entry.isIntersecting; visible = inViewport && !document.hidden; if (visible) requestDraw(); else cancelAnimationFrame(frame) }); intersection.observe(host)
  const onVisibility = () => { visible = inViewport && !document.hidden; if (visible) requestDraw(); else cancelAnimationFrame(frame) }
  const dragOrientation = new THREE.Quaternion(), dragStep = new THREE.Quaternion(), dragEuler = new THREE.Euler(0, 0, 0, 'XZY')
  const xAxis = new THREE.Vector3(1, 0, 0), yAxis = new THREE.Vector3(0, 1, 0)
  const wrapDegrees = (value: number) => ((value + 180) % 360 + 360) % 360 - 180
  const onDown = (event: PointerEvent) => {
    if (drag || (event.pointerType === 'mouse' && event.button !== 0)) return
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId }
    host.setPointerCapture(event.pointerId); host.style.cursor = 'grabbing'
  }
  const onMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    drag.x = event.clientX; drag.y = event.clientY
    // Rotate around screen axes so the near surface follows the pointer, even after a previous tilt.
    tilt.rotation.set(config.latitude * Math.PI / 180, 0, config.roll ?? -.08, 'XZY')
    world.rotation.y = -(90 + config.longitude) * Math.PI / 180 - rotation
    dragOrientation.copy(tilt.quaternion).multiply(world.quaternion)
    dragOrientation.premultiply(dragStep.setFromAxisAngle(yAxis, dx * .006))
    dragOrientation.premultiply(dragStep.setFromAxisAngle(xAxis, dy * .006))
    dragEuler.setFromQuaternion(dragOrientation, 'XZY')
    config = { ...config, latitude: wrapDegrees(THREE.MathUtils.radToDeg(dragEuler.x)), longitude: wrapDegrees(-90 - THREE.MathUtils.radToDeg(dragEuler.y)), roll: dragEuler.z }
    rotation = 0
    requestDraw()
  }
  const onUp = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return
    drag = null; host.style.cursor = 'grab'
    onViewChange?.({ longitude: config.longitude, latitude: config.latitude, roll: config.roll ?? -.08 })
    requestDraw()
  }
  host.addEventListener('pointerdown', onDown); host.addEventListener('pointermove', onMove); host.addEventListener('pointerup', onUp); host.addEventListener('pointercancel', onUp); host.addEventListener('lostpointercapture', onUp)
  document.addEventListener('visibilitychange', onVisibility); reduce.addEventListener('change', requestDraw)
  resize(); host.dataset.ready = 'true'
  return {
    configure(next: GlobalSupportConfig, nextPaused: boolean) {
      const rebuildNeeded = JSON.stringify(next.locations) !== JSON.stringify(config.locations) || next.arcOpacity !== config.arcOpacity
      if (next.longitude !== config.longitude || next.latitude !== config.latitude) rotation = 0
      config = next; paused = nextPaused; dotsMaterial.uniforms.uSize.value = config.dotSize
      if (rebuildNeeded) rebuild(); arcs.visible = config.showArcs; requestDraw()
    },
    dispose() {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect()
      host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerup', onUp); host.removeEventListener('pointercancel', onUp); host.removeEventListener('lostpointercapture', onUp)
      document.removeEventListener('visibilitychange', onVisibility); reduce.removeEventListener('change', requestDraw)
      clearGroup(arcs); clearGroup(markers)
      geometry.dispose(); dotsMaterial.dispose(); sphere.geometry.dispose(); sphere.material.dispose()
      badgeTexture.dispose(); markerMaterial.dispose(); anchorGeometry.dispose(); anchorMaterial.dispose(); packetGeometry.dispose(); packetMaterial.dispose()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); delete host.dataset.ready
    },
  }
}
