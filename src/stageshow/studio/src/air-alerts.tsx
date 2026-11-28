import {ProntoTitle, ProntoTabStrip, ProntoGrid} from './pronto-chrome'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import {AirWorkspace} from './air-posting'
import './air-alerts.css'

type AlertState={step:number;user:string;dept:string;alert:string}
const poster:AlertState={step:2,user:'amorgan',dept:'MINE',alert:'Y'}
async function configureAlert(a:Act<AlertState>){
 await a.wait(650)
 a.mark('entry');await a.move({at:'user-entry',x:.92,y:.8},{duration:550});await a.click();await a.set({step:1});await a.wait(450)
 a.mark('user');await a.move({at:'user-id',x:.82,y:.75},{duration:500});await a.click();await a.type('user','amorgan',{interval:65});await a.wait(350);await a.set({step:1.25})
 a.mark('department');await a.move({at:'department',x:.82,y:.75},{duration:500});await a.click();await a.type('dept','MINE',{interval:75});await a.wait(350)
 a.mark('alert');await a.move({at:'alert-email',x:.82,y:.75},{duration:500});await a.click();await a.type('alert','Y',{interval:75});await a.wait(250);await a.set({step:2});await a.wait(400);await a.move({at:'clear',x:.97,y:.95},{duration:400});await a.wait(1800)
}
const existing=[['mchen','Maya Chen','FINC','Y'],['slewis','Sam Lewis','MINE','Y'],['rpatel','Riley Patel','MIMA','—']]
export function AirAlertsDraft(){return <Stage<AlertState> width={720} height={380} compact={{below:600,width:358,height:440}} initial={{step:0,user:'',dept:'',alert:''}} poster={poster} script={configureAlert} play="once" cursor={{at:{x:650,y:350}}} className="ap-stage aa" fidelity="realistic">{s=><div className="ap-window"><AirWorkspace/><div className="aa-shade" data-target="clear"/><div className="aa-window"><ProntoTitle className="aa-title" title="PSA Air · Users"/><ProntoTabStrip className="aa-toolbar"><span>Find</span><span data-target="user-entry">Entry</span><span>Correct</span><span>Duplicate</span><span>Remove</span><span>Audit</span></ProntoTabStrip><div className="aa-tab">Standard</div><ProntoGrid className="aa-table" rowClass="aa-row" headClass="aa-head" columns={['User ID','User Name','Dept','Alert Email']}
 rows={[
  ...existing.map(cells=>({key:cells[0],cells})),
  {key:'editing',className:'aa-input-row',attributes:{'data-visible':s.step>=1||undefined,'data-editing':s.step>=1&&s.step<2||undefined},
   cells:[<span data-target="user-id" data-cursor="ibeam">{s.user}</span>,s.step>=1.25?'Ava Morgan':'',<span data-target="department" data-cursor="ibeam">{s.dept}</span>,<span data-target="alert-email" data-cursor="ibeam">{s.alert}</span>]},
  {key:'next',className:'aa-next',attributes:{'data-visible':s.step>=2||undefined},cells:['','','','']},
 ]}/></div></div>}</Stage>}
