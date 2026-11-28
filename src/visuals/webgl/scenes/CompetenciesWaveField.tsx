import type {WaveConfig} from '../types'
import { parseWaveConfig } from '../config/validateWaveConfig'
import configData from '../config/competenciesWaveConfig.json'
import { RibbonCurrentField } from '../core/RibbonCurrentField'

const defaultConfig = parseWaveConfig(configData, 'CompetenciesWaveField')

export default function CompetenciesWaveField({config=defaultConfig}:{config?:WaveConfig}={}) {
  return <RibbonCurrentField className="competencies-wave-field" config={config} />
}
