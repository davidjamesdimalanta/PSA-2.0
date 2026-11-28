import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import {Collapse} from '../kit/motion/Collapse'
import {Roll} from '../kit/motion/Roll'
import {Filter} from 'lucide-react'
import {ProntoDialogTitle, ProntoField, ProntoGrid, ProntoTabStrip, ProntoTabs, ProntoTitle, ProntoViewManager} from './pronto-chrome'
import {DIProjectsExport} from './di-project-export'
import {AirFinanceWindow, AirWorkspace} from './air-posting'
import { revealShot, type ShotIntro } from './shot-motion'
import './walkthrough-drafts.css'

export type WalkthroughId='raps-flow'|'air-capture'|'air-route'|'air-review'|'air-receipt'|'air-process'|'di'|'di-project-export'|'di-grid'|'di-filter'|'air-details'|'air-validation'|'air-read-action'|'air-resolve'
type State=ShotIntro & {step:number;settled?:boolean;note?:string;filterValue?:string}
async function sequence(a:Act<State>,id:WalkthroughId){
 if(id==='air-capture'||id==='air-details'){
  await a.wait(500)
  a.mark('invoice');await a.move({at:'invoice',x:.98,y:.55},{duration:600});await a.click();await a.set({step:1});await a.wait(450)
  a.mark('correct');await a.move({at:'correct',x:.85,y:.55},{duration:600});await a.click();await a.set({step:2});await a.wait(550)
  for(const target of ['field-invoice','pdf-invoice','field-amount','pdf-total','validation-result']){a.mark(target);await a.move({at:target,x:target==='validation-result'?.96:1.08,y:target==='validation-result'?.9:.55},{duration:420});await a.wait(300)}
  if(id==='air-details') return
  a.mark('post-one');await a.move({at:'post-one',x:.9,y:.5},{duration:550});await a.click();await a.set({step:3});await a.wait(600)
  a.mark('post-confirm');await a.move({at:'post-confirm',x:.85,y:.5},{duration:500});await a.click();await a.set({step:3.5});await a.wait(200);await a.set({step:4});await a.wait(250)
  a.mark('transaction-entry');await a.move({at:'transaction-title',x:.82,y:.5},{duration:450})
  await a.wait(1500);return
 }
 if(['air-route','air-review','air-receipt','air-process','air-read-action','air-resolve'].includes(id)){
  await a.wait(650)
  const click=async(target:string,step:number,closingStep?:number,hold=650,duration=550)=>{a.mark(target);await a.move({at:target,x:target==='close-notes'||target==='department-select'||target==='ap-notes'||target==='change-department'?.95:.7,y:target==='change-department'?.8:.5},{duration});await a.wait(120);await a.click();await a.set({step:closingStep??step});if(closingStep!==undefined){await a.wait(220);await a.set({step})}await a.wait(hold)}
  if(id==='air-route'){
   await click('change-department',1);await click('department-choice',1.5);await click('department-select',2,1.75);await click('ap-notes',3);await click('add-note',3.5)
   a.mark('note');await a.move({at:'note-input',x:.85,y:.7},{duration:500});await a.click();await a.type('note','Please create approved PO',{interval:35});await a.wait(350)
   await click('save-note',4,3.75);await a.move({wide:{x:8,y:365},compact:{x:8,y:425}},{duration:350})
  }
  if(id==='air-review'||id==='air-read-action'){
   await click('review-notes',.2);await click('view-notes',.4)
   if(id==='air-read-action') return
   await click('close-notes',.6)
  }
  if(id==='air-review'||id==='air-resolve'){
   await click('add-orders',1);await click('order-entry',2);await click('order-lookup',3);await click('order-choice',4)
   a.mark('order-select');await a.move({at:'order-select',x:.7,y:.5},{duration:550});await a.wait(120);await a.click();await a.set({step:4.5});await a.wait(220);await a.set({step:4.75});await a.wait(650);await a.set({step:4.9});await a.wait(130);await a.set({step:5});await a.wait(650)
   a.mark('orders-close');await a.move({at:'orders-close',x:.1,y:.5},{duration:550});await a.wait(120);await a.click();await a.set({step:6})
  }
  if(id==='air-receipt'||id==='air-resolve'){
   await click('goods-receipt',7,undefined,400,450);await click('receive-all',7.25,undefined,500,450);await click('receive-confirm',8,7.5,450,450);await click('submit-receipt',9,undefined,650,450)
   await click('conclude-receipt',9.6,9.5,550,450);await click('goods-report-ok',9.75,9.7,500,450);await click('backorders-ok',9.8,undefined,550,450)
  }
  if(id==='air-process'){
   await click('ready',10,undefined,550,450)
   a.mark('confirm-ready');await a.move({at:'confirm-ready',x:.7,y:.5},{duration:450});await a.wait(120);await a.click();await a.set({step:10.5});await a.wait(220);await a.set({step:11});await a.wait(550)
   await click('dept-close',11.25,undefined,450,450);await click('ready-register',12,undefined,450,450)
  }
  await a.wait(1800);return
 }
 if(id==='raps-flow'){
  await a.wait(650)
  for(const [target,step] of [['request',1],['revised',2],['yes',3],['quotation',4],['enquiry',5],['enquiry-winner',5.25],['next-action',6]] as const){a.mark(target);const x=target==='request'||target==='enquiry-winner'?.95:target==='revised'||target==='next-action'?.94:.85;await a.move({at:target,x,y:.5},{duration:550});await a.wait(150);await a.click();if(step===3||step===4){await a.set({step:step-.5});await a.wait(180)}await a.set({step});await a.wait(step===6?1800:700)}
  return
 }
 await a.wait(650)
 if(id==='di-grid'){
  a.mark('saved-view')
  await a.move({at:'saved-assets',x:.8,y:.5},{duration:550})
  await a.click()
  await a.set({step:2})
  await a.wait(520)
  await a.set({settled:true})
  await a.wait(1800)
  return
 }
 a.mark('column');await a.move({at:'filter',x:.8,y:.55},{duration:600});await a.click();await a.set({step:.5});await a.wait(400)
 a.mark('filter');await a.move({at:'column-filter',x:.7,y:.5},{duration:450});await a.click();await a.set({step:1});await a.wait(400)
 a.mark('filter-value');await a.move({at:'filter-value',x:.15,y:.5},{duration:450});await a.click();await a.type('filterValue','A',{interval:70});await a.wait(350)
 a.mark('save-filter');await a.move({at:'apply',x:.85,y:.55},{duration:550});await a.click();await a.set({step:1.5});await a.wait(400)
 a.mark('name-view');await a.move({at:'view-name',x:.92,y:.8},{duration:500});await a.wait(180);await a.type('note','Assets',{interval:70});await a.wait(300)
 a.mark('save-view');await a.move({at:'confirm-view',x:.7,y:.5},{duration:500});await a.click();await a.set({step:1.75});await a.wait(240);await a.set({step:2});await a.wait(520);await a.set({settled:true});await a.wait(650)
 if(id==='di-filter') return
 a.mark('view-manager');await a.move({at:'view-manager',x:.2,y:.25},{duration:600});await a.click();await a.set({step:3});await a.wait(450)
 a.mark('export-option');await a.move({at:'export-option',x:.78,y:.5},{duration:500});await a.wait(1600)
}
const rapsRows=[['4281 AA','Cedarline Services','Warehouse painting','$7,500'],['4281 AB','Northern Supply','Warehouse painting','$11,200'],['4281 AC','Industrial Services','Warehouse painting','$12,400'],['4278 AA','Industrial Services','Inspection','$2,650']]
const invoiceRows=[['INV-5208','Boreal Parts Co.','$2,850','Missing PO'],['IP-1092','Industrial Paper','$1,180','Review'],['MS-7741','Mining Supply','$4,260','Accepted']]
const trialRows=[['1000','Cash at bank','A','120,460','31,200','151,660'],['1100','Accounts receivable','A','82,350','−8,150','74,200'],['2000','Accounts payable','L','−96,400','−22,800','−119,200'],['2100','Accrued liabilities','L','−42,000','−6,500','−48,500']]
function Header({title,animate=true,closeTarget}:{title:string;animate?:boolean;closeTarget?:string}){return <ProntoTitle className="wd-title" title={animate?<Roll variant="fade">{title}</Roll>:title} closeTarget={closeTarget}/>}
function Controls({items,targets={}}:{items:string[];targets?:Record<string,string>}){return <ProntoTabs className="wd-controls" tabs={items} targets={targets} activeTab=""/>}
function Grid({heads,rows,active,target,targetIndex,rollColumns,hideFirst,rowKeys}:{heads:string[];rows:string[][];active?:number;target?:string;targetIndex?:number;rollColumns?:number[];hideFirst?:boolean;rowKeys?:string[]}) {
  return <ProntoGrid className="wd-grid" rowClass="wd-row" headClass="wd-head" columns={heads} columnWidths={`repeat(${heads.length}, minmax(0, 1fr))`}
    rows={rows.map((row,i)=>({
      key:rowKeys?.[i]??row[0],
      selected:i===active,
      className:i===active?'is-active':undefined,
      target:i===(targetIndex??active)?target:undefined,
      cells:row.map((value,j)=>!rollColumns||i===0&&rollColumns.includes(j)?<Roll variant="fade">{value}</Roll>:value),
    }))}
    wrapRow={hideFirst===undefined?undefined:(line,i)=>i===0?<Collapse key={rowKeys?.[i]??rows[i][0]} open={!hideFirst}>{line}</Collapse>:line}/>
}
function Modal({children,title,on,reference}:{children:React.ReactNode;title:string;on:boolean;reference?:string}){return <div className="wd-modal-wrap" data-open={on||undefined}><div className="wd-modal" data-figma-reference={reference}><ProntoDialogTitle className="wd-modal-head" title={title}/>{children}</div></div>}
function RapsOutstanding({step}:{step:number}){
 return <ProntoGrid className="wd-grid wd-raps-outstanding" rowClass="wd-row" headClass="wd-head"
  columns={['Order No','Supplier','Description','Amount']}
  rows={rapsRows.map((cells,i)=>({key:cells[0],cells,selected:i===0&&step>=1,target:i===0?'request':undefined}))}
  wrapRow={(row,i)=><Collapse key={rapsRows[i][0]} open={!rapsRows[i][0].startsWith('4281 ')||step<4}>{row}</Collapse>}/>
}
function Raps({step}:{step:number}){return <><Header title={step>=6?'4281-AA · Next Action By':step>=5?'Requisition Enquiry':'Requisition Approval Outstanding'} animate={false}/><div className="wd-raps-nav"><span>Requisition Approval</span><span data-target="enquiry">Requisition Enquiry</span></div><div className="wd-scene-layer wd-raps-start wd-raps-content" data-show={step<5||undefined}><Controls items={['Find','Header','Lines','Revised','Winning Bid','DocReg RFX']} targets={{Revised:'revised'}}/><RapsOutstanding step={step}/></div><div className="wd-scene-layer wd-raps-content wd-raps-enquiry" data-show={step>=5&&step<6||undefined}><Controls items={['Find','Header','Lines','Next Action By']} targets={{'Next Action By':'next-action'}}/><Grid heads={['Requisition','Supplier','Status','RAPS Status']} rows={[["4281 AB","Northern Supply","Internal Req Compd","Requisition Completed"],["4281 AA","Cedarline Services","Req. Approval Reqd","Revised"],["4281 AC","Industrial Services","Internal Req Compd","Requisition Completed"],["4278","Industrial Services","Completed","Requisition Completed"]]} active={step>=5.25?1:0} target="enquiry-winner" targetIndex={1} rollColumns={[]}/></div><div className="wd-scene-layer wd-raps-content wd-raps-next" data-show={step>=6||undefined}><Controls items={['End']}/><Grid heads={['Order','Next action by','Next action','Amount']} rows={[["4281 AA","Purchasing","Acknowledge","$7,500"],["4281 AA","Mine Manager","Approve","$7,500"]]} rowKeys={['acknowledge','approve']} active={1} rollColumns={[]}/></div><div className="wd-raps-scrim" data-open={step>=2&&step<4||undefined}/><div className="wd-raps-modal-wrap" data-open={step===2||undefined}><div className="wd-modal" data-figma-reference="9258:137"><ProntoDialogTitle className="wd-modal-head" title="Requisition Revised"/><p>Is the requisition review process complete?</p><div className="wd-raps-actions"><button data-target="yes">Yes</button><button>No</button></div></div></div><div className="wd-raps-modal-wrap" data-open={step===3||undefined}><div className="wd-modal" data-figma-reference="9258:144"><ProntoDialogTitle className="wd-modal-head" title="Accept Quotation"/><p>Accept quotation 4281AA from Cedarline Services?</p><div className="wd-raps-actions"><button data-target="quotation">Yes</button><button>No</button></div></div></div></>}
function Capture({step}:{step:number}){return <><Header title={step>=2?'Correct Invoice':'PSA Air · Validate Invoices'} animate={false}/><div className="wd-scene-layer" data-show={step<2||undefined}><Controls items={['Find','Correct','Accept','Reject','View Invoice','Post One']} targets={{Correct:'correct'}}/><Grid heads={['Invoice','Supplier','Amount','Status']} rows={invoiceRows} active={step>=1?0:undefined} target="invoice" targetIndex={0}/><div className="wd-fields wd-detail wd-capture-detail" data-show={step>=1||undefined}><span>Invoice</span><b>INV-5208</b><span>Supplier</span><b>Boreal Parts Co.</b><span>Amount</span><b>$2,850.00</b><span>Purchase order</span><b className="wd-alert">Missing</b></div></div><div className="wd-scene-layer" data-show={step>=2||undefined}><div className="wd-correct" data-figma-master="3085:17311"><div className="wd-correct-fields">
 <ProntoField label="Supplier" value="Boreal Parts Co." indicator={<span className="wd-field-valid">✓</span>}/>
 <ProntoField label="Invoice" value="INV-5208" target="field-invoice" indicator={<span className="wd-field-valid">✓</span>}/>
 <ProntoField label="Amount" value="$2,850.00" target="field-amount" indicator={<span className="wd-field-valid">✓</span>}/>
 <ProntoField label="PO #" state="empty" indicator="×" error="Missing PO #" errorTarget="validation-result"/>
 </div><div className="wd-paper"><b>INVOICE</b><strong>Boreal Parts Co.</strong><span data-target="pdf-invoice">Invoice INV-5208</span><span>11 Mar 2025</span><span>Purchase order —</span><div className="wd-invoice-lines"><b>Description</b><b>Amount</b><span>Parts and equipment</span><span>2,850.00</span></div><span data-target="pdf-total">Total $2,850.00</span></div><div className="wd-rail"><span>View Invoice</span><span>Doc Register</span><span data-target="post-one">Post One</span><button disabled>Accept</button><span>Reject</span></div></div></div><div className="wd-air-post-scrim" data-open={step>=3||undefined}/><div className="wd-air-post-dialog" data-open={step===3||undefined}><ProntoDialogTitle className="wd-air-post-title" title="Post One Invoice"/><p>Post this invoice to Pronto-Xi?</p><div className="wd-air-post-actions"><button data-target="post-confirm">Yes</button><button>No</button></div></div><div className="wd-air-post-dialog wd-air-post-entry" data-open={step>=4||undefined}><ProntoDialogTitle className="wd-air-post-title" title="Transaction Entry" target="transaction-title"/><div className="wd-air-post-fields"><span>Transaction Date</span><b>15 NOV 2026</b><span>Suppliers Period</span><b>Oct 2026</b><span>Batch Reference</span><b>—</b><span>GL Period</span><b>Oct 2026</b></div></div></>}
