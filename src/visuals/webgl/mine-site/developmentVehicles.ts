import { Color, Vector3 } from 'three'
import { Linework, type BatchRange, type Ink, type V3 } from './linework'
import { developmentOccurrence } from './developmentLayout'
import { siteToWorld } from './siteLayout'
import { developmentExcavatorDatum } from './developmentTerrain'
import source from './developmentVehicleSource.json'

export const developmentVehicleKinds = [
  'mine-haul-truck', 'mine-haul-truck-descending', 'excavator-tracked',
  'wheel-loader-compact', 'mobile-telescopic-crane', 'crusher-and-conveyor',
] as const
export type DevelopmentVehicleKind = typeof developmentVehicleKinds[number]

type Shape = {
  name: string
  tag: string
  attrs: { fill?: string; stroke?: string; 'stroke-width'?: string }
  world?: V3[]
  decorative?: boolean
  surface?: string
  sourceNode?: string
}
type Tyre = { axleCenter: V3; radius: number; componentId: string; sourceNode?: string; ownerId?: string }
export type DevelopmentSourceMesh = {
  id: string
  path: string
  vertices: V3[]
  faces: [indices: number[], paint: string, outline?: string][]
  lines?: [indices: number[], paint: string][]
  host?: string
}
type VehicleAnchor = 'cab' | 'body' | 'discharge' | 'receiverEntry'
type Assembly = { name: string; shapes: Shape[]; instance?: Tyre }
type Definition = {
  masterId: string
  groundAnchor: [number, number]
  parts: Assembly[]
  meshes?: DevelopmentSourceMesh[]
  contacts?: V3[]
  anchors?: Partial<Record<VehicleAnchor, V3>>
}
export const developmentVehicleSource = source as unknown as Record<DevelopmentVehicleKind, Definition>

/** Match the Development drawing's asset-to-site proportions. Its 30.1521 px
 * ground-depth basis is mapped into the expanded PSA Studio site. */
export const developmentVehicleScale = 3

export const developmentVehiclePlacements = Object.fromEntries(developmentVehicleKinds.map(kind=>{
  const {id,x,y}=developmentOccurrence(kind)
  const [u,v]=developmentVehicleSource[kind].groundAnchor
  return [kind,{instanceId:id,groundPoint:[x+u,y+v]}]
})) as Record<DevelopmentVehicleKind,{instanceId:string;groundPoint:[number,number]}>

const structure = '#ccd7df'
const tyrePaint = '#8296a4'
const rimPaint = '#edf1f4'
const depth = 1 / 64
const tolerance = 1e-6
const view = new Vector3(1, 1, 1)
const colors = new Map<string,Color>()
const solidSide = /^(.*) \/ (?:Continuous outer crawler belt|Outer track belt|Near formed side plate|Continuous near side|Near side shell|Near sloped shell|Continuous near web|Far cradle face)$/
const cuboidFace = /^(.*) \/ (Near side(?: panel| face)?|Far side|Rear end|Forward (?:panel|end)|Positive-u end face|Negative-u end|Top surface|Upper surface|Top|Underside)$/
const glazing = /windscreen|glazing|(?:side|door) window/i
const faceKey = (points:V3[]) => points.map(p=>p.map(n=>n.toFixed(6)).join(',')).sort().join('|')
const sourceId = (name:string) => name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
const normal = (p:V3[]) => {
  const n=new Vector3()
  for(let i=0;i<p.length;i++)n.add(new Vector3(...p[i]).cross(new Vector3(...p[(i+1)%p.length])))
  return n.normalize()
}
const centroid = (points:V3[]) => points.reduce((sum,p)=>sum.add(new Vector3(...p)),new Vector3()).multiplyScalar(1/points.length)
const move = (p:V3, direction:Vector3, distance:number):V3 => new Vector3(...p).addScaledVector(direction,distance).toArray()
const towardCamera = (p:V3[]) => {
  const n=normal(p)
  return n.dot(view)<0?n.negate():n
}
const sourceToVehicle = ([u,v,z]:V3):V3 => [u*developmentVehicleScale,z*developmentVehicleScale,v*developmentVehicleScale]

