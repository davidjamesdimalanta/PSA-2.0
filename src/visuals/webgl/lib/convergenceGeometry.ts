import type { ConvergenceConfig } from '../config/validateConvergenceConfig'

// Exactly one end dot and one inward needle for each capability in David's diagram.
// Wrapped source labels are single items, including Business Process Management.
export const convergenceFunctions = [
  { id: 'platform', name: 'Platform', color: 'platformColor', items: ['Foundation', 'Integration'], angles: [326, 340], depth: -.1 },
  { id: 'application', name: 'Application', color: 'applicationColor', items: ['Financials', 'Business Process Management', 'Exploration', 'Automated AP', 'Supply Chain', 'Enterprise Asset Management', 'Project'], angles: [300, 290, 280, 270, 260, 250, 240], depth: -.65 },
  { id: 'analytics', name: 'Business Intelligence', color: 'analyticsColor', items: ['BI Applications', 'BI Visualizations', 'BI Data'], angles: [18, 30, 42], depth: .35 },
  { id: 'cloud', name: 'Pronto Cloud', color: 'cloudColor', items: ['SaaS', 'Disaster Recovery'], angles: [98, 111], depth: -.45 },
  { id: 'services', name: 'PSA', color: 'servicesColor', items: ['Expert Consultancy & Services'], angles: [171], depth: .7 },
] as const
export function buildConvergenceData(config: ConvergenceConfig) {
  const restFraction = .85
  return convergenceFunctions.flatMap((group) => group.items.map((label, i) => {
    const angle = group.angles[i] * Math.PI / 180
    // Longer rays, tight angular clusters and shared group depth keep related
    // dots together while leaving wide gaps between the business functions.
    // Reserve the outer 15% of the authored reach for outward cursor movement.
    const endpoint = [Math.sin(angle) * 5.5 * restFraction, Math.cos(angle) * 3.6 * restFraction, (group.depth + .04 * Math.sin(i * 1.7)) * config.depth * restFraction] as const
    return { label, function: group.name, color: config[group.color], endpoint }
  }))
}
// CSS-style cubic Bezier: solve x(t)=distance, then return y(t), not y(distance).
export function convergenceFade(value: number, curve: readonly number[]) {
  const x = Math.min(1, Math.max(0, value))
  if (x === 0 || x === 1) return x
  const coordinate = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3
  let low = 0, high = 1
  for (let i = 0; i < 24; i++) {
    const t = (low + high) / 2
    if (coordinate(t, curve[0], curve[2]) < x) low = t; else high = t
  }
  return coordinate((low + high) / 2, curve[1], curve[3])
}
