import * as THREE from 'three'
import {Linework,addLinework,type InkMaterials,type V3} from './linework'
import {attachSourceMast} from './rigSourceMast'
import type {Model,ModelSpec} from './models'

/** Original illustration coordinates: transverse u, longitudinal v, height h.
 * A single uniform conversion retains the source geometry, pose and interfaces.
 * These are illustration units, not manufacturer metres. */
export const rigPoint=([u,v,h]:V3):V3=>[v*3+4.5,h*3,(1-u)*3]
export function createRig(_spec:ModelSpec,materials:InkMaterials,spacing:number):Model {
 const root=new THREE.Group();root.name='rig'
 root.userData.anatomy={version:2,units:'illustration units; not metres',sourceMaster:'5447:2031',sourceState:'2026-10-26 current master with revised mast and complete articulated carrier',limitations:['Hidden powertrain and hydraulic circuits omitted','Carrier downstream service endpoints and full travel unresolved']}
 const assembly=(id:string)=>{const a=new THREE.Group();a.name=id;a.userData.assemblyId=id;root.add(a);return a}
 const part=(owner:THREE.Group,id:string,construction:string,build:(g:Linework)=>void)=>{
  const a=new THREE.Group();a.name=id;a.userData.partId=id;a.userData.anatomy={construction,status:'UNRESOLVED'}
  const g=new Linework(spacing*2);build(g)
  // Old illustration (u,v,h) is reflected into the app coordinate system.
  // Custom band extrusions declare their outward orientation explicitly here.
  if(construction==='closed_annular_belt'||construction==='perforated_side_guard'||(construction==='host_derived_curved_mounting_tab'&&id.endsWith('.far.beam')))for(const layer of Object.values(g.layers))for(let i=0;i<layer.faces.length;i+=9){const b=layer.faces.slice(i+3,i+6);layer.faces.splice(i+3,3,...layer.faces.slice(i+6,i+9));layer.faces.splice(i+6,3,...b)}
  // Outlines remain continuous; dots have one stable sample per physical corner.
  for(const data of Object.values(g.layers)){const seen=new Set<string>(),dots:number[]=[];for(let i=0;i<data.dots.length;i+=3){const p=data.dots.slice(i,i+3),key=p.map(v=>v.toFixed(6)).join(',');if(!seen.has(key)){seen.add(key);if(seen.size%4===1)dots.push(...p)}}data.dots=dots}
  addLinework(a,g,materials);a.children.forEach(o=>{o.userData.partId=id;o.userData.partRanges=[{partId:id,start:0,count:(o as THREE.Mesh).geometry.getAttribute('position').count}]});owner.add(a);return a
 }
 const box=(a:THREE.Group,id:string,lo:V3,hi:V3)=>part(a,id,'closed_solid',g=>{const p=rigPoint(lo),q=rigPoint(hi);g.box(Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.min(p[2],q[2]),Math.abs(q[0]-p[0]),Math.abs(q[1]-p[1]),Math.abs(q[2]-p[2]))})
 const cylinder=(a:THREE.Group,id:string,u:number,v:number,h:number,r:number,length:number)=>part(a,id,'closed_cylinder',g=>{const p=rigPoint([u,v,h]);g.cylinder(...p,r*3,length*3)})
 const ringTube=(g:Linework,outerLo:V3[],outerHi:V3[],innerLo:V3[],innerHi:V3[])=>{
  const n=outerLo.length;for(let i=0;i<n;i++){const j=(i+1)%n;g.face([outerLo[i],outerHi[i],outerHi[j],outerLo[j]]).face([innerLo[i],innerLo[j],innerHi[j],innerHi[i]]).face([outerLo[i],outerLo[j],innerLo[j],innerLo[i]]).face([outerHi[i],innerHi[i],innerHi[j],outerHi[j]])}
  for(const ring of [outerLo,outerHi,innerLo,innerHi])g.path(ring,'structure',true,false)
 }
 const tube=(owner:THREE.Group,id:string,u:number,v:number,h:number,r:number,bore:number,length:number)=>{
  const a=part(owner,id,'closed_annular_axial_solid',g=>{
   const ring=(rad:number,y:number):V3[]=>Array.from({length:32},(_,i)=>{const t=i*Math.PI/16;return[Math.cos(t)*rad*3,y,Math.sin(t)*rad*3]})
   ringTube(g,ring(r,-length*1.5),ring(r,length*1.5),ring(bore,-length*1.5),ring(bore,length*1.5))
  });a.rotation.x=Math.PI/2;a.position.set(...rigPoint([u,v,h]));return a
 }
 const chassis=assembly('rig/chassis'),under=assembly('rig/undercarriage'),jacks=assembly('rig/stabilizers')
 // Far jack rods pass the deck edge through small real notches, rather than
 // intersecting a sealed slab. The visible outer deck footprint is retained.
 const deck=part(chassis,'deck.rear','closed_notched_deck',g=>{
  const r=.05,profile:[number,number][]=[[0,.25],[0,-.75+r]]
  for(let i=1;i<=24;i++){const a=i*Math.PI/24;profile.push([r*Math.sin(a),-.75+r*Math.cos(a)])}
  profile.push([0,-3.25+r]);for(let i=1;i<=12;i++){const a=i*Math.PI/24;profile.push([r*Math.sin(a),-3.25+r*Math.cos(a)])}
  profile.push([2,-3.25],[2,.25]);const p=(q:[number,number],h:number)=>rigPoint([q[0],q[1],h])
  g.face(profile.map(q=>p(q,.5))).face(profile.map(q=>p(q,.75)).reverse())
  for(let i=0;i<profile.length;i++){const j=(i+1)%profile.length;g.face([p(profile[i],.5),p(profile[i],.75),p(profile[j],.75),p(profile[j],.5)]);g.line(p(profile[i],.75),p(profile[j],.75)).line(p(profile[i],.5),p(profile[j],.5))}
 });deck.userData.source='5499:91067..91069; exterior retained; candidate far-jack edge notches clear actual ram'
 const power=box(chassis,'power.enclosure',[.25,-2.75,.75],[1.75,-1.25,1.75])
 box(chassis,'power.reservoir',[.25,-1.25,.75],[1,-.5,1.5]);box(chassis,'power.control-cabinet',[1,-1,.75],[1.5,-.5,1.25])
 const grille=new Linework(spacing*3),u=1.75+.002
 // Radiator is derived from the actual u-max host. Its divisions follow the source.
 const corners:V3[]=[[u,-2.75,1],[u,-1.75,1],[u,-1.75,1.5],[u,-2.75,1.5]]
 grille.face(corners.map(rigPoint),'structure',.64).path(corners.map(rigPoint),'structure',true,false)
 for(let v=-2.5;v<=-1.75;v+=.25)grille.line(rigPoint([u,v,1]),rigPoint([u,v,1.5]),'structure',false)
 const feature=new THREE.Group();feature.name='power.vent-markings';feature.userData.featureId='power.vent-markings';feature.userData.hostPartId='power.enclosure';feature.userData.derivation={hostSurface:'u-max',boundary:[[.25,-2.75,.75],[1.75,-1.25,1.75]],uOffset:.002,vertical:[1,1.5],longitudinal:[-2.75,-1.75]};addLinework(feature,grille,materials);power.add(feature)
 const seams=new Linework(spacing*3)
 for(let v=-3;v<=0;v+=.25)seams.line(rigPoint([1.5,v,.751]),rigPoint([2,v,.751]),'structure',false)
 const walkway=new THREE.Group();walkway.name='deck.walkway-seams';walkway.userData.featureId='deck.walkway-seams';walkway.userData.hostPartId='deck.rear';walkway.userData.derivation={hostSurface:'h-max',height:.751,normalOffset:.001,u:[1.5,2],v:[-3,0],pitch:.25};addLinework(walkway,seams,materials);deck.add(walkway)
 // Two real hollow pipe pieces meet on one45° miter plane. Neither the
 // outlet nor the stack is sealed by a circular cap through the gas passage.
 const c=rigPoint([.25,-2.75,2.25]),lowY=1.75*3
 const pipeRing=(rad:number,kind:'bottom'|'miter'|'outlet'):V3[]=>Array.from({length:32},(_,i)=>{const t=i*Math.PI/16,co=Math.cos(t)*rad,si=Math.sin(t)*rad;return kind==='bottom'?[c[0]+co,lowY,c[2]+si]:kind==='miter'?[c[0]+co,c[1]-co,c[2]+si]:[c[0]+.75,c[1]-co,c[2]+si]})
 part(chassis,'power.exhaust','closed_hollow_mitered_pipe',g=>ringTube(g,pipeRing(.075,'bottom'),pipeRing(.075,'miter'),pipeRing(.054,'bottom'),pipeRing(.054,'miter')))
 part(chassis,'power.exhaust-outlet','closed_hollow_mitered_pipe',g=>ringTube(g,pipeRing(.075,'miter'),pipeRing(.075,'outlet'),pipeRing(.054,'miter'),pipeRing(.054,'outlet')))
 for(const [label,u0,u1]of [['far',0,.5],['near',1.5,2]] as const){
  // A retained annular belt bounds a real running-gear cavity on both sides.
  const outer:[number,number][]=[[-3,.25],[-2.75,0],[-.25,0],[0,.25],[-.25,.5],[-2.75,.5]]
  const inner=outer.map(([v,h])=>[-1.5+(v+1.5)*.965,.25+(h-.25)*.84] as [number,number])
  part(under,`tracks.${label}.belt`,'closed_annular_belt',g=>{
   const p=(q:[number,number],u:number)=>rigPoint([u,q[0],q[1]])
   for(let i=0;i<6;i++){const j=(i+1)%6,a=outer[i],b=outer[j],c=inner[i],d=inner[j];g.face([p(a,u0),p(b,u0),p(b,u1),p(a,u1)]).face([p(c,u0),p(c,u1),p(d,u1),p(d,u0)]).face([p(a,u0),p(c,u0),p(d,u0),p(b,u0)]).face([p(a,u1),p(b,u1),p(d,u1),p(c,u1)]);g.line(p(a,u0),p(b,u0)).line(p(a,u1),p(b,u1))}
   for(let v=-2.75;v<=-.25;v+=.25)g.line(rigPoint([u0,v,.5]),rigPoint([u1,v,.5]))
  })
  // Thin side guard with actual circular roller openings. It closes the source's
  // dark side-band silhouette while retaining wheel material and axle clearances.
  part(under,`tracks.${label}.guard`,'perforated_side_guard',g=>{
   const holes=[[-.5,.19],[-1.25,.14],[-2,.14],[-2.5,.19]].map(([v,r])=>Array.from({length:32},(_,i)=>{const a=-i*Math.PI/16;return new THREE.Vector2(v+(r+.006)*Math.cos(a),.25+(r+.006)*Math.sin(a))}))
   const contour=outer.map(([v,h])=>new THREE.Vector2(v,h)),points=[...contour,...holes.flat()],lo=label==='near'?1.94:.02,hi=lo+.04,at=(i:number,u:number)=>rigPoint([u,points[i].x,points[i].y])
   for(const t of THREE.ShapeUtils.triangulateShape(contour,holes)){g.face(t.map(i=>at(i,lo)).reverse(),'structure',.60).face(t.map(i=>at(i,hi)),'structure',.60)}
   for(const ring of [contour,...holes])for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];g.face([rigPoint([lo,a.x,a.y]),rigPoint([lo,b.x,b.y]),rigPoint([hi,b.x,b.y]),rigPoint([hi,a.x,a.y])],'structure',.60)}
  })
  // Longitudinal frames lie INBOARD of the wheel material. Bored bearing
  // seats and independent axles carry the rollers; no beam cuts through a wheel.
  const frameLo=label==='near'?1.35:.5,frameHi=label==='near'?1.5:.65
  const stations=[[-.5,.19],[-1.25,.14],[-2,.14],[-2.5,.19]]
  part(under,`tracks.${label}.frame`,'bored_inboard_running_frame',g=>{
   const contour=[[-2.7,.2],[-.3,.2],[-.3,.4],[-2.7,.4]].map(([v,h])=>new THREE.Vector2(v,h)),holes=stations.map(([v])=>Array.from({length:32},(_,i)=>{const t=-i*Math.PI/16;return new THREE.Vector2(v+.04*Math.cos(t),.25+.04*Math.sin(t))})),vertices=[...contour,...holes.flat()],at=(i:number,u:number)=>rigPoint([u,vertices[i].x,vertices[i].y])
   for(const t of THREE.ShapeUtils.triangulateShape(contour,holes))g.face(t.map(i=>at(i,frameLo))).face(t.map(i=>at(i,frameHi)).reverse())
   for(const ring of [contour,...holes])for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];g.face([rigPoint([frameLo,a.x,a.y]),rigPoint([frameHi,a.x,a.y]),rigPoint([frameHi,b.x,b.y]),rigPoint([frameLo,b.x,b.y])])}
  })
  for(const [i,[v,r]]of stations.entries()){
   tube(under,`tracks.${label}.roller.${i}`,(u0+u1)/2,v,.25,r,.035,.5)
   tube(under,`tracks.${label}.hub.${i}`,label==='near'?u1+.0225:u0-.0225,v,.25,.055,.034,.035)
   tube(under,`tracks.${label}.bearing.${i}`,(frameLo+frameHi)/2,v,.25,.04,.035,frameHi-frameLo)
   const shaft=part(under,`tracks.${label}.axle.${i}`,'closed_axle_shaft',g=>{g.cylinder(0,-1.08,0,.034*3,2.16)})
   shaft.rotation.x=Math.PI/2;shaft.position.set(...rigPoint([label==='near'?1.68:.32,v,.25]))
  }
 }
 for(const [id,v]of [['far',-2.3],['near',-.7]] as const)box(chassis,`chassis.${id}.crossbearer`,[.65,v-.125,.32],[1.35,v+.125,.5])
 for(const [end,side,u,v]of [['front','far',0,-.75],['rear','far',0,-3.25],['front','near',2.25,.25],['rear','near',2.25,-3]] as const){
  const id=`jack.${end}.${side}`,a=assembly(id);jacks.add(a)
  cylinder(a,`${id}.pad`,u,v,0,.21,.04)
  cylinder(a,`${id}.ram`,u,v,.04,.04,.76)
  // Cylindrical sleeve with open rod gland and closed upper cap; no square jack.
  part(a,`${id}.sleeve`,'closed_hollow_cylinder_with_gland',g=>{
   const n=32,r=.115*3,inner=.042*3,lo=.75*3,hi=2*3,c=rigPoint([u,v,0])
   const p=(angle:number,rad:number,h:number):V3=>[c[0]+Math.cos(angle)*rad,h,c[2]+Math.sin(angle)*rad]
   const top:V3[]=[],ceiling:V3[]=[]
   for(let i=0;i<n;i++){const t=i*2*Math.PI/n,s=(i+1)*2*Math.PI/n;g.face([p(t,r,lo),p(t,r,hi),p(s,r,hi),p(s,r,lo)]).face([p(t,inner,lo),p(s,inner,lo),p(s,inner,hi-.12),p(t,inner,hi-.12)]).face([p(t,r,lo),p(s,r,lo),p(s,inner,lo),p(t,inner,lo)]);top.push(p(t,r,hi));ceiling.push(p(t,inner,hi-.12))}
   g.face([...top].reverse()).face(ceiling)
   g.circle([c[0],hi,c[2]],r,'xz','structure',32).circle([c[0],lo,c[2]],r,'xz','structure',32)
   g.line([c[0]-r,lo,c[2]],[c[0]-r,hi,c[2]]).line([c[0]+r,lo,c[2]],[c[0]+r,hi,c[2]])
  })
  // Welded mounting tab terminates on the actual sleeve's curved outer wall.
  // Its curved seat is derived from the host radius, keeping the moving ram clear.
  part(a,`${id}.beam`,'host_derived_curved_mounting_tab',g=>{
   const width=.065,r=.115,edge=side==='near'?2:.25,sign=side==='near'?-1:1,profile:[number,number][]=[[edge,v-width]]
   const ring=Array.from({length:32},(_,i)=>[r*Math.cos(i*Math.PI/16),r*Math.sin(i*Math.PI/16)]),stations=[-width,...ring.map(p=>p[1]).filter(dv=>dv>-width+1e-8&&dv<width-1e-8),width].sort((a,b)=>a-b)
   for(const dv of [...new Set(stations.map(n=>Number(n.toFixed(12))))]){
    const hits:number[]=[];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(Math.abs(a[1]-b[1])>1e-10&&dv>=Math.min(a[1],b[1])-1e-9&&dv<=Math.max(a[1],b[1])+1e-9)hits.push(a[0]+(b[0]-a[0])*(dv-a[1])/(b[1]-a[1]))}
    profile.push([u+(sign<0?Math.min(...hits):Math.max(...hits)),v+dv])
   }
   profile.push([edge,v+width]);const p=(q:[number,number],h:number)=>rigPoint([q[0],q[1],h])
   g.face(profile.map(q=>p(q,.65))).face(profile.map(q=>p(q,.9)).reverse())
   for(let i=0;i<profile.length;i++){const j=(i+1)%profile.length;g.face([p(profile[i],.65),p(profile[i],.9),p(profile[j],.9),p(profile[j],.65)])}
  }).userData.hostDerivation={hostPartId:`${id}.sleeve`,radius:.115,sharedAxis:[u,v],tabVertical:[.65,.9],contactVertical:[.75,.9],ramClearance:.115-.04,units:'old illustration units; bonded seat intent'}
 }
 attachSourceMast(root,materials,spacing)
 return {root,animate(_time,_amplitude){/* The source-selected assembled state is fixed until connected carrier travel is evidenced. */}}
}
