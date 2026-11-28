import data from './industrialParts.json'
import * as THREE from 'three'
import {Linework,addLinework,type InkMaterials,type V3} from './linework'
import type {Model,ModelSpec} from './models'
type Part={id:string;sourceMaster:string;label:string;construction:string;sourceNodes:string[];vertices:V3[];triangles:[number,number,number][];lines:[V3,V3][];interfaces:Record<string,unknown>}
type Feature={bandTriangles?:V3[][];sourceStrokeWidthPx?:number;color?:V3;id:string;sourceMaster:string;hostPartId:string|null;sourceNode:string;points:V3[];closed:boolean;derivation:Record<string,unknown>}
type Definition={master:string;key:string;rootSize:number[];groundPixel:number[];footprint:number[];slabThickness:number;openSided:boolean}
const source=data as unknown as {definitions:Record<string,Definition>;parts:Part[];features:Feature[];limitations:string[]}
export const industrialDefinitions=source.definitions
export function createIndustrial(spec:ModelSpec,materials:InkMaterials,spacing:number):Model{
 const def=industrialDefinitions[spec.sourceMaster??''];if(!def)throw Error('Industrial source identity required')
 const root=new THREE.Group();root.name='industrial/'+def.key;root.userData.assemblyId=root.name
 const doorOwners=source.parts.filter(p=>p.sourceMaster===def.master&&(p.id.includes('closed-curtain')||p.id.includes('personnel-access-door-near-side-leaf')))
 const owners=new Map<string,THREE.Group>(),assemblies=new Map<string,THREE.Group>()
 const roofStructure=new THREE.Group();roofStructure.name='industrial.'+def.key+'.roof-structure';roofStructure.userData.assemblyId=roofStructure.name;root.add(roofStructure)
 function assemblyFor(p:Part){
  const local=p.id.slice(('industrial.'+def.key+'.').length);let key:string|undefined
  const di=doorOwners.findIndex(door=>door.id===p.id),jamb=local.match(/^door-(\d+)-/)
  if(di>=0||jamb)key='mounted-door-'+(di>=0?di:Number(jamb![1]))
  else if(/^frame-|eave-beam$|^far-canopy-bracing/.test(local)||local.endsWith('-eave-beam'))key='framing'
  else if(local.startsWith('picnic-'))key='picnic'
  else {const rack=local.match(/^(?:rack-|core-rack-bay-)([123])-/);if(rack)key='rack-'+rack[1]}
  if(!key)return /\.(far|near)-(metal-)?roof-/.test(p.id)?roofStructure:root
  if(!assemblies.has(key)){const g=new THREE.Group();g.name='industrial.'+def.key+'.'+key;g.userData.assemblyId=g.name;(key==='framing'?roofStructure:root).add(g);assemblies.set(key,g)}
  return assemblies.get(key)!
 }
 function attach(group:THREE.Group,work:Linework,partId:string|null,featureId:string|null=null,hostPartId:string|null=null){
  for(const layer of Object.values(work.layers)){const seen=new Set<string>(),dots:number[]=[];for(let i=0;i<layer.dots.length;i+=3){const p=layer.dots.slice(i,i+3),key=p.map(v=>v.toFixed(6)).join(',');if(!seen.has(key)){seen.add(key);if((seen.size-1)%8===0)dots.push(...p)}}layer.dots=dots}
  addLinework(group,work,materials);for(const o of group.children){o.userData.partId=partId;o.userData.featureId=featureId;o.userData.hostPartId=hostPartId;o.userData.partRanges=[{partId,featureId,hostPartId,start:0,count:(o as THREE.Mesh).geometry.getAttribute('position').count}]}
 }
 for(const p of source.parts.filter(p=>p.sourceMaster===def.master)){
  const group=new THREE.Group();group.name=p.id;group.userData.partId=p.id;group.userData.anatomy={construction:p.construction,sourceMaster:def.master,sourceNodes:p.sourceNodes,interfaces:p.interfaces,stage:'detailed_static_candidate'}
  const work=new Linework(spacing*2),layer=work.layers.structure
  for(const tri of p.triangles)for(const i of tri){layer.faces.push(...p.vertices[i]);layer.faceColors.push(1,1,1)}
  for(const [a,b]of p.lines)work.line(a,b,'structure',true)
  attach(group,work,p.id);assemblyFor(p).add(group);owners.set(p.id,group)
 }
 for(const f of source.features.filter(f=>f.sourceMaster===def.master)){
  const group=new THREE.Group();group.name=f.id;group.userData.featureId=f.id;group.userData.hostPartId=f.hostPartId;group.userData.derivation=f.derivation
  const work=new Linework(spacing*2);if(f.bandTriangles?.length){for(const tri of f.bandTriangles)for(const v of tri){work.layers.structure.faces.push(...v);work.layers.structure.faceColors.push(...(f.color??[.2,.25,.3]))}}else work.path(f.points,'structure',f.closed,false);attach(group,work,f.hostPartId,f.id,f.hostPartId);(owners.get(f.hostPartId??'')??root).add(group)
 }
 root.userData.industrial={sourceMaster:def.master,definition:def,physicalParts:owners.size,limitations:source.limitations,stage:'detailed_static_candidate'}
 return {root,animate(){}}
}
export function industrialEnvelope(master:string){const box=new THREE.Box3();for(const p of source.parts)if(p.sourceMaster===master)for(const v of p.vertices)box.expandByPoint(new THREE.Vector3(...v));if(box.isEmpty())throw Error('Missing industrial geometry '+master);return box}
