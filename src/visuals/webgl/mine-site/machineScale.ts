import type { Object3D } from 'three'
import type { ModelKind } from './models'
import { isVehicleKind } from './vehiclePlacement'

/** Use the original lot proportions (multiplier 1) for vehicles and machinery.
 * Buildings, storage, site fixtures and landscape retain their source scale. */
export function usesMachineScale(kind: ModelKind) {
  return isVehicleKind(kind) || ['rig', 'generator', 'light', 'weather', 'treatment', 'fuel'].includes(kind)
}

/** Resize the complete assembly uniformly about its bearing plane. The industrial
 * machine datum is the slab top, so move it with the slab to keep its bottom grounded. */
export function applyMachineScale(root: Object3D, kind: ModelKind, scale: number) {
  if (!usesMachineScale(kind)) return
  root.scale.multiplyScalar(scale)
  if (kind === 'treatment' || kind === 'fuel') root.position.y = .06 + (root.position.y - .06) * scale
  root.userData.machineScale = scale
}
