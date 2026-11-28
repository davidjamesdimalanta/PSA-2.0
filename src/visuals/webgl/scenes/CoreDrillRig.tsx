import WaterfallChart from './WaterfallChart'
import preset from '../config/coreDrillRigConfig.json'
import { parseWaterfallConfig } from '../config/validateWaterfallConfig'

export const coreDrillRigPreset = parseWaterfallConfig(preset)

export default function CoreDrillRig() {
  return <WaterfallChart config={coreDrillRigPreset} />
}
