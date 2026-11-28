import { Color, Group, MathUtils, Vector3, type Object3D } from 'three'
import { Linework, type InkMaterials, type V3 } from './linework'
import { addPaintedLinework } from './paletteLinework'
import { developmentVehicleScale } from './developmentVehicles'

type Spot = readonly [x: number, z: number]
type HeightAt = (x: number, z: number) => number
const earth = new Color('#9B9A8B')
const rock = new Color('#777E78')
const mix = MathUtils.lerp
const clamp = (value: number) => MathUtils.clamp(value, 0, 1)

function face(work: Linework, vertices: V3[], colour: Color, shade: number) {
  const paint = work.layers.structure.faceColors
  const start = paint.length
  work.face(vertices)
  for (let i = start; i < paint.length; i += 3) {
    paint[i] = colour.r * shade
    paint[i + 1] = colour.g * shade
    paint[i + 2] = colour.b * shade
  }
}

function mound(work: Linework, [x,z]: Spot, heightAt: HeightAt, radius: number, height: number, phase: number) {
  const y = heightAt(x,z) + height
  const side = Array.from({ length: 7 }, (_,i) => {
    const a = phase + i * Math.PI * 2 / 7
    const r = radius * [1,.84,.96,.9,1,.86,.93][i]
    return [Math.cos(a) * r, Math.sin(a) * r] as const
  })
  const base: V3[] = side.map(([dx,dz]) => [x+dx,heightAt(x+dx,z+dz)-.015,z+dz])
  const top: V3[] = side.map(([dx,dz]) => [x+dx*.44,y,z+dz*.44])
  face(work, base, earth, .62)
  face(work, [...top].reverse(), earth, 1)
  for (const [i, lower] of base.entries()) {
    const next = (i + 1) % base.length
    face(work, [lower,top[i],top[next],base[next]], earth, .69 + (i % 4)*.07)
  }
  work.path(base.map(([px,,pz]) => [px,heightAt(px,pz)+.012,pz]), 'structure', true, false)
  work.path(top, 'structure', true, false)
  return y
}

function clast(work = new Linework(), mount = (point: V3) => point) {
  const top = mount([.18, .7, -.12])
  const bottom = mount([-.08,-.6,.07])
  const ring: V3[] = [[-.82,.08,-.37],[.05,.01,-.83],[.84,-.1,-.21],[.55,.07,.72],[-.58,-.12,.59]]
  const seatedRing = ring.map(mount)
  for (const [i, point] of seatedRing.entries()) {
    const next = seatedRing[(i + 1) % seatedRing.length]
    face(work, [top,next,point], rock, .81 + i*.045)
    face(work, [bottom,point,next], rock, .65 + i*.04)
  }
  work.path(seatedRing,'structure',true,false)
  return work
}

/** Keep the supply on the finished working floor and the accumulating load
 * in the truck's authored Studio frame. The heap follows the truck on the ramp. */
