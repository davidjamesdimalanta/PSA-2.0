import HorizonDotRails from './HorizonDotRails'
import config from '../config/horizonUniformDotsConfig.json'
import { parseHorizonConfig } from '../config/validateHorizonConfig'

export const uniformHorizonPreset = parseHorizonConfig(config)

export default function UniformHorizonDotRails() {
  return <HorizonDotRails config={uniformHorizonPreset} />
}
