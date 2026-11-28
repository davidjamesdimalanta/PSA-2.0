import { Color, Vector3 } from 'three'
import { developmentProcessingSource, emitDevelopmentProcessing } from './developmentProcessing'
import { Linework, type V3 } from './linework'
import { productionWorld, productionPoint } from './productionCoordinates'
import { productionNativePlacements, productionTargets } from './productionPlacements'

type HeightAt=(x:number,z:number)=>number
const kind='crusher-to-screen-feed'
const source=developmentProcessingSource[kind]

/** The installed gallery retains the source drums, idlers, end stations and
 * belt section. Only the straight belt run, gallery channels and support
 * columns change length. The receiving tail sits under the bin apron feeder. */
export function emitProductionTransfers(work:Linework,ground:HeightAt,millInstalled=true) {
  const mill=productionNativePlacements.find(item=>item.id===productionTargets.plant)!
  const plantDatum=ground(mill.x,mill.z)
  // Rotate the native X-axis mill onto the site Z axis. Both trunnion bores
  // are on the same centreline at local z=-.75.
  const boreX=mill.x-.75, feedZ=mill.z-10.5, outletZ=mill.z+10.5
  const from=productionWorld(53.5+9.578125,-34+2.721,1.75)
  const to:V3=[boreX,plantDatum+8.25,feedZ-1.5]
  const dx=to[0]-from[0],dz=to[2]-from[2],length=Math.hypot(dx,dz)
  const alongX=dx/length,alongZ=dz/length
  const sourceRise=(2.646-1.748)/2.5
  const point=(s:number,v:number):[number,number]=>[from[0]+alongX*s-alongZ*3*v,from[2]+alongZ*s+alongX*3*v]
  const galleryY=(s:number)=>from[1]+(to[1]-from[1])*s/length
  const scaleRun=(u:number)=>u<.44?u*3:u>1.94?length+(u-2.5)*3:1.32+(u-.44)*(length-3)/1.5
  const pitch=Math.atan2(to[1]-from[1],length)-Math.atan(sourceRise)
  const cs=Math.cos(pitch),sn=Math.sin(pitch)
  const project=([u,v,h]:V3,path:string,station?:number,stationU?:number):V3=>{
    let s=station===undefined?scaleRun(u):station+(u-stationU!)*3
    const beltH=1.748+sourceRise*u
    let y=galleryY(s)+(h-beltH)*3
    if(!path.startsWith('Support steel')){
      const axle=stationU ?? (u<.44?0:u>1.94?2.5:undefined)
      if(axle!==undefined){
        // Rotate both the roller and its belt wrap as rigid end sections.
        // A vertical shear would turn the circular drums into ellipses.
        const centre=station??scaleRun(axle)
        const run=(u-axle)*3,rise=(h-1.748-sourceRise*axle)*3
        s=centre+run*cs-rise*sn
        y=galleryY(centre)+run*sn+rise*cs
      }
    }
    const [x,z]=point(s,v)
    if(path.startsWith('Support steel')){
      const floor=ground(x,z)
      if(path.endsWith('Concrete pad'))y=floor+h*3
      else if(path.endsWith('Column')&&h<.1)y=floor+h*3
    }
    return [x,y,z]
  }
  const frames=source.parts.filter(p=>p.path.includes('trestle'))
  const idler=source.parts.find(p=>p.path.endsWith('Roll 1'))!
  // Keep round rollers round and rigid by relocating each from its local axle.
  const rigidStations:Record<string,number>={'Roll 1':.75,'Roll 2':1.375,'Roll 3':1.875,'Return roll':1.3125,'Near hanger':1.3125,'Far hanger':1.3125}
  const main=source.parts.filter(p=>!p.path.includes('longitudinal brace'))
  emitDevelopmentProcessing(work,kind,p=>project(p,''),{
    instanceId:'production-ore-transfer',parts:main,
    project:(p,path)=>{
      const u=path.includes('Tail trestle')?.375:path.includes('Head trestle')?2:rigidStations[path.split(' / ').at(-1)!]
      return u===undefined?project(p,path):project(p,path,scaleRun(u),u)
    },
  })
  for(const [i,t] of [.22,.45,.68,.84].entries()){
    const station=t*length
    const mount=(p:V3,path:string)=>project(p,path,station,path.includes('Roll 1')?.75:2)
    const members=[...frames.filter(p=>p.path.includes('Head trestle')),idler]
    emitDevelopmentProcessing(work,kind,p=>mount(p,''),{
      instanceId:'production-ore-transfer/trestle-'+(i+1),parts:members,project:mount,
    })
  }

  // The mill receives ore through its open feed trunnion. A short feed chute
  // steps down from the end of the belt and terminates inside the bore. The
  // outlet spool reaches the nearest process vessel through its side wall.
  const feed:V3[]=[[boreX,to[1]-.18,to[2]],[boreX,to[1]-1.2,to[2]],[boreX,plantDatum+5.625,feedZ-1.5],[boreX,plantDatum+5.625,feedZ+.25]]
  if(millInstalled){
    feedHopper(work,feed[0],feed[1],.59)
    pipe(work,'feed-chute',feed.slice(1),.59)
    // The classifier inlet and outlet collars are cast into the hall slab.
    // Their buried routing is inferred; both exposed ends use the drawing's
    // actual collar centers. Keep the two circuits physically independent.
    const sump=productionWorld(39+3.375,-18+4.375,1.125)
    const fines=productionWorld(39+5.375,-18+3.125,1.125)
    const vessels=productionPoint(7313.41,3023.91,2.5)
    const leave:V3=[boreX,plantDatum+5.625,outletZ-.2]
    pipe(work,'mill-discharge-to-classification-sump',[leave,[boreX,leave[1],outletZ+.85],
      [boreX,plantDatum-1,outletZ+.85],[sump[0],plantDatum-1,outletZ+.85],
      [sump[0],plantDatum-1,sump[2]],sump],.375)
    pipe(work,'classified-fines-to-process-vessels',[fines,[fines[0],plantDatum-1.25,fines[2]],
      [vessels[0],plantDatum-1.25,fines[2]],[vessels[0],plantDatum-1.25,vessels[2]],vessels],.28)
  }
}

