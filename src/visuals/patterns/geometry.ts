export const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x))
export function smooth(a: number, b: number, x: number) { const v = clamp((x - a) / (b - a)); return v * v * (3 - 2 * v) }
const gaussian = (x: number, z: number, cx: number, cz: number, sx: number, sz: number) => Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2))
// Original Terrain Reveal study: illustrative relief, six soft benches, and a
// graded border. X/Z are the datum; Y always carries elevation.
export function terrainHeight(x: number, z: number) {
  const ridges = .65 + 2.6 * gaussian(x, z, -3.5, 1.4, 3.7, 2.5) + 2.1 * gaussian(x, z, 4.1, -2.1, 3.4, 2.5) + 1.15 * gaussian(x, z, -.3, -4.6, 4.3, 2)
  const detail = .10 * Math.sin(x * 1.9 + z * .7) + .065 * Math.cos(z * 2.7 - x * .5)
  const px = (x - .9) / 4, pz = (z - .1) / 2.9
  const r = Math.hypot(px, pz) * (1 + .055 * Math.sin(Math.atan2(pz, px) * 3))
  const bench = clamp((r - .23) * 6.5, 0, 6), level = Math.floor(bench)
  const terrace = .44 + .36 * (level + smooth(.4, .96, bench - level))
  const outside = smooth(1.03, 1.36, r)
  return Math.max(.08, terrace + (ridges + detail - terrace) * outside) * (1 - smooth(7.75, 9, Math.abs(x))) * (1 - smooth(5, 6, Math.abs(z)))
}
export function makeGrid(density: number) {
  const nx = density + 1, nz = Math.round(density * 2 / 3) + 1, count = nx * nz
  const datum = new Float32Array(count * 3), indices: number[] = [], edges: number[] = [], seen = new Set<number>()
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const k = (z * nx + x) * 3; datum[k] = x / (nx - 1) * 18 - 9; datum[k + 2] = (z - (nz - 1) / 2) * (18 / density) }
  function triangle(a: number, b: number, c: number) {
    indices.push(a, b, c)
    for (const [p, q] of [[a, b], [b, c], [c, a]]) { const lo = Math.min(p, q), hi = Math.max(p, q), key = lo * count + hi; if (!seen.has(key)) { seen.add(key); edges.push(lo, hi) } }
  }
  for (let z = 0; z < nz - 1; z++) for (let x = 0; x < nx - 1; x++) { const a = z * nx + x, b = a + 1, c = a + nx, d = c + 1; triangle(a, c, d); triangle(a, d, b) }
  return { datum, indices, edges, count }
}
// Grid-aligned legs: X, Z, and X+Z project to ±30° and vertical.
export const signalPaths = [
  [[-8, -4], [-4, -4], [-1, -1], [4, -1], [7, 2]],
  [[-8, 3], [-4, 3], [-4, 0], [-1, 0], [2, 3], [7, 3]],
  [[-6, -5], [-2, -1], [-2, 3], [4, 3], [4, 0], [8, 0]],
  [[-7, 0], [-3, 0], [0, 3], [5, 3], [5, 5]],
] as const
export function samplePath(path: readonly (readonly number[])[], t: number) {
  const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), total = lengths.reduce((a, b) => a + b, 0)
  let d = clamp(t) * total
  for (let i = 0; i < lengths.length; i++) { if (d <= lengths[i] || i === lengths.length - 1) { const f = d / lengths[i]; return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f] }; d -= lengths[i] }
  return [...path[0]]
}
