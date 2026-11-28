import * as THREE from 'three'
import { createTerrainRevealField } from './createTerrainRevealField'
import { loadStaticMineReveal } from './loadStaticMineReveal'
import { createRidgeField } from './createRidgeField'
import gridVertex from './grid.vert.glsl?raw'
import gridFragment from './grid.frag.glsl?raw'
import surfaceVertex from './surface.vert.glsl?raw'
import surfaceFragment from './surface.frag.glsl?raw'
import { clamp, makeGrid, samplePath, signalPaths, smooth } from './geometry'
import { developmentHeight } from './developmentHeight'
import { retainTerrainStroke } from './terrainRevealMotion'
import type { PatternConfig } from './settings'

export type PatternFrame = 'pointer' | 'overview' | 'rest'
export type PatternRuntime = { configure(config: PatternConfig, frame: PatternFrame, paused: boolean): void; dispose(): void }
export function createPatternField(host: HTMLDivElement, initial: PatternConfig, initialFrame: PatternFrame, initialPaused: boolean): PatternRuntime {
  if (initial.variant === 'terrain-reveal') return createTerrainRevealField(host, initial, initialFrame, initialPaused)
  return createOtherPatternField(host, initial, initialFrame, initialPaused)
}
function createOtherPatternField(host: HTMLDivElement, initial: PatternConfig, initialFrame: PatternFrame, initialPaused: boolean): PatternRuntime {
  if (initial.variant === 'quiet-grid-ridges') return createRidgeField(host, initial, initialFrame, initialPaused)
  let config = initial, view = initialFrame, paused = initialPaused
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0xffffff, 0); renderer.domElement.setAttribute('aria-hidden', 'true'); host.append(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-12, 12, 7.1, -7.1, .1, 120)
  // Exact isometric projection: camera and target differ equally on each axis.
  camera.position.set(22, 22.6, 22); camera.lookAt(0, .6, 0); camera.updateMatrixWorld()
  const { datum, indices, edges, count } = makeGrid(initial.density)
  const vertices = datum.slice(), heights = new Float32Array(count), velocity = new Float32Array(count), reveal = new Float32Array(count)
  const retained = new Float32Array(count)
  const relief = Float32Array.from({ length: count }, (_, i) => developmentHeight(datum[i * 3], datum[i * 3 + 2]))
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(vertices, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('reveal', new THREE.BufferAttribute(reveal, 1).setUsage(THREE.DynamicDrawUsage)); geometry.setIndex(indices)
  const faceMaterial = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(config.surfaceColor).lerp(new THREE.Color(config.lineColor), .055) } }, transparent: true, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, depthWrite: true,
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
  })
  const surface = new THREE.Mesh(geometry, faceMaterial); surface.visible = config.variant === 'terrain-reveal'; scene.add(surface)
  const wirePositions = new Float32Array(edges.length * 3), wireColors = new Float32Array(edges.length * 3), alpha = new Float32Array(edges.length)
  const wireGeometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(wirePositions, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('color', new THREE.BufferAttribute(wireColors, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage))
  const wireMaterial = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: gridVertex, fragmentShader: gridFragment })
  const wire = new THREE.LineSegments(wireGeometry, wireMaterial); wire.frustumCulled = false; scene.add(wire)
  function lineLayer(capacity: number, opacity: number) {
    const positions = new Float32Array(capacity * 3), geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage))
    geo.setDrawRange(0, 0)
    const material = new THREE.LineBasicMaterial({ color: config.accentColor, transparent: true, opacity, depthWrite: false })
    const object = new THREE.LineSegments(geo, material); object.frustumCulled = false; scene.add(object)
    return { positions, geo, material, object, count: 0 }
  }
  const minor = lineLayer(72000, .6), major = lineLayer(72000, .95), route = lineLayer(1800, .85)
  const nodeGeo = new THREE.SphereGeometry(.055, 8, 6), nodeMaterial = new THREE.MeshBasicMaterial({ color: config.accentColor })
  const beads = new THREE.InstancedMesh(nodeGeo, nodeMaterial, 28); beads.visible = config.variant === 'signal-routes'; beads.frustumCulled = false; scene.add(beads)
  const tileGeo = new THREE.BoxGeometry(1.05, 1, 1.05), tileEdges = new THREE.EdgesGeometry(tileGeo)
  const tileFill = new THREE.MeshLambertMaterial({ color: new THREE.Color(config.surfaceColor).lerp(new THREE.Color(config.lineColor), .09) })
  const daylight = new THREE.DirectionalLight(0xffffff, 1.5); daylight.position.set(-3, 8, 5); scene.add(new THREE.AmbientLight(0xffffff, 2), daylight)
  const tileLine = new THREE.LineBasicMaterial({ color: config.lineColor, transparent: true, opacity: .55 })
  const tiles: { root: THREE.Group; x: number; z: number; height: number }[] = []
  if (config.variant === 'product-plinth') for (let z = -2; z <= 2; z++) for (let x = -3; x <= 3; x++) {
    const root = new THREE.Group(); root.add(new THREE.Mesh(tileGeo, tileFill), new THREE.LineSegments(tileEdges, tileLine)); scene.add(root)
    tiles.push({ root, x: x * 1.2, z: z * 1.2, height: .1 })
  }
  const routeSamples = signalPaths.map(path => path.slice(1).flatMap((point, i) => Array.from({ length: 24 }, (_, j) => { const a = path[i], t = j / 24, u = (j + 1) / 24; return [a[0] + (point[0] - a[0]) * t, a[1] + (point[1] - a[1]) * t, a[0] + (point[0] - a[0]) * u, a[1] + (point[1] - a[1]) * u] })))
  const matrix = new THREE.Matrix4(), colour = new THREE.Color(), blue = new THREE.Color(config.lineColor), accent = new THREE.Color(config.accentColor)
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), hit = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const nx = initial.density + 1, nz = count / nx
  const revealPixels = new Uint8Array(count * 4)
  const revealTexture = new THREE.DataTexture(revealPixels, nx, nz, THREE.RGBAFormat)
  revealTexture.minFilter = revealTexture.magFilter = THREE.LinearFilter
  const revealBounds = new THREE.Vector4(datum[0], datum[2], datum[(nx - 1) * 3] - datum[0], datum[(count - 1) * 3 + 2] - datum[2])
  let mineAsset: Awaited<ReturnType<typeof loadStaticMineReveal>>
  let mineDatum = 0
  const updateMineScale = () => {
    if (!mineAsset) return
    mineAsset.root.scale.set(1 / 38, config.elevation / 38, 1 / 38)
    mineAsset.root.position.y = (-mineDatum / 38 + .05) * config.elevation
  }
  if (initial.variant === 'terrain-reveal') {
    surface.visible = false
    loadStaticMineReveal(host, () => !stopped).then(asset => {
      if (!asset) return
      if (stopped) { asset.dispose(); return }
      mineAsset = asset
      const samples = Array.from({length:count}, (_,i) => asset.contains(datum[i*3]*38, datum[i*3+2]*38) ? asset.heightAt(datum[i*3]*38, datum[i*3+2]*38) : null)
      mineDatum = Math.min(...samples.filter((h): h is number => h !== null))
      samples.forEach((h,i) => { relief[i] = h === null ? 0 : (h-mineDatum)/38 + .05 })
      updateMineScale()
      const patched = new Set<THREE.Material>()
      asset.root.traverse(object => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (patched.has(material)) continue
          patched.add(material)
          const compile = material.onBeforeCompile.bind(material), cache = material.customProgramCacheKey.bind(material)
          material.onBeforeCompile = (shader: Parameters<THREE.Material['onBeforeCompile']>[0], renderer: THREE.WebGLRenderer) => {
            compile(shader, renderer)
            shader.uniforms.terrainRevealMap = { value: revealTexture }
            shader.uniforms.terrainRevealBounds = { value: revealBounds }
            const declarations = 'uniform sampler2D terrainRevealMap; uniform vec4 terrainRevealBounds; varying vec2 vTerrainRevealUv;\n'
            shader.vertexShader = declarations + shader.vertexShader.replace('#include <project_vertex>', `
              vec4 terrainWorld = modelMatrix * vec4(transformed, 1.0);
              vTerrainRevealUv = (terrainWorld.xz - terrainRevealBounds.xy) / terrainRevealBounds.zw;
              float terrainAmount = texture2D(terrainRevealMap, vTerrainRevealUv).r;
              terrainWorld.y *= terrainAmount;
              gl_Position = projectionMatrix * viewMatrix * terrainWorld;
            `)
            shader.fragmentShader = declarations + shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `void main() {
              if (any(lessThan(vTerrainRevealUv, vec2(0.0))) || any(greaterThan(vTerrainRevealUv, vec2(1.0))) || texture2D(terrainRevealMap, vTerrainRevealUv).r < .025) discard;
            `)
          }
          material.customProgramCacheKey = () => cache() + ':shared-terrain-reveal'
          material.needsUpdate = true
        }
      })
      scene.add(asset.root)
      host.dataset.mineSource = 'native-development-geometry'
      host.dataset.revealMode = 'shared-3d-terrain'
      host.dataset.mineMeshes = String(asset.root.children.length)
      first = true; dirty = true; wake()
    }).catch(error => { if (!stopped) { host.dataset.sceneError = String(error); console.error(error) } })
  }
  let hover = false, down = false, px = -1.2, pz = -.4, activity = 0, stopped = false, visible = true, raf = 0, last = 0, time = 0, first = true, dirty = true
  let strokeStart: { x: number; z: number } | null = null
  let contourSegments = 0, maxHeight = 0
  function contours() {
    minor.count = major.count = 0
    const interval = .24, hits = new Float32Array(6)
    for (let t = 0; t < indices.length; t += 3) {
      const a0 = indices[t], b0 = indices[t + 1], c0 = indices[t + 2]
      const low = Math.min(heights[a0], heights[b0], heights[c0]), high = Math.max(heights[a0], heights[b0], heights[c0])
      if (high < interval || high - low < 1e-7) continue
      for (let level = Math.max(1, Math.ceil((low + 1e-7) / interval)); level <= Math.floor((high - 1e-7) / interval); level++) {
        const y = level * interval; let n = 0
        for (let e = 0; e < 3; e++) {
          const a = e === 0 ? a0 : e === 1 ? b0 : c0, b = e === 0 ? b0 : e === 1 ? c0 : a0, ha = heights[a], hb = heights[b]
          if ((ha < y && hb >= y) || (hb < y && ha >= y)) { const f = (y - ha) / (hb - ha); hits.set([datum[a * 3] + (datum[b * 3] - datum[a * 3]) * f, y + .025, datum[a * 3 + 2] + (datum[b * 3 + 2] - datum[a * 3 + 2]) * f], n * 3); n++ }
        }
        const layer = level % 4 === 0 ? major : minor
        if (n === 2 && layer.count + 2 <= layer.positions.length / 3) { layer.positions.set(hits, layer.count * 3); layer.count += 2 }
      }
    }
    for (const layer of [minor, major]) { layer.geo.attributes.position.needsUpdate = true; layer.geo.setDrawRange(0, layer.count) }
    contourSegments = (minor.count + major.count) / 2
  }
  function write(dt: number, snap: boolean) {
    const staticView = reduced.matches || view === 'overview', rest = view === 'rest'
    const hx = staticView ? -1.2 : px, hz = staticView ? -.4 : pz
    const active = rest ? 0 : staticView ? 1 : activity
    const steps = Math.max(1, Math.ceil(dt / (1 / 120))), step = dt / steps
    let unsettled = false; maxHeight = 0
    for (let i = 0; i < count; i++) {
      const k = i * 3, x = datum[k], z = datum[k + 2], d = Math.hypot(x - hx, z - hz)
      const localMask = Math.max(config.reveal, (1 - smooth(config.radius * .34, config.radius + (down ? .5 : 0), d)) * active)
      if (!rest && !reduced.matches) retained[i] = Math.max(retained[i], localMask)
      // Reduced motion shows the complete terrain once, independent of the pointer trail.
      const mask = config.variant === 'terrain-reveal' ? rest ? 0 : reduced.matches ? 1 : Math.max(config.reveal, retained[i]) : localMask
      if (config.variant === 'terrain-reveal') {
        // One spring drives height, surface fill and grid emphasis together, even on flat ground.
        if (snap) { reveal[i] = mask; velocity[i] = 0 }
        else for (let s = 0; s < steps; s++) { velocity[i] += ((mask - reveal[i]) * 110 - velocity[i] * 22) * step; reveal[i] = clamp(reveal[i] + velocity[i] * step) }
        if (Math.abs(mask - reveal[i]) > .0001 || Math.abs(velocity[i]) > .001) unsettled = true
        else { reveal[i] = mask; velocity[i] = 0 }
        heights[i] = relief[i] * config.elevation * reveal[i]
      } else reveal[i] = localMask
      vertices[k + 1] = heights[i]; maxHeight = Math.max(maxHeight, heights[i])
    }
    for (let e = 0; e < edges.length; e++) {
      const i = edges[e], k = i * 3, out = e * 3, x = datum[k], z = datum[k + 2]
      wirePositions.set([x, heights[i] + .012, z], out)
      let opacity = config.lineOpacity * (.6 + reveal[i] * 1.4)
      if (config.variant === 'quiet-grid') {
        const sx = (x - z) / Math.SQRT2, sy = -(x + z) / Math.sqrt(6)
        // Leave a broad quiet area for copy or a form; retain structure around it.
        const space = smooth(2, 5, Math.hypot((sx + 3.2) * .8, sy * 1.5))
        opacity *= space * (.4 + .6 * smooth(-3, 5, sx))
      }
      alpha[e] = clamp(opacity * (1 - smooth(8.1, 9, Math.abs(x))) * (1 - smooth(5.2, 6, Math.abs(z))))
      colour.copy(blue).lerp(accent, clamp(heights[i] / 3.3) * .65); colour.toArray(wireColors, out)
    }
    for (const attr of Object.values(wireGeometry.attributes)) attr.needsUpdate = true
    geometry.attributes.position.needsUpdate = true; geometry.attributes.reveal.needsUpdate = true
    if (config.variant === 'terrain-reveal') {
      for (let i=0;i<count;i++) { const v=Math.round(reveal[i]*255); revealPixels.set([v,v,v,255],i*4) }
      revealTexture.needsUpdate = true
    }
    if (config.variant === 'terrain-reveal') contours()
    route.count = 0
    if (config.variant === 'signal-routes') {
      const lift = (x: number, z: number) => Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / config.radius ** 2) * active * config.elevation
      signalPaths.forEach((path, lane) => {
        for (const [x, z, xx, zz] of routeSamples[lane]) { route.positions.set([x, .08 + lift(x, z), z, xx, .08 + lift(xx, zz), zz], route.count * 3); route.count += 2 }
        for (let n = 0; n < 7; n++) { const t = ((n / 7 + lane * .13 + time * .045 * config.speed) % 1), [x, z] = samplePath(path, t); matrix.makeTranslation(x, .12 + lift(x, z), z); beads.setMatrixAt(lane * 7 + n, matrix) }
      }); beads.instanceMatrix.needsUpdate = true
    }
    route.geo.attributes.position.needsUpdate = true; route.geo.setDrawRange(0, route.count)
    for (const tile of tiles) {
      const d = Math.hypot(tile.x - hx, tile.z - hz), plateau = 1 - smooth(1.3, 4.8, Math.hypot(tile.x * .75, tile.z))
      const target = .12 + config.elevation * (plateau * 1.1 + Math.exp(-d * d / (config.radius * config.radius * .3)) * active * .7)
      if (snap) tile.height = target
      else tile.height += (target - tile.height) * (1 - Math.exp(-dt * 12))
      if (Math.abs(target - tile.height) > .0001) unsettled = true
      tile.root.position.set(tile.x, tile.height / 2, tile.z); tile.root.scale.y = tile.height
    }
    host.dataset.maxHeight = maxHeight.toFixed(4); host.dataset.contourSegments = String(contourSegments)
    host.dataset.activity = active.toFixed(3); host.dataset.sceneTime = time.toFixed(4)
    return unsettled
  }
  function tick(now: number) {
    raf = 0
    if (stopped || !visible || document.hidden) return
    const dt = Math.min(.04, last ? (now - last) / 1000 : 1 / 60); last = now
    const fixed = reduced.matches || view !== 'pointer'
    if (!paused && !reduced.matches) time += dt
    const target = hover && !paused ? 1 : 0
    if (!paused) {
      activity += (target - activity) * (1 - Math.exp(-dt * 12))
      if (Math.abs(target - activity) < .0001) activity = target
    }
    const unsettled = paused && !first && !dirty ? false : write(dt, first || fixed || paused)
    first = false; dirty = false; renderer.render(scene, camera); host.dataset.ready = String(config.variant !== 'terrain-reveal' || Boolean(mineAsset))
    // A stationary hover is a held state. Only unsettled motion and flowing routes need another frame.
    if (!paused && !reduced.matches && (!fixed && (unsettled || activity !== target) || config.variant === 'signal-routes' && view !== 'rest')) wake()
  }
  function wake() { if (!raf && !stopped && visible && !document.hidden) raf = requestAnimationFrame(tick) }
  function resize() {
    strokeStart = null
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight), aspect = width / height
    const vertical = Math.max(6.5, 11 / aspect) / config.zoom
    camera.left = -vertical * aspect; camera.right = vertical * aspect; camera.top = vertical; camera.bottom = -vertical
    camera.setViewOffset(width, height, -config.offsetX / 100 * width, -config.offsetY / 100 * height, width, height)
    camera.updateProjectionMatrix(); renderer.setSize(width, height); wake()
  }
  function move(event: PointerEvent) {
    if (reduced.matches || paused || view !== 'pointer') return
    const rect = host.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    if (raycaster.ray.intersectPlane(plane, hit)) {
      px = hit.x; pz = hit.z; hover = Math.abs(px) <= 9 && Math.abs(pz) <= 6
      if (config.variant === 'terrain-reveal' && (hover || strokeStart)) {
        const start = strokeStart ?? hit
        retainTerrainStroke(datum, retained, start.x, start.z, px, pz, config.radius, down)
      }
      strokeStart = hover ? { x: px, z: pz } : null
      wake()
    }
  }
  function leave() { if (!down) { hover = false; strokeStart = null; wake() } }
  function press(event: PointerEvent) { if (event.button !== 0 || reduced.matches || paused || view !== 'pointer') return; down = true; move(event); host.setPointerCapture(event.pointerId) }
  function release(event: PointerEvent) { down = false; if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId); if (event.pointerType !== 'mouse' || event.type === 'pointercancel') { hover = false; strokeStart = null }; wake() }
  function lostCapture() { if (down) { down = false; hover = false; strokeStart = null; wake() } }
  function motionChange() { strokeStart = null; first = true; last = 0; wake() }
  function visibilityChange() { strokeStart = null; last = 0; if (document.hidden) { cancelAnimationFrame(raf); raf = 0 } else wake() }
  const observer = new ResizeObserver(resize); observer.observe(host)
  const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; strokeStart = null; last = 0; if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0 } }); intersection.observe(host)
  host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave); host.addEventListener('pointerdown', press); host.addEventListener('pointerup', release); host.addEventListener('pointercancel', release); host.addEventListener('lostpointercapture', lostCapture)
  reduced.addEventListener('change', motionChange); document.addEventListener('visibilitychange', visibilityChange)
  resize()
  return {
    configure(next: PatternConfig, frame: PatternFrame, stop: boolean) {
      dirty = dirty || config !== next || view !== frame
      config = next; view = frame; const wasPaused = paused; paused = stop
      blue.set(config.lineColor); accent.set(config.accentColor); faceMaterial.uniforms.tint.value.set(config.surfaceColor).lerp(blue, .055)
      minor.material.color.copy(blue); major.material.color.copy(accent); route.material.color.copy(blue); nodeMaterial.color.copy(accent); tileFill.color.set(config.surfaceColor).lerp(blue, .09); tileLine.color.copy(blue)
      if (wasPaused !== paused) last = 0
      updateMineScale(); resize()
    },
    dispose() {
      stopped = true; cancelAnimationFrame(raf); observer.disconnect(); intersection.disconnect()
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); host.removeEventListener('pointerdown', press); host.removeEventListener('pointerup', release); host.removeEventListener('pointercancel', release); host.removeEventListener('lostpointercapture', lostCapture)
      reduced.removeEventListener('change', motionChange); document.removeEventListener('visibilitychange', visibilityChange)
      mineAsset?.root.removeFromParent(); mineAsset?.dispose(); revealTexture.dispose()
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>()
      scene.traverse(object => { if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) { geometries.add(object.geometry); for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material); if (object instanceof THREE.InstancedMesh) object.dispose() } })
      // Tile resources are shared and can be unused by a variant.
      geometries.add(tileGeo); geometries.add(tileEdges); materials.add(tileFill); materials.add(tileLine)
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
