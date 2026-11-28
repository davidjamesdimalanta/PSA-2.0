import * as THREE from 'three'
import dataJson from './boundarySource.json'
import weldData from './boundaryWelds.json'
import {Linework,addLinework,type InkMaterials,type V3} from './linework'
import type {Model,ModelSpec} from './models'
import {extrudeU,annulusU,ribbon,wire} from './boundarySolids'
import {sourceWeave} from './boundaryWeave'

type Shape={name:string;tag:string;world:V3[];attrs:Record<string,string>}
type Asset={masterId:string;center:[number,number];sourceRootPixel:[number,number];groups:{name:string;stage:string;shapes:Shape[]}[]}
const sources=dataJson as unknown as Record<string,Asset>
export function boundarySourcePlacement(kind:string){return sources[kind]?.sourceRootPixel??null}

/** Source-locked finite boundary material and interfaces. Hidden construction,
 * structural capacity and supported travel require their own evidence. */
export function createBoundary(spec:ModelSpec,materials:InkMaterials,spacing:number,includeWelds=true):Model {
 const source=sources[spec.kind],root=new THREE.Group();root.name=spec.kind
 const point=([u,v,h]:V3):V3=>[(u-source.center[0])*2,h*2,(v-source.center[1])*2]
 root.userData.anatomy={sourceMaster:source.masterId,units:'Source illustration units; not metres',stage:'DETAILED_STATIC_CANDIDATE',limits:['Source illustration anatomy; no manufacturer dimensions or structural certification','Gate travel, wire prestress and hidden buried construction unresolved']}
 root.userData.sourcePlacement={rootPixel:source.sourceRootPixel,scale:1,yaw:0,sourceCoordinateConversion:'[2(u-uc),2h,2(v-vc)]'}
 const assembly=(id:string)=>{const a=new THREE.Group();a.name=id;a.userData.assemblyId=id;root.add(a);return a}
 const part=(a:THREE.Group,id:string,construction:string,build:(g:Linework)=>void)=>{
  const owner=new THREE.Group();owner.name=id;owner.userData.partId=id;owner.userData.anatomy={construction,status:'UNRESOLVED'};const g=new Linework(spacing*4);build(g)
  // Coordinate conversions can reverse a complete solid's handedness. Normalize
  // outward triangle winding before creating Float32 buffers, without changing vertices.
  for(const layer of Object.values(g.layers)){let volume=0;for(let i=0;i<layer.faces.length;i+=9){const p=layer.faces;volume+=(p[i]*(p[i+4]*p[i+8]-p[i+5]*p[i+7])+p[i+1]*(p[i+5]*p[i+6]-p[i+3]*p[i+8])+p[i+2]*(p[i+3]*p[i+7]-p[i+4]*p[i+6]))/6}if(volume<0)for(let i=0;i<layer.faces.length;i+=9)for(let k=0;k<3;k++){[layer.faces[i+3+k],layer.faces[i+6+k]]=[layer.faces[i+6+k],layer.faces[i+3+k]];[layer.faceColors[i+3+k],layer.faceColors[i+6+k]]=[layer.faceColors[i+6+k],layer.faceColors[i+3+k]]}}

  for(const layer of Object.values(g.layers)){const seen=new Set<string>(),dots:number[]=[];for(let i=0;i<layer.dots.length;i+=3){const p=layer.dots.slice(i,i+3),key=p.map(v=>v.toFixed(6)).join(',');if(!seen.has(key)){seen.add(key);if(seen.size%6===1)dots.push(...p)}}layer.dots=dots}
  addLinework(owner,g,materials);owner.children.forEach(o=>{o.userData.partId=id;o.userData.partRanges=[{partId:id,start:0,count:(o as THREE.Mesh).geometry.getAttribute('position').count}]});a.add(owner);return owner
 }
 const box=(a:THREE.Group,id:string,lo:V3,hi:V3)=>part(a,id,'closed_prismatic_blockout',g=>{const p=point(lo),q=point(hi);g.box(p[0],p[1],p[2],q[0]-p[0],q[1]-p[1],q[2]-p[2])})
 const rod=(a:THREE.Group,id:string,p:V3,q:V3,r:number,hollow=false)=>{
  const start=new THREE.Vector3(...point(p)),end=new THREE.Vector3(...point(q)),d=end.clone().sub(start),owner=part(a,id,hollow?'capped_hollow_circular_tube':'closed_cylindrical_material',g=>{g.cylinder(0,0,0,r*2,d.length());if(hollow){const layer=g.layers.structure,start=layer.faces.length,lineCount=layer.lines.length,dotCount=layer.dots.length;g.cylinder(0,.004,0,(r-.002)*2,d.length()-.008);for(let i=start;i<layer.faces.length;i+=9)for(let k=0;k<3;k++){[layer.faces[i+3+k],layer.faces[i+6+k]]=[layer.faces[i+6+k],layer.faces[i+3+k]]}layer.lines.length=lineCount;layer.dots.length=dotCount}});owner.position.copy(start);owner.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return owner
 }
 const captiveBand=(a:THREE.Group,id:string,centers:{u:number;v:number;r:number}[],h:number)=>{
  const samples=centers.flatMap(c=>Array.from({length:24},(_,j)=>[c.u+c.r*Math.cos(j/24*Math.PI*2),c.v+c.r*Math.sin(j/24*Math.PI*2)])),cross=(o:number[],a:number[],b:number[])=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);samples.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const lower:number[][]=[],upper:number[][]=[];for(const p of samples){while(lower.length>1&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop();lower.push(p)}for(const p of [...samples].reverse()){while(upper.length>1&&cross(upper[upper.length-2],upper[upper.length-1],p)<=0)upper.pop();upper.push(p)}lower.pop();upper.pop();part(a,id,'closed_captive_band_around_declared_finite_hosts',g=>wire(g,[...lower,...upper].map(([u,v])=>new THREE.Vector3(...point([u,v,h]))),.005,new THREE.Vector3(0,1,0),'structure',8,true))
 }
 if(spec.kind==='fence'){
  const frame=assembly('fence/frame'),fabric=assembly('fence/fabric'),gate=assembly('fence/gates')
  const panelMap=(s:Shape,p:V3):V3=>{const q=[...p] as V3,axis=Math.abs(s.world[1][0]-s.world[0][0])>1e-7?0:1;if(s.name.includes('Leaf 1'))q[0]=3.579+(q[0]-3.5)*.886;if(s.name.includes('Leaf 2'))q[0]=4.535+(q[0]-4.5)*.886;const outward=s.name.includes('Far long')||s.name.includes('Far end')?-.07:.07;q[1-axis]+=outward;return q}

  const shapes=source.groups.flatMap(g=>g.shapes),posts=shapes.filter(s=>s.name.includes('Concrete collar at grade'))
  posts.forEach((s,i)=>{const u=s.world.reduce((n,p)=>n+p[0],0)/s.world.length,v=s.world.reduce((n,p)=>n+p[1],0)/s.world.length;rod(frame,`fence/footing/${i}`,[u,v,-.01],[u,v,0],.065);rod(frame,`fence/post/${i}`,[u,v,0],[u,v,.736],.0225,true)})
  for(const [i,s]of shapes.entries()){
   if(s.name.includes('Woven chain-link')||s.name.includes('Woven chain-link infill'))sourceWeave(s.world,p=>point(panelMap(s,p))).forEach((p,j)=>part(fabric,`fence/fabric/${i}/picket/${j}`,'finite_interwoven_wire_with_knuckled_returns',g=>wire(g,p.points,.018,new THREE.Vector3(1,0,1).normalize(),'structure',8,p.closed)))
   else if(s.name.includes('Tubular top rail')){ /* One continuous formed rail below. */ }
   else if(s.name.includes('Bottom tension wire')){ /* One continuous tension wire below. */ }
   else if(s.name.includes('Welded tubular perimeter')){ /* Reconstructed below from shared closed leaf boundaries. */ }
   else if(s.name.includes('Diagonal anti-sag brace')){ /* Closed leaf brace below. */ }
  }
  const railPath:V3[]=[[3.5,4.5,.75],[0,4.5,.75],[0,0,.75],[6,0,.75],[6,4.5,.75],[5.5,4.5,.75]]
  part(frame,'fence/continuous-top-rail','continuous_capped_hollow_rail_with_shared_corner_sections',g=>{const ps=railPath.map(p=>new THREE.Vector3(...point(p)));wire(g,ps,.028,new THREE.Vector3(0,1,0),'structure',12);const inner=ps.map(p=>p.clone());inner[0].addScaledVector(inner[1].clone().sub(inner[0]).normalize(),.004);inner[inner.length-1].addScaledVector(inner[inner.length-2].clone().sub(inner[inner.length-1]).normalize(),.004);const layer=g.layers.structure,start=layer.faces.length;wire(g,inner,.024,new THREE.Vector3(0,1,0),'structure',12);for(let i=start;i<layer.faces.length;i+=9)for(let k=0;k<3;k++){[layer.faces[i+3+k],layer.faces[i+6+k]]=[layer.faces[i+6+k],layer.faces[i+3+k]]}})
  part(frame,'fence/continuous-bottom-wire','continuous_tension_wire_with_shared_corner_sections',g=>wire(g,[[3.5,4.541,.041],[-.041,4.541,.041],[-.041,-.041,.041],[6.041,-.041,.041],[6.041,4.541,.041],[5.5,4.541,.041]].map(p=>new THREE.Vector3(...point(p as V3))),.014,new THREE.Vector3(0,1,0),'structure',12))
  // Source post centre-lines coincide with illustrated gate stiles. Finite leaves
  // use inward hinge clearances; the source posts keep the external silhouette.
  for(const [leaf,lo,hi,hinge]of [[0,3.559,4.485,3.5],[1,4.515,5.441,5.5]]){
   const outline:V3[]=[[lo,4.5,.035],[hi,4.5,.035],[hi,4.5,.736],[lo,4.5,.736]]
   part(gate,`fence/leaf/${leaf}/frame`,'closed_welded_rectangular_tube_perimeter',g=>{wire(g,outline.map(p=>new THREE.Vector3(...point(p))),.028,new THREE.Vector3(0,0,1),'structure',12,true);const layer=g.layers.structure,start=layer.faces.length;wire(g,outline.map(p=>new THREE.Vector3(...point(p))),.024,new THREE.Vector3(0,0,1),'structure',12,true);for(let i=start;i<layer.faces.length;i+=9)for(let k=0;k<3;k++){[layer.faces[i+3+k],layer.faces[i+6+k]]=[layer.faces[i+6+k],layer.faces[i+3+k]]}})
   const start:V3=leaf===0?[lo+.014,4.5,.049]:[hi-.014,4.5,.049],end:V3=leaf===0?[hi-.014,4.5,.722]:[lo+.014,4.5,.722];rod(gate,`fence/leaf/${leaf}/brace`,start,end,.009)
   for(const h of [.085,.585]){
    part(gate,`fence/leaf/${leaf}/hinge/${h}`,'bored_hinge_sleeve_about_actual_post',g=>{
     const ps:V3[]=Array.from({length:24},(_,i)=>[hinge+.045*Math.cos(i/24*Math.PI*2),4.5+.045*Math.sin(i/24*Math.PI*2),h]),inside:V3[]=Array.from({length:24},(_,i)=>[hinge+.0235*Math.cos(i/24*Math.PI*2),4.5+.0235*Math.sin(i/24*Math.PI*2),h]);for(let j=0;j<24;j++){const k=(j+1)%24,up=(p:V3)=>[p[0],p[1],p[2]+.08] as V3;g.face([point(ps[j]),point(ps[k]),point(up(ps[k])),point(up(ps[j]))]).face([point(inside[k]),point(inside[j]),point(up(inside[j])),point(up(inside[k]))]).face([point(inside[j]),point(inside[k]),point(ps[k]),point(ps[j])]).face([point(up(ps[j])),point(up(ps[k])),point(up(inside[k])),point(up(inside[j]))])}
    })
   }
  }
  // Offset lock hardware clears both finite meeting stiles. Its axis remains source-selected.
  rod(gate,'fence/drop-bolt',[4.5,4.47,.01],[4.5,4.47,.51],.008);rod(gate,'fence/drop-bolt-head',[4.5,4.47,.51],[4.5,4.47,.525],.012)
  part(gate,'fence/latch-bar','flat_latch_bar_with_true_vertical_drop_bolt_bore',g=>{const map=(p:V3):V3=>point([p[1],p[2],p[0]]),hole=Array.from({length:48},(_,j)=>[4.5+.0085*Math.cos(j/48*Math.PI*2),4.47+.0085*Math.sin(j/48*Math.PI*2)]);extrudeU(g,map,.49,.51,[[4.25,4.445],[4.75,4.445],[4.75,4.486],[4.25,4.486]],[hole])})
  part(gate,'fence/latch-eye','finite_plate_with_through_padlock_eye',g=>{
   const map=(p:V3):V3=>point([p[1],p[0],p[2]]),outline=[[4.46,.44],[4.54,.44],[4.54,.54],[4.46,.54]],hole=Array.from({length:16},(_,i)=>[4.5+.014*Math.cos(i/16*Math.PI*2),.485+.014*Math.sin(i/16*Math.PI*2)]);extrudeU(g,map,4.435,4.445,outline,[hole])
  })
  // Each fabric plane has finite top ties and post bands. The existing mesh pitch is retained.
  for(const [i,s]of shapes.entries())if(s.name.includes('Woven chain-link')){
   const axis=Math.abs(s.world[1][0]-s.world[0][0])>1e-7?0:1,lo=Math.min(...s.world.map(p=>p[axis])),hi=Math.max(...s.world.map(p=>p[axis])),fixed=s.world[0][1-axis]
   const normal=s.name.includes('Far long')||s.name.includes('Far end')?-.07:.07,sourceEnd=(value:number)=>panelMap(s,axis===0?[value,fixed,0]:[fixed,value,0]),phase=({14:0,24:.01,32:.01,40:.02,47:.02,53:.03,60:.04} as Record<number,number>)[i]??0
   for(const end of [lo,hi]){const center=sourceEnd(end),u=center[0]+(axis===1?Math.sign(normal)*.024:0),v=center[1]+(axis===0?Math.sign(normal)*.024:0),postU=s.name.includes('Leaf 1')?(end===lo?3.559:4.485):s.name.includes('Leaf 2')?(end===lo?4.515:5.441):axis===0?end:fixed,postV=axis===0?fixed:end
    rod(fabric,`fence/fabric/${i}/terminal-bar/${end}`,[u,v,.07],[u,v,.68],.006)
    for(const h of [.2+phase,.52+phase])captiveBand(fabric,`fence/fabric/${i}/post-band/${end}/${h}`,[{u:postU,v:postV,r:s.name.includes('infill')?.0175:.026},{u,v,r:.0095}],h)
    captiveBand(fabric,`fence/fabric/${i}/fabric-end-clamp/${end}`,[{u,v,r:.0095},{u:center[0],v:center[1],r:.0125}],.375)
   }
   for(const level of ['top','bottom'])for(let t=lo+.375;t<hi-.15;t+=.75){
    const mapped=sourceEnd(t),along=mapped[axis],circles=level==='top'?[{n:normal,h:.693125,r:.0125},{n:0,h:s.name.includes('infill')?.736:.75,r:.0175}]:[{n:normal,h:.056875,r:.0125},{n:s.name.includes('infill')?0:Math.sign(normal)*.041,h:s.name.includes('infill')?.035:.041,r:s.name.includes('infill')?.0175:.0105}],samples=circles.flatMap(c=>Array.from({length:24},(_,j)=>[c.n+c.r*Math.cos(j/24*Math.PI*2),c.h+c.r*Math.sin(j/24*Math.PI*2)])),cross=(o:number[],a:number[],b:number[])=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);samples.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const lower:number[][]=[],upper:number[][]=[];for(const p of samples){while(lower.length>1&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop();lower.push(p)}for(const p of [...samples].reverse()){while(upper.length>1&&cross(upper[upper.length-2],upper[upper.length-1],p)<=0)upper.pop();upper.push(p)}lower.pop();upper.pop();const loop=[...lower,...upper].map(([n,h])=>new THREE.Vector3(...point(axis===0?[along,fixed+n,h]:[fixed+n,along,h])))
    part(fabric,`fence/fabric/${i}/${level}-tie/${t.toFixed(3)}`,'closed_captive_wire_tie_around_knuckle_and_rail',g=>wire(g,loop,.005,new THREE.Vector3(axis===0?1:0,0,axis===0?0:1),'structure',8,true))
   }

  }


 }else if(spec.kind==='gate'){
  const fixed=assembly('gate/operator'),moving=assembly('gate/boom-mechanism'),receiver=assembly('gate/receiver')
  box(fixed,'gate/foundation',[-.25,-.25,0],[.25,.25,.25])
  const cabinet=[[-.25,.25],[.25,.25],[.25,1.25],[-.25,1.25]],cavity=[[-.22,.28],[.22,.28],[.22,1.22],[-.22,1.22]]
  part(fixed,'gate/operator-shell','closed_wall_material_with_internal_cavity',g=>extrudeU(g,point,-.22,.22,cabinet,[cavity]))
  part(fixed,'gate/operator-back','closed_end_panel',g=>extrudeU(g,point,-.25,-.22,cabinet))
  const access=part(fixed,'gate/access-panel','removable_flush_end_panel',g=>extrudeU(g,point,.22,.25,cabinet))
  const panelLines=new Linework(spacing*4);panelLines.path([[.2502,-.20,.32],[.2502,.20,.32],[.2502,.20,1.13],[.2502,-.20,1.13]].map(p=>point(p as V3)),'structure',true,false);const panelMark=new THREE.Group();panelMark.name='gate/access-panel-seam';panelMark.userData.featureId='gate/access-panel-seam';panelMark.userData.hostPartId='gate/access-panel';addLinework(panelMark,panelLines,materials);access.add(panelMark)
  // All notch vertices and the rotor share the same analytical circular boundary.
  const theta=Math.asin(.05/.18),roofTheta=Math.asin(.03/.18),circleAngles=[...Array.from({length:48},(_,i)=>i/48*Math.PI*2),theta,Math.PI-theta,roofTheta,Math.PI-roofTheta].sort((a,b)=>a-b).filter((a,i,all)=>!i||a-all[i-1]>1e-10),cutAngles=circleAngles.map(a=>a>theta+1e-10?a-Math.PI*2:a).filter(a=>a>=-Math.PI-theta-1e-10&&a<=theta+1e-10).sort((a,b)=>b-a),notch=cutAngles.map(a=>[.2+.18*Math.cos(a),1.45+.18*Math.sin(a)])
  const boomProfile=[[-.75,1.25],[2.5,1.25],[2.5,1.5],...notch,[-.75,1.5]]
  
  // The thin floor sits below the bore. The relieved walls have genuine open notches.
  part(moving,'gate/boom','hollow_beam_with_shared_circular_pivot_relief',g=>{extrudeU(g,point,0,.02,boomProfile);extrudeU(g,point,.23,.25,boomProfile)})
  box(moving,'gate/boom-floor',[.02,-.75,1.25],[.23,2.5,1.269])
  box(moving,'gate/boom-left-end',[.02,-.75,1.269],[.23,-.73,1.48]);box(moving,'gate/boom-right-end',[.02,2.48,1.269],[.23,2.5,1.48])
  for(const side of [-1,1]){const edge=notch.filter(([v,h])=>h>=1.48-1e-10&&h<=1.5+1e-10&&(v-.2)*side>0).sort((a,b)=>a[1]-b[1]),profile=side<0?[[-.75,1.48],...edge,[-.75,1.5]]:[...edge,[2.5,1.5],[2.5,1.48]];part(moving,`gate/boom-roof-${side<0?'left':'right'}`,'roof_panel_with_shared_polygonal_rotor_relief',g=>extrudeU(g,point,.02,.23,profile))}

  box(moving,'gate/counterweight',[-.25,-.75,.75],[.25,-.25,1.25])
  part(moving,'gate/pivot-drum','annular_rotor_with_through_shaft_bore',g=>annulusU(g,point,0,.5,.2,1.45,.18,.045,'structure',circleAngles))
  const lug:number[][]=[[.1,1.25],[.25,1.25],[.25,1.45-Math.sqrt(.1*.1-.05*.05)]]
  for(let i=0;i<=32;i++){const t=-Math.PI/3+(Math.PI+Math.PI/3)*i/32;lug.push([.2+.1*Math.cos(t),1.45+.1*Math.sin(t)])}
  const bore=circleAngles.map(a=>[.2+.045*Math.cos(a),1.45+.045*Math.sin(a)])
  part(fixed,'gate/bearing-lug','roof_seated_bored_fixed_lug',g=>extrudeU(g,point,-.2,0,lug,[bore]))
  part(fixed,'gate/hinge-shaft','coaxial_fixed_shaft_shared_with_bushing_bore',g=>annulusU(g,point,-.2,.515,.2,1.45,.04,0,'structure',circleAngles))
  part(fixed,'gate/pivot-bushing','annular_plain_bearing_with_shared_shaft_and_rotor_boundaries',g=>annulusU(g,point,-.2,.5,.2,1.45,.045,.04,'structure',circleAngles))
  part(fixed,'gate/shaft-retainer','annular_axial_end_retainer',g=>annulusU(g,point,.5,.515,.2,1.45,.06,.04,'structure',circleAngles))
  box(receiver,'gate/receiver-plinth',[-.25,2.25,0],[.25,2.75,.25]);rod(receiver,'gate/receiver-post',[.125,2.5,.25],[.125,2.5,1.23],.0125)
  // Bent receiver strip has a finite material boundary beneath its source-selected seat.
  const cradle:V3[]=[[-.125,2.485,1.5],[0,2.485,1.25],[.25,2.485,1.25],[.375,2.485,1.5],[.392889,2.485,1.491056],[.262361,2.485,1.23],[-.012361,2.485,1.23],[-.142889,2.485,1.491056]]
  part(receiver,'gate/receiver-cradle','closed_bent_receiver_strip_with_flat_seat',g=>{
   const low=cradle.map(point),high=cradle.map(p=>point([p[0],2.515,p[2]]));g.face([...low].reverse()).face(high);for(let i=0;i<low.length;i++){const j=(i+1)%low.length;g.face([low[i],low[j],high[j],high[i]])}
  })
  const boom=moving.getObjectByName('gate/boom')!,feature=new THREE.Group();feature.name='gate/boom-bands';feature.userData.featureId='gate/boom-bands';feature.userData.hostPartId='gate/boom';const marks=new Linework(spacing*4)
  for(const v of [.5,1,1.5,2])marks.face([[.251,v,1.25],[.251,v+.25,1.25],[.251,v+.25,1.5],[.251,v,1.5]].map(p=>point(p as V3)),'activity');addLinework(feature,marks,materials);boom.add(feature)
 }else if(spec.kind==='stake'){
  const a=assembly('stake/assembly'),corners:V3[]=[[-.025,-.012,.125],[.025,-.012,.125],[.025,.012,.125],[-.025,.012,.125]],top=corners.map(p=>[p[0],p[1],.75] as V3),tip:V3=[0,0,0]
  part(a,'stake/timber','closed_pointed_rectangular_lath',g=>{
   const center=new THREE.Vector3(...point([0,0,.4]));const face=(ps:V3[])=>{let points=ps.map(point);const a=new THREE.Vector3(...points[0]),b=new THREE.Vector3(...points[1]),c=new THREE.Vector3(...points[2]),n=b.clone().sub(a).cross(c.clone().sub(a)),mid=points.reduce((r,p)=>r.add(new THREE.Vector3(...p)),new THREE.Vector3()).multiplyScalar(1/points.length);if(n.dot(mid.sub(center))<0)points=points.reverse();g.face(points).path(points,'structure',true,false)}
   face(top);for(let i=0;i<4;i++){const j=(i+1)%4;face([corners[i],corners[j],top[j],top[i]]);face([corners[i],tip,corners[j]])}
  })
  const flag=source.groups.flatMap(g=>g.shapes).find(s=>s.name.includes('Continuous tied loop'))!.world,curve1=new THREE.CubicBezierCurve3(...flag.slice(0,4).map(p=>new THREE.Vector3(...point(p))) as [THREE.Vector3,THREE.Vector3,THREE.Vector3,THREE.Vector3]),curve2=new THREE.CubicBezierCurve3(...flag.slice(3,7).map(p=>new THREE.Vector3(...point(p))) as [THREE.Vector3,THREE.Vector3,THREE.Vector3,THREE.Vector3])
  const flagPoints=[...curve1.getPoints(24),...curve2.getPoints(24).slice(1)].map(p=>p.add(new THREE.Vector3(.12,.12,.12)))
  part(a,'stake/flag','closed_constant_width_ribbon',g=>ribbon(g,flagPoints,2.7/(52.225/(2*Math.SQRT1_2)),.003,new THREE.Vector3(1,1,1).normalize()))
  // A closed rectangular wrap uses the timber's exact cross section as its inner boundary.
  part(a,'stake/tie-wrap','finite_rectangular_wrap_seated_on_timber',g=>{
   const outer:V3[]=[[-.027,-.014,.69],[.027,-.014,.69],[.027,.014,.69],[-.027,.014,.69]],inner:V3[]=[[-.025,-.012,.69],[.025,-.012,.69],[.025,.012,.69],[-.025,.012,.69]]
   for(let i=0;i<4;i++){const j=(i+1)%4,o=point(outer[i]),q=point(outer[j]),ii=point(inner[i]),jj=point(inner[j]),up=(p:V3)=>[p[0],p[1]+.05,p[2]] as V3;g.face([o,q,up(q),up(o)],'activity').face([jj,ii,up(ii),up(jj)],'activity').face([ii,jj,q,o],'activity').face([up(o),up(q),up(jj),up(ii)],'activity')}
  })
  part(a,'stake/tie-neck','finite_ribbon_neck_from_wood_wrap_to_visible_knot',g=>{
   const p=new THREE.Vector3(...point([.027,.014,.705])),q=flagPoints[0],path=[p,p.clone().lerp(q,.5),q];ribbon(g,path,.025,.003,new THREE.Vector3(0,1,0))
  })
 }else{
  const a=assembly('windrow/earth'),faces:V3[][]=[[[0,0,0],[3,0,0],[2.75,.75,.5],[.25,.75,.5]],[[0,1.5,0],[.25,.75,.5],[2.75,.75,.5],[3,1.5,0]],[[3,0,0],[3,1.5,0],[2.75,.75,.5]],[[0,0,0],[.25,.75,.5],[0,1.5,0]],[[0,0,0],[0,1.5,0],[3,1.5,0],[3,0,0]]]
  const body=part(a,'windrow/retained-earth','closed_hipped_earthen_volume',g=>{const center=new THREE.Vector3(...point([1.5,.75,.1]));for(const face of faces){let ps=face.map(point);const n=new THREE.Vector3(...ps[1]).sub(new THREE.Vector3(...ps[0])).cross(new THREE.Vector3(...ps[2]).sub(new THREE.Vector3(...ps[0]))),mid=ps.reduce((r,p)=>r.add(new THREE.Vector3(...p)),new THREE.Vector3()).multiplyScalar(1/ps.length);if(n.dot(mid.sub(center))<0)ps=ps.reverse();g.face(ps,'terrain').path(ps,'terrain',true,false)}})
  const f=new THREE.Group();f.name='windrow/furrows';f.userData.featureId='windrow/furrows';f.userData.hostPartId='windrow/retained-earth';const g=new Linework(spacing*4);for(let u=.5;u<=2.5;u+=.5){const ps:V3[]=[[u-.012,1.5003,.00045],[u+.012,1.5003,.00045],[u+.012,.7503,.50045],[u-.012,.7503,.50045]];g.face(ps.map(point),'structure',.76)};addLinework(f,g,materials);body.add(f)
 }
 if(includeWelds)for(const w of weldData.parts as unknown as {id:string;ink:'structure'|'activity'|'terrain';recipeParts:string[];positions:V3[];triangles:number[][]}[]){
  if(!w.id.startsWith(spec.kind+'/'))continue
  const target=root.getObjectByName(spec.kind==='fence'?'fence/gates':spec.kind==='gate'?'gate/boom-mechanism':'stake/assembly') as THREE.Group
  const owner=part(target,w.id,spec.kind==='stake'?'single_continuous_closed_ribbon_from_declared_flag_and_neck_material':'single_closed_fabricated_weldment_from_declared_member_material',g=>{for(const t of w.triangles)g.face(t.map(i=>w.positions[i]),w.ink)});owner.userData.recipeParts=w.recipeParts
  for(const id of w.recipeParts){const original=root.getObjectByName(id);if(!original)throw new Error(`Missing weld recipe part ${id}`);delete original.userData.partId;original.userData.recipePartId=id;original.userData.featureId=`${id}/source-outlines`;original.userData.hostPartId=w.id
   for(const child of [...original.children]){delete child.userData.partId;child.userData.hostPartId=w.id;child.userData.featureId??=`${id}/source-outlines`;if(child instanceof THREE.Mesh){child.geometry.dispose();original.remove(child)}}
   if(spec.kind!=='fence'){original.traverse(child=>{delete child.userData.partId;child.userData.hostPartId=w.id});owner.add(original)}
  }
 }

 return{root,animate(){/* Retain the source-selected static state until supported travel is evidenced. */}}
}
