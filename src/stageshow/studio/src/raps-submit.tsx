import {ProntoGrid, ProntoTitle, ProntoTabStrip} from './pronto-chrome'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import './walkthrough-drafts.css'
import './raps-submit.css'

type SubmitState = {page: 0 | 1 | 2 | 3; selected: boolean; transitioning: boolean}
const initial: SubmitState = {page: 0, selected: false, transitioning: false}
const poster: SubmitState = {page: 3, selected: true, transitioning: false}

async function openPage(a: Act<SubmitState>, page: SubmitState['page']) {
  await a.set({transitioning:true}); await a.wait(150)
  await a.set({page,transitioning:false}); await a.wait(200)
}

async function submitScript(a: Act<SubmitState>) {
  await a.wait(650)
  a.mark('submit'); await a.move({at:'submit',x:.94,y:.8},{duration:550}); await a.click(); await openPage(a,1); await a.wait(500)
  a.mark('enquiry'); await a.move({at:'enquiry',x:.65,y:.5},{duration:600}); await a.click(); await openPage(a,2); await a.wait(400)
  a.mark('requisition'); await a.move({at:'requisition',x:.03,y:.85},{duration:500}); await a.click(); await a.set({selected:true}); await a.wait(550)
  a.mark('next-action'); await a.move({at:'next-action',x:.95,y:.85},{duration:500}); await a.click(); await openPage(a,3); await a.wait(2200)
}

function Sidebar({page}:{page:SubmitState['page']}) {
  return <aside className="rs-sidebar"><div className="rs-folder">▱ <span>PSA Air - RAPS</span></div><div className={page<2?'rs-active':''}>▧ <span>Enter Requisition</span></div><div>▧ <span>Requisition Approval</span></div><div>▧ <span>RAPS Convert Approved Reqs</span></div><div className={page>=2?'rs-active':''} data-target="enquiry">▧ <span>Requisition Enquiry</span></div><div>▧ <span>Requisition Cancel</span></div></aside>
}

export function RapsSubmitDraft() {
  return <Stage<SubmitState> width={720} height={420} compact={{below:600,width:358,height:500}} initial={initial} poster={poster} script={submitScript} play="once" cursor={{at:{x:650,y:340}}} className="wd rs" fidelity="realistic">{s=><div className="rs-window" data-next-action={s.page===3||undefined}>
    <Sidebar page={s.page}/>
    <main className="rs-main" data-transitioning={s.transitioning||undefined}>
      <section className="rs-page" data-show={s.page===0||undefined}><ProntoTitle className="rs-page-title" title="Requisition : 4281"/><ProntoTabStrip className="rs-toolbar"><span>Entry</span><span>Correct</span><span>GL Details</span><span data-target="submit">Submit and Quit</span><span>Approval Preview</span></ProntoTabStrip><div className="rs-details"><div><small>Reqn No:</small> 4281</div><div><small>Supplier:</small> Cedarline Services</div><div><small>Order Total:</small> 10,000.00</div><div><small>Warehouse:</small> SERV</div></div><ProntoGrid className="rs-table rs-lines" rowClass="rs-row" headClass="rs-head" columns={['Item Code','Ordered','Item Price','Note Description']}
       rows={[{key:'special',cells:['Special Item','10,000.00','1.00','Warehouse painting'],className:'rs-selected'}]}/></section>
      <section className="rs-page" data-show={s.page===1||undefined}><ProntoTitle className="rs-page-title" title="Enter Requisition"/><ProntoTabStrip className="rs-toolbar"><span>Lines</span><span>Cancel</span><span>Address Instructions</span></ProntoTabStrip><div className="rs-form"><h3>Order Details</h3><div><span>Supplier</span><i/></div><div><span>Order Type</span><i/></div><div><span>Warehouse</span><i/></div></div></section>
      <section className="rs-page" data-show={s.page===2||undefined}><ProntoTitle className="rs-page-title" title="Requisition Enquiry"/><ProntoTabStrip className="rs-toolbar"><span>Find</span><span>Header</span><span>Lines</span><span data-target="next-action">Next Action By</span><span>RAPS Notes</span></ProntoTabStrip><div className="rs-tab">Standard</div><ProntoGrid className="rs-table rs-enquiry" rowClass="rs-row" headClass="rs-head" columns={['Order','Supplier','Status','RAPS Status']}
       rows={[
        {key:'4281',cells:['4281','Cedarline Services','Req. Approval Reqd','Awaiting Review'],selected:s.selected,target:'requisition'},
        {key:'4280',cells:['4280','Western Supply','Completed','Requisition Completed']},
       ]}/></section>
      <section className="rs-page" data-show={s.page===3||undefined} data-figma-reference="9258:98">
       <ProntoTitle className="rs-page-title" title="Requisition · 4281 · Next Action By"/>
       <ProntoTabStrip className="rs-toolbar"><span>End</span></ProntoTabStrip>
       <ProntoGrid className="rs-table rs-actions" rowClass="rs-row" headClass="rs-head"
         columns={['Order','Next action by','Next action','Amount']}
         rows={[
           {key:'purchasing',cells:['4281','Purchasing','Acknowledge','$10,000'],className:'rs-selected'},
           {key:'manager',cells:['4281','Mine Manager','Approve','$10,000']},
         ]}/>
      </section>
    </main>
  </div>}</Stage>
}
