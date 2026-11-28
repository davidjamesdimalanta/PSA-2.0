import React, {memo} from 'react'
import {UploadDraft, UploadExceptionDraft, UploadStockReviewDraft, type UploadSceneId} from './upload-drafts'
import {P2Draft, type P2DraftId} from './p2-drafts'
import {ConstructionDocregStageshow, type ConstructionDocregScene} from './construction-docreg'
import {WalkthroughDraft, type WalkthroughId} from './walkthrough-drafts'
import {RapsEntryDraft, RapsLineDraft, RapsPurchaseRequestDraft} from './raps-entry'
import {RapsApproverDraft} from './raps-approver'
import {RapsSubmitDraft} from './raps-submit'
import {DIDrillback} from './di-drillback'
import {AirPostingDraft} from './air-posting'
import {AirAlertsDraft} from './air-alerts'
import {MobileUploadDraft} from './mobile-upload'
import {RapsResultDraft, RapsApprovedDraft} from './raps-result'
import {RapsBidDraft} from './raps-bid'
import {RapsCorrectionDraft} from './raps-correction'
import {CognosMasterShot, type NewCognosShot} from './cognos-shots'
const p2Ids = new Set(['gl','gl-account','work-request','rotable-inventory','rotable-history','rotable-changes','tekton-afe','tekton-stock','tekton-contract','tekton-supplier','mineops','maintenance','ap','inventory-valuation'])
const constructionIds = new Set(['construction-budget','construction-commitments','construction-costs','construction-forecast','construction-handover','docreg-purchasing','docreg-invoice','docreg-payment','docreg-payment-concept','docreg-maintenance','docreg-maintenance-source','docreg-mobile','docreg-order'])
const walkthroughIds = new Set(['raps-flow','air-capture','air-route','air-review','air-receipt','air-process','di','di-project-export','di-grid','di-filter','air-details','air-validation','air-read-action','air-resolve'])
const newCognosIds = new Set(['departmental','variance','procurement','warehousing','supplier-ageing'])
// Board status polling must not restart the selected shot. Its key controls replay.
export const FeatureScene = memo(function Draft({id}:{id:string}) {
 if(newCognosIds.has(id)) return <CognosMasterShot id={id as NewCognosShot}/>
 return id==='raps-purchase-request' ? <RapsPurchaseRequestDraft/> : id==='raps-approved' ? <RapsApprovedDraft/> : id==='raps-correction' ? <RapsCorrectionDraft/> : id==='air-alerts' ? <AirAlertsDraft/> : id==='raps-bid' ? <RapsBidDraft/> : id==='raps-result' ? <RapsResultDraft/> : id==='docreg-mobile-flow'||id==='docreg-mobile-upload' ? <MobileUploadDraft withCapture={id==='docreg-mobile-flow'}/> : id==='di-drillback' ? <DIDrillback/> : id==='air-posting' ? <AirPostingDraft/> : id==='upload-stock' ? <UploadStockReviewDraft/> : id==='upload-error' ? <UploadExceptionDraft/> : id==='raps-entry' ? <RapsEntryDraft/> : id==='raps-line' ? <RapsLineDraft/> : id==='raps-submit' ? <RapsSubmitDraft/> : id==='raps-approver' ? <RapsApproverDraft/> : walkthroughIds.has(id) ? <WalkthroughDraft id={id as WalkthroughId}/> : constructionIds.has(id) ? <ConstructionDocregStageshow scene={id as ConstructionDocregScene}/> : p2Ids.has(id) ? <P2Draft id={id as P2DraftId}/> : <UploadDraft id={id as UploadSceneId}/>
})