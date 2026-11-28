import * as THREE from 'three'
import sourceJson from './rigSourceParts.json'
import { Linework, addLinework, type InkMaterials, type V3 } from './linework'

type SourcePart = {
  id:string;sourceId:string;name:string;assembly:string;kind:string;hostPartId:string|null;construction:string
  vertices:V3[];triangles:[number,number,number][];lines:{a:V3;b:V3;role:string}[]
  interfaces:{axis?:V3[];pivotCenters?:V3[];linkIndex?:number;radius?:number};sourceMetadata:Record<string,unknown>
}
const source=sourceJson as unknown as {sourceMaster:string;sourceGeometrySha256:string;parts:SourcePart[]}

/** Current Figma's originating mast and full articulated carrier geometry.
 * Source data retains physical solids, bores, pin axes, open channels and stable owners.
 * The illustrated assembled state is authoritative; no independent chain travel is invented.
 */
export function attachRigSourceMast(root:THREE.Group,materials:InkMaterials,spacing:number) {
  const assemblies=new Map<string,THREE.Group>(),parts=new Map<string,THREE.Group>()
  const assembly=(id:string)=>{
    let group=assemblies.get(id)
    if(!group){group=new THREE.Group();group.name=id;group.userData.assemblyId=id;root.add(group);assemblies.set(id,group)}
    return group
  }
  for(const p of source.parts){
    const group=new THREE.Group();group.name=p.id
    if(p.kind==='surface-feature'){
      group.userData.featureId=p.id;group.userData.hostPartId=p.hostPartId
      group.userData.derivation={sourcePartId:p.sourceId,hostPartId:p.hostPartId,sourceGeometrySha256:source.sourceGeometrySha256,method:'Retained boundary generated from source host coordinates'}
    }else{
      group.userData.partId=p.id
      const bounds=new THREE.Box3().setFromPoints(p.vertices.map(v=>new THREE.Vector3(...v)))
      group.userData.anatomy={construction:p.construction,sourceId:p.sourceId,sourceMaster:source.sourceMaster,sourceGeometrySha256:source.sourceGeometrySha256,landmarks:{min:bounds.min.toArray(),max:bounds.max.toArray(),...p.interfaces},sourceMetadata:p.sourceMetadata,status:'UNRESOLVED_pending_independent_review'}
    }
    const ink=p.id==='feed.rod'||p.id==='feed.working-edge'?'activity':'structure'
    const work=new Linework(spacing*2),layer=work.layers[ink]
    const shade=/^carrier-(hydraulic-|control-cable)/.test(p.id)?.72:1
    // Indexed source mesh is expanded without changing topology or face orientation.
    // The combined native-to-app coordinate map has positive determinant; source winding is retained.
    for(const triangle of p.triangles)for(const index of triangle){layer.faces.push(...p.vertices[index]);layer.faceColors.push(shade,shade,shade)}
    for(const line of p.lines)if(line.role!=='axis')work.line(line.a,line.b,ink)
    const seen=new Set<string>(),unique:number[]=[]
    for(let i=0;i<layer.dots.length;i+=3){const point=layer.dots.slice(i,i+3),key=point.map(v=>v.toFixed(6)).join(',');if(!seen.has(key)){seen.add(key);unique.push(...point)}}
    // Source pin edges remain continuous. Use two stable samples per small link piece
    // so sub-pixel repeated pin vertices do not spend the scene point budget.
    if(/^carrier-link-\d+-(body|bar)$/.test(p.id)){
      layer.dots=[]
      const count=Math.min(2,unique.length/3)
      for(let i=0;i<count;i++){const index=Math.floor((unique.length/3)*(i+.25)/count)*3;layer.dots.push(...unique.slice(index,index+3))}
    }else layer.dots=unique.filter((_,i)=>Math.floor(i/3)%8===0)
    addLinework(group,work,materials)
    for(const object of group.children){
      const geometry=(object as THREE.Mesh).geometry
      object.userData.partId=p.kind==='surface-feature'?null:p.id
      object.userData.partRanges=[{partId:p.kind==='surface-feature'?null:p.id,featureId:p.kind==='surface-feature'?p.id:null,hostPartId:p.hostPartId,start:0,count:geometry.getAttribute('position').count}]
    }
    if(p.kind==='surface-feature'&&p.hostPartId&&parts.has(p.hostPartId))parts.get(p.hostPartId)!.add(group)
    else assembly(p.assembly).add(group)
    if(p.kind!=='surface-feature')parts.set(p.id,group)
  }
  root.userData.sourceMast={sourceMaster:source.sourceMaster,geometrySha256:source.sourceGeometrySha256,physicalParts:parts.size,carrierLinks:28,staticConfiguration:'current Figma illustrated state',motion:'UNRESOLVED: full connected carrier/head/service travel is not established'}
  return {assemblies,parts}
}

export const attachSourceMast=attachRigSourceMast
