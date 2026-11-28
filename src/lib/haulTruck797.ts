export const HAUL_TRUCK_797_POINT_COUNT = 16384

type Point = [number, number, number]

const TRUCK_LENGTH = 15.08
const TRUCK_CENTER_HEIGHT = 3.85

function radicalInverse(index: number) {
  let bits = index >>> 0
  bits = ((bits << 16) | (bits >>> 16)) >>> 0
  bits = (((bits & 0x55555555) << 1) | ((bits & 0xaaaaaaaa) >>> 1)) >>> 0
  bits = (((bits & 0x33333333) << 2) | ((bits & 0xcccccccc) >>> 2)) >>> 0
  bits = (((bits & 0x0f0f0f0f) << 4) | ((bits & 0xf0f0f0f0) >>> 4)) >>> 0
  bits = (((bits & 0x00ff00ff) << 8) | ((bits & 0xff00ff00) >>> 8)) >>> 0
  return bits * 2.3283064365386963e-10
}

function sampleSurface(
  points: Point[],
  count: number,
  evaluator: (u: number, v: number) => Point,
) {
  for (let index = 0; index < count; index += 1) {
    points.push(evaluator((index + 0.5) / count, radicalInverse(index)))
  }
}

function bilerp(
  bottomLeft: Point,
  bottomRight: Point,
  topLeft: Point,
  topRight: Point,
  u: number,
  v: number,
): Point {
  const bottom = bottomLeft.map((value, axis) => (
    value + (bottomRight[axis] - value) * u
  )) as Point
  const top = topLeft.map((value, axis) => (
    value + (topRight[axis] - value) * u
  )) as Point
  return bottom.map((value, axis) => value + (top[axis] - value) * v) as Point
}

function sampleQuad(
  points: Point[],
  count: number,
  bottomLeft: Point,
  bottomRight: Point,
  topLeft: Point,
  topRight: Point,
) {
  sampleSurface(points, count, (u, v) => (
    bilerp(bottomLeft, bottomRight, topLeft, topRight, u, v)
  ))
}

function sampleSegment(points: Point[], count: number, start: Point, end: Point) {
  for (let index = 0; index < count; index += 1) {
    const progress = (index + 0.5) / count
    points.push(start.map((value, axis) => (
      value + (end[axis] - value) * progress
    )) as Point)
  }
}

function sampleDumpBody(points: Point[]) {
  const tailX = -7.32
  const frontX = 2.52
  const floorHalfWidth = 4.05
  const topHalfWidth = 4.8775
  const bottomProfile = (progress: number) => (
    2.72 + progress * 1.54 + Math.max(0, 0.12 - progress) * 5.2
  )
  const topProfile = (progress: number) => 6.82 + progress * 0.18

  for (const side of [-1, 1]) {
    sampleSurface(points, 2000, (u, v) => {
      const bottom = bottomProfile(u)
      const top = topProfile(u)
      return [
        tailX + (frontX - tailX) * u,
        bottom + (top - bottom) * v,
        side * (floorHalfWidth + (topHalfWidth - floorHalfWidth) * v),
      ]
    })
  }

  sampleSurface(points, 1200, (u, v) => [
    tailX + 0.45 + (frontX - tailX - 0.45) * u,
    bottomProfile(u) + 0.08,
    (v - 0.5) * floorHalfWidth * 2,
  ])

  sampleSurface(points, 960, (u, v) => {
    const halfWidth = floorHalfWidth + (topHalfWidth - floorHalfWidth) * v
    return [
      frontX - v * 0.48,
      4.26 + v * 2.74,
      (u - 0.5) * halfWidth * 2,
    ]
  })

  sampleSurface(points, 640, (u, v) => {
    const halfWidth = topHalfWidth + (4.558 - topHalfWidth) * u
    return [
      2.04 + u * 4.52,
      7 + u * 0.709 - Math.sin(v * Math.PI) * 0.08,
      (v - 0.5) * halfWidth * 2,
    ]
  })
}

function sampleCab(points: Point[]) {
  const nearZ = -3.28
  const farZ = -0.48
  const rearBottom: Point = [3.02, 3.72, nearZ]
  const frontBottom: Point = [5.42, 3.72, nearZ]
  const rearTop: Point = [3.3, 6.48, nearZ]
  const frontTop: Point = [4.94, 6.48, nearZ]

  sampleQuad(points, 600, rearBottom, frontBottom, rearTop, frontTop)
  sampleQuad(
    points,
    600,
    [rearBottom[0], rearBottom[1], farZ],
    [frontBottom[0], frontBottom[1], farZ],
    [rearTop[0], rearTop[1], farZ],
    [frontTop[0], frontTop[1], farZ],
  )
  sampleQuad(
    points,
    500,
    [5.42, 3.72, nearZ],
    [5.42, 3.72, farZ],
    [4.94, 6.48, nearZ],
    [4.94, 6.48, farZ],
  )
  sampleQuad(
    points,
    400,
    [3.02, 3.72, farZ],
    [3.02, 3.72, nearZ],
    [3.3, 6.48, farZ],
    [3.3, 6.48, nearZ],
  )
  sampleQuad(
    points,
    500,
    [3.3, 6.48, nearZ],
    [4.94, 6.48, nearZ],
    [3.3, 6.48, farZ],
    [4.94, 6.48, farZ],
  )
}

