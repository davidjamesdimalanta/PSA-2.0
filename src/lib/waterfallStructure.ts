/** Dotted model extent, optionally capped by a connected triangulated terrain surface. */
export function buildWaterfallStructure(spacing: number, variant: 'box' | 'topology', extent: readonly number[]) {
  const vertices: number[][] = []
  const edges = new Map<string, [number, number]>()
  const edge = (a: number, b: number) => edges.set(`${Math.min(a, b)}:${Math.max(a, b)}`, [a, b])
  const triangle = (a: number, b: number, c: number) => { edge(a, b); edge(b, c); edge(c, a) }
  if (variant === 'box') {
    for (let i = 0; i < 8; i++) vertices.push(extent.map((size, axis) => ((i >> axis) & 1 ? 1 : -1) * size / 2))
    for (let i = 0; i < 8; i++) for (let axis = 0; axis < 3; axis++) if (!(i & (1 << axis))) edge(i, i | (1 << axis))
  } else {
    // The top grid shares its corner vertices with the sides of the extent box.
    const columns = 10, rows = 5
    const [width, height, depth] = extent
    for (let row = 0; row <= rows; row++) for (let column = 0; column <= columns; column++) {
      const u = column / columns, v = row / rows
      const x = (u - .5) * width, z = (v - .5) * depth
      const hill = .62 * Math.exp(-((x + 1.9) ** 2 / 5.5 + (z - .38) ** 2 / 3.7))
      const ridge = .24 * Math.sin(x * .65 + z * .33 + 3.94) ** 2
      // Taper elevation to the rectangular perimeter so the entire rim meets the box.
      const boundary = row === 0 || row === rows || column === 0 || column === columns
      const relief = boundary ? 0 : Math.sin(u * Math.PI) * Math.sin(v * Math.PI)
      const y = height / 2 + (hill + ridge) * relief
      vertices.push([x, y, z])
    }
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column, b = a + 1
      const c = a + columns + 1, d = c + 1
      if ((row + column) % 2) { triangle(a, b, c); triangle(b, d, c) }
      else { triangle(a, b, d); triangle(a, d, c) }
    }
    // Reuse top corners: four vertical edges and a bottom ring, with no side grids.
    const topCorners = [0, columns, rows * (columns + 1) + columns, rows * (columns + 1)]
    const bottomCorners = topCorners.map(top => {
      const bottom = vertices.length
      vertices.push([vertices[top][0], -height / 2, vertices[top][2]])
      edge(top, bottom)
      return bottom
    })
    bottomCorners.forEach((bottom, i) => edge(bottom, bottomCorners[(i + 1) % 4]))
  }
  const dots: number[] = []
  const seen = new Set<string>()
  const pitch = spacing * (variant === 'box' ? 3 : 1.3)
  for (const [a, b] of edges.values()) {
    const start = vertices[a], end = vertices[b]
    const steps = Math.max(1, Math.ceil(Math.hypot(...start.map((v, i) => end[i] - v)) / pitch))
    for (let step = 0; step <= steps; step++) {
      const p = start.map((v, i) => v + (end[i] - v) * step / steps)
      const key = p.map(v => Math.round(v * 1e6)).join(':')
      if (seen.has(key)) continue
      seen.add(key); dots.push(...p)
    }
  }
  return { positions: dots, vertexCount: vertices.length, edgeCount: edges.size }
}
