import { Group, MathUtils, Vector3 } from 'three'
import { Linework, type InkMaterials, type V3 } from './linework'
import { addPaintedLinework } from './paletteLinework'
import { developmentVehicleScale, type DevelopmentSourceMesh } from './developmentVehicles'

const bucketHinge = [-.25, 4.375, 1.5] satisfies V3
const curlBase = [-.25, 4.125, 3.125] satisfies V3
const curlHead = [-.25, 4.875, 1.75] satisfies V3

/** Give the backhoe an inward-facing cutting edge while retaining both pins
 * on the existing bracket. The hidden shaft end accommodates the curl stroke. */
export function correctDevelopmentExcavatorMesh(mesh:DevelopmentSourceMesh):DevelopmentSourceMesh {
  if(/Rolled scoop shell$|bucket cheek plate$|\/Cutting edge and teeth(?:\/|$)/.test(mesh.path)){
    return {
      ...mesh,
      vertices:mesh.vertices.map(([u,v,h])=>[u,2*bucketHinge[1]-v,h]),
      faces:mesh.faces.map(([indices,paint,outline])=>[indices.slice().reverse(),paint,outline]),
    }
  }
  if(mesh.path.endsWith('bucket mounting ear')){
    return {...mesh,vertices:mesh.vertices.map(([u,v,h])=>[u,v,v===4.75&&h===1.25?1.025:h])}
  }
  if(!mesh.path.endsWith('Polished piston shaft'))return mesh
  if(mesh.path.includes('/Bucket curl cylinder/')){
    return extendHiddenShaft(mesh,curlBase,curlHead,1.25,.18)
  }
  // The high carry stroke uncovers more of both lift rods. Lengthen only
  // their buried end, along the existing axis, to preserve both eye pins.
  if(mesh.path.includes(' boom lift cylinder/')){
    const u=mesh.path.includes('/Far boom lift cylinder/')?-.625:.125
    return extendHiddenShaft(mesh,[u,.875,1.125],[u,1.75,2.875],1.50,.23)
  }
  return mesh
}

function extendHiddenShaft(mesh:DevelopmentSourceMesh, from:V3, to:V3, cutoff:number, extension:number):DevelopmentSourceMesh {
  const base=new Vector3(...from)
  const axis=new Vector3(...to).sub(base).normalize()
  return {...mesh,vertices:mesh.vertices.map(point=>{
    const v=new Vector3(...point)
    if(v.clone().sub(base).dot(axis)<cutoff)v.addScaledVector(axis,-extension)
    return v.toArray()
  })}
}

export const excavatorLoading = {
  digYaw:0,
  bedRun:-.8521,
  pickupStart:4.85,
  pickupEnd:5.90,
  swingStart:8.25,
  dumpStart:15.35,
  dumpEnd:16.70,
  duration:26.85,
  passes:2,
} as const
const dig = excavatorLoading.digYaw
const truck = -58.704967

// Seconds, boom, stick, bucket curl, slew. Keep the arm above the bed
// before entering the truck's footprint and while pulling clear of it.
const frames = [
  [0,       0,   0,   0, dig],
  [2.30,    0,   0,   0, dig],
  [4.15,    4,   4, -35, dig],
  [4.90,    3,  10, -35, dig],
  [6.35,    1,  12,  24, dig],
  [excavatorLoading.swingStart, -37, -24, 34, dig],
  [13.85, -37, -24,  34, truck],
  [excavatorLoading.dumpStart, -34, 2, -63, truck],
  [excavatorLoading.dumpEnd, -34, 2, -63, truck],
  [18.20, -37, -24,  34, truck],
  [23.80, -37, -24,  34, dig],
  [25.30,  -8,   4,   0, dig],
  [excavatorLoading.duration, 0, 0, 0, dig],
] as const

export function excavatorAngles(time:number, activity:number) {
  // Keep the cut and placement on their marks at all positive amplitudes.
  const t=(time*MathUtils.clamp(activity,0,1))%excavatorLoading.duration
  const index=frames.findIndex(frame=>frame[0]>t)
  const start=frames[index-1],end=frames[index]
  const progress=MathUtils.smootherstep(t,start[0],end[0])
  const angle=(axis:1|2|3|4)=>MathUtils.degToRad(MathUtils.lerp(start[axis],end[axis],progress))
  return {time:t,lift:angle(1),crowd:angle(2),curl:angle(3),slew:angle(4)}
}

const partNames = [
  'upper deck', 'boom', 'stick', 'bucket', 'lift barrels', 'lift rods',
  'crowd barrel', 'crowd rod', 'curl barrel', 'curl rod', 'idler', 'power link',
] as const
type Part = typeof partNames[number]

export function developmentExcavatorParts(fixed:Linework, origin:V3) {
  const parts=Object.fromEntries(partNames.map(name=>[name,new Linework(fixed.spacing)])) as Record<Part,Linework>
  const workFor=(path:string)=>{
    if(path.endsWith('Slew bearing / Upper race'))return parts['upper deck']
    if(!path.startsWith('Rotating upperstructure/'))return fixed
    const rod=path.includes('/Piston rod and rod eye/')
    if(path.includes('boom lift cylinder/'))return parts[rod?'lift rods':'lift barrels']
    if(path.includes('/Crowd cylinder/'))return parts[rod?'crowd rod':'crowd barrel']
    if(path.includes('/Bucket curl cylinder/'))return parts[rod?'curl rod':'curl barrel']
    if(path.includes('/Heavy-duty pin-on digging bucket/')||path.endsWith('Near bucket mounting ear'))return parts.bucket
    if(path.includes('/H-shaped power link'))return parts['power link']
    if(/idler link$|common knuckle pin$/.test(path))return parts.idler
    if(path.includes('/Dipper stick assembly/')||path.includes('/Bucket curl mechanism/'))return parts.stick
    if(path.endsWith('Near boom-foot mounting ear')||path.includes('lift-cylinder clevis /'))return parts['upper deck']
    if(path.includes('/Reach boom assembly/')||path.includes('/Boom nose / Near clevis and stick pin/'))return parts.boom
    return parts['upper deck']
  }
  return {workFor,parts,origin}
}

