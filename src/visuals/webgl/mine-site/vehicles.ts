import*as THREE from'three'
import raw from'./vehiclesData.json'
import detailRaw from'./vehiclesParts.json'
import{Linework,addLinework,type V3,type InkMaterials}from'./linework'
import type{Model,ModelSpec}from'./models'
type Definition={masterId:string;origin:[number,number];sourceBounds:[number,number];center:[number,number];shapes:{name:string;sourceNode:string;points:V3[]}[]}
export const vehicleSources=raw as unknown as Record<string,Definition>
export const isVehicleKind=(kind:string)=>kind in vehicleSources
export function createVehicle(spec:ModelSpec,materials:InkMaterials,spacing:number):Model{
 if(spec.kind in detailRaw.definitions)return createDetailedVehicle(spec,materials,spacing)
 const kind=spec.kind,d=vehicleSources[kind],root=new THREE.Group();root.name=kind
 const at=([u,v,h]:V3):V3=>[3*(v-d.center[1]),3*h,3*(d.center[0]-u)]
 root.userData.anatomy={sourceMaster:d.masterId,units:'illustration units, not metres',phase:'Early major-volume checkpoint; detailed anatomy and independent acceptance pending',motion:'UNRESOLVED; fixed current-source pose'}
 root.userData.sourceProjection={origin:d.origin,rootPixel:[d.origin[0]+52.225*(d.center[0]-d.center[1]),d.origin[1]+30.1521*(d.center[0]+d.center[1])],cameraDirection:[1,1,-1]}
 const assembly=(id:string)=>{const g=new THREE.Group();g.name=id;g.userData.assemblyId=id;root.add(g);return g},body=assembly(kind+'/body'),support=assembly(kind+'/support'),attachment=assembly(kind+'/attachment')
 const part=(parent:THREE.Group,id:string,work:(g:Linework)=>void,landmarks:unknown)=>{const o=new THREE.Group(),g=new Linework(spacing*3);o.name=id;o.userData.partId=id;o.userData.anatomy={construction:'Closed finite major material volume; early checkpoint only',landmarks,status:'UNRESOLVED_pending_independent_checkpoint'};work(g);for(const layer of Object.values(g.layers))layer.dots=[];addLinework(o,g,materials);o.traverse(c=>{if(c instanceof THREE.Mesh||c instanceof THREE.LineSegments||c instanceof THREE.Points){c.userData.partId=id;c.userData.partRanges=[{partId:id,start:0,count:c.geometry.getAttribute('position').count}]}});parent.add(o);return o}
 const face=(g:Linework,p:V3[],normal:V3)=>{const n=new THREE.Vector3(...p[1]).sub(new THREE.Vector3(...p[0])).cross(new THREE.Vector3(...p[2]).sub(new THREE.Vector3(...p[0])));g.face(n.dot(new THREE.Vector3(...normal))<0?[...p].reverse():p)}
 const extrudeU=(parent:THREE.Group,id:string,profile:[number,number][],u0:number,u1:number)=>part(parent,id,g=>{
  const flat=profile.map(p=>new THREE.Vector2(...p)),tri=THREE.ShapeUtils.triangulateShape(flat,[]),a=profile.map(([v,h])=>at([u0,v,h])),b=profile.map(([v,h])=>at([u1,v,h]));for(const t of tri){face(g,t.map(i=>a[i]),[0,0,1]);face(g,t.map(i=>b[i]),[0,0,-1])}let area=0;for(let i=0;i<profile.length;i++){const j=(i+1)%profile.length;area+=profile[i][0]*profile[j][1]-profile[j][0]*profile[i][1]}for(let i=0;i<a.length;i++){const j=(i+1)%a.length,n=new THREE.Vector3(...b[i]).sub(new THREE.Vector3(...a[i])).cross(new THREE.Vector3(...a[j]).sub(new THREE.Vector3(...a[i])));if(area<0)n.negate();face(g,[a[i],a[j],b[j],b[i]],n.toArray()as V3)}g.path(a,'structure',true).path(b,'structure',true)
 },{u0,u1,profile})
 const box=(parent:THREE.Group,id:string,lo:V3,hi:V3)=>extrudeU(parent,id,[[lo[1],lo[2]],[hi[1],lo[2]],[hi[1],hi[2]],[lo[1],hi[2]]],lo[0],hi[0])
 const source=(name:string)=>{const s=d.shapes.find(s=>s.name===name);if(!s)throw Error('Missing source '+name);return s}
 const sourceSide=(parent:THREE.Group,id:string,name:string,u0:number,u1:number)=>extrudeU(parent,id,source(name).points.map(p=>[p[1],p[2]]),u0,u1)
 const tyre=(id:string,u:number,v:number,r:number)=>part(support,id,g=>{const a:V3[]=[],b:V3[]=[],count=24;for(let i=0;i<count;i++){const t=2*Math.PI*i/count;a.push(at([u-r*.3,v+r*Math.cos(t),r+r*Math.sin(t)]));b.push(at([u+r*.3,v+r*Math.cos(t),r+r*Math.sin(t)]))}face(g,a,[0,0,1]);face(g,b,[0,0,-1]);for(let i=0;i<count;i++){const j=(i+1)%count;face(g,[a[i],a[j],b[j],b[i]],[Math.cos((i+.5)*Math.PI*2/count),Math.sin((i+.5)*Math.PI*2/count),0])}g.path(a,'structure',true).path(b,'structure',true)},{center:[u,v,r],radius:r,width:r*.6})
 if(kind==='truck'||kind==='utility'){
  const truck=kind==='truck',W=truck?1.5:1.25,rear=truck?-4:-3.25,cabBack=truck?-1.25:-2.25,bedEnd=cabBack,top=truck?1.75:1.25
  box(body,kind+'.chassis',[.25,rear,.25],[W-.25,0,.5]);box(body,kind+'.bed-floor',[0,rear,.625],[W,bedEnd,.75]);
  box(body,kind+'.bed-far',[0,rear,.75],[.025,bedEnd,1]);box(body,kind+'.bed-near',[W-.025,rear,.75],[W,bedEnd,1]);box(body,kind+'.tailgate',[.025,rear,.75],[W-.025,rear+.025,1]);box(body,kind+'.headboard',[.025,bedEnd-.025,.75],[W-.025,bedEnd,truck?1.25:1]);
  sourceSide(body,kind+'.cab','Cab / Near side body',0,W)
  if(!truck)box(body,kind+'.bonnet',[0,-.75,.5],[W,0,.75])
  for(const u of[0,W])for(const v of truck?[-3,-.75]:[-2.5,-.5])tyre(`${kind}.tyre.${u}.${v}`,u,v,.25)
  root.userData.checkpointLandmarks={wheelbase:truck?2.25:2,tyreDiameter:.5,cabTop:top,bedLength:bedEnd-rear,bodyWidth:W,supportTrack:W,cabLength:truck?1.25:1.5,bodyLength:-rear,hoodLength:truck?0:.75}
 }else if(kind==='forklift'){
  box(body,kind+'.chassis',[0,-1.5,.25],[.75,0,.5]);sourceSide(body,kind+'.counterweight','Counterweight / Near cast side',0,.75)
  box(body,kind+'.canopy',[0,-1.25,1.475],[.75,-.375,1.5]);for(const u of[0,.725]){box(body,`${kind}.guard.rear.${u}`,[u,-1.2625,.75],[u+.025,-1.2375,1.475]);extrudeU(body,`${kind}.guard.forward.${u}`,[[-.2625,.5],[-.2375,.5],[-.3625,1.475],[-.3875,1.475]],u,u+.025)}
  for(const u of[0,.75]){tyre(`${kind}.steering.${u}`,u,-1.3125,.15);tyre(`${kind}.drive.${u}`,u,-.1875,.225)}
  for(const u of[0,.625])box(attachment,`${kind}.mast.${u}`,[u,-.125,.25],[u+.125,0,1.75]);box(attachment,kind+'.mast-cross',[.125,-.125,1.625],[.625,0,1.75]);
  for(const[u,side]of[[.125,'Far'],[.5,'Near']]as const)sourceSide(attachment,`${kind}.fork.${side}`,side+' fork / Solid L-section side with tapered toe',u,u+.125)
  root.userData.checkpointLandmarks={wheelbase:1.125,driveDiameter:.45,steeringDiameter:.3,canopyTop:1.5,bodyLength:1.5,mastTop:1.75,forkReach:.75,mastWidth:.75,bodyWidth:.75}
 }else{
  const profile:[number,number][]=[[-1.75,.25],[-1.5,0],[-.25,0],[0,.25],[-.25,.5],[-1.5,.5]]
  extrudeU(support,kind+'.track.far',profile,0,.375);extrudeU(support,kind+'.track.near',profile,.75,1.125)
  box(body,kind+'.frame',[.25,-1.75,.375],[1,-0,.5]);sourceSide(body,kind+'.engine','Engine enclosure / Near service panel',.25,1);sourceSide(body,kind+'.cab','Cab / Near door shell',.125,1)
  extrudeU(attachment,kind+'.blade',[ [.5,0],[.375,.25],[.25,.5],[.25,.625],[.22,.625],[.22,.5],[.345,.24],[.47,0]],-.225,1.225)
  sourceSide(attachment,kind+'.blade-end.far','Far blade end / Side wear plate',-.25,-.225);sourceSide(attachment,kind+'.blade-end.near','Near blade end / Side wear plate',1.225,1.25)
  root.userData.checkpointLandmarks={cabTop:1.5,trackLength:1.75,supportWidth:1.125,bladeWidth:1.5,bladeHeight:.625,overallLength:2.375}
 }
 return{root,animate(){}}
}

