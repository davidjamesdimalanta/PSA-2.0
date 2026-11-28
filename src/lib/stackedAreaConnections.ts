type AreaChart = { positions: number[]; types: number[]; topEdges: number[] }

/** Reuse visible grid dots as line anchors, then mask dots above the selected polyline. */
export function connectStackedAreas(source: AreaChart, samples: number, spacings: number[], left: number, right: number) {
  const markers = Array(source.types.length).fill(0) as number[]
  const series = [0, 1].map(type => {
    const columns = new Map<number, number>()
    const indices: number[] = []
    source.types.forEach((kind, i) => {
      if (kind !== type) return
      indices.push(i)
      if (!source.topEdges[i]) columns.set(source.positions[i * 3], i)
    })
    const gridColumns = Math.ceil((right - left) / spacings[type])
    const anchors: number[] = []
    const selected = new Set<number>()
    for (let sample = 0; sample < samples; sample++) {
      const column = Math.round(sample / (samples - 1) * gridColumns)
      const index = columns.get(left + column / gridColumns * (right - left))
      // Covered orange columns have no visible dot to select. Never create a replacement.
      if (index === undefined || selected.has(index)) continue
      selected.add(index); anchors.push(index); markers[index] = 1
    }
    let segment = 0
    if (anchors.length >= 2) for (const i of indices) {
      const x = source.positions[i * 3]
      if (x < source.positions[anchors[0] * 3] || x > source.positions[anchors.at(-1)! * 3]) continue
      while (segment < anchors.length - 2 && x > source.positions[anchors[segment + 1] * 3]) segment++
      const a = anchors[segment] * 3, b = anchors[segment + 1] * 3
      const t = (x - source.positions[a]) / (source.positions[b] - source.positions[a])
      const lineY = source.positions[a + 1] + t * (source.positions[b + 1] - source.positions[a + 1])
      if (source.positions[i * 3 + 1] > lineY + 1e-8) source.topEdges[i] = 1
    }
    return { type, positions: anchors.flatMap(i => source.positions.slice(i * 3, i * 3 + 3)) }
  })
  return { series, markers }
}
