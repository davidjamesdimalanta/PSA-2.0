import { useEffect, useRef, useState } from 'react'
import preset from '../config/priceConfig.json'
import { parsePriceConfig, type PriceConfig } from '../config/validatePriceConfig'
import { createPriceField } from '../core/createPriceField'
import { buildPriceText } from '../lib/priceText'

export const pricePreset = parsePriceConfig(preset)

export default function PriceGalaxy({ config = pricePreset, progress, paused = false, replay = 0, onProgress }: {
  config?: PriceConfig; progress?: number; paused?: boolean; replay?: number; onProgress?: (value: number) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const runtime = useRef<ReturnType<typeof createPriceField> | null>(null)
  const latest = useRef({ progress, paused, onProgress })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    latest.current = { progress, paused, onProgress }
    runtime.current?.update(progress, paused)
  }, [progress, paused, onProgress])
  useEffect(() => {
    let cancelled = false
    setError(''); setLoading(true)
    async function start() {
      try {
        const validated = parsePriceConfig(config)
        const target = await buildPriceText(validated)
        if (cancelled || !host.current) return
        runtime.current = createPriceField(host.current, validated, target, (value) => latest.current.onProgress?.(value))
        runtime.current.update(latest.current.progress, latest.current.paused)
        setLoading(false)
      } catch (failure) {
        if (!cancelled) { setError(failure instanceof Error ? failure.message : 'WebGL could not start.'); setLoading(false) }
      }
    }
    void start()
    return () => { cancelled = true; runtime.current?.dispose(); runtime.current = null }
  }, [config])
  useEffect(() => { runtime.current?.replay() }, [replay])
  return <div ref={host} data-webgl-unavailable={error ? 'true' : undefined} role="img" aria-label="A spacious three-dimensional galaxy of dots transforms into $995 in bold Lato." style={{ position: 'relative', width: '100%', height: '100%', background: config.backgroundColor, color: config.priceColor }}>
    {loading ? <span data-scene-loading style={{ position: 'absolute', padding: 24 }}>Loading Price…</span> : null}
    {error ? <p role="alert">Unable to display Price: {error}</p> : null}
  </div>
}
