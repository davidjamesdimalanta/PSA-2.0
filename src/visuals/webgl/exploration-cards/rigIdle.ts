import * as THREE from 'three'

/** Equal-pitch planar hairpin. The two straight end directions remain parallel
 * to the feed rail; moving the return end redistributes the bend along the
 * chain. Solve the bend station/width instead of stretching any rigid link. */
export function carrierPose(rest: THREE.Vector3[], stroke: number) {
  if (Math.abs(stroke) < 1e-12) return rest.map(p => p.clone())
  const up = rest[1].clone().sub(rest[0]).normalize(), normal = new THREE.Vector3(up.y, -up.x, 0)
  const lengths = rest.slice(1).map((p, i) => p.distanceTo(rest[i]))
  const end = rest.at(-1)!.clone().sub(rest[0]), target = [end.dot(up) - stroke, end.dot(normal)]
  const sum = (station: number, width: number) => {
    let along = 0, across = 0
    for (let i = 0; i < lengths.length; i++) {
      const angle = Math.PI * THREE.MathUtils.clamp((i - station + .5) / width, 0, 1)
      along += lengths[i] * Math.cos(angle); across += lengths[i] * Math.sin(angle)
    }
    return [along, across]
  }
  let station = 8 - stroke / (2 * lengths[0]), width = 8
  for (let iteration = 0; iteration < 16; iteration++) {
    const value = sum(station, width), error = value.map((v, i) => v - target[i])
    if (Math.hypot(...error) < 1e-10) break
    const epsilon = 1e-4, a = sum(station + epsilon, width), b = sum(station, width + epsilon)
    const j00 = (a[0] - value[0]) / epsilon, j10 = (a[1] - value[1]) / epsilon, j01 = (b[0] - value[0]) / epsilon, j11 = (b[1] - value[1]) / epsilon
    const determinant = j00 * j11 - j01 * j10
    if (Math.abs(determinant) < 1e-10) throw Error('Carrier bend could not be solved')
    station -= (j11 * error[0] - j01 * error[1]) / determinant
    width -= (-j10 * error[0] + j00 * error[1]) / determinant
  }
  const result = [rest[0].clone()]
  for (let i = 0; i < lengths.length; i++) {
    const angle = Math.PI * THREE.MathUtils.clamp((i - station + .5) / width, 0, 1)
    result.push(result[i].clone().addScaledVector(up, lengths[i] * Math.cos(angle)).addScaledVector(normal, lengths[i] * Math.sin(angle)))
  }
  if (result.at(-1)!.distanceTo(rest.at(-1)!.clone().addScaledVector(up, -stroke)) > 1e-7) throw Error('Carrier end detached from its carriage')
  return result
}

