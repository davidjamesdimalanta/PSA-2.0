import { Stage } from '../kit/stage'
import type { Act } from '../kit/act'
import {ProntoChrome, ProntoDialogTitle, ProntoField, ProntoGrid, ProntoTitle, ProntoTabStrip} from './pronto-chrome'
import { Roll } from '../kit/motion/Roll'
import { Search, Settings } from 'lucide-react'
import { revealShot, type ShotIntro } from './shot-motion'
import './upload-drafts.css'

type State = { step: number; mapped: boolean; checked: boolean; reviewed?: boolean }
const initial: State = { step: 0, mapped: false, checked: false }
async function selectTemplate(a: Act<State>, templateOnly = false) {
  await a.wait(700)
  a.mark('template')
  await a.move({at:'template',x:.8,y:.5}); await a.click(); await a.set({step:1})
  if (templateOnly) return
  await a.wait(700)
  a.mark('mapping')
  await a.move({at:'mapping',x:.97,y:.85}); await a.click(); await a.set({mapped:true})
  await a.move({at:'mapping-rest',x:.97,y:.5},{duration:450}); await a.wait(700)
  a.mark('upload')
  await a.move({at:'create',x:.97,y:.85}); await a.click(); await a.set({step:2})
  await a.wait(1800)
}
async function uploadImport(a: Act<State>, part?: "file" | "preview" | "result") {
  if (!part || part === "file") {
    await a.wait(650)
    a.mark('browse')
    await a.move({at:'browse',x:.8,y:.5}); await a.click(); await a.set({step:3})
    await a.wait(600)
    await a.move({at:'local',x:.8,y:.5}); await a.click(); await a.set({step:4})
    await a.wait(700)
    a.mark('choose-file')
    await a.move({at:'file',x:.62,y:.5}); await a.click(); await a.set({step:4.25})
    await a.wait(100); await a.click(); await a.set({step:4.5})
    await a.wait(220); await a.set({step:5})
    await a.wait(220); await a.set({step:5.2})
    await a.wait(330)
  }
  if (part === 'file') return
  if (part !== 'result') {
    await a.move({at:'preview-check',x:.12,y:.5}); await a.click(); await a.set({checked:true})
    await a.wait(500)
    a.mark('preview')
    await a.move({at:'preview',x:.8,y:.5}); await a.click(); await a.set({step:6})
    await a.wait(550)
    a.mark('review-preview')
    await a.move({at:'preview-row',x:.97,y:.8},{duration:500}); await a.click(); await a.set({reviewed:true})
    await a.wait(450)
  }
  if (part === 'preview') return
  await a.wait(500)
  a.mark('proceed')
  await a.move({at:'proceed',x:.95,y:.5}); await a.click(); await a.set({step:6.25})
  await a.wait(220); await a.set({step:6.5}); await a.wait(750)
  await a.set({step:6.75}); await a.wait(650); await a.set({step:6.9}); await a.wait(160)
  await a.set({step:7}); await a.wait(2400)
}
async function uploadTask(a: Act<State>) {
  await a.wait(700)
  a.mark('shortcut')
  await a.move({at:'task',x:.85,y:.5}); await a.click(); await a.set({step:1})
  await a.wait(300); a.mark('task-browse'); await a.move({at:'task-browse',x:.88,y:.8},{duration:500})
  await a.wait(1900)
}