function AirRegister({title,department,order,notes,controls,targets,orderStatus,hideInvoice,closeTarget}:{title:string;department:string;order:string;notes:string;controls:string[];targets:Record<string,string>;orderStatus?:string;hideInvoice?:boolean;closeTarget?:string}){return <><Header title={title} closeTarget={closeTarget}/><Controls items={controls} targets={targets}/><div className={orderStatus?'wd-air-status-grid':undefined}><Grid heads={['Invoice','Supplier','Department','Order',orderStatus?'Status':'Notes']} rows={[["INV-5208","Boreal Parts Co.",department,order,orderStatus??notes],["MS-7741","Mining Supply","Mining","—","—"],["IP-1092","Industrial Paper","Finance","—","—"]]} active={0} rollColumns={[2,3,4]} hideFirst={hideInvoice}/></div></>}
function AirNotesMenu({open,mode}:{open:boolean;mode:'add'|'view'}){return <div className="wd-air-menu" data-open={open||undefined}><div>Air AP Notes</div><span data-target={mode==='view'?'view-notes':undefined}>View Notes</span><span data-target={mode==='add'?'add-note':undefined}>Add Notes</span></div>}
function InvoiceNotes({open}:{open:boolean}){return <div className="wd-modal-wrap wd-notes-wrap" data-open={open||undefined}><div className="wd-modal wd-notes-modal"><ProntoDialogTitle className="wd-modal-head" title="Invoice Notes" closeTarget="close-notes"/><div className="wd-notes-record"><span>Invoice</span><b>INV-5208</b></div><div className="wd-notes-head"><span>Updated by</span><span>Notes</span></div><div className="wd-notes-row"><span>AP Officer</span><span>Please create approved PO</span></div></div></div>}
function AirRoute({step,note}:{step:number;note:string}){return <><div className="ap-window"><AirWorkspace/><div className="ap-dialog-shade" data-open/><AirFinanceWindow show reviewing={step===0} selected={step>0} department={step>=2?'MINE':'—'} noteSaved={step>=4} interactive><AirNotesMenu open={step===3} mode="add"/></AirFinanceWindow></div><Modal title="[SELECT] Department" reference="9262:58" on={step===1||step===1.5}><div className="wd-dept-toolbar"><button data-target="department-select">Select</button><span>Find</span></div><div className="wd-dept-head"><span>Dept</span><span>Department</span></div><div className={'wd-dept-row '+(step===1?'is-selected':'')}><b></b><span>Blank Dept</span></div><div className="wd-dept-row"><b>CFIN</b><span>Corporate Finance</span></div><div className="wd-dept-row"><b>MIMA</b><span>Mine Maintenance</span></div><div className={'wd-dept-row '+(step>=1.5&&step<2?'is-selected':'')} data-target="department-choice"><b>MINE</b><span>Mining</span></div><div className="wd-dept-row"><b>PROC</b><span>Processing</span></div></Modal><Modal title="Invoice Notes for INV-5208" on={step===3.5}><div className="wd-note" data-target="note-input" data-cursor="ibeam">{note}</div><div className="wd-note-actions"><button data-target="save-note">Save</button><button>Cancel</button></div></Modal></>}
function AirReview({step,process}:{step:number;process:boolean}){return <><div className="wd-air-register" data-show={step>=11.25&&step<12||undefined}><Header title="PSA Air · Automated AP" animate={false}/><div className="wd-air-nav"><span>Validate Invoices</span><span>Invoice Register - Finance</span><span>Invoice Register - Dept</span><span data-target="ready-register">Ready for Processing</span></div><div className="wd-air-nav-home">{["Foundation","Intelligence","Applications"].map(name=><section key={name}><b>{name}</b><i/><i/><i/><i/><i/></section>)}</div></div><div className="wd-air-register" data-show={step<1||step===6||step>=9&&step<11.25||undefined}><AirRegister title="PSA Air · Invoice Register - Dept" department="MINE Mining" order={step>=6?'3421':'—'} notes="Yes" orderStatus={process&&step>=6?(step>=9.8?'Goods Updated':'On Order'):undefined} hideInvoice={process?step>=11:undefined} closeTarget={process?'dept-close':undefined} controls={['Air AP Notes','Add Order(s)','Goods Receipt','Ready to Process']} targets={{'Air AP Notes':'review-notes','Add Order(s)':'add-orders','Goods Receipt':'goods-receipt','Ready to Process':'ready'}}/></div><AirNotesMenu open={step===.2} mode="view"/><InvoiceNotes open={step===.4}/><div className="wd-air-register" data-show={step>=12||undefined}><AirRegister title="PSA Air · Ready for Processing" department="MINE Mining" order="3421" notes="Yes" controls={['Find','Invoice Details','Doc Register']} targets={{}}/></div><div className="wd-air-orders" data-show={step>=1&&step<=5||undefined}><ProntoTitle className="wd-title" title="Purchase Orders for INV-5208" closeTarget="orders-close"/><Controls items={['Find','Entry','Remove','Proceed','DocReg PO']} targets={{Entry:'order-entry'}}/><div className="wd-order-summary"><span>Remaining (Local)</span><b>2,850.00</b></div><div className="wd-grid"><ProntoGrid className="wd-order-grid" rowClass="wd-row wd-order-row" headClass="wd-head" columns={['Order','Status','Department','Order Total']} rows={[{key:'department',cells:['—','—','MINE','—']},...(step>=5?[{key:'3421',cells:['3421','On Order','MINE','5,000.00'],selected:true,className:'wd-order-linked'}]:[])]}/>{step>=2&&step<5&&<div className="wd-order-entry" data-exiting={step===4.9||undefined}><span>{step>=4.5?"3421":""}</span><button data-target="order-lookup" aria-label="Find order">⌕</button></div>}</div></div><div className="wd-air-receipt" data-figma-reference="9264:166" data-show={step>=7&&step<9||undefined}><Header title="Goods Receipt · 3421"/><Controls items={['Receive','All','Audit','Submit and Quit']} targets={{All:'receive-all','Submit and Quit':'submit-receipt'}}/><div className="wd-receipt-details"><span>Supplier</span><b>Boreal Parts Co.</b><span>Order</span><b>3421</b></div><Grid heads={['Item','Description','Ordered','Received']} rows={[["1001","Equipment parts","1.00",step>=8?'1.00':'0.00']]} active={0}/></div><Modal title="[SELECT] Purchase Order" reference="9264:101" on={step===3||step===4}><ProntoTabStrip className="wd-order-select-toolbar"><span data-target="order-select">Select</span><span>Find</span><span>Drill Down</span></ProntoTabStrip><ProntoGrid className="wd-select-grid" rowClass="wd-select-grid-row" headClass="wd-head" columns={['Order','Status']} columnWidths="1fr 2fr" rows={[{key:'3418',cells:['3418','Goods Updated']},{key:'3421',cells:['3421','On Order'],target:'order-choice',selected:step>=4&&step<5},{key:'3426',cells:['3426','On Order']}]}/></Modal><Modal title="Confirmation" on={step===7.25}><p>Confirm?</p><div className="wd-air-confirm-actions"><button data-target="receive-confirm">Yes</button><button>No</button></div></Modal><Modal title="Goods Receipt Conclusion" reference="9264:178" on={step===9}><div className="wd-fields"><span>Order Total</span><b>5,000.00 USD</b><span>Received Total</span><b>5,000.00 USD</b><span>Charges Total</span><b>0.00 USD</b></div><button data-target="conclude-receipt" aria-label="Confirm receipt">✓</button></Modal><Modal title="Goods Received Report" on={step===9.6}><div className="wd-air-notice"><div><div>Goods Received Report: GR-3421.xml</div><label><input type="checkbox" readOnly/> Do not show again</label></div></div><button data-target="goods-report-ok">OK</button></Modal><Modal title="Create Back Orders" on={step===9.75}><div className="wd-air-notice"><span aria-hidden="true">ⓘ</span><div><div>Create Back Orders</div><label><input type="checkbox" readOnly/> Do not show again</label></div></div><button data-target="backorders-ok">OK</button></Modal><Modal title="Ready to Process" reference="9264:188" on={step===10}><p>Is the invoice ready to process?</p><div className="wd-air-confirm-actions wd-air-ready-actions"><button data-target="confirm-ready">Yes</button><button>No</button><button>Cancel</button></div></Modal></>}
function FilterForm({value}:{value:string}) {
  return <div className="wd-filter-form" data-figma-master="3977:8721">
    <strong className="wd-di-comparison">Comparison</strong>
    <div className="wd-di-filter-fields">
      <label>Operation<span>CONTAINS ▾</span></label>
      <label>Value(s)<span className="wd-di-filter-value" data-target="filter-value" data-cursor="ibeam">{value}</span></label>
      <button className="wd-di-macro">Data Macro</button>
    </div>
    <div className="wd-di-filter-check">☐ Match case</div>
    <button className="wd-di-remove-filter">Remove Filter</button>
    <div className="wd-di-filter-options">
      <span>◉ Discard rows that fail one or more filter comparisons</span>
      <span>◯ Highlight rows that fail one or more filter comparisons</span>
      <span>◯ Highlight rows that pass all filter comparisons</span>
    </div>
    <div className="wd-di-filter-actions"><button>Temporary</button><button data-target="apply">Save</button><button>Cancel</button></div>
  </div>
}
function DataIntelligence({step,settled,note,filterValue,savedGrid}:{step:number;settled:boolean;note:string;filterValue:string;savedGrid:boolean}){const filtering=step===1||step===1.5||step===1.75;return <><Header title={filtering?'Column Filter · Standard · Account Type':'Trial Balance · Period Movements'} animate={false}/><div className="wd-scene-layer" data-show={!filtering||undefined}><Controls items={['Notes']}/><div className="wd-view"><span className={!settled?"is-view":""}>Standard</span><span className={settled?"is-view":""} data-target="saved-assets" data-visible={savedGrid||settled||undefined}>Assets</span><button className="wd-di-view-gear" data-target="view-manager" aria-label="View manager">⚙</button><ProntoViewManager className="wd-di-view-menu" open={step===3} exportTarget="export-option" compact/></div><ProntoGrid className="wd-grid" rowClass="wd-row wd-di-row" headClass="wd-head"
  columns={['Account','Description',<span className="wd-di-type" data-target="filter"><span className="wd-di-type-full">Account Type</span><span className="wd-di-type-short">Type</span><Filter className="wd-di-filter-indicator" data-show={settled||undefined} aria-hidden="true" size={10}/><span className="wd-di-menu" data-open={step===.5||undefined}><span>Account Type</span><span>Sort ascending</span><span>Sort descending</span><span data-target="column-filter">Filter</span><span>Highlight</span></span></span>,'Opening','Movement','Closing']}
  rows={trialRows.map(cells=>({key:cells[0],cells}))}
  wrapRow={(row,i)=><Collapse key={trialRows[i][0]} open={i<2||step<2}>{row}</Collapse>}/></div><div className="wd-scene-layer wd-filter-page" data-show={filtering||undefined}><FilterForm value={filterValue}/></div><Modal title="Save As" reference="9266:107" on={step===1.5}><div className="wd-di-save-fields"><label>Current View <span>Standard</span></label><label>New View <span className="wd-di-name" data-target="view-name" data-cursor="ibeam">{note||<span className="wd-di-suggested">Account Type contains A</span>}</span></label></div><button data-target="confirm-view" aria-label="Save view">✓</button></Modal></>}
