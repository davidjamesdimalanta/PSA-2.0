import { useEffect, useRef, useState } from 'react'
import { createGlobalSupport } from './createGlobalSupport'
import { globalSupportPreset, type GlobalSupportConfig } from './settings'
export default function GlobalSupportGlobe({ config = globalSupportPreset, paused = false, onViewChange, playbackControl = false }: { config?: GlobalSupportConfig; paused?: boolean; onViewChange?: (view: { longitude: number; latitude: number; roll: number }) => void; playbackControl?: boolean }) {
  const [userPaused, setUserPaused] = useState(false)
  const stopped = paused || userPaused
  const host = useRef<HTMLDivElement>(null), runtime = useRef<Awaited<ReturnType<typeof createGlobalSupport>>>(null)
  const latest = useRef({ config, paused: stopped, onViewChange }); latest.current = { config, paused: stopped, onViewChange }
  const [error, setError] = useState('')
  useEffect(() => {
    if (!host.current) return
    const controller = new AbortController(), node = host.current
    setError('')
    void createGlobalSupport(node, latest.current.config, latest.current.paused, controller.signal, view => latest.current.onViewChange?.(view)).then(value => {
      if (controller.signal.aborted) value?.dispose()
      else { runtime.current = value; value?.configure(latest.current.config, latest.current.paused) }
    }).catch(error => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : String(error)) })
    return () => { controller.abort(); runtime.current?.dispose(); runtime.current = null }
  }, [])
  useEffect(() => { runtime.current?.configure(config, stopped) }, [config, stopped])
  return <div style={{ width: '100%', height: '100%', position: 'relative' }}><div ref={host} data-pattern="global-support" data-global-support role="img" aria-label="3D globe with PSA logo markers across North America, South America, Europe, Africa, Asia and Australia." style={{ position: 'absolute', width: `${(config.scale ?? 1) * 100}%`, height: `${(config.scale ?? 1) * 100}%`, left: `${50 + (config.offsetX ?? 0)}%`, top: `${50 + (config.offsetY ?? 0)}%`, transform: 'translate(-50%, -50%)', touchAction: 'none', cursor: 'grab' }}>
    {error && <p role="alert" data-scene-error={error}>{error}</p>}
  </div>
    {playbackControl && <button type="button" aria-label={stopped ? 'Resume globe' : 'Pause globe'} title={stopped ? 'Resume globe' : 'Pause globe'} disabled={paused} onClick={() => setUserPaused(value => !value)} style={{ position: 'absolute', top: 12, right: 12, width: 36, height: 36, display: 'grid', placeItems: 'center', border: '1px solid #c8d8e8', borderRadius: 6, background: '#f5f8fc', color: '#274665', cursor: 'pointer' }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="currentColor">{stopped ? <path d="M3 1.5 12 7 3 12.5Z"/> : <><rect x="3" y="2" width="3" height="10" rx=".5"/><rect x="8" y="2" width="3" height="10" rx=".5"/></>}</svg>
    </button>}
  </div>
}
