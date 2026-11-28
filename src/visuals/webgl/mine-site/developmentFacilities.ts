import { Color, Vector3, ShapeUtils, Vector2 } from 'three'
import type { DevelopmentOccurrence } from './developmentLayout'
import { Linework, type Ink, type V3 } from './linework'
import source from './developmentFacilitySource.json'
import { addTankShellSeams } from './tankShellSeams'

type Mount = (point: V3) => V3
type Leaf = {id: string | null; name: string; form: string; fill: string; stroke: string; width: number; points: V3[]}
type Facility = {
  owners: {id: string; name: string; shapes: Leaf[]}[]
  additionalLiveLeaves: Record<string, string[]>
}

export const developmentFacilitySource = source as unknown as Record<string, Facility>
const axisFace = /^(.*) \/ (?:Positive[- ]u end face|Positive v side face|Near end face|Near long side face|Right-facing wall|Front-facing wall|Near side face|Top face|Top surface|Upper surface|Hidden underside|Hidden far face|Hidden far end)$/i
const add = (p: V3, d: V3): V3 => [p[0]+d[0],p[1]+d[1],p[2]+d[2]]
const colors = new Map<string, Color>()

function paintFace(work: Linework, points: V3[], fill: string, ink: Ink = 'structure') {
  let color=colors.get(fill)
  if(!color){color=new Color(fill);colors.set(fill,color)}
  const data=work.layers[ink].faceColors,start=data.length
  work.face(points,ink)
  for(let i=start;i<data.length;i+=3){data[i]=color.r;data[i+1]=color.g;data[i+2]=color.b}
}

function connect(work: Linework, first: V3[], second: V3[], fill: string, ink: Ink, outline: boolean) {
  const points = first.map(p=>new Vector3(...p))
  const normal = new Vector3()
  for (let i=0;i<points.length;i++) normal.add(points[i].clone().cross(points[(i+1)%points.length]))
  const flip = normal.dot(new Vector3(...second[0]).sub(points[0])) > 0
  const a = flip?[...first].reverse():first, b = flip?[...second].reverse():second
  paintFace(work,a,fill,ink)
  paintFace(work,[...b].reverse(),fill,ink)
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    paintFace(work,[a[i],b[i],b[j],a[j]],fill,ink)
  }
  if(outline)work.path(a,ink,true,false).path(b,ink,true,false)
}

function rectangle(min: V3,max: V3,z: number): V3[] {
  return [[min[0],min[1],z],[max[0],min[1],z],[max[0],max[1],z],[min[0],max[1],z]]
}

function box(work: Linework, mount: Mount, min: V3, max: V3, fill: string) {
  const bottom=rectangle(min,max,min[2]).map(mount),top=rectangle(min,max,max[2]).map(mount)
  connect(work,bottom,top,fill,'structure',true)
  bottom.forEach((p,i)=>work.line(p,top[i],'structure',false))
}

function beam(work: Linework, a: V3, b: V3, width: number, fill: string, ink: Ink) {
  const u = new Vector3(...b).sub(new Vector3(...a)).normalize()
  if(!u.lengthSq())return
  const v = u.clone().cross(Math.abs(u.y)>.9?new Vector3(1,0,0):new Vector3(0,1,0)).normalize()
  const w = u.clone().cross(v)
  const loop = (p:V3) => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>
    new Vector3(...p).addScaledVector(v,x*width/2).addScaledVector(w,y*width/2).toArray() as V3)
  connect(work,loop(a),loop(b),fill,ink,false)
  work.line(a,b,ink,false)
}

function cylinder(work: Linework,mount: Mount,end: V3[], delta: V3, fill: string) {
  connect(work,end.map(mount),end.map(p=>mount(add(p,delta))),fill,'structure',true)
}

function ring(u:number,v:number,h:number,r:number,axle:'y'|'v'='y'):V3[]{
  return Array.from({length:24},(_,i)=>{
    const a=i*Math.PI/12,x=u+r*Math.cos(a),d=r*Math.sin(a)
    return axle==='y'?[x,v+d,h]:[x,v,h+d]
  })
}

function openTank(work:Linework,mount:Mount,base:number,top:number,radius:number,inner:number,fill:string){
  const outer0=ring(0,0,base,radius).map(mount),outer1=ring(0,0,top,radius).map(mount)
  const inner0=ring(0,0,base+.045,inner).map(mount),inner1=ring(0,0,top,inner).map(mount)
  paintFace(work,outer0,fill)
  paintFace(work,[...inner0].reverse(),fill)
  for(let i=0;i<outer0.length;i++){
    const j=(i+1)%outer0.length
    paintFace(work,[outer0[i],outer1[i],outer1[j],outer0[j]],fill)
    paintFace(work,[inner0[j],inner1[j],inner1[i],inner0[i]],fill)
    paintFace(work,[outer1[j],outer1[i],inner1[i],inner1[j]],'#dce5eb')
  }
  work.path(outer1,'structure',true,false).path(inner1,'structure',true,false)
  addTankShellSeams(work,outer0,outer1,.46)
}

