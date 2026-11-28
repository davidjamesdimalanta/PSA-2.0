import type { ConfigIssue } from './validateWaveConfig'

export type ConvergenceConfig = {
  kind: 'pronto-convergence'
  name: string
  depth: number
  pointSize: number
  lineOpacity: number
  fadeInner: number
  fadeRange: number
  bezierX1: number
  bezierY1: number
  bezierX2: number
  bezierY2: number
  yaw: number
  pitch: number
  cursorForceEnabled: boolean
  cursorForceMode: 'anchored'
  cursorForceStrength: number
  cursorForceRadius: number
  cursorForceReturn: number
  backgroundColor: string
  platformColor: string
  applicationColor: string
  analyticsColor: string
  cloudColor: string
  servicesColor: string
}
export const convergenceRanges = {
  depth: [0.5, 3.5], pointSize: [2, 10], lineOpacity: [0.1, 1],
  fadeInner: [0.8, 2], fadeRange: [0.3, 2.2],
  bezierX1: [0, 1], bezierY1: [0, 1], bezierX2: [0, 1], bezierY2: [0, 1],
  yaw: [-35, 35], pitch: [-25, 25],
  cursorForceStrength: [0, .4], cursorForceRadius: [.05, 1], cursorForceReturn: [.5, 20],
} as const
export const convergenceColors = ['backgroundColor', 'platformColor', 'applicationColor', 'analyticsColor', 'cloudColor', 'servicesColor'] as const
export function validateConvergenceConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: '$', message: 'Expected a preset object.' }]
  const data = value as Record<string, unknown>, issues: ConfigIssue[] = []
  if (data.kind !== 'pronto-convergence') issues.push({ field: 'kind', message: 'Expected pronto-convergence.' })
  if (typeof data.cursorForceEnabled !== 'boolean') issues.push({ field: 'cursorForceEnabled', message: 'Expected a boolean.' })
  if (data.cursorForceMode !== 'anchored') issues.push({ field: 'cursorForceMode', message: 'Expected anchored.' })
  if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 80) issues.push({ field: 'name', message: 'Expected a name of 1–80 characters.' })
  for (const [field, [min, max]] of Object.entries(convergenceRanges)) {
    const n = data[field]
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) issues.push({ field, message: `Expected a finite number from ${min} to ${max}.` })
  }
  for (const field of convergenceColors) if (typeof data[field] !== 'string' || !/^#[\da-f]{6}$/i.test(data[field] as string)) issues.push({ field, message: 'Expected a six-digit hex colour.' })
  const known = new Set(['kind', 'name', 'cursorForceEnabled', 'cursorForceMode', ...Object.keys(convergenceRanges), ...convergenceColors])
  for (const field of Object.keys(data)) if (!known.has(field)) issues.push({ field, message: 'Unknown preset field.' })
  return issues
}
export function parseConvergenceConfig(value: unknown): ConvergenceConfig {
  const issues = validateConvergenceConfig(value)
  if (issues.length) throw new Error(issues.map(({ field, message }) => `${field}: ${message}`).join('\n'))
  return value as ConvergenceConfig
}
