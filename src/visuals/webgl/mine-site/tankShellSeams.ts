import type { Linework, V3 } from './linework'

/** Sparse weld lines on the existing outer facets. A small radial offset
 * keeps them readable against the shell while the filled model hides the back. */
export function addTankShellSeams(work: Linework, base: V3[], rim: V3[], course?: number) {
  const centerX = base.reduce((sum, p) => sum + p[0], 0) / base.length
  const centerZ = base.reduce((sum, p) => sum + p[2], 0) / base.length
  function at(i: number, height: number): V3 {
    const [x, y, z] = base[i].map((value, axis) => value + (rim[i][axis] - value) * height)
    return [x + (x - centerX) * .0015, y, z + (z - centerZ) * .0015]
  }
  if (course !== undefined) {
    work.path(base.map((_, i) => at(i, course)), 'structure', true, false)
  }
  const first = Math.floor(base.length * 3 / 8)
  const opposite = Math.floor(base.length * 7 / 8)
  work.line(at(first, course ?? .08), at(first, .94), 'structure', false)
  work.line(at(opposite, .06), at(opposite, course ?? .92), 'structure', false)
}
