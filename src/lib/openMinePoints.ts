import {
  OPEN_MINE_LARGE_POINT_COUNT,
  OPEN_MINE_LARGE_POINT_MAX,
  OPEN_MINE_LARGE_POINT_MIN,
  OPEN_MINE_LARGE_POINTS_BASE64,
} from '../assets/openMineLargePoints'

let openMineLargePointBank: Float32Array | null = null

function decodePointBank(
  base64: string,
  pointCount: number,
  minimum: readonly [number, number, number],
  maximum: readonly [number, number, number],
) {
  const binary = atob(base64)
  const points = new Float32Array(pointCount * 3)
  for (let index = 0; index < points.length; index += 1) {
    const axis = index % 3
    const progress = binary.charCodeAt(index) / 255
    points[index] = minimum[axis]
      + progress * (maximum[axis] - minimum[axis])
  }
  return points
}

export function getOpenMineLargePointBank() {
  if (openMineLargePointBank) return openMineLargePointBank
  openMineLargePointBank = decodePointBank(
    OPEN_MINE_LARGE_POINTS_BASE64,
    OPEN_MINE_LARGE_POINT_COUNT,
    OPEN_MINE_LARGE_POINT_MIN,
    OPEN_MINE_LARGE_POINT_MAX,
  )
  return openMineLargePointBank
}

