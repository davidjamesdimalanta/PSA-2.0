import type { ConfigIssue } from './validateWaveConfig'
export type ExplorationConfig = {
  kind: 'exploration-campaign'
  name: string
  pointCount: number
  pointSize: number
  terrainColor: string
  accentColor: string
  backgroundColor: string
}
export function validateExplorationConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return [{ field: '$', message: 'Expected a preset object.' }]
  const v = value as Record<string, unknown>,
    issues: ConfigIssue[] = []
  if (v.kind !== 'exploration-campaign')
    issues.push({ field: 'kind', message: 'Expected exploration-campaign.' })
  if (typeof v.name !== 'string' || !v.name.trim())
    issues.push({ field: 'name', message: 'Expected a scene name.' })
  for (const [key, min, max] of [
    ['pointCount', 600, 24000],
    ['pointSize', 1, 5],
  ] as const) {
    if (
      typeof v[key] !== 'number' ||
      !Number.isFinite(v[key]) ||
      v[key] < min ||
      v[key] > max ||
      (key === 'pointCount' && !Number.isInteger(v[key]))
    )
      issues.push({
        field: key,
        message: `Expected a number from ${min} to ${max}.`,
      })
  }
  for (const key of ['terrainColor', 'accentColor', 'backgroundColor'])
    if (typeof v[key] !== 'string' || !/^#[\da-f]{6}$/i.test(v[key]))
      issues.push({ field: key, message: 'Expected a six-digit hex colour.' })
  for (const key of Object.keys(v))
    if (
      ![
        'kind',
        'name',
        'pointCount',
        'pointSize',
        'terrainColor',
        'accentColor',
        'backgroundColor',
      ].includes(key)
    )
      issues.push({ field: key, message: 'Unknown field.' })
  return issues
}
export function parseExplorationConfig(value: unknown): ExplorationConfig {
  const issues = validateExplorationConfig(value)
  if (issues.length)
    throw new Error(issues.map((i) => `${i.field}: ${i.message}`).join('\n'))
  return value as ExplorationConfig
}
