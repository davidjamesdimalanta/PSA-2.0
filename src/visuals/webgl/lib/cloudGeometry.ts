import * as THREE from 'three'
import type { WaveConfig } from '../types'

export const CLOUD_STREAK_MAX_SEGMENTS = 8
export const CLOUD_STREAK_POOL_SIZE = 320

export type CloudGeometryOptions = {
  width: number
  height: number
  depth: number
  edgeSoftness: number
  lobeDefinition: number
}

export function getCloudGeometryOptions(config: WaveConfig): CloudGeometryOptions {
  return {
    width: config.fieldWidth,
    height: config.fieldHeight,
    depth: config.cloudDepth,
    edgeSoftness: config.cloudEdgeSoftness,
    lobeDefinition: config.cloudLobeDefinition,
  }
}

type CloudLobe = {
  center: readonly [number, number, number]
  scale: readonly [number, number, number]
}

const CLOUD_LOBES: readonly CloudLobe[] = [
  { center: [-0.29, -0.02, 0.03], scale: [0.27, 0.27, 0.22] },
  { center: [-0.08, 0.18, -0.02], scale: [0.31, 0.32, 0.24] },
  { center: [0.20, 0.08, 0.02], scale: [0.30, 0.29, 0.25] },
  { center: [0.34, -0.12, -0.05], scale: [0.24, 0.22, 0.20] },
  { center: [-0.10, -0.22, 0.08], scale: [0.37, 0.22, 0.21] },
  { center: [0.12, -0.23, -0.10], scale: [0.34, 0.20, 0.23] },
] as const

export function cloudHash(index: number, salt = 0) {
  let value = (index + Math.imul(salt + 1, 0x9e3779b9)) >>> 0
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad)
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97)
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296
}

function gaussian(index: number, salt: number) {
  const first = Math.max(cloudHash(index, salt), 0.000001)
  const second = cloudHash(index, salt + 1)
  return Math.sqrt(-2 * Math.log(first)) * Math.cos(Math.PI * 2 * second)
}

function boundedGaussian(index: number, salt: number) {
  return Math.tanh(gaussian(index, salt) * 0.62)
}

export function buildCloudPositions(
  pointCount: number,
  options: CloudGeometryOptions,
) {
  const positions = new Float32Array(pointCount * 3)
  const edgeSoftness = THREE.MathUtils.clamp(options.edgeSoftness, 0, 1)
  const lobeDefinition = THREE.MathUtils.clamp(options.lobeDefinition, 0, 1)
  const edgeScale = THREE.MathUtils.lerp(0.76, 1.28, edgeSoftness)
  const centerScale = THREE.MathUtils.lerp(0.42, 1.22, lobeDefinition)
  const lobeScale = THREE.MathUtils.lerp(1.16, 0.92, lobeDefinition)

  for (let index = 0; index < pointCount; index += 1) {
    const lobe = CLOUD_LOBES[Math.floor(cloudHash(index, 2) * CLOUD_LOBES.length)]
    const densityBias = 0.74 + cloudHash(index, 8) * 0.36
    const spread = densityBias * edgeScale * lobeScale
    const x = lobe.center[0] * centerScale
      + boundedGaussian(index, 11) * lobe.scale[0] * spread
    const y = lobe.center[1] * centerScale
      + boundedGaussian(index, 19) * lobe.scale[1] * spread
    const z = lobe.center[2] * centerScale
      + boundedGaussian(index, 29) * lobe.scale[2] * spread
    const positionIndex = index * 3
    positions[positionIndex] = x * options.width
    positions[positionIndex + 1] = y * options.height
    positions[positionIndex + 2] = z * options.depth
  }

  return positions
}

export function transformCloudPositions(
  positions: Float32Array,
  scale: THREE.Vector3,
  rotationDegrees: THREE.Vector3,
) {
  const transformed = new Float32Array(positions.length)
  const point = new THREE.Vector3()
  const rotation = new THREE.Euler(
    THREE.MathUtils.degToRad(rotationDegrees.x),
    THREE.MathUtils.degToRad(rotationDegrees.y),
    THREE.MathUtils.degToRad(rotationDegrees.z),
    'XYZ',
  )

  for (let index = 0; index < positions.length; index += 3) {
    point
      .set(positions[index], positions[index + 1], positions[index + 2])
      .multiply(scale)
      .applyEuler(rotation)
    transformed[index] = point.x
    transformed[index + 1] = point.y
    transformed[index + 2] = point.z
  }

  return transformed
}

export function buildCloudConnectionChains(
  positions: Float32Array,
  pointCount: number,
) {
  const chains: number[][] = []
  const direction = new THREE.Vector3()
  const candidateDirection = new THREE.Vector3()

  for (let chainIndex = 0; chainIndex < CLOUD_STREAK_POOL_SIZE; chainIndex += 1) {
    const chain = [Math.floor(cloudHash(chainIndex, 41) * pointCount)]
    direction
      .set(
        cloudHash(chainIndex, 43) * 2 - 1,
        cloudHash(chainIndex, 47) * 1.2 - 0.6,
        cloudHash(chainIndex, 53) * 2 - 1,
      )
      .normalize()

    for (let segment = 0; segment < CLOUD_STREAK_MAX_SEGMENTS; segment += 1) {
      const current = chain[chain.length - 1]
      const currentOffset = current * 3
      let bestCandidate = current
      let bestScore = Number.POSITIVE_INFINITY

      for (let attempt = 0; attempt < 64; attempt += 1) {
        const seed = chainIndex * 509 + segment * 131 + attempt
        const candidate = Math.floor(cloudHash(seed, 59) * pointCount)
        if (chain.includes(candidate)) continue
        const candidateOffset = candidate * 3
        candidateDirection.set(
          positions[candidateOffset] - positions[currentOffset],
          positions[candidateOffset + 1] - positions[currentOffset + 1],
          positions[candidateOffset + 2] - positions[currentOffset + 2],
        )
        const distanceSquared = candidateDirection.lengthSq()
        if (distanceSquared < 0.04) continue
        const alignment = candidateDirection.normalize().dot(direction)
        const score = distanceSquared * (1.12 - alignment * 0.34)
          + cloudHash(seed, 61) * 0.08
        if (score < bestScore) {
          bestScore = score
          bestCandidate = candidate
        }
      }

      if (bestCandidate === current) break
      chain.push(bestCandidate)
      candidateDirection.set(
        positions[bestCandidate * 3] - positions[currentOffset],
        positions[bestCandidate * 3 + 1] - positions[currentOffset + 1],
        positions[bestCandidate * 3 + 2] - positions[currentOffset + 2],
      )
      if (candidateDirection.lengthSq() > 0.0001) {
        direction.lerp(candidateDirection.normalize(), 0.38).normalize()
      }
    }

    if (chain.length === CLOUD_STREAK_MAX_SEGMENTS + 1) chains.push(chain)
  }

  return chains
}
