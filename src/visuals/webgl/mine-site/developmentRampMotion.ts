import { Group, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { developmentVehicleScale, developmentVehicleSource, type DevelopmentVehicleMount } from './developmentVehicles'
import { Linework, type InkMaterials, type V3 } from './linework'
import type { RampAxles } from './developmentRampRoute'
import { addPaintedLinework } from './paletteLinework'
import { distanceAt, travelProfile } from './traffic'

const sourcePitch=Math.atan(.1)
const runStart=1.4

/** The rear duals share their axle's rolling axis. The two front tyres
 * have separate steering pivots so they can follow the bend. */
export function developmentRampTruckParts(spacing:number,mount:DevelopmentVehicleMount) {
  const body=new Linework(spacing)
  const wheelBatches=new Map<string,{work:Linework;pivot:Vector3;radius:number;steering:boolean;treads:number[]}>()
  const partBatches=new Map<string,Linework>()
  const origin=new Vector3(...mount.origin)
  const scale=mount.scale??1
  const modelUnit=developmentVehicleScale*scale
  const axle=new Vector3(Math.cos(mount.yaw),0,Math.sin(mount.yaw))
  const forward=new Vector3(-axle.z,0,axle.x)

  const source=developmentVehicleSource['mine-haul-truck-descending'].parts
  const outerRear=Math.max(...source.flatMap(({instance})=>instance&&instance.axleCenter[1]<0?[Math.abs(instance.axleCenter[0])]:[]))
  for(const {name,instance} of source){
    if(!instance)continue
    const [lateral,run,elevation]=instance.axleCenter
    const steering=run>0
    const key=run+'/'+Math.sign(lateral)
    const offset=steering?lateral:Math.sign(lateral)*outerRear
    let wheel=wheelBatches.get(key)
    if(!wheel){
      const pivot=origin.clone().addScaledVector(forward,run*modelUnit)
        .addScaledVector(axle,offset*modelUnit)
      pivot.y+=elevation*modelUnit
      wheel={work:new Linework(spacing),pivot,radius:instance.radius*modelUnit,steering,treads:[]}
      wheelBatches.set(key,wheel)
    }
    wheel.treads.push((lateral-offset)*modelUnit)
    partBatches.set(name,wheel.work)
  }

  return {body,wheels:[...wheelBatches.values()],workFor:(path:string)=>partBatches.get(path)??body,origin,axle,forward,scale}
}

type HeightAt=(x:number,z:number)=>number

function seatingFrames(parts:ReturnType<typeof developmentRampTruckParts>,route:readonly RampAxles[],heightAt:HeightAt){
  const {axle,forward,wheels}=parts
  const sourceForward=forward.clone().applyAxisAngle(axle,sourcePitch)
  const sourceUp=sourceForward.clone().cross(axle)
  const matrix=new Matrix4()
  const inverseSource=new Quaternion().setFromRotationMatrix(matrix.makeBasis(axle,sourceUp,sourceForward)).invert()
  const meanAxle=(steering:boolean)=>wheels.filter(wheel=>wheel.steering===steering)
    .reduce((sum,wheel)=>sum.addScaledVector(wheel.pivot,.5),new Vector3())
  const sourceRear=meanAxle(false),sourceFront=meanAxle(true)
  const pivot=sourceRear.clone().lerp(sourceFront,.5)
  const halfWheelbase=sourceRear.distanceTo(sourceFront)/2
  const radius=wheels[0].radius
  const rearHalfTrack=wheels.find(wheel=>!wheel.steering)!.pivot.clone().sub(sourceRear).dot(axle)
  const frontHalfTrack=wheels.find(wheel=>wheel.steering)!.pivot.clone().sub(sourceFront).dot(axle)
  const rearWidth=Math.abs(rearHalfTrack),frontWidth=Math.abs(frontHalfTrack)

  function support(x:number,z:number,dx:number,dz:number){
    const grade=(heightAt(x+.2*dx,z+.2*dz)-heightAt(x-.2*dx,z-.2*dz))/.4
    const slope=MathUtils.clamp(grade,-.25,.25)
    return heightAt(x,z)+radius*Math.hypot(1,slope)
  }

  const frames=route.map(([rx,rz,fx,fz],index)=>{
    const center=new Vector3((rx+fx)/2,0,(rz+fz)/2)
    const heading=new Vector3(fx-rx,0,fz-rz).normalize()
    const right=new Vector3(heading.z,0,-heading.x)
    const yaw=heading.clone()
    const bank=right.clone()
    let height=0
    // Refit using the wheel projections of the pitched chassis. At the
    // grade transition this keeps the axle pair rigid while it settles.
    for(let pass=0;pass<2;pass++){
      const rear=center.clone().addScaledVector(heading,-halfWheelbase)
      const front=center.clone().addScaledVector(heading,halfWheelbase)
      const tyre=(point:Vector3,width:number)=>support(point.x+bank.x*width,point.z+bank.z*width,yaw.x,yaw.z)
      const rearLeft=tyre(rear,-rearWidth),rearRight=tyre(rear,rearWidth)
      const frontLeft=tyre(front,-frontWidth),frontRight=tyre(front,frontWidth)
      const rearY=(rearLeft+rearRight)/2,frontY=(frontLeft+frontRight)/2
      const pitch=Math.asin(MathUtils.clamp((frontY-rearY)/(2*halfWheelbase),-1,1))
      heading.copy(yaw).multiplyScalar(Math.cos(pitch)).setY(Math.sin(pitch))
      bank.copy(right).setY((rearRight-rearLeft+frontRight-frontLeft)/(2*(rearWidth+frontWidth))).normalize()
      height=(rearY+frontY)/2
    }
    const up=heading.clone().cross(bank).normalize()
    bank.copy(up).cross(heading).normalize()
    const rotation=new Quaternion().setFromRotationMatrix(matrix.makeBasis(bank,up,heading)).multiply(inverseSource)
    center.y=height
    if(index===0){center.copy(pivot);rotation.identity()}
    const position=center.clone().sub(pivot.clone().applyQuaternion(rotation))
    const wheelCenters=wheels.map(wheel=>wheel.pivot.clone().applyQuaternion(rotation).add(position))
    return {center,rotation,wheelCenters,travel:0,roll:wheels.map(()=>0),steer:wheels.map(()=>0),suspension:wheels.map(()=>0)}
  })

  for(const [index,frame] of frames.entries()){
    const previous=frames[Math.max(0,index-1)],next=frames[Math.min(frames.length-1,index+1)]
    frame.travel=previous.travel+frame.center.distanceTo(previous.center)
    const inverse=frame.rotation.clone().invert()
    for(const [wheelIndex,wheel] of wheels.entries()){
      const current=frame.wheelCenters[wheelIndex]
      const before=previous.wheelCenters[wheelIndex],after=next.wheelCenters[wheelIndex]
      frame.roll[wheelIndex]=previous.roll[wheelIndex]+current.distanceTo(before)/wheel.radius
      if(wheel.steering&&index>0&&index<frames.length-1){
        const tangent=after.clone().sub(before).applyQuaternion(inverse)
        frame.steer[wheelIndex]=Math.atan2(tangent.dot(axle),tangent.dot(sourceForward))
      }
    }
  }
  // The toe has uneven crossfall. Set each wheel set's suspension from
  // its tread edges after steering, rather than the axle-centre height alone.
  const wheelAxis=new Vector3(), downward=new Vector3(), tread=new Vector3()
  const wheelYaw=new Quaternion()
  for(const [index,frame] of frames.entries()){
    if(index===0)continue
    for(const [wheelIndex,wheel] of wheels.entries()){
      wheelYaw.setFromAxisAngle(sourceUp,frame.steer[wheelIndex])
      wheelAxis.copy(axle).applyQuaternion(wheelYaw).applyQuaternion(frame.rotation)
      downward.set(0,-1,0).addScaledVector(wheelAxis,wheelAxis.y).normalize()
      const center=frame.wheelCenters[wheelIndex]
      let compression=0
      for(const offset of wheel.treads)for(const edge of [-.3,0,.3]){
        for(let angle=-7;angle<=7;angle++){
          tread.copy(downward).applyAxisAngle(wheelAxis,angle*Math.PI/18)
            .multiplyScalar(wheel.radius).add(center).addScaledVector(wheelAxis,offset+edge*wheel.radius)
          compression=Math.max(compression,heightAt(tread.x,tread.z)-tread.y)
        }
      }
      frame.suspension[wheelIndex]=Math.min(.72,compression)
    }
  }
  return {frames,sourceUp}
}

export function mountDevelopmentRampTruck(
  parent:Group,materials:InkMaterials,parts:ReturnType<typeof developmentRampTruckParts>,
  route:readonly RampAxles[],heightAt:HeightAt,
) {
  const truck=new Group()
  truck.name='Development ramp truck'
  addPaintedLinework(truck,parts.body,materials)
  truck.children.forEach(child=>{child.name=truck.name+' / '+child.name})
  const wheels=parts.wheels.map(({work,pivot},i)=>{
    const group=new Group()
    group.name=truck.name+' / wheels '+(i+1)
    addPaintedLinework(group,work,materials)
    group.children.forEach(child=>{child.name=group.name+' / '+child.name})
    truck.add(group)
    return {group,pivot}
  })
  const loadFrame=new Group()
  loadFrame.name='Development ramp truck / bed'
  loadFrame.position.copy(parts.origin)
  loadFrame.scale.setScalar(parts.scale)
  loadFrame.rotation.y=-Math.atan2(parts.axle.z,parts.axle.x)
  truck.add(loadFrame)
  parent.add(truck)

  const {frames,sourceUp}=seatingFrames(parts,route,heightAt)
  const profile=travelProfile(frames[frames.length-1].travel,4.8)
  const rolling=new Quaternion()
  const inverseTruck=new Quaternion()
  const suspension=new Vector3()
  function animate(time:number){
    const distance=distanceAt(profile,time-runStart)
    let low=0,high=frames.length-1
    while(high-low>1){
      const middle=(low+high)>>1
      if(frames[middle].travel<=distance)low=middle
      else high=middle
    }
    const a=frames[low],b=frames[high]
    const blend=MathUtils.clamp((distance-a.travel)/(b.travel-a.travel),0,1)
    truck.quaternion.slerpQuaternions(a.rotation,b.rotation,blend)
    truck.position.lerpVectors(a.center,b.center,blend)
      .sub(pivotOffset.copy(seatPivot).applyQuaternion(truck.quaternion))
    inverseTruck.copy(truck.quaternion).invert()
    wheels.forEach(({group,pivot},index)=>{
      rolling.setFromAxisAngle(parts.axle,MathUtils.lerp(a.roll[index],b.roll[index],blend))
      group.quaternion.setFromAxisAngle(sourceUp,MathUtils.lerp(a.steer[index],b.steer[index],blend)).multiply(rolling)
      suspension.set(0,MathUtils.lerp(a.suspension[index],b.suspension[index],blend),0).applyQuaternion(inverseTruck)
      group.position.copy(pivot).applyQuaternion(group.quaternion).negate().add(pivot).add(suspension)
    })
  }
  const seatPivot=frames[0].center
  const pivotOffset=new Vector3()

  const bedPoint=(point:V3)=>loadFrame.localToWorld(new Vector3(point[0],point[2],point[1]).multiplyScalar(developmentVehicleScale))
  return {animate,root:truck,loadFrame,bedPoint,arrivalTime:runStart+profile.duration}
}
