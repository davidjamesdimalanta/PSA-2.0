import * as THREE from 'three'
import { isRadialPatternId, isPairedRadialId, isIsometricRadialId, isGridPulseId, gridPulseIds, gridCursorDefaults, type BrandPatternConfig } from './settings'
import vertexShader from './field.vert.glsl?raw'
import fragmentShader from './field.frag.glsl?raw'
import thermalVertex from './thermal.vert.glsl?raw'
import thermalFragment from './thermal.frag.glsl?raw'
import radialFragment from './radial.frag.glsl?raw'
import gridPulseFragment from './grid-pulse.frag.glsl?raw'

/** All studies share scheduling, colour updates and a bounded GPU lifecycle. */
export function createBrandPattern(host: HTMLElement, initial: BrandPatternConfig, initiallyPaused = false) {
  let config = initial, paused = initiallyPaused, disposed = false, visible = true, frame = 0, time = 0, last = 0, draws = 0
  const radial = isRadialPatternId(config.variant), paired = isPairedRadialId(config.variant)
  const gridPulse = isGridPulseId(config.variant) ? gridPulseIds.indexOf(config.variant) : -1
  const interactiveGrid = isIsometricRadialId(config.variant)
  const pointerSurface = interactiveGrid ? host.closest<HTMLElement>('.pattern-section') ?? host : host
  let gridHover = false, gridActivity = 0
  const gridCursor = new THREE.Vector2(), gridTarget = new THREE.Vector2()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(config.surfaceColor)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'
  host.append(renderer.domElement)
  const scene = new THREE.Scene(), group = new THREE.Group()
  const camera = new THREE.OrthographicCamera(-9, 9, 6, -6, .1, 100)
  camera.position.set(12, 9, 16); camera.lookAt(0, 0, 0)
  scene.add(group)
  const pointer = new THREE.Vector2(10, 10)
  const uniforms = {
    uCornerEnabled: { value: config.variant === 'radial-isometric-corner' ? 1 : 0 },
    uCorner: { value: new THREE.Vector2(config.corner?.endsWith('left') ? 0 : 1, config.corner?.startsWith('top') ? 1 : 0) },
    uGridPulseMode: { value: gridPulse },
    uGridCursor: { value: gridCursor }, uGridActivity: { value: 0 },
    uGridCursorRadius: { value: config.cursorRadius ?? gridCursorDefaults.cursorRadius },
    uGridCursorStrength: { value: config.cursorStrength ?? gridCursorDefaults.cursorStrength },
    uGridCursorColor: { value: new THREE.Color(config.cursorColor ?? gridCursorDefaults.cursorColor) },
    uGridEnabled: { value: isIsometricRadialId(config.variant) ? 1 : 0 },
    uGridColor: { value: new THREE.Color(config.gridColor ?? '#EDF1F4') },
    uGridOpacity: { value: config.gridOpacity ?? 0 }, uGridSpacing: { value: config.gridSpacing ?? 64 }, uGridWidth: { value: config.gridWidth ?? 1 },
    uRadius: { value: config.radius ?? 1.5 }, uSoftness: { value: config.softness ?? .9 },
    uGrain: { value: config.grain ?? .13 }, uGrainScale: { value: config.grainScale ?? 1 },
    uPaired: { value: isPairedRadialId(config.variant) ? 1 : 0 },
    uWhiteSpectrum: { value: config.backgroundMode === 'white-spectrum' ? 1 : 0 },
    uSpectrum: { value: config.variant === 'radial-spectrum' ? 1 : 0 },
    uTime: { value: 0 }, uIntensity: { value: config.intensity }, uSpread: { value: config.spread },
    uPointSize: { value: config.pointSize }, uDpr: { value: renderer.getPixelRatio() },
    uPointer: { value: pointer }, uPrimary: { value: new THREE.Color(config.primaryColor) },
    uSecondary: { value: new THREE.Color(config.secondaryColor) }, uAccent: { value: new THREE.Color(config.accentColor) },
    uWarm: { value: new THREE.Color(config.warmColor) }, uSurface: { value: new THREE.Color(config.surfaceColor) },
    uPoints: { value: config.variant === 'signal-bloom' ? 1 : 0 }, uResolution: { value: new THREE.Vector2(1200, 800) },
    uZoom: { value: config.zoom }, uRotation: { value: config.rotation * Math.PI / 180 },
    uOffset: { value: new THREE.Vector2(config.offsetX / 100, config.offsetY / 100) }, uDensity: { value: config.density },
  }
  const resources: { dispose(): void }[] = []
  const blocks: { mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>; edge: THREE.LineSegments; x: number; z: number; height: number; band: number }[] = []
  if (gridPulse >= 0 || radial || config.variant === 'thermal-fold') {
    const geometry = new THREE.PlaneGeometry(2, 2)
    const material = new THREE.ShaderMaterial({ vertexShader: thermalVertex, fragmentShader: gridPulse >= 0 ? gridPulseFragment : radial ? radialFragment : thermalFragment, uniforms, depthTest: false, depthWrite: false })
    resources.push(geometry, material); scene.add(new THREE.Mesh(geometry, material))
  } else if (config.variant === 'measured-assembly') {
    // A square annulus built from one repeated, edged unit, with a readable central opening.
    const n = Math.round(config.density / 6) + 4, step = 8.4 / n
    const geometry = new THREE.BoxGeometry(step * .91, 1, step * .91), edgeGeometry = new THREE.EdgesGeometry(geometry)
    resources.push(geometry, edgeGeometry)
    const edgeMaterial = new THREE.LineBasicMaterial({ color: config.surfaceColor, transparent: true, opacity: .64 })
    resources.push(edgeMaterial)
    for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) {
      const px = (x - (n - 1) / 2) * step, pz = (z - (n - 1) / 2) * step
      const radius = Math.max(Math.abs(px), Math.abs(pz))
      if (radius < 1.45 || radius > 4.2) continue
      const band = (Math.atan2(pz, px) / Math.PI + 1) / 2
      const height = .5 + (1. - Math.abs(radius - 2.8) / 2.8) * 2.2 + .35 * Math.sin(band * Math.PI * 8.)
      const colour = new THREE.Color(config.primaryColor).lerp(new THREE.Color(config.accentColor), band)
      const material = new THREE.MeshBasicMaterial({ color: colour }); resources.push(material)
      const mesh = new THREE.Mesh(geometry, material), edge = new THREE.LineSegments(edgeGeometry, edgeMaterial)
      group.add(mesh, edge); blocks.push({ mesh, edge, x: px, z: pz, height, band })
    }
  } else {
    const positions: number[] = [], bands: number[] = []
    if (config.variant === 'contour-current') {
      const count = config.density, samples = 170
      const point = (u: number, v: number) => {
        const x = u * 14 - 7, z = v * 6.5 - 3.25
        const peak = 2.7 * Math.exp(-((x + 1.7) ** 2 / 6 + (z - .35) ** 2 / 3.8))
        const second = 1.8 * Math.exp(-((x - 3) ** 2 / 4.5 + (z + .5) ** 2 / 2.2))
        return [x, peak + second + .28 * Math.sin(x * .9 + z * .7) - .9, z]
      }
      for (let row = 0; row < count; row++) for (let j = 0; j < samples - 1; j++) {
        for (const k of [j, j + 1]) { const u = k / (samples - 1), v = row / (count - 1); positions.push(...point(u, v)); bands.push(.12 + v * .82) }
      }
    } else {
      // A swept toroidal ribbon with three soft lobes: points remain on one coherent surface.
      const around = config.density * 4, across = Math.round(config.density * .7)
      for (let i = 0; i < around; i++) for (let j = 0; j < across; j++) {
        const u = i / around * Math.PI * 2, v = j / (across - 1) * Math.PI * 2
        const r = 3.1 + .5 * Math.cos(3 * u), tube = .68 + .15 * Math.sin(3 * u)
        const x = (r + tube * Math.cos(v)) * Math.cos(u), z = (r + tube * Math.cos(v)) * Math.sin(u)
        const y = tube * Math.sin(v) + .75 * Math.sin(3 * u)
        positions.push(x, y, z); bands.push((Math.sin(u + v * .4) + 1) / 2)
      }
      camera.position.set(8, 14, 15); camera.lookAt(0, 0, 0)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('aBand', new THREE.Float32BufferAttribute(bands, 1))
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false })
    resources.push(geometry, material)
    group.add(config.variant === 'signal-bloom' ? new THREE.Points(geometry, material) : new THREE.LineSegments(geometry, material))
  }
  function draw() {
    uniforms.uTime.value = time
    uniforms.uGridActivity.value = gridActivity
    if (interactiveGrid) host.dataset.gridActivity = gridActivity.toFixed(4)
    group.rotation.y = config.rotation * Math.PI / 180 + (config.variant === 'signal-bloom' ? time * .045 : 0)
    const progress = reduced.matches ? 1 : Math.min(1, time / 1.8)
    const assembled = 1 - Math.pow(1 - progress, 3)
    group.scale.setScalar(config.zoom * (config.variant === 'measured-assembly' ? .8 + .2 * assembled : 1))
    group.position.set(config.offsetX / 10, config.offsetY / 10, 0)
    for (const block of blocks) {
      const scatter = (1 - assembled) * .22
      const lift = config.spread * (1.5 + Math.sin(block.band * 17.) * .6)
      const h = block.height * config.intensity + Math.sin(time * .6 + block.band * 10.) * .12
      block.mesh.position.set(block.x * (1 + config.spread * .5 + scatter), h / 2 - 1 + lift + scatter * Math.sin(block.band * 23.), block.z * (1 + config.spread * .5 + scatter))
      block.mesh.scale.set(1, Math.max(.1, h), 1)
      block.edge.position.copy(block.mesh.position); block.edge.scale.copy(block.mesh.scale)
      const colour = block.band > .9 ? config.warmColor : block.band < .22 ? config.secondaryColor : config.primaryColor
      block.mesh.material.color.set(colour).lerp(uniforms.uAccent.value, block.band > .9 ? 0 : block.band * .7)
    }
    renderer.render(scene, camera)
    host.dataset.ready = 'true'; host.dataset.draws = String(++draws); host.dataset.time = time.toFixed(4)
  }
  function playbackSpeed() { return paired ? config.driftSpeed ?? 1 : config.speed }
  function cursorTarget() { return gridHover && (config.cursorStrength ?? gridCursorDefaults.cursorStrength) > 0 ? 1 : 0 }
  function cursorUnsettled() { return interactiveGrid && (gridActivity !== cursorTarget() || (gridHover && gridCursor.distanceToSquared(gridTarget) > 1e-8)) }
  function canPlay() {
    return !disposed && visible && !document.hidden && !paused && !reduced.matches
      && (((!radial || paired) && playbackSpeed() > 0) || cursorUnsettled())
  }
  function updateCursor(dt: number) {
    if (!interactiveGrid) return
    const target = cursorTarget()
    gridActivity += (target - gridActivity) * (1 - Math.exp(-dt * 12))
    if (Math.abs(target - gridActivity) < .0001) gridActivity = target
    gridCursor.lerp(gridTarget, 1 - Math.exp(-dt * 18))
    if (gridCursor.distanceToSquared(gridTarget) < 1e-8) gridCursor.copy(gridTarget)
  }
  function tick(now: number) {
    frame = 0
    if (!canPlay()) { last = 0; return }
    // Cap motion work at 30 fps. Cursor damping uses real time, independently of gradient speed.
    if (!last || now - last >= 1000 / 30) {
      const dt = last ? Math.min((now - last) / 1000, .1) : 1 / 60
      if (last) time += dt * playbackSpeed()
      updateCursor(dt); last = now; draw()
    }
    if (canPlay()) frame = requestAnimationFrame(tick)
    else last = 0
  }
  function schedule() { if (canPlay() && !frame) frame = requestAnimationFrame(tick) }
  function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; last = 0 }
  function refresh() { stop(); draw(); schedule() }
  function resize() {
    const { width, height } = host.getBoundingClientRect()
    if (!width || !height) return
    renderer.setSize(width, height, false); uniforms.uResolution.value.set(width, height)
    const aspect = width / height, halfHeight = aspect < 1 ? 6.5 / aspect : 5.6
    camera.left = -halfHeight * aspect; camera.right = halfHeight * aspect; camera.top = halfHeight; camera.bottom = -halfHeight; camera.updateProjectionMatrix()
    draw()
  }
  function move(event: PointerEvent) {
    if (paused || reduced.matches || !visible || document.hidden) return
    if (gridPulse >= 0 || (radial && !interactiveGrid)) return
    const rect = host.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width * 2 - 1, y = 1 - (event.clientY - rect.top) / rect.height * 2
    if (interactiveGrid) {
      gridTarget.set(x, y)
      if (gridActivity === 0) gridCursor.copy(gridTarget)
      gridHover = true; schedule(); return
    }
    pointer.set(x, y)
    if (!canPlay()) draw()
  }
  function leave() {
    if (interactiveGrid) { gridHover = false; schedule(); return }
    if (radial || gridPulse >= 0) return
    pointer.set(10, 10); if (!paused && !reduced.matches) draw()
  }
  function release(event: PointerEvent) { if (event.pointerType !== 'mouse' || event.type === 'pointercancel') leave() }
  function visibility() {
    if (document.hidden) { gridHover = false; gridActivity = 0; stop() }
    else { draw(); schedule() }
  }
  function motion() { time = 0; pointer.set(10, 10); gridHover = false; gridActivity = 0; refresh() }
  const resizeObserver = new ResizeObserver(resize)
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) { draw(); schedule() } else { gridHover = false; gridActivity = 0; stop() } })
  resizeObserver.observe(host); observer.observe(host)
  pointerSurface.addEventListener('pointermove', move); pointerSurface.addEventListener('pointerleave', leave)
  if (interactiveGrid) { pointerSurface.addEventListener('pointerdown', move); pointerSurface.addEventListener('pointerup', release); pointerSurface.addEventListener('pointercancel', release) }
  document.addEventListener('visibilitychange', visibility); reduced.addEventListener('change', motion)
  resize(); schedule()
  return {
    configure(next: BrandPatternConfig, nextPaused: boolean) {
      config = next; paused = nextPaused
      renderer.setClearColor(config.surfaceColor)
      uniforms.uCorner.value.set(config.corner?.endsWith('left') ? 0 : 1, config.corner?.startsWith('top') ? 1 : 0)
      uniforms.uWhiteSpectrum.value = config.backgroundMode === 'white-spectrum' ? 1 : 0;
      uniforms.uPrimary.value.set(config.primaryColor); uniforms.uSecondary.value.set(config.secondaryColor); uniforms.uAccent.value.set(config.accentColor); uniforms.uWarm.value.set(config.warmColor); uniforms.uSurface.value.set(config.surfaceColor)
      uniforms.uIntensity.value = config.intensity; uniforms.uSpread.value = config.spread; uniforms.uPointSize.value = config.pointSize
      uniforms.uZoom.value = config.zoom; uniforms.uRotation.value = config.rotation * Math.PI / 180; uniforms.uOffset.value.set(config.offsetX / 100, config.offsetY / 100)
      uniforms.uRadius.value = config.radius ?? 1.5; uniforms.uSoftness.value = config.softness ?? .9
      uniforms.uGrain.value = config.grain ?? .13; uniforms.uGrainScale.value = config.grainScale ?? 1
      uniforms.uGridColor.value.set(config.gridColor ?? '#EDF1F4')
      uniforms.uGridOpacity.value = config.gridOpacity ?? 0; uniforms.uGridSpacing.value = config.gridSpacing ?? 64; uniforms.uGridWidth.value = config.gridWidth ?? 1
      uniforms.uGridCursorRadius.value = config.cursorRadius ?? gridCursorDefaults.cursorRadius
      uniforms.uGridCursorStrength.value = config.cursorStrength ?? gridCursorDefaults.cursorStrength
      uniforms.uGridCursorColor.value.set(config.cursorColor ?? gridCursorDefaults.cursorColor)
      refresh()
    },
    dispose() {
      disposed = true; stop(); resizeObserver.disconnect(); observer.disconnect()
      pointerSurface.removeEventListener('pointermove', move); pointerSurface.removeEventListener('pointerleave', leave)
      if (interactiveGrid) { pointerSurface.removeEventListener('pointerdown', move); pointerSurface.removeEventListener('pointerup', release); pointerSurface.removeEventListener('pointercancel', release) }
      document.removeEventListener('visibilitychange', visibility); reduced.removeEventListener('change', motion)
      for (const resource of resources) resource.dispose()
      scene.clear(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
      delete host.dataset.ready
    },
  }
}