const rotateAbout=(group:Group, pivot:Vector3, angle:number)=>{
  group.rotation.x=angle
  group.position.copy(pivot).applyQuaternion(group.quaternion).negate().add(pivot)
}

function pinCylinder(barrel:Group, rod:Group, base:Vector3, head:Vector3) {
  const original=head.clone().sub(base)
  const restAngle=Math.atan2(original.z,original.y)
  const restLength=original.length()
  const direction=new Vector3()
  return (movedHead:Vector3)=>{
    direction.copy(movedHead).sub(base)
    const angle=Math.atan2(direction.z,direction.y)-restAngle
    rotateAbout(barrel,base,angle)
    rotateAbout(rod,base,angle)
    rod.position.addScaledVector(direction,1-restLength/direction.length())
  }
}

export function mountDevelopmentExcavator(
  parent:Group, materials:InkMaterials, {parts,origin}:ReturnType<typeof developmentExcavatorParts>, anchor:Vector3,
) {
  const groups=Object.fromEntries(partNames.map(name=>{
    const group=new Group()
    group.name='Development excavator / '+name
    addPaintedLinework(group,parts[name],materials)
    group.children.forEach(child=>{child.name=group.name+' / '+child.name})
    return [name,group]
  })) as Record<Part,Group>
  const { 'upper deck':deck, boom, stick, bucket, idler, 'power link':power }=groups
  parent.add(deck)
  deck.add(boom,groups['lift barrels'],groups['lift rods'])
  boom.add(stick,groups['crowd barrel'],groups['crowd rod'])
  stick.add(bucket,idler,power,groups['curl barrel'],groups['curl rod'])

  const originVector=new Vector3(...origin)
  const point=([u,v,h]:V3)=>new Vector3(u,h,v).multiplyScalar(developmentVehicleScale).add(originVector)
  const boomFoot=point([-.25,.5,1.125]), stickPin=point([-.25,3.625,3.25])
  const bucketPin=point(bucketHinge), drivePin=point([-.25,4.625,1.375])
  const idlerPin=point([-.25,4.375,1.875]), knuckle=point(curlHead)
  const liftHead=point([-.25,1.75,2.875]), crowdHead=point([-.25,3.875,3.625])
  const liftCylinder=pinCylinder(groups['lift barrels'],groups['lift rods'],point([-.25,.875,1.125]),liftHead)
  const crowdCylinder=pinCylinder(groups['crowd barrel'],groups['crowd rod'],point([-.25,1.875,3.75]),crowdHead)
  const curlCylinder=pinCylinder(groups['curl barrel'],groups['curl rod'],point(curlBase),knuckle)
  const idlerLength=idlerPin.distanceTo(knuckle), linkLength=knuckle.distanceTo(drivePin)
  const restAnchor=anchor.clone()
  const movePin=new Vector3(), drive=new Vector3(), direction=new Vector3(), joint=new Vector3()
  const rotationBetween=(pivot:Vector3,from:Vector3,to:Vector3)=>
    Math.atan2(to.z-pivot.z,to.y-pivot.y)-Math.atan2(from.z-pivot.z,from.y-pivot.y)

  function animate(time:number,activity:number) {
    const pose=excavatorAngles(time,activity)
    deck.rotation.y=pose.slew
    deck.position.copy(originVector).applyQuaternion(deck.quaternion).negate().add(originVector)
    rotateAbout(boom,boomFoot,pose.lift)
    rotateAbout(stick,stickPin,pose.crowd)
    rotateAbout(bucket,bucketPin,pose.curl)
    liftCylinder(movePin.copy(liftHead).applyQuaternion(boom.quaternion).add(boom.position))
    crowdCylinder(movePin.copy(crowdHead).applyQuaternion(stick.quaternion).add(stick.position))

    // Close the four-bar at its two real link lengths. Keep the intersection
    // on the same side of the line between pins as the authored knuckle.
    drive.copy(drivePin).applyQuaternion(bucket.quaternion).add(bucket.position)
    direction.copy(drive).sub(idlerPin)
    const span=direction.length()
    direction.divideScalar(span)
    const along=(idlerLength**2-linkLength**2+span**2)/(2*span)
    const offset=Math.sqrt(Math.max(0,idlerLength**2-along**2))
    joint.copy(idlerPin).addScaledVector(direction,along)
    joint.y+=direction.z*offset
    joint.z-=direction.y*offset
    rotateAbout(idler,idlerPin,rotationBetween(idlerPin,knuckle,joint))
    rotateAbout(power,drivePin,rotationBetween(drive,movePin.copy(knuckle).add(drive).sub(drivePin),joint))
    power.position.add(drive).sub(drivePin)
    curlCylinder(joint)
    anchor.copy(restAnchor).applyQuaternion(deck.quaternion).add(deck.position)
    return pose.time
  }

  return {animate,bucket}
}
