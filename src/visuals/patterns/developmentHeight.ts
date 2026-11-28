import field from './development-reveal-heightfield.json'

/** Baked from the shared Development landform and pit; no machinery renderer. */
export function developmentHeight(x: number, z: number) {
  const u = (x * 38 / field.extent + 1) * .5 * (field.size - 1)
  const v = (z * 38 / field.extent + 1) * .5 * (field.size - 1)
  if (u < 0 || v < 0 || u >= field.size - 1 || v >= field.size - 1) return 0
  const ix = Math.floor(u), iz = Math.floor(v), a = u - ix, b = v - iz
  const i = iz * field.size + ix
  return (field.heights[i] * (1 - a) + field.heights[i + 1] * a) * (1 - b)
    + (field.heights[i + field.size] * (1 - a) + field.heights[i + field.size + 1] * a) * b
}
