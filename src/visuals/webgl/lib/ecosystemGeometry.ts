import type { EcosystemConfig } from '../config/validateEcosystemConfig'

// Clockwise degrees from twelve o'clock, traced from the supplied relationship map.
// Sector area is illustrative; no quantity or percentage is asserted.
export const ecosystemGroups = [
  { id: 'platform', start: 310, end: 360, color: 'platformColor', title: 'PRONTO XI', subtitle: 'PLATFORM', items: ['Foundation', 'Integration'], x: 62, y: 160, side: 'left' },
  { id: 'application', start: 222, end: 310, color: 'applicationColor', title: 'APPLICATION', subtitle: '', items: ['Financials', 'Business Process', 'Management', 'Exploration', 'Automated AP', 'Supply Chain', 'Enterprise Asset', 'Management', 'Project'], x: 62, y: 350, side: 'left' },
  { id: 'analytics', start: 0, end: 78, color: 'analyticsColor', title: 'ANALYTICS', subtitle: 'BUSINESS INTELLIGENCE', items: ['BI Applications', 'BI Visualizations', 'BI Data'], x: 944, y: 160, side: 'right' },
  { id: 'cloud', start: 78, end: 120, color: 'cloudColor', title: 'PRONTO CLOUD', subtitle: '', items: ['SaaS', 'Disaster Recovery'], x: 944, y: 400, side: 'right' },
  { id: 'services', start: 120, end: 222, color: 'servicesColor', title: 'PSA', subtitle: 'EXPERT CONSULTANCY', items: ['& SERVICES'], x: 944, y: 590, side: 'right' },
] as const
export const center = { x: 606, y: 392 }
export function radial(radius: number, degrees: number) {
  const a = degrees * Math.PI / 180
  return [center.x + Math.sin(a) * radius, center.y - Math.cos(a) * radius] as const
}
export function ecosystemNode(group: typeof ecosystemGroups[number]) {
  return radial(212, (group.start + group.end) / 2)
}
export function buildEcosystemData(config: EcosystemConfig) {
  const positions: number[] = [], colors: string[] = []
  const lines: { points: number[]; color: string }[] = []
  const add = (x: number, y: number, color: string) => { positions.push(x, y, 0); colors.push(color) }
  const line = (points: number[], color: string) => lines.push({ points, color })
  for (const group of ecosystemGroups) {
    const color = config[group.color], gap = 1.6
    if (config.layout === 'annulus') {
      // Cartesian lattice preserves the waterfall endpoint's regular dot rhythm.
      for (let y = -248; y <= 248; y += config.spacing) for (let x = -248; x <= 248; x += config.spacing) {
        const r = Math.hypot(x, y), a = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360
        if (r >= 172 && r <= 248 && a > group.start + gap && a < group.end - gap) add(center.x + x, center.y + y, color)
      }
    } else if (config.layout === 'rails') {
      for (let r = 178; r <= 246; r += config.spacing * 2.3) {
        const steps = Math.floor((group.end - group.start - gap * 2) * Math.PI / 180 * r / config.spacing)
        for (let i = 0; i <= steps; i++) add(...radial(r, group.start + gap + (group.end - group.start - gap * 2) * i / steps), color)
      }
    } else {
      const [cx, cy] = ecosystemNode(group)
      for (let y = -51; y <= 51; y += config.spacing) for (let x = -51; x <= 51; x += config.spacing) {
        if (Math.hypot(x, y) <= 51) add(cx + x, cy + y, color)
      }
      const a = (group.start + group.end) / 2
      line([...radial(114, a), ...radial(156, a)], color)
    }
    // A connector from each domain to its adjacent, directly labeled capability list.
    const angle = (group.start + group.end) / 2
    const [x, y] = config.layout === 'orbit' ? ecosystemNode(group) : radial(250, angle)
    const side = group.side === 'left' ? -1 : 1
    const fromX = config.layout === 'orbit' ? x + side * 54 : x
    const railX = side === -1 ? 286 : 916
    const targetY = group.y + 32
    line([fromX, y, railX, y, railX, targetY, railX + side * 16, targetY], color)
    add(fromX, y, color)
    // Fine perimeter rails define the annulus without solid colour wedges.
    if (config.layout !== 'orbit') for (const r of [170, 251]) {
      const arc: number[] = []
      for (let a = group.start + gap; a <= group.end - gap; a += .6) arc.push(...radial(r, a))
      line(arc, color)
    }
  }
  return { positions: new Float32Array(positions), colors, lines, count: colors.length }
}
