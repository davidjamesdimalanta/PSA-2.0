import { Stage } from '../kit/stage'
import type { Act } from '../kit/act'
import { CognosShell } from './cognos-shots'
import { ProntoChrome, ProntoGrid, ProntoField, ProntoTabStrip, type GridRow } from './pronto-chrome'
import { Roll } from '../kit/motion/Roll'
import { revealShot, ShotAmount, type ShotIntro } from './shot-motion'
import './p2-drafts.css'

/** Prototype-based first drafts. Sample values are illustrative; interactions are not product-verified. */
export type P2DraftId = 'gl' | 'gl-account' | 'work-request' | 'rotable-inventory' | 'rotable-history' | 'rotable-changes' | 'tekton-afe' | 'tekton-stock' | 'tekton-contract' | 'tekton-supplier' | 'mineops' | 'maintenance' | 'ap' | 'inventory-valuation'
type State = ShotIntro & { focus: boolean; typed: string; inventoryMenu: boolean; inventorySummary: boolean }
const initial: State = { focus: false, typed: '', inventoryMenu:false, inventorySummary:false }

async function chooseInventoryView(a: Act<State>) {
  await a.wait(800)
  a.mark('report-prompt')
  await a.enter({at:'inventory-prompt',x:.7,y:.5}, {duration:700})
  await a.click({at:'inventory-prompt',x:.7,y:.5})
  await a.set({inventoryMenu:true})
  await a.wait(650)
  a.mark('summary-option')
  await a.move({at:'inventory-summary',x:.85,y:.5}, {duration:550})
  await a.set({focus:true})
  await a.wait(250)
  await a.click({at:'inventory-summary',x:.85,y:.5})
  await a.set({inventoryMenu:false,inventorySummary:true})
  await a.wait(140); await a.set({focus:false})
  await a.move({at:'inventory-apply',x:.86,y:.72}, {duration:500})
  await a.wait(2300)
}
function fill(value: string) { return async (a: Act<State>) => {
  await a.wait(800)
  a.mark('field')
  await a.enter({at:'focus',x:.98,y:.5}, { duration: 700 })
  await a.click({at:'focus',x:.98,y:.5})
  await a.set({ focus: true })
  await a.type('typed', value, { interval: 65 })
  await a.wait(2400)
} }
const titles: Record<P2DraftId, string> = {
  gl:'Open pit mining', 'gl-account':'OP Eng · On-Costs & Benefits', 'work-request':'Approve Work Requests', 'rotable-inventory':'Engine: Caterpillar 777F · C32 ACERT', 'rotable-history':'Component Serial History for: CAT-017-5845', 'rotable-changes':'Component Change History for: HT01-ENG',
  'tekton-afe':'AFE Project Submission', 'tekton-stock':'Collect Stock Item Approval info', 'tekton-contract':'Collect Contract Information', 'tekton-supplier':'Collect Supplier Onboarding info',
  mineops:'PSA MineOps: Consolidated', maintenance:'Maintenance Management', ap:'Accounts Payable and Suppliers', 'inventory-valuation':'Inventory Valuation'
}
const tektonFields: Record<string, [string,string][]> = {
  'tekton-afe':[['Project Name *',''],['Location *','Select...'],['Cost Estimate *','CA$'],['Approved Budget Value','CA$'],['Is this a supplemental AFE? *','○ Yes     ○ No'],['Is it budgeted? *','○ Yes     ○ No'],['Submission Date','MM / DD / YYYY'],['Project Scheduled Start Date','MM / DD / YYYY'],['Project Scheduled End Date','MM / DD / YYYY'],['Capital Classification','Select...'],['Project Description/Objective/Scope','']],
  'tekton-stock':[['Deparment Requesting *',''],['Stock Code',''],['Reason for Request *',''],['Description *',''],['Critical *','○ Yes     ○ No'],['Rotable *','○ Yes     ○ No'],['APN',''],['Condition Code','Select...'],['ABC Class','Select...'],['Reorder Policy','Select...'],['Minimum Stock Level',''],['Maximum Stock Level','']],
  'tekton-contract':[['Contract Number *',''],['Contract Supplier *','Select...'],['Currency *','Select...'],['Contract Description *',''],['Contract Start Date','MM / DD / YYYY'],['Contract End Date','MM / DD / YYYY'],['Contract Value',''],['Contract Contact',''],['Contact Email',''],['Contact Phone','+1'],['Insurance Start Date','MM / DD / YYYY'],['Insurance End Date','MM / DD / YYYY']],
  'tekton-supplier':[['Company’s Full name *',''],['DBA/Trading Name',''],['Address *',''],['City *',''],['Country *',''],['Contact Title *',''],['Contact Name',''],['Contact Email Address *',''],['Contact Phone Number','+1'],['Company Website',''],['Company Type','Select...'],['Business Registration Number/Tax ID','']]
}
function Table({head,rows,tone}:{head:string[];rows:string[][];tone?:GridRow['tone']}) {
  return <ProntoGrid className="p2-table" rowClass="p2-tr" headClass="p2-th" columns={head}
    columnWidths={`repeat(${head.length}, minmax(0, 1fr))`}
    rows={rows.map((cells,i)=>({key:i,cells,tone}))}/>
}
function Data({label,value,detail,entered}:{label:string;value:string;detail?:string;entered?:boolean}) {
  return <div className="p2-data"><span>{label}</span><strong>{entered===undefined?value:<ShotAmount value={value} entered={entered}/>}</strong>{detail&&<small>{detail}</small>}</div>
}
function Form({id,s}:{id:P2DraftId;s:State}) {
 const fields=tektonFields[id]
 return <div className="p2-form"><div className="p2-form-grid">{fields.map(([label,placeholder],i)=><div className="p2-field" key={label} data-figma-master="5334:31889"><span>{label}</span><div className="p2-input" data-target={i===0?'focus':undefined} data-cursor={i===0?'ibeam':undefined} data-focus={i===0&&s.focus||undefined}>{i===0?<><span className="p2-form-value">{s.typed}</span><span className="p2-form-caret" aria-hidden="true"/></>:placeholder}</div></div>)}</div><div className="p2-actions"><span>Cancel</span><span>Submit</span></div></div>
}
// Values and proportions are from the labelled Figma demo chart layers.
const workType = [
  {period:'P1', planned:620000, unplanned:390000}, {period:'P2', planned:710000, unplanned:410000},
  {period:'P3', planned:850000, unplanned:510000}, {period:'P4', planned:780000, unplanned:520000},
  {period:'P5', planned:880000, unplanned:560000}, {period:'P6', planned:760300, unplanned:570000},
]
const assets: [string,number][] = [['Haul Truck 01',142],['Excavator 02',118],['Crusher 01',96],['Drill 01',75],['Loader 03',61]]
const ageing: [string,string,number][] = [['Current','-15.93M',15926323.44],['30 Days','-19.37M',19373347.48],['60 Days','-1.01M',1007985.11],['90 Days','-0.02M',20747.8],['120 Days +','-0.29M',289281.64]]
const suppliers: [string,string,number][] = [['New York Life','-1.26M',1263019.4],['Caterpillar USA','-1.02M',1020259.84],['Devon Energy','-0.77M',773760.65],['TNT Freight','-0.04M',36084.82]]
function HorizontalChart({title,rows,scale,alignEnd=false}:{title:string;rows:[string,string,number][];scale:number;alignEnd?:boolean}) {
 return <div className="p2-report-chart"><div className="p2-chart-heading">{title}</div><div className="p2-chart-rows">{rows.map(([label,value,amount])=><div className="p2-chart-row" key={label}><span className="p2-chart-label">{label}</span><span className={'p2-chart-track '+(alignEnd?'p2-chart-track--negative':'')}><span data-chart-grow={alignEnd?"negative-x":"x"} style={{width:`${Math.abs(amount)/scale*100}%`}}/></span><span className="p2-chart-value">{value}</span></div>)}</div></div>
}
function MaintenanceDashboard({s}:{s:State}) {return <>
 <div className="p2-filters"><span>All Equipment Classes ▾</span><span>All Work Types ▾</span></div>
 <div className="p2-metrics p2-report-metrics"><Data label="Maintenance Spend" value="7.56M" entered={!!s.entered}/><Data label="Selected Asset Downtime" value="492 h" entered={!!s.entered}/><Data label="Planned Work Share" value="60.8%" entered={!!s.entered}/><Data label="Unplanned Spend" value="2.96M" entered={!!s.entered}/></div>
 <div className="p2-report-charts"><div className="p2-report-chart"><div className="p2-chart-heading">Maintenance Spend by Work Type</div><div className="p2-chart-legend"><span><i/> Planned</span><span><i/> Unplanned</span></div><div className="p2-stacked-bars">{workType.map(p=>{const total=p.planned+p.unplanned;return <div key={p.period} className="p2-stacked-column"><span className="p2-stacked-total">{(total/1000000).toFixed(2)}M</span><div className="p2-stacked-track" data-chart-grow="y"><div className="p2-stacked-unplanned" style={{height:`${p.unplanned/1440000*100}%`}}/><div className="p2-stacked-planned" style={{height:`${p.planned/1440000*100}%`}}/></div><span>{p.period}</span></div>})}</div></div>
 <HorizontalChart title="Asset Downtime" rows={assets.map(([name,h])=>[name,`${h} h`,h])} scale={160}/></div>
 </>}
