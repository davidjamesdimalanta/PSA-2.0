import type {WaveConfig} from '../types'
import { parseWaveConfig } from '../config/validateWaveConfig'
import configData from '../config/apiWaveConfig.json'
import { RibbonCurrentField } from '../core/RibbonCurrentField'

const defaultConfig = parseWaveConfig(configData, 'ApiWaveField')

export default function ApiWaveField({config=defaultConfig}:{config?:WaveConfig}={}) {
  return <RibbonCurrentField className="api-wave-field" config={config} />
}
