import gridPulseCrossing from './grid-pulse-crossing.json'
import gridPulseAlternating from './grid-pulse-alternating.json'
import gridPulseBlooms from './grid-pulse-blooms.json'
import gridPulseGradient from './grid-pulse-gradient.json'
import gridPulseRipple from './grid-pulse-ripple.json'
import gridPulseTraces from './grid-pulse-traces.json'
import radialCorner from './radial-isometric-corner.json'
import radialIsometric from './radial-isometric.json'
import pairedIndigo from './radial-blue-indigo.json'
import pairedTurquoise from './radial-blue-turquoise.json'
import pairedOrange from './radial-blue-orange.json'
import radial0 from './radial-blue.json'
import radial1 from './radial-indigo.json'
import radial2 from './radial-turquoise.json'
import radial3 from './radial-spectrum.json'
import contour from './contour-current.json'
import bloom from './signal-bloom.json'
import thermal from './thermal-fold.json'
import assembly from './measured-assembly.json'
import type { ConfigIssue } from '../../webgl/config/validateWaveConfig'

export const pairedRadialIds = ['radial-blue-indigo', 'radial-blue-turquoise', 'radial-blue-orange', 'radial-isometric', 'radial-isometric-corner'] as const
export const isIsometricRadialId = (id: string) => id === 'radial-isometric' || id === 'radial-isometric-corner'
export const gradientCorners = ['bottom-right', 'bottom-left', 'top-right', 'top-left'] as const
export const isPairedRadialId = (id: string) => pairedRadialIds.some(variant => variant === id)
export const radialPatternIds = ['radial-blue', 'radial-indigo', 'radial-turquoise', 'radial-spectrum', ...pairedRadialIds] as const
export type RadialPatternId = typeof radialPatternIds[number]
export const isRadialPatternId = (id: string): id is RadialPatternId => radialPatternIds.includes(id as RadialPatternId)
export const radialRanges = { grain: [0, .3], grainScale: [.5, 3], radius: [.25, 2.5], softness: [.1, 1] } as const
// Stroke roles are chosen against each blue-pair background, not shared across light and dark fields.
export const isometricPalettes = [
  { label: 'White', primaryColor: '#FFFFFF', value: '#FFFFFF', gridColor: '#C7D0D6', cursorColor: '#0094F8' },
  { label: 'Brand Blue', primaryColor: '#0094F8', value: '#0094F8', gridColor: '#C7D0D6', cursorColor: '#FFFFFF' },
  { label: 'Blue + Indigo', primaryColor: '#0094F8', value: '#0018F8', gridColor: '#C7D0D6', cursorColor: '#FFFFFF' },
  { label: 'Blue + Turquoise', primaryColor: '#0094F8', value: '#00F8E0', gridColor: '#C7D0D6', cursorColor: '#001579' },
  { label: 'Blue + Orange', primaryColor: '#0094F8', value: '#F86400', gridColor: '#C7D0D6', cursorColor: '#790000' },
] as const
export const textBlendModes = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'] as const
export type TextBlendMode = typeof textBlendModes[number]
export const landingTextDefaults = { textBlendMode: 'hard-light', textColor: '#BFFFFF' } as const
export const gridCursorDefaults = { cursorRadius: 180, cursorStrength: 1, cursorColor: '#FFFFFF' } as const
export const gridRanges = { gridOpacity: [0, 1], gridSpacing: [24, 160], gridWidth: [.3, 2], cursorRadius: [60, 360], cursorStrength: [0, 1] } as const
export type GridRange = keyof typeof gridRanges
export type RadialRange = keyof typeof radialRanges
// Order matches the fragment shader’s mode indices.
export const gridPulseIds = ['grid-pulse-gradient', 'grid-pulse-ripple', 'grid-pulse-traces',
  'grid-pulse-crossing', 'grid-pulse-alternating', 'grid-pulse-blooms'] as const
type GridPulseId = typeof gridPulseIds[number]
export const isGridPulseId = (id: string): id is GridPulseId => gridPulseIds.some(variant => variant === id)
export const gridPulseKeys = ['gridOpacity', 'gridSpacing', 'gridWidth'] as const

