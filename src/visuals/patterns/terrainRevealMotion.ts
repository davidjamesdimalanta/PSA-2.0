import { clamp, smooth } from './geometry'

/** Retain the entire soft brush sweep, regardless of pointer-event or frame spacing. */
export function retainTerrainStroke(datum: Float32Array, retained: Float32Array, ax: number, az: number, bx: number, bz: number, radius: number, pressed: boolean) {
  const dx = bx - ax, dz = bz - az, lengthSquared = dx * dx + dz * dz
  const reach = radius + (pressed ? .5 : 0)
  const minX = Math.min(ax,bx)-reach, maxX = Math.max(ax,bx)+reach, minZ = Math.min(az,bz)-reach, maxZ = Math.max(az,bz)+reach
  for (let i = 0; i < retained.length; i++) {
    const x = datum[i * 3], z = datum[i * 3 + 2]
    if (x < minX || x > maxX || z < minZ || z > maxZ) continue
    const t = lengthSquared > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / lengthSquared) : 0
    const distance = Math.hypot(x - ax - t * dx, z - az - t * dz)
    const mask = 1 - smooth(radius * .34, radius + (pressed ? .5 : 0), distance)
    retained[i] = Math.max(retained[i], mask)
  }
}
