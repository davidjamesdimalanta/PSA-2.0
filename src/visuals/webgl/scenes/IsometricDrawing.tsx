import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import preset from '../config/isometricDrawingConfig.json'
import { drawingFrame, drawingSubjects, parseDrawingRevealConfig, type DrawingRevealConfig } from '../../drawing-reveal/timeline'
import { createDrawingPass } from '../../drawing-reveal/createDrawingPass'
import { gridStrokes } from './isometricGridMorph'
import drawingStyles from './isometric-drawing.css?inline'

export const isometricDrawingPreset = parseDrawingRevealConfig(preset)
const grid = gridStrokes()
type Props = { config?: DrawingRevealConfig; replay?: number; paused?: boolean; progress?: number; initialProgress?: number; onProgress?: (value: number) => void }
/** Native scenes and artefacts share one grid → strokes → Hi-Fi timeline. */
export default function IsometricDrawing({ config = isometricDrawingPreset, replay = 0, paused = false, progress, initialProgress = 0, onProgress }: Props) {
  const host = useRef<HTMLDivElement>(null), sequence = useRef<HTMLDivElement>(null)
  const latest = useRef({ config, paused, progress, initialProgress, onProgress }); latest.current = { config, paused, progress, initialProgress, onProgress }
  const wake = useRef<() => void>(() => {})
  const [error, setError] = useState('')
  useEffect(() => {
    const container = host.current!, stage = sequence.current!
    let disposed = false, frame = 0, elapsed = 0, previous = 0, lastProgress = -1, reported = -1
    let render: ((state: ReturnType<typeof drawingFrame>) => void) | undefined, resize = () => {}, release = () => {}
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    setError(''); delete stage.dataset.ready
    const paint = (p: number) => {
      const state = drawingFrame(p, latest.current.config.direction)
      stage.dataset.phase = state.phase; stage.dataset.progress = p.toFixed(4)
      for (let level = 0; level < 4; level++) stage.style.setProperty(`--grid-${level}`, String(1 - state.grid[level]))
      stage.style.setProperty('--wipe', `${state.wipe * 100}%`)
      stage.dataset.direction = state.direction
      render!(state)
      stage.dataset.ready = 'true'
      if (Math.abs(p - reported) >= .015 || p === 0 || p === 1) { reported = p; latest.current.onProgress?.(p) }
    }
    function tick(now: number) {
      frame = 0
      if (disposed || !render) return
      const delta = previous ? Math.min(.05, Math.max(0, (now - previous) / 1000)) : 0
      previous = now
      const current = latest.current
      if (!current.paused && current.progress === undefined && !document.hidden && !reduced.matches) elapsed += delta
      if (current.progress !== undefined) elapsed = current.progress * current.config.duration
      const p = reduced.matches ? 1 : current.progress ?? Math.min(1, elapsed / current.config.duration)
      if (p !== lastProgress) { paint(p); lastProgress = p }
      if (!reduced.matches && !current.paused && current.progress === undefined && p < 1 && !document.hidden) frame = requestAnimationFrame(tick)
    }
    function resume() { previous = 0; lastProgress = -1; if (!disposed && render && !frame) frame = requestAnimationFrame(tick) }
    wake.current = resume
    const restart = () => { elapsed = 0; resume() }
    container.addEventListener('drawing-restart', restart)
    reduced.addEventListener('change', resume); document.addEventListener('visibilitychange', resume)
    const observer = new ResizeObserver(() => { resize(); resume() }); observer.observe(container)
    async function activate() {
      try {
        if (!config.subject.startsWith('model:')) {
          const [{ createMineSiteField }, { parseMineSiteConfig }, { default: minePreset }] = await Promise.all([
            import('../core/createMineSiteField'), import('../config/validateMineSiteConfig'), import('../config/mineSiteConfig.json'),
          ])
          if (disposed) return
          const settings = parseMineSiteConfig({ ...minePreset, colorTreatment: 'hi-fi', backgroundColor: '#F8FAFC', structureColor: '#53645e', terrainColor: '#75866d', activityColor: '#b56d29', equipmentLineColor: '#58635e', terrainOpacity: .6, machineSpeed: 0, trafficSpeed: 0, microMotion: 0 })
          const field = createMineSiteField(container, settings, false, false, undefined, config.subject === 'development', undefined, true)
          release = () => field.dispose()
          field.pause(true); field.setCameraInteraction(false)
          field.setDrawingReveal(drawingFrame(reduced.matches ? 1 : latest.current.progress ?? latest.current.initialProgress, latest.current.config.direction))
          if (!await field.prepareInitialBuild(() => !disposed)) return
          render = state => field.setDrawingReveal(state)
        } else {
          const [{ createModel, modelSpecs }, { createMineMaterials }, { applyFigmaModelPaint, applyHiFiModel }, { resolveMineHiFiPalette }, { applyReadableOutlines }] = await Promise.all([
            import('../mine-site/models'), import('../core/mineSiteMaterials'), import('../mine-site/figmaMaterials'), import('../mine-site/mineHiFiPalette'), import('../mine-site/readableOutlines'),
          ])
          if (disposed) return
          const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'), antialias: true, alpha: true })
          renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor('#F8FAFC')
          container.append(renderer.domElement)
          const materials = createMineMaterials(), spec = modelSpecs[config.subject.slice(6)]
          // Register teardown before building, including partially initialized scenes.
          const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 10000)
          let pass: ReturnType<typeof createDrawingPass> | undefined
          release = () => {
            pass?.dispose()
            const geometries = new Set<THREE.BufferGeometry>(), owned = new Set<THREE.Material>()
            scene.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Points) { geometries.add(o.geometry); for (const material of Array.isArray(o.material) ? o.material : [o.material]) owned.add(material) } })
            Object.values(materials).forEach(set => { owned.add(set.fill); owned.add(set.line); owned.add(set.dot) })
            geometries.forEach(g => g.dispose()); owned.forEach(m => m.dispose()); renderer.dispose(); renderer.domElement.remove()
          }
          const model = createModel(spec, materials, .75)
          scene.add(model.root, new THREE.HemisphereLight(0xffffff, 0xffffff, 2))
          applyFigmaModelPaint(model.root, spec.kind); applyHiFiModel(model.root, spec.kind, resolveMineHiFiPalette()); applyReadableOutlines(model.root, materials)
          Object.values(materials).forEach(set => { set.line.color.set('#53645e'); set.line.opacity = .85; set.fill.color.set('#ffffff') })
          model.root.traverse(o => { if (o instanceof THREE.Points) o.visible = false })
          const bounds = new THREE.Box3().setFromObject(model.root), center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3()), radius = Math.max(size.length() / 2, .5)
          camera.position.copy(center).add(new THREE.Vector3(1, 1, -1).normalize().multiplyScalar(radius * 4)); camera.lookAt(center)
          resize = () => {
            const width = Math.max(1, container.clientWidth), height = Math.max(1, container.clientHeight), aspect = width / height
            // Size from projected bounds rather than a sphere, keeping tall and long assets readable.
            camera.updateMatrixWorld()
            const projected = new THREE.Box3()
            for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) projected.expandByPoint(new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse))
            const extent = Math.max((projected.max.y - projected.min.y) / 2, (projected.max.x - projected.min.x) / (2 * aspect)) * 1.2
            camera.left = -extent * aspect; camera.right = -camera.left; camera.top = extent; camera.bottom = -extent; camera.updateProjectionMatrix(); renderer.setSize(width, height)
          }
          pass = createDrawingPass(renderer, scene, camera, model.root); render = state => pass!.render(state); resize()
        }
        if (disposed) return
        elapsed = latest.current.initialProgress * latest.current.config.duration; resume()
      } catch (reason) { release(); release = () => {}; if (!disposed) setError(String(reason)) }
    }
    void activate()
    return () => { disposed = true; cancelAnimationFrame(frame); wake.current = () => {}; observer.disconnect(); container.removeEventListener('drawing-restart', restart); reduced.removeEventListener('change', resume); document.removeEventListener('visibilitychange', resume); release() }
  }, [config.subject])
  useEffect(() => { wake.current() }, [paused, progress, config.duration, config.direction])
  // Replay seeks the existing renderer instead of rebuilding its geometry or GPU context.
  const previousReplay = useRef(replay)
  useEffect(() => {
    if (previousReplay.current === replay) return
    previousReplay.current = replay
    host.current?.dispatchEvent(new Event('drawing-restart'))
  }, [replay])
  return <div className="isometric-drawing" role="img" aria-label={`Isometric grid drawing and Hi-Fi reveal of ${drawingSubjects.find(s => s.value === config.subject)?.label ?? 'mine site'}`} data-isometric-drawing>
    <style>{drawingStyles}</style>
    <div ref={sequence} className="isometric-drawing__sequence" data-direction={config.direction}>
      <div className="isometric-drawing__scene" ref={host} />
      <svg className="isometric-drawing__grid" viewBox="0 0 836 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {grid.map((level, index) => <g key={index} className={`isometric-drawing__strokes isometric-drawing__strokes--${index}`}>
          {level.map(line => <line key={line.key} x1={line.from.x} y1={line.from.y} x2={line.to.x} y2={line.to.y} pathLength="1" />)}
        </g>)}
      </svg>
    </div>
    {error && <p role="alert" data-scene-error={error}>Unable to display drawing: {error}</p>}
  </div>
}
