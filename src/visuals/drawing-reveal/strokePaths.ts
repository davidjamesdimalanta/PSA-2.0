/** Order native edge pairs into connected pen paths, preserving every endpoint.
 * Quantisation joins floating-point copies of the same authored vertex only. */
export function strokePaths(positions: ArrayLike<number>, startPoints = 1) {
  const count = positions.length / 6, starts = new Float32Array(count * 6), ranges = new Float32Array(count * 4)
  const key = (vertex: number) => [0, 1, 2].map(axis => Math.round(positions[vertex * 3 + axis] * 1e4)).join(',')
  const edges = Array.from({ length: count }, (_, index) => ({ index, a: key(index * 2), b: key(index * 2 + 1), length: Math.hypot(...[0, 1, 2].map(axis => positions[index * 6 + axis + 3] - positions[index * 6 + axis])) }))
  const adjacency = new Map<string, number[]>()
  for (const edge of edges) for (const vertex of [edge.a, edge.b]) { const list = adjacency.get(vertex) ?? []; list.push(edge.index); adjacency.set(vertex, list) }
  const visited = new Set<number>(), ordered: { index: number; reverse: boolean }[] = []
  function walk(vertex: string) {
    let next: number | undefined
    while ((next = adjacency.get(vertex)?.find(index => !visited.has(index))) !== undefined) {
      const edge = edges[next], reverse = vertex === edge.b
      visited.add(next); ordered.push({ index: next, reverse }); vertex = reverse ? edge.a : edge.b
    }
  }
  for (const [vertex, adjacent] of adjacency) if (adjacent.length === 1 && !visited.has(adjacent[0])) walk(vertex)
  for (const edge of edges) if (!visited.has(edge.index)) walk(edge.a)
  const total = edges.reduce((sum, edge) => sum + edge.length, 0) || 1
  // Divide the connected traversal into balanced regions. Each pen starts near
  // its region's centre and grows in both directions, rather than racing one
  // head through the combined length of all paths in the material batch.
  const sourceCount = Math.max(1, Math.min(Math.floor(startPoints), count))
  const regionLength = total / sourceCount
  let distance = 0
  const scheduled = ordered.map(({ index, reverse }) => {
    const from = distance; distance += edges[index].length
    const to = distance, source = Math.min(sourceCount - 1, Math.floor((from + to) / 2 / regionLength))
    return { index, reverse, from, to, source }
  })
  const radii = new Float64Array(sourceCount)
  for (const edge of scheduled) {
    const origin = (edge.source + .5) * regionLength
    radii[edge.source] = Math.max(radii[edge.source], Math.abs(edge.from - origin), Math.abs(edge.to - origin))
  }
  for (const { index, reverse, from, to, source } of scheduled) {
    const length = to - from
    const sourceDistance = (source + .5) * regionLength
    // A source inside an edge grows from that exact point toward both ends.
    // The original endpoints remain untouched and meet the adjacent pen fronts.
    const anchor = sourceCount === 1 ? from : Math.max(from, Math.min(to, sourceDistance))
    const fraction = length ? (anchor - from) / length : 0
    const a = index * 6 + (reverse ? 3 : 0), b = index * 6 + (reverse ? 0 : 3)
    const delay = sourceCount === 1 ? 0 : (source % 3) * .025
    const radius = radii[source] || 1
    for (let endpoint = 0; endpoint < 2; endpoint++) {
      const vertex = index * 6 + endpoint * 3
      for (let axis = 0; axis < 3; axis++) starts[vertex + axis] = positions[a + axis] + (positions[b + axis] - positions[a + axis]) * fraction
      if (sourceCount === 1) ranges.set([from / total, to / total], index * 4 + endpoint * 2)
      else {
        const endpointDistance = (endpoint === 0) === !reverse ? from : to
        const start = delay + Math.abs(anchor - sourceDistance) / radius * (1 - delay)
        const finish = delay + Math.abs(endpointDistance - sourceDistance) / radius * (1 - delay)
        ranges.set([start, Math.max(start, finish)], index * 4 + endpoint * 2)
      }
    }
  }

  return { starts, ranges }
}

/** Extract only the perimeter of a conforming terrain mesh; interior triangle
 * diagonals cancel. The presentation follows the actual finished ground. */
export function terrainBoundarySegments(vertices: readonly number[][], triangles: readonly number[][]) {
  const edges = new Map<string, { a: number; b: number; count: number }>()
  for (const triangle of triangles) for (let i = 0; i < 3; i++) {
    const a = Math.min(triangle[i], triangle[(i + 1) % 3]), b = Math.max(triangle[i], triangle[(i + 1) % 3]), key = a + ',' + b
    const edge = edges.get(key)
    if (edge) edge.count++; else edges.set(key, { a, b, count: 1 })
  }
  const positions: number[] = []
  for (const { a, b, count } of edges.values()) if (count === 1) for (const index of [a, b]) positions.push(vertices[index][0], vertices[index][1] + .018, vertices[index][2])
  return positions
}