const templateRows = [
  ['ins_cre001','Insert Supplier Master Data','I'],
  ['ins_cre002','Insert Supplier Name & Address Details','I'],
  ['ins_cre003','Insert Supplier Email Contact Details','I'],
  ['ins_cre004','Insert Supplier Bank Details','I'],
  ['ins_job001','Insert Project Master Data','I'],
  ['ins_plant001','Insert Plant Master Data','I'],
  ['ins_stock001','Insert Stock Master Data','I'],
  ['upd_stock001','Update Stock Master Data','U'],
]
const stockFields = ['stock-code','stk-stock-status','stk-condition-code','stk-description','stk-desc-line-2','stk-desc-line-3','stock-group','stk-abc-class']
function TemplateTable({selected}:{selected:boolean}) {
  return <ProntoGrid className="gu-table gu-template-table" rowClass="gu-tr" headClass="gu-head"
    columns={['Template','Template Description','Action']}
    rows={templateRows.map(cells=>({key:cells[0],cells,selected:cells[0]==='ins_stock001'&&selected,target:cells[0]==='ins_stock001'?'template':undefined}))}/>
}
function MappingTable() {
  return <>
    <div className="gu-mapping-identity"><span>Mapping Template</span><b>ins_stock001</b><span>Insert Stock Master Data</span></div>
    <ProntoGrid className="gu-table gu-mapping" rowClass="gu-tr" headClass="gu-head" columns={['Object','Mapping','Field','Type']}
      rows={stockFields.map((field,i)=>({key:field,cells:['stock-master',i+1,field,'Alpha-Numeric']}))}/>
  </>
}
const previewRows = [
 ['Item Code','Item Type','Condition','Item Description'],
 ['10001','S','','Bearing assembly'],
 ['10002','S','','Hydraulic hose'],
 ['10003','S','','Oil filter'],
]
function Preview({reviewed}:{reviewed:boolean}) {
 return <div className="gu-preview">
  <ProntoTitle className="gu-preview-title" title="stock-master.csv · 3 rows" options="none"/>
  <ProntoTabStrip className="gu-toolbar"><span data-target="proceed">Proceed</span><span>Cancel</span></ProntoTabStrip>
  <ProntoGrid className="gu-preview-table" rowClass="gu-tr" headClass="gu-head"
   columns={['Row','Column 1','Column 2','Column 3','Column 4']}
   rows={previewRows.map((row,i)=>({key:i,cells:[i+1,...row],target:i===1?'preview-row':undefined,selected:i===(reviewed?1:0)}))}/>
 </div>
}
function FilePicker({target,selected}:{target:string;selected:boolean}) {
  return <div className="gu-picker" data-figma-reference="9267:197">
    <ProntoDialogTitle className="gu-dialog-title" title="Open"/>
    <div className="gu-picker-path">Documents › Uploads</div>
    <div className="gu-file" data-target={target} data-selected={selected||undefined}>stock-master.csv <span>CSV File</span></div>
    <div className="gu-file-muted">supplier-update.csv <span>CSV File</span></div>
    <div className="gu-picker-actions"><span>File name</span><div>{selected?'stock-master.csv':''}</div><button>Open</button><button>Cancel</button></div>
  </div>
}
function BrowseLocation({open}:{open:boolean}) {
  return <div className="gu-dialog gu-source" data-open={open||undefined} data-figma-reference="9267:187">
    <ProntoDialogTitle className="gu-dialog-title" title="Select Browse Location"/>
    <div className="gu-source-actions"><button data-target="local">Local</button><button>Pronto Xi Server</button></div>
  </div>
}
function UploadScene({s}:{s:State}) {return <div className="gu-window"><ProntoTitle className="gu-mapping-title" title="GUP 2.0 Mapping Templates"/><div className="gu-body"><div className="gu-main-toolbar"><ProntoTabStrip className="gu-toolbar gu-toolbar-view" visible={!s.mapped||undefined}><span data-target="mapping">Select</span><span>Find</span><span>Entry</span><span>Correct</span></ProntoTabStrip><ProntoTabStrip className="gu-toolbar gu-toolbar-view" visible={s.mapped||undefined} target="mapping-rest"><span>Find</span><span>Entry</span><span>Correct</span><span data-target="create">Spl Create &amp; Upload</span></ProntoTabStrip></div><div className="gu-grids"><div className="gu-grid-layer" data-show={!s.mapped||undefined}><TemplateTable selected={s.step>=1}/></div><div className="gu-grid-layer" data-show={s.mapped||undefined}><MappingTable/></div></div></div><div className="gu-scrim" data-open={s.step>=2&&s.step<=5.2||undefined}/><div className="gu-dialog gu-upload" data-open={s.step>=2&&s.step<=5.2||undefined} data-covered={s.step>=3&&s.step<5.2||undefined}><ProntoDialogTitle className="gu-dialog-title" title="GUP 2.0 Mapping Templates"/><div className="gu-upload-template"><b>ins_stock001</b><span>Insert Stock Master Data</span></div><div className="gu-field"><label>Flat File</label><div>{s.step>=5?'stock-master.csv':''}</div><button className="gu-browse-icon" data-target="browse" aria-label="Browse flat file"><Search size={14}/></button></div><div className="gu-file-stats" data-show={s.step>=5||undefined}><span>3</span><span>Rows</span></div><div className="gu-task-choices gu-upload-choices"><div><b>Action</b><span>◉ Insert　☐ Truncate</span><span>◯ Update</span><span>◯ Both</span></div><div><b>Format</b><span>◉ CSV comma delimited</span><span>◯ CSV Pipe</span><span>☐ UTF-8 to ASCII</span></div></div><div className="gu-check gu-task-config">☑ Ignore first line of flat file</div><div className="gu-check" data-target="preview-check">{s.checked?'☑':'☐'} Preview Flat File</div><div className="gu-subcheck" data-enabled={s.checked||undefined}>☑ Show first line</div><div className="gu-dialog-actions"><button data-target="preview">OK</button><button>Cancel</button></div></div><BrowseLocation open={s.step>=3&&s.step<=4.5}/><div className="gu-picker-wrap" data-open={s.step>=4&&s.step<4.5||undefined}><FilePicker target="file" selected={s.step>=4.25}/></div><div className="gu-preview-wrap" data-open={s.step===6||undefined}><Preview reviewed={!!s.reviewed}/></div><div className="gu-scrim" data-open={s.step>=6.5||undefined}/><div className="gu-dialog gu-result" data-open={s.step>=6.5||undefined}><ProntoDialogTitle className="gu-dialog-title" title={<Roll variant="fade">{s.step<6.75?'spl Create':'Uploading'}</Roll>}/><div className="gu-result-body"><span className="gu-result-badge" aria-hidden="true"><Settings size={16}/></span><div className="gu-result-content"><div className="gu-progress-phase" data-show={s.step>=6.5&&s.step<6.9||undefined}><div className="gu-progress-track" data-uploading={s.step>=6.75||undefined}><i/></div><span>Progress</span></div><div className="gu-complete-phase" data-show={s.step===7||undefined}><div className="gu-result-rows"><span>3</span><span>Rows</span></div><strong>Processing Completed</strong></div></div></div><div className="gu-dialog-actions" data-complete={s.step===7||undefined}><button>OK</button></div></div></div>}
function TaskScene({s}:{s:State}) {return <div className="gu-window"><ProntoChrome title="Global Upload" tabs={['Menu']}/><div className="gu-taskbody"><div className="gu-sidebar"><div>Global Upload 2.0</div><div>GUP 2.0 Mapping Templates</div><div>GUP 2.0 Mandatory Fields</div><div>Update New Stock Buy Price</div><div>Insert Plant Spares</div><div data-target="task" className="gu-task" data-open={s.step>=1||undefined}>Update Last Buy Price</div><div>Insert Contract Master</div></div><div className="gu-taskcontent">{s.step>=1&&<span>User Admin</span>}</div></div><div className="gu-scrim" data-open={s.step>=1||undefined}/><div className="gu-dialog gu-taskdialog" data-open={s.step>=1||undefined}><ProntoDialogTitle className="gu-dialog-title" title="Update Last Buy Price"/><div className="gu-upload-template"><b>upd_stock_last_price</b><span>Update Stock Last Buy Price</span></div><div className="gu-field"><label>Flat File</label><div></div><button className="gu-browse-icon" data-target="task-browse" aria-label="Browse flat file"><Search size={14}/></button></div><div className="gu-task-choices"><div><b>Action</b><span>◯ Insert　☐ Truncate</span><span>◉ Update</span><span>◯ Both</span></div><div><b>Format</b><span>◉ CSV comma delimited</span><span>◯ CSV Pipe</span><span>☐ UTF-8 to ASCII</span></div></div><div className="gu-check gu-task-config">☑ Ignore first line of flat file</div><div className="gu-check">☐ Preview Flat File</div><div className="gu-subcheck">☑ Show first line</div><div className="gu-dialog-actions"><button>OK</button><button>Cancel</button></div></div></div>}
export type UploadSceneId = 'upload-flow' | 'upload-import' | 'upload-task' | 'upload-template'
 | 'upload-mapping' | 'upload-file' | 'upload-preview' | 'upload-result'

