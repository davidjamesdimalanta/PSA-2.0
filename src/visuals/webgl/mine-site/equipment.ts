import data from './equipmentParts.json'
import * as THREE from 'three'
import {Linework,addLinework,type InkMaterials,type V3,type Ink}from './linework'
import type{Model,ModelSpec}from './models'
type Part={id:string;sourceMaster:string;label:string;construction:string;sourceNodes:string[];vertices:V3[];triangles:[number,number,number][];lines:[V3,V3][];interfaces:Record<string,unknown>;assembly?:string;sourceRole?:string;ink?:Ink;shade?:number}
type Feature={bandTriangles?:V3[][];sourceStrokeWidthPx?:number;color?:V3;id:string;sourceMaster:string;hostPartId:string;sourceNode:string;points:V3[];closed:boolean;scope:string}
type Definition={masterId:string;key:string;groundPixel:number[];frameSize:number[];renderBounds:number[]}
const source=data as unknown as{definitions:Record<string,Definition>;parts:Part[];features:Feature[];stage:string;assetStages?:Record<string,string>;limitations:string[]}
export const equipmentDefinitions=source.definitions
const envelopes=new Map<string,THREE.Box3>()
export function equipmentEnvelope(master:string){if(!envelopes.has(master)){const b=new THREE.Box3();for(const p of source.parts.filter(p=>p.sourceMaster===master))for(const v of p.vertices)b.expandByPoint(new THREE.Vector3(...v));if(b.isEmpty())throw Error('Unknown equipment '+master);envelopes.set(master,b)}return envelopes.get(master)!.clone()}
export function createEquipment(spec:ModelSpec,materials:InkMaterials,spacing:number):Model{
 const def=equipmentDefinitions[spec.sourceMaster??''];if(!def)throw Error('Equipment master required')
 const root=new THREE.Group();root.name='equipment/'+def.key;root.userData.assemblyId=root.name
 const owners=new Map<string,THREE.Group>(),assemblies=new Map<string,THREE.Group>();const stage=source.assetStages?.[def.masterId]??source.stage
 const assemblyFor=(p:Part)=>{const key=p.assembly??'major-volumes';if(!assemblies.has(key)){const g=new THREE.Group();g.name='equipment.'+def.key+'.assembly.'+key;g.userData.assemblyId=g.name;root.add(g);assemblies.set(key,g)}return assemblies.get(key)!}
 function attach(group:THREE.Group,work:Linework,partId:string,featureId:string|null=null){addLinework(group,work,materials);for(const o of group.children){o.userData.partId=partId;o.userData.featureId=featureId;o.userData.hostPartId=featureId?partId:null;o.userData.partRanges=[{partId,featureId,hostPartId:featureId?partId:null,start:0,count:(o as THREE.Mesh).geometry.getAttribute('position').count}]}}
 for(const p of source.parts.filter(p=>p.sourceMaster===def.masterId)){
  const group=new THREE.Group();group.name=p.id;group.userData.partId=p.id;group.userData.anatomy={construction:p.construction,sourceMaster:def.masterId,sourceNodes:p.sourceNodes,interfaces:p.interfaces,stage,sourceRole:p.sourceRole}
  const work=new Linework(spacing*2),ink=p.ink??'structure',shade=p.shade??1;for(const tri of p.triangles)for(const i of tri){work.layers[ink].faces.push(...p.vertices[i]);work.layers[ink].faceColors.push(shade,shade,shade)}for(const[a,b]of p.lines)work.line(a,b,ink,false)
  attach(group,work,p.id);assemblyFor(p).add(group);owners.set(p.id,group)
 }
 for(const f of source.features.filter(f=>f.sourceMaster===def.masterId)){
  const group=new THREE.Group();group.name=f.id;group.userData.featureId=f.id;group.userData.hostPartId=f.hostPartId;group.userData.scope=f.scope;const work=new Linework(spacing);if(f.bandTriangles?.length){for(const tri of f.bandTriangles)for(const v of tri){work.layers.structure.faces.push(...v);work.layers.structure.faceColors.push(...(f.color??[.57,.65,.71]))}}else work.path(f.points,'structure',f.closed,false);attach(group,work,f.hostPartId,f.id);owners.get(f.hostPartId)!.add(group)
 }
 root.userData.equipment={sourceMaster:def.masterId,definition:def,physicalParts:owners.size,stage,limitations:source.limitations}
 return{root,animate(){}}
}