/** Four folded plate faces surround the open mill-feed receiver, narrowing to
 * the round spout. Both wall skins and the folded rim survive a reverse view. */
function feedHopper(work:Linework,mouth:V3,outlet:V3,throat:number){
  const sides=16, wall=.095
  const section=(p:V3,r:number,rectangle:boolean):V3[]=>Array.from({length:sides},(_,i)=>{
    const theta=i*2*Math.PI/sides, dx=Math.cos(theta),dz=Math.sin(theta)
    const radius=rectangle?r/Math.max(Math.abs(dx),Math.abs(dz)):r
    return [p[0]+radius*dx,p[1],p[2]+radius*dz]
  })
  const top=section(mouth,1.42,true),inner=section(mouth,1.42-wall,true)
  const lower=section(outlet,throat,false),bore=section(outlet,throat*.82,false)
  const layer=work.layers.structure, start=layer.faces.length/3, lines=layer.lines.length/3
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides
    work.face([top[i],top[j],lower[j],lower[i]])
      .face([inner[i],bore[i],bore[j],inner[j]])
      .face([top[j],top[i],inner[i],inner[j]])
    if(i%4===2)work.line(top[i],lower[i],'structure',false)
  }
  work.path(top,'structure',true,false).path(inner,'structure',true,false)
  const tone=new Color('#a9bbc7')
  for(let i=start*3;i<layer.faceColors.length;i+=3)tone.toArray(layer.faceColors,i)
  const owner={sourceInstanceId:'production-ore-transfer',masterId:'production-transfer-pipe',partId:'mill-feed-receiving-hopper',sourcePath:'Mill feed / Open receiving hopper'}
  ;(work.ranges.structure.faces??=[]).push({...owner,start,count:layer.faces.length/3-start})
  ;(work.ranges.structure.lines??=[]).push({...owner,start:lines,count:layer.lines.length/3-lines})
}

/** Shared miter sections keep the flow bore continuous around each bend. */
function pipe(work:Linework,id:string,path:V3[],r:number|number[]){
  const points=path.map(p=>new Vector3(...p))
  const segments=points.slice(1).map((p,i)=>p.clone().sub(points[i]).normalize())
  const axis=segments[0],reference=Math.abs(axis.y)>.9?new Vector3(1,0,0):new Vector3(0,1,0)
  const transverse=axis.clone().cross(reference).normalize(),vertical=axis.clone().cross(transverse)
  const sections=(fraction:number)=>{
    let radial=Array.from({length:12},(_,i)=>transverse.clone().multiplyScalar(Math.cos(i*Math.PI/6)).addScaledVector(vertical,Math.sin(i*Math.PI/6)))
    return points.map((p,i)=>{
      const radius=(typeof r==='number'?r:r[i])*fraction
      if(i===0 || i===points.length-1)return radial.map(d=>p.clone().addScaledVector(d,radius).toArray() as V3)
      const before=segments[i-1],after=segments[i]
      const miter=radial.map(d=>d.clone().addScaledVector(before,-d.dot(after)/(1+before.dot(after))))
      radial=miter.map(d=>d.clone().addScaledVector(after,-d.dot(after)))
      return miter.map(d=>p.clone().addScaledVector(d,radius).toArray() as V3)
    })
  }
  const outer=sections(1),inner=sections(.82),layer=work.layers.structure
  const start=layer.faces.length/3,line=layer.lines.length/3
  for(let i=0;i<outer.length;i++){
    for(let j=0;j<12;j++){
      const k=(j+1)%12
      if(i===0)work.face([outer[i][k],outer[i][j],inner[i][j],inner[i][k]])
      if(i===outer.length-1)work.face([outer[i][j],outer[i][k],inner[i][k],inner[i][j]])
      if(i+1===outer.length)continue
      work.face([outer[i][j],outer[i][k],outer[i+1][k],outer[i+1][j]])
      work.face([inner[i][k],inner[i][j],inner[i+1][j],inner[i+1][k]])
    }
    work.path(outer[i],'structure',true,false)
  }
  const paint=new Color('#a5b8c6')
  for(let i=start*3;i<layer.faceColors.length;i+=3)paint.toArray(layer.faceColors,i)
  const owner={sourceInstanceId:'production-ore-transfer',masterId:'production-transfer-pipe',partId:id,sourcePath:'Mill services / '+id}
  ;(work.ranges.structure.faces??=[]).push({...owner,start,count:layer.faces.length/3-start})
  ;(work.ranges.structure.lines??=[]).push({...owner,start:line,count:layer.lines.length/3-line})
}