export function UploadDraft({id,reviewFilePicker=false}:{id:UploadSceneId;reviewFilePicker?:boolean}) {
 const form:State = {step:2,mapped:true,checked:false}
 const file:State = {...form,step:5.2}
 const preview:State = {...form,step:6,checked:true,reviewed:true}
 const result:State = {...preview,step:7}
 const shots:Record<UploadSceneId,{start:State; end:State; play:(a:Act<State>)=>Promise<void>}> = {
   'upload-task':{start:initial,end:{...initial,step:1},play:uploadTask},
   'upload-flow':{start:initial,end:form,play:selectTemplate},
   'upload-import':{start:form,end:result,play:uploadImport},
   'upload-template':{start:initial,end:{...initial,step:1},play:a=>selectTemplate(a,true)},
   'upload-mapping':{start:{...initial,step:1},end:{...initial,step:1,mapped:true},play:async a=>{
     await a.wait(650)
     a.mark('mapping')
     await a.move({at:'mapping',x:.97,y:.85})
     await a.click()
     await a.set({mapped:true})
     await a.move({at:'mapping-rest',x:.97,y:.5})
   }},
   'upload-file':{start:form,end:file,play:a=>uploadImport(a,'file')},
   'upload-preview':{start:file,end:preview,play:a=>uploadImport(a,'preview')},
   'upload-result':{start:preview,end:result,play:a=>uploadImport(a,'result')},
 }
 const shot=shots[id]
 return <Stage<State> width={720} height={460} compact={{below:600,width:358,height:460}} initial={shot.start} poster={reviewFilePicker?{...form,step:4.25}:shot.end} script={shot.play} play="once" cursor={{at:{x:620,y:390}}} className="gu-stage" fidelity="realistic">{s=>id==='upload-task'?<TaskScene s={s}/>:<UploadScene s={s}/>}</Stage>
}

