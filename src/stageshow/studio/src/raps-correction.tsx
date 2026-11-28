import {ProntoDialogTitle, ProntoGrid, ProntoTitle, ProntoTabStrip} from './pronto-chrome'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import './raps-correction.css'

type State={page:'list'|'lines';noteOpen:boolean;editing:boolean;quantity:string;corrected:boolean}
const initial:State={page:'list',noteOpen:false,editing:false,quantity:'10,000',corrected:false}
const poster:State={page:'list',noteOpen:false,editing:false,quantity:'7,500',corrected:true}
async function correctQuotation(a:Act<State>){
 await a.wait(600)
 a.mark('open-lines');await a.enter({at:'lines',x:.94,y:.83},{duration:550});await a.click();await a.set({page:'lines'});await a.wait(500)
 a.mark('correct');await a.move({at:'correct',x:.95,y:.83},{duration:500});await a.click();await a.set({noteOpen:true});await a.wait(700)
 a.mark('save-note');await a.move({at:'save-note',x:.9,y:.8},{duration:450});await a.click();await a.set({noteOpen:false});await a.wait(300);await a.set({editing:true});await a.wait(450)
 a.mark('quantity');await a.move({at:'quantity',x:.9,y:.7},{duration:500});await a.click();await a.set({quantity:''});await a.type('quantity','7,500',{interval:65});await a.wait(400)
 a.mark('finish');await a.move({at:'ok',x:.88,y:.8},{duration:500});await a.click();await a.set({editing:false,corrected:true});await a.wait(550)
 a.mark('return');await a.move({at:'close-lines',x:.94,y:.85},{duration:500});await a.click();await a.set({page:'list'});await a.wait(1800)
}
const rows=[['4281 AA','Cedarline Services'],['4281 AB','Northern Supply'],['4281 AC','Industrial Services']]
export function RapsCorrectionDraft(){return <Stage<State> width={720} height={400} compact={{below:600,width:358,height:410}} initial={initial} poster={poster} script={correctQuotation} play="once" cursor={{at:{x:650,y:340}}} className="rc" fidelity="realistic">{s=><div className="rc-window"><div className="rc-page rc-list" data-show={s.page==='list'||undefined} data-corrected={s.corrected||undefined}><ProntoTitle className="rc-title" title="Requisition Approval Outstanding"/><ProntoTabStrip className="rc-toolbar"><span>Find</span><span>Header</span><span data-target="lines">Lines</span><span>Revised</span><span>Winning Bid</span></ProntoTabStrip><ProntoGrid className="rc-table" rowClass="rc-row" headClass="rc-head"
 columns={['Order No','Supplier','Req. Total','Quote']}
 rows={rows.map((row,i)=>({key:row[0],selected:i===0,cells:[row[0],row[1],i===0?(s.corrected?'$7,500':'$10,000'):i===1?'$11,200':'$12,400','—']}))}/></div><div className="rc-page rc-lines" data-show={s.page==='lines'||undefined}><ProntoTitle className="rc-title" title="Requisition · 4281 AA" closeTarget="close-lines"/><ProntoTabStrip className="rc-toolbar"><span>Find</span><span>Entry</span><span data-target="correct">Correct</span><span>Remove</span><span>GL Details</span></ProntoTabStrip><div className="rc-summary"><span>Supplier</span><strong>Cedarline Services</strong><span>Warehouse</span><strong>SERV</strong></div><ProntoGrid className="rc-line-table" rowClass="rc-line-row" headClass="rc-head"
 columns={['Item Code','Ordered','Item Price','Note Description']}
 rows={[{key:'special',selected:true,cells:['Special Item',s.corrected?'7,500':'10,000','1.00','Warehouse painting']}]}/><div className="rc-fields"><section><h3>Line Details</h3><label>Ordered <span data-target="quantity" data-cursor="ibeam" data-editing={s.editing||undefined}>{s.quantity}</span></label><label>Note Desc <span>Warehouse painting</span></label></section><section><h3>Pricing Details</h3><label>Price <span>1.00</span></label><label>Total <span>{s.corrected?'7,500.00':'10,000.00'}</span></label></section></div><div className="rc-actions" data-show={s.editing||undefined}><button data-target="ok">OK</button><button>Cancel</button></div></div><div className="rc-overlay" data-open={s.noteOpen||undefined}><div className="rc-modal" data-figma-reference="9260:104"><ProntoDialogTitle className="rc-modal-title" title="EXTERNAL Purchase Order Note Lines"/><div className="rc-note">Warehouse painting</div><div className="rc-modal-actions"><button data-target="save-note">Save</button><button>Cancel</button></div></div></div></div>}</Stage>}
