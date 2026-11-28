import gripSources from './coreStorageGrips.json'
import * as THREE from 'three'
import {Linework,addLinework,type V3,type InkMaterials} from './linework'
import type {Model,ModelSpec} from './models'

export const coreStorageSources={
 rack:{masterId:'5447:1729',u:2.25,v:2.75,h:.5,origin:[156.675,60.3042]},
 crate:{masterId:'5447:1704',u:1.25,v:1,h:.5,origin:[78.3375,60.3042]},
 sample:{masterId:'5447:1709',u:.5,v:.5,h:.25,origin:[52.225,45.22815]},
 tray:{masterId:'5447:1716',u:1.5,v:.75,h:.25,origin:[65.28125,52.766175]},
} as const
export type CoreStorageKind=keyof typeof coreStorageSources
export const isCoreStorageKind=(kind:string):kind is CoreStorageKind=>kind in coreStorageSources

/** Current Figma's coherent illustration construction coordinates. Not metres. */
export function createCoreStorage(spec:ModelSpec,materials:InkMaterials,spacing:number):Model {
 if(!isCoreStorageKind(spec.kind))throw Error('Unregistered core storage kind')
 const kind=spec.kind,source=coreStorageSources[kind],root=new THREE.Group();root.name=kind
 const at=([u,v,h]:V3):V3=>[(v-source.v/2)*3,h*3,(source.u/2-u)*3]
 const interfaces:unknown[]=[],hosts:unknown[]=[]
 root.userData.anatomy={sourceMaster:source.masterId,units:'illustration units; three per originating coordinate unit',state:kind==='crate'||kind==='sample'?'source-selected closed lid':'source-selected static assembled state',hiddenConstruction:'Thin walls and floor derived inward from source exterior; exact manufacturer dimensions and hidden fittings unresolved'}
 root.userData.sourceProjection={origin:source.origin,rootPixel:[source.origin[0]+52.225*(source.u/2-source.v/2),source.origin[1]+30.1521*(source.u/2+source.v/2)],authoringUnitsPerSourceUnit:3,cameraDirection:[1,1,-1]}
 const assembly=(id:string)=>{const g=new THREE.Group();g.name=id;g.userData.assemblyId=id;root.add(g);return g}
 const part=(owner:THREE.Group,id:string,construction:string,build:(g:Linework)=>void)=>{
  const group=new THREE.Group();group.name=id;group.userData.partId=id;group.userData.anatomy={construction,status:'UNRESOLVED_pending_independent_review'}
  const work=new Linework(spacing*2);build(work)
  for(const data of Object.values(work.layers)){const seen=new Set<string>(),unique:number[]=[];for(let i=0;i<data.dots.length;i+=3){const p=data.dots.slice(i,i+3),key=p.map(v=>v.toFixed(6)).join(',');if(!seen.has(key)){seen.add(key);if(seen.size%2===1)unique.push(...p)}}data.dots=unique}
  addLinework(group,work,materials);for(const child of group.children){child.userData.partId=id;child.userData.partRanges=[{partId:id,start:0,count:(child as THREE.Mesh).geometry.getAttribute('position').count}]};owner.add(group);return group
 }
 const box=(owner:THREE.Group,id:string,lo:V3,hi:V3)=>{const a=at(lo),b=at(hi);const p=part(owner,id,'closed rectangular material volume',g=>{g.box(Math.min(a[0],b[0]),a[1],Math.min(a[2],b[2]),Math.abs(b[0]-a[0]),b[1]-a[1],Math.abs(b[2]-a[2]))});p.userData.anatomy.landmarks={oldMin:lo,oldMax:hi};return p}
 const reverseWinding=(g:Linework)=>{for(const data of Object.values(g.layers))for(let i=0;i<data.faces.length;i+=9)for(let k=0;k<3;k++){const a=data.faces[i+3+k];data.faces[i+3+k]=data.faces[i+6+k];data.faces[i+6+k]=a}}
 const face=(g:Linework,points:V3[],normal:V3,shade=1)=>{const a=new THREE.Vector3(...points[0]),n=new THREE.Vector3(...points[1]).sub(a).cross(new THREE.Vector3(...points[2]).sub(a));g.face(n.dot(new THREE.Vector3(...normal))<0?[...points].reverse():points,'structure',shade)}
 const extrusion=(g:Linework,profile:V3[],delta:V3)=>{
  const direction=new THREE.Vector3(...delta),normal=new THREE.Vector3();for(let i=0;i<profile.length;i++)normal.add(new THREE.Vector3(...profile[i]).cross(new THREE.Vector3(...profile[(i+1)%profile.length])))
  const ring=normal.dot(direction)<0?[...profile].reverse():profile,upper=ring.map(p=>p.map((v,k)=>v+delta[k]) as V3),drop=delta.findIndex(v=>v!==0),contour=ring.map(p=>new THREE.Vector2(...p.filter((_,k)=>k!==drop) as[number,number]));
  for(const tri of THREE.ShapeUtils.triangulateShape(contour,[])){face(g,tri.map(i=>ring[i]),delta.map(v=>-v) as V3);face(g,tri.map(i=>upper[i]),delta)}
  for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length,out=new THREE.Vector3(...ring[j]).sub(new THREE.Vector3(...ring[i])).cross(direction);face(g,[ring[i],ring[j],upper[j],upper[i]],out.toArray() as V3)}
  g.path(ring,'structure',true).path(upper,'structure',true);for(let i=0;i<ring.length;i++)g.line(ring[i],upper[i])
 }
 const recessedWall=(owner:THREE.Group,id:string,host:{u0:number;u1:number;v0:number;v1:number;h0:number;h1:number},hole:[number,number][],depth:number)=>{
  const p=part(owner,id,'closed moulded wall with a blind recessed hand grip, retained back thickness',g=>{
   const contour=[new THREE.Vector2(host.v0,host.h0),new THREE.Vector2(host.v1,host.h0),new THREE.Vector2(host.v1,host.h1),new THREE.Vector2(host.v0,host.h1)],inside=hole.map(v=>new THREE.Vector2(...v)),vertices=[...contour,...inside],pt=(i:number,u:number)=>at([u,vertices[i].x,vertices[i].y]);
   if(THREE.ShapeUtils.area(inside)<0)inside.reverse();vertices.splice(0,vertices.length,...contour,...inside);
   for(const tri of THREE.ShapeUtils.triangulateShape(contour,[inside]))face(g,tri.map(i=>pt(i,host.u1)),[0,0,-1]);
   face(g,contour.map(v=>at([host.u0,v.x,v.y])),[0,0,1]);
   for(let i=0;i<4;i++){const a=contour[i],b=contour[(i+1)%4],n:[number,number,number]=[b.y-a.y,-(b.x-a.x),0];face(g,[at([host.u0,a.x,a.y]),at([host.u0,b.x,b.y]),at([host.u1,b.x,b.y]),at([host.u1,a.x,a.y])],n)}
   face(g,inside.map(v=>at([host.u1-depth,v.x,v.y])),[0,0,-1],.7)
   for(let i=0;i<inside.length;i++){const a=inside[i],b=inside[(i+1)%inside.length],n:[number,number,number]=[-(b.y-a.y),b.x-a.x,0];face(g,[at([host.u1,a.x,a.y]),at([host.u1,b.x,b.y]),at([host.u1-depth,b.x,b.y]),at([host.u1-depth,a.x,a.y])],n)}
   g.path(contour.map(v=>at([host.u1,v.x,v.y])),'structure',true);if(kind==='sample')g.path(inside.map(v=>at([host.u1,v.x,v.y])),'structure',true)
  });p.userData.anatomy.landmarks={host,gripProfile:hole,recessDepth:depth,remainingBackThickness:host.u1-host.u0-depth};hosts.push({id:id+'.grip',hostPartId:id,kind:'blind recess',derivation:'Recess cut into source near-end wall, bounded by actual retained host material',profile:hole,sourceCoordinates:true});return p
 }
 const feature=(owner:THREE.Group,id:string,hostPartId:string,build:(g:Linework)=>void,derivation:unknown)=>{const a=new THREE.Group();a.name=id;a.userData.featureId=id;a.userData.hostPartId=hostPartId;a.userData.derivation=derivation;const g=new Linework(spacing*3);build(g);addLinework(a,g,materials);for(const child of a.children){child.userData.partId=hostPartId;child.userData.featureId=id;child.userData.hostPartId=hostPartId;child.userData.partRanges=[{partId:hostPartId,featureId:id,hostPartId,start:0,count:(child as THREE.Mesh).geometry.getAttribute('position').count}]}owner.add(a);hosts.push({id,hostPartId,derivation});return a}
 const tube=(owner:THREE.Group,id:string,u:number,v0:number,v1:number,h:number,r:number,inside=0)=>{
  const p=part(owner,id,inside?'open-ended annular pipe; inner and outer walls and annular ends retained':'closed cylindrical core segment',g=>{
   const n=32,point=(i:number,v:number,rad:number)=>{const a=i*2*Math.PI/n;return at([u+Math.cos(a)*rad,v,h+Math.sin(a)*rad])}
   for(let i=0;i<n;i++){const j=(i+1)%n,a=point(i,v0,r),b=point(j,v0,r),c=point(i,v1,r),d=point(j,v1,r);g.face([a,c,d,b]);
    if(inside){const e=point(i,v0,inside),f=point(j,v0,inside),s=point(i,v1,inside),t=point(j,v1,inside);g.face([e,f,t,s],'structure',.62).face([a,b,f,e]).face([c,s,t,d])}
    else{g.face([at([u,v0,h]),a,b]).face([at([u,v1,h]),d,c])}
   }
   for(const v of [v0,v1]){g.path(Array.from({length:n},(_,i)=>point(i,v,r)),'structure',true);if(inside)g.path(Array.from({length:n},(_,i)=>point(i,v,inside)),'structure',true)}
   for(const i of [0,8,16,24])g.line(point(i,v0,r),point(i,v1,r));reverseWinding(g)
  });p.userData.anatomy.landmarks={axis:[at([u,v0,h]),at([u,v1,h])],radius:r*3,boreRadius:inside*3};return p
 }
 const floor=assembly(`${kind}/floor`),shell=assembly(`${kind}/shell`),contents=assembly(`${kind}/contents`)
 if(kind==='rack'){
  for(const [i,v]of [.25,2.25].entries()){
   box(floor,`rack.sleeper.${i+1}`,[0,v,0],[2.25,v+.25,.25])
   for(const [side,u]of [['far',0],['near',2]] as const){box(shell,`rack.stop.${side}.${i+1}`,[u,v,.25],[u+.25,v+.25,.5]);interfaces.push({id:`rack.stop-seat.${side}.${i+1}`,partIds:[`rack.sleeper.${i+1}`,`rack.stop.${side}.${i+1}`],frame:'source',seatHeight:.25,contact:'positive-area planar contact'})}
  }
  for(const [side,u]of [['far',0],['near',2.225]] as const){box(floor,`rack.sill.${side}`,[u,.5,.225],[u+.025,2.25,.25]);interfaces.push({id:`rack.sill-seat.${side}`,partIds:[`rack.sill.${side}`,'rack.sleeper.1','rack.sleeper.2'],contact:'Both ends meet bearing inner end faces, positive contact area .025×.025 in source units'})}
  for(let i=0;i<4;i++){tube(contents,`rack.pipe.${i+1}`,.375+i*.5,0,2.75,.375,.125,.083);interfaces.push({id:`rack.pipe-seat.${i+1}`,partIds:[`rack.pipe.${i+1}`,'rack.sleeper.1','rack.sleeper.2'],frame:'source',pipeAxisHeight:.375,outerRadius:.125,sleeperTop:.25,contact:'cylindrical lower generator tangent to both bearing tops'})}
 }else if(kind==='crate'){
  for(const [i,v]of [0,.75].entries())box(floor,`crate.skid.${i+1}`,[0,v,0],[1.25,v+.25,.25])
  const t=.0125;box(floor,'crate.floor',[0,0,.25],[1.25,1,.25+t])
  box(shell,'crate.wall.far',[0,0,.25+t],[1.25,t,.5-t]);box(shell,'crate.wall.near',[0,1-t,.25+t],[1.25,1,.5-t]);box(shell,'crate.wall.left',[0,t,.25+t],[t,1-t,.5-t]);box(shell,'crate.wall.right',[1.25-t,t,.25+t],[1.25,1-t,.5-t]);const lid=box(shell,'crate.lid',[0,0,.5-t],[1.25,1,.5]);
  for(const [i,u]of [.25,1].entries()){part(shell,`crate.clip.${i+1}`,'closed bent retaining strip, actual side and lid contacts',g=>extrusion(g,[[1,.25],[1+.00625,.25],[1+.00625,.5+.00625],[.75,.5+.00625],[.75,.5],[1,.5]].map(([v,h])=>at([u-.0125,v,h])),[0,0,-.075]));interfaces.push({id:`crate.clip-seat.${i+1}`,partIds:[`crate.clip.${i+1}`,'crate.lid','crate.wall.near'],contact:'Strip inside face meets near-wall v=1 and lid h=.5; no opening motion claimed'})}
  for(const [i,u,v,su,sv]of [[1,0,1,1,-1],[2,1.25,1,-1,-1],[3,1.25,0,-1,1]]){
   const t=.003125,w=.04,profile:[number,number][]=[[-t,w],[0,w],[0,0],[w,0],[w,-t],[-t,-t]];part(shell,`crate.corner-channel.${i}`,'closed folded L-profile steel corner strip seated on two plywood exterior planes',g=>extrusion(g,profile.map(([du,dv])=>at([u+su*du,v+sv*dv,.25])),[0,.75,0]));interfaces.push({id:`crate.corner-seat.${i}`,partIds:[`crate.corner-channel.${i}`,'crate.lid','crate.floor'],contact:'Fold inside surfaces coincide with source plywood corner planes. Sheet thickness is illustrative .003125 source units; no fastener/strength rating claimed'})
  }
  feature(lid,'crate.lid-joint','crate.lid',g=>{g.path(([[0,1,.5],[1.25,1,.5],[1.25,0,.5]] as V3[]).map(at),'structure',false,false)},{hostSurface:'lid upper perimeter',sourceFeature:'5534:109829',offset:0})
 }else if(kind==='sample'){
  const t=.0125;box(floor,'sample.floor',[0,0,0],[.5,.5,t]);box(shell,'sample.wall.far',[0,0,t],[.5,t,.25-t]);box(shell,'sample.wall.near',[0,.5-t,t],[.5,.5,.25-t]);box(shell,'sample.wall.left',[0,t,t],[t,.5-t,.25-t]);recessedWall(shell,'sample.wall.right',{u0:.5-t,u1:.5,v0:t,v1:.5-t,h0:t,h1:.25-t},gripSources.sample.profile as [number,number][],.00625);box(shell,'sample.lid',[0,0,.25-t],[.5,.5,.25])
 }else{
  const t=.0125;box(floor,'tray.floor',[0,0,0],[1.5,.75,t]);box(shell,'tray.rim.far',[0,0,t],[1.5,t,.25]);box(shell,'tray.rim.near',[0,.75-t,t],[1.5,.75,.25]);box(shell,'tray.end.far',[0,t,t],[t,.75-t,.25]);recessedWall(shell,'tray.end.near',{u0:1.5-t,u1:1.5,v0:t,v1:.75-t,h0:t,h1:.25},gripSources.tray.grooveProfile as [number,number][],.00625);
  for(const [i,v]of [.25,.5].entries())box(shell,`tray.divider.${i+1}`,[t,v-t/2,t],[1.5-t,v+t/2,.25])
  // Six source-visible core segments, supported on the retained floor.
  for(let row=0;row<3;row++)for(const [i,u0,u1]of [[1,.12,.7],[2,.83,1.37]]){
   const p=part(contents,`tray.core.${row+1}.${i}`,'closed cylindrical core segment',g=>{const n=32,v=.125+row*.25,h=.11+t,r=.11,pt=(k:number,u:number)=>{const a=k*2*Math.PI/n;return at([u,v+Math.cos(a)*r,h+Math.sin(a)*r])};for(let k=0;k<n;k++){const j=(k+1)%n;g.face([pt(k,u0),pt(j,u0),pt(j,u1),pt(k,u1)]).face([at([u0,v,h]),pt(j,u0),pt(k,u0)]).face([at([u1,v,h]),pt(k,u1),pt(j,u1)])}for(const u of [u0,u1])g.path(Array.from({length:n},(_,k)=>pt(k,u)),'structure',true);reverseWinding(g)});p.userData.anatomy.landmarks={axis:[at([u0,.125+row*.25,.11+t]),at([u1,.125+row*.25,.11+t])],radius:.33};if(i===1){const half=Math.sqrt(.11*.11-.105*.105);feature(p,`tray.fracture.${row+1}`,`tray.core.${row+1}.1`,g=>{const center=.125+row*.25,band:V3[]=[at([u1+.0005,center-half,.205+t]),at([u1+.0005,center+half,.205+t]),...Array.from({length:13},(_,k)=>{const dv=half*(1-k/6);return at([u1+.0005,center+dv,.11+Math.sqrt(.11*.11-dv*dv)+t])})];g.face(band,'structure',.45);g.line(at([u1+.001,center-half,.215+t]),at([u1+.001,center+half,.215+t]),'structure',false)},{hostSurface:'core end cap',axisEnd:u1,faceOffset:.0005,clip:'actual circular host boundary at h=.215+.0125; source approximate endpoints shortened by .0022 to stay on retained material'})}
  }
 }
 root.userData.interfaces=interfaces;root.userData.hosts=hosts
 return {root,animate(){/* No moving mechanism is evidenced for these static assets. */}}
}
