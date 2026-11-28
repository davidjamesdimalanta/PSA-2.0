const GOLDEN_ANGLE_RADIANS = Math.PI * (3 - Math.sqrt(5))
const RADIANS_TO_DEGREES = 180 / Math.PI
const DEGREES_TO_RADIANS = Math.PI / 180

export const NATURAL_EARTH_LAND_MASK_URL =
  '/assets/geo/natural-earth-land-50m-v5.1.2.png'

export function getFibonacciGeographicCoordinate(
  pointIndex: number,
  pointCount: number,
) {
  const normalizedIndex = (pointIndex + 0.5) / Math.max(pointCount, 1)
  const latitude = Math.asin(1 - normalizedIndex * 2) * RADIANS_TO_DEGREES
  const unwrappedLongitude = pointIndex * GOLDEN_ANGLE_RADIANS * RADIANS_TO_DEGREES
  const longitude = ((unwrappedLongitude + 180) % 360 + 360) % 360 - 180

  return { latitude, longitude }
}

export function geographicCoordinateToUnitVector(
  latitude: number,
  longitude: number,
) {
  const latitudeRadians = latitude * DEGREES_TO_RADIANS
  const longitudeRadians = longitude * DEGREES_TO_RADIANS
  const latitudeRadius = Math.cos(latitudeRadians)

  return {
    x: Math.cos(longitudeRadians) * latitudeRadius,
    y: Math.sin(latitudeRadians),
    z: -Math.sin(longitudeRadians) * latitudeRadius,
  }
}
