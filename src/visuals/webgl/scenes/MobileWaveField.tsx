import type {WaveConfig} from '../types'
import { parseWaveConfig } from '../config/validateWaveConfig'
import { useEffect, useState } from 'react'
import { WaveCanvas } from '../core/WaveCanvas'
import type { CameraPose } from '../types'
import configData from '../config/mobileWaveConfig.json'

const defaultConfig = parseWaveConfig(configData, 'MobileWaveField')
const ignoreCameraChange = (_pose: CameraPose) => undefined
const ignoreInteractionChange = (_active: boolean) => undefined
const ignoreCapture = (_capture: () => Promise<Blob | null>) => undefined

export default function MobileWaveField({config=defaultConfig}:{config?:WaveConfig}={}) {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotionPreference = () => setReducedMotion(media.matches)
    updateMotionPreference()
    media.addEventListener('change', updateMotionPreference)
    return () => media.removeEventListener('change', updateMotionPreference)
  }, [])

  return (
    <div className="mobile-wave-field">
      <WaveCanvas
        config={config}
        playing={!reducedMotion}
        morphActive={false}
        cursorForceActive={false}
        cameraInteracting={false}
        reducedMotion={reducedMotion}
        onCameraChange={ignoreCameraChange}
        onCameraInteractionChange={ignoreInteractionChange}
        onCaptureReady={ignoreCapture}
      />
    </div>
  )
}
