import type * as Three from 'three'
import type { OrbitControls as Controls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { CameraPose } from '../types'

/** Shared camera behavior for the studio and standalone ore asset. */
export function createWaterfallCameraControls(
  THREE: typeof Three,
  OrbitControls: typeof Controls,
  camera: Three.OrthographicCamera,
  element: HTMLElement,
  onChange: (pose: CameraPose) => void,
  onInteracting: (active: boolean) => void,
) {
  const controls = new OrbitControls(camera, element)
  controls.rotateSpeed = 0.62
  controls.panSpeed = 0.72
  controls.zoomSpeed = 0.8
  controls.screenSpacePanning = true
  controls.zoomToCursor = true
  controls.minZoom = 0.5
  controls.maxZoom = 4
  controls.minPolarAngle = THREE.MathUtils.degToRad(5)
  controls.maxPolarAngle = THREE.MathUtils.degToRad(175)
  controls.dampingFactor = 0.09
  let applying = false, lastKey = '', lastInputKey = '', lastWidth = 0, lastHeight = 0
  const pendingPoses = new Set<string>()
  const values = (pose: CameraPose, enabled: boolean) => enabled
    ? [true, pose.cameraAzimuth, pose.cameraElevation, pose.cameraTargetX, pose.cameraTargetY, pose.cameraTargetZ, pose.cameraZoom]
    : [false, 0, 0, 0, 0, 0, 1]
  const emit = () => {
    if (applying || !controls.enabled) return
    const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    const precise = (value: number) => Math.round(value * 1e10) / 1e10
    const pose = {
      cameraAzimuth: precise(THREE.MathUtils.radToDeg(spherical.theta)),
      cameraElevation: precise(90 - THREE.MathUtils.radToDeg(spherical.phi)),
      cameraTargetX: precise(controls.target.x), cameraTargetY: precise(controls.target.y), cameraTargetZ: precise(controls.target.z),
      cameraZoom: precise(camera.zoom),
    }
    const key = JSON.stringify(values(pose, true))
    if (key === lastKey) return
    lastKey = key
    pendingPoses.add(key)
    // Keep unacknowledged snapshots bounded when a consumer does not sync back.
    if (pendingPoses.size > 256) pendingPoses.delete(pendingPoses.values().next().value!)
    onChange(pose)
  }
  const start = () => { element.classList.add('is-grabbing'); onInteracting(true) }
  const end = () => { element.classList.remove('is-grabbing'); onInteracting(false) }
  const contextMenu = (event: Event) => { if (controls.enabled) event.preventDefault() }
  controls.addEventListener('change', emit)
  controls.addEventListener('start', start)
  controls.addEventListener('end', end)
  element.addEventListener('contextmenu', contextMenu)
  return {
    sync(pose: CameraPose, enabled: boolean, width: number, height: number) {
      const key = JSON.stringify(values(pose, enabled))
      // React can return an older emitted pose after controls have advanced.
      // Acknowledge that snapshot without rewinding the live camera or damping.
      const feedback = key === lastInputKey || pendingPoses.has(key)
      if (pendingPoses.has(key)) {
        for (const pending of pendingPoses) {
          pendingPoses.delete(pending)
          if (pending === key) break
        }
      }
      lastInputKey = key
      const resetPose = controls.enabled !== enabled || (!feedback && key !== lastKey)
      if (!resetPose && width === lastWidth && height === lastHeight) return false
      applying = true
      if (resetPose) {
        pendingPoses.clear()
        // Clear pending damping before resetting or switching back to the flat chart.
        controls.enableDamping = false
        controls.update()
        const [, azimuth, elevation, x, y, z, zoom] = values(pose, enabled) as [boolean, number, number, number, number, number, number]
        controls.target.set(x, y, z)
        camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(new THREE.Spherical(
          14, THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimuth),
        )))
        camera.zoom = zoom
        camera.lookAt(controls.target)
        controls.enabled = enabled
        controls.update()
        controls.enableDamping = enabled
        lastKey = key
      }
      const aspect = width / Math.max(1, height)
      const halfHeight = Math.max(5, 6.8 / aspect)
      camera.left = -halfHeight * aspect; camera.right = -camera.left
      camera.top = halfHeight; camera.bottom = -halfHeight
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      lastWidth = width; lastHeight = height
      applying = false
      return resetPose
    },
    update() {
      if (!controls.enabled) return
      controls.update()
      // OrbitControls stops emitting before the last subpixel damping changes.
      // Save those changes too so exports preserve the final rendered camera.
      emit()
    },
    dispose() {
      controls.removeEventListener('change', emit)
      controls.removeEventListener('start', start)
      controls.removeEventListener('end', end)
      element.removeEventListener('contextmenu', contextMenu)
      element.classList.remove('is-grabbing')
      controls.dispose()
    },
  }
}
