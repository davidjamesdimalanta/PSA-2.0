import*as THREE from'three'
import sourceJson from'./modularData.json'
import{Linework,addLinework,type V3,type InkMaterials}from'./linework'
import type{Model,ModelSpec}from'./models'
type Shape={name:string;sourceNode:string|null;points:V3[];tag:string}
type Definition={masterId:string;L:number;W:number;floorBottom:number;floorTop:number;eave:number;top:number;origin:[number,number];exteriorShapes:Shape[]}
export const modularSources=sourceJson as unknown as Record<string,Definition>
export const modularByMaster=(id:string)=>Object.entries(modularSources).find(([,d])=>d.masterId===id)
export const isModularSpec=(spec:ModelSpec)=>!!spec.sourceMaster&&!!modularByMaster(spec.sourceMaster)
export function createModularBuilding(spec:ModelSpec,materials:InkMaterials,spacing:number):Model{
 const entry=modularByMaster(spec.sourceMaster??'');if(!entry)throw Error('Unknown modular source master');const[kind,d]=entry,root=new THREE.Group();root.name=kind
 const at=([u,v,h]:V3):V3=>[(v-d.W/2)*3,h*3,(d.L/2-u)*3],interfaces:unknown[]=[],hosts:unknown[]=[]
 root.userData.anatomy={sourceMaster:d.masterId,units:'illustration units; not metres',state:'Current Default closed opaque exterior',exclusions:'Room furniture, plumbing circuits and other hidden interior equipment; no cutaway/door motion/engineering rating claimed'}
 root.userData.sourceProjection={origin:d.origin,rootPixel:[d.origin[0]+52.225*(d.L-d.W)/2,d.origin[1]+30.1521*(d.L+d.W)/2],cameraDirection:[1,1,-1]}
 const assembly=(id:string)=>{const a=new THREE.Group();a.name=id;a.userData.assemblyId=id;root.add(a);return a},base=assembly(kind+'/base'),walls=assembly(kind+'/enclosure'),roof=assembly(kind+'/roof'),fittings=assembly(kind+'/fittings')
 const part=(owner:THREE.Group,id:string,construction:string,build:(g:Linework)=>void,landmarks:unknown={})=>{const a=new THREE.Group();a.name=id;a.userData.partId=id;a.userData.anatomy={construction,landmarks,status:'UNRESOLVED_pending_independent_review'};const g=new Linework(spacing*3);build(g);
 if(kind.startsWith('container'))for(const data of Object.values(g.layers)){
  const lines:number[]=[]
  for(let i=0;i<data.lines.length;i+=6){const a=data.lines.slice(i,i+3),b=data.lines.slice(i+3,i+6),horizontal=Math.abs(a[1]-b[1])<1e-6,level=a[1]/3
   if((id===kind+'.wall.near'||id===kind+'.wall.far'||id.startsWith(kind+'.rail.upper.'))&&horizontal&&Math.abs(level-(d.top-.125))<1e-6)continue
   if(id===kind+'.floor'&&horizontal&&Math.abs(level-(d.floorTop-.0125))<1e-6)continue
   if(id===kind+'.chassis'&&horizontal&&Math.abs(level-(d.floorTop-.0125))<1e-6)continue
   lines.push(...a,...b)
  }data.lines=lines
 }
 for(const data of Object.values(g.layers)){const seen=new Set<string>(),dots:number[]=[];for(let i=0;i<data.dots.length;i+=3){const p=data.dots.slice(i,i+3),key=p.map(v=>v.toFixed(6)).join(',');if(!seen.has(key)){seen.add(key);if(seen.size%4===1)dots.push(...p)}}data.dots=dots}addLinework(a,g,materials);for(const child of a.children){child.userData.partId=id;child.userData.partRanges=[{partId:id,start:0,count:(child as THREE.Mesh).geometry.getAttribute('position').count}]}owner.add(a);return a}
 const box=(owner:THREE.Group,id:string,lo:V3,hi:V3,shade=1)=>{const a=at(lo),b=at(hi);return part(owner,id,'closed retained material prism',g=>{const start=g.layers.structure.faceColors.length;g.box(Math.min(a[0],b[0]),a[1],Math.min(a[2],b[2]),Math.abs(b[0]-a[0]),b[1]-a[1],Math.abs(b[2]-a[2]));for(let i=start;i<g.layers.structure.faceColors.length;i++)g.layers.structure.faceColors[i]=shade},{sourceMin:lo,sourceMax:hi})}
 const face=(g:Linework,ps:V3[],n:V3)=>{const a=new THREE.Vector3(...ps[0]),b=new THREE.Vector3(...ps[1]).sub(a),c=new THREE.Vector3(...ps[2]).sub(a);g.face(b.cross(c).dot(new THREE.Vector3(...n))<0?[...ps].reverse():ps)}
 const extrude=(g:Linework,outer:V3[],holes:V3[][],delta:V3)=>{const direction=new THREE.Vector3(...delta),dot=(r:V3[])=>{const n=new THREE.Vector3();for(let i=0;i<r.length;i++)n.add(new THREE.Vector3(...r[i]).cross(new THREE.Vector3(...r[(i+1)%r.length])));return n.dot(direction)},ring=dot(outer)<0?[...outer].reverse():outer,inside=holes.map(r=>dot(r)>0?[...r].reverse():r),points=[...ring,...inside.flat()],drop=delta.findIndex(v=>v!==0),project=(r:V3[])=>r.map(p=>new THREE.Vector2(...p.filter((_,k)=>k!==drop)as[number,number])),top=(p:V3)=>p.map((v,k)=>v+delta[k])as V3;for(const t of THREE.ShapeUtils.triangulateShape(project(ring),inside.map(project))){face(g,t.map(i=>points[i]),delta.map(v=>-v)as V3);face(g,t.map(i=>top(points[i])),delta)}for(const r of[ring,...inside])for(let i=0;i<r.length;i++){const j=(i+1)%r.length,n=new THREE.Vector3(...r[j]).sub(new THREE.Vector3(...r[i])).cross(direction);face(g,[r[i],r[j],top(r[j]),top(r[i])],n.toArray()as V3)}g.path(ring,'structure',true);for(const r of inside)g.path(r,'structure',true);g.path(ring.map(top),'structure',true)}
 const sourceWall=new THREE.Color().setRGB(224/255,231/255,236/255,THREE.SRGBColorSpace),sourcePane=new THREE.Color().setRGB(185/255,207/255,220/255,THREE.SRGBColorSpace),sourceGrille=new THREE.Color().setRGB(204/255,215/255,223/255,THREE.SRGBColorSpace)
 const paneRatio=(color:THREE.Color)=>[color.r/sourceWall.r,color.g/sourceWall.g,color.b/sourceWall.b]
 const t=.025,container=kind.startsWith('container'),shape=(prefix:string)=>d.exteriorShapes.find(s=>s.name.startsWith(prefix)),rect=(s:Shape)=>{const axis=s.points.every(p=>Math.abs(p[1]-s.points[0][1])<1e-6)?'v':'u',k=axis==='v'?0:1;return{axis,plane:s.points[0][axis==='v'?1:0],lo:Math.min(...s.points.map(p=>p[k])),hi:Math.max(...s.points.map(p=>p[k])),bottom:Math.min(...s.points.map(p=>p[2])),top:Math.max(...s.points.map(p=>p[2]))}}
 const doors=d.exteriorShapes.filter(s=>/Entrance door.*(Metal leaf|Complete metal leaf)|Cargo door \d \/ Closed steel leaf/.test(s.name)),windows=d.exteriorShapes.filter(s=>/\/ Glazing$|\/ Obscured glass$|Extraction grille \d \/ Rectangular frame/.test(s.name)),openings=[...doors.map(s=>({s,r:rect(s),door:true})),...windows.map(s=>({s,r:rect(s),door:false}))]
 if(kind==='ablution')for(const[i,v]of[.25,1].entries())box(base,`${kind}.skid.${i+1}`,[0,v,0],[d.L,v+.25,.25])
 if(!container)box(base,`${kind}.floor`,[0,0,d.floorBottom],[d.L,d.W,d.floorTop])
 else {
  // Source rail mouths are real blind recesses with retained back and roof.
  // Hidden tunnel depth/load capacity remains unresolved.
  const q=.125,outline=(h:number):V3[]=>[[q,0,h],[d.L-q,0,h],[d.L-q,q,h],[d.L,q,h],[d.L,d.W-q,h],[d.L-q,d.W-q,h],[d.L-q,d.W,h],[q,d.W,h],[q,d.W-q,h],[0,d.W-q,h],[0,q,h],[q,q,h]],lower=outline(0)
  lower.splice(7,0,[d.L-.375,d.W,0],[d.L-.375,d.W-q,0],[d.L-.625,d.W-q,0],[d.L-.625,d.W,0],[.625,d.W,0],[.625,d.W-q,0],[.375,d.W-q,0],[.375,d.W,0])
  part(base,`${kind}.chassis`,'closed chassis rail material with actual source-mouth blind notches and casting exclusions',g=>extrude(g,lower.map(at),[],[0,(q-.0125)*3,0]),{mouths:[[.375,.625],[d.L-.625,d.L-.375]],blindDepth:q,hiddenTunnelDepth:'UNRESOLVED',sourceNodes:d.exteriorShapes.filter(s=>s.name.startsWith('Forklift pocket')).map(s=>s.sourceNode)})
  part(base,`${kind}.floor`,'closed retained deck plate caps the blind rail mouths and seats the wall enclosure',g=>extrude(g,outline(q-.0125).map(at),[],[0,.0375,0]))
  hosts.push({id:kind+'.forklift-mouths',hostPartId:kind+'.chassis',sourceNodes:d.exteriorShapes.filter(s=>s.name.startsWith('Forklift pocket')).map(s=>s.sourceNode),construction:'Actual blind rail-mouth recesses with retained back and roof. Hidden tunnel depth and load capacity UNRESOLVED.',depth:q})
 }

 const wall=(id:string,axis:'u'|'v',plane:number,length:number,outward:number)=>{
  const selected=openings.filter(o=>o.r.axis===axis&&Math.abs(o.r.plane-plane)<1e-6),doorNotches=selected.filter(o=>o.door).map(o=>({...o.r})).sort((a,b)=>a.lo-b.lo).reduce((out,x)=>{const previous=out[out.length-1];if(previous&&Math.abs(previous.hi-x.lo)<1e-6&&Math.abs(previous.top-x.top)<1e-6)previous.hi=x.hi;else out.push(x);return out},[]as ReturnType<typeof rect>[])
  // Longitudinal panels butt the end panels; material is not doubled at corners.
  const start=axis==='v'?t:0,end=length-(axis==='v'?t:0),profile:[number,number][]=[[start,d.floorTop]]
  for(const o of doorNotches)profile.push([o.lo,d.floorTop],[o.lo,o.top],[o.hi,o.top],[o.hi,d.floorTop])
  profile.push([end,d.floorTop],[end,d.eave-.0125],[start,d.eave-.0125])
  const pt=([u,h]:[number,number]):V3=>axis==='v'?at([u,plane,h]):at([plane,u,h]),holes=selected.filter(o=>!o.door).map(o=>[[o.r.lo,o.r.bottom],[o.r.hi,o.r.bottom],[o.r.hi,o.r.top],[o.r.lo,o.r.top]].map(p=>pt(p as[number,number]))),delta:V3=axis==='v'?[-outward*t*3,0,0]:[0,0,outward*t*3]
  part(walls,id,'closed finite wall; shared source opening boundaries; butt-seated end panels',g=>extrude(g,profile.map(pt),holes,delta),{axis,plane,outward,thickness:t,openings:selected.map(o=>({sourceNode:o.s.sourceNode,...o.r}))})
 }
 if(!container){wall(`${kind}.wall.far`,'v',0,d.L,-1);wall(`${kind}.wall.near`,'v',d.W,d.L,1);wall(`${kind}.wall.back`,'u',0,d.W,-1);wall(`${kind}.wall.end`,'u',d.L,d.W,1)}
 else {
  // Four slim posts seat on casting faces. Panel upper corners stop at those castings.
  for(const[uSide,u]of[['back',0],['front',d.L-t]]as const)for(const[vSide,v]of[['far',0],['near',d.W-t]]as const)box(walls,`${kind}.post.${uSide}.${vSide}`,[u,v,.125],[u+t,v+t,d.top-.125])
  for(const[side,v,out]of[['far',0,-1],['near',d.W,1]]as const){
   const outer:V3[]=[[t,v,.125]],folds=side==='near'?d.exteriorShapes.filter(s=>s.name.startsWith('Near side corrugation')):[]
   for(const s of folds){const u=s.points[0][0];outer.push([u-.0125,v,.125],[u,v-out*.00625,.125],[u+.0125,v,.125])}
   outer.push([d.L-t,v,.125],[d.L-t,v-out*t,.125],[t,v-out*t,.125])
   part(walls,`${kind}.wall.${side}`,'closed corrugated steel sheet, actual shallow V folds from source landmarks',g=>{extrude(g,outer.map(at),[],[0,(d.top-.25)*3,0]);for(const s of folds){const u=s.points[0][0];g.line(at([u,v-out*.00625,.125]),at([u,v-out*.00625,d.top-.125]))}},{thickness:t,sourceNodes:folds.map(s=>s.sourceNode),foldDepth:.00625})
   box(walls,`${kind}.rail.upper.${side}`,[.125,side==='far'?0:d.W-t,d.top-.125],[d.L-.125,side==='far'?t:d.W,d.top-.0125])
  }
  box(walls,`${kind}.wall.back`,[0,t,.125],[t,d.W-t,d.top-.125])
  box(walls,`${kind}.rail.upper.back`,[0,.125,d.top-.125],[t,d.W-.125,d.top-.0125])
  for(const[side,v0,v1]of[['far',t,.125],['near',d.W-.125,d.W-t]]as const)box(walls,`${kind}.jamb.${side}`,[d.L-t,v0,.125],[d.L,v1,d.top-.125])
  box(walls,`${kind}.wall.end`,[d.L-t,.125,d.top-.125],[d.L,d.W-.125,d.top-.0125])
 }
 if(d.top>d.eave){for(const[end,u,out]of[['back',0,-1],['near',d.L,1]]as const)part(walls,`${kind}.gable.${end}`,'closed gable panel thickness inward from source profile',g=>extrude(g,[[u,0,d.eave-.0125],[u,d.W,d.eave-.0125],[u,d.W/2,d.top-.0125]].map(p=>at(p as V3)),[],[0,0,out*t*3]));for(const[side,v0,v1]of[['far',0,d.W/2],['near',d.W/2,d.W]]as const){const h=(v:number)=>d.eave+(d.top-d.eave)*(1-Math.abs(v-d.W/2)/(d.W/2));part(roof,`${kind}.roof.${side}`,'closed sloped roof sheet, exterior profile preserved',g=>extrude(g,[[0,v0,h(v0)],[d.L,v0,h(v0)],[d.L,v1,h(v1)],[0,v1,h(v1)]].map(p=>at(p as V3)),[],[0,-.0375,0]))}}else if(!container)box(roof,`${kind}.roof`,[0,0,d.top-.0125],[d.L,d.W,d.top])
 else {
  const q=.125,outline:V3[]=[[q,0,d.top-.0125],[d.L-q,0,d.top-.0125],[d.L-q,q,d.top-.0125],[d.L,q,d.top-.0125],[d.L,d.W-q,d.top-.0125],[d.L-q,d.W-q,d.top-.0125],[d.L-q,d.W,d.top-.0125],[q,d.W,d.top-.0125],[q,d.W-q,d.top-.0125],[0,d.W-q,d.top-.0125],[0,q,d.top-.0125],[q,q,d.top-.0125]]
  part(roof,`${kind}.roof`,'closed steel roof sheet with actual corner casting exclusions',g=>extrude(g,outline.map(at),[],[0,.01875,0]))
  for(const[i,s]of d.exteriorShapes.filter(s=>s.name.startsWith('Roof corrugation')).entries()){const a=s.points[0],b=s.points[1];box(roof,`${kind}.roof.rib.${i+1}`,[a[0]-.003125,a[1],d.top-.00625],[a[0]+.003125,b[1],d.top]);hosts.push({id:`${kind}.roof.rib.${i+1}`,hostPartId:kind+'.roof',sourceNode:s.sourceNode,derivation:'Finite raised rib seated on shared roof upper face; source rib line is centerline'})}
 }
 const counts={door:0,window:0,grille:0}
 for(const o of openings){
  const r=o.r,outward=r.plane===0?-1:1,unitType=o.door?'door':o.s.name.startsWith('Extraction grille')?'grille':'window',id=`${kind}.${unitType}.${++counts[unitType]}`,owner=assembly(id),f=.0125
  const atRect=(lo:number,hi:number,bottom:number,top:number,depth0:number,depth1:number):[V3,V3]=>{const a=r.plane-outward*depth0,b=r.plane-outward*depth1;return r.axis==='v'?[[lo,Math.min(a,b),bottom],[hi,Math.max(a,b),top]]:[[Math.min(a,b),lo,bottom],[Math.max(a,b),hi,top]]}
  const frame=(suffix:string,lo:number,hi:number,bottom:number,top:number)=>{const p=atRect(lo,hi,bottom,top,0,t);box(owner,id+'.frame.'+suffix,...p)}
  // Adjacent cargo leaves share the source center line; no invented center fixed stile.
  const cargo=o.door&&container
  if(!cargo){frame('left',r.lo,r.lo+f,r.bottom,r.top);frame('right',r.hi-f,r.hi,r.bottom,r.top);frame('top',r.lo+f,r.hi-f,r.top-f,r.top);if(!o.door)frame('bottom',r.lo+f,r.hi-f,r.bottom,r.bottom+f)}
  const inset=cargo?0:f,airGap=unitType==='grille'?.00625:0,pl=atRect(r.lo+inset+airGap,r.hi-inset-airGap,r.bottom+(o.door?0:f)+airGap,r.top-inset-airGap,cargo||unitType==='grille'?0:.0025,cargo||unitType==='grille'?.0125:.015)
  const panel=box(owner,id+'.panel',...pl)
  if(!o.door){const sourceColor=unitType==='grille'?sourceGrille:sourcePane,ratio=paneRatio(sourceColor);panel.userData.sourceMaterial={opacity:1,sourceFillSRGB:sourceColor.clone().convertLinearToSRGB().toArray(),hostFillSRGB:sourceWall.clone().convertLinearToSRGB().toArray(),vertexColorRatio:ratio,policy:'Current native Figma solid colour ratio to host albedo; opaque retained material. Common production lighting and surface-colour controls remain active.'};panel.traverse(child=>{if(child instanceof THREE.Mesh){const colors=child.geometry.getAttribute('color');for(let i=0;i<colors.count;i++)colors.setXYZ(i,...ratio as[number,number,number]);colors.needsUpdate=true}})}
  const hostPartId=`${kind}.wall.${r.axis==='v'?(r.plane===0?'far':'near'):'end'}`
  hosts.push({id,sourceNode:o.s.sourceNode,hostPartId,opening:r,state:unitType==='grille'?'Fixed opaque vane supported by source diagonal/frame; real perimeter ventilation passage':'Closed; real wall opening behind framed leaf/glazing',panelFrontInset:cargo||unitType==='grille'?0:.0025,frameWidth:cargo?0:f,perimeterAirGap:airGap,hiddenVentDucts:unitType==='grille'?'UNRESOLVED':undefined})
  interfaces.push({id:id+'.opening-seat',partIds:[hostPartId,id+'.panel'],type:unitType==='grille'?'Fixed vane face-seats on diagonal source strip, which seats on frame; positive perimeter gap through real wall aperture':'Closed leaf/glazing seated in source-derived host opening; frame and panel share boundary',motion:'UNRESOLVED; selected closed state only'})
  if(!o.door&&unitType==='window'){
   const center=(r.lo+r.hi)/2,sourceMullion=o.s.name.endsWith('Glazing')?d.exteriorShapes.find(s=>s.name===o.s.name.replace(/Glazing$/,'Centre mullion')):undefined
   if(sourceMullion){const p=atRect(center-f/2,center+f/2,r.bottom+f,r.top-f,0,.0025);box(owner,id+'.mullion',...p);hosts.push({id:id+'.mullion',hostPartId:id+'.panel',sourceNode:sourceMullion.sourceNode,derivation:'Actual finite mullion face-seated on pane; endpoints share frame inner boundaries'})}
  }
  const prefix=o.s.name.slice(0,o.s.name.indexOf(' / ')),cues=d.exteriorShapes.filter(s=>s.name.startsWith(prefix+' / ')&&s.points.length===2)
  for(const[i,cue]of cues.entries()){
   // Hardware uses the actual source endpoints on this exact leaf host.
   const a=cue.points[0],b=cue.points[1],pad=.003125,lo:V3=a.map((v,k)=>Math.min(v,b[k])-pad)as V3,hi:V3=a.map((v,k)=>Math.max(v,b[k])+pad)as V3
   if(/Centre mullion/.test(cue.name))continue
   if(/Louvre indication/.test(cue.name)){
    const start=at(a),end=at(b),v=new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).normalize(),normal=r.axis==='v'?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1),cross=v.clone().cross(normal).multiplyScalar(.009375),outer=[new THREE.Vector3(...start).add(cross),new THREE.Vector3(...end).add(cross),new THREE.Vector3(...end).sub(cross),new THREE.Vector3(...start).sub(cross)].map(p=>p.toArray()as V3)
    part(owner,id+'.louvre','source diagonal louvre strip face-seated on frame and retained fixed vane; perimeter air passage remains open',g=>extrude(g,outer,[],r.axis==='v'?[outward*.0075,0,0]:[0,0,-outward*.0075]),{hostPartId:id+'.panel',sourceNode:cue.sourceNode})
   }else if(/Pull handle|Lever handle/.test(cue.name)){
    const k=r.axis==='v'?1:0;lo[k]=r.plane+outward*.0075;hi[k]=r.plane+outward*.01375;if(lo[k]>hi[k])[lo[k],hi[k]]=[hi[k],lo[k]]
    box(owner,id+'.handle',lo,hi)
    // One actual lever pivot seats the source handle to the closed metal leaf.
    const pivot=a.map((v,k)=>Math.abs(v-b[k])>.01?(a[k]+b[k])/2:v)as V3,p0=[...pivot]as V3,p1=[...pivot]as V3
    for(const axis of[0,1,2])if(axis!==k){p0[axis]-=pad;p1[axis]+=pad}p0[k]=Math.min(r.plane-outward*.0025,r.plane+outward*.0075);p1[k]=Math.max(r.plane-outward*.0025,r.plane+outward*.0075);box(owner,id+'.handle.pivot',p0,p1)
   }else if(container){
    const k=0,depth=/Vertical locking rod/.test(cue.name)?[.003125,.009375]:/Cam operating handle/.test(cue.name)?[.009375,.015625]:[0,.003125];lo[k]=r.plane+depth[0];hi[k]=r.plane+depth[1]
    box(owner,id+'.hardware.'+(i+1),lo,hi);hosts.push({id:id+'.hardware.'+(i+1),hostPartId:id+'.panel',sourceNode:cue.sourceNode,derivation:'Finite source endpoint hardware: hinge straps face-seat on closed leaf/jamb, rod seats on strap fronts, cam handle seats on rod front. Shared contact planes; concealed pivots and all motion UNRESOLVED'})
   }
  }
 }
 if(container)for(const[uSide,u]of[['back',0],['front',d.L-.125]]as const)for(const[vSide,v]of[['far',0],['near',d.W-.125]]as const)for(const[level,h]of[['lower',0],['upper',d.top-.125]]as const)box(fittings,`${kind}.casting.${uSide}.${vSide}.${level}`,[u,v,h],[u+.125,v+.125,h+.125])
 if(kind==='ablution'){
  box(fittings,'ablution.hot-water-service',[4,0,.25],[4.5,.5,1])
  for(const[i,s]of d.exteriorShapes.filter(s=>s.name.startsWith('Roof sheet / Raised seam')).entries()){const a=s.points[0],b=s.points[1];box(roof,`ablution.roof.seam.${i+1}`,[a[0]-.003125,a[1],d.top],[a[0]+.003125,b[1],d.top+.003125]);hosts.push({id:`ablution.roof.seam.${i+1}`,hostPartId:'ablution.roof',sourceNode:s.sourceNode,derivation:'Source centerline; finite metal seam seated on roof surface'})}
  const cues=part(fittings,'ablution.service-vent-cues','source slot indications on retained service enclosure; hidden ventilation path UNRESOLVED',g=>{for(const s of d.exteriorShapes.filter(s=>s.name.startsWith('Hot water service / Vent slot')))g.path(s.points.map(p=>at([p[0]+.0001,p[1],p[2]])))},{hostPartId:'ablution.hot-water-service',sourceNodes:d.exteriorShapes.filter(s=>s.name.startsWith('Hot water service / Vent slot')).map(s=>s.sourceNode)})
  delete cues.userData.partId;cues.userData.featureId='ablution.service-vent-cues';cues.userData.hostPartId='ablution.hot-water-service';cues.userData.derivation='Two exact native slot indication strokes on retained service shell; hidden ventilation cut/path UNRESOLVED'
  for(const child of cues.children){child.userData.partId='ablution.hot-water-service';child.userData.featureId='ablution.service-vent-cues';child.userData.hostPartId='ablution.hot-water-service';child.userData.partRanges=[{partId:'ablution.hot-water-service',featureId:'ablution.service-vent-cues',hostPartId:'ablution.hot-water-service',start:0,count:(child as THREE.LineSegments).geometry.getAttribute('position').count}]}
  interfaces.push({id:'ablution.service-mount',partIds:['ablution.hot-water-service','ablution.wall.end'],type:'External service enclosure end-face contacts end wall over source height .5..1; hidden fasteners/services UNRESOLVED'})
 }
 const sourceMapping:unknown[]=[]
 root.traverse(o=>{if(!(o instanceof THREE.Group)||!o.userData.partId)return;const id=o.userData.partId as string,lm=o.userData.anatomy.landmarks??{},host=(hosts as any[]).find(h=>id===h.id||id.startsWith(h.id+'.')),sourceNodes=new Set<string>([...(lm.sourceNodes??[]),...(lm.sourceNode?[lm.sourceNode]:[]),...(host?.sourceNode?[host.sourceNode]:[])])
  const role=id.slice(kind.length+1),prefix=role==='wall.near'?'Near longitudinal wall':role==='wall.far'?'Far longitudinal wall':role==='wall.back'?'Far end wall':role==='wall.end'?'Near end wall':role.startsWith('roof')?'':role.startsWith('floor')||role==='chassis'?'':null
  for(const shape of d.exteriorShapes)if(prefix&&shape.name.startsWith(prefix)||role.startsWith('roof')&&/roof|Roof/.test(shape.name)||role.startsWith('floor')&&/floor|Floor/.test(shape.name)||role==='chassis'&&/chassis|Forklift pocket/.test(shape.name)||role.startsWith('casting')&&/corner casting/.test(shape.name)||role.startsWith('post')&&/corner post/.test(shape.name)||role.startsWith('skid')&&shape.name.startsWith('Steel transport skid')||role.startsWith('gable')&&/gable|end wall/.test(shape.name)||role==='hot-water-service'&&shape.name.startsWith('Hot water'))if(shape.sourceNode)sourceNodes.add(shape.sourceNode)
  o.userData.sourceNodes=[...sourceNodes];o.userData.hostPartId=lm.hostPartId??host?.hostPartId??null;o.userData.derivation=sourceNodes.size?'Exterior boundaries/landmarks corroborated against current named live vectors; finite thickness/frames behind those boundaries are illustration construction, not engineering dimensions':'Derived closed material/connection within the source-supported exterior assembly; hidden physical engineering UNRESOLVED'
  sourceMapping.push({partId:id,sourceNodes:[...sourceNodes],hostPartId:o.userData.hostPartId,derivation:o.userData.derivation});for(const child of o.children){child.userData.hostPartId=o.userData.hostPartId;child.userData.sourceNodes=[...sourceNodes]}
 })
 root.userData.sourceMapping=sourceMapping;root.userData.interfaces=interfaces;root.userData.hosts=hosts;return{root,animate(){}}
}