export function createRigIdle(root: THREE.Group) {
  const owner = (name: string) => { const o = root.getObjectByName(name); if (!o) throw Error(`Missing rig owner ${name}`); return o }
  const links = Array.from({ length: 28 }, (_, i) => {
    const name = `carrier-link-${String(i + 1).padStart(2, '0')}`, body = owner(name + '-body'), bar = owner(name + '-bar')
    const axis = body.userData.anatomy.landmarks.pivotCenters as number[][]
    const start = new THREE.Vector3().fromArray(axis[0]), end = new THREE.Vector3().fromArray(axis[1]), pivot = new THREE.Group()
    pivot.name = name + '/idle-joint'; pivot.position.copy(start); root.add(pivot); pivot.attach(body); pivot.attach(bar)
    return { pivot, start, end }
  })
  const rest = [links[0].start.clone(), ...links.map(l => l.end.clone())], up = rest[1].clone().sub(rest[0]).normalize()
  const head = new THREE.Group(); head.name = 'rig/idle-feed'; root.add(head)
  for (const id of ['feed.carriage', 'feed.head', 'feed.motor', 'feed.chuck', 'feed.rod', 'carrier-moving-mount', 'carrier-moving-strain-relief', 'carrier-guide-platform']) head.attach(owner(id))
  const spindles = ['feed.rod', 'feed.chuck'].map(id => {
    const o = owner(id), axis = o.userData.anatomy.landmarks.axis as number[][], pivot = new THREE.Group()
    pivot.name = id + '/spindle-joint'; pivot.position.fromArray(axis[0]); head.add(pivot); pivot.attach(o)
    return { pivot, axis: new THREE.Vector3().fromArray(axis[1]).sub(new THREE.Vector3().fromArray(axis[0])).normalize() }
  })
  const firstDirection = rest[1].clone().sub(rest[0]).normalize(), lastDirection = rest.at(-1)!.clone().sub(rest.at(-2)!).normalize()
  const pathFor = (points: THREE.Vector3[]) => [points[0].clone().addScaledVector(firstDirection, -.45), ...points, points.at(-1)!.clone().addScaledVector(lastDirection, .45)]
  const restPath = pathFor(rest)
  // Flexible services keep their original owners and topology. Skin only their
  // runtime position buffers to the articulated centerline, retaining radius.
  const hoses: { geometry: THREE.BufferGeometry; original: Float32Array; bindings: { segment: number; t: number; normal: number; across: number; along: number }[] }[] = []
  for (const id of ['carrier-hydraulic-a', 'carrier-hydraulic-b', 'carrier-control-cable']) owner(id).traverse(o => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Points)) return
    const geometry = o.geometry, positions = geometry.getAttribute('position'), original = new Float32Array(positions.array)
    const bindings = Array.from({ length: positions.count }, (_, i) => {
      const p = new THREE.Vector3().fromBufferAttribute(positions, i)
      let distance = Infinity, best = { segment: 0, t: 0, normal: 0, across: 0, along: 0 }
      for (let j = 0; j < restPath.length - 1; j++) {
        const d = restPath[j + 1].clone().sub(restPath[j]), t = THREE.MathUtils.clamp(p.clone().sub(restPath[j]).dot(d) / d.lengthSq(), 0, 1)
        const center = restPath[j].clone().addScaledVector(d, t), delta = p.clone().sub(center), candidate = delta.lengthSq()
        if (candidate < distance) { const tangent = d.normalize(); distance = candidate; best = { segment: j, t, normal: delta.dot(new THREE.Vector3(tangent.y, -tangent.x, 0)), across: delta.z, along: delta.dot(tangent) } }
      }
      return best
    })
    hoses.push({ geometry, original, bindings })
  })
  let stroke = 0, current = rest.map(p => p.clone())
  return {
    update(phase: number, activity: number) {
      // A calm downstroke and return, with a small twice-per-cycle pressure
      // variation. The chassis, stabilizers and mast do not bob or sway.
      const excursion = (1 - Math.cos(phase * Math.PI * 2)) / 2
      stroke = .95 * excursion * Math.min(activity, 1)
      current = carrierPose(rest, stroke); head.position.copy(up).multiplyScalar(-stroke)
      for (let i = 0; i < links.length; i++) {
        const link = links[i], from = link.end.clone().sub(link.start).normalize(), to = current[i + 1].clone().sub(current[i]).normalize()
        link.pivot.position.copy(current[i]); link.pivot.quaternion.setFromUnitVectors(from, to)
      }
      const turns = activity === 0 ? 0 : Math.max(1, Math.round(activity * 2))
      const spin = phase * Math.PI * 2 * turns + .10 * Math.sin(phase * Math.PI * 4) * Math.min(activity, 1)
      for (const s of spindles) s.pivot.quaternion.setFromAxisAngle(s.axis, spin)
      const path = pathFor(current), point = new THREE.Vector3()
      const tangents = path.slice(1).map((p, i) => p.clone().sub(path[i]).normalize())
      const normals = tangents.map(t => new THREE.Vector3(t.y, -t.x, 0))
      for (const hose of hoses) {
        const positions = hose.geometry.getAttribute('position')
        if (stroke === 0) (positions.array as Float32Array).set(hose.original)
        else for (let i = 0; i < hose.bindings.length; i++) {
          const b = hose.bindings[i]
          point.lerpVectors(path[b.segment], path[b.segment + 1], b.t).addScaledVector(normals[b.segment], b.normal).addScaledVector(tangents[b.segment], b.along); point.z += b.across
          positions.setXYZ(i, point.x, point.y, point.z)
        }
        positions.needsUpdate = true; hose.geometry.computeBoundingBox(); hose.geometry.computeBoundingSphere()
      }
    },
    inspect() {
      const actualStarts = links.map(l => l.pivot.localToWorld(new THREE.Vector3()))
      const actualEnds = links.map(l => l.pivot.localToWorld(l.end.clone().sub(l.start)))
      const fixed = root.localToWorld(rest[0].clone()), moving = head.localToWorld(rest.at(-1)!.clone())
      let hoseDisplacement = 0
      for (const hose of hoses) {
        const p = hose.geometry.getAttribute('position')
        for (let i = 0; i < p.count; i += 12) hoseDisplacement = Math.max(hoseDisplacement, Math.hypot(p.getX(i) - hose.original[i * 3], p.getY(i) - hose.original[i * 3 + 1], p.getZ(i) - hose.original[i * 3 + 2]))
      }
      return { stroke, head: head.position.toArray(), pins: current.map(p => p.toArray()), linkLengths: links.map(l => l.start.distanceTo(l.end)),
        maxPinGap: Math.max(0, ...actualEnds.slice(0, -1).map((p, i) => p.distanceTo(actualStarts[i + 1]))), fixedMountGap: fixed.distanceTo(actualStarts[0]), movingMountGap: moving.distanceTo(actualEnds.at(-1)!), hoseDisplacement,
        spindles: spindles.map(s => ({ name: s.pivot.name, quaternion: s.pivot.quaternion.toArray() })) }
    },
  }
}
