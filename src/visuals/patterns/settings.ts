import terrain from './terrain-reveal.json'
import routes from './signal-routes.json'
import plinth from './product-plinth.json'
import quiet from './quiet-grid.json'
import ridges from './quiet-grid-ridges.json'
import type { ConfigIssue } from '../webgl/config/validateWaveConfig'

export const patternIds = ['terrain-reveal', 'signal-routes', 'product-plinth', 'quiet-grid', 'quiet-grid-ridges'] as const
export type PatternId = typeof patternIds[number]
export type PatternConfig = {
  kind: 'isometric-pattern'; variant: PatternId;
  surfaceColor: string; lineColor: string; accentColor: string;
  density: number; lineOpacity: number; elevation: number; radius: number;
  speed: number; zoom: number; offsetX: number; offsetY: number; reveal: number;
}
export const patternNames: Record<PatternId, string> = {
  'terrain-reveal': 'Terrain Reveal', 'signal-routes': 'Signal Routes',
  'product-plinth': 'Product Plinth', 'quiet-grid': 'Quiet Grid', 'quiet-grid-ridges': 'Quiet Grid · Mountain Ridges',
}
export const patternRanges = {
  density: [24, 80], lineOpacity: [0, 1], elevation: [0, 2], radius: [1.5, 7],
  speed: [.1, 2], zoom: [.5, 1.8], offsetX: [-50, 50], offsetY: [-50, 50], reveal: [0, 1],
} as const
export type PatternRange = keyof typeof patternRanges
export const isPatternId = (id: string): id is PatternId => patternIds.includes(id as PatternId)
export function validatePatternConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: 'config', message: 'Expected a pattern object.' }]
  const config = value as Record<string, unknown>, issues: ConfigIssue[] = []
  if (config.kind !== 'isometric-pattern') issues.push({ field: 'kind', message: 'Expected isometric-pattern.' })
  if (typeof config.variant !== 'string' || !isPatternId(config.variant)) issues.push({ field: 'variant', message: 'Unknown pattern.' })
  for (const key of ['surfaceColor', 'lineColor', 'accentColor']) if (typeof config[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(config[key] as string)) issues.push({ field: key, message: 'Use a six-digit hex colour.' })
  for (const [key, [min, max]] of Object.entries(patternRanges)) {
    const n = config[key]
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max || (key === 'density' && !Number.isInteger(n))) issues.push({ field: key, message: `Expected ${min}–${max}${key === 'density' ? ' as an integer' : ''}.` })
  }
  return issues
}
export function parsePatternConfig(value: unknown, expected?: PatternId): PatternConfig {
  const issues = validatePatternConfig(value)
  if (issues.length) throw new Error(issues.map(issue => `${issue.field}: ${issue.message}`).join(' '))
  const config = value as PatternConfig
  if (expected && config.variant !== expected) throw new Error(`Choose a ${patternNames[expected]} preset.`)
  // Explicit fields keep imported metadata out of saved presets.
  return Object.fromEntries(['kind', 'variant', 'surfaceColor', 'lineColor', 'accentColor', ...Object.keys(patternRanges)].map(key => [key, (config as unknown as Record<string, unknown>)[key]])) as PatternConfig
}
export const patternPresets: Record<PatternId, PatternConfig> = {
  'terrain-reveal': parsePatternConfig(terrain), 'signal-routes': parsePatternConfig(routes),
  'product-plinth': parsePatternConfig(plinth), 'quiet-grid': parsePatternConfig(quiet), 'quiet-grid-ridges': parsePatternConfig(ridges),
}
