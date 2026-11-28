import * as THREE from 'three'
import { createTruckModel, type TruckKind } from './truckModels'
import type { WaveConfig } from '../types'

const triangleCache: Partial<Record<TruckKind, Float32Array>> = {}

/** Exact exterior triangles shared by the solid reference model and dot target. */
export function buildTruckOcclusionPositions(kind: TruckKind) {
  if (triangleCache[kind]) return triangleCache[kind]
  const model = createTruckModel(kind)
  const attributes: THREE.BufferAttribute[] = []
  let length = 0
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    const position = object.geometry.getAttribute('position') as THREE.BufferAttribute
    attributes.push(position)
    length += position.array.length
  })
  const positions = new Float32Array(length)
  let offset = 0
  for (const attribute of attributes) {
    positions.set(attribute.array, offset)
    offset += attribute.array.length
  }
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    materials.forEach((material) => material.dispose())
  })
  triangleCache[kind] = positions
  return positions
}

type TruckTransform = Pick<WaveConfig,
  'fieldWidth' | 'scale' | 'morphScale' | 'morphOffsetX' | 'morphOffsetY' | 'morphOffsetZ'
  | 'morphRotationX' | 'morphRotationY' | 'morphRotationZ'>

/**
 * Self-contained factory: exports serialize the same implementation, avoiding a
 * separate renderer that can drift from the Studio's target transform.
 */
export function createTruckDepthController(
  three: typeof THREE,
  renderer: THREE.WebGLRenderer,
  triangles: Float32Array,
) {
  const target = new three.WebGLRenderTarget(1024, 1024, {
    minFilter: three.NearestFilter,
    magFilter: three.NearestFilter,
    depthBuffer: true,
    stencilBuffer: false,
  })
  target.depthTexture = new three.DepthTexture(1024, 1024, three.UnsignedIntType)
  target.depthTexture.minFilter = three.NearestFilter
  target.depthTexture.magFilter = three.NearestFilter
  const geometry = new three.BufferGeometry()
  geometry.setAttribute('position', new three.BufferAttribute(triangles, 3))
  const material = new three.MeshBasicMaterial({
    side: three.DoubleSide,
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
  })
  const mesh = new three.Mesh(geometry, material)
  mesh.frustumCulled = false
  const scene = new three.Scene()
  scene.add(mesh)
  const previousCamera = new Float64Array(32).fill(Number.NaN)
  const previousTransform = new Float64Array(9).fill(Number.NaN)
  const parameters = new Float64Array(9)
  let renderCount = 0
  return {
    texture: target.depthTexture,
    get renderCount() { return renderCount },
    update(config: TruckTransform, camera: THREE.Camera) {
      camera.updateMatrixWorld()
      parameters[0] = config.fieldWidth
      parameters[1] = config.scale
      parameters[2] = config.morphScale
      parameters[3] = config.morphOffsetX
      parameters[4] = config.morphOffsetY
      parameters[5] = config.morphOffsetZ
      parameters[6] = config.morphRotationX
      parameters[7] = config.morphRotationY
      parameters[8] = config.morphRotationZ
      let changed = false
      for (let index = 0; index < 9; index += 1) {
        if (parameters[index] !== previousTransform[index]) changed = true
      }
      for (let index = 0; index < 16; index += 1) {
        if (previousCamera[index] !== camera.matrixWorld.elements[index]
          || previousCamera[index + 16] !== camera.projectionMatrix.elements[index]) changed = true
      }
      if (!changed) return false
      previousTransform.set(parameters)
      previousCamera.set(camera.matrixWorld.elements, 0)
      previousCamera.set(camera.projectionMatrix.elements, 16)
      mesh.position.set(
        config.morphOffsetX * config.scale,
        config.morphOffsetY * config.scale,
        config.morphOffsetZ * config.scale,
      )
      mesh.rotation.set(
        config.morphRotationX * Math.PI / 180,
        config.morphRotationY * Math.PI / 180,
        config.morphRotationZ * Math.PI / 180,
      )
      mesh.scale.setScalar(config.fieldWidth * .78 * config.morphScale * config.scale)
      const previousTarget = renderer.getRenderTarget()
      const previousScissor = renderer.getScissorTest()
      renderer.setRenderTarget(target)
      renderer.setScissorTest(false)
      renderer.clear(true, true, false)
      renderer.render(scene, camera)
      renderer.setRenderTarget(previousTarget)
      renderer.setScissorTest(previousScissor)
      renderCount += 1
      return true
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      target.dispose()
    },
  }
}
