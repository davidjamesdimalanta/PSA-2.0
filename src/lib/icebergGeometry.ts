import { Vector3 } from 'three'

export type IcebergPartData = {
  volume: number
  edges: { position: number[]; normal: number[]; adjacent: number[]; trace: number[] }
  dots: { position: number[]; size: number[]; trace: number[] }
}

export type IcebergData = { tip: IcebergPartData; body: IcebergPartData }
type Part = 'tip' | 'body'
const SIDES = 64
const LEVELS = 24
const CUT_HEIGHT = 0.65
const round = (value: number) => Math.round(value * 10000) / 10000

function radiusAt(part: Part, t: number) {
  const profile = part === 'tip'
    ? [3.15, 2.75, 2.1, 1.3, 0.58, 0]
    : [3.15, 4.3, 4.55, 3.65, 2.15, 0]
  const position = Math.min(1, Math.max(0, t)) * (profile.length - 1)
  const index = Math.min(profile.length - 2, Math.floor(position))
  const u = position - index
  const a = profile[Math.max(0, index - 1)]
  const b = profile[index]
  const c = profile[index + 1]
  const d = profile[Math.min(profile.length - 1, index + 2)]
  return Math.max(0, 0.5 * ((2 * b) + (-a + c) * u
    + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u))
}

function radialShape(angle: number, t: number) {
  // Subtle irregularity keeps the volume organic without planar ice facets.
  return 1 + 0.045 * Math.sin(3 * angle + 0.4 + t * 0.5)
    + 0.025 * Math.sin(5 * angle - 0.9)
}

function centerAt(part: Part, t: number) {
  return part === 'tip' ? [0.15 * t, -0.55 * t] : [-0.3 * t, 0.8 * t]
}

function surfacePoint(part: Part, t: number, angle: number) {
  const [x, z] = centerAt(part, t)
  const radius = radiusAt(part, t) * radialShape(angle, t)
  return new Vector3(x + radius * Math.cos(angle),
    CUT_HEIGHT + t * (part === 'tip' ? 3.35 : -7.35),
    z + radius * Math.sin(angle) * 0.8)
}

function halton(index: number, base: number) {
  let fraction = 1, value = 0
  while (index > 0) {
    fraction /= base
    value += fraction * (index % base)
    index = Math.floor(index / base)
  }
  return value
}

function buildPart(part: Part, density: number): IcebergPartData {
  const vertices: Vector3[] = []
  const edges = new Map<string, { a: number; b: number; normals: Vector3[] }>()
  let volume = 0
  const addFace = (a: number, b: number, c: number) => {
    // Ring winding is reversed below the shared cut plane.
    if (part === 'body') [b, c] = [c, b]
    const normal = vertices[b].clone().sub(vertices[a]).cross(vertices[c].clone().sub(vertices[a])).normalize()
    volume += vertices[a].dot(vertices[b].clone().cross(vertices[c])) / 6
    for (const [start, end] of [[a, b], [b, c], [c, a]]) {
      const key = `${Math.min(start, end)}:${Math.max(start, end)}`
      const edge = edges.get(key)
      if (edge) edge.normals.push(normal)
      else edges.set(key, { a: start, b: end, normals: [normal] })
    }
  }
  for (let level = 0; level < LEVELS; level++) {
    for (let side = 0; side < SIDES; side++) {
      vertices.push(surfacePoint(part, level / LEVELS, side / SIDES * Math.PI * 2))
    }
  }
  const pole = vertices.push(surfacePoint(part, 1, 0)) - 1
  const cap = vertices.push(new Vector3(0, CUT_HEIGHT, 0)) - 1
  for (let level = 0; level < LEVELS; level++) {
    for (let side = 0; side < SIDES; side++) {
      const a = level * SIDES + side
      const b = level * SIDES + (side + 1) % SIDES
      if (level === LEVELS - 1) addFace(a, pole, b)
      else {
        addFace(a, a + SIDES, b)
        addFace(b, a + SIDES, b + SIDES)
      }
      if (level === 0) addFace(cap, a, b)
    }
  }

  const data: IcebergPartData = {
    volume: Math.abs(volume),
    edges: { position: [], normal: [], adjacent: [], trace: [] },
    dots: { position: [], size: [], trace: [] },
  }
  for (const { a, b, normals } of edges.values()) {
    const [normal, adjacent = normal] = normals
    if (normal.dot(adjacent) > 0.999999) continue
    for (const index of [a, b]) {
      const point = vertices[index]
      data.edges.position.push(...point.toArray().map(round))
      data.edges.normal.push(...normal.toArray().map(round))
      data.edges.adjacent.push(...adjacent.toArray().map(round))
      const middleY = part === 'tip' ? 1.8 : -2.3
      data.edges.trace.push((Math.atan2(point.x, point.y - middleY) / (Math.PI * 2) + 1) % 1)
    }
  }

  // Uniform samples throughout the solid: not a surface shell or a screen fill.
  // The deterministic sequence is stable under density edits and export/replay.
  const count = Math.round(data.volume * 30 * density)
  for (let index = 1; data.dots.size.length < count; index++) {
    const t = halton(index, 3)
    const x = (halton(index, 2) - 0.5) * 10.6
    const z = (halton(index, 5) - 0.5) * 9.6
    const [cx, cz] = centerAt(part, t)
    const localX = x - cx, localZ = (z - cz) / 0.8
    const angle = Math.atan2(localZ, localX)
    if (Math.hypot(localX, localZ) >= radiusAt(part, t) * radialShape(angle, t)) continue
    data.dots.position.push(round(x), round(CUT_HEIGHT + t * (part === 'tip' ? 3.35 : -7.35)), round(z))
    data.dots.size.push(round(0.7 + halton(index, 7) * 0.5))
    data.dots.trace.push(round(halton(index, 11)))
  }
  return data
}

let cached: { density: number; tipDensity: number; data: IcebergData } | undefined

export function buildIcebergData(density = 1.45, tipDensity = 0.25): IcebergData {
  density = Math.max(0.35, Math.min(2, density))
  tipDensity = Math.max(0.1, Math.min(0.65, tipDensity))
  if (cached?.density === density && cached.tipDensity === tipDensity) return cached.data
  const data = { body: buildPart('body', density), tip: buildPart('tip', density * tipDensity) }
  cached = { density, tipDensity, data }
  return data
}