// The exception report is a separate, documented monitor-readings example.
// It is not presented as the stock-master result or as a universal GUP screen.
export function UploadExceptionDraft() {
  return <Stage<ShotIntro> width={720} height={300} compact={{below:600,width:358,height:300}} initial={{entered:false}} poster={{entered:true}} script={revealShot} play="once" className="gu-exception-stage" fidelity="realistic">{s=><div className="gu-exception-window" data-shot-intro={!!s.entered}>
    <div className="gu-exception-app"><div className="gu-exception-sidebar"><div>Maintenance Management</div><div>Condition Monitoring</div><span>Maintain Monitor Points</span><span>Enter Readings</span><span>Trend Analysis</span><span className="gu-exception-selected">Import Monitor Readings</span></div><div className="gu-exception-main"><div className="gu-exception-title">Auto Readings Exception</div><div className="gu-exception-report" data-shot-row><div className="gu-exception-label">Error</div><div className="gu-exception-rule"/><div data-target="error-line" className="gu-exception-line">Reading is lower than the previous reading; no meter rollover</div></div></div></div>
  </div>}</Stage>
}

type StockReviewState = { selected:boolean; leaving:boolean; detail:boolean }
async function stockReview(a:Act<StockReviewState>) {
  await a.wait(700)
  a.mark('inventory-list')
  await a.enter({at:'stock-row',x:.97,y:.5},{duration:650})
  await a.click(); await a.set({selected:true})
  await a.wait(700)
  a.mark('open-detail')
  await a.move({at:'stock-detail',x:.95,y:.85},{duration:600})
  await a.click(); await a.set({leaving:true})
  await a.wait(80); await a.set({detail:true})
  await a.wait(300)
  await a.move({at:'stock-attributes',x:.95,y:.18},{duration:500})
  await a.wait(2200)
}
const stockRows=[['10001','Bearing assembly','Stocked (Normal)','B Class Items'],['10002','Hydraulic hose','Stocked (Normal)','C Class Items'],['10003','Oil filter','Stocked (Normal)','C Class Items'],['10004','Seal kit','Stocked (Normal)','B Class Items'],['10005','Pump coupling','Stocked (Normal)','C Class Items'],['10006','Return roller','Stocked (Normal)','C Class Items']]
function StockHeader({selected}:{selected:boolean}) {
 return <ProntoTitle className="gu-stock-header" title={selected?<><small>Items · 10001</small>Bearing assembly</>:'Items'}/>
}

