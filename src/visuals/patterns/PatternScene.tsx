import { useEffect, useRef, useState } from 'react'
import { createPatternField, type PatternFrame } from './createPatternField'
import { patternPresets, patternNames, type PatternConfig, type PatternId } from './settings'

export default function PatternScene({ config, id = 'terrain-reveal', frame = 'pointer', paused = false, replay = 0 }: { config?: PatternConfig; id?: PatternId; frame?: PatternFrame; paused?: boolean; replay?: number }) {
  const settings = config ?? patternPresets[id]
  const host = useRef<HTMLDivElement>(null), runtime = useRef<ReturnType<typeof createPatternField> | null>(null)
  const latest = useRef({ settings, frame, paused }); latest.current = { settings, frame, paused }
  const [error, setError] = useState('')
  useEffect(() => {
    if (!host.current) return
    setError('')
    try { runtime.current = createPatternField(host.current, latest.current.settings, latest.current.frame, latest.current.paused) }
    catch (error) { setError(error instanceof Error ? error.message : String(error)) }
    return () => { runtime.current?.dispose(); runtime.current = null }
  }, [settings.variant, settings.density, replay])
  useEffect(() => { runtime.current?.configure(settings, frame, paused) }, [settings, frame, paused])
  return <div ref={host} data-pattern={settings.variant} role="img" aria-label={patternNames[settings.variant]} style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', background: settings.surfaceColor, touchAction: 'pan-y' }}>
    <style>{'[data-pattern]>canvas{display:block;width:100%;height:100%}'}</style>
    {error && <p role="alert" data-scene-error={error}>Pattern unavailable: {error}</p>}
  </div>
}
export const TerrainReveal = () => <PatternScene id="terrain-reveal"/>
export const SignalRoutes = () => <PatternScene id="signal-routes"/>
export const ProductPlinth = () => <PatternScene id="product-plinth"/>
export const QuietGridRidges = () => <PatternScene id="quiet-grid-ridges"/>
export const QuietGrid = () => <PatternScene id="quiet-grid"/>
