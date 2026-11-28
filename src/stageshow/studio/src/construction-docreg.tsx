import {Stage} from '../kit/stage'
import {ProntoGrid, ProntoTabStrip, ProntoTitle} from './pronto-chrome'
import {DocumentRegisterFolder} from './document-register-folder'
import {Window} from '../kit/window'
import {Phone} from '../kit/phone'
import {FileText, Folder, Image as ImageIcon} from 'lucide-react'
import type {Act} from '../kit/act'
import type {ReactNode} from 'react'
import { revealShot, ShotAmount, type ShotIntro } from './shot-motion'
import './construction-docreg.css'

export type ConstructionDocregScene = 'construction-budget'|'construction-commitments'|'construction-costs'|'construction-forecast'|'construction-handover'|'docreg-purchasing'|'docreg-invoice'|'docreg-payment'|'docreg-payment-concept'|'docreg-maintenance'|'docreg-maintenance-source'|'docreg-mobile'|'docreg-order'
type State = ShotIntro & {open:boolean; detail:boolean; record:string; phase:number; packetPage?:number}
const initial:State={open:false,detail:false,record:'',phase:0}
const poster:State={open:true,detail:true,record:'123',phase:0}
const maintenancePoster:State={open:false,detail:true,record:'',phase:3}

async function scrollPacket(a:Act<State>, total:number) {
  await a.wait(900)
  for (let page=2; page<=total; page++) {
    a.mark('packet-document-'+page)
    await a.scroll('packet-pages','packet-page-'+page,{duration:780,offset:14})
    await a.set({packetPage:page})
    await a.wait(950)
  }
}
async function playPaymentPack(a:Act<State>) {
  await a.wait(700)
  await a.enter('open')
  await a.wait(250)
  await a.click('open')
  await a.set({open:true})
  await a.wait(700)
  await a.move('detail')
  await a.wait(250)
  await a.click('detail')
  await a.set({detail:true})
  await scrollPacket(a,4)
}
async function playPurchasing(a:Act<State>) {
  await a.wait(700)
  a.mark('select-order'); await a.enter({at:'po-select',x:.96,y:.84}); await a.click(); await a.set({phase:1})
  await a.wait(700)
  a.mark('open-order-folder'); await a.move({at:'open',x:.92,y:.84}); await a.click(); await a.wait(180); await a.set({open:true})
  await a.wait(900)
  a.mark('download-order-pdf'); await a.move({at:'detail',x:.9,y:.86}); await a.click(); await a.set({phase:1.5})
  await a.wait(450); await a.set({phase:2})
  await a.wait(650)
  a.mark('open-order-download'); await a.move({at:'order-download',x:.55,y:.45},{duration:500}); await a.click(); await a.wait(180); await a.set({detail:true,phase:3})
  await a.wait(250); await a.move({at:'viewer-rest',x:.2,y:.5})
  await a.wait(2200)
}
async function playInvoice(a:Act<State>) {
  await a.wait(700)
  a.mark('select-invoice'); await a.enter({at:'invoice-select',x:.9,y:.84}); await a.click(); await a.set({phase:1})
  await a.wait(650)
  a.mark('open-invoice-folder'); await a.move({at:'open',x:.9,y:.84}); await a.click(); await a.wait(180); await a.set({open:true})
  await a.wait(900)
  a.mark('open-invoice-pdf'); await a.move({at:'detail',x:.9,y:.86}); await a.click(); await a.wait(180); await a.set({detail:true})
  await a.wait(250); await a.move({at:'viewer-rest',x:.2,y:.5})
  await a.wait(2200)
}
async function playMaintenance(a:Act<State>) {
  await a.wait(700)
  a.mark('open-pm-task'); await a.enter({at:'open',x:.92,y:.84}); await a.click(); await a.wait(180); await a.set({open:true,phase:1})
  await a.wait(1200)
  a.mark('return-to-work-order'); await a.move({at:'return',x:.92,y:.84}); await a.click(); await a.wait(180); await a.set({open:false,phase:2})
  await a.wait(650)
  a.mark('print-packet'); await a.move({at:'print',x:.92,y:.84}); await a.click(); await a.wait(180); await a.set({detail:true,phase:3})
  await scrollPacket(a,3)
}
async function playMaintenanceSource(a:Act<State>) {
  await a.wait(700)
  a.mark('open-pm-task'); await a.enter({at:'open',x:.92,y:.84}); await a.click(); await a.wait(180); await a.set({open:true,phase:1})
  await a.wait(950)
  a.mark('download-maintenance-file'); await a.move({at:'detail',x:.91,y:.84}); await a.click(); await a.set({phase:1.5})
  await a.wait(500); await a.set({phase:2}); await a.wait(500)
  a.mark('open-maintenance-download'); await a.move({at:'maintenance-download',x:.55,y:.45},{duration:500}); await a.click(); await a.wait(180); await a.set({detail:true,phase:3})
  await a.wait(250); await a.move({at:'viewer-rest',x:.2,y:.5}); await a.wait(2200)
}
async function playPaymentFolder(a:Act<State>) {
  await a.wait(700)
  a.mark('select-payment'); await a.enter({at:'pay-select',x:.86,y:.75}); await a.click(); await a.set({phase:1})
  await a.wait(650)
  a.mark('open-payment-folder'); await a.move({at:'pay-open',x:.88,y:.8}); await a.click(); await a.set({open:true})
  await a.wait(850)
  a.mark('review-folder'); await a.move({at:'pay-folder',x:.86,y:.8})
  await a.wait(2200)
}
async function playMobile(a:Act<State>) {
  await a.wait(700)
  await a.enter('record')
  await a.click('record')
  await a.type('record','123',{interval:130})
  await a.wait(400)
  await a.move('open')
  await a.click('open')
  await a.set({open:true})
  await a.wait(700)
  await a.move('detail')
  await a.click('detail')
  await a.set({detail:true})
  await a.wait(2200)
}
function Table({rows,selected}:{rows:readonly (readonly string[])[];selected:string}){return <ProntoGrid className="cd-table" rowClass="cd-row" headClass="cd-head" columns={['Record','Category','Value / status']}
  rows={rows.map((row,i)=>({key:i,cells:[...row],target:row[0]===selected?'open':undefined}))}/>}
