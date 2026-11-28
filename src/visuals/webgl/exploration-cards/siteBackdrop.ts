import * as THREE from 'three'
import terrain from '../mine-site/sourceTerrain.json'
import nature from '../mine-site/sourceNature.json'
import { siteToWorld } from '../mine-site/siteLayout'
import { getSiteLandform, landformTopology, type LandRegion } from '../mine-site/siteLandform'
import { Linework, addLinework, type InkMaterials, type V3 } from '../mine-site/linework'
import { figmaPalette, paintNaturalTerrain, paintSiteSurfaces, applyFigmaModelPaint } from '../mine-site/figmaMaterials'
import { createMineMaterials } from '../core/mineSiteMaterials'
import { siteObjects } from '../mine-site/siteGeometry'
import { sourceModelPose, seatedRootHeight } from '../mine-site/modelPlacement'
import { animatedKinds, createModel, type Model } from '../mine-site/models'
import { applyReadableOutlines } from '../mine-site/readableOutlines'
import type { ArtefactOverrides } from '../mine-site/artefactSettings'
import { batchRigRuntime } from '../mine-site/batchRig'
import { batchVehicleRuntime } from '../mine-site/batchVehicle'
import type { CardId } from './stories'

// Source instance anchors: western drill bench, core yard, and planning lot.
const anchors: Record<CardId, [number, number]> = {
  'program-spending': [-11.675316, -102.603794],
  'costs-commitments': [-79.765418, 81.306288],
  'supplier-balances': [-79.765418, 81.306288],
  'account-close': [-49.925348, -4.728781],
  'owned-assets': [-11.675316, -102.603794],
  'program-reporting': [-49.925348, -4.728781],
}
const scale = 1.5 // card models use native units; the site uses two thirds of those units
const landscapeRadius = 160
const contextRadius = 75
const detailRadius = 48

