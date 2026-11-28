import preset from './global-support.json'
export type SupportLocation = { id: string; name: string; latitude: number; longitude: number }
export type GlobalSupportConfig = {
  kind: 'global-support'; version: 2; rotationSpeed: number; longitude: number; latitude: number;
  roll?: number; offsetX?: number; offsetY?: number; scale?: number; dotSize: number; markerSize: number; arcOpacity: number; showArcs: boolean; locations: SupportLocation[];
}
export const globalSupportRanges = {
  rotationSpeed: [0, .12], longitude: [-180, 180], latitude: [-180, 180],
  dotSize: [1, 4], markerSize: [.5, 1.8], arcOpacity: [0, 1],
} as const
export function parseGlobalSupportConfig(value: unknown): GlobalSupportConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a globe configuration.')
  const config = value as Record<string, unknown>
  if (config.kind !== 'global-support' || typeof config.showArcs !== 'boolean') throw new Error('Invalid globe configuration.')
  for (const [key, [min, max]] of Object.entries(globalSupportRanges)) {
    const n = config[key]
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) throw new Error(`${key} must be between ${min} and ${max}.`)
  }
  for (const [key, min, max] of [['offsetX', -100, 100], ['offsetY', -100, 100], ['scale', .5, 2]] as const) {
    const value = config[key]
    if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)) throw new Error(`Invalid globe ${key}.`)
  }
  if (config.roll !== undefined && (typeof config.roll !== 'number' || !Number.isFinite(config.roll) || Math.abs(config.roll) > Math.PI)) throw new Error('Invalid globe roll.')
  if (!Array.isArray(config.locations) || config.locations.length > 64) throw new Error('Expected up to 64 globe locations.')
  const ids = new Set<string>()
  for (const point of config.locations) {
    if (!point || typeof point.id !== 'string' || !point.id || ids.has(point.id) || typeof point.name !== 'string' || !point.name.trim()
      || !Number.isFinite(point.latitude) || Math.abs(point.latitude) > 90 || !Number.isFinite(point.longitude) || Math.abs(point.longitude) > 180) throw new Error('Each location needs a unique ID, a name, and valid latitude / longitude.')
    ids.add(point.id)
  }
  if (config.version !== undefined && config.version !== 2) throw new Error('Unsupported globe configuration version.')
  const locations = structuredClone(config.locations) as SupportLocation[]
  // Upgrade the original cached 24-marker map without resetting authored views
  // or edited coordinates. Versioned imports remain exact, including removals.
  const originalIds = preset.locations.filter(point => point.id !== 'toronto').map(point => point.id)
  if (config.version === undefined && locations.length === originalIds.length && originalIds.every(id => ids.has(id))) {
    locations.push(structuredClone(preset.locations.find(point => point.id === 'toronto')!))
  }
  return { ...structuredClone(config), version: 2, locations } as GlobalSupportConfig
}
export const globalSupportPreset = parseGlobalSupportConfig(preset)
