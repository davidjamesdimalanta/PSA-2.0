import MineSite, { mineSitePreset } from './MineSite'
import { productionMinePresets } from '../../../studio/mineSitePresets'

const presets=productionMinePresets(mineSitePreset)

export default function ProductionMineSite() {
  return <MineSite development="production" config={presets['hi-fi']} cameraEnabled={false}/>
}