const constructionReports={
  'construction-commitments':{
    title:'Record commitments',metrics:[['Original commitments','$124M'],['Recognised expenditure','$48M'],['Open commitments','$76M']],chartTitle:'Open commitments by WBS',chart:[['Grinding Circuit','$24.0M',100],['Crushing & Screening','$18.0M',75],['Power Infrastructure','$16.0M',67],['Mine Services','$10.0M',42],['Plant Buildings','$8.0M',33]],tableTitle:'Purchase order enquiry',heads:['Order / WBS','Package','Committed','Recognised','Open'],rows:[['PO-1048','Grinding Circuit','$38.0M','$14.0M','$24.0M'],['PO-1061','Crushing & Screening','$30.0M','$12.0M','$18.0M'],['PO-1073','Power Infrastructure','$26.0M','$10.0M','$16.0M'],['PO-1082','Mine Services','$18.0M','$8.0M','$10.0M'],['PO-1094','Plant Buildings','$12.0M','$4.0M','$8.0M']],mobile:[0,1,4],footer:['Total open commitments','$76.0M']
  },
  'construction-costs':{
    title:'Consolidate actuals',metrics:[['Posted actuals','$185M'],['Current period','$18.6M'],['Cost categories','5']],chartTitle:'Actual expenditure by cost category',chart:[['Equipment','$72.0M',100],['Contractors','$54.0M',75],['Materials','$29.0M',40],['Labour','$18.0M',25],['Other','$12.0M',17]],tableTitle:'Project transaction enquiry',heads:['Reference','Source','WBS','Category','Amount'],rows:[['INV-2841','Supplier invoice','MILL0200','Equipment','$2.40M'],['ISS-0712','Inventory issue','CRU03000','Materials','$0.18M'],['LAB-0218','Labour','MINE0200','Labour','$0.12M'],['JRN-0196','Accrual journal','UTIL0100','Contractors','$0.62M'],['GRN-1087','PO receipt','PWR00000','Equipment','$1.15M']],mobile:[0,1,4],footer:null
  },
  'construction-handover':{
    title:'Commission assets',metrics:[['Capitalised value','$42M'],['Awaiting capitalisation','$18M'],['Assets registered','126']],chartTitle:'',chart:[],tableTitle:'Capitalisation & EAM handover',heads:['Asset / Package','WBS','Transfer value','Fixed Assets','EAM'],rows:[['Primary Crusher','CRU00000','$18.0M','Capitalised','Established'],['Workshop Facilities','UTIL0100','$12.0M','Capitalised','Established'],['Haul Road Network','MINE0300','$12.0M','Capitalised','Setup in progress'],['Water Treatment Plant','WTR00000','$8.0M','Awaiting transfer','Prepared'],['Grinding Mill','MILL0000','$10.0M','Under construction','In setup']],mobile:[0,3,4],footer:['Capitalised $42.0M','Awaiting capitalisation $18.0M']
  }
} as const
type ConstructionReportId=keyof typeof constructionReports
function DevelopmentHeader() {
  return <div className="cd-development-header" data-figma-master="5563:32770">
    <div className="cd-development-dots" aria-hidden="true"><i/><i/><i/></div>
    <div className="cd-cognos"><strong>Mine Development Capital Program</strong><span>CAP00000</span></div>
  </div>
}
function ConstructionReport({id,s}:{id:ConstructionReportId,s:State}) {
  const d=constructionReports[id]
  return <div className="cd-app cd-report" data-report={id} data-shot-intro={!!s.entered}><DevelopmentHeader/><div className="cd-body">
    <div className="cd-heading"><div className="cd-title">{d.title}</div><span>USD millions</span></div>
    <div className="cd-report-metrics">{d.metrics.map(([label,value])=><div key={label}><span>{label}</span><strong><ShotAmount value={value} entered={!!s.entered}/></strong></div>)}</div>
    <div className={'cd-report-panels '+(d.chart.length?'':'cd-report-full')}>
      {d.chart.length>0&&<div className="cd-report-chart"><strong>{d.chartTitle}</strong>{d.chart.map(([name,value,width])=><div className="cd-report-bar" key={name}><div><span>{name}</span><span>{value}</span></div><div className="cd-report-track"><i data-chart-grow="x" style={{width:`${width}%`}}/></div></div>)}</div>}
      <div className="cd-report-table"><strong>{d.tableTitle}</strong><div className="cd-report-row cd-report-head">{d.heads.map((h,i)=><span key={h} data-mobile={d.mobile.includes(i as never)||undefined}>{h}</span>)}</div>{d.rows.map(row=><div className="cd-report-row" key={row[0]} data-shot-row>{row.map((v,j)=><span key={j} data-mobile={d.mobile.includes(j as never)||undefined}>{v}</span>)}</div>)}{d.footer&&<div className="cd-report-footer"><span>{d.footer[0]}</span><span>{d.footer[1]}</span></div>}</div>
    </div>
  </div></div>
}
const wbsRows=[['Mine Development Capital Program','CAP00000','$500.0M'],['Mine Development','MINE0000','$85.0M'],['Pre-Stripping','MINE0100','$24.0M'],['Pit Development & Earthworks','MINE0200','$18.0M'],['Haul Roads','MINE0300','$15.0M'],['Processing Plant','PLT00000','$220.0M'],['Site Infrastructure','SITE0000','$95.0M'],['Equipment & Mobile Fleet','FLEET000','$65.0M'],['Indirects & Contingency','IND00000','$35.0M']] as const
const budgetBars=[['Processing Plant','$220.0M',100],['Site Infrastructure','$95.0M',43],['Mine Development','$85.0M',39],['Equipment & Mobile Fleet','$65.0M',30],['Indirects & Contingency','$35.0M',16]] as const
const forecastBars=[['Mine',85,82],['Plant',220,245],['Site',95,100],['Fleet',65,64],['Indirects',35,37]] as const
function ConstructionOverview({id,s}:{id:'construction-budget'|'construction-forecast';s:State}) {
  const budget=id==='construction-budget'
  const metrics=budget?[['Approved capital budget','$500M'],['Mine Development','$85M'],['WBS records','52']]:[['Approved budget','$500M'],['Estimate at completion','$528M'],['Forecast overrun','+$28M']]
  return <div className="cd-app cd-report cd-overview" data-report={id} data-shot-intro={!!s.entered}><DevelopmentHeader/><div className="cd-body">
    <div className="cd-heading"><div className="cd-title">{budget?'Establish WBS':'Review forecast costs'}</div><span>USD millions</span></div>
    <div className="cd-report-metrics">{metrics.map(([label,value])=><div key={label}><span>{label}</span><strong><ShotAmount value={value} entered={!!s.entered}/></strong></div>)}</div>
    {budget?<div className="cd-overview-panels"><div className="cd-overview-card cd-wbs"><strong>Project structure &amp; capital budgets</strong><div className="cd-wbs-head"><span>WBS / Project</span><span>Budget</span></div>{wbsRows.map(([name,code,value],i)=><div className="cd-wbs-row" key={code} data-child={i>=2&&i<=4||undefined} data-shot-row data-compact-hide={i===3||i===4||i===8||undefined}><span>{name}</span><span>{code}</span><span>{value}</span></div>)}</div><div className="cd-overview-card cd-allocation"><strong>Budget allocation</strong>{budgetBars.map(([name,value,width],i)=><div className="cd-allocation-bar" key={name}><div><span>{i===3?<><span className="cd-wide-label">{name}</span><span className="cd-short-label">Equipment &amp; Fleet</span></>:name}</span><span>{value}</span></div><div className="cd-report-track"><i data-chart-grow="x" style={{width:`${width}%`}}/></div></div>)}</div></div>:
    <div className="cd-overview-panels"><div className="cd-overview-card cd-forecast"><strong>Budget vs estimate at completion</strong><div className="cd-forecast-legend"><span>Budget</span><span>Forecast EAC</span></div><div className="cd-forecast-bars">{forecastBars.map(([name,base,estimate])=><div className="cd-forecast-group" key={name}><div className="cd-forecast-values"><span className="cd-wide-label">${base} / ${estimate}M</span><span className="cd-short-label">{base} / {estimate}</span></div><div className="cd-forecast-columns"><i data-chart-grow="y" style={{height:`${base/245*100}%`}}/><i data-chart-grow="y" style={{height:`${estimate/245*100}%`}}/></div><span>{name}</span></div>)}</div><div className="cd-forecast-variance"><span>Processing Plant variance</span><b>+$25M</b></div></div><div className="cd-overview-card cd-eac"><strong>Estimate at completion</strong><div className="cd-eac-total" data-chart-grow="x"><i/><i/></div><div><span>Posted actuals</span><span>$185M</span></div><div><span>Cost to complete</span><span>$343M</span></div><div className="cd-eac-result" ><span>Forecast EAC</span><span>$528M</span></div><section><b>Cost to complete</b><div><span>Open commitments</span><span>$76M</span></div><div><span>Uncommitted forecast</span><span>$267M</span></div></section></div></div>}
  </div></div>
}
function Construction({id,s}:{id:ConstructionReportId|'construction-budget'|'construction-forecast';s:State}) {
  return id==='construction-budget'||id==='construction-forecast'?<ConstructionOverview id={id} s={s}/>:<ConstructionReport id={id} s={s}/>
}
function FileCard({name,target,loading}:{name:string,target?:string,loading?:boolean}){return <div className="cd-file" data-target={target} data-cursor={target?'hand':undefined}>{loading===undefined?<span className="cd-file-icon">PDF</span>:<span className="cd-file-image" data-loading={loading||undefined}><span className="cd-file-icon">PDF</span><span className="cd-file-spinner"/></span>}<span>{name}</span></div>}
function PurchaseOrderTable({selected}:{selected:boolean}) {
  const rows=[['7413','Completed','Northstar Equipment','Main Warehouse'],['7412','Completed','Northstar Equipment','Main Warehouse'],['7411','Goods updated','Cedarline Supply','Main Warehouse'],['7410','Goods updated','Cedarline Supply','Main Warehouse'],['7409','Goods updated','Summit Services','Main Warehouse']]
  return <ProntoGrid className="cd-table cd-po-table" rowClass="cd-row cd-po-row" headClass="cd-head" columns={['Order No','Status','Supplier Name','Warehouse']}
    rows={rows.map(cells=>({key:cells[0],cells,target:cells[0]==='7413'?'po-select':undefined,selected:cells[0]===(selected?'7413':'7412')}))}/>
}
function PurchaseOrderDocument(){return <>
  <div className="cd-po-pdf-title"><strong>PURCHASE ORDER</strong><span>7413</span></div>
  <div className="cd-po-pdf-parties"><div><b>Supplier</b><span>Northstar Equipment</span></div><div><b>Deliver To</b><span>Main Warehouse</span></div></div>
  <div className="cd-po-pdf-meta"><span>PO Date</span><span>Supplier</span><span>Deliver By</span></div>
  <div className="cd-po-pdf-meta cd-po-pdf-meta-values"><span>05 NOV 2026</span><span>Northstar</span><span>18 NOV 2026</span></div>
  <div className="cd-po-pdf-line cd-po-pdf-line-head"><span>Part #</span><span>Description</span><span>Qty</span><span>Amount</span></div>
  <div className="cd-po-pdf-line"><span>SP-104</span><span>Pump seal kit</span><span>1</span><span>$925.00</span></div>
  <div className="cd-po-pdf-total"><span>Total</span><strong>$925.00</strong></div>
</>}
function InvoiceDocument(){return <>
  <div className="cd-invoice-pdf-header"><strong>Northstar Equipment</strong><b>INVOICE</b></div>
  <div className="cd-invoice-pdf-meta"><div><span>Invoice No.</span><b>INV-1048</b></div><div><span>Invoice Date</span><b>05 NOV 2026</b></div></div>
  <div className="cd-invoice-pdf-line cd-invoice-pdf-line-head"><span>Description</span><span>Qty</span><span>Amount</span></div>
  <div className="cd-invoice-pdf-line"><span>Pump maintenance</span><span>1</span><span>$2,850.00</span></div>
  <div className="cd-invoice-pdf-total"><span>Total</span><b>$2,850.00</b></div>
</>}
function DocumentPreview({filename,reference,open,pageLabel,packet=false,children}:{
  filename:string;reference:string;open:boolean;pageLabel:string;packet?:boolean;children:ReactNode
}) {
  return <div className={'cd-viewer-wrap'+(packet?' cd-packet-viewer':'')} data-figma-reference={reference} data-show={open||undefined}>
    <Window className="cd-viewer" tabs={[filename]} url={filename}>
      <div className="cd-viewer-toolbar" data-target="viewer-rest"><span>{pageLabel}</span></div>
      <div className="cd-viewer-canvas" data-crop data-target={packet?'packet-pages':undefined}>{children}</div>
    </Window>
  </div>
}
function PacketDocument({title,children}:{title:string;children:ReactNode}) {
  return <><div className="cd-pdf-heading"><b>{title}</b></div><div className="cd-preview-rule"/>{children}</>
}
function PacketPreview({payment,open,page}:{payment:boolean;open:boolean;page:number}) {
  const documents = payment ? [
    <PacketDocument title="Remittance advice"><div className="cd-pdf-fields"><div><span>Payment</span><b>7042</b></div><div><span>Supplier</span><b>S208</b></div></div></PacketDocument>,
    <InvoiceDocument/>,
    <PurchaseOrderDocument/>,
    <PacketDocument title="Approval history"><div className="cd-preview-lines"/></PacketDocument>,
  ] : [
    <PacketDocument title="Work order"><div className="cd-pdf-fields"><div><span>Work order</span><b>20000531</b></div><div><span>Description</span><b>500-hour service</b></div></div></PacketDocument>,
    <PacketDocument title="Maintenance checklist"><div className="cd-pdf-fields"><div><span>Plant item</span><b>HT-17</b></div><div><span>PM task</span><b>8</b></div></div><div className="cd-preview-lines"/></PacketDocument>,
    <PacketDocument title="Safety instructions"><div className="cd-preview-lines"/></PacketDocument>,
  ]
  return <DocumentPreview filename={payment?'Payment pack.pdf':'Work order packet.pdf'}
    reference={payment?'4807:31608':'3554:6480'} open={open} pageLabel={page+' / '+documents.length} packet>
    {documents.map((document,i)=><div key={i} className="cd-pdf-page" data-target={'packet-page-'+(i+1)}>{document}</div>)}
  </DocumentPreview>
}
function PaymentFolder({s}:{s:State}) {
  return <div className="cd-payment-stage"><div className="cd-app cd-pay-register">
    <div className="cd-pronto"><ProntoTitle className="cd-titlebar" title="Bank Payment Register"/><ProntoTabStrip className="cd-toolbar"><span>Find</span><span>Entry</span><span data-target="pay-open" data-cursor="hand">Doc Register</span></ProntoTabStrip></div>
    <div className="cd-body"><div className="cd-heading"><div><small>Bank Payment Register</small><div className="cd-title">Payments</div></div></div>
      <ProntoGrid className="cd-table cd-pay-table" rowClass="cd-row cd-po-row" headClass="cd-head"
        columns={['Payment','Supplier','Status']} rows={[
          {key:'7042',target:'pay-select',attributes:{'data-cursor':'hand'},selected:s.phase>0,cells:['7042','S208','Paid']},
          {key:'7041',cells:['7041','S115','Paid']},
        ]}/>
    </div>
  </div><div className="cd-pay-overlay" data-show={s.open||undefined}><DocumentRegisterFolder layout="payment" path="/PAY/7042/S208" reference="9251:3" showBack>
    
      <div className="cd-payment-card" data-target="pay-folder"><Folder aria-hidden="true" size={38} fill="#f7d976" stroke="#eac35c"/><span>Invoice-210</span></div>
      <div className="cd-payment-card"><span className="cd-payment-file-icon"><FileText aria-hidden="true" size={38} stroke="#50565b"/><b>PDF</b></span><span>Remittance.pdf</span></div>
      <div className="cd-payment-card"><span className="cd-payment-file-icon"><FileText aria-hidden="true" size={38} stroke="#50565b"/><b>PDF</b></span><span>DOA report.pdf</span></div>
  </DocumentRegisterFolder></div></div>
}
function WorkOrder(){return <div className="cd-work-order">
  <div className="cd-wo-identifier"><span>Work Order</span><strong>20000531</strong><span>Status</span><strong>Planned</strong></div>
  <div className="cd-wo-columns"><section><h3>Details</h3><dl><dt>Plant Item</dt><dd>HT-17 · Haul Truck</dd><dt>PM Task</dt><dd>8</dd><dt>Work Type</dt><dd>Preventative maintenance</dd><dt>Priority</dt><dd>2</dd></dl></section><section><h3>Dates / Schedule</h3><dl><dt>Scheduled</dt><dd>18 NOV 2026</dd><dt>Duration</dt><dd>12 hours</dd><dt>Downtime</dt><dd>16 hours</dd></dl></section></div>
  <section className="cd-wo-description"><h3>Work Description</h3><p>500-hour service</p></section>
  <section className="cd-wo-labour"><h3>Labour Requirements</h3><div><span>Description</span><span>Persons</span><span>Est. Hours</span></div><div><span>Maintenance mechanic</span><span>1</span><span>12.00</span></div></section>
</div>}
function DocReg({id,s}:{id:ConstructionDocregScene,s:State}) {
  const purchasing=id==='docreg-purchasing'||id==='docreg-order', invoice=id==='docreg-invoice', payment=id==='docreg-payment-concept', checklist=id==='docreg-maintenance-source', maintenance=id==='docreg-maintenance'||checklist
  const title=purchasing?'Maintain Purchase Orders':invoice?'PSA Air - Invoice Register - Finance':payment?'Bank Payment Register':'Maintain Work Order'
  const record=purchasing?'7413':invoice?'INV-1048':payment?'Payment':'20000531'
  const filename=purchasing?'7413.pdf':invoice?'INV-1048.pdf':payment?'Remittance.pdf':checklist?'HT-17-500hr.pdf':'Work order packet.pdf'
  const workPacket=maintenance&&!checklist
  const folderName=purchasing?'/PO/7413':invoice?'Invoice / INV-1048':payment?'Payment / Documents':'/PMT/8'
  return <div className="cd-app cd-docreg" data-shot-intro={id==='docreg-order'?!!s.entered:undefined} data-maintenance={maintenance||undefined} data-checklist={checklist||undefined} data-purchasing={purchasing||undefined} data-invoice={invoice||undefined}>
    <div className="cd-pronto"><ProntoTitle className="cd-titlebar" title={title}/><ProntoTabStrip className="cd-toolbar">{invoice?<><span>Find</span><span>Review</span><span>Invoice Details</span><span>View Invoice</span></>:maintenance?<><span>Find</span><span>Entry</span><span>Correct</span><span className="cd-wo-optional">Notes/Text</span><span data-target="print">Print</span><span className="cd-wo-optional">DocReg WO</span></>:<><span>Find</span><span>Entry</span><span>Header</span><span>Lines</span></>}<span data-target="open">{purchasing?'DocReg PO':invoice||payment?'Doc Register':'DocReg PMT'}</span></ProntoTabStrip></div>
    <div className="cd-body">{maintenance?<WorkOrder/>:invoice?<ProntoGrid className="cd-invoice-table" rowClass="cd-invoice-row" headClass="cd-invoice-head"
      columns={['Supplier','Invoice Number','Dept','Amount']}
      rows={[
        {key:record,target:'invoice-select',selected:s.phase>0,cells:['Northstar Equipment',record,'Mining','$2,850.00']},
        ...[['Northstar Equipment','INV-1047','Mining','$1,680.00'],['Summit Field Services','INV-1046','Mining','$3,120.00'],['Cedarline Supply','INV-1045','Maintenance','$940.00'],['Summit Field Services','INV-1044','Mining','$1,275.00']].map(cells=>({key:cells[1],cells})),
      ]}/>:<><div className="cd-heading"><div><small>{title}</small><div className="cd-title">{purchasing&&s.phase===0?'7412':record}</div></div></div>{purchasing?<PurchaseOrderTable selected={s.phase>0}/>:<Table rows={[["Payment","Supplier","Recorded"],["Invoice","Supplier A","Recorded"]]} selected="not-a-target"/>}</>}</div>
    <div className="cd-overlay" data-show={s.open||undefined}>
      <DocumentRegisterFolder layout="order" path={folderName} reference={purchasing?'3085:17320':invoice?'9249:129':payment?'9249:206':'3085:17323'}
        showBack={purchasing||maintenance} returnTarget={maintenance?'return':undefined}
        footer={(checklist||purchasing)&&<div className="cd-download-notice" data-show={s.phase===2||undefined} data-target={purchasing?'order-download':'maintenance-download'}><b>{filename}</b><span>Done</span></div>}>
        {purchasing?<><FileCard name={filename} target="detail" loading={s.phase===1.5}/><FileCard name="Quote.pdf"/></>:invoice?<FileCard name={filename} target="detail"/>:payment?<><FileCard name={filename} target="detail"/><FileCard name="Invoice.pdf"/><FileCard name="Purchase order.pdf"/><FileCard name="Approval history.pdf"/></>:<FileCard name={checklist?filename:'500-Hour Checklist.pdf'} target={checklist?'detail':undefined} loading={checklist?s.phase===1.5:undefined}/>}
      </DocumentRegisterFolder>
    </div>
    {payment||workPacket
      ? <PacketPreview payment={payment} open={s.detail} page={s.packetPage??1}/>
      : <DocumentPreview filename={filename} reference={purchasing?'9249:68':invoice?'9249:145':'3554:6515'}
          open={s.detail} pageLabel={checklist?'1 / 52':'1 / 1'}>{maintenance&&<div className="cd-page-thumbnails"><span>1</span><span>{checklist?'2':'PM'}</span></div>}<div className="cd-pdf-page">{checklist?<><div className="cd-pdf-heading"><b>MAINTENANCE GUIDE</b><strong>HT-17</strong></div><div className="cd-preview-rule"/><div className="cd-pdf-title">500-hour service</div><div className="cd-manual-columns"><section><b>Air filter</b><div className="cd-manual-drawing"><svg viewBox="0 0 80 55" aria-hidden="true"><rect x="12" y="10" width="56" height="35" rx="2"/><rect x="17" y="15" width="46" height="25"/><path d="M22 16v23m6-23v23m6-23v23m6-23v23m6-23v23m6-23v23m6-23v23"/></svg></div><div className="cd-manual-lines"/></section><section><b>Lubrication</b><div className="cd-manual-drawing"><svg viewBox="0 0 80 55" aria-hidden="true"><path d="M22 19h31l4 26H18l4-26Zm8 0v-6h14v6m9 4 9-4 3 3-8 7M32 36c0-3 4-7 4-7s4 4 4 7a4 4 0 1 1-8 0Z"/></svg></div><div className="cd-manual-lines"/></section></div></>:purchasing?<PurchaseOrderDocument/>:invoice?<InvoiceDocument/>:<>
            <div className="cd-pdf-heading"><b>{invoice?'INVOICE':payment?'REMITTANCE ADVICE':'WORK ORDER'}</b><strong>{invoice?'INV-1048':payment?'Payment':'20000531'}</strong></div>
            <div className="cd-preview-rule"/>
            <div className="cd-pdf-fields">{(purchasing?[["Warehouse","Main Warehouse"],["Order status","Completed"]]:invoice?[["Invoice","INV-1048"],["Document","Original invoice"]]:payment?[["Document","Remittance advice"],["Related records","Invoice · Purchase order"]]:[["Work order","20000531"],["Description","500-hour service"]]).map(([label,value])=><div key={label}><span>{label}</span><b>{value}</b></div>)}</div>
            <div className="cd-pdf-section">{invoice?'Invoice details':payment?'Supporting records':'Work details'}</div><div className="cd-preview-lines"/></>}
          </div>
        </DocumentPreview>}
  </div>
}
function Mobile({s}:{s:State}){return <div className="cd-mobile"><Phone width={280} frame="bezel"><div className="cd-mobile-screen"><div className="cd-mobile-browse" data-hidden={s.detail||undefined}><div className="cd-mobile-title">Document Register</div><label>Work order</label><div className="cd-input" data-target="record" data-cursor="ibeam">{s.record}<span className="cd-caret"/></div><button data-target="open" data-cursor="hand">Open</button><div className="cd-mobile-folder" data-show={s.open||undefined}><strong>WO / 123</strong><button data-target="detail" data-cursor="hand">Take picture</button></div></div><div className="cd-mobile-preview" data-show={s.detail||undefined}><div className="cd-mobile-image-icon"><ImageIcon size={22}/></div><div className="cd-mobile-photo-card"><strong>WO-123-photo.jpg</strong><span>JPG</span><div className="cd-mobile-image-icon cd-mobile-image-icon--large"><ImageIcon size={40}/></div></div><button>Upload</button></div></div></Phone></div>}
const labels:Record<ConstructionDocregScene,string>={'construction-budget':'Illustrative construction project structure and budget','construction-commitments':'Illustrative purchase commitments by work package','construction-costs':'Illustrative recorded project costs','construction-forecast':'Illustrative estimate at completion','construction-handover':'Illustrative asset handover review','docreg-purchasing':'Purchase order documents opened in Document Register','docreg-invoice':'Original invoice opened from an invoice record','docreg-payment':'Illustrative payment selected in Bank Payment Register and opened in Document Register','docreg-payment-concept':'Illustrative payment evidence concept','docreg-maintenance':'Illustrative work order and maintenance task print packet','docreg-maintenance-source':'PM task document opened from a work order','docreg-mobile':'Illustrative mobile work order photo capture','docreg-order':'Purchase order selection'}
export function ConstructionDocregStageshow({scene}:{scene:ConstructionDocregScene}){const report=scene.startsWith('construction-'),intro=report||scene==='docreg-order'; return <div role="img" aria-label={labels[scene]}><Stage<State> width={720} height={scene==='docreg-mobile'?620:report?(scene==='construction-handover'?500:520):470} compact={{below:600,width:358,height:scene==='docreg-mobile'?620:scene==='docreg-payment'?340:scene==='construction-budget'?510:scene==='construction-forecast'?625:report&&scene!=='construction-handover'?590:480}} initial={scene==='docreg-order'?{...initial,phase:1}:initial} poster={intro?{...initial,phase:scene==='docreg-order'?1:0,entered:true}:scene==='docreg-maintenance'?maintenancePoster:scene==='docreg-purchasing'||scene==='docreg-payment'||scene==='docreg-invoice'?{...poster,phase:1}:poster} script={intro?revealShot:scene==='docreg-mobile'?playMobile:scene==='docreg-maintenance'?playMaintenance:scene==='docreg-maintenance-source'?playMaintenanceSource:scene==='docreg-purchasing'?playPurchasing:scene==='docreg-invoice'?playInvoice:scene==='docreg-payment'?playPaymentFolder:playPaymentPack} play="once" cursor={intro?undefined:{at:scene==='docreg-payment'?'pay-select':scene==='docreg-invoice'?'invoice-select':'open',ripple:true,style:scene==='docreg-mobile'?'touch':undefined}} className="cd-stage" fidelity="realistic">{s=>scene==='docreg-mobile'?<Mobile s={s}/>:scene==='docreg-payment'?<PaymentFolder s={s}/>:scene.startsWith('construction-')?<Construction id={scene as ConstructionReportId|'construction-budget'|'construction-forecast'} s={s}/>:<DocReg id={scene} s={s}/>}</Stage></div>}
