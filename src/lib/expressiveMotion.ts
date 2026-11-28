// IBM Carbon expressive standard: cubic-bezier(0.4, 0.14, 0.3, 1).
// Solve x first so the renderer follows the CSS timing curve in real time.
export function expressiveStandardProgress(progress: number) {
  const x = Math.min(1, Math.max(0, progress))
  if (x === 0 || x === 1) return x
  const cubic = (t: number, a: number, b: number) => 3*(1-t)**2*t*a + 3*(1-t)*t*t*b + t**3
  let low=0, high=1
  for(let i=0;i<24;i++) {
    const t=(low+high)/2
    if(cubic(t,.4,.3)<x)low=t;else high=t
  }
  return cubic((low+high)/2,.14,1)
}