/** A local excerpt of the same connected terrain, roads and lots as the site. */
export function createSiteBackdrop(id: CardId, foregroundIds: string[]) {
  const [x, z] = anchors[id], field = getSiteLandform(1), base = field.heightAt(x, z)
  const grade = new Linework(), roads = new Linework(), earth = new Linework(), contours = new Linework(), vegetation = new Linework(), highlight = new Linework(), boundaries = new Linework()
  const lotId = field.surfaceAt(x, z)?.lotId, lotEdges = new Map<string, { a: number; b: number; count: number }>()
  const surfaceEdges = new Map<string, { a: number; b: number; region: LandRegion; boundary: boolean }>()
  const shades: Record<LandRegion, number> = { natural: 1, water: .77, road: .94, lot: .91, 'road-earth': .8, 'lot-earth': .82 }
  const near = (px: number, pz: number) => Math.abs(px - x) <= landscapeRadius && Math.abs(pz - z) <= landscapeRadius
  landformTopology.triangles.forEach((triangle, i) => {
    if (lotId && landformTopology.lotIds[i] === lotId && landformTopology.regions[i] === 'lot') for (let j = 0; j < 3; j++) {
      const a = Math.min(triangle[j], triangle[(j + 1) % 3]), b = Math.max(triangle[j], triangle[(j + 1) % 3]), key = `${a},${b}`
      const edge = lotEdges.get(key); if (edge) edge.count++; else lotEdges.set(key, { a, b, count: 1 })
    }
    const points = triangle.map(index => field.vertices[index])
    if (Math.max(...points.map(p => p[0])) < x - landscapeRadius || Math.min(...points.map(p => p[0])) > x + landscapeRadius || Math.max(...points.map(p => p[2])) < z - landscapeRadius || Math.min(...points.map(p => p[2])) > z + landscapeRadius) return
    const region = landformTopology.regions[i] as LandRegion
    for (let j = 0; j < 3; j++) {
      const a = Math.min(triangle[j], triangle[(j + 1) % 3]), b = Math.max(triangle[j], triangle[(j + 1) % 3]), key = `${a},${b}`
      const edge = surfaceEdges.get(key)
      if (edge) edge.boundary ||= edge.region !== region
      else surfaceEdges.set(key, { a, b, region, boundary: false })
    }
    const work = region === 'road' || region === 'lot' ? roads : region.endsWith('earth') ? earth : grade
    for (const p of points) { work.layers.terrain.faces.push(...p); work.layers.terrain.faceColors.push(shades[region], shades[region], shades[region]) }
  })
  for (const edge of surfaceEdges.values()) if (edge.boundary) {
    const a = [...field.vertices[edge.a]] as V3, b = [...field.vertices[edge.b]] as V3
    a[1] += .025; b[1] += .025; boundaries.line(a, b, 'terrain', false)
  }
  for (const edge of lotEdges.values()) if (edge.count === 1) {
    const a = [...field.vertices[edge.a]] as V3, b = [...field.vertices[edge.b]] as V3
    if (!near(a[0], a[2]) && !near(b[0], b[2])) continue
    a[1] += .03; b[1] += .03; highlight.line(a, b, 'terrain', false)
  }
  paintNaturalTerrain(grade); paintSiteSurfaces(roads); paintSiteSurfaces(earth, true)
  // Match the blue preset's 30% terrain fill over the studio background.
  const backdrop = new THREE.Color('#f8fafc')
  for (const work of [grade, roads, earth]) {
    const colors = work.layers.terrain.faceColors
    for (let i = 0; i < colors.length; i += 3) for (let j = 0; j < 3; j++) colors[i + j] = [backdrop.r, backdrop.g, backdrop.b][j] + (colors[i + j] - [backdrop.r, backdrop.g, backdrop.b][j]) * .3
  }
  for (const contour of terrain.contours) for (const path of contour.paths) for (let i = 1; i < path.length; i++) {
    const a = siteToWorld(path[i - 1][0], path[i - 1][1], contour.elevation), b = siteToWorld(path[i][0], path[i][1], contour.elevation)
    const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / .7))
    for (let j = 0; j < n; j++) {
      const p = a.map((v, k) => v + (b[k] - v) * j / n) as V3, q = a.map((v, k) => v + (b[k] - v) * (j + 1) / n) as V3
      if (![p, q].every(v => near(v[0], v[2]) && ['natural', 'water'].includes(field.surfaceAt(v[0], v[2])?.region ?? ''))) continue
      p[1] = field.heightAt(p[0], p[2]) + .012; q[1] = field.heightAt(q[0], q[2]) + .012
      contours.line(p, q, 'terrain', false)
    }
  }
  const focalPoints = siteObjects.filter(item => foregroundIds.includes(item.id)).map(item => item.position)
  for (const item of nature) {
    const [px, , pz] = siteToWorld(item.x + item.w / 2, item.y + item.h - 20)
    if (!near(px, pz) || !focalPoints.some(p => Math.hypot(px - p[0], pz - p[2]) < detailRadius)) continue
    const surface = field.surfaceAt(px, pz)
    if (!surface || surface.region === 'road' || surface.region === 'lot') continue
    const s = item.w / 70, h = surface.height
    if (item.tree) {
      vegetation.line([px, h, pz], [px, h + 2.5 * s, pz], 'terrain', false)
      vegetation.path([[px - 1.1 * s, h + 1.6 * s, pz], [px, h + 4 * s, pz], [px + 1.1 * s, h + 1.6 * s, pz], [px, h + 1.6 * s, pz - 1.1 * s], [px, h + 4 * s, pz], [px, h + 1.6 * s, pz + 1.1 * s], [px - 1.1 * s, h + 1.6 * s, pz]], 'terrain', false, false)
    } else vegetation.path([[px - s, h, pz], [px - .3, h + 1.3 * s, pz - .5], [px + .8 * s, h + .8 * s, pz], [px + s, h, pz + .6], [px - s, h, pz]], 'terrain', false, false)
  }
  const materials = createMineMaterials(), group = new THREE.Group()
  materials.terrain.line.color.set('#007fcf'); materials.terrain.line.opacity = 1
  // Natural ground remains depth-writing for the seated scene, but has no
  // painted silhouette: the surrounding page is visible through its surface.
  const naturalFill = materials.terrain.fill.clone()
  naturalFill.colorWrite = false
  addLinework(group, grade, { ...materials, terrain: { ...materials.terrain, fill: naturalFill } })
  for (const work of [roads, earth, contours, boundaries]) addLinework(group, work, materials as InkMaterials)
  const natureLine = new THREE.LineBasicMaterial({ color: '#0095ff', transparent: true, opacity: .6, depthWrite: false })
  addLinework(group, vegetation, { ...materials, terrain: { ...materials.terrain, line: natureLine } })
  const highlightLine = new THREE.LineBasicMaterial({ color: '#0095ff', depthWrite: false })
  addLinework(group, highlight, { ...materials, terrain: { ...materials.terrain, line: highlightLine } })
  const context: { model: Model; materials: InkMaterials; master: string; phase: number; yaw: number; machine: boolean }[] = []
  const machines = new Set(['truck', 'utility', 'rig', 'generator', 'forklift', 'dozer'])
  const neighbours = siteObjects.filter(item => !foregroundIds.includes(item.id) && Math.hypot(item.position[0] - x, item.position[2] - z) < contextRadius)
    .sort((a, b) => Math.hypot(a.position[0] - x, a.position[2] - z) - Math.hypot(b.position[0] - x, b.position[2] - z)).slice(0, 12)
  for (const [i, item] of neighbours.entries()) {
    const set = createMineMaterials(), model = createModel(item.spec, set, .75)
    applyFigmaModelPaint(model.root, item.spec.kind); applyReadableOutlines(model.root, set)
    if (item.spec.kind === 'rig') batchRigRuntime(model.root, set, .75)
    else if (!animatedKinds.includes(item.spec.kind)) batchVehicleRuntime(model.root, set, .75)
    const placement = sourceModelPose(item)
    model.root.position.set(...item.position); model.root.position.y = seatedRootHeight(item, item.position, field.heightAt)
    model.root.rotation.y = placement.yaw; model.root.scale.setScalar(placement.scale)
    model.root.userData.masterId = item.master; group.add(model.root)
    for (const [ink, m] of Object.entries(set)) {
      m.line.color.set(ink === 'activity' ? '#f86400' : machines.has(item.spec.kind) ? '#007fcf' : '#718591')
      m.line.opacity = 1; m.fill.color.set(ink === 'activity' ? '#f86400' : '#ffffff')
    }
    model.root.traverse(o => { if (o instanceof THREE.Points) o.visible = false })
    context.push({ model, materials: set, master: item.master, phase: i * .73, yaw: placement.yaw, machine: machines.has(item.spec.kind) })
  }
  group.scale.setScalar(scale); group.position.set(-x * scale, -base * scale, -z * scale)
  return { group, heightAt: (localX: number, localZ: number) => (field.heightAt(x + localX / scale, z + localZ / scale) - base) * scale,
    sitePosition(item: typeof siteObjects[number]) { return [(item.position[0] - x) * scale, (seatedRootHeight(item, item.position, field.heightAt) - base) * scale, (item.position[2] - z) * scale] as const },
    style(library: ArtefactOverrides) { for (const item of context) {
      const patch = library[item.master] ?? {}
      item.model.root.rotation.y = item.yaw + THREE.MathUtils.degToRad(patch.heading ?? 0)
      item.materials.structure.line.color.set(patch.lineColor ?? (item.machine ? '#007fcf' : '#718591'))
      item.materials.terrain.line.color.set(patch.lineColor ?? (item.machine ? '#007fcf' : '#718591'))
      for (const m of Object.values(item.materials)) m.dot.uniforms.uColor.value.set(patch.dotColor ?? '#718591')
      item.model.root.traverse(o => {
        if (o instanceof THREE.Mesh) o.visible = patch.showFills ?? true
        else if (o instanceof THREE.LineSegments) o.visible = patch.showLines ?? true
        else if (o instanceof THREE.Points) o.visible = patch.showDots ?? false
      })
    }
    },
    animate(seconds: number, library: ArtefactOverrides) {
      for (const item of context) item.model.animate(seconds + item.phase, library[item.master]?.activity ?? 1, 0)
    },
    dispose() { naturalFill.dispose(); natureLine.dispose(); highlightLine.dispose(); for (const m of Object.values(materials)) { m.fill.dispose(); m.line.dispose(); m.dot.dispose() } for (const item of context) for (const m of Object.values(item.materials)) { m.fill.dispose(); m.line.dispose(); m.dot.dispose() } } }
}