function PayablesDashboard({s}:{s:State}) {return <>
 <div className="p2-filters"><span>All Suppliers ▾</span><span>Current AP Period / Year ▾</span><span>All Balances ▾</span></div>
 <div className="p2-metrics p2-report-metrics"><Data label="Open Balance" value="-36.62M" entered={!!s.entered}/><Data label="Current Balance" value="-15.93M" entered={!!s.entered}/><Data label="30-Day Balance" value="-19.37M" entered={!!s.entered}/><Data label="Supplier Count" value="504" entered={!!s.entered}/></div>
 <div className="p2-report-charts"><HorizontalChart title="Supplier Ageing Profile" rows={ageing} scale={20000000} alignEnd/><HorizontalChart title="Selected Supplier Balances" rows={suppliers} scale={1400000} alignEnd/></div>
 </>}
// The Figma report omits the numeric column headings. Values here retain only
// its first visible numeric column; no period or comparison is inferred.
function MineOpsReport() {
 const revenue:[string,string][]=[['Gold Sales','100,478,686'],['Silver Sales','7,117,334'],['Revenue','107,596,020']]
 const costs:[string,string][]=[['Open Cut Mining','31,579,774'],['Processing','15,043,247'],['Site G&A','1,936,882'],['Total Direct Costs','48,559,903']]
 const row=([label,value]:[string,string],total=false)=><div className={'p2-mineops-row'+(total?' is-total':'')} key={label} data-shot-row><span>{label}</span><span>{value}</span></div>
 return <div className="p2-mineops-report">
  <div className="p2-mineops-section"><div className="p2-mineops-section-title">Financials</div><div className="p2-mineops-category">Revenue</div>{revenue.map((r,i)=>row(r,i===revenue.length-1))}</div>
  <div className="p2-mineops-section"><div className="p2-mineops-section-title">Operating Costs</div><div className="p2-mineops-category">Direct Costs</div>{costs.map((r,i)=>row(r,i===costs.length-1))}</div>
  <div className="p2-mineops-margin">{row(['Total Other Operating Expenses','15,811'],true)}{row(['Total Cash Costs of Sales','48,575,713'],true)}{row(['Cash Operating Margin','59,020,307'],true)}</div>
 </div>
}
function InventoryReport({s}:{s:State}) {
 const rows=[['10236',"Whip 10′ HD fibreglass",'4','37.11'],['10253','Squeegee 8″ rubber','10','52.20'],['10254','Broom whisk 10″','10','99.01'],['10255','Coverall yellow/blue','5','380.00'],['10256','Coverall blue','7','565.25'],['10257','Jacket bomber medium','5','288.50']]
 return <div className="p2-inventory-report">
  <div className="p2-inventory-heading"><strong>PRONTO BI</strong><div><b>INV04 - Valuation Detailed by Warehouse</b><span>Mining Solaris Limited (IFRS)</span></div></div>
  <div className="p2-inventory-prompts"><div className="p2-inventory-prompt"><span>Group &amp; Sort By</span><div>Warehouse <i>⌄</i></div></div><div className="p2-inventory-prompt p2-inventory-view"><span>Detailed or Summary</span><div data-target="inventory-prompt"><Roll variant="fade" align="start">{s.inventorySummary?'Summary':'Detailed'}</Roll><i>⌄</i></div><div className="p2-inventory-menu" data-open={s.inventoryMenu||undefined}><span>Detailed</span><span data-target="inventory-summary" data-hover={s.focus||undefined}>Summary</span></div></div><div className="p2-inventory-prompt p2-inventory-values"><span>Show $ Values</span><div>Yes <i>⌄</i></div></div><button className="p2-inventory-apply" data-target="inventory-apply">Apply</button></div>
  <div className="p2-inventory-group">HM01 · Main Warehouse</div><div className="p2-inventory-table"><div className="p2-inventory-row p2-inventory-header"><span>Item Code</span><span>Description</span><span>Qty On Hand</span><span>On Hand Value</span></div>{rows.map(row=><div className="p2-inventory-row" key={row[0]}>{row.map((v,i)=><span key={i}>{v}</span>)}</div>)}</div>
 </div>
}
function Content({id,s}:{id:P2DraftId;s:State}) {
 if(id.startsWith('tekton-')) return <Form id={id} s={s}/>
 if(id==='gl') return <><div className="p2-metrics"><Data label="MTD actual" value="$7.37m" detail="Budget $4.97m" entered={!!s.entered}/><Data label="MTD above budget" value="+$2.40m" entered={!!s.entered}/><Data label="YTD actual" value="$51.97m" detail="Budget $34.80m" entered={!!s.entered}/></div><Table tone="over-budget" head={['Department','MTD actual','MTD budget','Over budget','YTD actual','YTD budget']} rows={[["Management",'$261,751','$195,628','+$66,123','$1.88m','$1.37m'],['Drill & Blast','$1,463,346','$671,581','+$791,765','$8.19m','$4.70m'],['Load/Haul & Ancillary','$2,642,155','$1,858,819','+$783,336','$21.97m','$13.01m'],['Dewatering','$190,028','$153,389','+$36,639','$1.32m','$1.07m'],['Maintenance','$1,835,697','$1,364,098','+$471,599','$11.92m','$9.55m'],['Technical Services','$974,563','$728,050','+$246,513','$6.70m','$5.10m']]}/></>
 if(id==='gl-account') return <><div className="p2-metrics"><Data label="Opening balance" value="1,001,956.54" entered={!!s.entered}/><Data label="August movement" value="135,080.53" entered={!!s.entered}/><Data label="Closing balance" value="1,137,037.07" entered={!!s.entered}/></div><div className="p2-noteheading">Monthly movements</div><Table head={['Period','Movement','YTD balance']} rows={[["June",'137,047.72','858,351.51'],['July','143,605.03','1,001,956.54'],['August','135,080.53','1,137,037.07']]}/></>
 if(id==='work-request') return <><div className="p2-context"><span>Next Action By:</span><strong>SFT - Safety / Pre Start Incidents</strong></div><Table head={['W/Req #','Plant Item','Required Date','Description','Priority']} rows={[["20002530",'V001','08-MAY-2025','Engine Light is on','3'],['20002534','V032','21-APR-2026','Windshield wipers in good condition','3'],['20002535','V001','22-APR-2026','Engine oil level check','3'],['20002608','V001','08-MAY-2025','Inspect engine warning light','3']]}/></>
 if(id==='rotable-inventory') return <><ProntoTabStrip className="p2-tabs"><span className="is-current">Inventory</span><span>Prices</span><span>History</span><span>Purchase Orders</span><span>Work orders</span><span>Serials</span></ProntoTabStrip><div className="p2-record" data-shot-row><div><ProntoField label="Item code" value="60000"/><ProntoField label="Description" value="Engine: Caterpillar; 777F; C32"/></div><div><h4>Standard attributes</h4><ProntoField label="Condition" value="Rotable"/><Data label="Traceability" value="Y - Serial Tracked"/><Data label="Category" value="900 - Mine Maintenance"/><Data label="Group" value="5830 - Engines"/></div></div></>
 if(id==='rotable-history') return <ProntoGrid className="p2-table p2-serial-grid" rowClass="p2-tr" headClass="p2-th"
   columns={['Action','Work Order','Work Order Description','Date','Meter']}
   columnWidths=".8fr 1fr 1.8fr 1.05fr .9fr"
   rows={[
    {key:'Fitted',cells:['Fitted','20000531','Component Change out','18-AUG-2021','11070.00']},
    {key:'Replaced',cells:['Replaced','20000534','Component Changeout test','19-AUG-2021','11080.00']},
   ]}/>
 if(id==='rotable-changes') return <><div className="p2-context"><span>Component</span><strong>HT01-ENG</strong></div><ProntoGrid className="p2-table" rowClass="p2-tr" headClass="p2-th"
    columns={['Work Order','Description','Date']}
    rows={[[ '20000531','Component Change out','18-AUG-2021'],['20000533','Change Engine component','19-AUG-2021'],['20000534','Component Changeout test','20-AUG-2021']]
      .map(cells=>({key:cells[0],cells}))}/></>
 if(id==='mineops') return <MineOpsReport/>
 if(id==='maintenance') return <MaintenanceDashboard s={s}/>
 if(id==='ap') return <PayablesDashboard s={s}/>
 return <><div className="p2-filters"><span>Group & Sort By: Warehouse</span><span>Detailed or Summary: Detailed</span><span>Show $ Values: Yes</span></div><div className="p2-noteheading">HM01 · Main Warehouse</div><Table head={['Item Code','Description','Qty On Hand','On Hand Value']} rows={[["10236","Whip 10' HD fibreglass",'4','37.11'],['10253','Squeegee 8" rubber window wash','10','52.20'],['10254','Broom Whisk corn fiber 10"','10','99.01'],['10255','Coverall Yellow/Blue 3XLT','5','380.00']]}/></>
}
export function P2Draft({id}:{id:P2DraftId}) {
 const isForm=id.startsWith('tekton-')
 const isDashboard=id==='maintenance'||id==='ap'||id==='mineops'
 const isInventory=id==='inventory-valuation'
 const isReviewList=id==='gl'||id==='gl-account'||id==='work-request'
 const formValue: Partial<Record<P2DraftId,string>> = {'tekton-afe':'Mine operations','tekton-stock':'Maintenance','tekton-contract':'CN-1042','tekton-supplier':'North Ridge Supplies'}
 const value=formValue[id]||''
 const isRotableHistory=id==='rotable-history'||id==='rotable-changes'
 const intro = !isForm && !isInventory
 return <Stage<State> width={720} height={id==='rotable-history'?265:id==='rotable-changes'?295:id==='gl'?440:id==='gl-account'?414:isReviewList?360:id==='mineops'?420:460} compact={{below:600,width:358,height:id==='rotable-history'?265:id==='rotable-changes'?295:id==='gl'?430:id==='gl-account'?410:isReviewList?360:id==='mineops'?475:isDashboard?520:460}} initial={initial} poster={{focus:isForm,entered:intro,typed:value,inventoryMenu:false,inventorySummary:isInventory}} script={intro?revealShot:isInventory?chooseInventoryView:fill(value)} play="once" cursor={intro?undefined:{at:{x:690,y:420}}} fidelity="realistic" className={`p2-stage p2-${id}`}>{(s,_rect,layout)=><div data-id={id} data-shot-intro={intro?!!s.entered:undefined} className={'p2-window '+(isForm?'p2-window--tekton':'')}>
   {id==='maintenance'||id==='ap'||id==='mineops'||id==='inventory-valuation'?<CognosShell id={id}>{isInventory?<InventoryReport s={s}/>:<Content id={id} s={s}/>}</CognosShell>:<>
   {isForm?<div className="p2-form-title"><span className="p2-tekton-icon" aria-hidden="true">W</span>{titles[id]}</div>:<ProntoChrome title={layout==='compact'&&id==='rotable-inventory'?'Engine: Caterpillar 777F':layout==='compact'&&id==='rotable-history'?'Component Serial History':layout==='compact'&&id==='rotable-changes'?'Component Change History':titles[id]} tabs={id==='rotable-history'?['Find','Work Order']:isRotableHistory?[]:id==='work-request'?['Find','Work Request']:id==='gl'?[]:id==='gl-account'?['Account enquiry','Transactions','YTD','Variance','Budgets','Audit']:['Find','Details']} activeTab={id==='work-request'?'Work Request':undefined}/>}
   <div className="p2-body"><Content id={id} s={s}/></div>
   </>}
 </div>}</Stage>
}
