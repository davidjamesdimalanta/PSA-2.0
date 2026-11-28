import { sampleUx800Points, UX800_MODEL_INFO } from './ux800Model'
import { buildOpenPit } from './openPitGeometry'
import type { WaveConfig } from '../types'
import { getSourcePointCount } from './pointCount'
import { sampleTruckSurface, TRUCK_MODEL_INFO } from './truckModels'
import { OPEN_MINE_LARGE_POINT_COUNT } from '../assets/openMineLargePoints'
import { getOpenMineLargePointBank } from './openMinePoints'

function hashPointIndex(index: number) {
  let value = (index + 0x9e3779b9) >>> 0
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad)
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97)
  return (value ^ (value >>> 15)) >>> 0
}

function buildScatteredHighlights(targetHighlights: Float32Array) {
  const sourceHighlights = new Float32Array(targetHighlights.length)
  const availableIndices: number[] = []
  let highlightCount = 0

  for (let index = 0; index < targetHighlights.length; index += 1) {
    if (targetHighlights[index] > 0.5) highlightCount += 1
    else availableIndices.push(index)
  }

  availableIndices.sort(
    (left, right) => hashPointIndex(left) - hashPointIndex(right),
  )
  for (let index = 0; index < highlightCount; index += 1) {
    sourceHighlights[availableIndices[index]] = 1
  }
  return sourceHighlights
}

function setPoint(
  target: Float32Array,
  index: number,
  x: number,
  y: number,
  z: number,
  config: WaveConfig,
) {
  const writeIndex = index * 3
  target[writeIndex] = x * config.morphScale + config.morphOffsetX
  target[writeIndex + 1] = y * config.morphScale + config.morphOffsetY
  target[writeIndex + 2] = z * config.morphScale + config.morphOffsetZ
}

function buildHaulTruck(
  config: WaveConfig,
  target: Float32Array,
  points: Float32Array,
  pointCount: number,
  targetScale = config.fieldWidth * 0.78,
) {
  const count = target.length / 3

  for (let index = 0; index < count; index += 1) {
    const samplePosition = count > pointCount
      ? (index * (pointCount - 1)) / Math.max(count - 1, 1)
      : Math.floor((index * pointCount) / count)
    const sampleIndex = Math.floor(samplePosition)
    const nextSampleIndex = Math.min(pointCount - 1, sampleIndex + 1)
    const interpolation = samplePosition - sampleIndex
    const readIndex = sampleIndex * 3
    const nextReadIndex = nextSampleIndex * 3
    setPoint(
      target,
      index,
      (points[readIndex] + (points[nextReadIndex] - points[readIndex]) * interpolation) * targetScale,
      (points[readIndex + 1] + (points[nextReadIndex + 1] - points[readIndex + 1]) * interpolation) * targetScale,
      (points[readIndex + 2] + (points[nextReadIndex + 2] - points[readIndex + 2]) * interpolation) * targetScale,
      config,
    )
  }
}

export function getMorphTargetPointCount(config: WaveConfig) {
  const sourceCount = getSourcePointCount(config)
  if (config.morphTarget === 'ux800') return Math.max(sourceCount, UX800_MODEL_INFO.recommendedDots)
  if (config.morphTarget === 'openPitLarge') {
    return Math.max(sourceCount, OPEN_MINE_LARGE_POINT_COUNT)
  }
  if (config.morphTarget === 'haulTruck' || config.morphTarget === 'haulTruck797') {
    const kind = config.morphTarget === 'haulTruck' ? '777' : '797'
    return Math.max(sourceCount, TRUCK_MODEL_INFO[kind].recommendedDots)
  }
  return sourceCount
}

export function buildMorphTargetData(config: WaveConfig, source: Float32Array) {
  const positions = new Float32Array(source)
  const targetHighlights = new Float32Array(source.length / 3)
  let normals: Float32Array = new Float32Array(source.length)
  if (config.morphTarget === 'openPit') {
    buildOpenPit(config, positions, targetHighlights)
  }
  if (config.morphTarget === 'openPitLarge') {
    buildHaulTruck(
      config,
      positions,
      getOpenMineLargePointBank(),
      OPEN_MINE_LARGE_POINT_COUNT,
      config.fieldWidth * 0.94,
    )
  }
  if (config.morphTarget === 'haulTruck' || config.morphTarget === 'haulTruck797') {
    const kind = config.morphTarget === 'haulTruck' ? '777' : '797'
    const surface = sampleTruckSurface(kind, positions.length / 3)
    normals = surface.normals
    for (let index = 0; index < positions.length / 3; index += 1) {
      const offset = index * 3
      setPoint(positions, index,
        surface.positions[offset] * config.fieldWidth * 0.78,
        surface.positions[offset + 1] * config.fieldWidth * 0.78,
        surface.positions[offset + 2] * config.fieldWidth * 0.78,
        config)
    }
  }
  if (config.morphTarget === 'ux800') {
    const rig = sampleUx800Points(positions.length / 3)
    targetHighlights.set(rig.highlights)
    for (let i = 0; i < positions.length / 3; i++) setPoint(positions, i, rig.positions[i*3] * config.fieldWidth * .72, rig.positions[i*3+1] * config.fieldWidth * .72, rig.positions[i*3+2] * config.fieldWidth * .72, config)
  }
  const sourceHighlights = config.morphTarget === 'openPit'
    ? buildScatteredHighlights(targetHighlights)
    : new Float32Array(source.length / 3)
  return { positions, normals, sourceHighlights, targetHighlights }
}
