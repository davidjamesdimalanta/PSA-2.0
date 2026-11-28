import * as THREE from 'three'

/** Project the orthographic viewport onto the ground, including shallow and panned views. */
export function terrainGroundBounds(camera: THREE.OrthographicCamera, height = .012) {
  camera.updateMatrixWorld()
  const direction = camera.getWorldDirection(new THREE.Vector3())
  const bounds = new THREE.Box3()
  let near = camera.near, far = camera.far
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const point = new THREE.Vector3(x, y, 0).unproject(camera)
    point.addScaledVector(direction, (height - point.y) / direction.y)
    bounds.expandByPoint(point)
    const depth = -point.clone().applyMatrix4(camera.matrixWorldInverse).z
    near = Math.min(near, depth - 1)
    far = Math.max(far, depth + 1)
  }
  // A margin keeps the mesh boundary outside the antialiased viewport edge.
  bounds.expandByScalar(1)
  return { bounds, near, far }
}