function inkFor(color:string|undefined):Ink {
  return color?.toLowerCase()==='#f86400'?'activity':'structure'
}

function drawFace(work:Linework, points:V3[], color:string, ink:Ink) {
  let paint=colors.get(color)
  if(!paint){paint=new Color(color);colors.set(color,paint)}
  const layer=work.layers[ink]
  const start=layer.faceColors.length
  work.face(points,ink)
  for(let i=start;i<layer.faceColors.length;i+=3){
    layer.faceColors[i]=paint.r
    layer.faceColors[i+1]=paint.g
    layer.faceColors[i+2]=paint.b
  }
}

function closedSection(first:V3[],second:V3[]) {
  const flip=normal(first).dot(centroid(second).sub(centroid(first)))>0
  const a=flip?[...first].reverse():first
  const b=flip?[...second].reverse():second
  const faces=[a,[...b].reverse()]
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    faces.push([a[i],b[i],b[j],a[j]])
  }
  return faces
}

function pushRanges(work:Linework,range:Omit<BatchRange,'start'|'count'>,run:()=>void) {
  const begins=Object.fromEntries((['structure','activity'] as const).map(ink=>[ink,{
    faces:work.layers[ink].faces.length/3,
    lines:work.layers[ink].lines.length/3,
    dots:work.layers[ink].dots.length/3,
  }])) as Record<'structure'|'activity',Record<'faces'|'lines'|'dots',number>>
  run()
  for(const ink of ['structure','activity'] as const)for(const primitive of ['faces','lines','dots'] as const){
    const start=begins[ink][primitive]
    const count=work.layers[ink][primitive].length/3-start
    if(count)(work.ranges[ink][primitive]??=[]).push({...range,start,count})
  }
}

function rectSolid(sides:Shape[],grade:number) {
  if(![3,6].includes(sides.length)||sides.some(s=>s.world?.length!==4))return null
  // The descending pose snaps the profile after pitching. Its unchanged
  // transverse width still gives a closed prism without reinterpreting it as
  // an upright bounding box.
  if(grade!==0){
    const side=sides.find(s=>s.name.endsWith(' / Near side panel'))
    return side?prismFor(side,sides.filter(s=>s!==side)):null
  }
  const points=sides.flatMap(s=>s.world!)
  const bounds=[0,1,2].map(axis=>[Math.min(...points.map(p=>p[axis])),Math.max(...points.map(p=>p[axis]))])
  if(bounds.some(([min,max])=>max-min<tolerance))return null
  if(points.some(p=>p.some((v,axis)=>bounds[axis].every(n=>Math.abs(n-v)>tolerance))))return null
  const [u,v,z]=bounds
  const ring=(h:number):V3[]=>[[u[0],v[0],h],[u[1],v[0],h],[u[1],v[1],h],[u[0],v[1],h]]
  return closedSection(ring(z[0]),ring(z[1]))
}

function prismFor(side:Shape, related:Shape[]) {
  const points=side.world!
  const axis=[0,1].find(k=>points.every(p=>Math.abs(p[k]-points[0][k])<tolerance))
  if(axis===undefined)return null
  // The opposite plane is measured from the matching visible top face, so
  // track width and boom width come from the same source parts as the profile.
  const top=related.find(s=>s.world?.some(p=>Math.abs(p[axis]-points[0][axis])>tolerance))
  if(!top?.world)return null
  const other=top.world.find(p=>Math.abs(p[axis]-points[0][axis])>tolerance)![axis]
  const opposite=points.map(p=>p.map((n,k)=>k===axis?other:n) as V3)
  return closedSection(points,opposite)
}

