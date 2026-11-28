const TAU = Math.PI * 2

/** Select existing bench dots; the ramp is a colour/alpha mask and never changes positions. */
export function selectOpenPitRamp(columns: number, progress: number, radius: number, fieldWidth: number) {
  const spacing = TAU * radius / columns
  // Double the original assignments: at least four orange dots and two transparent dots per side.
  const orangeCount = 2 * Math.max(2, Math.round(fieldWidth * .022 / spacing))
  const edgeCount = 2 * Math.max(1, Math.round(fieldWidth * .012 / spacing))
  const centre = (-1.05 + progress * 5.35) / TAU * columns
  const start = Math.round(centre - (orangeCount - 1) / 2)
  const wrap = (column: number) => ((column % columns) + columns) % columns
  return {
    start, orangeCount, edgeCount,
    classify(column: number) {
      const offset = wrap(column - start)
      // "ramp dots": existing bench samples tracing the spiral in orange.
      const ramp = offset < orangeCount ? 1 : 0
      // "ramp edge dots": existing samples masked equally on both sides of the orange path.
      const edge = !ramp && (offset < orangeCount + edgeCount || offset >= columns - edgeCount) ? 1 : 0
      return { ramp, edge }
    },
  }
}
