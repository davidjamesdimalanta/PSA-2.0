import type { ReactNode } from 'react'
import { Stage } from '../kit/stage'
import { revealShot, ShotAmount, type ShotIntro } from './shot-motion'
import './cognos-shots.css'

import icon0 from './assets/cognos/Chart.svg?url'
import icon1 from './assets/cognos/ChevronIcon.svg?url'
import icon2 from './assets/cognos/Edit.svg?url'
import icon3 from './assets/cognos/Folder.svg?url'
import icon4 from './assets/cognos/FolderIcon.svg?url'
import icon5 from './assets/cognos/Home.svg?url'
import icon6 from './assets/cognos/Menu.svg?url'
import icon7 from './assets/cognos/Refresh.svg?url'
import icon8 from './assets/cognos/ReportIcon.svg?url'
import icon9 from './assets/cognos/ReportMenu.svg?url'
import icon10 from './assets/cognos/Run.svg?url'
import icon11 from './assets/cognos/Save.svg?url'
import icon12 from './assets/cognos/Search.svg?url'
import icon13 from './assets/cognos/SearchIcon.svg?url'
const icons: Record<string, string> = {
  './assets/cognos/Chart.svg?url': icon0,
  './assets/cognos/ChevronIcon.svg?url': icon1,
  './assets/cognos/Edit.svg?url': icon2,
  './assets/cognos/Folder.svg?url': icon3,
  './assets/cognos/FolderIcon.svg?url': icon4,
  './assets/cognos/Home.svg?url': icon5,
  './assets/cognos/Menu.svg?url': icon6,
  './assets/cognos/Refresh.svg?url': icon7,
  './assets/cognos/ReportIcon.svg?url': icon8,
  './assets/cognos/ReportMenu.svg?url': icon9,
  './assets/cognos/Run.svg?url': icon10,
  './assets/cognos/Save.svg?url': icon11,
  './assets/cognos/Search.svg?url': icon12,
  './assets/cognos/SearchIcon.svg?url': icon13,
}
function Icon({name}:{name:string}) {
  return <img src={icons[`./assets/cognos/${name}.svg`]} alt="" />
}

const mine = ['MineOps Consolidated','MineOps: Departmental: Mining','MineOps: Mining by Cost Center']
const vendors = ['Procurement and Vendor Dashboard']
const warehouse = ['Inventory Valuation','Warehousing and Inventory']
const payables = ['Suppliers Aged Trial Balance','Accounts Payable and Suppliers']
const reports = {
  mineops: { title:'PSA MineOps: Consolidated', group:'General Ledger', nav:mine, current:0, program:'ZPGL X010' },
  departmental: { title:'PSA MineOps: Departmental: Mining', group:'General Ledger', nav:mine, current:1, program:'ZPGL X010' },
  variance: { title:'PSA MineOps: Mining Costs by Cost Center', group:'General Ledger', nav:mine, current:2, program:'ZPGL X010' },
  maintenance: { title:'Maintenance Management', group:'Maintenance', nav:['Maintenance Management'], current:0, program:'ZPPL X010' },
  procurement: { title:vendors[0], group:'Purchase Orders', nav:vendors, current:0, program:'ZPPO X010' },
  warehousing: { title:warehouse[1], group:'Inventory', nav:warehouse, current:1, program:'ZPIN X010' },
  ap: { title:payables[1], group:'Accounts Payable', nav:payables, current:1, program:'ZPAP X010' },
  'inventory-valuation': { title:'INV04 - Valuation', group:'Inventory', nav:warehouse, current:0, program:'ZPIN X010' },
  'supplier-ageing': { title:'AP02 - Aged Trial Balance', group:'Accounts Payable', nav:payables, current:0, program:'ZPAP X010' },
}
type ReportId = keyof typeof reports
export type NewCognosShot = 'departmental' | 'variance' | 'procurement' | 'warehousing' | 'supplier-ageing'

