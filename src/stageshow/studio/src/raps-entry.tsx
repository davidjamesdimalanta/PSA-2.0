import {ProntoDialogTitle, ProntoField, ProntoGrid, ProntoTitle, ProntoTabStrip} from './pronto-chrome'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import {Roll} from '../kit/motion/Roll'
import './walkthrough-drafts.css'
import './raps-entry.css'

type EntryState={step:number;item:string;note:string;gl:string;ordered:string;price:string;glOpen:boolean;glSelected:boolean}
const initial:EntryState={step:0,item:'',note:'',gl:'',ordered:'',price:'',glOpen:false,glSelected:false}
const notePoster:EntryState={step:4,item:'S',note:'Warehouse painting',gl:'',ordered:'',price:'',glOpen:false,glSelected:false}
const linePoster:EntryState={...notePoster,step:5,gl:'5200',ordered:'10,000',price:'1.00',glSelected:true}
async function entryScript(a:Act<EntryState>, hold=1800){
 await a.wait(650)
 a.mark('warehouse');await a.move({at:'warehouse',x:.9,y:.5},{duration:600});await a.click();await a.set({step:1});await a.wait(600)
 a.mark('service-warehouse');await a.move({at:'service-warehouse',x:.82,y:.5},{duration:500});await a.click();await a.set({step:1.5});await a.wait(350)
 a.mark('select-warehouse');await a.move({at:'select-warehouse',x:.85,y:.5},{duration:500});await a.click();await a.set({step:2});await a.wait(600)
 a.mark('lines');await a.move({at:'lines',x:.9,y:.5},{duration:550});await a.click();await a.set({step:3});await a.wait(450)
 a.mark('item-code');await a.move({at:'item-code',x:.25,y:.5},{duration:500});await a.click();await a.type('item','S',{interval:65});await a.wait(300);await a.set({step:3.5});await a.wait(400)
 a.mark('description');await a.move({at:'note',x:.2,y:.25},{duration:500});await a.click();await a.type('note','Warehouse painting',{interval:45});await a.wait(350)
 a.mark('save-note');await a.move({at:'save-note',x:.85,y:.5},{duration:500});await a.click();await a.set({step:4});await a.wait(hold)
}
async function lineScript(a:Act<EntryState>, lead=650){
 await a.wait(lead)
 a.mark('gl');await a.move({at:'gl',x:.8,y:.5},{duration:500});await a.click();await a.set({glOpen:true});await a.wait(650)
 a.mark('gl-account');await a.move({at:'gl-account',x:.75,y:.5},{duration:500});await a.click();await a.set({glSelected:true});await a.wait(350)
 await a.move({at:'gl-select',x:.94,y:.84},{duration:500});await a.click();await a.set({glOpen:false,gl:'5200'});await a.wait(450)
 a.mark('ordered');await a.move({at:'ordered',x:.8,y:.5},{duration:500});await a.click();await a.type('ordered','10,000',{interval:65});await a.wait(350)
 a.mark('price');await a.move({at:'price',x:.8,y:.5},{duration:500});await a.click();await a.type('price','1.00',{interval:65});await a.wait(350);await a.set({step:5});await a.wait(1800)
}
function Field({label,children,target,cursor='ibeam'}:{label:string;children:React.ReactNode;target?:string;cursor?:'ibeam'|'pointer'}){return <ProntoField label={label} value={children} target={target} cursor={target?cursor:undefined}/>}
export function RapsEntryDraft(){return <RapsEntryScene phase="note"/>}
export function RapsLineDraft(){return <RapsEntryScene phase="line"/>}
export function RapsPurchaseRequestDraft(){return <RapsEntryScene phase="combined"/>}
async function combinedScript(a:Act<EntryState>){await entryScript(a,450);await lineScript(a,0)}
const glRows = [
 ['5000','Operations · Materials','Expense'],
 ['5100','Operations · Wages','Expense'],
 ['5200','Operations · Services','Expense'],
 ['5300','Maintenance · Labour','Expense'],
 ['5400','Maintenance · Supplies','Expense'],
]
function RapsEntryScene({phase}:{phase:'note'|'line'|'combined'}){return <Stage<EntryState> width={720} height={phase==='line'?444:484} compact={{below:600,width:358,height:500}} initial={phase==='line'?notePoster:initial} poster={phase==='note'?notePoster:linePoster} script={phase==='note'?entryScript:phase==='line'?lineScript:combinedScript} play="once" cursor={{at:{x:660,y:350}}} className="wd re" fidelity="realistic">{s=><div className="re-window"><ProntoTitle className="re-title" title={<Roll variant="fade">{s.step<3?'Enter Requisition':'Requisition · 4281'}</Roll>}/><div className="re-scene" data-show={s.step<3||undefined}><ProntoTabStrip className="re-toolbar"><span data-target="lines">Lines</span><span>Cancel</span><span>Address Instructions</span></ProntoTabStrip><div className="re-form"><section><h3>Order Details</h3><Field label="Supplier">Cedarline Services</Field><Field label="Order Type">P</Field><Field label="Requisition">4281</Field><Field label="Warehouse" target="warehouse" cursor="pointer">{s.step>=2?'SERV':'HM01'} <b className="re-search">⌕</b></Field></section><section><h3>Supplier Address</h3><Field label="Name">Cedarline Services</Field><Field label="Currency">USD</Field></section></div></div><div className="re-scene" data-show={s.step>=3||undefined}><ProntoTabStrip className="re-toolbar"><span>Entry</span><span>Correct</span><span>Remove</span><span>GL Details</span><span>Submit and Quit</span></ProntoTabStrip><ProntoGrid className="re-grid" rowClass="re-row" headClass="re-head"
 columns={['Item Code','Ordered','Item Price','Note Description']}
 rows={[{key:'special',cells:[<span data-target="item-code" data-cursor="ibeam">{s.step>=4?'Special Item':s.item}</span>,s.step>=5?s.ordered:'0.00',s.step>=5?'1.00':'0.00',s.step>=4?s.note:'']}]}/><div className="re-line"><section><h3>Line Details</h3><Field label="GL Acct" target="gl" cursor="pointer">{s.gl}<b className="re-search">⌕</b></Field><Field label="GL Desc">{s.gl?'Operations · Services':''}</Field><Field label="Note Desc">{s.step>=4?s.note:''}</Field><Field label="Ordered" target="ordered">{s.ordered}</Field></section><section><h3>Pricing Details</h3><Field label="Price" target="price">{s.price}</Field><Field label="Total">{s.step>=5?'10,000.00':'0.00'}</Field></section></div></div><div className="re-overlay" data-show={s.step>=1&&s.step<2||undefined}><div className="re-modal re-warehouse" data-figma-reference="9260:96"><ProntoDialogTitle className="re-dialog-title" title="Warehouse Codes - WH"/><ProntoTabStrip className="re-wh-toolbar"><button data-target="select-warehouse">Select</button><span>Find</span><span>Search/Locate</span></ProntoTabStrip><div className="re-wh-tab">Standard</div><ProntoGrid className="re-warehouse-grid" rowClass="re-modal-row" headClass="re-modal-head" columns={['Code','Description']}
 rows={[
  {key:'HM01',cells:['HM01','Main Warehouse'],selected:s.step<1.5},
  {key:'HM02',cells:['HM02','Site Warehouse']},
  {key:'SERV',cells:['SERV','Service Warehouse'],selected:s.step>=1.5,target:'service-warehouse'},
 ]}/></div></div><div className="re-overlay" data-show={s.step===3.5||undefined}><div className="re-modal re-note" data-figma-reference="9260:104"><ProntoDialogTitle className="re-dialog-title" title="EXTERNAL Purchase Order Note Lines"/><div className="re-note-box" data-target="note" data-cursor="ibeam">{s.note}</div><button data-target="save-note">Save</button><button>Cancel</button></div></div><div className="re-gl-view" data-figma-reference="9260:111" data-show={s.glOpen||undefined}><ProntoTitle className="re-gl-title" title="General Ledger Accounts"/><ProntoTabStrip className="re-gl-toolbar"><span data-target="gl-select">Select</span><span>Find</span><span>Search</span><span>Project</span><span>Master Chart</span></ProntoTabStrip><div className="re-gl-tab">Standard</div><ProntoGrid className="re-gl-grid" rowClass="re-gl-row" headClass="re-gl-head" columns={['Account Code','Description','Type']}
 rows={glRows.map((cells,i)=>({key:cells[0],cells,target:i===2?'gl-account':undefined,selected:i===(s.glSelected?2:0)}))}/></div></div>}</Stage>}
