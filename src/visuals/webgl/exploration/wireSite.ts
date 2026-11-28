import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { buildExplorationSite } from './siteModel'

/** Merge world-space edges by emphasis; a depth-only mesh hides rear edges. */
export function buildWireSite(model: ReturnType<typeof buildExplorationSite>) {
  const positions = {
    terrain: [] as number[],
    equipment: [] as number[],
    job: [] as number[],
    accent: [] as number[],
    lab: [] as number[],
  }
  const depthGeometries: THREE.BufferGeometry[] = []
  const point = new THREE.Vector3()
  const equipment = new Set<THREE.Object3D>()
  model.equipment.traverse((object) => equipment.add(object))
  const job = new Set<THREE.Object3D>()
  model.drillingJob.traverse((object) => job.add(object))
  model.site.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    // The old presentation plinth is not part of the navigable landscape.
    if (object.position.y < 0) return
    if (object.parent === model.development) return
    const depthGeometry = new THREE.BufferGeometry()
    const source = object.geometry.index
      ? object.geometry.toNonIndexed()
      : object.geometry.clone()
    depthGeometry.setAttribute(
      'position',
      source.getAttribute('position').clone(),
    )
    depthGeometry.applyMatrix4(object.matrixWorld)
    source.dispose()
    depthGeometries.push(depthGeometry)
    const material = object.material as THREE.MeshStandardMaterial
    const accent = material.color.getHexString() === 'f86400'
    const bucket =
      positions[
        job.has(object)
          ? 'job'
          : object.parent === model.lab
            ? 'lab'
            : accent
              ? 'accent'
              : equipment.has(object)
                ? 'equipment'
                : 'terrain'
      ]
    const geometry =
      object.geometry.type === 'PlaneGeometry'
        ? new THREE.WireframeGeometry(object.geometry)
        : new THREE.EdgesGeometry(object.geometry, 24)
    const attribute = geometry.getAttribute('position')
    for (let i = 0; i < attribute.count; i++) {
      point.fromBufferAttribute(attribute, i).applyMatrix4(object.matrixWorld)
      bucket.push(point.x, point.y, point.z)
    }
    geometry.dispose()
  })
  const group = new THREE.Group()
  const depthGeometry = mergeGeometries(depthGeometries)
  depthGeometries.forEach((geometry) => geometry.dispose())
  const depthMaterial = new THREE.MeshBasicMaterial({
    colorWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  const depth = new THREE.Mesh(depthGeometry, depthMaterial)
  depth.renderOrder = -1
  group.add(depth)
  const layers = Object.entries(positions).map(([key, values]) => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(values, 3),
    )
    const material = new THREE.LineBasicMaterial({
      color:
        key === 'accent' || key === 'job'
          ? '#ff8b42'
          : key === 'equipment' || key === 'lab'
            ? '#86b9ce'
            : '#456474',
      transparent: true,
      opacity: key === 'job' ? 0.95 : key === 'terrain' ? 0.2 : 0.35,
      depthWrite: false,
      toneMapped: false,
    })
    const lines = new THREE.LineSegments(geometry, material)
    lines.visible = key !== 'lab'
    group.add(lines)
    return { key, geometry, material, lines }
  })
  // A ground datum extending beyond the property creates depth and parallax
  // without the boxed tabletop silhouette of the previous overview.
  const grid = new THREE.GridHelper(100, 100, '#304553', '#20343f')
  grid.position.y = -0.04
  const gridMaterial = grid.material as THREE.LineBasicMaterial
  gridMaterial.transparent = true
  gridMaterial.opacity = 0.24
  group.add(grid)
  return {
    group,
    dispose() {
      depthGeometry.dispose()
      depthMaterial.dispose()
      for (const layer of layers) {
        layer.geometry.dispose()
        layer.material.dispose()
      }
      grid.geometry.dispose()
      gridMaterial.dispose()
    },
  }
}