function perforatedPlate(work:Linework,mount:Mount,outer:V3[],hole:V3[],depth:number,fill:string){
  const all=[...outer,...hole]
  const projected=(points:V3[])=>points.map(([a,,h])=>new Vector2(a,h))
  const end=(p:V3)=>mount(add(p,[0,depth,0]))
  for(const t of ShapeUtils.triangulateShape(projected(outer),[projected(hole)])){
    const triangle=t.map(i=>mount(all[i]))
    const [a,b,c]=triangle
    if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0)t.reverse()
    paintFace(work,t.map(i=>mount(all[i])),fill)
    paintFace(work,[...t].reverse().map(i=>end(all[i])),fill)
  }
  for(const path of [outer,hole]){
    for(let i=0;i<path.length;i++){
      const a=path[i],b=path[(i+1)%path.length]
      const points=[mount(a),mount(b),end(b),end(a)]
      paintFace(work,path===outer?points:[...points].reverse(),fill)
    }
    work.path(path.map(mount),'structure',true,false).path(path.map(end),'structure',true,false)
  }
}

function bearingPlate(work:Linework,mount:Mount,u:number,v:number){
  const outer:V3[]=[[u-.125,v,11.375],[u+.125,v,11.375],[u+.125,v,12],[u-.125,v,12]]
  perforatedPlate(work,mount,outer,ring(u,v,11.875,.0625,'v'),.125,'#91a6b5')
}

function own(work:Linework,item:DevelopmentOccurrence,partId:string,path:string,run:()=>void){
  const inks=['structure','activity'] as const, primitives=['faces','lines','dots'] as const
  const starts=inks.map(ink=>primitives.map(k=>work.layers[ink][k].length/3))
  run()
  for(const [i,ink] of inks.entries())for(const [j,k] of primitives.entries()){
    const start=starts[i][j],count=work.layers[ink][k].length/3-start
    if(count)(work.ranges[ink][k]??=[]).push({sourceInstanceId:item.id,masterId:item.master,partId,sourcePath:path,start,count})
  }
}

function drawLeaf(work:Linework,mount:Mount,leaf:Leaf){
  if(leaf.points.length<2)return
  const {name,form,fill,stroke}=leaf
  const slab=name==='Plant concrete foundation slab / Finished surface'
  const points=leaf.points.map(p=>{const v=mount(p);if(slab)v[1]+=.012;return v})
  const ink=/^#(?:f86400|f28b48)$/i.test(stroke)?'activity':'structure'
  if(fill!=='none'&&form==='polygon'){
    const v=points.map(p=>new Vector3(...p))
    const normal=new Vector3()
    for(let i=0;i<v.length;i++)normal.add(v[i].clone().cross(v[(i+1)%v.length]))
    if(normal.lengthSq()<1e-9)return
    normal.normalize()
    const hosted=/window|glazing|cladding rib|louvre|label|decal|door panel|bolted lid plate/i.test(name)
    if(hosted){
      if(normal.dot(new Vector3(1,1,1))<0)normal.negate()
      const hostOffset=normal.clone().multiplyScalar(.012)
      const surface=points.map(p=>new Vector3(...p).add(hostOffset).toArray() as V3)
      paintFace(work,surface,fill,ink)
      if(stroke!=='none')work.path(surface,ink,true,false)
    }else{
      const thickness=/foundation slab|finished surface/i.test(name)?.24:/roof/i.test(name)?.065:.035
      // The drawing owns the visible face. Thickness extends behind it.
      if(normal.dot(new Vector3(1,1,1))<0)normal.negate()
      const back=points.map(p=>new Vector3(...p).addScaledVector(normal,-thickness).toArray() as V3)
      connect(work,points,back,fill,ink,false)
      if(stroke!=='none')work.path(points,ink,true,false)
    }
  }else if(stroke!=='none'){
    const structural=/column|girder|rafter|strut|chord|brace|bearer|handrail|rope fall|slurry pipe|manifold|truss|lattice|outlet stub|rail post|stringer|feed line|pipe|load hook/i.test(name)
    if(structural){
      const width=leaf.width/18
      for(let i=1;i<points.length;i++)beam(work,points[i-1],points[i],width,ink==='activity'?'#f28b48':'#a8bbc7',ink)
    }else work.path(points,ink,form==='polygon',false)
  }
}

