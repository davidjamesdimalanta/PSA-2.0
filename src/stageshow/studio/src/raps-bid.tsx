import {ProntoChrome, ProntoGrid, ProntoTabs} from './pronto-chrome'
import {Stage} from '../kit/stage'
import type {Act} from '../kit/act'
import './raps-bid.css'

type BidState={selected:boolean;result:boolean}
async function selectBid(a:Act<BidState>){
 await a.wait(650)
 a.mark('winning-bid');await a.enter({at:'winning-bid',x:.95,y:.85},{duration:550});await a.click();await a.set({result:true});await a.wait(600)
 a.mark('review-outcome');await a.move({at:'bid-result',x:.95,y:.85},{duration:500});await a.wait(1800)
}
const bids=[['4281 AA','Cedarline Services','$7,500','Quote Won'],['4281 AB','Northern Supply','$11,200','Quote Lost'],['4281 AC','Industrial Services','$12,400','Quote Lost']]
export function RapsBidDraft(){return <Stage<BidState> width={720} height={310} compact={{below:600,width:358,height:330}} initial={{selected:true,result:false}} poster={{selected:true,result:true}} script={selectBid} play="once" cursor={{at:{x:680,y:270}}} className="rb" fidelity="realistic">{s=><div className="rb-window"><ProntoChrome title="Requisition Approval Outstanding" tabs={[]}/><ProntoTabs tabs={['Find','Header','Lines','Revised','Winning Bid']} activeTab="" targets={{'Winning Bid':'winning-bid'}}/><ProntoGrid className="rb-table" rowClass="rb-row" headClass="rb-head" columns={['Order No','Supplier','Req. Total','Quote']} rows={bids.map((row,i)=>({key:row[0],selected:i===0&&s.selected,target:i===0?'bid-row':undefined,cells:[row[0],row[1],row[2],<span data-target={i===0?'bid-result':undefined}>{s.result?row[3]:'—'}</span>]}))}/></div>}</Stage>}