function circle(center:V3,axis:Vector3,radius:number,phase=0):V3[] {
  // Retain the same 24-sided round profile as the shared source wheel master.
  const n=axis.clone().normalize()
  const a=new Vector3(0,0,1).addScaledVector(n,-n.z)
  if(a.lengthSq()<tolerance)a.set(0,1,0).addScaledVector(n,-n.y)
  a.normalize()
  const b=new Vector3().crossVectors(n,a)
  return Array.from({length:24},(_,i)=>{
    const t=phase+2*Math.PI*i/24
    return new Vector3(...center).addScaledVector(a,radius*Math.cos(t)).addScaledVector(b,radius*Math.sin(t)).toArray()
  })
}

function tube(a:V3,b:V3,radius:number) {
  const axis=new Vector3(...b).sub(new Vector3(...a)).normalize()
  return closedSection(circle(a,axis,radius),circle(b,axis,radius))
}

export type DevelopmentVehicleMount = { origin:V3; yaw:number; scale?:number }
type Mounted = DevelopmentVehicleMount
const isolate:Mounted = { origin:[0,0,0],yaw:0 }
function mountPoint(native:V3,mount:Mounted):V3 {
  const [x,y,z]=sourceToVehicle(native).map(value=>value*(mount.scale??1))
  const c=Math.cos(mount.yaw),s=Math.sin(mount.yaw)
  return [mount.origin[0]+x*c-z*s,mount.origin[1]+y,mount.origin[2]+x*s+z*c]
}

function contactPoints(kind:DevelopmentVehicleKind):V3[] {
  const def=developmentVehicleSource[kind]
  if(def.contacts)return def.contacts
  const slope=kind==='mine-haul-truck-descending'?.1:0
  const bearingNormal=new Vector3(0,slope,1).normalize()
  const tyres=def.parts.flatMap(p=>p.instance?.axleCenter?[move(p.instance.axleCenter,bearingNormal,-p.instance.radius)]:[])
  // The crawler datum uses the ends of the bottom run, in both source sides.
  const feet=def.parts.flatMap(p=>p.shapes.filter(s=>/ground pad|outer track belt|continuous outer crawler belt/i.test(s.name)&&s.world).flatMap(s=>s.world!.filter(v=>Math.abs(v[2])<tolerance)))
  return [...tyres,...feet]
}

function bearingDatum(contacts:V3[],ground:(x:number,z:number)=>number,mount:Mounted) {
  if(!contacts.length)return mount.origin[1]
  const adjustment=contacts.map(contact=>{
    const [x,y,z]=mountPoint(contact,mount)
    return ground(x,z)-y
  }).filter(Number.isFinite)
  return adjustment.length?mount.origin[1]+Math.max(...adjustment):mount.origin[1]
}

/** Seat authored contact points on the same finished terrain used by the scene. */
export function settleDevelopmentVehicle(kind:DevelopmentVehicleKind,ground:(x:number,z:number)=>number,
  mount:DevelopmentVehicleMount):DevelopmentVehicleMount {
  const [x,,z]=mount.origin
  return {...mount,origin:[x,bearingDatum(contactPoints(kind),ground,mount),z]}
}

/** Use the same Development ground query that emitted the visible ramp and pad. */
export function mountDevelopmentVehicle(kind:DevelopmentVehicleKind,ground:(x:number,z:number)=>number,
  floorHeight:number,rampTruck:V3,rampDirection:number,groundPoint?:readonly [number,number]):Mounted {
  if(kind==='mine-haul-truck-descending'){
    const mount={origin:rampTruck,yaw:rampDirection+Math.PI/2}
    return {...mount,origin:[rampTruck[0],bearingDatum(contactPoints(kind),ground,mount),rampTruck[2]]}
  }
  const [px,py]=groundPoint??developmentVehiclePlacements[kind].groundPoint
  if(!groundPoint&&kind==='excavator-tracked')return {origin:[developmentExcavatorDatum[0],floorHeight,developmentExcavatorDatum[2]],yaw:0}
  let origin=siteToWorld(px,py)
  const contacts=contactPoints(kind)
  for(let i=0;i<4;i++){
    origin=siteToWorld(px,py,bearingDatum(contacts,ground,{origin,yaw:0}))
  }
  return {origin,yaw:0}
}

