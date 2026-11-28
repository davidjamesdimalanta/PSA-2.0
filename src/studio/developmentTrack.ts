import { developmentPoint } from '../visuals/webgl/mine-site/developmentTerrain'
import { developmentTargets as target } from '../visuals/webgl/mine-site/developmentModels'
import type { ExplorationAnnotation } from './explorationTrack'
import { type Camera, type CameraStop, type MineWebsiteSettings } from './mineWebsite'
import { compositionAtWidth, compositionBreakpoints, migrateResponsiveCompositions, type CompositionId } from './mineResponsive'

export const developmentCompactWidth=compositionBreakpoints.tablet
export const developmentScene = 'development-mine-site'
export const developmentPage = {
  title:'ERP for mine development and construction',
  body:'Track what it costs to build your mine. Compare spending with the budget as work progresses, and get equipment records ready for handover.',
  requirements:'What your mine build needs to control',
  lead:'Follow an example crushing and screening package from budget to handover. See how its purchase orders, costs, and forecasts fit into the wider mine build.',
  recommendation:'Start with Pronto for Mining',
  recommendationBody:'Pronto for Mining is PSA’s recommended Pronto Xi setup for this stage. It brings Project Costing, purchasing, finance, and asset records together so you can trace the cost of each work package.',
} as const

const annotation=(target:string,title:string,...fields:[string,string][]):ExplorationAnnotation=>({target,title,fields})
const camera=(x:number,y:number,cameraZoom:number):Camera=>({target:developmentPoint(x,y),cameraZoom,cameraAzimuth:45,cameraElevation:35.264})
const wide=camera(1024,462,1.05)
const requirements=camera(1024,324,1.05)
const stop=(id:string,name:string,camera:Camera,title:string,body:string,records:ExplorationAnnotation[]):CameraStop=>({id,name,camera,easing:'ease-in-out',content:{title,body,records,cardColumn:1,annotations:[]}})

export const developmentWebsite:MineWebsiteSettings={
  enabled:true,width:100,x:0,y:0,pageAfter:0,start:wide,end:wide,endEasing:'ease-in-out',
  stops:[
    {id:'requirements',name:'Requirements',camera:requirements},
    stop('work-breakdown','Work breakdown',camera(1210,451,2.15),'How do we break down the build?','Split the mine build into areas and work packages. Use a work breakdown structure (WBS) in Pronto Xi Project Costing to set a budget for each package.',[
      annotation(target.excavator,'Pit development and earthworks',['WBS','MINE0200'],['Approved budget','$18M']),
      annotation(target.plant,'Processing plant',['WBS','PLT00000'],['Approved budget','$220M'],['Example package','Crushing and screening']),
    ]),
    stop('purchase-orders','Purchase orders',camera(1518,551,2.85),'Are orders charged to the right work?','Code equipment, materials, and contractor orders to the work they support. Check the package code and approval before you issue an order. Split shared orders across the packages they serve.',[
      annotation(target.crusher,'Primary crusher order',['Purchase order','PO-1061'],['Work package','CRU00000'],['Category','Equipment'],['Order value','$30M']),
      annotation(target.steel,'Structural steel order',['Purchase order','PO-1094'],['Work package','UTIL0200'],['Category','Materials'],['Order value','$12M']),
    ]),
    stop('spent-and-committed','Spend and commitments',camera(1578,502,3.7),'What have we spent or committed?','Compare recorded costs and open purchase orders with the approved budget. Use the same reporting date for each figure. Check receipts and invoices to see what has been recorded and what remains open.',[
      annotation(target.crusher,'Primary crusher order',['Purchase order','PO-1061'],['Order value','$30M'],['Recorded against order','$12M'],['Open commitment','$18M']),
      annotation(target.feed,'Crusher-to-screen conveyor',['Work package','CRU03000'],['Stock issue','ISS-0712'],['Recorded cost','$180,000']),
    ]),
    stop('forecast','Forecast',camera(1567,535,2.65),'What will the package cost in total?','Site teams report what work is left. Finance estimates what it will cost to finish, including open orders for that work. Add that estimate to recorded costs and compare the total with the approved budget.',[
      annotation(target.feed,'Crushing and screening forecast',['Approved budget','$42M'],['Recorded costs','$24M'],['Cost to complete','$21M'],['Estimate at completion','$45M']),
    ]),
    stop('trace-costs','Cost traceability',camera(752,367,3.4),'Can finance trace each cost?','Review costs by account and period in the General Ledger. Follow a reported cost back to its invoice, stock issue, or journal entry before you close the period.',[
      annotation(target.office,'Project office',['Account','Construction in progress'],['Period','September'],['Source','ISS-0712'],['Work package','CRU03000']),
    ]),
    stop('handover','Handover',camera(1485,506,3.45),'What needs to be ready for handover?','Finance records the asset’s value in Fixed Assets. Maintenance sets up the equipment record and service plan in Enterprise Asset Management (EAM). Confirm who checks each record before the equipment enters service.',[
      annotation(target.crusher,'Primary crusher',['Asset ID','CR-01'],['Fixed Assets','Capitalization review'],['EAM','Equipment setup in progress']),
      annotation(target.truck,'Haul truck',['Asset ID','HT-01'],['Status','In service'],['Maintenance plan','Set up']),
    ]),
  ],
}
const responsiveViews:Record<Exclude<CompositionId,'desktop'>,Camera[]> = {
  tablet:[camera(1024,462,.56),camera(1024,324,.62),camera(1425,564,1.55),camera(1560,628,1.95),camera(1740,565,2.20),camera(1772,598,1.83),camera(920,409,2.21),camera(1654,556,2.14),camera(1024,435,.62)],
  mobileLandscape:[camera(1024,462,.98),camera(1024,460,1.02),camera(1215,439,2.16),camera(1265,525,2.5),camera(1575,470,3.5),camera(1525,513,2.55),camera(748,330,3.35),camera(1490,475,3.15),camera(1024,460,1.02)],
  phone:[camera(1024,462,1.07),camera(1024,320,.40),camera(1425,744,.91),camera(1535,716,1.3),camera(1740,604,1.47),camera(1775,694,1.18),camera(921,445,1.45),camera(1654,612,1.34),camera(1024,435,.40)],
}
export function developmentCompositions(website:MineWebsiteSettings){
  const result=migrateResponsiveCompositions(website)
  const known=developmentWebsite.stops.map(stop=>stop.id)
  for(const [key,frames] of Object.entries(responsiveViews)){
    const profile=key as Exclude<CompositionId,'desktop'>, desktop=result.profiles.desktop
    const sameOpening=website.start.target?.every((v,i)=>v===developmentWebsite.start.target?.[i])&&website.start.cameraZoom===developmentWebsite.start.cameraZoom
    result.profiles[profile]={
      start:{...desktop.start,camera:sameOpening?frames[0]:desktop.start.camera},
      end:{...desktop.end,camera:frames.at(-1)!},
      stops:Object.fromEntries(website.stops.map(stop=>{
        const i=known.indexOf(stop.id)
        return [stop.id,{...desktop.stops[stop.id],camera:i<0?stop.camera:frames[i+1]}]
      })),
    }
  }
  return result
}

export function developmentStill(step:number,settings:MineWebsiteSettings,width:number) {
  const id=step===0?'opening':settings.stops[step-1]?.id??'end'
  const known=id==='opening'||id==='end'||developmentWebsite.stops.some(stop=>stop.id===id)
  return `/assets/development/walkthrough/${compositionAtWidth(width)}/${known?id:'requirements'}.webp`
}