export function CognosShell({id,children,entered}:{id:ReportId;children:ReactNode;entered?:boolean}) {
  const report=reports[id]
  return <div className="cs-window" data-shot-intro={entered}>
    <div className="cs-frame">
      <aside className="cs-sidebar">
        <div className="cs-category"><Icon name="FolderIcon"/>{report.group}<Icon name="ChevronIcon"/></div>
        <strong>PSA Data Cognos Reports</strong>
        {report.nav.map((entry,i)=><div className="cs-nav" data-current={i===report.current||undefined} key={entry}><Icon name="ReportIcon"/>{entry}</div>)}
        <div className="cs-program"><Icon name="SearchIcon"/>{report.program}</div>
      </aside>
      <div className="cs-main">
        <div className="cs-toolbar">
          <div className="cs-actions">{['Menu','Save','Edit','Run','Refresh'].map(name=><Icon key={name} name={name}/>)}<span>psd in Mining Solaris Limited (IFRS)</span></div>
          <span>{report.title}</span><Icon name="ReportMenu"/>
        </div>
        <div className="cs-workspace">
          <div className="cs-rail">{['Home','Search','Folder','Chart'].map(name=><Icon key={name} name={name}/>)}</div>
          <div className="cs-report">{children}</div>
        </div>
      </div>
    </div>
  </div>
}

