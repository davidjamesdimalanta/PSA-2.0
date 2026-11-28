import { dotTextures, horizonControls, horizonNumberKeys, type HorizonConfig } from './horizonControls'
import type { ConfigIssue } from './validateWaveConfig'

const hex = (value: unknown) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
export const horizonPointCount = (config: HorizonConfig) => config.railCount * config.rows * config.columns

export function validateHorizonConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: '$', message: 'Expected a preset object.' }]
  const data = value as Record<string, unknown>
  const issues: ConfigIssue[] = []
  const issue = (field: string, message: string) => issues.push({ field, message })
  for (const key of horizonNumberKeys) {
    const v = data[key]
    const { min, max, step } = horizonControls[key]
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (step === 1 && !Number.isInteger(v))) {
      issue(key, `Expected ${step === 1 ? 'an integer' : 'a finite number'} between ${min} and ${max}.`)
    }
  }
  if (data.kind !== 'horizon-dots') issue('kind', 'Expected horizon-dots.')
  if (!['solid', 'trails', 'pulse'].includes(data.motion as string)) issue('motion', 'Unknown motion.')
  if (!hex(data.backgroundColor)) issue('backgroundColor', 'Expected a six-digit hex colour.')
  if (typeof data.cursorForceEnabled !== 'boolean') issue('cursorForceEnabled', 'Expected a boolean.')
  if (!['repel', 'water', 'anchored'].includes(data.cursorForceMode as string)) issue('cursorForceMode', 'Unknown pointer mode.')
  if (!Array.isArray(data.gradientStops) || data.gradientStops.length < 2 || data.gradientStops.length > 6 || !data.gradientStops.every(hex)) {
    issue('gradientStops', 'Expected 2–6 hex colours.')
  }
  if (!Array.isArray(data.railStyles) || data.railStyles.length !== data.railCount) {
    issue('railStyles', 'Provide one style for each rail.')
  } else {
    data.railStyles.forEach((style, index) => {
      if (!style || typeof style !== 'object' || !hex(style.color) || !dotTextures.includes(style.texture)
        || typeof style.size !== 'number' || !Number.isFinite(style.size) || style.size < 0.3 || style.size > 3
        || Object.keys(style).some((key) => !['color', 'size', 'texture'].includes(key))) {
        issue(`railStyles.${index}`, 'Expected a colour, a size from 0.3–3 and a supported texture.')
      }
    })
  }
  const flips = [data.flip0, data.flip1, data.flip2, data.flip3] as number[]
  if (flips.some((v, i) => i > 0 && v <= flips[i - 1])) issue('flip0…flip3', 'Colour flip times must increase.')
  if (Number(data.fallStart) >= Number(data.lifetime)) issue('fallStart', 'Fall must start before lifetime ends.')
  if (Number(data.rise) >= Number(data.fallStart)) issue('rise', 'Rise must finish before fall starts.')
  if (horizonPointCount(data as HorizonConfig) > 64512) issue('railCount × rows × columns', 'Exceeds the 64,512-point budget.')
  const known = new Set<string>([...horizonNumberKeys, 'kind', 'motion', 'backgroundColor', 'cursorForceEnabled', 'cursorForceMode', 'gradientStops', 'railStyles'])
  for (const key of Object.keys(data)) if (!known.has(key)) issue(key, 'Unknown preset field.')
  return issues
}

export function parseHorizonConfig(value: unknown): HorizonConfig {
  const issues = validateHorizonConfig(value)
  if (issues.length) throw new Error(issues.map(({ field, message }) => `${field}: ${message}`).join('\n'))
  return value as HorizonConfig
}
