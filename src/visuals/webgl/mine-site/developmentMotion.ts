import { MathUtils } from 'three'

/** Ramp in and out of each movement, with explicit dwell at both ends. */
export function activityStroke(time:number, start:number, rise:number, hold:number, fall:number) {
  const ease=(t:number)=>MathUtils.smootherstep(t,0,1)
  return ease((time-start)/rise)*(1-ease((time-start-rise-hold)/fall))
}

// The shared Studio director advances the pit sequence twice per real second.
export const haulPlaybackRate = 2
const loadedDwell = 1.2
const truckFade = .8

/** The truck fades at its two parked poses. The rest of the scene runs on
 * its existing clock, including during the rollover. */
export function sampleDevelopmentHaulCycle(
  time:number,activity:number,arrivalTime:number,
  {swingStart,duration,passes}:{swingStart:number;duration:number;passes:number},
) {
  const clock=time*MathUtils.clamp(activity,0,1)
  const workStart=arrivalTime-swingStart
  const fadeStart=workStart+duration*passes+loadedDwell
  const period=fadeStart+truckFade
  const sequence=clock%period
  const elapsed=Math.max(0,sequence-workStart)
  const pass=Math.min(passes-1,Math.floor(elapsed/duration))
  const phase=elapsed>=passes*duration?duration:elapsed%duration
  const fadeOut=1-MathUtils.smootherstep(sequence,fadeStart,period)
  const fadeIn=clock>=period?MathUtils.smootherstep(sequence,0,truckFade):1
  return {sequence,phase,pass,opacity:fadeIn*fadeOut,active:clock>0}
}
