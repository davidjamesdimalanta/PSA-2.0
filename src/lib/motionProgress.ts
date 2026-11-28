export type MotionProgressConfig = { holdSeconds: number; morphSeconds: number; morphBezierX1?: number; morphBezierY1?: number; morphBezierX2?: number; morphBezierY2?: number }

export function motionProgress(seconds: number, config: MotionProgressConfig) {
  const hold = config.holdSeconds, duration = config.morphSeconds
  if (duration <= 0) return hold > 0 && seconds % (2 * hold) >= hold ? 1 : 0
  const phase = seconds % (2 * (hold + duration))
  // Self-contained so the exact easing function also runs in standalone exports.
  const smooth = (t: number) => {
    if (t <= 0 || t >= 1) return Math.max(0, Math.min(1, t))
    const cubic = (u: number, a: number, b: number) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3
    const x1 = config.morphBezierX1 ?? .76, x2 = config.morphBezierX2 ?? 0
    let low = 0, high = 1
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2
      if (cubic(middle, x1, x2) < t) low = middle
      else high = middle
    }
    return cubic((low + high) / 2, config.morphBezierY1 ?? 0, config.morphBezierY2 ?? 1.03)
  }
  if (phase < hold) return 0
  if (phase < hold + duration) return smooth((phase - hold) / duration)
  if (phase < 2 * hold + duration) return 1
  return 1 - smooth((phase - 2 * hold - duration) / duration)
}
