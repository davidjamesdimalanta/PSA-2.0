import { useEffect, useRef, useState } from 'react'
import preset from '../config/waterfallChartConfig.json'
import { parseWaterfallConfig, type WaterfallConfig } from '../config/validateWaterfallConfig'
import { createWaterfallField } from '../core/createWaterfallField'

export const waterfallPreset = parseWaterfallConfig(preset)

export default function WaterfallChart({ config = waterfallPreset, progress, paused = false, replay = 0, onProgress, framing = 'scene' }: { config?: WaterfallConfig; progress?: number; paused?: boolean; replay?: number; onProgress?: (value: number) => void; framing?: 'scene' | 'hero' }) {
  const host = useRef<HTMLDivElement>(null)
  const runtime = useRef<ReturnType<typeof createWaterfallField> | null>(null)
  const progressObserver = useRef(onProgress)
  useEffect(() => { progressObserver.current = onProgress }, [onProgress])
  const [error, setError] = useState('')
  useEffect(() => {
    if (!host.current) return
    setError('')
    try { runtime.current = createWaterfallField(host.current, parseWaterfallConfig(config), (value) => progressObserver.current?.(value), framing) }
    catch (error) { setError(error instanceof Error ? error.message : 'WebGL could not start.') }
    return () => { runtime.current?.dispose(); runtime.current = null }
  }, [config, framing])
  useEffect(() => { runtime.current?.update(progress, paused) }, [config, framing, progress, paused])
  useEffect(() => { runtime.current?.replay() }, [replay])
  return <div ref={host} data-webgl-unavailable={error ? 'true' : undefined} role="img" aria-label={config.target === 'core-rig' ? 'A waterfall dot chart transforms into the Figma core drilling rig with fine visible edge lines and widely spaced surface dots. Blue structure and orange drill activity retain the leaning mast, articulated carrier, crawler tracks and round stabilizer feet.' : 'A two-dimensional waterfall dot chart transforms into a three-dimensional exploration model. Orange dot density represents relative mineral concentration inside a dotted extent box. Illustrative data.'} style={{ position: 'relative', width: '100%', height: '100%', background: config.backgroundColor }}>
    {error ? <p role="alert">Unable to display {config.name}: {error}</p> : null}
  </div>
}
