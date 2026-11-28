/** Hold the opening pose until the logo boundary, then advance continuously.
 * A native fallback adoption keeps the visible step without moving the page. */
export function createOpeningProgress(lastStep, stepDistance, finalStepDistance = stepDistance) {
  if (!Number.isInteger(lastStep) || lastStep < 1 || !Number.isFinite(stepDistance) || stepDistance <= 0) throw new RangeError('Invalid track geometry.')
  const travel=lastStep*stepDistance
  if (!Number.isFinite(finalStepDistance) || finalStepDistance <= 0 || finalStepDistance > stepDistance) throw new RangeError('Invalid final transition distance.')
  const finalStart=travel-stepDistance, physicalTravel=finalStart+finalStepDistance
  const physical=at=>at<=finalStart?at:finalStart+(at-finalStart)*finalStepDistance/stepDistance
  const virtual=at=>at<=finalStart?at:finalStart+(at-finalStart)*stepDistance/finalStepDistance
  let anchorRaw=0, anchorDistance=0
  const valid=(raw,runway)=>Number.isFinite(raw)&&Number.isFinite(runway)&&runway>0
  function distance(raw,runway){
    if(!valid(raw,runway))return null
    if(raw<0)return raw
    if(raw<runway)return 0
    if(anchorRaw>runway&&raw<anchorRaw){
      const t=(raw-runway)/(anchorRaw-runway)
      return virtual(physical(anchorDistance)*t)
    }
    return Math.max(0,Math.min(travel,virtual(physical(anchorDistance)+raw-Math.max(runway,anchorRaw))))
  }
  function adopt(raw,runway,index){
    if(!valid(raw,runway)||raw<runway||!Number.isInteger(index)||index<1||index>lastStep)throw new RangeError('Cannot start the live track here.')
    anchorRaw=raw;anchorDistance=index*stepDistance
    return anchorDistance
  }
  function preserve(previousRaw,previousRunway,nextRaw,nextRunway){
    if(!valid(previousRaw,previousRunway)||!valid(nextRaw,nextRunway))throw new RangeError('Invalid opening boundary.')
    if(previousRaw<previousRunway||nextRaw<nextRunway)return false
    if(previousRaw===nextRaw&&previousRunway===nextRunway)return true
    const current=distance(previousRaw,previousRunway)
    anchorRaw=nextRaw;anchorDistance=current
    return true
  }
  function targetRaw(at,runway){
    if(!Number.isFinite(at)||!Number.isFinite(runway)||runway<=0)throw new RangeError('Invalid navigation target.')
    const target=Math.max(0,Math.min(travel,at))
    if(target<=0)return 0
    if(target<=anchorDistance&&anchorRaw>runway&&anchorDistance>0){
      return runway+(anchorRaw-runway)*physical(target)/physical(anchorDistance)
    }
    return Math.max(runway,anchorRaw)+(physical(target)-physical(anchorDistance))
  }
  function remainingTravel(runway){
    if(!Number.isFinite(runway)||runway<=0)throw new RangeError('Invalid opening boundary.')
    return Math.max(0,Math.max(runway,anchorRaw)-runway+physicalTravel-physical(anchorDistance))
  }
  function reset(){anchorRaw=0;anchorDistance=0}
  return {distance,adopt,preserve,targetRaw,remainingTravel,reset,anchor:()=>({raw:anchorRaw,distance:anchorDistance}),travel}
}

/** Space before the track in the initial viewport; inputs are cached geometry. */
export function openingViewportOffset(documentTop, stickyTop, viewportHeight) {
 if (![documentTop,stickyTop,viewportHeight].every(Number.isFinite)) return 0
 return Math.max(0,Math.min(Math.max(0,viewportHeight-stickyTop),documentTop-stickyTop))
}

/** Pre-sticky distance based on cached track position and scroll offset. */
export function openingPinOffset(rawDistance) {
 return Number.isFinite(rawDistance) ? Math.max(0,-rawDistance) : 0
}
