import type { ConfigIssue } from './validateWaveConfig'

export type WaterfallConfig = {
  kind: 'waterfall-ore'
  target?: 'ore' | 'core-rig'
  name: string
  seed: number
  spacing: number
  pointSize: number
  oreColor: string
  backgroundColor: string
  wireColor: string
  increaseColor: string
  decreaseColor: string
  initialColor: string
  holdSeconds: number
  morphSeconds: number
}

const ranges = {
  seed: [0, 1_000_000], spacing: [0.065, 0.16], pointSize: [1, 5],
  holdSeconds: [1, 20], morphSeconds: [1, 20],
} as const
const colors = ['oreColor', 'backgroundColor', 'wireColor', 'increaseColor', 'decreaseColor', 'initialColor'] as const

export function validateWaterfallConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: '$', message: 'Expected a preset object.' }]
  const data = value as Record<string, unknown>
  const issues: ConfigIssue[] = []
  if (data.kind !== 'waterfall-ore') issues.push({ field: 'kind', message: 'Expected waterfall-ore.' })
  if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 80) issues.push({ field: 'name', message: 'Expected a name of 1–80 characters.' })
  for (const [field, [min, max]] of Object.entries(ranges)) {
    const v = data[field]
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (field === 'seed' && !Number.isInteger(v))) {
      issues.push({ field, message: `Expected ${field === 'seed' ? 'an integer' : 'a finite number'} from ${min} to ${max}.` })
    }
  }
  for (const field of colors) if (typeof data[field] !== 'string' || !/^#[\da-f]{6}$/i.test(data[field])) issues.push({ field, message: 'Expected a six-digit hex colour.' })
  if (data.target !== undefined && data.target !== 'ore' && data.target !== 'core-rig') issues.push({ field: 'target', message: 'Expected ore or core-rig.' })
  const known = new Set(['kind', 'name', 'target', ...Object.keys(ranges), ...colors])
  for (const field of Object.keys(data)) if (!known.has(field)) issues.push({ field, message: 'Unknown preset field.' })
  return issues
}

export function parseWaterfallConfig(value: unknown): WaterfallConfig {
  const issues = validateWaterfallConfig(value)
  if (issues.length) throw new Error(issues.map(({ field, message }) => `${field}: ${message}`).join('\n'))
  return value as WaterfallConfig
}
