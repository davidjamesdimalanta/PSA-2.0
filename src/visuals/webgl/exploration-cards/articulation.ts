import * as THREE from 'three'
import { loopExcursion } from './stories'
import { createRigIdle } from './rigIdle'

/** Local presentation joints around existing physical owners. No geometry,
 * source IDs, features or shared model definitions are replaced or rewritten. */
export function articulate(root: THREE.Group, motion?: 'drive' | 'lift' | 'drill') {
  const wheels: { pivot: THREE.Group; radius: number }[] = []
  const rig = motion === 'drill' ? createRigIdle(root) : null
  const lift: THREE.Object3D[] = []
  if (motion === 'drive') {
    const tyres: THREE.Object3D[] = []
    root.traverse(o => { if (o instanceof THREE.Group && /\.tyre\./.test(o.userData.partId ?? '')) tyres.push(o) })
    for (const tyre of tyres) {
      const bounds = new THREE.Box3().setFromObject(tyre), center = bounds.getCenter(new THREE.Vector3())
      const pivot = new THREE.Group(); pivot.name = `${tyre.name}/rolling-joint`; pivot.position.copy(center)
      tyre.parent!.add(pivot); pivot.attach(tyre)
      const rim = root.getObjectByName(tyre.name.replace('.tyre.', '.rim.'))
      if (rim) pivot.attach(rim)
      wheels.push({ pivot, radius: bounds.getSize(new THREE.Vector3()).y / 2 })
    }
  }
  if (motion === 'lift') {
    const carriage = root.getObjectByName('forklift/fork-carriage')
    if (!carriage) throw Error('Native forklift carriage is missing')
    lift.push(carriage)
    // Direct visual stroke: rod retains >1.2 units engagement in the barrel at
    // maximum .6-unit lift; guide rollers remain within the native mast rails.
    for (const name of ['forklift.lift-rod', 'forklift.rod-crosshead']) {
      const owner = root.getObjectByName(name); if (!owner) throw Error(`Missing ${name}`); lift.push(owner)
    }
  }
  return {
    update(phase: number, activity = 1) {
      const excursion = loopExcursion(phase)
      const travel = motion === 'drive' ? 3 * excursion * activity : 0
      for (const { pivot, radius } of wheels) pivot.rotation.z = -travel / radius
      for (const owner of lift) owner.position.y = .6 * excursion * Math.min(activity, 1)
      rig?.update(phase, activity)
      return travel
    },
    inspect() { return { wheels: wheels.map(w => ({ name: w.pivot.name, angle: w.pivot.rotation.z })), lift: lift.map(o => ({ name: o.name, y: o.position.y })), spindles: rig?.inspect().spindles ?? [], rig: rig?.inspect() ?? null } },
  }
}
