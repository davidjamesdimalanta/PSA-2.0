import {ProntoDialogTitle, ProntoGrid, ProntoTitle, ProntoTabStrip} from './pronto-chrome'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import {Settings} from 'lucide-react'
import type {ReactNode} from 'react'
import './air-posting.css'

type State={phase:number; reviewing:boolean}
async function posting(a:Act<State>){
 await a.wait(2300)
 a.mark('warning-dismissed');await a.set({phase:.5});await a.wait(200)
 await a.set({phase:1});await a.wait(650);await a.set({phase:1.5});await a.wait(500);await a.set({phase:1.75});await a.wait(180);await a.set({phase:2});await a.wait(600)
 a.mark('finance-register');await a.move({at:'finance-register',x:.75,y:.5},{duration:600});await a.wait(150);await a.click();await a.set({phase:2.5});await a.wait(180)
 await a.set({phase:2.6});await a.move({wide:{x:8,y:365},compact:{x:8,y:425}},{duration:400});await a.wait(250);await a.set({phase:2.8});await a.wait(180);await a.set({phase:3});await a.wait(700)
 a.mark('posted-invoice');await a.move({at:'posted-invoice',x:.12,y:.5},{duration:600});await a.set({reviewing:true});await a.wait(500);await a.move({at:'posted-invoice',x:.63,y:.5},{duration:550});await a.wait(2200)
}
const rows=[['INV-5208','Boreal Parts Co.','2,850.00','—','—'],['MS-7741','Mining Supply','4,260.00','Mining','—'],['IP-1092','Industrial Paper','1,180.00','Finance','—']]
export function AirWorkspace(){return <div className="ap-sidebar"><b>PSA Air - Automated AP</b><span>Validate Invoices</span><span data-target="finance-register">Invoice Register - Finance</span><span>Invoice Register - Dept</span><span>Ready for Processing</span></div>}
export function AirFinanceWindow({show,reviewing=false,selected=false,department='—',noteSaved=false,interactive=false,children}:{show:boolean;reviewing?:boolean;selected?:boolean;department?:string;noteSaved?:boolean;interactive?:boolean;children?:ReactNode}){
 const controls=[['Find',''],['Review',''],['Change Department','change-department'],['Air AP Notes','ap-notes']]
 return <div className="ap-page ap-register" data-show={show||undefined} data-figma-master="3085:17313">
   <ProntoTitle className="ap-title" title="PSA Air · Invoice Register - Finance"/>
   <ProntoTabStrip className="ap-controls">{controls.map(([label,target])=><span key={label} data-target={interactive&&target||undefined}>{label}</span>)}</ProntoTabStrip>
   <ProntoGrid className="ap-table" rowClass="ap-row" headClass="ap-head" columns={['Invoice','Supplier','Amount','Dept','Notes']}
     rows={rows.map((row,i)=>({
       key:row[0],
       target:i===0?'posted-invoice':undefined,
       focused:i===0&&reviewing,
       selected:i===0&&selected,
       cells:i===0?[...row.slice(0,3),department,noteSaved?'Yes':row[4]]:row,
     }))}/>
   {children}
 </div>
}
export function AirPostingDraft(){return <Stage<State> width={720} height={380} compact={{below:600,width:358,height:440}} initial={{phase:0,reviewing:false}} poster={{phase:3,reviewing:true}} script={posting} play="once" cursor={{at:{x:660,y:360}}} className="ap-stage" fidelity="realistic">{s=><div className="ap-window">
 <AirWorkspace/>
 <div className="ap-page ap-invoice" data-show={s.phase<1.5||s.phase===2||undefined}><ProntoTitle className="ap-title" title="Correct Invoice"/><div className="ap-correction"><div className="ap-fields"><span>Supplier</span><b>{s.phase>=2?'Industrial Paper':'Boreal Parts Co.'}</b><span>Invoice</span><b>{s.phase>=2?'IP-1093':'INV-5208'}</b><span>Amount</span><b>{s.phase>=2?'1,420.00':'2,850.00'}</b></div><div className="ap-paper"><b>INVOICE</b><span>{s.phase>=2?'IP-1093':'INV-5208'}</span><i/><i/><i/></div></div></div>
 <div className="ap-page ap-progress" data-show={s.phase===1.5||undefined}><div className="ap-title">Posting Progress <span>×</span></div></div>
 <AirFinanceWindow show={s.phase>=3} reviewing={s.reviewing}/>
 <div className="ap-dialog-shade" data-open={s.phase<1.5||s.phase>=2.5||undefined}/><div className="ap-entry" data-open={s.phase<1||undefined}><ProntoDialogTitle className="ap-dialog-title" title="Transaction Entry"/><div className="ap-entry-fields"><span>Transaction Date</span><b>15 NOV 2026</b><span>Suppliers Period</span><b>Oct 2026</b><span>Batch Reference</span><b>—</b><span>GL Period</span><b>Oct 2026</b></div></div>
 <div className="ap-posting" data-open={s.phase===1||undefined}><ProntoDialogTitle className="ap-dialog-title" title="Posting"/><div className="ap-posting-body"><div className="ap-progress-bar"/><span>Progress: &nbsp; INV-5208</span></div></div>
 <div className="ap-posting ap-update" data-open={s.phase===2.6||undefined}><ProntoDialogTitle className="ap-dialog-title" title="Updating Order &amp; Dept Info"/><div className="ap-posting-body"><div className="ap-update-mark"><Settings size={15} aria-hidden="true"/></div><div className="ap-progress-bar"/><span>Progress</span></div></div>
 <div className="ap-warning" data-open={s.phase===0||undefined}><ProntoDialogTitle className="ap-dialog-title" title="Transaction Date Warning"/><div className="ap-warning-content"><p>General Ledger will be 1 period into the future.</p><p>Suppliers Ledger will be 1 period into the future.</p><p>Do you want to continue?</p><label><input type="checkbox" readOnly/> Do not show again</label><div className="ap-actions"><button className="ap-default">Yes</button><button>No</button></div></div></div>
 </div>}</Stage>}