export function WalkthroughDraft({id}:{id:WalkthroughId}) {
 if(id==='di-project-export') return <DIProjectsExport/>
 const capture=id==='air-capture'||id==='air-details'||id==='air-validation'
 const route=id==='air-route'
 const process=id==='air-receipt'||id==='air-process'||id==='air-resolve'
 const review=process||id==='air-review'||id==='air-read-action'
 const validation=id==='air-validation'
 const start=validation?2:id==='air-receipt'?6:id==='air-process'?9.8:0
 const endSteps:Partial<Record<WalkthroughId,number>>={
  'air-capture':2,'air-details':2,'air-validation':2,'air-route':4,'air-review':6,
  'air-read-action':.4,'air-resolve':9.8,'air-receipt':9.8,'air-process':12,
  'raps-flow':6,di:2,'di-grid':2,'di-filter':2,
 }
 const style=capture?'air-capture':review?'air-review':id.startsWith('di')?'di':id
 return <Stage<State> width={720} height={route?380:review?340:420}
  compact={{below:600,width:358,height:route?440:review?380:500}}
  initial={{step:start,settled:false,note:'',filterValue:''}}
  poster={{step:endSteps[id]??3,entered:validation,settled:true,note:'Please create approved PO',filterValue:'A'}}
  script={validation?revealShot:a=>sequence(a,id)} play="once" cursor={validation?undefined:{at:{x:650,y:360}}}
  className={'wd wd-'+style+(route?' ap-stage':'')} fidelity="realistic">
  {s=><div className="wd-window" data-shot-intro={validation?!!s.entered:undefined}>
   {id==='raps-flow'?<Raps step={s.step}/>:capture?<Capture step={s.step}/>:route?<AirRoute step={s.step} note={s.note||''}/>:review?<AirReview step={s.step} process={process}/>:<DataIntelligence step={s.step} settled={!!s.settled} note={s.note||''} filterValue={s.filterValue||''} savedGrid={id==='di-grid'}/>}
  </div>}
 </Stage>
}
