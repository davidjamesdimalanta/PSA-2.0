import type { CompositionId } from './mineResponsive'

export type OpeningGlow = {
  shape: 'circle' | 'ellipse'
  x: number
  y: number
  radiusX: number
  radiusY: number
}
export type OpeningGlowProfiles = Partial<Record<CompositionId, OpeningGlow>>

export const defaultOpeningGlow: Readonly<OpeningGlow> = Object.freeze({
  shape: 'ellipse', x: 76, y: 57, radiusX: 40, radiusY: 50,
})
export const openingGlowBounds = {
  x: { min: 0, max: 100 },
  y: { min: 0, max: 100 },
  radiusX: { min: 1, max: 150 },
  radiusY: { min: 1, max: 150 },
} as const
const profiles = { desktop: true, tablet: true, mobileLandscape: true, phone: true } satisfies Record<CompositionId, true>
const axes = ['x', 'y', 'radiusX', 'radiusY'] as const
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export function parseOpeningGlow(value: unknown): OpeningGlowProfiles {
  if (!isRecord(value)) throw Error('Invalid opening glow profiles.')
  const result: OpeningGlowProfiles = {}
  for (const [id, glow] of Object.entries(value)) {
    if (!Object.hasOwn(profiles, id)) throw Error('Unknown opening glow profile.')
    if (!isRecord(glow) || Object.keys(glow).length !== 5 || (glow.shape !== 'circle' && glow.shape !== 'ellipse')) {
      throw Error('Invalid opening glow shape.')
    }
    for (const key of axes) {
      const value = glow[key], { min, max } = openingGlowBounds[key]
      if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
        throw Error(`Invalid opening glow ${key}.`)
      }
    }
    result[id as CompositionId] = glow as OpeningGlow
  }
  return result
}

export function openingGlowAt(value: OpeningGlowProfiles | undefined, profile: CompositionId): Readonly<OpeningGlow> {
  return value?.[profile] ?? value?.desktop ?? defaultOpeningGlow
}

/** Keep the 1600 × 945 coordinates even when the glow paints the whole hero. */
export function openingGlowStyle(glow: Readonly<OpeningGlow>, plane: 'fixed' | 'hero' = 'fixed') {
  const aspect = 945 / 1600
  const vertical = (value: number) => plane === 'hero' ? `${value * aspect}cqw` : `${value}%`
  const centerY = plane === 'hero'
    ? `calc(${vertical(glow.y)} + var(--mine-glow-offset-y, 0px))`
    : vertical(glow.y)
  const center = `${glow.x}% ${centerY}`
  const radiusY = glow.shape === 'circle' ? glow.radiusX * 1600 / 945 : glow.radiusY
  return {
    background: `radial-gradient(ellipse ${glow.radiusX}% ${vertical(radiusY)} at ${center}, #0094f8 0%, transparent 85%)`,
    transformOrigin: center,
  }
}
