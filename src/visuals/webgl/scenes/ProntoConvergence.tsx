import { useEffect, useRef, useState } from 'react'
import preset from '../config/prontoConvergenceConfig.json'
import { parseConvergenceConfig, type ConvergenceConfig } from '../config/validateConvergenceConfig'
import { buildConvergenceData } from '../lib/convergenceGeometry'
import { createConvergenceField } from '../core/createConvergenceField'
import './pronto-convergence.css'

export const convergencePreset = parseConvergenceConfig(preset)
export default function ProntoConvergence({ config = convergencePreset, paused = false }: { config?: ConvergenceConfig; paused?: boolean }) {
  const host = useRef<HTMLDivElement>(null), labels = useRef<(HTMLSpanElement | null)[]>([])
  const runtime = useRef<ReturnType<typeof createConvergenceField> | null>(null)
  const [error, setError] = useState('')
  const data = buildConvergenceData(config)
  useEffect(() => {
    if (!host.current) return
    setError('')
    try { runtime.current = createConvergenceField(host.current, labels.current as HTMLElement[], parseConvergenceConfig(config)) }
    catch (error) { setError(error instanceof Error ? error.message : 'WebGL could not start.') }
    return () => { runtime.current?.dispose(); runtime.current = null }
  }, [config])
  useEffect(() => { runtime.current?.update(paused) }, [config, paused])
  return <div className="pronto-convergence" style={{ backgroundColor: config.backgroundColor }}>
    <div ref={host} className="pronto-convergence-field" data-webgl-unavailable={error ? 'true' : undefined} />
    {error && <p role="alert">Unable to display 3D convergence: {error}</p>}
    <img className="pronto-convergence-logo" src="/assets/home/pronto-software-logo.svg" alt="Pronto Software" width="400" height="165" />
    <div className="pronto-convergence-labels" aria-label="Capabilities, each connected to Pronto Software by one colored 3D needle">
      {data.map((item, i) => <span key={item.label} ref={(node) => { labels.current[i] = node }} className="pronto-convergence-label" style={{ color: item.color }} aria-label={`${item.function}: ${item.label}`}>{item.label}</span>)}
    </div>
  </div>
}