export const brandPatternIds = ['contour-current', 'signal-bloom', 'thermal-fold', 'measured-assembly', ...radialPatternIds, ...gridPulseIds] as const
export type BrandPatternId = typeof brandPatternIds[number]
export const brandPatternNames: Record<BrandPatternId, string> = {
  'contour-current': 'Contour Current', 'signal-bloom': 'Signal Bloom',
  'thermal-fold': 'Thermal Fold', 'measured-assembly': 'Measured Assembly',
  'grid-pulse-gradient': 'Grid Pulse · Gradient Sweep',
  'grid-pulse-ripple': 'Grid Pulse · Ripple',
  'grid-pulse-traces': 'Grid Pulse · Line Traces',
  'grid-pulse-crossing': 'Grid Pulse · Crossing Waves',
  'grid-pulse-alternating': 'Grid Pulse · Alternating Lines',
  'grid-pulse-blooms': 'Grid Pulse · Vertex Blooms',
  'radial-blue': 'Radial · Blue',
  'radial-indigo': 'Radial · Indigo',
  'radial-turquoise': 'Radial · Turquoise',
  'radial-spectrum': 'Radial · Spectrum',
  'radial-blue-indigo': 'Radial · Blue + Indigo',
  'radial-blue-turquoise': 'Radial · Blue + Turquoise',
  'radial-blue-orange': 'Radial · Blue + Orange',
  'radial-isometric': 'Radial Isometric',
  'radial-isometric-corner': 'Radial Isometric · Corner',
}
export const brandRanges = {
  density: [24, 100], zoom: [.5, 1.8], speed: [0, 2], intensity: [.2, 1.5],
  spread: [0, 1], rotation: [-180, 180], offsetX: [-50, 50], offsetY: [-50, 50], pointSize: [1, 6],
} as const
export type BrandRange = keyof typeof brandRanges
export type BrandPatternConfig = { kind: 'brand-pattern'; variant: BrandPatternId;
  surfaceColor: string; primaryColor: string; secondaryColor: string; accentColor: string; warmColor: string;
} & Record<BrandRange, number> & Partial<Record<RadialRange, number>> & Partial<Record<GridRange, number>> & { corner?: typeof gradientCorners[number]; backgroundMode?: 'paired' | 'white-spectrum'; driftSpeed?: number; gridColor?: string; cursorColor?: string; textBlendMode?: TextBlendMode; textColor?: string }
export const isBrandPatternId = (id: string): id is BrandPatternId => brandPatternIds.includes(id as BrandPatternId)
const colourKeys = ['surfaceColor', 'primaryColor', 'secondaryColor', 'accentColor', 'warmColor'] as const
export function validateBrandPatternConfig(value: unknown): ConfigIssue[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ field: 'config', message: 'Expected a brand pattern object.' }]
  const config = value as Record<string, unknown>, issues: ConfigIssue[] = []
  if (config.kind !== 'brand-pattern') issues.push({ field: 'kind', message: 'Expected brand-pattern.' })
  if (typeof config.variant !== 'string' || !isBrandPatternId(config.variant)) issues.push({ field: 'variant', message: 'Unknown brand pattern.' })
  for (const key of colourKeys) if (typeof config[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(config[key] as string)) issues.push({ field: key, message: 'Use a six-digit hex colour.' })
  for (const [key, [min, max]] of Object.entries(brandRanges)) {
    const n = config[key]
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max || (key === 'density' && !Number.isInteger(n))) issues.push({ field: key, message: `Expected ${min}–${max}${key === 'density' ? ' as an integer' : ''}.` })
  }
  if (typeof config.variant === 'string' && isRadialPatternId(config.variant)) {
    for (const [key, [min, max]] of Object.entries(radialRanges)) {
      const n = config[key]
      if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) issues.push({ field: key, message: `Expected ${min}–${max}.` })
    }
  }
  if (typeof config.variant === 'string' && isPairedRadialId(config.variant) && config.driftSpeed !== undefined) {
    if (typeof config.driftSpeed !== 'number' || !Number.isFinite(config.driftSpeed) || config.driftSpeed < 0 || config.driftSpeed > 2) issues.push({ field: 'driftSpeed', message: 'Expected 0–2.' })
  }
  if (typeof config.variant === 'string' && isIsometricRadialId(config.variant)) {
    if (config.backgroundMode !== undefined && (typeof config.backgroundMode !== 'string' || !['paired', 'white-spectrum'].includes(config.backgroundMode))) issues.push({ field: 'backgroundMode', message: 'Choose a supported background mode.' })
    if (config.textBlendMode !== undefined && !textBlendModes.some(mode => mode === config.textBlendMode)) issues.push({ field: 'textBlendMode', message: 'Choose a supported mix blend mode.' })
    if (config.textColor !== undefined && (typeof config.textColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(config.textColor))) issues.push({ field: 'textColor', message: 'Use a six-digit hex colour.' })
    if (typeof config.gridColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(config.gridColor)) issues.push({ field: 'gridColor', message: 'Use a six-digit hex colour.' })
    if (config.cursorColor !== undefined && (typeof config.cursorColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(config.cursorColor))) issues.push({ field: 'cursorColor', message: 'Use a six-digit hex colour.' })
    for (const [key, [min, max]] of Object.entries(gridRanges)) {
      const n = config[key] === undefined && key in gridCursorDefaults ? gridCursorDefaults[key as keyof typeof gridCursorDefaults] : config[key]
      if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) issues.push({ field: key, message: `Expected ${min}–${max}.` })
    }
  }
  if (typeof config.variant === 'string' && isGridPulseId(config.variant)) {
    for (const key of gridPulseKeys) {
      const n = config[key]
      const [min, max] = gridRanges[key]
      if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) issues.push({ field: key, message: `Expected ${min}–${max}.` })
    }
  }
  if (config.variant === 'radial-isometric-corner' && config.corner !== undefined && !gradientCorners.some(c => c === config.corner)) issues.push({ field: 'corner', message: 'Choose a supported corner.' })
  return issues
}
export function parseBrandPatternConfig(value: unknown, expected?: BrandPatternId): BrandPatternConfig {
  const issues = validateBrandPatternConfig(value)
  if (issues.length) throw new Error(issues.map(issue => `${issue.field}: ${issue.message}`).join(' '))
  const config = value as BrandPatternConfig
  if (expected && config.variant !== expected) throw new Error(`Choose a ${brandPatternNames[expected]} preset.`)
  const parsed = Object.fromEntries(['kind', 'variant', ...colourKeys, ...Object.keys(brandRanges), ...(isRadialPatternId(config.variant) ? Object.keys(radialRanges) : []), ...(isIsometricRadialId(config.variant) ? ['gridColor', 'cursorColor', 'textBlendMode', 'textColor', ...Object.keys(gridRanges)] : isGridPulseId(config.variant) ? gridPulseKeys : [])].map(key => [key, (config as unknown as Record<string, unknown>)[key]])) as BrandPatternConfig
  if (isIsometricRadialId(config.variant) && config.backgroundMode !== undefined) parsed.backgroundMode = config.backgroundMode
  // Existing paired presets gain ambient motion without replacing authored colours or crop.
  if (isPairedRadialId(config.variant)) parsed.driftSpeed = config.driftSpeed ?? 1
  if (typeof config.variant === 'string' && isIsometricRadialId(config.variant)) {
    parsed.textBlendMode = config.textBlendMode ?? landingTextDefaults.textBlendMode
    parsed.textColor = config.textColor ?? landingTextDefaults.textColor
    parsed.cursorRadius = config.cursorRadius ?? gridCursorDefaults.cursorRadius
    // Preserve a disabled interaction from the earlier lift preset; remove its obsolete field.
    const legacyLift = (value as Record<string, unknown>).cursorLift
    parsed.cursorStrength = config.cursorStrength ?? (legacyLift === 0 ? 0 : gridCursorDefaults.cursorStrength)
    parsed.cursorColor = config.cursorColor ?? gridCursorDefaults.cursorColor
  }
  if (config.variant === 'radial-isometric-corner') parsed.corner = config.corner ?? 'bottom-right'
  return parsed
}
export const brandPatternPresets: Record<BrandPatternId, BrandPatternConfig> = {
  'contour-current': parseBrandPatternConfig(contour), 'signal-bloom': parseBrandPatternConfig(bloom),
  'thermal-fold': parseBrandPatternConfig(thermal), 'measured-assembly': parseBrandPatternConfig(assembly),
  'radial-blue': parseBrandPatternConfig(radial0),
  'radial-indigo': parseBrandPatternConfig(radial1),
  'radial-turquoise': parseBrandPatternConfig(radial2),
  'radial-spectrum': parseBrandPatternConfig(radial3),
  'radial-blue-indigo': parseBrandPatternConfig(pairedIndigo),
  'radial-blue-turquoise': parseBrandPatternConfig(pairedTurquoise),
  'radial-blue-orange': parseBrandPatternConfig(pairedOrange),
  'radial-isometric': parseBrandPatternConfig(radialIsometric),
  'radial-isometric-corner': parseBrandPatternConfig(radialCorner),
  'grid-pulse-gradient': parseBrandPatternConfig(gridPulseGradient),
  'grid-pulse-ripple': parseBrandPatternConfig(gridPulseRipple),
  'grid-pulse-traces': parseBrandPatternConfig(gridPulseTraces),
  'grid-pulse-crossing': parseBrandPatternConfig(gridPulseCrossing),
  'grid-pulse-alternating': parseBrandPatternConfig(gridPulseAlternating),
  'grid-pulse-blooms': parseBrandPatternConfig(gridPulseBlooms),
}

export const brandPatternPointCount = (config: BrandPatternConfig) => config.variant === 'signal-bloom' ? config.density * 4 * Math.round(config.density * .7) : 0
