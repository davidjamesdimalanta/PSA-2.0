import type { MorphPreviewMode, Preset, TerrainPeak, WaveConfig } from '../types'
import { defaultGifSettings, type GifSettings } from './gifTypes'

const PREFIX = 'morph-field-studio:preset:v1:'
const LAST = 'morph-field-studio:last-preset:v1'
const LEGACY = 'morph-field-studio:tab-state:v1'
export type StudioPresetState = {
  savedAt?: number
  version: 1; config: WaveConfig; playing: boolean; previewMode: MorphPreviewMode
  activePreset: string; basePresetName: string; gifSettings: GifSettings
}
const canonicalName = (name: unknown) => name === 'Chart' ? 'Deswik terrain' : name === 'Stacked Area Chart' ? 'stacked area chart' : name
const keyFor = (name: string) => PREFIX + encodeURIComponent(name)
function read(kind: 'localStorage' | 'sessionStorage', key: string) {
  try { return window[kind].getItem(key) } catch { return null }
}
function write(kind: 'localStorage' | 'sessionStorage', key: string, value: string) {
  try { window[kind].setItem(key, value); return true } catch { return false }
}
export function defaultPresetState(preset: Preset, playing = true): StudioPresetState {
  return { version: 1, config: { ...preset.config }, playing, previewMode: 'hover', activePreset: preset.name, basePresetName: preset.name, gifSettings: { ...defaultGifSettings } }
}
function hydrate(raw: string | null, preset: Preset): StudioPresetState | null {
  try {
    if (!raw) return null
    const data = JSON.parse(raw)
    if (data.version !== 1 || canonicalName(data.basePresetName) !== preset.name || !data.config || typeof data.config !== 'object' || Array.isArray(data.config)) return null
    const stored = data.config as Partial<WaveConfig>
    const legacyTerrain = (stored.surfaceShape as string) === 'chart' || (stored.surfaceShape === 'deswikPeaks' && Array.isArray(stored.terrainPeaks) && stored.terrainPeaks.some((peak: TerrainPeak) => typeof peak?.z !== 'number' || typeof peak?.size !== 'number'))
    const config = { ...preset.config, ...stored, colorBindings: stored.colorBindings ?? {} }
    if (legacyTerrain) {
      // Migrate obsolete terrain sampling while retaining unrelated authored controls.
      const fields = ['surfaceShape', 'terrainPeaks', 'terrainLayers', 'terrainVerticalSpan', 'columns', 'rows', 'fieldWidth', 'fieldHeight', 'pointSize', 'cameraAzimuth', 'cameraElevation', 'cameraTargetX', 'cameraTargetY', 'cameraTargetZ', 'cameraZoom'] as const
      Object.assign(config, Object.fromEntries(fields.map(key => [key, preset.config[key]])))
    }
    config.pointSize = typeof config.pointSize === 'number' ? Math.max(4, Math.min(16, config.pointSize)) : preset.config.pointSize
    config.morphDuration = stored.surfaceShape === 'price' && config.morphDuration === 4.5 ? 1 : typeof config.morphDuration === 'number' ? Math.max(0, Math.min(4, config.morphDuration)) : preset.config.morphDuration
    const gif = data.gifSettings
    return { version: 1, savedAt: typeof data.savedAt === 'number' ? data.savedAt : 0, config, basePresetName: preset.name,
      activePreset: data.activePreset === 'Custom' ? 'Custom' : preset.name,
      playing: typeof data.playing === 'boolean' ? data.playing : true,
      previewMode: ['source', 'target', 'hover'].includes(data.previewMode) ? data.previewMode : 'hover',
      gifSettings: {
        duration: ['auto', '3', '6', '10', '15'].includes(gif?.duration) ? gif.duration : defaultGifSettings.duration,
        fps: [10, 15, 20, 30].includes(gif?.fps) ? gif.fps : defaultGifSettings.fps,
        maxSize: [480, 640, 960].includes(gif?.maxSize) ? gif.maxSize : defaultGifSettings.maxSize,
      },
    }
  } catch { return null }
}
export function loadPresetState(preset: Preset) {
  const key = keyFor(preset.name)
  const local = hydrate(read('localStorage', key), preset), session = hydrate(read('sessionStorage', key), preset)
  if (!local) return session
  return session && (session.savedAt ?? 0) > (local.savedAt ?? 0) ? session : local
}
/** Separate keys keep changes to one preset from overwriting other presets or tabs. */
export function savePresetState(state: StudioPresetState) {
  const value = JSON.stringify({ ...state, savedAt: Date.now() }), key = keyFor(state.basePresetName)
  const local = write('localStorage', key, value), session = write('sessionStorage', key, value)
  if (local) write('localStorage', LAST, state.basePresetName)
  if (session) write('sessionStorage', LAST, state.basePresetName)
  return local || session
}
export function restoreInitialPreset(presets: readonly Preset[], requested: string | null) {
  const legacyRaw = read('sessionStorage', LEGACY)
  let legacy: StudioPresetState | null = null
  try {
    const data = JSON.parse(legacyRaw ?? 'null')
    const preset = presets.find(p => p.name === canonicalName(data?.basePresetName))
    if (preset) { legacy = hydrate(legacyRaw, preset); if (legacy && !loadPresetState(preset)) savePresetState(legacy) }
  } catch { /* Invalid legacy data must not prevent the Studio from opening. */ }
  const last = read('sessionStorage', LAST) ?? read('localStorage', LAST) ?? legacy?.basePresetName
  const preset = presets.find(p => p.name === canonicalName(requested))
    ?? presets.find(p => p.name === canonicalName(last))
    ?? presets.find(p => p.name === 'Stripe landing current') ?? presets[0]
  return loadPresetState(preset) ?? defaultPresetState(preset)
}
export function reflectPresetInUrl(name: string) {
  const url = new URL(window.location.href)
  url.searchParams.set('preset', name)
  window.history.replaceState(window.history.state, '', url)
}
