import * as THREE from 'three'
import { createModel, modelSpecs } from '../mine-site/models'
import { createMineMaterials } from '../core/mineSiteMaterials'
import { applyFigmaModelPaint } from '../mine-site/figmaMaterials'
import { applyReadableOutlines } from '../mine-site/readableOutlines'
import type { ArtefactOverrides } from '../mine-site/artefactSettings'
import { articulate } from './articulation'
import { annotationAt, loopPhase, loopExcursion, type CardStory } from './stories'
import { createSiteBackdrop } from './siteBackdrop'
import { siteObjects } from '../mine-site/siteGeometry'
import { sourceModelPose } from '../mine-site/modelPlacement'

const W = 352, H = 220
// The original 240 × 72 resource callout, uniformly scaled for this card.
const callout = { width: 174, height: 52.2, pointerWidth: 17.4, pointerHeight: 8.7, stroke: .725, padding: 17.4, labelSize: 8.7, valueSize: 11.6 }
type AnnotationLayout = { x: number; tipY: number; boxY: number; width: number; height: number; targetBounds: number[] }
export type LoopOptions = { speed: number; annotations: boolean; library: ArtefactOverrides }
export function createQuestionLoop(host: HTMLDivElement, story: CardStory, initial: LoopOptions) {
  delete host.dataset.ready
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'), alpha: true, antialias: true })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0, 0)
  const canvas = renderer.domElement, overlay = document.createElement('canvas'), context = overlay.getContext('2d')!
  canvas.setAttribute('aria-hidden', 'true'); overlay.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' })
  Object.assign(overlay.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' })
  host.append(canvas, overlay)
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-176, 176, 110, -110, .01, 2000)
  const backdrop = createSiteBackdrop(story.id, story.objects.map(o => o.instanceId)); scene.add(backdrop.group)
  camera.position.set(200, 200, 200); camera.lookAt(0, 0, 0); camera.updateMatrixWorld()
  let config = initial, paused = false, time = 0, previous = performance.now(), dirty = true, visible = true, lost = false, disposed = false
  let fontReady = false
  // Canvas text does not repaint itself when a web font arrives. In paused or
  // reduced motion, explicitly redraw once the authored bold face is available.
  document.fonts.load('700 12px Lato').then(() => {
    if (!disposed) { fontReady = true; dirty = true }
  }).catch(() => { if (!disposed) { fontReady = true; dirty = true } })
  let width = W, height = H, dpr = 1, fit = 1, offsetX = 0, offsetY = 0
  let annotation: ReturnType<typeof annotationAt> & AnnotationLayout | null = null
  const annotationLayouts = new Map<string, AnnotationLayout>()
  const cameraFrames = new Map<string, { x: number; y: number; scale: number }>()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const objects = story.objects.map(def => {
    const spec = modelSpecs[def.master], source = siteObjects.find(item => item.id === def.instanceId)
    if (!source || source.master !== def.master) throw Error(`Missing site instance ${def.instanceId}`)
    const materials = createMineMaterials(), model = createModel(spec, materials, .75)
    model.root.userData.masterId = def.master
    applyFigmaModelPaint(model.root, spec.kind); applyReadableOutlines(model.root, materials)
    // Keep the drawn shells unfilled while restoring small, source-painted
    // glazing and markings that otherwise disappear with the surface fills.
    const detailMaterial = materials.structure.fill.clone()
    detailMaterial.colorWrite = true
    model.root.traverse(o => {
      if (!(o instanceof THREE.Mesh) || o.userData.ink !== 'structure') return
      const id = String(o.userData.featureId ?? o.parent?.userData.featureId ?? o.userData.partId ?? '')
      if (/\.window\.\d+\.panel$|\.glazing\.|\.mirror-glass\.|^power\.vent-markings$/.test(id)) o.material = detailMaterial
    })
    const joint = articulate(model.root, def.motion)
    const sitePose = sourceModelPose(source), sitePosition = backdrop.sitePosition(source)
    const placement = new THREE.Group(); placement.name = def.id; placement.scale.setScalar(sitePose.scale * 1.5); placement.add(model.root); scene.add(placement)
    return { def, spec, model, materials, detailMaterial, joint, placement, sitePose, sitePosition }
  })
  function style() {
    backdrop.style(config.library)
    for (const item of objects) {
      const patch = config.library[item.def.master] ?? {}
      item.placement.rotation.y = item.sitePose.yaw + THREE.MathUtils.degToRad((item.def.heading ?? 0) + (patch.heading ?? 0))
      for (const [ink, m] of Object.entries(item.materials)) {
        m.fill.color.set(ink === 'activity' ? '#f86400' : '#ffffff')
        m.fill.colorWrite = true
        const machine = ['truck', 'utility', 'rig', 'generator', 'forklift', 'dozer'].includes(item.spec.kind)
        m.line.color.set(ink === 'activity' ? '#f86400' : patch.lineColor ?? (machine ? '#007fcf' : '#718591')); m.line.opacity = 1
        m.dot.uniforms.uColor.value.set(patch.dotColor ?? '#718591')
        m.dot.uniforms.uOpacity.value = 1; m.dot.uniforms.uPointSize.value = 1.5 * dpr
      }
      item.model.root.traverse(o => {
        if (o instanceof THREE.Mesh) o.visible = patch.showFills ?? true
        else if (o instanceof THREE.LineSegments) o.visible = patch.showLines ?? true
        else if (o instanceof THREE.Points) o.visible = patch.showDots ?? false
      })
    }
  }
  function pose(seconds: number) {
    const phase = loopPhase(seconds)
    backdrop.animate(loopExcursion(phase) * Math.PI * 2, config.library)
    for (const item of objects) {
      const activity = config.library[item.def.master]?.activity ?? 1
      const travel = item.joint.update(phase, activity)
      item.placement.position.set(...item.sitePosition)
      if (item.def.motion === 'drive') {
        const distance = (travel - 1.5 * activity) * (item.def.scale ?? 1)
        item.placement.position.x += distance * Math.cos(item.placement.rotation.y)
        item.placement.position.z -= distance * Math.sin(item.placement.rotation.y)
      }
    }
    scene.updateMatrixWorld(true)
  }
  function corners(bounds: THREE.Box3) {
    return [bounds.min.x, bounds.max.x].flatMap(x => [bounds.min.y, bounds.max.y].flatMap(y => [bounds.min.z, bounds.max.z].map(z => new THREE.Vector3(x, y, z))))
  }
  function setCamera(frame: { x: number; y: number; scale: number }) {
    camera.left = frame.x - W / 2 / frame.scale; camera.right = frame.x + W / 2 / frame.scale
    camera.top = frame.y + 145 / frame.scale; camera.bottom = frame.y - 75 / frame.scale
    camera.updateProjectionMatrix()
  }
  function frame() {
    cameraFrames.clear(); annotationLayouts.clear()
    for (const target of new Set(story.annotations.map(a => a.target))) {
      const item = objects.find(o => o.def.id === target)!, view = new THREE.Box3()
      for (let i = 0; i <= 24; i++) {
        pose(i / 24 * 8)
        for (const p of corners(new THREE.Box3().setFromObject(item.model.root))) view.expandByPoint(p.applyMatrix4(camera.matrixWorldInverse))
      }
      const center = view.getCenter(new THREE.Vector3()), size = view.getSize(new THREE.Vector3())
      const scale = Math.min(304 / Math.max(26, size.x), 134 / Math.max(15, size.y)) / 1.9
      const cameraFrame = { x: center.x, y: center.y, scale }
      cameraFrames.set(target, cameraFrame); setCamera(cameraFrame)
      pose(0); annotationLayouts.set(target, annotationLayout(target))
    }
    dirty = true
  }
  function moveCamera(seconds: number, reducedFrame: boolean) {
    const motion = annotationAt(story, loopPhase(seconds), reducedFrame, config.speed).camera
    const a = cameraFrames.get(motion.from)!, b = cameraFrames.get(motion.to)!, t = motion.progress
    setCamera({ x: THREE.MathUtils.lerp(a.x, b.x, t), y: THREE.MathUtils.lerp(a.y, b.y, t), scale: THREE.MathUtils.lerp(a.scale, b.scale, t) })
  }
  function project(p: THREE.Vector3) { p.project(camera); return [(p.x + 1) * W / 2, (1 - p.y) * H / 2] }
  function annotationLayout(target: string): AnnotationLayout {
    const item = objects.find(o => o.def.id === target)!
    const points = corners(new THREE.Box3().setFromObject(item.model.root)).map(project)
    const x0 = Math.min(...points.map(p => p[0])), x1 = Math.max(...points.map(p => p[0])), bottom = Math.max(...points.map(p => p[1]))
    const centerX = (x0 + x1) / 2
    let anchor = [centerX, bottom]
    const vertex = new THREE.Vector3()
    item.model.root.traverse(o => {
      if (!(o instanceof THREE.Mesh) || o.userData.featureId) return
      // A rig callout identifies the stationary mast, so a head/carrier stroke
      // never moves or reshapes its annotation.
      if (item.def.motion === 'drill' && !String(o.userData.partId).startsWith('mast.')) return
      const positions = o.geometry.getAttribute('position')
      for (let i = 0; i < positions.count; i++) {
        const p = project(vertex.fromBufferAttribute(positions, i).applyMatrix4(o.matrixWorld))
        if (p[1] < anchor[1] - 1e-6 || (Math.abs(p[1] - anchor[1]) < 1e-6 && Math.abs(p[0] - centerX) < Math.abs(anchor[0] - centerX))) anchor = p
      }
    })
    const x = anchor[0], tipY = Math.min(anchor[1], ...points.map(p => p[1])) - 4
    return { x, tipY, boxY: tipY - callout.pointerHeight - callout.height, width: callout.width, height: callout.height, targetBounds: [x0, anchor[1], x1, bottom] }
  }
  function annotate(seconds: number, reducedFrame: boolean) {
    context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, overlay.width, overlay.height)
    annotation = null
    if (!config.annotations) return
    const state = annotationAt(story, loopPhase(seconds), reducedFrame, config.speed), layout = annotationLayouts.get(state.target)!
    const { x, tipY, boxY, width: boxWidth } = layout, left = x - boxWidth / 2
    context.setTransform(fit * dpr, 0, 0, fit * dpr, offsetX * dpr, (offsetY + 4 * (1 - state.alpha) * fit) * dpr)
    context.globalAlpha = state.alpha
    const gradient = context.createLinearGradient(left, boxY, left + boxWidth, boxY)
    gradient.addColorStop(0, '#40d4ff'); gradient.addColorStop(.5, '#0054b8'); gradient.addColorStop(1, '#40d4ff')
    context.fillStyle = '#303d47'; context.strokeStyle = gradient; context.lineWidth = callout.stroke
    context.fillRect(left, boxY, boxWidth, callout.height); context.strokeRect(left, boxY, boxWidth, callout.height)
    // Original attached downward triangle. No leader, separate arrow, animated
    // progress bar, stage dots or resizing.
    context.beginPath(); context.moveTo(x - callout.pointerWidth / 2, boxY + callout.height)
    context.lineTo(x, tipY); context.lineTo(x + callout.pointerWidth / 2, boxY + callout.height); context.closePath(); context.fill(); context.stroke()
    context.fillStyle = '#edf1f4'; context.font = `700 ${callout.labelSize}px Lato, sans-serif`; context.fillText(state.object, left + callout.padding, boxY + 18.7, boxWidth - 2 * callout.padding)
    context.save(); context.beginPath(); context.rect(left + callout.padding, boxY + 22, (boxWidth - 2 * callout.padding) * state.wipe, callout.height - 26); context.clip()
    context.fillStyle = /^[−-]/.test(state.record) ? '#ff8282' : '#edf1f4'
    context.font = `700 ${callout.valueSize}px Lato, sans-serif`; context.fillText(state.record, left + callout.padding, boxY + 36.2, boxWidth - 2 * callout.padding)
    context.restore()
    context.globalAlpha = 1
    annotation = { ...state, ...layout }
  }
  function render(seconds = time, reducedFrame = reduced.matches) {
    if (lost || disposed) return
    pose(seconds); moveCamera(seconds, reducedFrame); renderer.render(scene, camera); annotate(seconds, reducedFrame)
    if (fontReady) host.dataset.ready = 'true'
    host.dataset.loopTime = seconds.toFixed(3); host.dataset.motion = reducedFrame ? 'reduced' : 'running'
    dirty = false
  }
  function resize() {
    width = Math.max(1, host.clientWidth); height = Math.max(1, host.clientHeight); dpr = Math.min(devicePixelRatio, 2)
    fit = Math.min(width / W, height / H); offsetX = (width - W * fit) / 2; offsetY = (height - H * fit) / 2
    renderer.setPixelRatio(dpr); renderer.setSize(width, height, false)
    renderer.setViewport(offsetX, offsetY, W * fit, H * fit)
    overlay.width = Math.round(width * dpr); overlay.height = Math.round(height * dpr)
    style(); dirty = true
  }
  function capture(seconds = time, reducedFrame = reduced.matches) {
    render(seconds, reducedFrame)
    const result = document.createElement('canvas'); result.width = canvas.width; result.height = canvas.height
    const ctx = result.getContext('2d')!; ctx.drawImage(canvas, 0, 0); ctx.drawImage(overlay, 0, 0)
    return result
  }
  const change = () => { if (reduced.matches) time = 1.2; dirty = true }
  const loss = (e: Event) => { e.preventDefault(); lost = true }, restore = () => { lost = false; dirty = true }
  reduced.addEventListener('change', change); canvas.addEventListener('webglcontextlost', loss); canvas.addEventListener('webglcontextrestored', restore)
  const observer = new ResizeObserver(resize), intersection = new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; previous = performance.now() })
  observer.observe(host); intersection.observe(host)
  style(); frame(); resize(); if (reduced.matches) time = 1.2
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.05, Math.max(0, (now - previous) / 1000)); previous = now
    if (!visible || document.hidden || lost || disposed) return
    const animate = !paused && !reduced.matches
    if (animate) time += dt * config.speed
    if (dirty || animate) render()
  })
  return {
    configure(next: LoopOptions) { config = next; style(); frame() },
    pause(value: boolean) { paused = value; dirty = true },
    seek(seconds: number) { time = seconds; render(seconds) },
    capture,
    inspect() { return { story: story.id, time, annotation, camera: { left: camera.left, right: camera.right, top: camera.top, bottom: camera.bottom }, reduced: reduced.matches, objects: objects.map(o => ({ id: o.def.id, master: o.def.master, position: o.placement.position.toArray(), ...o.joint.inspect(), physicalOwners: (() => { const ids: string[] = []; o.model.root.traverse(n => { if (n instanceof THREE.Group && n.userData.partId) ids.push(n.userData.partId); }); return ids })() })) } },
    dispose() {
      disposed = true; renderer.setAnimationLoop(null); observer.disconnect(); intersection.disconnect(); reduced.removeEventListener('change', change)
      canvas.removeEventListener('webglcontextlost', loss); canvas.removeEventListener('webglcontextrestored', restore)
      const geometries = new Set<THREE.BufferGeometry>()
      scene.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Points) geometries.add(o.geometry) })
      geometries.forEach(g => g.dispose()); backdrop.dispose(); for (const o of objects) { o.detailMaterial.dispose(); for (const m of Object.values(o.materials)) { m.fill.dispose(); m.line.dispose(); m.dot.dispose() } }
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); overlay.remove()
    },
  }
}
export type QuestionLoopHandle = ReturnType<typeof createQuestionLoop>
