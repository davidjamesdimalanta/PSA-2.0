import * as THREE from 'three'
import { batchRigRuntime } from './figmaCoreRig/batchRig'
import { createRig } from './figmaCoreRig/rig'
import type { Ink, InkMaterials } from './figmaCoreRig/linework'

/** Reuse the Figma-matched factory for canonical master 5447:2031. */
function createFigmaCoreRig(activityColor = '#F47735', lineColor = '#6D8797') {
  const materials = {} as InkMaterials
  for (const ink of ['structure', 'terrain', 'activity'] as Ink[]) {
    const activity = ink === 'activity'
    materials[ink] = {
      line: new THREE.LineBasicMaterial({ color: activity ? activityColor : lineColor, transparent: true, depthWrite: false }),
      fill: new THREE.MeshLambertMaterial({ color: activity ? activityColor : '#E5EDF2', vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: true }),
      // These materials construct the source geometry for sampling only.
      // Visible edges and surface dots are extracted into two render batches.
      dot: new THREE.ShaderMaterial(),
    }
  }
  const { root } = createRig({ kind: 'rig', w: 11, d: 5, h: 10 }, materials, 0.12)
  batchRigRuntime(root, materials, 0.12)
  root.updateMatrixWorld(true)
  const center = new THREE.Box3().setFromObject(root, true).getCenter(new THREE.Vector3())
  // Same iso direction as the source model's anatomy viewer.
  const rotation = new THREE.Matrix4().lookAt(new THREE.Vector3(1, 1, -1), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).invert()
  const normalization = rotation.multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z))
  root.applyMatrix4(normalization)
  root.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(root, true)
  const scale = 8.4 / bounds.getSize(new THREE.Vector3()).y
  // Uniform scale retains the source body/mast/carrier proportions.
  const fit = new THREE.Matrix4().makeScale(scale, scale, scale)
  const projectedCenter = bounds.getCenter(new THREE.Vector3()).multiplyScalar(-scale)
  fit.setPosition(projectedCenter)
  root.applyMatrix4(fit)
  root.traverse((object) => { if (object instanceof THREE.Points) object.visible = false })
  root.updateMatrixWorld(true)
  return {
    root,
    dispose() {
      root.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Points) object.geometry.dispose()
      })
      for (const ink of Object.values(materials)) { ink.line.dispose(); ink.fill.dispose(); ink.dot.dispose() }
    },
  }
}

type DepthGrid = {
  pitch: number; left: number; bottom: number; width: number; height: number
  depth: Float32Array
}

function depthGrid(bounds: THREE.Box3, pitch: number): DepthGrid {
  const left = Math.floor(bounds.min.x / pitch) * pitch, bottom = Math.floor(bounds.min.y / pitch) * pitch
  const width = Math.ceil((bounds.max.x - left) / pitch) + 1, height = Math.ceil((bounds.max.y - bottom) / pitch) + 1
  return { pitch, left, bottom, width, height, depth: new Float32Array(width * height).fill(-Infinity) }
}

/** Camera-space depth for culling samples on hidden source surfaces. */
function rasterize(grid: DepthGrid, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
  const determinant = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  if (Math.abs(determinant) < 1e-10) return
  const firstX = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - grid.left) / grid.pitch))
  const lastX = Math.min(grid.width - 1, Math.floor((Math.max(a.x, b.x, c.x) - grid.left) / grid.pitch))
  const firstY = Math.max(0, Math.ceil((Math.min(a.y, b.y, c.y) - grid.bottom) / grid.pitch))
  const lastY = Math.min(grid.height - 1, Math.floor((Math.max(a.y, b.y, c.y) - grid.bottom) / grid.pitch))
  for (let row = firstY; row <= lastY; row++) for (let column = firstX; column <= lastX; column++) {
    const x = grid.left + column * grid.pitch, y = grid.bottom + row * grid.pitch
    const wb = ((x - a.x) * (c.y - a.y) - (y - a.y) * (c.x - a.x)) / determinant
    const wc = ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) / determinant
    const wa = 1 - wb - wc
    if (Math.min(wa, wb, wc) < -1e-6) continue
    const z = a.z * wa + b.z * wb + c.z * wc, index = row * grid.width + column
    if (z <= grid.depth[index]) continue
    grid.depth[index] = z
  }
}

