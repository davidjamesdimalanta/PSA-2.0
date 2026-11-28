import * as THREE from 'three'
import type { ExplorationConfig } from '../config/validateExplorationConfig'

export const heightAt = (x: number, z: number) =>
  0.12 +
  Math.max(0, Math.sin(x * 0.34 + 0.7) * Math.cos(z * 0.4) * 0.42) +
  Math.max(0, Math.abs(x) - 5.8) * 0.18
const slate = '#728388',
  pale = '#F0F1E9',
  dark = '#394C54',
  track = '#DCCEB3'

/** Small exploration-specific objects; no production-mine assets or ownership assumptions. */
export function buildExplorationSite(config: ExplorationConfig) {
  const site = new THREE.Group(),
    equipment = new THREE.Group(),
    development = new THREE.Group()
  const material = (color: string) =>
    new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true })
  const materials = new Map<string, THREE.MeshStandardMaterial>()
  function mesh(
    g: THREE.BufferGeometry,
    color: string,
    pos: number[],
    parent = equipment,
  ) {
    if (!materials.has(color)) materials.set(color, material(color))
    const m = new THREE.Mesh(g, materials.get(color))
    m.position.set(pos[0], pos[1], pos[2])
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }
  function box(
    pos: number[],
    size: number[],
    color: string,
    parent = equipment,
  ) {
    return mesh(
      new THREE.BoxGeometry(...(size as [number, number, number])),
      color,
      pos,
      parent,
    )
  }
  const terrain = new THREE.PlaneGeometry(18, 12, 42, 28)
  terrain.rotateX(-Math.PI / 2)
  const p = terrain.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)))
  terrain.computeVertexNormals()
  mesh(terrain, config.terrainColor, [0, 0, 0], site)
  box([0, -0.32, 0], [18, 0.65, 12], '#BDCBC6', site)
  // Access tracks follow the existing terrain, rather than cutting a pit into it.
  const roads = [
    [
      [-8, 5],
      [-4, 2],
      [-3.8, -1.6],
    ],
    [
      [-4, 2],
      [0, 3.2],
      [3.2, 1.5],
      [5, -2.8],
    ],
  ] as number[][][]
  for (const road of roads)
    for (let i = 0; i < road.length - 1; i++) {
      const a = road[i],
        b = road[i + 1],
        length = Math.hypot(b[0] - a[0], b[1] - a[1])
      for (let n = 0; n < length * 5; n++) {
        const t = n / (length * 5),
          x = THREE.MathUtils.lerp(a[0], b[0], t),
          z = THREE.MathUtils.lerp(a[1], b[1], t)
        const tile = box(
          [x, heightAt(x, z) + 0.025, z],
          [0.65, 0.045, 0.3],
          track,
          site,
        )
        tile.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2
      }
    }
  for (const [x, z] of [[-3.8, -1.6]])
    box([x, heightAt(x, z) + 0.05, z], [2.6, 0.1, 2.2], '#DED5BF', site)
  function vehicle(x: number, z: number, color: string, scale = 1) {
    const group = new THREE.Group()
    group.position.set(x, heightAt(x, z), z)
    group.scale.setScalar(scale)
    equipment.add(group)
    box([0, 0.43, 0], [1.4, 0.28, 0.66], color, group)
    box([0.28, 0.75, 0], [0.6, 0.4, 0.62], color, group)
    box([0.31, 0.79, 0.32], [0.4, 0.22, 0.025], '#9BB8BD', group)
    box([-0.45, 0.62, 0], [0.48, 0.12, 0.58], pale, group)
    for (const px of [-0.44, 0.46])
      for (const pz of [-0.37, 0.37]) {
        const wheel = mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12),
          dark,
          [px, 0.25, pz],
          group,
        )
        wheel.rotation.x = Math.PI / 2
      }
  }
  // One persistent job: rig, collar, support vehicle and recovered-core context.
  const drillingJob = new THREE.Group()
  drillingJob.name = 'drilling-job'
  equipment.add(drillingJob)
  // Contractor rig and contractor support vehicle at the same pad.
  const rigY = heightAt(-3.8, -1.6)
  box(
    [-3.8, rigY + 0.42, -1.6],
    [1.65, 0.45, 0.95],
    config.accentColor,
    drillingJob,
  )
  for (const z of [-2.12, -1.08])
    box([-3.8, rigY + 0.2, z], [1.9, 0.2, 0.2], dark, drillingJob)
  const mast = new THREE.Group()
  mast.position.set(-4.2, rigY + 0.55, -1.6)
  mast.rotation.z = -0.15
  drillingJob.add(mast)
  for (const z of [-0.22, 0.22])
    box([0, 1.6, z], [0.12, 3.2, 0.12], config.accentColor, mast)
  for (let y = 0; y < 3.2; y += 0.4) {
    const rung = box([0, y, 0], [0.1, 0.07, 0.5], config.accentColor, mast)
    rung.rotation.x = 0.45
  }
  box([0.02, 1.25, 0], [0.06, 3.7, 0.06], dark, mast)
  box(
    [-3.3, rigY + 0.78, -1.6],
    [0.6, 0.35, 0.75],
    config.accentColor,
    drillingJob,
  )
  vehicle(-1.8, -0.9, pale, 0.9)
  // Core shed, open workbench and individual trays of recovered core.
  const sx = 3.6,
    sz = 0.5,
    sy = heightAt(sx, sz)
  // Open core shed: a traversable centre aisle with benches on either side.
  for (const x of [sx - 2.5, sx + 2.5]) {
    for (const z of [-1.5, 0.5, 2.5])
      box([x, sy + 1.4, z], [0.1, 2.8, 0.1], slate)
    box([x, sy + 2.8, sz], [0.12, 0.12, 4.2], slate)
  }
  for (const z of [-1.5, 0.5, 2.5]) {
    for (const side of [-1, 1]) {
      const beam = box(
        [sx + side * 1.25, sy + 3.15, z],
        [2.6, 0.08, 0.08],
        slate,
      )
      beam.rotation.z = -side * 0.27
    }
    box([sx, sy + 2.8, z], [5.1, 0.07, 0.07], slate)
  }
  box([sx, sy + 3.5, sz], [0.08, 0.08, 4.2], slate)
  for (const side of [-1, 1]) {
    const x = sx + side * 1.7
    box([x, sy + 0.85, sz], [1, 0.1, 3.5], slate)
    for (const z of [-0.9, 1.9])
      for (const dx of [-0.4, 0.4])
        box([x + dx, sy + 0.4, z], [0.05, 0.8, 0.05], slate)
    for (let t = 0; t < 7; t++) {
      const z = -1 + t * 0.45
      box([x, sy + 0.96, z], [0.8, 0.1, 0.36], track)
      for (let c = 0; c < 4; c++) {
        const core = mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.65, 8),
          '#9B8C78',
          [x, sy + 1.04, z + (c - 1.5) * 0.08],
        )
        core.rotation.z = Math.PI / 2
      }
    }
  }
  box([2.3, sy + 0.2, 3.2], [0.65, 0.4, 0.55], track)
  box([2.9, sy + 0.15, 3.3], [0.5, 0.3, 0.5], pale)
  // Keep the foreground open around the featured job. Site administration is
  // represented by the connected records, not a second orange vehicle or office.
  // Low, sparse vegetation leaves the majority of the property undisturbed.
  for (let i = 0; i < 62; i++) {
    const x = Math.sin(i * 83.17) * 8.3,
      z = Math.cos(i * 51.13) * 5.4
    if ((x > -5.5 && x < 6 && z > -3.8) || (x < -4 && z > 1)) continue
    const y = heightAt(x, z),
      s = 0.3 + (Math.sin(i * 9) + 1) * 0.2
    mesh(new THREE.ConeGeometry(s, s * 1.8, 5), '#94A99A', [x, y + s, z], site)
  }
  // Subtle dashed property boundary and a dashed route to an external laboratory.
  function line(
    points: number[][],
    color: string,
    dashed = true,
    parent = site,
  ) {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map((p) => new THREE.Vector3(...(p as [number, number, number]))),
    )
    const m = dashed
      ? new THREE.LineDashedMaterial({
          color,
          dashSize: 0.16,
          gapSize: 0.12,
          transparent: true,
          opacity: 0.7,
        })
      : new THREE.LineBasicMaterial({ color })
    const l = new THREE.Line(geometry, m)
    l.computeLineDistances()
    parent.add(l)
    return l
  }
  line(
    [
      [-8, 0.7, -5],
      [8, 0.7, -5],
      [8, 0.7, 5],
      [-8, 0.7, 5],
      [-8, 0.7, -5],
    ],
    '#718F82',
  )
  const jobAnchor = new THREE.Vector3(-3.8, rigY + 0.78, -1.6)
  const jobOutline = new THREE.Group()
  site.add(jobOutline)
  line(
    [
      [-5.2, rigY + 0.12, -2.9],
      [-2.3, rigY + 0.12, -2.9],
      [-2.3, rigY + 0.12, -0.35],
      [-5.2, rigY + 0.12, -0.35],
      [-5.2, rigY + 0.12, -2.9],
    ],
    config.accentColor,
    false,
    jobOutline,
  )
  // A collar ring identifies the same drill location from every camera angle.
  const collar = Array.from({ length: 49 }, (_, i) => {
    const angle = (i / 48) * Math.PI * 2
    return [
      -4.15 + Math.cos(angle) * 0.23,
      rigY + 0.13,
      -1.6 + Math.sin(angle) * 0.23,
    ]
  })
  line(collar, config.accentColor, false, jobOutline)
  const dispatch = line(
    [
      [2.7, 1, 2.4],
      [5.8, 1.1, 3],
      [9.8, 1.1, 2.8],
    ],
    config.accentColor,
  )
  const lab = new THREE.Group()
  lab.position.set(10, 0, 2.6)
  site.add(lab)
  box([0, 0.45, 0], [1.3, 0.9, 1], pale, lab)
  box([0, 0.95, 0], [1.5, 0.12, 1.2], slate, lab)
  // Indicative future footprints retain the original property, not an operating mine.
  for (const [x, z, w, d] of [
    [-4, 2, 2.8, 1.6],
    [4, -3, 3, 2],
    [2, -1, 2, 1.2],
  ]) {
    const y = 0.85
    line(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y, z + d],
        [x, y, z + d],
        [x, y, z],
      ],
      config.accentColor,
      true,
      development,
    )
    box([x + w / 2, 0.65, z + d / 2], [w, 0.1, d], '#D4C8B7', development)
  }
  site.add(equipment, development)
  site.updateMatrixWorld(true)
  function dispose() {
    const geometries = new Set<THREE.BufferGeometry>(),
      mats = new Set<THREE.Material>()
    for (const root of [site, development, dispatch])
      root.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) {
          geometries.add(o.geometry)
          ;(Array.isArray(o.material) ? o.material : [o.material]).forEach(
            (m) => mats.add(m),
          )
        }
      })
    geometries.forEach((g) => g.dispose())
    mats.forEach((m) => m.dispose())
  }
  return {
    site,
    equipment,
    drillingJob,
    jobAnchor,
    jobOutline,
    development,
    dispatch,
    lab,
    dispose,
  }
}