type SolidPart={id:string;assembly:string;positions:V3[];triangles:[number,number,number][];sourceNodes:string[];construction:string;shade:number;details:Record<string,unknown>;volumeNative:number;connectedComponents:number}
type SourceFeature={id:string;sourceNode:string;name:string;hostPartId:string;points:V3[];closed:boolean;ink:'structure'|'activity';role:string}
function createDetailedVehicle(spec:ModelSpec,materials:InkMaterials,spacing:number):Model{
 const kind=spec.kind,d=(detailRaw.definitions as unknown as Record<string,{masterId:string;origin:[number,number];center:[number,number];parts:SolidPart[];features:SourceFeature[];interfaces:unknown[]}>)[kind],root=new THREE.Group();root.name=kind
 const at=([u,v,h]:V3):V3=>[3*(v-d.center[1]),3*h,3*(d.center[0]-u)],assemblies=new Map<string,THREE.Group>(),owners=new Map<string,THREE.Group>()
 root.userData.anatomy={sourceMaster:d.masterId,phase:'Detailed static candidate; independent final review required',units:'Illustration coordinates, not metres/OEM dimensions',motion:'UNRESOLVED; held in current source static pose'}
 root.userData.sourceProjection={origin:d.origin,rootPixel:[d.origin[0]+52.225*(d.center[0]-d.center[1]),d.origin[1]+30.1521*(d.center[0]+d.center[1])],cameraDirection:[1,1,-1]};root.userData.interfaces=d.interfaces
 for(const p of d.parts){
  let assembly=assemblies.get(p.assembly);if(!assembly){assembly=new THREE.Group();assembly.name=p.assembly;assembly.userData.assemblyId=p.assembly;assemblies.set(p.assembly,assembly);root.add(assembly)}
  const owner=new THREE.Group();owner.name=p.id;owner.userData.partId=p.id;owner.userData.sourceNodes=p.sourceNodes;owner.userData.anatomy={construction:p.construction,details:p.details,sourceVolume:p.volumeNative,connectedComponents:p.connectedComponents,status:'UNRESOLVED_pending_independent_final'};assembly.add(owner);owners.set(p.id,owner)
  const g=new Linework(spacing*3),ink=p.details.ink==='activity'?'activity':'structure',ps=p.positions.map(at)
  const albedo=new THREE.Color('#e0e7ec'),ratio=(hex:string)=>{const c=new THREE.Color(hex);return[c.r/albedo.r,c.g/albedo.g,c.b/albedo.b]}
  for(const tri of p.triangles){const start=g.layers[ink].faceColors.length;g.face([ps[tri[2]],ps[tri[1]],ps[tri[0]]],ink,p.shade);let color:number[]|null=null
   if(p.id.includes('.tyre.')){const us=tri.map(i=>p.positions[i][0]),side=Math.max(...us)-Math.min(...us)<1e-7;color=ratio(side?'#ccd7df':'#8296a4')}
   else if(p.id.includes('.rim.')||p.id.includes('.roller-end-cap.'))color=ratio('#edf1f4')
   else if(p.id.includes('.glazing.'))color=ratio('#b9cfdc')
   else if(p.id.includes('.belt.')||p.id.includes('.side-guard.'))color=ratio('#8296a4')
   if(color)for(let i=start;i<g.layers[ink].faceColors.length;i++)g.layers[ink].faceColors[i]=color[(i-start)%3]
  }
  // Only actual physical creases are outlined; triangulation edges remain invisible.
  const edges=new Map<string,{a:number;b:number;normals:THREE.Vector3[]}>()
  for(const tri of p.triangles){const a=new THREE.Vector3(...ps[tri[0]]),normal=new THREE.Vector3(...ps[tri[1]]).sub(a).cross(new THREE.Vector3(...ps[tri[2]]).sub(a)).normalize();for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(',');if(!edges.has(key))edges.set(key,{a,b,normals:[]});edges.get(key)!.normals.push(normal)}}
  for(const edge of edges.values())if(edge.normals.length!==2||edge.normals[0].dot(edge.normals[1])<Math.cos(Math.PI/5))g.line(ps[edge.a],ps[edge.b],ink,false)
  addLinework(owner,g,materials);for(const child of owner.children){child.userData.partId=p.id;child.userData.partRanges=[{partId:p.id,start:0,count:(child as THREE.Mesh).geometry.getAttribute('position').count}]}
 }
 for(const f of d.features){const host=owners.get(f.hostPartId);if(!host)throw Error('Unowned source feature '+f.name+' -> '+f.hostPartId);const o=new THREE.Group(),g=new Linework(spacing*3);o.name=f.name;o.userData.featureId=f.id;o.userData.hostPartId=f.hostPartId;o.userData.sourceNode=f.sourceNode;o.userData.construction=f.role;g.path(f.points.map(at),f.ink,f.closed,false);addLinework(o,g,materials);host.add(o);for(const child of o.children){child.userData.partId=f.hostPartId;child.userData.featureId=f.id;child.userData.hostPartId=f.hostPartId;child.userData.partRanges=[{partId:f.hostPartId,featureId:f.id,hostPartId:f.hostPartId,start:0,count:(child as THREE.LineSegments).geometry.getAttribute('position').count}]}}
 root.userData.sourceMapping=d.parts.map(p=>({partId:p.id,sourceNodes:p.sourceNodes,construction:p.construction}));return{root,animate(){}}
}
