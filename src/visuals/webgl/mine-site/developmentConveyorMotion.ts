import {
  Box3, BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Group, LineSegments, MathUtils, Sphere, Vector3, type Object3D,
} from 'three'
import type { BatchRange, InkMaterials, Linework } from './linework'

const belts = [
  { partId: '9326:496014', start: .15 }, // Screen to product pile
  { partId: '9364:506247', start: .65 }, // Crusher-to-screen feed
  { partId: 'crusher-and-conveyor.main-discharge-conveyor-continuous-discharge-belt', start: 1.15 },
]
const beltSpeed = 4.25 // Studio units per animation second
const markerPitch = 3.8

/** Read the long upper span from the emitted belt, excluding the return run,
 * rolled ends, and safety paint on the edges. All three authored belts discharge along +X. */
function carryRun(positions: number[], range: BatchRange) {
  const triangles = []
  for (let i = range.start * 3; i < (range.start + range.count) * 3; i += 9) {
    const a = new Vector3().fromArray(positions, i)
    const b = new Vector3().fromArray(positions, i + 3)
    const c = new Vector3().fromArray(positions, i + 6)
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if (normal.y < .8) continue
    const length = Math.max(a.x, b.x, c.x) - Math.min(a.x, b.x, c.x)
    triangles.push({ a, b, c, normal, length, height: (a.y + b.y + c.y) / 3 })
  }

  // The inner and return faces can be equally long. The carry face has the
  // highest centre at equal length.
  const longest = Math.max(...triangles.map(triangle => triangle.length))
  const span = triangles.filter(triangle => longest - triangle.length < 1e-5)
  const top = span.sort((a, b) => b.height - a.height)[0]
  if (!top || top.length < 1) return

  const corners: Vector3[] = []
  for (const { a, b, c, normal } of span) {
    if (normal.dot(top.normal) < .99999) continue
    if (Math.abs(a.clone().sub(top.a).dot(top.normal)) > 1e-5) continue
    for (const point of [a, b, c]) {
      if (!corners.some(corner => corner.distanceToSquared(point) < 1e-10)) corners.push(point)
    }
  }
  if (corners.length !== 4) return

  corners.sort((a, b) => a.x - b.x || a.z - b.z)
  const [tailFar, tailNear, headFar, headNear] = corners
  const length = tailFar.distanceTo(headFar)
  // Give the surface strokes enough depth separation to avoid z-fighting.
  for (const corner of corners) corner.addScaledVector(top.normal, .008)
  return { tailFar, tailNear, headFar, headNear, length }
}

/** Illustrative unloaded belt check. Short surface marks show the direction
 * of travel without changing the belt silhouette or depicting aggregate flow. */
export function createDevelopmentConveyorMotion(parent: Object3D, work: Linework, materials: InkMaterials): (time: number, activity: number) => void {
  const runs = belts.flatMap(({ partId, start }) => {
    const range = work.ranges.structure.faces?.find(range => range.partId === partId)
    if (!range) return []
    const span = carryRun(work.layers.structure.faces, range)
    if (!span) return []
    return [{ ...span, range, start, marks: Math.max(2, Math.round(span.length / markerPitch)) }]
  })

  if (!runs.length) return () => {}

  const group = new Group()
  group.name = 'Development / Unloaded conveyor check'
  const position = new Float32BufferAttribute(runs.reduce((size, run) => size + run.marks * 6, 0), 3)
  position.setUsage(DynamicDrawUsage)
  const geometry = new BufferGeometry().setAttribute('position', position)
  const marks = new LineSegments(geometry, materials.activity.line)
  marks.name = 'Carry belt travel'
  marks.userData.primitive = 'lines'
  marks.userData.ink = 'activity'
  let index = 0
  marks.userData.partRanges = runs.map(({ range, marks }) => {
    const owner = {
      ...range, featureId: range.partId + '/travel', hostPartId: range.partId,
      start: index, count: marks * 2,
    }
    index += owner.count
    return owner
  })
  // Bounds encompass the full travel of all marks, so culling never depends
  // on which frame first filled the buffer.
  const corners = runs.flatMap(run => [run.tailFar, run.tailNear, run.headFar, run.headNear])
  geometry.boundingSphere = new Box3().setFromPoints(corners).getBoundingSphere(new Sphere())
  group.add(marks)
  group.visible = false
  parent.add(group)

  const far = new Vector3(), near = new Vector3(), point = new Vector3()
  return (time: number, activity: number) => {
    group.visible = activity > 0 && runs.some(run => time > run.start)
    if (!group.visible) return
    let vertex = 0
    for (const run of runs) {
      const elapsed = Math.max(0, time - run.start)
      const strength = Math.min(activity, 1) * MathUtils.smoothstep(elapsed, 0, .65)
      const distance = beltSpeed * elapsed
      for (let i = 0; i < run.marks; i++) {
        const t = (distance / run.length + (i + .33) / run.marks) % 1
        far.lerpVectors(run.tailFar, run.headFar, t)
        near.lerpVectors(run.tailNear, run.headNear, t)
        // Shorten the mark as it reaches either drum so a wrap has no pop.
        const edge = MathUtils.smoothstep(Math.min(t, 1 - t), 0, .06)
        const halfWidth = .38 * strength * edge
        point.lerpVectors(far, near, .5 - halfWidth)
        position.setXYZ(vertex++, point.x, point.y, point.z)
        point.lerpVectors(far, near, .5 + halfWidth)
        position.setXYZ(vertex++, point.x, point.y, point.z)
      }
    }
    position.needsUpdate = true
  }
}