function Kpis({items,entered}:{items:[string,string][];entered:boolean}) {
  return <div className="cs-kpis">{items.map(([label,value])=><div className="cs-kpi" key={label}><span>{label}</span><strong data-favorable={label==='Favourable Cost Variance'||label==='High-Risk Vendor Spend'||undefined}><ShotAmount value={value} entered={entered}/></strong></div>)}</div>
}
function ReportTable({columns,rows,total=false,show=[],name}:{columns:string[];rows:string[][];total?:boolean;show?:number[];name?:string}) {
  return <table className="cs-table" aria-label={name}><thead><tr>{columns.map((column,i)=><th key={column} data-wide-only={show.length>0&&!show.includes(i)||undefined}>{column}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={row[0]} data-total={total&&i===rows.length-1||undefined}>{row.map((cell,j)=><td key={j} data-wide-only={show.length>0&&!show.includes(j)||undefined}>{cell}</td>)}</tr>)}</tbody>
  </table>
}
const departments=[
 ['Management','1,214,920','1,300,000','85,080'],
 ['Drill & Blast','4,895,400','4,600,000','(295,400)'],
 ['Load, Haul & Ancillary','12,486,900','12,900,000','413,100'],
 ['Dewatering','645,800','700,000','54,200'],
 ['Maintenance','7,560,300','7,800,000','239,700'],
 ['Technical Services','4,776,454','4,820,141','43,687'],
 ['Total Mining Costs','31,579,774','32,120,141','540,367'],
]
function Departmental({entered}:{entered:boolean}) {
  return <>
    <div className="cs-section-title">Departmental Performance · Mining</div>
    <Kpis entered={entered} items={ [['Actual Mining Costs','31.58M'],['Budget Mining Costs','32.12M'],['Favourable Cost Variance','540.37K'],['Demo Tonnes Moved','13.8M t']] }/>
    <ReportTable columns={['Department','Actual','Budget','Favourable / (Adverse)']} rows={departments} total/>
    <ReportTable columns={['Operating Measure','Actual','Budget','Unit']} rows={ [['Tonnes Moved','13,800,000','14,200,000','tonnes'],['Mining Unit Cost','2.29','2.26','local currency / tonne']] }/>
  </>
}
const centers=[
 ['Open Pit Operations O/H',-203555,'6,293,415','6,089,860'],
 ['Open Pit Maintenance O/H',-412087,'3,410,964','2,998,877'],
 ['Open Pit Drilling',157764,'1,535,744','1,693,508'],
 ['Open Pit Blasting',234832,'2,181,597','2,416,429'],
 ['Open Pit Loading',83216,'2,055,823','2,139,039'],
 ['Open Pit Hauling',53048,'3,160,662','3,213,710'],
] as const
const quarter=[
 ['17,962,561','18,050,790','88,229'],['9,539,702','8,823,642','-716,060'],
 ['4,798,280','4,887,995','89,715'],['6,817,185','7,385,262','568,077'],
 ['6,423,217','6,603,821','180,604'],['9,903,153','9,382,338','-520,815'],
]
const year=[
 ['35,201,603','35,165,870','-35,733'],['18,597,296','17,414,673','-1,182,624'],
 ['9,618,605','9,699,092','80,487'],['13,664,765','14,648,538','983,773'],
 ['12,875,944','13,114,686','238,742'],['19,865,032','18,899,658','-965,374'],
]
const number = new Intl.NumberFormat('en-US')
function Variance() {
  let running=0
  return <>
    <strong className="cs-chart-title">Mining Costs by Cost Center: Variances MTD</strong>
    <div className="cs-waterfall" aria-label="Monthly mining costs variance waterfall">
      {centers.map(([label,delta],i)=>{
        const previous=running
        running+=delta
        return <div className="cs-waterfall-column" key={label}>
          <div className="cs-waterfall-track"><div className="cs-variance-bar" data-adverse={delta<0||undefined} style={{top:`${(100000-Math.max(previous,running))/8000}%`,height:`${Math.abs(delta)/8000}%`}}><i data-chart-grow={delta<0?"down":"y"}/><span data-chart-label>{number.format(delta)}</span></div></div>
          <span>{i+1}</span>
        </div>
      })}
    </div>
    <div className="cs-variance-table">
      <ReportTable columns={['Cost Center','MTD Actual','MTD Budget','Variance','QTD Actual','QTD Budget','QTD Variance','YTD Actual','YTD Budget','YTD Variance']}
        rows={centers.map(([label,delta,actual,budget],i)=>[`${i+1}. ${label}`,actual,budget,number.format(delta),...quarter[i],...year[i]])}
        show={[0,1,2,3]}/>
    </div>
  </>
}
function DashboardNav({filters,tabs}:{filters:string[];tabs:string[]}) {
  return <><div className="cs-filters">{filters.map(filter=><span key={filter}>{filter}<Icon name="ChevronIcon"/></span>)}</div><div className="cs-tabs">{tabs.map(tab=><span key={tab}>{tab}</span>)}</div></>
}
function Bars({title,rows,max}:{title:string;rows:[string,string,number][];max:number}) {
  return <section className="cs-chart">
    <strong>{title}</strong>
    {rows.map(([label,value,amount])=><div className="cs-bar-row" key={label}><span>{label}</span><div><i data-chart-grow="x" style={{width:`${amount/max*100}%`}}/></div><span>{value}</span></div>)}
  </section>
}
function Procurement({entered}:{entered:boolean}) {
  return <>
    <DashboardNav filters={['Vendor Name','Vendor Category','Vendor Country']} tabs={['Executive Summary','Vendor Spend Profile','Vendor Delivery Performance','Vendor Compliance Risk']}/>
    <Kpis entered={entered} items={ [['Total Vendor Spend','4.32B'],['Total Active Vendors','433'],['Total PO Lines','15.5K'],['Received PO Lines','12.4K'],['Late Deliveries','2.12K'],['High-Risk Vendor Spend','438M'],['Single Source Spend','1.31B'],['High-Risk Single Source Spend','136M']] }/>
    <div className="cs-charts">
      <Bars title="Top Vendors by Spend" rows={ [['Exxon Mobil','443.8M',443.8],['Chevron','408.1M',408.1],['World Fuel Services','324.4M',324.4],['DuPont de Nemours','277.8M',277.8]] } max={450}/>
      <section className="cs-chart"><strong>Spend by Vendor Risk Rating</strong><div className="cs-risk"><div className="cs-pie" data-chart-sweep/><div><span>High 10.1%</span><span>Medium 36.6%</span><span>Low 53.3%</span></div></div></section>
    </div>
  </>
}
function Warehousing({entered}:{entered:boolean}) {
  return <>
    <DashboardNav filters={['Main Warehouse','Selected Item Sample','Demo Periods P1–P6']} tabs={['Executive Summary','Stock Exposure','Warehouse Activity']}/>
    <Kpis entered={entered} items={ [['Selected Stock Value','4,711.80'],['Selected Items','12'],['Units On Hand','111'],['Demo Backorders','9']] }/>
    <div className="cs-charts">
      <Bars title="Selected Stock by On-Hand Value" rows={ [['Bomber XL','868.92',868.92],['Bomber 3xl','740.96',740.96],['Coverall 4XLT','565.25',565.25],['Bomber 2xl','554.38',554.38],['Bomber 4xl','554.38',554.38]] } max={1000}/>
      <section className="cs-chart"><strong>Warehouse Picking Activity</strong><svg viewBox="0 0 300 105" role="img" aria-label="Picking activity for demo periods P1 to P6"><path d="M10 20H290M10 55H290M10 90H290" stroke="#d9dbdf"/><polyline pathLength="1" data-chart-line points="10,53 66,47 122,51 178,39 234,35 290,37" fill="none" stroke="#90b0e5" strokeWidth="2"/>{[[10,53],[66,47],[122,51],[178,39],[234,35],[290,37]].map(([x,y])=><circle data-chart-label key={x} cx={x} cy={y} r="3" fill="#90b0e5"/>)}</svg><div className="cs-periods">{[1,2,3,4,5,6].map(p=><span key={p}>P{p}</span>)}</div></section>
    </div>
  </>
}
const supplierRows=[
 ['X0001CAD','Caterpillar Canada','666.67','0.00','0.00','0.00','0.00','0.00','666.67'],
 ['X0001USD','Caterpillar USA','0.00','-189,073.42','-535,720.20','0.00','0.00','-295,466.22','-1,020,259.84'],
 ['X0001USDP','Caterpillar USA Prepayments','0.00','0.00','0.00','0.00','0.00','20,000.00','20,000.00'],
 ['X0002USD','H-E Parts International','0.00','-10,957.32','-6,135.39','-14,304.59','0.00','0.00','-31,397.30'],
 ['X0003USD','TNT Freight Services','0.00','-10,795.24','-25,289.58','0.00','0.00','0.00','-36,084.82'],
 ['X0004USD','New York Life Insurance','0.00','-363,408.95','-437,510.94','-462,099.51','0.00','0.00','-1,263,019.40'],
 ['X0005USD','Devon Energy','0.00','-360,009.95','-413,750.75','0.00','0.00','0.00','-773,760.65'],
 ['X0006USD','Microsoft','0.00','-8,475.75','-8,747.59','0.00','0.00','0.00','-17,223.48'],
]
function SupplierAgeing() {
  const ages=['Future','Current','30 Days','60 Days','90 Days','120 Days +','Amount']
  return <>
    <div className="cs-core-heading"><b>PRONTO BI</b><div><strong>AP02 - Aged Trial Balance</strong><span>Mining Solaris Limited (IFRS)</span></div></div>
    <div className="cs-filters">{[['Period Selection','Current AP Period / Year'],['Display by','Supplier Code'],['Age Report by','Invoice Date'],['Balance Selection','All Balances'],['Summary or Detail','Summary']].map(([label,value])=><label key={label}>{label}<span>{value}<Icon name="ChevronIcon"/></span></label>)}</div>
    <ReportTable name="Ageing totals" columns={['',...ages]} rows={ [['Overall - Total','666.67','-15,926,323.44','-19,373,347.48','-1,007,985.11','-20,747.80','-289,281.64','-36,617,018.80'],['Count of Suppliers','','','','','','','504']] } show={[0,2,3,7]}/>
    <ReportTable name="Supplier balances" columns={['Supplier Code','Supplier Name',...ages]} rows={supplierRows} show={[1,3,4,8]}/>
  </>
}
const content = {departmental:Departmental,variance:Variance,procurement:Procurement,warehousing:Warehousing,'supplier-ageing':SupplierAgeing}
export function CognosMasterShot({id}:{id:NewCognosShot}) {
  const Report=content[id]
  return <Stage<ShotIntro> width={820} height={id==='supplier-ageing'?580:525} compact={{below:620,width:358,height:id==='procurement'?680:id==='warehousing'?592:id==='supplier-ageing'?610:560}}
    initial={{entered:false}} poster={{entered:true}} script={revealShot}
    play="once" className="cs-stage" fidelity="realistic">
    {state=><CognosShell id={id} entered={!!state.entered}><Report entered={!!state.entered}/></CognosShell>}
  </Stage>
}
