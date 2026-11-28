import {ProntoDialogTitle, ProntoGrid, ProntoTitle, ProntoTabStrip} from './pronto-chrome'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import './di-drillback.css'

type State={selected:boolean;menu:boolean;enquiry:boolean;drilling:boolean}
async function drillback(a:Act<State>){
 await a.wait(650)
 a.mark('transaction');await a.enter({at:'transaction',x:.8,y:.5},{duration:650});await a.click();await a.set({selected:true});await a.wait(650)
 a.mark('drillback');await a.move({at:'drillback',x:.88,y:.5},{duration:550});await a.click();await a.set({menu:true,drilling:true});await a.wait(650)
 a.mark('reference');await a.move({at:'reference',x:.9,y:.5},{duration:500});await a.wait(300);await a.click();await a.set({menu:false});await a.move({at:'enquiry-title',x:.85,y:.5},{duration:350});await a.set({enquiry:true});await a.wait(1800)
}
const transactions=[
 ['S-104','North Ridge Supply','CI','INV-210','North Ridge Supply','-12,000.00'],
 ['S-104','North Ridge Supply','CP','INV-210','EFT 1240','11,800.00'],
 ['S-104','North Ridge Supply','JE','INV-210','Exchange Gain','200.00'],
 ['S-201','Summit Industrial','CI','INV-365','Summit Industrial','-4,650.00'],
 ['S-201','Summit Industrial','CP','INV-365','EFT 1310','4,650.00'],
 ['S-305','Pine Valley Services','CI','INV-428','Pine Valley Services','-8,250.00'],
]
const enquiryRows=[['S-104','Archived','20 APR 2026','CI','North Ridge Supply','-12,000.00'],['S-104','Archived','20 APR 2026','CP','EFT 1240','11,800.00'],['S-104','Archived','20 APR 2026','JE','Exchange Gain','200.00']]
function Grid({enquiry=false,selected=false,drilling=false}:{enquiry?:boolean;selected?:boolean;drilling?:boolean}) {
  return <div className="db-grid-state" data-drilling={drilling||undefined}>
    <ProntoGrid className={'db-grid '+(enquiry?'db-enquiry-grid':'')} rowClass="db-row" headClass="db-head"
      columns={enquiry?['Supplier','Status','Transaction','Type','Details','Amount']:['Supplier','Name','Type','Reference','Details','Amount']}
      rows={(enquiry?enquiryRows:transactions).map((cells,i)=>({key:i,cells,selected:i===0&&(selected||enquiry),target:!enquiry&&i===0?'transaction':undefined}))}/>
  </div>
}
export function DIDrillback(){return <Stage<State> width={720} height={416} compact={{below:600,width:358,height:420}} initial={{selected:false,menu:false,enquiry:false,drilling:false}} poster={{selected:true,menu:false,enquiry:true,drilling:true}} script={drillback} play="once" cursor={{at:{wide:{x:760,y:300},compact:{x:400,y:320}}}} className="db-stage" fidelity="realistic">{s=><div className="db-window"><ProntoTitle className="db-title" title="Supplier Transactions"/><ProntoTabStrip className="db-toolbar"><span>Find</span><span data-target="drillback">DrillBack</span><span>Notes</span></ProntoTabStrip><div className="db-view" data-collapsed={s.drilling||undefined}>Standard <span>Invoice and Credit Notes</span></div><Grid selected={s.selected} drilling={s.drilling}/><div className="db-menu" data-open={s.menu||undefined} data-figma-master="3977:8685"><ProntoDialogTitle className="db-menu-title" title="Drillback Menu"/><span>1 - Supplier (cre-accountcode)</span><span data-target="reference">2 - Reference (cr-tr-reference)</span><span>3 - Batch (cr-tr-batch-ref)</span></div><div className="db-overlay" data-open={s.enquiry||undefined}><div className="db-dialog" data-figma-master="3978:8418"><ProntoTitle className="db-dialog-title" target="enquiry-title" title="Invoice Enquiry: INV-210" options="close"/><ProntoTabStrip className="db-dialog-toolbar"><span>Find</span><span>Supplier</span><span>Order</span><span>List Chq/Eft</span><span>History</span></ProntoTabStrip><div className="db-dialog-view">Standard</div><Grid enquiry/><div className="db-dialog-footer"><span>⌃ &nbsp; ‹ &nbsp; › &nbsp; ⌄</span><b>×</b></div></div></div></div>}</Stage>}
