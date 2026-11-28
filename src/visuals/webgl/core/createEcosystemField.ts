import * as THREE from 'three'
import type { EcosystemConfig } from '../config/validateEcosystemConfig'
import { buildEcosystemData } from '../lib/ecosystemGeometry'
import vertexShader from '../shaders/ecosystem.vert.glsl?raw'
import fragmentShader from '../shaders/ecosystem.frag.glsl?raw'

export function createEcosystemField(host: HTMLDivElement, config: EcosystemConfig) {
  const data = buildEcosystemData(config)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))
  const colors = new Float32Array(data.count * 3)
  data.colors.forEach((color, i) => new THREE.Color(color).toArray(colors, i * 3))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'), antialias: true, alpha: false })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(config.backgroundColor)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  const uniforms = { uPointSize: { value: config.pointSize } }
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false })
  const scene = new THREE.Scene()
  scene.add(new THREE.Points(geometry, material))
  const rails = data.lines.map(({ points, color }) => {
    const positions: number[] = []
    for (let i = 0; i < points.length; i += 2) positions.push(points[i], points[i + 1], 0)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: config.lineOpacity })
    scene.add(new THREE.Line(g, m))
    return { g, m }
  })
  const camera = new THREE.OrthographicCamera(0, 1200, 0, 760, .1, 20)
  camera.position.z = 10
  let lost = false
  function draw() {
    if (lost) return
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight)
    renderer.setSize(w, h, false)
    uniforms.uPointSize.value = config.pointSize * renderer.getPixelRatio() * Math.min(w / 1200, h / 760)
    renderer.render(scene, camera)
  }
  function contextLost(event: Event) { event.preventDefault(); lost = true; host.dataset.webglUnavailable = 'true' }
  function contextRestored() { lost = false; delete host.dataset.webglUnavailable; draw() }
  const observer = new ResizeObserver(draw)
  host.appendChild(renderer.domElement)
  host.dataset.pointCount = String(data.count)
  renderer.domElement.addEventListener('webglcontextlost', contextLost)
  renderer.domElement.addEventListener('webglcontextrestored', contextRestored)
  observer.observe(host); draw()
  // Static by design: no decorative movement or idle render loop.
  return { dispose() {
    observer.disconnect()
    renderer.domElement.removeEventListener('webglcontextlost', contextLost)
    renderer.domElement.removeEventListener('webglcontextrestored', contextRestored)
    geometry.dispose(); material.dispose()
    rails.forEach(({ g, m }) => { g.dispose(); m.dispose() })
    renderer.dispose(); renderer.domElement.remove()
  } }
}