export function mountDevelopmentExcavatorSpoil(
  parent: Group,
  materials: InkMaterials,
  heightAt: HeightAt,
  origin: V3,
  bucket: Object3D,
  supply: Spot,
  loadFrame: Object3D,
  bedRun = -.75,
  bedMaterials = materials,
) {
  const group = new Group()
  group.name = 'Development / Excavator spoil'
  group.visible = false
  parent.add(group)

  const floor = heightAt(...supply)
  const supplyMaterial = new Linework()
  const supplyTop = mound(supplyMaterial,supply,heightAt,1.48,.57,.1)
  addPaintedLinework(group,supplyMaterial,materials)

  // The source bed floor is h = 1.625 - .25v. Grow the load normal to
  // that plane so its full footprint remains supported.
  const scale = developmentVehicleScale
  const centerRun = MathUtils.clamp(bedRun,-2,.4)
  const bedDepth = Math.min((centerRun+2.7)*scale,(.9-centerRun)*scale-.36)
  const heap = new Group()
  heap.name = 'Development / Haul truck bed load'
  heap.visible = false
  heap.position.set(0,scale*(1.625-.25*centerRun)+.01,scale*centerRun)
  heap.rotation.x = Math.atan(.25)
  const bedMaterial = new Linework()
  mound(bedMaterial,[0,0],()=>0,1,1,.55)
  for (const [x,z,size] of [[-.17,-.08,.12],[.13,.12,.16],[-.03,.21,.10],[.16,-.18,.13]]) {
    clast(bedMaterial, ([u,h,v]) => [x+u*size,.95+h*size,z+v*size])
  }
  addPaintedLinework(heap,bedMaterial,bedMaterials)
  heap.children.forEach(child=>{child.name=heap.name+' / '+child.name})
  loadFrame.add(heap)

  const model = new Group()
  addPaintedLinework(model,clast(),materials)
  const source = new Vector3(...origin)
  const point = (u:number, v:number, h:number) => new Vector3(u,h,v).multiplyScalar(scale).add(source)
  const rocks = [
    { u:-.49, v:4.34, h:.64, dx:-.36, dz:.08, size:.36, delay:0 },
    { u:-.23, v:4.26, h:.69, dx:.24, dz:-.31, size:.43, delay:.10 },
    { u:.04, v:4.33, h:.64, dx:.21, dz:.29, size:.34, delay:.20 },
  ].map(({u,v,h,dx,dz,size,delay},i) => {
    const object = model.clone()
    object.name = 'Excavated stone ' + (i + 1)
    object.children.forEach(child=>{child.name=object.name+' / '+child.name})
    group.add(object)
    return {
      object, size, delay, dx, dz,
      start:new Vector3(supply[0]+dx,supplyTop+size*.6,supply[1]+dz),
      bowl:point(u,v,h),
      mouth:point(u,3.80,.84),
    }
  })

  const bowl = new Vector3(), lip = new Vector3(), end = new Vector3()
  const fallProgress = (dump:number, delay:number) => clamp((dump-delay)/.80)
  return (pickup: number, dump: number, active: boolean, loadIndex: number) => {
    group.visible = active
    heap.visible = false
    if (!active) return
    const loaded = MathUtils.clamp(loadIndex,0,1) + rocks.reduce(
      (sum,{delay})=>sum+MathUtils.smoothstep(fallProgress(dump,delay),.90,1)/rocks.length,0,
    )
    const firstLoad = MathUtils.smoothstep(loaded,0,1)
    const secondLoad = MathUtils.smoothstep(loaded,1,2)
    heap.visible = loaded > .002
    heap.scale.set(
      1.1+.6*firstLoad+.65*secondLoad,
      .79*firstLoad+.64*secondLoad,
      Math.min(bedDepth,1.2+.8*firstLoad+.75*secondLoad),
    )
    heap.updateWorldMatrix(true,false)
    bucket.updateWorldMatrix(true,false)

    for (const {object,size,delay,dx,dz,start,bowl:restBowl,mouth:restLip} of rocks) {
      const take = clamp((pickup-delay)/.80)
      const drop = fallProgress(dump,delay)
      bowl.copy(restBowl).applyMatrix4(bucket.matrixWorld)
      lip.copy(restLip).applyMatrix4(bucket.matrixWorld)
      if (drop > .22) {
        end.set(dx/heap.scale.x,1,dz/heap.scale.z).applyMatrix4(heap.matrixWorld)
        end.y += size*.6
        const t = (drop-.22)/.78
        object.position.lerpVectors(lip,end,t)
        object.position.y = mix(lip.y,end.y,t*t)
      } else if (drop > 0) {
        object.position.lerpVectors(bowl,lip,drop/.22)
      } else if (take < .64) {
        object.position.lerpVectors(start,lip,MathUtils.smoothstep(take,0,.64))
      } else {
        object.position.lerpVectors(lip,bowl,MathUtils.smoothstep(take,.64,1))
      }
      const exposed = 1-MathUtils.smoothstep(drop,.94,1)
      const tumble = drop*(1-MathUtils.smoothstep(drop,.84,1))
      object.rotation.set(tumble*3.4,delay*12,tumble*1.7)
      object.visible = exposed > .001
      object.scale.setScalar(size*exposed)
      object.position.y = Math.max(object.position.y,floor+size*.6)
    }
  }
}
