import storagePartsJson from './storageParts.json'
import * as THREE from 'three'
import {Linework,addLinework,type InkMaterials,type V3} from './linework'
import type {Model,ModelSpec} from './models'
import {addTankShellSeams} from './tankShellSeams'

export type StorageDefinition={master:string;key:string;r:number;h:number;rise:number;rootSize:[number,number];groundPixel:[number,number]}
export const storageDefinitions:Record<string,StorageDefinition>={
 '5447:1699':{master:'5447:1699',key:'site-water',r:.7071067812,h:1.25,rise:.25,rootSize:[182.7875,211.0647],groundPixel:[91.39375,143.222475]},
 '5447:1689':{master:'5447:1689',key:'field-water',r:.3535533906,h:1,rise:.125,rootSize:[130.5625,165.83655],groundPixel:[65.28125,113.070375]},
 '5447:1694':{master:'5447:1694',key:'fuel',r:.5303300859,h:1.5,rise:.25,rootSize:[156.675,226.14075],groundPixel:[78.3375,165.83655]},
 '5447:1684':{master:'5447:1684',key:'drum',r:.1767766953,h:.5,rise:0,rootSize:[104.45,120.6084],groundPixel:[52.225,75.38025]},
}
type StoragePart={id:string;sourceMaster:string;construction:string;vertices:V3[];triangles:[number,number,number][];lines:[V3,V3][];interfaces:Record<string,unknown>}
type StorageFeature={id:string;sourceMaster:string;hostPartId:string;points:V3[];closed:boolean;derivation:Record<string,unknown>}
const source=storagePartsJson as unknown as {parts:StoragePart[];features:StorageFeature[];relations:unknown[];corrections:unknown[];limitations:string[]}
/** Source-identified physical authoring model; production uses these same buffers. */
export function createStorage(spec:ModelSpec,materials:InkMaterials,spacing:number):Model{
 const def=storageDefinitions[spec.sourceMaster??''];if(!def)throw new Error('Storage requires a source-identified definition')
 const root=new THREE.Group();root.name='storage/'+def.key
 const assembly=new THREE.Group();assembly.name='storage/'+def.key+'/vessel';assembly.userData.assemblyId=assembly.name;root.add(assembly)
 const owners=new Map<string,THREE.Group>()
 function attach(group:THREE.Group,work:Linework,partId:string,featureId?:string,hostPartId?:string){
  for(const layer of Object.values(work.layers)){
   const seen=new Set<string>(),unique:number[]=[]
   for(let i=0;i<layer.dots.length;i+=3){const point=layer.dots.slice(i,i+3),key=point.map(v=>v.toFixed(6)).join(',');if(!seen.has(key)){seen.add(key);unique.push(...point)}}
   layer.dots=unique.filter((_,i)=>Math.floor(i/3)%8===0)
  }
  addLinework(group,work,materials)
  for(const object of group.children){object.userData.partId=partId;object.userData.featureId=featureId??null;object.userData.hostPartId=hostPartId??null;object.userData.partRanges=[{partId,featureId:featureId??null,hostPartId:hostPartId??null,start:0,count:(object as THREE.Mesh).geometry.getAttribute('position').count}]}
 }
 for(const part of source.parts.filter(p=>p.sourceMaster===def.master)){
  const group=new THREE.Group();group.name=part.id;group.userData.partId=part.id
  group.userData.anatomy={sourceMaster:def.master,construction:part.construction,interfaces:part.interfaces,status:'UNRESOLVED_pending_independent_review',units:'app illustration units; interface declarations retain explicit native-source coordinates'}
  const work=new Linework(spacing*2),layer=work.layers.structure
  for(const triangle of part.triangles)for(const index of triangle){layer.faces.push(...part.vertices[index]);layer.faceColors.push(1,1,1)}
  for(const [a,b]of part.lines)work.line(a,b,'structure',true)
  if(spec.kind==='tank' && part.interfaces.shellHeight===def.h){
   const outline = part.vertices
    .filter(([x,y,z]) => y===0 && Math.abs(Math.hypot(x,z)-def.r*3)<1e-5)
    .sort((a,b) => Math.atan2(a[2],a[0])-Math.atan2(b[2],b[0]))
   const height=def.h*3
   // The smaller water tank and the fuel tank already have horizontal courses.
   // Add a vertical joint only within their top panel.
   const panelBase=def.key==='field-water'?height*.89:def.key==='fuel'?height*2/3:0
   const atHeight=(y:number)=>outline.map(([x,,z]):V3=>[x,y,z])
   addTankShellSeams(work,atHeight(panelBase),atHeight(height),def.key==='site-water'?.46:undefined)
  }
  attach(group,work,part.id);assembly.add(group);owners.set(part.id,group)
 }
 for(const f of source.features.filter(f=>f.sourceMaster===def.master)){
  const host=owners.get(f.hostPartId);if(!host)throw new Error('Unbound storage feature host '+f.hostPartId)
  const group=new THREE.Group();group.name=f.id;group.userData.featureId=f.id;group.userData.hostPartId=f.hostPartId;group.userData.derivation=f.derivation
  const work=new Linework(spacing*2);work.path(f.points,'structure',f.closed,false);attach(group,work,f.hostPartId,f.id,f.hostPartId);host.add(group)
 }
 root.userData.storage={sourceMaster:def.master,definition:def,stage:'source-constrained_static_candidate',physicalParts:owners.size,corrections:source.corrections,limitations:source.limitations,motion:'Static selected vessel state; no source mechanism animated'}
 return {root,animate(){}}
}

/** Actual authored vertices, excluding wrapper dimensions and old model-spec guesses. */
export function storageEnvelope(master:string){
 const box=new THREE.Box3()
 for(const part of source.parts)if(part.sourceMaster===master)for(const v of part.vertices)box.expandByPoint(new THREE.Vector3(...v))
 if(box.isEmpty())throw new Error('Missing storage geometry '+master)
 return box
}
