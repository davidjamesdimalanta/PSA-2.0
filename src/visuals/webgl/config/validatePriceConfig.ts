import type { ConfigIssue } from './validateWaveConfig'

export type PriceConfig = {
  kind: 'price-galaxy'
  name: string
  text: '$995'
  seed: number
  pointCount: number
  pointSize: number
  spread: number
  depth: number
  textWidth: number
  textDepth: number
  galaxyColor: string
  priceColor: string
  backgroundColor: string
  holdSeconds: number
  morphSeconds: number
}

const ranges = {
  seed: [0, 1_000_000], pointCount: [500, 12_000], pointSize: [1, 6],
  spread: [24, 48], depth: [10, 28], textWidth: [12, 24], textDepth: [0, 2],
  holdSeconds: [1, 20], morphSeconds: [1, 20],
} as const
const colors = ['galaxyColor', 'priceColor', 'backgroundColor'] as const

export function validatePriceConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: '$', message: 'Expected a preset object.' }]
  const data = value as Record<string, unknown>
  const issues: ConfigIssue[] = []
  if (data.kind !== 'price-galaxy') issues.push({ field: 'kind', message: 'Expected price-galaxy.' })
  if (data.text !== '$995') issues.push({ field: 'text', message: 'Expected $995.' })
  if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 80) issues.push({ field: 'name', message: 'Expected a name of 1–80 characters.' })
  for (const [field, [min, max]] of Object.entries(ranges)) {
    const number = data[field]
    const integer = field === 'seed' || field === 'pointCount'
    if (typeof number !== 'number' || !Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number))) {
      issues.push({ field, message: `Expected ${integer ? 'an integer' : 'a finite number'} from ${min} to ${max}.` })
    }
  }
  for (const field of colors) if (typeof data[field] !== 'string' || !/^#[\da-f]{6}$/i.test(data[field])) issues.push({ field, message: 'Expected a six-digit hex colour.' })
  const known = new Set(['kind', 'name', 'text', ...Object.keys(ranges), ...colors])
  for (const field of Object.keys(data)) if (!known.has(field)) issues.push({ field, message: 'Unknown preset field.' })
  return issues
}

export function parsePriceConfig(value: unknown): PriceConfig {
  const issues = validatePriceConfig(value)
  if (issues.length) throw new Error(issues.map(({ field, message }) => `${field}: ${message}`).join('\n'))
  return value as PriceConfig
}
