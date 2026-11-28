import type {WaveConfig} from '../types'
import { parseWaveConfig } from '../config/validateWaveConfig'
import { useEffect, useState } from 'react'
import { WaveCanvas } from '../core/WaveCanvas'
import configData from '../config/ibmCognosWaveConfig.json'
import type { CameraPose } from '../types'

const defaultConfig = parseWaveConfig(configData, 'IbmCognosWaveField')
const ignoreCameraChange = (_pose: CameraPose) => undefined
const ignoreInteractionChange = (_active: boolean) => undefined
const ignoreCapture = (_capture: () => Promise<Blob | null>) => undefined

export default function IbmCognosWaveField({config=defaultConfig}:{config?:WaveConfig}={}) {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotionPreference = () => setReducedMotion(media.matches)
    updateMotionPreference()
    media.addEventListener('change', updateMotionPreference)
    return () => media.removeEventListener('change', updateMotionPreference)
  }, [])

  return (
    <div className="ibm-cognos-wave-field">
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
