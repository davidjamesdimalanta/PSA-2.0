import {ProntoDialogTitle, ProntoField, ProntoGrid, ProntoTitle, ProntoTabStrip} from './pronto-chrome'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import './raps-approver.css'

type ApprovalState={headerOpen:boolean;menuOpen:boolean}
async function approvalScript(a:Act<ApprovalState>){
 await a.wait(650)
 a.mark('header');await a.enter({at:'header',x:.8,y:.5},{duration:650});await a.click();await a.set({headerOpen:true});await a.wait(1800)
 await a.move({at:'requisition',x:.9,y:.5},{duration:550});await a.wait(900)
 a.mark('close-header');await a.move({at:'header-close',x:.8,y:.5},{duration:500});await a.click();await a.set({headerOpen:false});await a.wait(500)
 a.mark('approve-menu');await a.move({at:'approve',x:.96,y:.5},{duration:500});await a.click();await a.set({menuOpen:true});await a.wait(500)
 a.mark('review-conversion-option');await a.move({at:'approve-convert',x:.9,y:.5},{duration:500});await a.wait(1800)
}
const rows=[['4281','Cedarline Services','SERV','Ava Morgan','$7,500.00'],['4278','Industrial Services','HM01','Maya Chen','$2,650.00']]
function Field({label,value,target}:{label:string;value:string;target?:string}){return <ProntoField label={label} value={value} target={target}/>}
export function RapsApproverDraft(){return <Stage<ApprovalState> width={720} height={420} compact={{below:600,width:358,height:500}} initial={{headerOpen:false,menuOpen:false}} poster={{headerOpen:false,menuOpen:true}} script={approvalScript} play="once" cursor={{at:{x:300,y:300}}} className="ra" fidelity="realistic">{s=> <div className="ra-window"><ProntoTitle className="ra-title" title="Requisition Approval Outstanding"/><ProntoTabStrip className="ra-toolbar"><span>Find</span><span data-target="header">Header</span><span>Lines</span><span className="ra-approve" data-target="approve">Approve<span className="ra-menu" data-open={s.menuOpen||undefined}><span className="ra-menu-title">Approve <b>×</b></span><span>Approve</span><span data-target="approve-convert">Approve and Convert</span></span></span><span>Acknowledge</span><span>Reject</span><span>Next Action By</span></ProntoTabStrip><ProntoGrid className="ra-table" rowClass="ra-row" headClass="ra-head"
 columns={['Order No','Supplier Name','Whse','User','Req. Total']}
 rows={rows.map((cells,i)=>({key:cells[0],cells,selected:i===0}))}/><div className="ra-overlay" data-open={s.headerOpen||undefined}><div className="ra-dialog" data-figma-reference="9256:58"><ProntoDialogTitle className="ra-dialog-title" title="Requisition Approval"/><div className="ra-dialog-body">
  <section className="ra-dialog-order">
    <h3>Order Details</h3>
    <div className="ra-dialog-fields">
      <Field label="Supplier" value="S-208"/>
      <Field label="Order Type" value="P"/>
      <Field label="Requisition" value="4281" target="requisition"/>
    </div>
  </section>
  <section className="ra-dialog-supplier">
    <h3>Supplier Address</h3>
    <div className="ra-dialog-fields">
      <Field label="Name" value="Cedarline Services"/>
      <Field label="Address" value="Reno, NV"/>
    </div>
  </section>
  <section><h3>Order Point</h3><Field label="Warehouse" value="SERV"/></section>
  <section><h3>Other Details</h3><Field label="Currency" value="USD"/></section>
</div><div className="ra-dialog-actions"><button data-target="header-close">OK</button></div></div></div></div>}</Stage>}
