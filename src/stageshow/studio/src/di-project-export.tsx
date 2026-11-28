import {ProntoDialogTitle, ProntoGrid, ProntoTitle, ProntoViewManager, ProntoTabStrip} from './pronto-chrome'
import {Download, Settings} from 'lucide-react'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import './di-project-export.css'

type ExportState={step:number}
const projects=[
 ['10001','Data Grid','Supplier Master Enquiry','[Queued] 4GL Rebuild'],
 ['10002','Data Grid','Projects Master Enquiry','[Queued] 4GL Rebuild'],
 ['10003','Data Grid','Supplier Transactions','[Queued] 4GL Rebuild'],
 ['10004','Data Grid','Trial Balance','[Idle] Ready for use'],
 ['10005','Data Grid','Inventory Master','[Idle] Ready for use'],
]

async function exportProjects(a:Act<ExportState>){
 await a.wait(700)
 a.mark('view-manager');await a.move({at:'view-manager',x:.8,y:.5},{duration:560});await a.click();await a.set({step:1});await a.wait(550)
 a.mark('export-data');await a.move({at:'export-data',x:.85,y:.5},{duration:520});await a.click();await a.set({step:1.5});await a.wait(160);await a.set({step:2});await a.wait(1250)
 await a.set({step:2.8});await a.wait(180);await a.set({step:3});await a.wait(350)
 a.mark('downloads');await a.move({at:'downloads',x:.8,y:.5},{duration:550});await a.click();await a.set({step:4});await a.wait(600)
 a.mark('downloaded-file');await a.move({at:'downloaded-file',x:.8,y:.5},{duration:550});await a.click();await a.set({step:5});await a.wait(700)
 a.mark('maximize-sheet');await a.move({at:'maximize-sheet',x:.88,y:.82},{duration:480});await a.click();await a.set({step:6});await a.wait(600)
 a.mark('enable-editing');await a.move({at:'enable-editing',x:.8,y:.5},{duration:480});await a.click();await a.set({step:7});await a.wait(400);await a.move({at:'sheet-blank',x:.5,y:.5},{duration:480});await a.wait(1700)
}

function ProjectsGrid({exporting}:{exporting:boolean}) {
  return <div className="di-project-grid-state" data-exporting={exporting||undefined}>
    <ProntoGrid className="di-project-grid" rowClass="di-project-row" headClass="di-project-head" columns={['Project ID','Type','Title','Status']}
      rows={projects.map((cells,i)=>({key:cells[0],cells,className:i===0?'is-selected':undefined}))}/>
  </div>
}
function ExcelProjectList({editing}:{editing:boolean}){return <div className="di-project-excel" data-figma-reference="9257:98"><div className="di-project-excel-title"><b>Excel</b><span>Maintain_DI_Project.ods</span><button data-target="maximize-sheet" aria-label="Maximize">□</button><span>×</span></div><div className="di-project-ribbon">File &nbsp;&nbsp; Home &nbsp;&nbsp; Insert &nbsp;&nbsp; Data &nbsp;&nbsp; View</div><div className="di-project-protected-wrap" data-dismissed={editing||undefined}><div className="di-project-protected"><strong>PROTECTED VIEW</strong><span>Files from the Internet can contain viruses. Unless you need to edit, it’s safer to stay in Protected View.</span><button data-target="enable-editing">Enable Editing</button></div></div><div className="di-project-formula">A1 <span>Project ID</span></div><div className="di-project-sheet" data-crop><div className="di-project-sheet-row di-project-sheet-head"><span>Project ID</span><span>Type</span><span>Title</span><span>Status</span></div>{projects.map(row=><div className="di-project-sheet-row" key={row[0]}>{row.map((cell,j)=><span key={j}>{cell}</span>)}</div>)}{Array.from({length:4},(_,i)=><div className="di-project-sheet-row di-project-sheet-empty" data-target={i===0?'sheet-blank':undefined} key={'empty-'+i} aria-hidden="true"><span/><span/><span/><span/></div>)}</div><div className="di-project-sheet-tab">Sheet1</div></div>}

export function DIProjectsExport(){return <Stage<ExportState> width={720} height={420} compact={{below:600,width:358,height:500}} initial={{step:0}} poster={{step:7}} script={exportProjects} play="once" cursor={{at:{x:630,y:340}}} className="di-project-stage" fidelity="realistic">{s=><div className="di-project-window">
 <div className="di-project-browser"><span>‹ &nbsp; › &nbsp; ↻</span><span>Pronto Xi</span><button data-target="downloads" aria-label="Downloads"><Download size={14}/>{s.step>=3&&<i/>}</button></div>
 <ProntoTitle className="di-project-title" title={<><small>Maintain DI Project</small>Supplier Master Enquiry</>}/>
 <ProntoTabStrip className="di-project-toolbar"><span>Find</span><span>Entry</span><span>Correct</span><span>Remove</span><span>Export</span><span>All Projects</span></ProntoTabStrip>
 <div className="di-project-view-wrap" data-hiding={s.step===1.5||s.step===2||s.step===2.8||undefined}><div className="di-project-view"><span>Standard</span><button data-target="view-manager" aria-label="View manager"><Settings size={14}/></button><span>− &nbsp; 25 &nbsp; +</span></div></div>
 <ProjectsGrid exporting={s.step===2}/>
 <ProntoViewManager className="di-project-menu" open={s.step===1} exportTarget="export-data"/>
 <div className="di-project-progress-wrap" data-open={s.step===2||undefined}><div className="di-project-progress" data-figma-reference="9257:85"><ProntoDialogTitle className="di-project-progress-heading" title="Exporting Data"/><strong>Maintain DI Project</strong><span>In Progress</span><i/></div></div>
 <div className="di-project-downloads" data-open={s.step===4||undefined} data-figma-reference="9257:92"><ProntoDialogTitle className="di-project-downloads-heading" title="Recent download history"/><div data-target="downloaded-file"><b>Maintain_DI_Project.ods</b><small>Done</small></div></div>
 <div className="di-project-excel-wrap" data-open={s.step>=5||undefined} data-maximized={s.step>=6||undefined}><ExcelProjectList editing={s.step>=7}/></div>
 </div>}</Stage>}
