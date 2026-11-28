import MineSite, { mineSitePreset } from './MineSite'
import { developmentWebsite } from '../../../studio/developmentTrack'
import { mineSitePresets } from '../../../studio/mineSitePresets'

const config=mineSitePresets({...mineSitePreset,trafficCount:0,showRoutes:false})['hi-fi']
const {target,...camera}=developmentWebsite.start
export default function DevelopmentMineSite(){
  return <MineSite development config={{...config,...camera}} cameraTarget={target} cameraEnabled={false}/>
}
