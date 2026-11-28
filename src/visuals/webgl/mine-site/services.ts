import * as THREE from 'three'
import sourceJson from './servicesSource.json'
import partJson from './servicesParts.json'
import {Linework,addLinework,type V3,type Ink,type InkMaterials} from './linework'
import type {Model,ModelSpec} from './models'
type Source={masterId:string;center:[number,number];sourceRootPixel:[number,number];groups:{name:string;shapes:{name:string;world:V3[]}[]}[]}
type Part={id:string;assembly:string;construction:string;ink:Ink;positions:V3[];triangles:number[][];sourceNames:string[]}
const sources=sourceJson as unknown as Record<string,Source>,parts=partJson.assets as unknown as Record<string,Part[]>
export function servicesSourcePlacement(kind:string){return sources[kind]?.sourceRootPixel??null}
/** Source-locked finite retained material. The offline producer keeps cavities,
 * ports and receiving interfaces in the same meshes inspected at runtime. */
export function createServices(spec:ModelSpec,materials:InkMaterials,spacing:number):Model{
 const s=sources[spec.kind],root=new THREE.Group();root.name=spec.kind
 const point=([u,v,h]:V3):V3=>[2*(u-s.center[0]),2*h,2*(v-s.center[1])]
 root.userData.anatomy={sourceMaster:s.masterId,stage:'DETAILED_STATIC_CANDIDATE',units:'Source illustration units; not manufacturer dimensions',recipeSha256:partJson.recipeSha256,limits:['Independent detailed static review pending','Flow, pump operation, lids, locks and handling remain unresolved','Buried wells, geology, structural and containment capacity not established']}
 root.userData.sourcePlacement={rootPixel:s.sourceRootPixel,scale:1,yaw:0,sourceCoordinateConversion:'[2(u-uc),2h,2(v-vc)]'}
 const assemblies=new Map<string,THREE.Group>(),owners=new Map<string,THREE.Group>()
 for(const p of parts[spec.kind]){
  let assembly=assemblies.get(p.assembly);if(!assembly){assembly=new THREE.Group();assembly.name=p.assembly;assembly.userData.assemblyId=p.assembly;root.add(assembly);assemblies.set(p.assembly,assembly)}
  const owner=new THREE.Group();owner.name=p.id;owner.userData.partId=p.id;owner.userData.anatomy={construction:p.construction,status:'UNRESOLVED',sourceNames:p.sourceNames};assembly.add(owner);owners.set(p.id,owner)
  const g=new Linework(spacing*4),shade=/glazing|controller-display/.test(p.id)?.65:1
  // Native [u,v,h] -> [x,y,z] swaps two axes; reverse winding explicitly.
  for(const t of p.triangles){g.face([...t].reverse().map(i=>point(p.positions[i])),p.ink,shade)
   if(p.id.startsWith('treatment/runner/')&&t.every(i=>Math.abs(p.positions[i][2]-.25)<1e-7)){const colors=g.layers[p.ink].faceColors;for(let j=colors.length-9;j<colors.length;j+=3){colors[j]=130/204;colors[j+1]=150/215;colors[j+2]=164/223}}
  }
  const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(g.layers[p.ink].faces,3)),edges=new THREE.EdgesGeometry(geometry,30),a=edges.getAttribute('position')
  for(let i=0;i<a.count;i+=2)g.line([a.getX(i),a.getY(i),a.getZ(i)],[a.getX(i+1),a.getY(i+1),a.getZ(i+1)],p.ink,false)
  edges.dispose();geometry.dispose();addLinework(owner,g,materials)
  owner.children.forEach(o=>{o.userData.partId=p.id;o.userData.partRanges=[{partId:p.id,start:0,count:(o as THREE.Mesh).geometry.getAttribute('position').count}]})
 }
 if(spec.kind==='fuel'){
  const host=owners.get('fuel/meter-glazing')!,feature=new THREE.Group();feature.name='fuel/register-glyphs';feature.userData.featureId=feature.name;feature.userData.hostPartId='fuel/meter-glazing';const g=new Linework(spacing*4)
  for(const shape of s.groups.flatMap(g=>g.shapes).filter(s=>s.name.includes('Mechanical register digit wheel'))){const ps=shape.world.map(([u,,h])=>point([u,.5005,h]));g.face(ps,'structure',1.45)}addLinework(feature,g,materials);host.add(feature)
 }
 return{root,animate(){/* Keep the verified source static state; operation requires separate evidence. */}}
}
