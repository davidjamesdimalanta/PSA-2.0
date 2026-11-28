import * as THREE from 'three'

// A continuous arc around one contractor job keeps its mast and collar in view.
// The camera approaches, passes the front of the rig, then widens for reporting.
// It never enters unrelated buildings or changes the object being followed.
const waypoints = [
  { at: 0, eye: [-11, 3.8, 9], look: [-3.8, 1.5, -1.6] },
  { at: 1, eye: [-7.8, 2.8, 5.8], look: [-3.8, 1.5, -1.6] },
  { at: 2, eye: [-1.2, 3.0, 6.3], look: [-3.8, 1.5, -1.6] },
  { at: 3, eye: [1.6, 5.4, 12], look: [-3.8, 1.5, -1.6] },
  { at: 4, eye: [11, 9, 16], look: [0, 0, 0] },
]
export function sampleCampaignCamera(progress: number) {
  const p = THREE.MathUtils.clamp(progress, 0, 4)
  const next = waypoints.findIndex((waypoint) => waypoint.at > p)
  const from =
    waypoints[next < 0 ? waypoints.length - 1 : Math.max(0, next - 1)]
  const to = waypoints[next < 0 ? waypoints.length - 1 : next]
  const fraction = to.at === from.at ? 0 : (p - from.at) / (to.at - from.at)
  const eased = fraction * fraction * (3 - 2 * fraction)
  return {
    eye: new THREE.Vector3(...from.eye).lerp(
      new THREE.Vector3(...to.eye),
      eased,
    ),
    look: new THREE.Vector3(...from.look).lerp(
      new THREE.Vector3(...to.look),
      eased,
    ),
  }
}
