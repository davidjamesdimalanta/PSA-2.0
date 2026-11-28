import { useEffect, useRef, useState } from 'react'
import preset from '../config/horizonDotsConfig.json'
import { parseHorizonConfig } from '../config/validateHorizonConfig'
import type { HorizonConfig } from '../config/horizonControls'
import { createHorizonField } from '../core/createHorizonField'

export const horizonPreset = parseHorizonConfig(preset)

export default function HorizonDotRails({ config = horizonPreset, paused = false }: { config?: HorizonConfig; paused?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const runtime = useRef<ReturnType<typeof createHorizonField> | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!host.current) return
    try {
      runtime.current = createHorizonField(host.current, horizonPreset)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'WebGL could not start.')
    }
    return () => { runtime.current?.dispose(); runtime.current = null }
  }, [])
  useEffect(() => { runtime.current?.update(config, paused) }, [config, paused])
  return <div className="horizon-dot-rails" ref={host} data-webgl-unavailable={error ? 'true' : undefined} style={{ width: '100%', height: '100%', background: config.backgroundColor }}>
    {error ? <p role="alert">Unable to display the rails: {error}</p> : null}
  </div>
}