export function buildCoreRigTarget(spacing: number) {
  const model = createFigmaCoreRig()
  const bounds = new THREE.Box3().setFromObject(model.root, true)
  // This CPU depth map is never rendered. It filters feature dots against the
  // source surfaces before extracting visible edge lines and surface dots.
  const depth = depthGrid(bounds, spacing / 4)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  const samples = new Map<string, { point: THREE.Vector3; material: number; shade: number }>()
  const visible = (point: THREE.Vector3) => {
    const column = Math.round((point.x - depth.left) / depth.pitch), row = Math.round((point.y - depth.bottom) / depth.pitch)
    return column >= 0 && row >= 0 && column < depth.width && row < depth.height && point.z >= depth.depth[row * depth.width + column] - spacing * 0.3
  }
  const normal = new THREE.Vector3(), edge = new THREE.Vector3(), light = new THREE.Vector3(0.4, 0.7, 1).normalize()
  model.root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    const position = object.geometry.getAttribute('position')
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld)
      b.fromBufferAttribute(position, i + 1).applyMatrix4(object.matrixWorld)
      c.fromBufferAttribute(position, i + 2).applyMatrix4(object.matrixWorld)
      rasterize(depth, a, b, c)
    }
  })
  // A lattice on each physical surface makes rows turn with the machine's
  // planes, like the mine-pit terraces, rather than flattening into a screen grid.
  model.root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    const position = object.geometry.getAttribute('position')
    const material = object.userData.ink === 'activity' ? 1 : 0
    const sourceColors = object.geometry.getAttribute('color')
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld)
      b.fromBufferAttribute(position, i + 1).applyMatrix4(object.matrixWorld)
      c.fromBufferAttribute(position, i + 2).applyMatrix4(object.matrixWorld)
      normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize()
      const axes = [Math.abs(normal.x), Math.abs(normal.y), Math.abs(normal.z)]
      const dominant = axes.indexOf(Math.max(...axes))
      const uAxis = dominant === 0 ? 2 : 0, vAxis = dominant === 1 ? 2 : 1
      const au = a.getComponent(uAxis), av = a.getComponent(vAxis)
      const bu = b.getComponent(uAxis), bv = b.getComponent(vAxis)
      const cu = c.getComponent(uAxis), cv = c.getComponent(vAxis)
      const determinant = (bu - au) * (cv - av) - (bv - av) * (cu - au)
      if (Math.abs(determinant) < 1e-10) continue
      const sourceShade = sourceColors ? (sourceColors.getX(i) + sourceColors.getX(i + 1) + sourceColors.getX(i + 2)) / 3 : 1
      const shade = sourceShade * (0.28 + 0.72 * Math.abs(normal.dot(light)))
      for (let row = Math.ceil(Math.min(av, bv, cv) / spacing); row <= Math.floor(Math.max(av, bv, cv) / spacing); row++) {
        for (let column = Math.ceil(Math.min(au, bu, cu) / spacing); column <= Math.floor(Math.max(au, bu, cu) / spacing); column++) {
          const u = column * spacing, v = row * spacing
          const wb = ((u - au) * (cv - av) - (v - av) * (cu - au)) / determinant
          const wc = ((bu - au) * (v - av) - (bv - av) * (u - au)) / determinant
          const wa = 1 - wb - wc
          if (Math.min(wa, wb, wc) < -1e-6) continue
          const point = a.clone().multiplyScalar(wa).addScaledVector(b, wb).addScaledVector(c, wc)
          if (!visible(point)) continue
          const key = point.toArray().map((value) => value.toFixed(5)).join(',')
          samples.set(key, { point, material, shade })
        }
      }
    }
  })
  // Clip the source's authored feature edges against the same CPU depth map.
  // Keep contiguous visible runs as lines; hidden running gear stays hidden.
  const linePositions: number[] = [], lineMaterials: number[] = []
  const midpoint = new THREE.Vector3(), runStart = new THREE.Vector3(), runEnd = new THREE.Vector3()
  const lineKeys = new Set<string>()
  model.root.traverse((object) => {
    if (!(object instanceof THREE.LineSegments)) return
    const position = object.geometry.getAttribute('position')
    const material = object.userData.ink === 'activity' ? 1 : 0
    for (let i = 0; i < position.count; i += 2) {
      a.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld)
      b.fromBufferAttribute(position, i + 1).applyMatrix4(object.matrixWorld)
      const keyA = a.toArray().map((v) => v.toFixed(5)).join(',')
      const keyB = b.toArray().map((v) => v.toFixed(5)).join(',')
      const key = [keyA, keyB].sort().join('|')
      if (lineKeys.has(key)) continue
      lineKeys.add(key)
      const steps = Math.max(1, Math.ceil(a.distanceTo(b) / (depth.pitch * 0.5)))
      let open = false
      const flush = () => {
        if (!open) return
        linePositions.push(...runStart.toArray(), ...runEnd.toArray()); lineMaterials.push(material)
        open = false
      }
      for (let step = 0; step < steps; step++) {
        midpoint.lerpVectors(a, b, (step + 0.5) / steps)
        if (!visible(midpoint)) { flush(); continue }
        if (!open) { runStart.lerpVectors(a, b, step / steps); open = true }
        runEnd.lerpVectors(a, b, (step + 1) / steps)
      }
      flush()
    }
  })
  model.dispose()
  const sorted = [...samples.values()].sort((a, b) => a.point.x - b.point.x || a.point.y - b.point.y)
  if (sorted.length > 64_512) throw new Error(`Core rig geometry exceeds the point budget: ${sorted.length}.`)
  const positions = new Float32Array(sorted.length * 3), materials = new Uint8Array(sorted.length), shades = new Float32Array(sorted.length)
  sorted.forEach(({ point, material, shade }, i) => { point.toArray(positions, i * 3); materials[i] = material; shades[i] = shade })
  return { positions, materials, shades, count: materials.length, lines: { positions: new Float32Array(linePositions), materials: new Uint8Array(lineMaterials) } }
}
