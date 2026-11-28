import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import {ProntoChrome, ProntoGrid} from './pronto-chrome'
import { revealShot, type ShotIntro } from './shot-motion'
import './raps-result.css'

type State=ShotIntro & {orderOpen:boolean}

async function reviewOrder(a:Act<State>){
 await a.wait(700)
 a.mark('review-approval');await a.enter({at:'approval-history',x:.94,y:.8},{duration:650});await a.wait(900)
 a.mark('open-order');await a.move({at:'view-order',x:.97,y:.88},{duration:600});await a.click();await a.set({orderOpen:true})
 await a.wait(500);await a.move({at:'order-window',x:.98,y:.97},{duration:500});await a.wait(2200)
}

function Request(){return <div className="rr-request" data-figma-master="3331:28026"><ProntoChrome title="Requisition · 4281" tabs={['Header','Lines','Approval','Purchase Order','Audit']} activeTab="Purchase Order"/><div className="rr-content"><div className="rr-action"><span className="rr-badge">Approved</span><button data-target="view-order">View purchase order</button></div><div className="rr-route"><span>Approval route</span><strong>Purchasing → Mine Manager</strong></div><strong className="rr-section-title">Approval history</strong><ProntoGrid className="rr-table" rowClass="rr-row" headClass="rr-head" target="approval-history"
 columns={['Stage','Actioned by','Result']}
 rows={[{key:'request',cells:['Requested','Ava Morgan','Submitted']},{key:'approval',cells:['Manager approval','Mine Manager','Approved']}]}/></div></div>}
function Order({open}:{open:boolean}){return <div className="rr-order" data-figma-master="3331:28071" data-target="order-window" data-open={open||undefined}><ProntoChrome title="Purchase Order · 6834" tabs={['Header','Lines','Receipt','Tracking','Audit']} activeTab="Header"/><div className="rr-content"><div className="rr-fields"><div><span>Supplier</span><strong>Cedarline Services</strong></div><div><span>Warehouse</span><strong>SERV</strong></div><div><span>Order status</span><strong>30 · Ready to Print</strong></div></div><strong className="rr-section-title">Purchase order lines</strong><ProntoGrid className="rr-order-table" rowClass="rr-order-row" headClass="rr-head"
 columns={['Item / description','Qty','Unit price','Amount']}
 rows={[{key:'warehouse',cells:['Warehouse painting','7,500','$1.00','$7,500.00']}]}/></div></div>}
export function RapsApprovedDraft(){
 return <Stage<ShotIntro> width={720} height={370} compact={{below:600,width:358,height:400}}
   initial={{entered:false}} poster={{entered:true}} script={revealShot}
   play="once" className="rr-stage" fidelity="realistic">
   {s=><div className="rr-window" data-shot-intro={!!s.entered}><Request/></div>}
 </Stage>
}
export function RapsResultDraft(){return <Stage<State> width={720} height={370} compact={{below:600,width:358,height:400}} initial={{orderOpen:false}} poster={{orderOpen:true}} script={reviewOrder} play="once" cursor={{at:{x:680,y:370}}} className="rr-stage" fidelity="realistic">{s=><div className="rr-window"><Request/><Order open={s.orderOpen}/></div>}</Stage>}