function drawCylinderLeaf(work:Linework,mount:Mount,leaf:Leaf,wall:Leaf|undefined){
  const name=leaf.name,point=leaf.points[0]
  if(!point||!wall)return
  let delta:V3=[0,0,-.125]
  if(name.includes('Vertical steel tank'))delta=[0,0,-2.875]
  else if(name.includes('Agitator electric motor'))delta=[0,0,-.375]
  else if(name.includes('Transfer pump / Motor'))delta=[-.375,0,0]
  else if(name.includes('Slewing ring')||name.includes('Centre drive / Electric motor'))delta=[0,0,-.25]
  else if(name.includes('Oil filling tube'))delta=[0,0,-.12]
  else if(name.includes('Eye opening'))return
  else if(name.includes('Porcelain core'))delta=[0,0,1.75-point[2]]
  else if(name.includes('Porcelain shed'))delta=[0,0,-.025]
  else if(name.includes('Terminal stud'))delta=[0,0,-.1]
  cylinder(work,mount,leaf.points,delta,wall.fill)
  if(name.includes('Vertical steel tank')){
    addTankShellSeams(work,leaf.points.map(p=>mount(add(p,delta))),leaf.points.map(mount),.46)
  }
}

export function emitDevelopmentFacility(work:Linework,item:DevelopmentOccurrence,mount:Mount,trolley?:Linework){
  const def=developmentFacilitySource[item.master]
  if(!def)throw Error('Missing approved facility model '+item.master)
  const towerCrane=item.master==='9204:4799'
  const trolleyWork=towerCrane?trolley??work:work
  for(const owner of def.owners){
    // The suspended hook and both rope falls travel with the carriage.
    const batch=owner.id==='assembly-8'?trolleyWork:work
    const groups=new Map<string,Leaf[]>()
    for(const leaf of owner.shapes){
      const key=leaf.name.match(axisFace)?.[1]??leaf.name
      const leaves=groups.get(key)??[]
      leaves.push(leaf);groups.set(key,leaves)
    }
    const consumed=new Set<Leaf>()
    for(const [name,leaves] of groups){
      const points=leaves.flatMap(leaf=>leaf.points)
      const lo=[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))) as V3
      const hi=[0,1,2].map(k=>Math.max(...points.map(p=>p[k]))) as V3
      const spans=hi.every((n,i)=>n-lo[i]>.00001)
      const corners=points.every(p=>p.every((n,i)=>Math.abs(n-lo[i])<1e-5||Math.abs(n-hi[i])<1e-5))
      const id=leaves[0].id??owner.id+'/'+name
      if(leaves.length>=3&&spans&&corners){
        own(batch,item,id,owner.name+'/'+name,()=>box(batch,mount,lo,hi,leaves.at(-1)!.fill))
        leaves.forEach(leaf=>consumed.add(leaf))
      }
    }
    for(const leaf of owner.shapes){
      if(consumed.has(leaf)||!leaf.points.length)continue
      const id=leaf.id??owner.id+'/'+leaf.name
      const path=owner.name+'/'+leaf.name
      own(batch,item,id,path,()=>{
        if(leaf.name.includes('Thickener tank / Steel shell / Circular end face')){
          openTank(batch,mount,0,1,3.25,3.125,'#b9cfdc')
        }else if(leaf.name.includes('Central feedwell / Circular feed chamber / Circular end face')){
          openTank(batch,mount,1,1.5,.625,.5,'#a3b4c0')
        }else if(leaf.name.endsWith(' / Eye plate')){
          const centre=leaf.points.reduce((p,v)=>p+v[0]/leaf.points.length,0)
          perforatedPlate(batch,mount,leaf.points,ring(centre,leaf.points[0][1],1.875,.04,'v'),.03,leaf.fill)
        }else if(leaf.name.endsWith(' / Circular end face')){
          const wall=owner.shapes.find(s=>s.name===leaf.name.replace(/Circular end face$/,'Cylindrical wall'))
          drawCylinderLeaf(batch,mount,leaf,wall)
        }else drawLeaf(batch,mount,leaf)
      })
    }
  }
  if(towerCrane){
    const approved=(label:string)=>Object.entries(def.additionalLiveLeaves).find(([name])=>name.startsWith(label))?.[1][0]??label
    own(trolleyWork,item,approved('Trolley chassis /'),'Trolley / Suspended chassis',()=>box(trolleyWork,mount,[8,0,11.125],[8.75,.75,11.375],'#a8bbc7'))
    for(const [side,v,plate,shaft] of [['Far',0,.125,-.0625],['Near',.75,.5,.5]] as const)for(const [station,u] of [['inboard',8.125],['outboard',8.625]] as const){
      const label='Trolley / '+side+' '+station+' rail '
      own(trolleyWork,item,approved(label+'hanger'),label+'hanger',()=>bearingPlate(trolleyWork,mount,u,plate))
      own(trolleyWork,item,approved(label+'roller /'),label+'roller',()=>cylinder(trolleyWork,mount,ring(u,v-.0625,11.875,.125,'v'),[0,.125,0],'#8296a4'))
      own(trolleyWork,item,approved(label+'roller axle'),label+'roller axle',()=>cylinder(trolleyWork,mount,ring(u,shaft,11.875,.05,'v'),[0,.3125,0],'#91a6b5'))
    }
  }
}