export function UploadStockReviewDraft() {
 return <Stage<StockReviewState> width={720} height={440} compact={{below:600,width:358,height:506}} initial={{selected:false,leaving:false,detail:false}} poster={{selected:true,leaving:true,detail:true}} script={stockReview} play="once" cursor={{at:{x:670,y:390}}} className="gu-stock-stage" fidelity="realistic">{s=><div className="gu-stock-window">
  <StockHeader selected={s.selected}/>
  <div className="gu-stock-list" data-leaving={s.leaving||undefined} aria-hidden={s.leaving||s.detail}>
   <ProntoTabStrip className="gu-stock-toolbar"><span>Find</span><span>Search</span><span>Selective</span><span>Enquiry</span><span>Console</span><span data-target="stock-detail">Detail</span><span>Entry</span><span>Correct</span></ProntoTabStrip>
   <div className="gu-stock-tab">Standard</div>
   <ProntoGrid className="gu-stock-table" rowClass="gu-stock-row" headClass="gu-stock-tablehead"
     columns={['Item Code','Full Description','Type','ABC Class']}
     rows={stockRows.map((cells,i)=>({key:cells[0],cells,target:i===0?'stock-row':undefined,selected:i===0&&s.selected}))}/>
  </div>
  <div className="gu-stock-detail-view" data-figma-reference="9254:92" data-open={s.detail||undefined} aria-hidden={!s.detail}>
   <ProntoTabStrip className="gu-stock-tabs"><span className="is-current">Items</span><span>Warehouses</span><span>Suppliers</span><span>Prices</span><span>Purchase Orders</span><span>Work Orders</span></ProntoTabStrip>
   <div className="gu-stock-detail-grid" data-target="stock-attributes"><div className="gu-stock-primary"><ProntoField label="Item Code" value="10001"/><ProntoField label="Item Description" value="Bearing assembly"/><ProntoField label="Group" value="5830 - Components"/></div><div><h3>Standard Attributes</h3><ProntoField label="Item Type" value="S - Stocked (Normal)"/><ProntoField label="Process Requirement" value="Not Applicable"/><ProntoField label="Condition" value="Normal Item Code"/></div><div><h3>Tracking</h3><ProntoField label="ABC Class" value="B - B Class Items"/><ProntoField label="Movement Type" value="Not Tagged"/><ProntoField label="Traceability" value="N - Not Tracked"/></div><div className="gu-stock-dimensions"><h3>Dimensions</h3><ProntoField label="Unit Description" value="EA - Each"/><ProntoField label="Pack Description" value="Unspecified"/></div></div>
  </div>
 </div>}</Stage>
}