function samplePlatform(points: Point[]) {
  sampleQuad(
    points,
    700,
    [2.55, 3.52, -4.34],
    [6.18, 3.52, -4.34],
    [2.55, 3.52, 4.34],
    [6.18, 3.52, 4.34],
  )

  sampleQuad(
    points,
    500,
    [3.18, 3.62, 0.56],
    [5.9, 3.62, 0.56],
    [3.18, 5.35, 0.56],
    [5.55, 5.35, 0.56],
  )

  const railSegments: [Point, Point][] = [
    [[2.62, 4.62, -4.2], [6.1, 4.62, -4.2]],
    [[2.62, 4.62, 4.2], [6.1, 4.62, 4.2]],
    [[2.62, 3.58, -4.2], [2.62, 4.62, -4.2]],
    [[6.1, 3.58, -4.2], [6.1, 4.62, -4.2]],
    [[2.62, 3.58, 4.2], [2.62, 4.62, 4.2]],
    [[6.1, 3.58, 4.2], [6.1, 4.62, 4.2]],
  ]
  for (const [start, end] of railSegments) sampleSegment(points, 50, start, end)

  for (const side of [-1, 1]) {
    for (let step = 0; step < 10; step += 1) {
      const progress = (step + 0.5) / 10
      sampleSegment(
        points,
        15,
        [6.05 + progress * 1.18, 3.44 - progress * 2.58, side * 4.02],
        [6.05 + progress * 1.18, 3.44 - progress * 2.58, side * 3.22],
      )
    }
  }
}

function sampleHood(points: Point[]) {
  sampleQuad(
    points,
    420,
    [5.25, 1.35, -3.42],
    [7.38, 1.35, -3.42],
    [5.1, 4.02, -3.42],
    [7.38, 3.54, -3.42],
  )
  sampleQuad(
    points,
    420,
    [7.38, 1.35, -3.42],
    [5.25, 1.35, -3.42],
    [7.38, 3.54, 3.42],
    [5.1, 4.02, 3.42],
  )
  sampleQuad(
    points,
    360,
    [7.38, 1.35, -3.42],
    [7.38, 1.35, 3.42],
    [7.38, 3.54, -3.42],
    [7.38, 3.54, 3.42],
  )
  sampleQuad(
    points,
    384,
    [5.1, 4.02, -3.42],
    [7.38, 3.54, -3.42],
    [5.1, 4.02, 3.42],
    [7.38, 3.54, 3.42],
  )
}

function sampleWheels(points: Point[]) {
  const radius = 2
  const width = 1.499
  const frontCenter = 3.267
  const rearPairCenter = 3.1165
  const rearDualSeparation = 1.798
  const wheelCenters: Point[] = [
    [3.598, 2, -frontCenter],
    [3.598, 2, frontCenter],
    [-3.597, 2, -rearPairCenter - rearDualSeparation * 0.5],
    [-3.597, 2, -rearPairCenter + rearDualSeparation * 0.5],
    [-3.597, 2, rearPairCenter - rearDualSeparation * 0.5],
    [-3.597, 2, rearPairCenter + rearDualSeparation * 0.5],
  ]

  for (const center of wheelCenters) {
    for (let index = 0; index < 400; index += 1) {
      const angleIndex = index % 40
      const widthIndex = Math.floor(index / 40)
      const angle = ((angleIndex + (widthIndex % 2) * 0.5) / 40) * Math.PI * 2
      const axial = -width * 0.5 + ((widthIndex + 0.5) / 10) * width
      points.push([
        center[0] + Math.sin(angle) * radius,
        center[1] + Math.cos(angle) * radius,
        center[2] + axial,
      ])
    }

    for (let index = 0; index < 200; index += 1) {
      const side = index < 100 ? -1 : 1
      const sideIndex = index % 100
      const angleIndex = sideIndex % 20
      const radiusIndex = Math.floor(sideIndex / 20)
      const angle = ((angleIndex + (radiusIndex % 2) * 0.5) / 20) * Math.PI * 2
      const sideRadius = radius * (0.62 + ((radiusIndex + 0.5) / 5) * 0.38)
      points.push([
        center[0] + Math.sin(angle) * sideRadius,
        center[1] + Math.cos(angle) * sideRadius,
        center[2] + side * width * 0.5,
      ])
    }
  }
}

function mortonCode(point: Point) {
  const values = [
    Math.round(((point[0] + 7.54) / 15.08) * 1023),
    Math.round((point[1] / 7.709) * 1023),
    Math.round(((point[2] + 4.8775) / 9.755) * 1023),
  ]
  let code = 0
  for (let bit = 0; bit < 10; bit += 1) {
    code += ((values[0] >>> bit) & 1) * 2 ** (bit * 3)
    code += ((values[1] >>> bit) & 1) * 2 ** (bit * 3 + 1)
    code += ((values[2] >>> bit) & 1) * 2 ** (bit * 3 + 2)
  }
  return code
}

let pointBank: Float32Array | null = null

export function getHaulTruck797PointBank() {
  if (pointBank) return pointBank

  const points: Point[] = []
  sampleWheels(points)
  sampleDumpBody(points)
  sampleCab(points)
  samplePlatform(points)
  sampleHood(points)

  if (points.length !== HAUL_TRUCK_797_POINT_COUNT) {
    throw new Error(`Expected ${HAUL_TRUCK_797_POINT_COUNT} Caterpillar 797F points, received ${points.length}`)
  }

  points.sort((left, right) => mortonCode(left) - mortonCode(right))
  pointBank = new Float32Array(points.length * 3)
  points.forEach((point, index) => {
    pointBank![index * 3] = point[0] / TRUCK_LENGTH
    pointBank![index * 3 + 1] = (point[1] - TRUCK_CENTER_HEIGHT) / TRUCK_LENGTH
    pointBank![index * 3 + 2] = point[2] / TRUCK_LENGTH
  })
  return pointBank
}
