import { useEffect, useRef, useState } from 'react'
import annulus from '../config/prontoAnnulusConfig.json'
import rails from '../config/prontoRailsConfig.json'
import orbit from '../config/prontoOrbitConfig.json'
import { parseEcosystemConfig, type EcosystemConfig } from '../config/validateEcosystemConfig'
import { createEcosystemField } from '../core/createEcosystemField'
import { ecosystemGroups } from '../lib/ecosystemGeometry'

export const ecosystemPresets = { annulus: parseEcosystemConfig(annulus), rails: parseEcosystemConfig(rails), orbit: parseEcosystemConfig(orbit) }
export default function ProntoEcosystem({ config = ecosystemPresets.annulus }: { config?: EcosystemConfig }) {
  const host = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!host.current) return
    setError('')
    try {
      const runtime = createEcosystemField(host.current, parseEcosystemConfig(config))
      return () => runtime.dispose()
    } catch (error) { setError(error instanceof Error ? error.message : 'WebGL could not start.') }
  }, [config])
  return <div style={{ position: 'relative', width: '100%', height: '100%', background: config.backgroundColor }}>
    <div ref={host} data-webgl-unavailable={error ? 'true' : undefined} style={{ position: 'absolute', inset: 0 }} />
    {error ? <p role="alert">Unable to display Pronto ecosystem: {error}</p> : null}
    <svg viewBox="0 0 1200 760" preserveAspectRatio="none" role="img" aria-labelledby="ecosystem-title ecosystem-desc" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', fontFamily: 'Lato, sans-serif' }}>
      <title id="ecosystem-title">Pronto software ecosystem</title>
      <desc id="ecosystem-desc">Pronto software connects platform, applications, business intelligence, Pronto Cloud and PSA expert consultancy and services. The diagram shows relationships, not numerical proportions.</desc>
      <text x="62" y="66" fill="#69747D" fontSize="12" letterSpacing="2.2">THE PRONTO ECOSYSTEM</text>
      <text x="606" y="389" textAnchor="middle" fill="#28204D" fontSize="43" fontWeight="700" letterSpacing="1">PRONTO</text>
      <text x="606" y="420" textAnchor="middle" fill="#28204D" fontSize="14" fontWeight="700" letterSpacing="3.7">SOFTWARE</text>
      {ecosystemGroups.map((group) => <g key={group.id}>
        <rect x={group.x - 6} y={group.y - 25} width="225" height="42" fill={config.backgroundColor} />
        {group.id === 'services' ? <image href="/assets/home/psa-logo.png" x={group.x} y={group.y - 22} width="111" height="27" /> : <text x={group.x} y={group.y} fill={config[group.color]} fontSize="22" fontWeight="700">{group.title}</text>}
        {group.subtitle && <text x={group.x} y={group.y + 24} fill="#424953" fontSize="11" fontWeight="700" letterSpacing="1.1">{group.subtitle}</text>}
        {group.items.map((item, i) => <text key={`${item}-${i}`} x={group.x} y={group.y + (group.subtitle ? 57 : 38) + i * 27} fill="#414B56" fontSize="17">{item}</text>)}
      </g>)}
    </svg>
  </div>
}
export function ProntoRails() { return <ProntoEcosystem config={ecosystemPresets.rails} /> }
export function ProntoOrbit() { return <ProntoEcosystem config={ecosystemPresets.orbit} /> }