export function emitDevelopmentVehicle(work:Linework,kind:DevelopmentVehicleKind,instanceId:string,mount:Mounted=isolate, partWork?:(path:string)=>Linework, correctMesh?:(mesh:DevelopmentSourceMesh)=>DevelopmentSourceMesh) {
  const fixedWork=work
  const def=developmentVehicleSource[kind]
  const slope=kind==='mine-haul-truck-descending'?.1:0
  const point=(p:V3)=>mount===isolate?sourceToVehicle(p):mountPoint(p,mount)
  const part=(path:string,partId:string,run:()=>void,featureId?:string)=>pushRanges(work,{
    sourceInstanceId:instanceId,masterId:def.masterId,partId,sourcePath:path,featureId,hostPartId:featureId?partId:undefined,
  },run)
  function solid(id:string,path:string,faces:V3[][],color:string,ink:Ink='structure',sourceFaces:Shape[]=[],outlineInk:Ink=ink){
    part(path,id,()=>{
      const paintByFace=new Map(sourceFaces.map(s=>[faceKey(s.world!),s.attrs.fill]))
      const emittedEdges=new Map<string,{a:V3;b:V3;normal:Vector3;crease:boolean}>()
      for(const f of faces){
        drawFace(work,f.map(point).reverse(),paintByFace.get(faceKey(f))??color,ink)
        for(let i=0;i<f.length;i++){
          const a=f[i],b=f[(i+1)%f.length],key=faceKey([a,b])
          const edge=emittedEdges.get(key)
          const faceNormal=normal(f)
          if(!edge)emittedEdges.set(key,{a,b,normal:faceNormal,crease:false})
          else if(edge.normal.dot(faceNormal)<Math.cos(Math.PI/5))edge.crease=true
        }
      }
      for(const {a,b,crease} of emittedEdges.values())if(crease)work.line(point(a),point(b),outlineInk)
    })
  }
  const ownerId=(id:string)=>kind+'.'+id
  for(const sourceMesh of def.meshes??[]){
    const mesh=correctMesh?.(sourceMesh)??sourceMesh
    work=partWork?.(mesh.path)??fixedWork
    part(mesh.path,ownerId(mesh.host??mesh.id),()=>{
      const edges=new Map<string,{a:number;b:number;normal:Vector3;outline?:string;shared?:boolean;crease?:boolean}>()
      const vertices=mesh.vertices.map(point)
      for(const [indices,paint,outline] of mesh.faces){
        drawFace(work,indices.map(i=>vertices[i]).reverse(),paint,inkFor(paint))
        const n=normal(indices.map(i=>mesh.vertices[i]))
        for(let i=0;i<indices.length;i++){
          const a=indices[i],b=indices[(i+1)%indices.length],key=a<b?a+','+b:b+','+a
          const edge=edges.get(key)
          if(edge){
            edge.shared=true
            edge.outline??=outline
            if(edge.normal.dot(n)<Math.cos(Math.PI/5))edge.crease=true
          }else edges.set(key,{a,b,normal:n,outline})
        }
      }
      for(const edge of edges.values())if(edge.outline&&(edge.crease||!edge.shared))
        work.line(vertices[edge.a],vertices[edge.b],inkFor(edge.outline))
      for(const [indices,paint] of mesh.lines??[]){
        const ink=inkFor(paint)
        if(kind==='crusher-and-conveyor'&&mesh.id==='main-discharge-conveyor-continuous-discharge-belt'&&ink==='activity'){
          // Seat the two source strokes on the grey belt. A narrow return
          // on the belt's edge keeps the paint readable from a shallow view.
          const [a,b]=indices.map(i=>mesh.vertices[i])
          const inward=Math.sign(def.anchors!.discharge![1]-a[1])
          const strip=(p:V3,inset:number,rise:number)=>point([p[0],p[1]+inward*inset,p[2]+rise])
          const start=strip(a,-.001,.002),end=strip(b,-.001,.002)
          const top=[start,end,strip(b,1/32,.002),strip(a,1/32,.002)]
          const side=[start,strip(a,-.001,-.017),strip(b,-.001,-.017),end]
          for(const face of [top,side])work.face(inward>0?face.reverse():face,ink)
          work.line(strip(a,-.008,.003),strip(b,-.008,.003),ink)
        }else work.path(indices.map(i=>vertices[i]),ink)
      }
    },mesh.host?ownerId(mesh.id):undefined)
  }

  work=fixedWork
  const pairedAxles=new Map<string,Tyre[]>()
  const loaderBucketNormal=new Vector3(0,3,1).normalize()
  const loaderBackLimit=6.5/Math.sqrt(10)-depth
  const signedBucketDistance=(point:V3)=>new Vector3(...point).dot(loaderBucketNormal)-loaderBackLimit
  function behindLoaderBucket(shape:Shape):Shape {
    const points=shape.world
    if(!points?.length)return shape
    if(shape.name==='Bucket coupler / Attachment backplate on bucket'){
      return {...shape,world:points.map(p=>move(p,loaderBucketNormal,-depth))}
    }
    if(!points.some(p=>signedBucketDistance(p)>tolerance))return shape
    if(/Cylindrical surface/.test(shape.name)&&points.length===48){
      const rings=[points.slice(0,24),points.slice(24)]
      const direction=centroid(rings[1]).sub(centroid(rings[0])).normalize()
      const angle=direction.dot(loaderBucketNormal)
      if(Math.abs(angle)<tolerance)return shape
      return {...shape,world:rings.flatMap(ring=>ring.some(p=>signedBucketDistance(p)>tolerance)
        ?ring.map(p=>move(p,direction,-signedBucketDistance(p)/angle)):ring)}
    }
    const clipped:V3[]=[]
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length]
      const da=signedBucketDistance(a),db=signedBucketDistance(b)
      if(da<=tolerance)clipped.push(a)
      if((da>tolerance)!==(db>tolerance)){
        const t=da/(da-db)
        clipped.push(a.map((n,axis)=>n+(b[axis]-n)*t) as V3)
      }
    }
    return {...shape,world:clipped}
  }
  for(const group of def.parts){
    const shapes=kind==='wheel-loader-compact'&&/^(Far lift arm|Near lift arm|HPL-V bucket coupler|Bucket-tilt connecting link)$/.test(group.name)
      ?group.shapes.map(behindLoaderBucket):group.shapes
    const id=ownerId(group.instance?.ownerId??sourceId(group.name))
    const path=group.name
    work=partWork?.(path)??fixedWork
    if(group.instance?.axleCenter){
      const {axleCenter:center,radius:r}=group.instance
      const ring=(offset:number,radius:number)=>circle([center[0]+offset,center[1],center[2]],new Vector3(1,0,0),radius,-Math.atan(slope))
      const outerA=ring(-.3*r,r),outerB=ring(.3*r,r),innerA=ring(-.3*r,.56*r),innerB=ring(.3*r,.56*r)
      // Annular tyre tread, two sidewalls and inner seat. Rim and tyre remain
      // independent, with a common cylindrical contact at the source rim OD.
      part(path,id+'.tyre',()=>{
        for(let i=0;i<outerA.length;i++){
          const j=(i+1)%outerA.length
          drawFace(work,[outerA[i],outerA[j],outerB[j],outerB[i]].map(point).reverse(),tyrePaint,'structure')
          drawFace(work,[innerA[i],innerB[i],innerB[j],innerA[j]].map(point).reverse(),tyrePaint,'structure')
          drawFace(work,[outerA[i],innerA[i],innerA[j],outerA[j]].map(point).reverse(),structure,'structure')
          drawFace(work,[outerB[i],outerB[j],innerB[j],innerB[i]].map(point).reverse(),structure,'structure')
        }
        work.path(outerA.map(point),'structure',true).path(outerB.map(point),'structure',true)
      })
      part(path,id+'.rim',()=>{
        for(const face of closedSection(innerA,innerB))drawFace(work,face.map(point).reverse(),rimPaint,'structure')
        work.path(innerA.map(point),'structure',true).path(innerB.map(point),'structure',true)
      })
      if(!def.meshes){
        const axleKey=center.slice(1).map(v=>v.toFixed(5)).join(',')
        const pair=pairedAxles.get(axleKey)??[]
        pair.push(group.instance)
        pairedAxles.set(axleKey,pair)
      }
      continue
    }

    const owners=new Map<Shape,string>()
    const queuedFeatures:Shape[]=[]
    
    const cuboids=new Map<string,Shape[]>()
    for(const shape of shapes){
      const prefix=cuboidFace.exec(shape.name)?.[1]
      if(!prefix||!shape.world?.length)continue
      const siblings=cuboids.get(prefix)??[]
      siblings.push(shape)
      cuboids.set(prefix,siblings)
    }
    for(const [label,sides] of cuboids){
      const faces=rectSolid(sides,slope)
      if(!faces)continue
      const owner=`${id}.${sourceId(label)}`
      solid(owner,`${path}/${label}`,faces,structure,'structure',sides)
      sides.forEach(s=>owners.set(s,owner))
    }
    for(const shape of shapes){
      const prefix=solidSide.exec(shape.name)?.[1]
      if(!prefix||!shape.world||owners.has(shape))continue
      const attached=shapes.filter(s=>s!==shape&&s.name.startsWith(prefix+' / ')&&/(?:upper|track shoes|(?:track|tread) return|continuous top face|near cradle face)/i.test(s.name)&&s.world?.length)
      // Loader cab width is evidenced by its source front shell.
      if(shape.name==='Cab / Near side shell')attached.push(...shapes.filter(s=>s.name==='Cab / Sloped front shell'))
      if(shape.name==='Cab door / Near sloped shell')attached.push(...shapes.filter(s=>/Cab roof \/ Opaque upper skin|Cab front \/ Raked windscreen surround/.test(s.name)))
      const faces=prismFor(shape,attached)
      if(!faces)continue
      const owner=`${id}.${sourceId(prefix)}`
      solid(owner,`${path}/${prefix}`,faces,shape.attrs.fill??structure,inkFor(shape.attrs.fill),[shape,...attached],inkFor(shape.attrs.stroke))
      for(const member of [shape,...attached])owners.set(member,owner)
    }

    for(const shape of shapes){
      if(owners.has(shape)||!shape.world||shape.world.length<2)continue
      const coordinates=shape.world
      const ink=inkFor(shape.attrs.fill), outline=inkFor(shape.attrs.stroke)
      const color=shape.attrs.fill&&shape.attrs.fill!=='none'?shape.attrs.fill:structure
      const shapePath=`${path}/${shape.name}`
      const memberId=`${id}.${sourceId(shape.name)}`
      if((shape.surface==='cylinder-wall'||/Cylindrical surface/.test(shape.name))&&coordinates.length===48){
        // The source uses a projected hull for the SVG, but retains both 3D
        // rings. Join the actual coaxial rings instead of rendering the hull.
        const cap=shapes.find(s=>s.name===shape.name.replace(/Cylindrical wall$/,'Circular end face')&&s!==shape&&s.world?.length===24)
        if(cap)owners.set(cap,memberId)
        owners.set(shape,memberId)
        solid(memberId,shapePath,closedSection(coordinates.slice(0,24),coordinates.slice(24)),color,ink,cap?[cap]:[],outline)
      }else if(/Circular end face|Circular pin end/.test(shape.name)&&coordinates.length===24){
        const n=towardCamera(coordinates)
        owners.set(shape,memberId)
        solid(memberId,shapePath,closedSection(coordinates,coordinates.map(p=>move(p,n,-.08))),color,ink,[],outline)
      }else if(shape.tag==='polyline'||coordinates.length===2){
        if(/cylinder.*(?:barrel|rod|piston)|hoist.*wire rope|exhaust stack/i.test(shape.name)){
          const radius=(Number(shape.attrs['stroke-width'])||2)/(2*52.225)
          owners.set(shape,memberId)
          for(let i=1;i<coordinates.length;i++)
            solid(i===1?memberId:`${memberId}.link-${i}`,shapePath,tube(coordinates[i-1],coordinates[i],radius),
              shape.attrs.stroke??structure,outline)
        }else queuedFeatures.push(shape)
      }else if(glazing.test(shape.name)||/radiator.*grille|recessed ventilation panel|^Counterweight \/ Integrated near corner$/i.test(shape.name)){
        queuedFeatures.push(shape)
      }else{
        const n=towardCamera(coordinates)
        owners.set(shape,memberId)
        solid(memberId,shapePath,closedSection(coordinates,coordinates.map(p=>move(p,n,-depth))),color,ink,[],outline)
      }
    }
    for(const feature of queuedFeatures){
      const points=feature.world!
      const featurePath=`${path}/${feature.name}`
      const featureId=`${id}.${sourceId(feature.name)}`
      const center=centroid(points)
      // Find the actual face plane that hosts a glazing panel or line. Use the
      // nearest material owner when the projection source rounds a detail.
      const host=[...owners].map(([shape,owner])=>{
        const plane=shape.world!
        const n=normal(plane)
        const surfaceCenter=centroid(plane)
        const planeDistance=Math.abs(center.clone().sub(surfaceCenter).dot(n))
        return {owner,n:towardCamera(plane),planeOrigin:surfaceCenter,score:center.distanceTo(surfaceCenter)+8*planeDistance}
      }).sort((a,b)=>a.score-b.score)[0]
      const ink=inkFor(feature.attrs.stroke)
      if(!host&&feature.tag==='polyline'){
        const radius=(Number(feature.attrs['stroke-width'])||2)/(2*52.225)
        for(let i=1;i<points.length;i++)if(new Vector3(...points[i]).distanceTo(new Vector3(...points[i-1]))>tolerance)
          solid(`${featureId}.link-${i}`,featurePath,tube(points[i-1],points[i],radius),feature.attrs.stroke??structure,ink)
        continue
      }
      const fill=feature.attrs.fill
      const isFace=feature.tag!=='polyline'&&points.length>2
      const position=points.map(p=>{
        if(!host)return point(p)
        // Source grids can snap glazing and its panel independently. Seat a
        // face feature on its host along the comparison camera ray, so its
        // locked projection stays the same while its reverse view stays flush.
        const rayNormal=host.n.dot(view)
        const distance=isFace&&Math.abs(rayNormal)>tolerance
          ?host.planeOrigin.clone().sub(new Vector3(...p)).dot(host.n)/rayNormal
          :0
        return point(move(move(p,view,distance),host.n,.002))
      })
      part(featurePath,host?.owner??id,()=>{
        if(isFace&&fill&&fill!=='none')drawFace(work,position,fill,inkFor(fill))
        work.path(position,ink,isFace)
      },featureId)
    }
  }
  work=fixedWork
  for(const [axle,pair] of pairedAxles){
    if(pair.length<2)continue
    const centres=pair.map(w=>w.axleCenter).sort((a,b)=>a[0]-b[0])
    const path=`Running gear / axle ${axle}`
    const radius=Math.min(...pair.map(w=>w.radius))*.16
    solid(`${kind}.axle.${axle}`,path,tube(centres[0],centres.at(-1)!,radius),tyrePaint)
  }

  const anchors:Partial<Record<VehicleAnchor,V3>>={}
  for(const [name,native] of Object.entries(def.anchors??{}))
    anchors[name as VehicleAnchor]=point(native)
  if(kind==='mine-haul-truck'){
    const roof=def.parts.flatMap(group=>group.shapes).find(s=>s.name==='Offset operator cab / Top surface')!.world!
    anchors.cab=point(centroid(roof).toArray())
  }
  return {anchors,contacts:contactPoints(kind).map(point)}
}

/** Standalone model for source-pose and reverse-angle inspection. */
export function buildDevelopmentVehicle(kind:DevelopmentVehicleKind,spacing:number,instanceId=developmentVehiclePlacements[kind].instanceId) {
  const work=new Linework(spacing)
  return {work,...emitDevelopmentVehicle(work,kind,instanceId)}
}
