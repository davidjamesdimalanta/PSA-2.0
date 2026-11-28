import*as THREE from'three'
import{createRig}from'./rig'
import{batchRigRuntime}from'./batchRig'
import{rigSceneMatrix,rigScenePosition}from'./rigPlacement'
import source from'./sourceInstances.json'
import {sourceItemForLayout} from './siteLayoutPreset'
import{convexSection,outsideReceivingColumn,outsideReceivingSegment,type XZ}from'./groundSurfaceCuts'
import type{MineSiteConfig}from'../config/validateMineSiteConfig'
import type{Linework,V3}from'./linework'
let localRod:V3[]|undefined
function retainedRod(){
 if(localRod)return localRod
 const shared={line:new THREE.LineBasicMaterial(),dot:new THREE.ShaderMaterial(),fill:new THREE.MeshLambertMaterial()},materials={structure:shared,terrain:shared,activity:shared},model=createRig({kind:'rig',w:11,d:5,h:10},materials,.75);model.animate(0,0,0);batchRigRuntime(model.root,materials,.75);model.root.updateMatrixWorld(true);const points:V3[]=[]
 model.root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const p=o.geometry.getAttribute('position');for(const r of o.userData.partRanges??[])if(r.partId==='feed.rod'&&!r.featureId)for(let i=r.start;i<r.start+r.count;i++)points.push(new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray()as V3)})
 model.root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments||o instanceof THREE.Points)o.geometry.dispose()});Object.values(shared).forEach(m=>m.dispose());if(!points.length)throw new Error('Missing retained source drill-rod faces');localRod=points;return points
}
/** Only the real finite angled rod/grade section is opened. This adds no deeper
 * well, casing, geology or flow model, and changes no rig/prototype/anchor. */
export function rigDrillEntryFootprint(position:number[],height:number,heading=0,scale=1):[number,number][]{
 const matrix=rigSceneMatrix(position,heading,scale),p=retainedRod().map(p=>new THREE.Vector3(...p).applyMatrix4(matrix).toArray()as V3),ys=p.map(p=>p[1]);if(height<=Math.min(...ys)+1e-10||height>=Math.max(...ys)-1e-10)return[]
 const section:XZ[]=[]
 for(let i=0;i<p.length;i+=3)for(let j=0;j<3;j++){const a=p[i+j],b=p[i+(j+1)%3],da=a[1]-height,db=b[1]-height;if(Math.abs(da)<1e-10)section.push([a[0],a[2]]);if(da*db<0){const t=da/(da-db);section.push([a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t])}}
 return convexSection(section,.0001)
}
export function clearRigDrillingEntries(work:Linework,config:MineSiteConfig,lift:(x:number,z:number)=>number=()=>0){
 const items=source.items.filter(i=>i.master==='5447:2031'&&config.objects[i.id]?.visible!==false),sections=new Map<number,[number,number][][]>(),cutsAt=(height:number)=>{let cuts=sections.get(height);if(!cuts){cuts=items.map(item=>{const position=rigScenePosition(sourceItemForLayout(item,config.siteLayout));position[1]+=lift(position[0],position[2]);return rigDrillEntryFootprint(position,height,config.objects[item.id]?.heading??0,config.trafficScale)}).filter(p=>p.length>=3);sections.set(height,cuts)}return cuts}
 clearRigSections(work,cutsAt)
}

/** Clip only the surface triangles at the physical grade penetration. */
export function clearRigSections(work:Linework,cutsAt:(height:number)=>[number,number][][]){
 for(const layer of Object.values(work.layers)){const ink=Object.entries(work.layers).find(([,v])=>v===layer)![0]as'structure'|'terrain'|'activity',faces=layer.faces,colors=layer.faceColors;layer.faces=[];layer.faceColors=[];layer.faceNormals=[]
  for(let i=0;i<faces.length;i+=9){const triangle=[faces.slice(i,i+3),faces.slice(i+3,i+6),faces.slice(i+6,i+9)]as V3[];let pieces=[triangle];const height=triangle[0][1]
   if(triangle.every(p=>Math.abs(p[1]-height)<1e-8))for(const cut of cutsAt(height))pieces=pieces.flatMap(p=>outsideReceivingColumn(p,cut))
   if(pieces.length===1&&pieces[0]===triangle){layer.faces.push(...faces.slice(i,i+9));layer.faceColors.push(...colors.slice(i,i+9))}else for(const p of pieces)work.face(p,ink,colors[i]??1)
  }
  const lines=layer.lines;layer.lines=[];for(let i=0;i<lines.length;i+=6){const a=lines.slice(i,i+3)as V3,b=lines.slice(i+3,i+6)as V3;let pieces:[V3,V3][]=[[a,b]];if(Math.abs(a[1]-b[1])<1e-8)for(const cut of cutsAt(a[1]))pieces=pieces.flatMap(([p,q])=>outsideReceivingSegment(p,q,cut));for(const[p,q]of pieces)layer.lines.push(...p,...q)}
  const dots=layer.dots;layer.dots=[];for(let i=0;i<dots.length;i+=3){const p=dots.slice(i,i+3)as V3,inside=cutsAt(p[1]).some(c=>c.every((a,j)=>{const b=c[(j+1)%c.length];return(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0}));if(!inside)layer.dots.push(...p)}
 }
}
