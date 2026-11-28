import type { ConfigIssue } from './validateWaveConfig'

export type EcosystemConfig = {
  kind: 'pronto-ecosystem'
  name: string
  layout: 'annulus' | 'rails' | 'orbit'
  spacing: number
  pointSize: number
  lineOpacity: number
  backgroundColor: string
  platformColor: string
  applicationColor: string
  analyticsColor: string
  cloudColor: string
  servicesColor: string
}
export function validateEcosystemConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: '$', message: 'Expected a preset object.' }]
  const data = value as Record<string, unknown>, issues: ConfigIssue[] = []
  if (data.kind !== 'pronto-ecosystem') issues.push({ field: 'kind', message: 'Expected pronto-ecosystem.' })
  if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 80) issues.push({ field: 'name', message: 'Expected a name of 1–80 characters.' })
  if (!['annulus', 'rails', 'orbit'].includes(String(data.layout))) issues.push({ field: 'layout', message: 'Expected annulus, rails or orbit.' })
  for (const [field, min, max] of [['spacing', 3, 10], ['pointSize', 1, 4], ['lineOpacity', 0.1, 1]] as const) {
    const n = data[field]
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) issues.push({ field, message: `Expected a finite number from ${min} to ${max}.` })
  }
  const colors = ['backgroundColor', 'platformColor', 'applicationColor', 'analyticsColor', 'cloudColor', 'servicesColor']
  for (const field of colors) if (typeof data[field] !== 'string' || !/^#[\da-f]{6}$/i.test(data[field] as string)) issues.push({ field, message: 'Expected a six-digit hex colour.' })
  const known = new Set(['kind', 'name', 'layout', 'spacing', 'pointSize', 'lineOpacity', ...colors])
  for (const field of Object.keys(data)) if (!known.has(field)) issues.push({ field, message: 'Unknown preset field.' })
  return issues
}
export function parseEcosystemConfig(value: unknown): EcosystemConfig {
  const issues = validateEcosystemConfig(value)
  if (issues.length) throw new Error(issues.map(({ field, message }) => `${field}: ${message}`).join('\n'))
  return value as EcosystemConfig
}
