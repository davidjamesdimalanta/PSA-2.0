import type { WaveConfig } from '../types'
import { MAX_SOURCE_POINT_COUNT } from '../lib/pointCount'

type NumberRule = { kind: 'number'; min?: number; max?: number; integer?: boolean }
type Rule<T> = [T] extends [number] ? NumberRule
  : [T] extends [boolean] ? { kind: 'boolean' }
  : { kind: 'string'; values?: readonly T[]; color?: boolean }
type ConfigRules = { [K in keyof WaveConfig]: Rule<WaveConfig[K]> }

const number = { kind: 'number' } as const
const positive = { kind: 'number', min: 0.0001 } as const
const nonnegative = { kind: 'number', min: 0 } as const
const unit = { kind: 'number', min: 0, max: 1 } as const
const boolean = { kind: 'boolean' } as const
const color = { kind: 'string', color: true } as const
const easing = { kind: 'string', values: [
  'linear', 'easeIn', 'easeOut', 'easeInOut', 'easeInOutSine', 'easeInOutExpo',
  'easeInBack', 'easeOutBack', 'easeInOutBack', 'customBezier',
] } as const

// Exhaustive against WaveConfig: adding a field requires defining its contract.
export const waveConfigRules = {
  surfaceShape: { kind: 'string', values: ['ribbon', 'globeFibonacci', 'globeGrid', 'globeMap', 'cloud'] },
  motionMode: { kind: 'string', values: ['wave', 'current'] },
  stripeFold: boolean,
  morphTarget: { kind: 'string', values: ['none'] },
  morphDuration: positive,
  morphEasing: easing,
  morphBezierX1: unit,
  morphBezierY1: number,
  morphBezierX2: unit,
  morphBezierY2: number,
  morphScale: positive,
  morphOffsetX: number,
  morphOffsetY: number,
  morphOffsetZ: number,
  morphRotationX: number,
  morphRotationY: number,
  morphRotationZ: number,
  cursorForceEnabled: boolean,
  cursorForceMode: { kind: 'string', values: ['repel', 'water', 'anchored'] },
  cursorForceStrength: nonnegative,
  cursorForceRadius: positive,
  cursorForceReturn: nonnegative,
  cursorWaterModel: { kind: 'string', values: ['fluid', 'ripple', 'trail'] },
  cursorWaterStrength: nonnegative,
  cursorWaterRadius: positive,
  cursorWaterDecay: nonnegative,
  cursorWaterViscosity: nonnegative,
  cursorWaterVorticity: nonnegative,
  cursorWaterTension: nonnegative,
  cursorWaterTrailCurl: nonnegative,
  cursorWaterTrailLength: { kind: 'number', min: 1, max: 12, integer: true },
  cloudConnectionEasing: easing,
  cloudConnectionFrequency: nonnegative,
  cloudConnectionSpeed: positive,
  cloudConnectionDiameter: positive,
  cloudConnectionChainLength: { kind: 'number', min: 1, max: 8, integer: true },
  cloudConnectionColor: color,
  cloudDensity: positive,
  cloudDepth: positive,
  cloudEdgeSoftness: unit,
  cloudLobeDefinition: unit,
  cloudBreathing: nonnegative,
  cloudBreathingSpeed: nonnegative,
  morphTriggerSize: positive,
  columns: { kind: 'number', min: 1, max: MAX_SOURCE_POINT_COUNT, integer: true },
  rows: { kind: 'number', min: 1, max: MAX_SOURCE_POINT_COUNT, integer: true },
  fieldWidth: positive,
  fieldHeight: positive,
  pointSize: positive,
  pointColor: color,
  highlightColor: color,
  backgroundColor: color,
  opacity: unit,
  amplitude: number,
  frequencyX: number,
  frequencyZ: number,
  secondaryNoise: unit,
  speed: number,
  currentDirection: number,
  currentSpeed: number,
  currentMeander: number,
  currentSpan: positive,
  currentSurfaceScale: number,
  twistX: number,
  twistY: number,
  twistZ: number,
  twistPowerX: positive,
  twistPowerY: positive,
  twistPowerZ: positive,
  rotationX: number,
  rotationY: number,
  rotationZ: number,
  scale: positive,
  scaleX: positive,
  scaleY: positive,
  scaleZ: positive,
  cameraAzimuth: number,
  cameraElevation: number,
  cameraTargetX: number,
  cameraTargetY: number,
  cameraTargetZ: number,
  cameraZoom: positive,
} satisfies ConfigRules

export type ConfigIssue = { field: string; message: string }

export function validateWaveConfig(input: unknown): ConfigIssue[] {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return [{ field: '$', message: 'Expected a WaveConfig object.' }]
  }
  const values = input as Record<string, unknown>
  const issues: ConfigIssue[] = []
  const rules: Record<string, Rule<number> | Rule<string> | Rule<boolean>> = waveConfigRules
  for (const [field, rule] of Object.entries(rules)) {
    const value = values[field]
    let message = ''
    if (typeof value !== rule.kind) message = `Expected ${rule.kind}.`
    else if (rule.kind === 'number' && typeof value === 'number') {
      if (!Number.isFinite(value)) message = 'Must be finite.'
      else if (rule.integer && !Number.isInteger(value)) message = 'Must be an integer.'
      else if (rule.min !== undefined && value < rule.min) message = `Must be at least ${rule.min}.`
      else if (rule.max !== undefined && value > rule.max) message = `Must be at most ${rule.max}.`
    } else if (rule.kind === 'string' && typeof value === 'string') {
      if (rule.values && !rule.values.includes(value)) message = `Expected one of: ${rule.values.join(', ')}.`
      else if (rule.color && !/^#[\da-f]{6}$/i.test(value)) message = 'Expected a six-digit hex color (#0094f8).'
    }
    if (message) issues.push({ field, message })
  }
  for (const field of Object.keys(values)) {
    if (!Object.hasOwn(rules, field)) issues.push({ field, message: 'Unknown field; check for a typo.' })
  }
  if (typeof values.columns === 'number' && typeof values.rows === 'number') {
    const count = values.columns * values.rows
      * (values.surfaceShape === 'cloud' && typeof values.cloudDensity === 'number' ? values.cloudDensity : 1)
    if (count > MAX_SOURCE_POINT_COUNT) {
      issues.push({ field: 'columns × rows', message: `Requested ${count} points; budget is ${MAX_SOURCE_POINT_COUNT} (including cloudDensity).` })
    }
  }
  return issues
}

export function parseWaveConfig(input: unknown, name: string): WaveConfig {
  const issues = validateWaveConfig(input)
  if (issues.length) throw new Error(`${name}: ${issues.map(({ field, message }) => `${field}: ${message}`).join('; ')}`)
  return input as WaveConfig
}
