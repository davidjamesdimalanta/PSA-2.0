import * as THREE from 'three'
import { roadLeg, roadNodes, stations } from './roads'
import type { MineRoute } from '../config/validateMineSiteConfig'

export type TravelProfile={length:number;speed:number;acceleration:number;ramp:number;cruise:number;duration:number}
export function travelProfile(length:number,speed:number):TravelProfile {
  const acceleration=.85,ramp=Math.min(speed/acceleration,Math.sqrt(length/acceleration))
  const cruise=Math.max(0,length-acceleration*ramp*ramp)/Math.max(speed,.001)
  return {length,speed:Math.min(speed,acceleration*ramp),acceleration,ramp,cruise,duration:2*ramp+cruise}
}
export function distanceAt(profile:TravelProfile,time:number){
  const {ramp,cruise,speed,acceleration,length}=profile,t=Math.max(0,Math.min(time,profile.duration))
  if(t<ramp)return .5*acceleration*t*t
  if(t<ramp+cruise)return .5*acceleration*ramp*ramp+speed*(t-ramp)
  const left=profile.duration-t
  return length-.5*acceleration*left*left
}
export function planTrafficRoute(route:MineRoute){
  const legs=route.stops.map((stop,i)=>{
    const next=route.stops[(i+1)%route.stops.length],curve=roadLeg(stop.station,next.station),length=curve.getLength()
    return {curve,profile:travelProfile(length,Math.max(.1,route.speed)),stop,next}
  })
  const duration=legs.reduce((n,l)=>n+l.stop.duration+l.profile.duration,0)
  const length=legs.reduce((n,l)=>n+l.profile.length,0)
  return {route,legs,duration,length}
}
export type TrafficPlan=ReturnType<typeof planTrafficRoute>
export function sampleTraffic(plan:TrafficPlan,elapsed:number,phase:number,point:THREE.Vector3,tangent:THREE.Vector3){
  const absolute=Math.max(0,elapsed+phase*plan.duration),cycles=Math.floor(absolute/plan.duration)
  let time=absolute%plan.duration,travel=cycles*plan.length
  for(let i=0;i<plan.legs.length;i++){
    const leg=plan.legs[i],station=stations.find(s=>s.id===leg.stop.station)!
    if(time<leg.stop.duration){
      point.copy(roadNodes.get(leg.stop.station)!.point);leg.curve.getTangentAt(0,tangent)
      return {status:'stopped',stationId:leg.stop.station,station:station.label,remaining:leg.stop.duration-time,travel}
    }
    time-=leg.stop.duration
    if(time<=leg.profile.duration){
      const distance=distanceAt(leg.profile,time),u=distance/leg.profile.length
      leg.curve.getPointAt(u,point);leg.curve.getTangentAt(Math.min(1,u),tangent)
      return {status:'driving',stationId:leg.next.station,station:stations.find(s=>s.id===leg.next.station)!.label,remaining:0,travel:travel+distance}
    }
    time-=leg.profile.duration;travel+=leg.profile.length
  }
  throw new Error('Traffic timeline exceeded its route duration')
}

export function createTrafficAgent(plan:TrafficPlan,phase:number,time=0){
  const position=new THREE.Vector3(),tangent=new THREE.Vector3(),state=sampleTraffic(plan,time,phase,position,tangent)
  return {plan,phase,time,position,tangent,state,candidatePosition:new THREE.Vector3(),candidateTangent:new THREE.Vector3()}
}
export type TrafficAgent=ReturnType<typeof createTrafficAgent>
export function resetTrafficAgent(agent:TrafficAgent){
  agent.time=0;agent.state=sampleTraffic(agent.plan,0,agent.phase,agent.position,agent.tangent)
}
/** Yield outside an occupied loading bay, keeping the bay exit clear. */
export function advanceTraffic(agents:TrafficAgent[],delta:number,scale:number){
  for(const agent of agents){
    const nextTime=agent.time+delta,next=sampleTraffic(agent.plan,nextTime,agent.phase,agent.candidatePosition,agent.candidateTangent)
    const bay=roadNodes.get(next.stationId)!.point
    const approaching=next.status==='driving'&&agent.candidatePosition.distanceTo(bay)<8
    const blocked=approaching&&agents.some(other=>{
      if(other===agent||other.position.distanceTo(bay)>=3*scale/.42)return false
      // Neighbouring bays can fall inside a full-size truck's clearance radius.
      // Reserve this bay only for its occupant, departing truck, or nearer arrival.
      const sameDestination=other.state.stationId===next.stationId
      if(other.state.status==='stopped')return sameDestination
      if(!sameDestination)return other.plan.legs.some(leg=>leg.stop.station===next.stationId&&leg.next.station===other.state.stationId)
      const distance=other.position.distanceTo(bay),ownDistance=agent.position.distanceTo(bay)
      return distance<ownDistance-1e-6||Math.abs(distance-ownDistance)<1e-6&&agents.indexOf(other)<agents.indexOf(agent)
    })

    if(blocked){agent.state={...agent.state,status:'queued'};continue}
    agent.time=nextTime;agent.state=next;agent.position.copy(agent.candidatePosition);agent.tangent.copy(agent.candidateTangent)
  }
}
