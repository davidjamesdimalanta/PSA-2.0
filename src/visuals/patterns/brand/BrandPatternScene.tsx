import { useEffect, useRef, useState } from 'react'
import { createBrandPattern } from './createBrandPattern'
import { brandPatternNames, brandPatternPresets, type BrandPatternConfig, type BrandPatternId } from './settings'

export default function BrandPatternScene({ id = 'contour-current', config, paused = false }: { id?: BrandPatternId; config?: BrandPatternConfig; paused?: boolean }) {
  const settings = config ?? brandPatternPresets[id]
  const host = useRef<HTMLDivElement>(null), runtime = useRef<ReturnType<typeof createBrandPattern> | null>(null)
  const latest = useRef({ settings, paused }); latest.current = { settings, paused }
  const [error, setError] = useState('')
  useEffect(() => {
    if (!host.current) return
    setError('')
    try { runtime.current = createBrandPattern(host.current, latest.current.settings, latest.current.paused) }
    catch (error) { setError(error instanceof Error ? error.message : String(error)) }
    return () => { runtime.current?.dispose(); runtime.current = null }
  }, [settings.variant, settings.density])
  useEffect(() => { runtime.current?.configure(settings, paused) }, [settings, paused])
  return <div ref={host} data-pattern={settings.variant} role="img" aria-label={brandPatternNames[settings.variant]} style={{ width: '100%', height: '100%', background: settings.surfaceColor, overflow: 'hidden', touchAction: 'pan-y' }}>
    {error && <p role="alert" data-scene-error={error}>{error}</p>}
  </div>
}
export const ContourCurrent = () => <BrandPatternScene id="contour-current"/>
export const SignalBloom = () => <BrandPatternScene id="signal-bloom"/>
export const ThermalFold = () => <BrandPatternScene id="thermal-fold"/>
export const MeasuredAssembly = () => <BrandPatternScene id="measured-assembly"/>

export const RadialBlue = () => <BrandPatternScene id="radial-blue"/>
export const RadialIndigo = () => <BrandPatternScene id="radial-indigo"/>
export const RadialTurquoise = () => <BrandPatternScene id="radial-turquoise"/>
export const RadialSpectrum = () => <BrandPatternScene id="radial-spectrum"/>

export const RadialBlueIndigo = () => <BrandPatternScene id="radial-blue-indigo"/>
export const RadialBlueTurquoise = () => <BrandPatternScene id="radial-blue-turquoise"/>
export const RadialBlueOrange = () => <BrandPatternScene id="radial-blue-orange"/>

export const RadialIsometric = () => <BrandPatternScene id="radial-isometric"/>

export const RadialIsometricCorner = () => <BrandPatternScene id="radial-isometric-corner"/>

export const GridPulseGradient = () => <BrandPatternScene id="grid-pulse-gradient"/>
export const GridPulseRipple = () => <BrandPatternScene id="grid-pulse-ripple"/>
export const GridPulseTraces = () => <BrandPatternScene id="grid-pulse-traces"/>
export const GridPulseCrossing = () => <BrandPatternScene id="grid-pulse-crossing"/>
export const GridPulseAlternating = () => <BrandPatternScene id="grid-pulse-alternating"/>
export const GridPulseBlooms = () => <BrandPatternScene id="grid-pulse-blooms"/>
