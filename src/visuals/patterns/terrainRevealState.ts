import { clamp } from './geometry'

const slow = -11 + Math.sqrt(11), fast = -11 - Math.sqrt(11)
/** Exact existing stiffness110/damping22 response, independent of frame cadence. */
export function advanceTerrainSprings(values: Float32Array, velocities: Float32Array, targets: Float32Array, dt: number) {
  const es = Math.exp(slow * dt), ef = Math.exp(fast * dt)
  let unsettled = false, changed = false
  for (let i = 0; i < values.length; i++) {
    const old = values[i], target = targets[i], x = old - target, v = velocities[i]
    if (Math.abs(x) < .0001 && Math.abs(v) < .001) {
      if (old !== target) { values[i] = target; changed = true }
      velocities[i] = 0; continue
    }
    const a = (v - fast * x) / (slow - fast), b = x - a
    values[i] = clamp(target + a * es + b * ef)
    velocities[i] = a * slow * es + b * fast * ef
    changed = changed || values[i] !== old
    unsettled = true
  }
  return { unsettled, changed }
}

/** Static target contours; the shader later moves them with the shared reveal. */
export function buildTerrainContours(datum: Float32Array, indices: readonly number[], heights: Float32Array, interval = .24) {
  const minor: number[] = [], major: number[] = [], hits = new Float32Array(6)
  for (let t = 0; t < indices.length; t += 3) {
    const tri = [indices[t], indices[t + 1], indices[t + 2]]
    const low = Math.min(heights[tri[0]], heights[tri[1]], heights[tri[2]]), high = Math.max(heights[tri[0]], heights[tri[1]], heights[tri[2]])
    for (let level = Math.max(1, Math.ceil((low + 1e-7) / interval)); level <= Math.floor((high - 1e-7) / interval); level++) {
      const y = level * interval; let count = 0
      for (let e = 0; e < 3; e++) {
        const a = tri[e], b = tri[(e + 1) % 3], ha = heights[a], hb = heights[b]
        if ((ha < y && hb >= y) || (hb < y && ha >= y)) {
          const f = (y - ha) / (hb - ha)
          hits[count * 3] = datum[a * 3] + (datum[b * 3] - datum[a * 3]) * f
          hits[count * 3 + 1] = y
          hits[count * 3 + 2] = datum[a * 3 + 2] + (datum[b * 3 + 2] - datum[a * 3 + 2]) * f
          count++
        }
      }
      if (count === 2) {
        const into = level % 4 === 0 ? major : minor
        for (let i = 0; i < 6; i++) into.push(hits[i])
      }
    }
  }
  return { minor: Float32Array.from(minor), major: Float32Array.from(major) }
}
