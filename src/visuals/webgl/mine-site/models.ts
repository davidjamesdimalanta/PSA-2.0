import { createProductionOperation, type ProductionOperationKind } from './productionOperations'
import { createProductionGrindingMill } from './productionProcessing'
import {createEquipment,equipmentDefinitions} from './equipment'
import {createServices} from './services'
import {createVehicle,isVehicleKind} from './vehicles'
import {createIndustrial,industrialDefinitions} from './industrial'
import {createStorage} from './storage'
import {createModularBuilding,isModularSpec} from './modularBuildings'
import {createCoreStorage,isCoreStorageKind} from './coreStorage'
import {createBoundary} from './boundary'
import * as THREE from 'three'
import { createRig } from './rig'
import { Linework, addLinework, type InkMaterials, type V3 } from './linework'

export type ModelKind = 'module' | 'office' | 'mess' | 'warehouse' | 'workshop' | 'logging' | 'ablution' | 'shed' | 'shade' | 'archive' | 'container' | 'tank' | 'drum' | 'truck' | 'utility' | 'rig' | 'generator' | 'forklift' | 'dozer' | 'rack' | 'crate' | 'sample' | 'tray' | 'sump' | 'bund' | 'fence' | 'gate' | 'light' | 'weather' | 'treatment' | 'fuel' | 'bore' | 'stake' | 'windrow' | ProductionOperationKind | 'production-grinding-mill'
export type ModelSpec = { kind: ModelKind; w: number; d: number; h: number; sourceMaster?:string; name?:string }
export const modelSpecs: Record<string, ModelSpec> = {
  'receiving-weighbridge': { kind:'receiving-weighbridge', name:'Receiving weighbridge', w:20, d:4.72, h:2 },
  'reclaim-pump-skid': { kind:'reclaim-pump-skid', name:'Reclaim pump skid', w:6, d:2.5, h:2.25 },
  'production-grinding-mill': { kind:'production-grinding-mill', name:'Grinding mill', w:21, d:10.5, h:9.875 },
  '5447:778': {sourceMaster:'5447:778',kind:'module',w:6,d:3,h:3.5}, '5447:789':{sourceMaster:'5447:789',kind:'office',w:8,d:4,h:4},
  '5447:826':{sourceMaster:'5447:826',kind:'mess',w:16,d:7,h:4}, '5447:841':{sourceMaster:'5447:841',kind:'warehouse',w:12,d:8,h:5.5},
  '5447:859':{sourceMaster:'5447:859',kind:'workshop',w:16,d:7,h:6}, '5447:1255':{sourceMaster:'5447:1255',kind:'logging',w:16,d:8,h:5.5},
  '5550:7490':{sourceMaster:'5550:7490',kind:'ablution',w:9,d:5,h:4}, '5447:885':{sourceMaster:'5447:885',kind:'shed',w:5,d:3,h:4.5},
  '5447:1278':{sourceMaster:'5447:1278',kind:'shade',w:6,d:3,h:4}, '5550:7491':{sourceMaster:'5550:7491',kind:'archive',w:8,d:6,h:5},
  '5447:1262':{sourceMaster:'5447:1262',kind:'container',w:5,d:3,h:3.5}, '5447:1271':{sourceMaster:'5447:1271',kind:'container',w:8,d:3,h:4},
  '5447:1699':{sourceMaster:'5447:1699',kind:'tank',w:4,d:4,h:4}, '5447:1689':{sourceMaster:'5447:1689',kind:'tank',w:3,d:3,h:3.5},
  '5447:1694':{sourceMaster:'5447:1694',kind:'tank',w:3.5,d:3.5,h:5}, '5447:1684':{sourceMaster:'5447:1684',kind:'drum',w:2,d:2,h:2},
  '5447:2014':{kind:'truck',w:11.5,d:3.5,h:4.3}, '5447:2000':{kind:'utility',w:8,d:3,h:3.6},
  '5447:2031':{kind:'rig',w:11,d:5,h:10}, '5447:2071':{sourceMaster:'5447:2071',kind:'generator',w:6,d:3,h:4.5},
  '5550:7488':{kind:'forklift',w:6,d:3,h:5}, '5550:7489':{kind:'dozer',w:8,d:4,h:5},
  '5447:1729':{kind:'rack',w:8.25,d:6.75,h:1.5}, '5447:1704':{kind:'crate',w:3.01875,d:3.76875,h:1.51875},
  '5447:1709':{kind:'sample',w:1.5,d:1.5,h:.75}, '5447:1716':{kind:'tray',w:2.25,d:4.5,h:.75},
  '5550:7483':{kind:'sump',w:7,d:4,h:1}, '5550:7482':{kind:'bund',w:15,d:8,h:1},
  '5447:1755':{kind:'fence',w:16,d:8,h:3}, '5552:7481':{kind:'gate',w:8,d:3,h:4},
  '5552:7480':{sourceMaster:'5552:7480',kind:'light',w:9,d:6,h:12}, '5550:7487':{sourceMaster:'5550:7487',kind:'weather',w:6,d:3,h:9},
  '5550:7486':{kind:'treatment',w:14,d:8,h:6}, '5550:7485':{kind:'fuel',w:4,d:2,h:5},
  '5550:7484':{kind:'bore',w:5,d:4,h:3}, '5447:1758':{kind:'stake',w:2,d:2,h:2.5},
  '5550:7481':{kind:'windrow',w:8,d:3,h:2.5},
}
export const animatedKinds: readonly ModelKind[] = ['rig','generator','weather','gate']
export type Model = { root: THREE.Group; animate: (time: number, amplitude: number, travel: number) => void }

function building(g: Linework, spec: ModelSpec) {
  const {w,d,h,kind}=spec,x=-w/2,z=-d/2
  const open=kind==='shade'||kind==='archive'
  const pitched=['mess','warehouse','workshop','logging','shed','shade','archive'].includes(kind)
  // Visible source classes are locked; these local construction sizes remain illustration choices.
  const roofRise=['mess','shed','shade'].includes(kind)?Math.min(1,h*.25):1.6
  const eave=pitched?h-roofRise:h,base=kind==='ablution'?.65:.1,offset=.015
  type Feature={id:string;kind:string;hostId:string|null;hostBoundary:V3[]|null;boundary:V3[];normal:V3|null;normalOffset:number;ranges:Record<'faces'|'lines'|'dots',[number,number]>}
  const features:Feature[]=[]
  const emit=(id:string,featureKind:string,hostId:string|null,boundary:V3[],normal:V3|null,work:()=>void)=>{
    const data=g.layers.structure,before={faces:data.faces.length/3,lines:data.lines.length/3,dots:data.dots.length/3}
    work()
    const hostBoundary:V3[]|null=!hostId?null:hostId.endsWith('/end')?[[x+w,base,z],[x+w,eave,z],[x+w,eave,z+d],[x+w,base,z+d]]:[[x,base,z+d],[x+w,base,z+d],[x+w,eave,z+d],[x,eave,z+d]]
    features.push({id,kind:featureKind,hostId,hostBoundary,boundary,normal,normalOffset:hostId?offset:0,ranges:{faces:[before.faces,data.faces.length/3-before.faces],lines:[before.lines,data.lines.length/3-before.lines],dots:[before.dots,data.dots.length/3-before.dots]}})
  }
  const frontFeature=(id:string,featureKind:string,u:number,y:number,width:number,height:number,shade?:number,roller=false)=>{
    const boundary:V3[]=[[u,y,z+d+offset],[u+width,y,z+d+offset],[u+width,y+height,z+d+offset],[u,y+height,z+d+offset]]
    emit(id,featureKind,`${kind}/shell/front`,boundary,[0,0,1],()=>{
      if(shade!==undefined)g.face(boundary,'structure',shade)
      g.path(boundary,'structure',true)
      if(roller)for(let v=y+.4;v<y+height;v+=.45)g.line([u,v,z+d+offset],[u+width,v,z+d+offset],'structure',false)
    })
  }
  if(open){
    emit('open-supports','support-lines',null,[],null,()=>{for(const u of [x,x+w])for(const v of [z,z+d])g.line([u,0,v],[u,eave,v])})
  }else emit('closed-shell','closed-shell',null,[],null,()=>{g.box(x,base,z,w,eave-base,d)})
  if(pitched){
    for(const u of [x,x+w]){g.path([[u,eave,z],[u,h,0],[u,eave,z+d]]);if(!open){const end:V3[]=[[u,eave,z],[u,h,0],[u,eave,z+d]];g.face(u===x?[...end].reverse():end)}}
    g.line([x,h,0],[x+w,h,0])
    for(let u=x+.8;u<x+w;u+=1.6)g.path([[u,eave,z],[u,h,0],[u,eave,z+d]])
    emit('roof-far','roof-surface',null,[[x,eave,z],[x,h,0],[x+w,h,0],[x+w,eave,z]],null,()=>{g.surface([x,h,0],[x+w,h,0],[x,eave,z])})
    emit('roof-near','roof-surface',null,[[x,h,0],[x,eave,z+d],[x+w,eave,z+d],[x+w,h,0]],null,()=>{g.surface([x,eave,z+d],[x+w,eave,z+d],[x,h,0])})
  }else emit('roof-flat','roof-surface',null,[[x,eave,z],[x,eave,z+d],[x+w,eave,z+d],[x+w,eave,z]],null,()=>{g.surface([x,eave,z+d],[x+w,eave,z+d],[x,eave,z])})
  if(open&&kind==='archive'){
    for(let y=1;y<eave;y+=1.2)g.box(x+.5,y,z+.5,w-1,.12,d-1)
    for(let u=x+1;u<x+w;u+=1.3)g.line([u,.2,z+.4],[u,eave,z+.4])
  }else if(kind==='container'){
    // Both chosen sources show end-mounted paired swing doors, not a side roller shutter.
    for(let u=x+.5;u<x+w-.25;u+=.65)g.line([u,base+.25,z+d+offset],[u,eave-.25,z+d+offset],'structure',false)
    for(const [end,u] of [['rear',x],['front',x+w-.16]] as const)for(const [side,v] of [['far',z],['near',z+d-.16]] as const){
      emit(`corner-post-${end}-${side}`,'corner-post',null,[],null,()=>{g.box(u,base,v,.16,eave-base,.16)})
      for(const y of [base,eave-.22])g.box(u-.02,y,v-.02,.2,.22,.2)
    }
    const margin=.22,doorWidth=(d-2*margin)/2,doorBottom=base+.22,doorTop=eave-.22
    for(let i=0;i<2;i++){
      const v=z+margin+i*doorWidth,boundary:V3[]=[[x+w+offset,doorBottom,v],[x+w+offset,doorTop,v],[x+w+offset,doorTop,v+doorWidth],[x+w+offset,doorBottom,v+doorWidth]]
      emit(`end-swing-door-${i+1}`,'swing-door',`${kind}/shell/end`,boundary,[1,0,0],()=>{
        g.face(boundary).path(boundary,'structure',true)
        const lock=v+doorWidth*.65
        g.line([x+w+offset,doorBottom+.15,lock],[x+w+offset,doorTop-.15,lock])
        for(const y of [doorBottom+.3,doorTop-.3])g.line([x+w+offset,y,v],[x+w+offset,y,v+.22])
      })
    }
  }else if(!open){
    const industrial=['warehouse','workshop','logging'].includes(kind)
    if(industrial){
      for(let u=x+.7;u<x+w;u+=.85)g.line([u,base+.2,z+d+offset],[u,eave-.2,z+d+offset],'structure',false)
      const doors=kind==='workshop'?3:kind==='warehouse'?2:1,bay=w/doors
      for(let i=0;i<doors;i++){
        const width=Math.min(3,bay-1.3),u=kind==='logging'?x+w-width-1:x+i*bay+(bay-width)/2
        frontFeature(`roller-door-${i+1}`,'roller-door',u,base+.05,width,Math.min(3.5,eave-base-.3),1,true)
      }
    }else{
      const count=kind==='mess'?4:kind==='shed'?0:kind==='module'?1:2
      const doorCount=kind==='mess'?3:1,doorWidth=1.2,doorHeight=Math.min(2.6,eave-base-.25)
      const doorCenters=kind==='mess'?[x+.8,x+w*.72,x+w-.8]:[kind==='shed'?x+1.1:kind==='module'?x+w*.7:x+w*.5]
      for(let i=0;i<doorCount;i++)frontFeature(`personnel-door-${i+1}`,'personnel-door',doorCenters[i]-doorWidth/2,base,doorWidth,doorHeight,1)
      const windowCenters=kind==='mess'?[.16,.34,.50,.62].map(t=>x+w*t):count===1?[x+w*.2]:[x+w*.2,x+w*.8]
      for(let i=0;i<count;i++){
        const width=Math.min(1.3,w*.16),height=Math.min(.75,eave-base-1.5),u=windowCenters[i]-width/2,y=base+1.55
        frontFeature(`window-${i+1}`,'glazing',u,y,width,height,.55)
        g.line([u+width/2,y,z+d+offset],[u+width/2,y+height,z+d+offset])
      }
    }
  }
  if(kind==='ablution'){
    emit('raised-foundation','foundation',null,[],null,()=>{
      for(const u of [x+.25,x+w-.5])for(const v of [z+.25,z+d-.5])g.box(u,0,v,.25,base,.25)
      g.box(x,base-.15,z,w,.15,d)
    })
    // Source-visible end stairs. Their exact sizing and unseen doorway connection are unresolved.
    emit('end-stairs','stairs',null,[],null,()=>{
      for(let i=0;i<4;i++)g.box(x+w+i*.3,0,z,.3,base*(4-i)/4,1.3)
    })
  }
  return {roofType:pitched?'pitched':'flat',open,base,eave,features,evidenceKind:'project_design_choice',rangeScope:'unbatched-root/structure primitive vertex ranges',physicalOwnership:'UNRESOLVED: feature ranges are not physical-part authoring ownership',hiddenConstruction:'UNRESOLVED'}
}

function wheel(parent: THREE.Group, materials: InkMaterials, spacing: number, x: number, z: number, radius: number) {
  const group=new THREE.Group(),g=new Linework(spacing)
  group.name='Wheel';group.position.set(x,radius,z);group.userData.radius=radius
  for(const dz of [-.22,.22]) {
    const rim:V3[]=Array.from({length:20},(_,i)=>{const a=i/20*Math.PI*2;return [Math.cos(a)*radius,Math.sin(a)*radius,dz]})
    g.path(rim,'structure',true).face(dz<0?[...rim].reverse():rim,'structure',.28)
    g.circle([0,0,dz],radius*.5,'xy')
  }
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2,b=(i+1)/20*Math.PI*2;g.face([[Math.cos(a)*radius,Math.sin(a)*radius,-.22],[Math.cos(b)*radius,Math.sin(b)*radius,-.22],[Math.cos(b)*radius,Math.sin(b)*radius,.22],[Math.cos(a)*radius,Math.sin(a)*radius,.22]],'structure',.28)}
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.line([Math.cos(a)*radius,Math.sin(a)*radius,-.22],[Math.cos(a)*radius,Math.sin(a)*radius,.22]);g.line([0,0,.25],[Math.cos(a)*radius*.5,Math.sin(a)*radius*.5,.25])}
  addLinework(group,g,materials);parent.add(group);return group
}
function tracks(g: Linework,w: number,d: number) {
  for(const z of [-d/2,d/2]) {
    g.path([[-w/2,1.2,z],[-w/2+.7,.25,z],[w/2-.7,.25,z],[w/2,1.2,z],[w/2-.7,2,z],[-w/2+.7,2,z]],'structure',true)
    g.face([[-w/2,1.2,z],[-w/2+.7,.25,z],[w/2-.7,.25,z],[w/2,1.2,z],[w/2-.7,2,z],[-w/2+.7,2,z]],'structure',.4)
    for(let x=-w/2+.9;x<w/2;x+=1.3)g.circle([x,1.15,z+.03],.62,'xy')
    for(let x=-w/2+.5;x<w/2-.5;x+=.55){g.line([x,2,z-.25],[x,2,z+.25],'structure',false);g.line([x,.25,z-.25],[x,.25,z+.25],'structure',false)}
  }
}
/** Open tube with inner wall and annular end caps; axis is local X. */
function tubeX(g:Linework,x:number,y:number,z:number,length:number,r:number,bore:number) {
  const point=(a:number,radius:number,along:number):V3=>[along,y+Math.cos(a)*radius,z+Math.sin(a)*radius]
  for(let i=0;i<20;i++) {
    const a=i/20*Math.PI*2,b=(i+1)/20*Math.PI*2,oa=point(a,r,x),ob=point(b,r,x),ia=point(a,bore,x),ib=point(b,bore,x),fa=point(a,r,x+length),fb=point(b,r,x+length),ga=point(a,bore,x+length),gb=point(b,bore,x+length)
    g.face([oa,ob,fb,fa]).face([ia,ga,gb,ib]).face([oa,ia,ib,ob]).face([fa,fb,gb,ga])
    // Small pipe rims retain complete outlines; dots sample four quadrants.
    g.line(oa,ob,'structure',i%5===0).line(fa,fb,'structure',i%5===0)
  }
}

function vehicle(g: Linework,s: ModelSpec) {
  const {w,d,kind}=s,z=-d/2,x=-w/2,utility=kind==='utility'
  g.box(x,1.15,z,w,.45,d)
  g.box(x+.15,1.65,z,w*.6,.3,d)
  for(const v of [z,z+d]){g.path([[x,2,v],[x,2.65,v],[x+w*.59,2.65,v],[x+w*.59,2,v]]);g.face((v>0?[[x+w*.59,2,v],[x+w*.59,2.65,v],[x,2.65,v],[x,2,v]]:[[x,2,v],[x,2.65,v],[x+w*.59,2.65,v],[x+w*.59,2,v]]) as V3[])}
  g.box(x,2,z,w*.05,.7,d)
  const rear=x+w*.62,front=x+w,roof=utility?3.6:4.3
  // Illustration choices in model units, not manufacturer frame dimensions.
  // One sloped cab boundary owns the windshield, side glazing and their outlines.
  const slopeLength=Math.hypot(.65,roof-2.7),normal:V3=[(roof-2.7)/slopeLength,.65/slopeLength,0]
  const offset=.015,frontInset=.2,lateralInset=.25,sideRearInset=.3,sideTopInset=.25,sideSlopeInset=.2,sideBottom=2.85
  const slopePoint=(distance:number,v:number):V3=>[front-.65+.65*distance/slopeLength,roof+(2.7-roof)*distance/slopeLength,v]
  const frontAtHeight=(y:number)=>front-.65*(y-2.7)/(roof-2.7)
  const hostFeatures:{id:string;hostId:string;hostBoundary:V3[];boundary:V3[];normal:V3;normalOffset:number;construction:string;evidenceKind:string;rangeScope:string;ranges:{faces:[number,number];lines:[number,number];dots:[number,number]}}[]=[]
  const glazing=(id:string,hostBoundary:V3[],boundary:V3[],outward:V3)=>{
    const layer=g.layers.structure,before={faces:layer.faces.length/3,lines:layer.lines.length/3,dots:layer.dots.length/3}
    const shifted=boundary.map(p=>p.map((n,i)=>n+outward[i]*offset) as V3)
    const a=new THREE.Vector3().fromArray(shifted[0]),b=new THREE.Vector3().fromArray(shifted[1]),c=new THREE.Vector3().fromArray(shifted[2])
    if(b.sub(a).cross(c.sub(a)).dot(new THREE.Vector3().fromArray(outward))<0)shifted.reverse()
    g.path(shifted,'structure',true).face(shifted,'structure',.48)
    hostFeatures.push({id,hostId:`${kind}/cab/${id==='front-glazing'?'front':id.startsWith('far')?'far-side':'near-side'}`,hostBoundary,boundary:shifted,normal:outward,normalOffset:offset,construction:'Bounded exterior surface feature; physical frame, aperture and glazing thickness unresolved',evidenceKind:'project_design_choice',rangeScope:'unbatched-root/structure primitive vertex ranges',ranges:{faces:[before.faces,layer.faces.length/3-before.faces],lines:[before.lines,layer.lines.length/3-before.lines],dots:[before.dots,layer.dots.length/3-before.dots]}})
  }
  for(const v of [z,z+d]) {
    const sideHost:V3[]=[[rear,1.6,v],[rear,roof,v],[front-.65,roof,v],[frontAtHeight(2.7),2.7,v],[front,1.6,v]]
    if(v>0)sideHost.reverse()
    g.path(sideHost,'structure',true).face(sideHost)
    const sideTop=roof-sideTopInset,sideFront=(y:number)=>frontAtHeight(y)-sideSlopeInset/normal[0]
    glazing(v<0?'far-side-glazing':'near-side-glazing',sideHost,[[rear+sideRearInset,sideTop,v],[sideFront(sideTop),sideTop,v],[sideFront(sideBottom),sideBottom,v],[rear+sideRearInset,sideBottom,v]],[0,0,v<0?-1:1])
    g.line([rear+.25,1.8,v],[rear+.25,roof-.2,v])
    g.line([front-.8,2.6,v],[front-.8,1.7,v])
    g.path([[front-.9,3.2,v],[front-.9,3.2,v+(v<0?-.5:.5)],[front-.9,3.6,v+(v<0?-.5:.5)]])
  }
  g.line([rear,roof,z],[rear,roof,z+d]).line([front-.65,roof,z],[front-.65,roof,z+d])
  const frontHost:V3[]=[slopePoint(0,z),slopePoint(0,z+d),slopePoint(slopeLength,z+d),slopePoint(slopeLength,z)]
  g.face(frontHost)
  glazing('front-glazing',frontHost,[slopePoint(frontInset,z+lateralInset),slopePoint(frontInset,z+d-lateralInset),slopePoint(slopeLength-frontInset,z+d-lateralInset),slopePoint(slopeLength-frontInset,z+lateralInset)],normal)
  g.face([[front,1.6,z],[front,2.7,z],[front,2.7,z+d],[front,1.6,z+d]])
  g.face([[rear,1.6,z+d],[rear,roof,z+d],[rear,roof,z],[rear,1.6,z]])
  g.box(front-.2,1.3,z-.15,.3,.3,d+.3)
  g.line([front,2.2,z+.4],[front,2.2,z+d-.4])
  for(const v of [z+.4,z+d-.4])g.line([front+.02,2.5,v],[front+.02,2.5,v+.35],'activity')
  g.line([front-1.5,roof+.08,-.65],[front-1.5,roof+.08,.65],'activity')
  g.surface([rear,roof,z+d],[front-.65,roof,z+d],[rear,roof,z])
  for(let u=x+.8;u<rear;u+=1)g.line([u,1.97,z],[u,1.97,z+d],'structure',false)
  return hostFeatures
}

export function createModel(spec: ModelSpec, materials: InkMaterials, spacing: number): Model {
  if(spec.kind==='receiving-weighbridge'||spec.kind==='reclaim-pump-skid')return createProductionOperation(spec.kind,materials,spacing)
  if(spec.kind==='production-grinding-mill')return createProductionGrindingMill(materials,spacing)
  if(spec.sourceMaster&&equipmentDefinitions[spec.sourceMaster])return createEquipment(spec,materials,spacing)
  if(isVehicleKind(spec.kind))return createVehicle(spec,materials,spacing)
  if(isModularSpec(spec))return createModularBuilding(spec,materials,spacing)
  if(isCoreStorageKind(spec.kind))return createCoreStorage(spec,materials,spacing)
  if(spec.sourceMaster&&spec.sourceMaster in industrialDefinitions)return createIndustrial(spec,materials,spacing)
  if(spec.kind==='rig')return createRig(spec,materials,spacing)
  if(spec.kind==='tank'||spec.kind==='drum')return createStorage(spec,materials,spacing)
  if(['sump','bund','treatment','fuel','bore'].includes(spec.kind))return createServices(spec,materials,spacing)
  if(['fence','gate','stake','windrow'].includes(spec.kind))return createBoundary(spec,materials,spacing)
  const root=new THREE.Group(),g=new Linework(spacing),{kind,w,d,h}=spec
  root.name=kind
  const moving: {group:THREE.Group; role:'wheel'|'head'|'fan'|'fork'|'wind'|'gate'|'blade'}[]=[]
  const part=(name:string,role:typeof moving[number]['role'],work:Linework,position:V3=[0,0,0])=>{
    const group=new THREE.Group();group.name=name;group.position.set(...position);group.userData.rest=position.slice();addLinework(group,work,materials);root.add(group);moving.push({group,role});return group
  }
  if(['module','office','mess','warehouse','workshop','logging','ablution','shed','shade','archive','container'].includes(kind))root.userData.buildingReview=building(g,spec)
  else if(kind==='truck'||kind==='utility'){
    root.userData.hostFeatures=vehicle(g,spec)
    for(const x of [-w*.3,w*.3])for(const z of [-d/2-.1,d/2+.1])moving.push({group:wheel(root,materials,spacing,x,z,kind==='truck'?.87:.7),role:'wheel'})
  }else if(kind==='generator') {
    g.box(-w/2,.15,-d/2,w,.65,d).box(-w/2+.3,.8,-d/2+.2,w-.6,2.8,d-.4)
    for(let x=-2.4;x<-.2;x+=.45)g.line([x,1.3,d/2-.18],[x,3.1,d/2-.18],'structure',false)
    g.box(.4,1.3,d/2-.16,1.7,1.8,.1).cylinder(-1.9,3.6,-.7,.15,.9)
    const fan=new Linework(spacing);fan.circle([0,0,.02],.55,'xy');for(let i=0;i<3;i++){const a=i*2*Math.PI/3;fan.line([0,0,0],[Math.cos(a)*.5,Math.sin(a)*.5,0],'activity')}
    part('Cooling fan','fan',fan,[-1.5,2.2,d/2])
  }else if(kind==='forklift') {
    g.box(-2.5,.9,-1.4,4.3,1.3,2.8).box(-2.5,2.2,-1.3,1.4,.5,2.6)
    for(const x of [-1.8,1.4])for(const z of [-1.3,1.2])g.box(x,2.6,z,.12,2.6,.12)
    g.box(-1.8,5.1,-1.3,3.3,.15,2.6)
    g.box(-.7,2,-.7,.8,.3,1.4).box(-1,2,-.7,.3,1,1.4)
    for(const z of [-.9,.9])g.box(1.8,.3,z,.18,5,.18)
    g.line([1.9,5.1,-.9],[1.9,5.1,.9])
    const fork=new Linework(spacing)
    for(const z of [-.7,.7])fork.box(1.95,.14,z-.08,.15,1.66,.16,'activity').box(1.95,0,z-.08,2.45,.14,.16,'activity')
    fork.box(1.9,.5,-1,.18,1.1,2);part('Fork carriage','fork',fork)
    for(const x of [-1.7,1.2])for(const z of [-1.5,1.5])moving.push({group:wheel(root,materials,spacing,x,z,.65),role:'wheel'})
  }else if(kind==='dozer') {
    tracks(g,7,3.7);g.box(-3,1.7,-1.6,5,1.4,3.2).box(-1,3.1,-1.5,2.8,2,3)
    const blade=new Linework(spacing)
    blade.box(2,.5,-2.7,1,1.5,5.4);part('Hydraulic blade','blade',blade)
    g.line([0,1,-1.5],[2,1,-2.5]).line([0,1,1.5],[2,1,2.5])
  }else if(kind==='sump'||kind==='bund') {
    const base=.15,wall=.12,rail=kind==='sump'?1.3:.6
    g.box(-w/2,0,-d/2,w,base,d)
    // Open interior: the floor is retained and perimeter walls do not seal the mouth.
    for(const x of [-w/2,w/2-wall])g.box(x,base,-d/2,wall,kind==='sump'?.16:.25,d)
    for(const z of [-d/2,d/2-wall])g.box(-w/2+wall,base,z,w-2*wall,kind==='sump'?.16:.25,wall)
    if(kind==='sump') {
      for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])g.line([x,base,z],[x,rail,z])
      g.path([[-w/2,rail,-d/2],[w/2,rail,-d/2],[w/2,rail,d/2],[-w/2,rail,d/2]],'activity',true)
    }
  }else if(kind==='fence') {
    g.path([[-w/2,.1,-d/2],[w/2,.1,-d/2],[w/2,.1,d/2],[-w/2,.1,d/2]],'structure',true)
    g.path([[-w/2,2.8,-d/2],[w/2,2.8,-d/2],[w/2,2.8,d/2],[-w/2,2.8,d/2]],'structure',true)
    for(let x=-w/2;x<=w/2;x+=2)for(const z of [-d/2,d/2])g.line([x,0,z],[x,2.8,z])
    for(let z=-d/2;z<=d/2;z+=2)for(const x of [-w/2,w/2])g.line([x,0,z],[x,2.8,z])
  }else if(kind==='light'||kind==='weather') {
    if(kind==='light'){g.box(-1.7,.8,-1,3.4,1.6,2);wheel(root,materials,spacing,0,-1.2,.6);wheel(root,materials,spacing,0,1.2,.6)}
    for(const x of [-2,2])g.line([0,3,0],[x,.1,x*.6])
    // Thin poles retain full surfaces/outlines with coarser longitudinal dot sampling.
    const pole=new Linework(spacing*3);pole.cylinder(0,.1,0,.10,h-.1)
    for(const ink of ['structure','terrain','activity'] as const)for(const key of ['faces','faceColors','lines','dots'] as const)g.layers[ink][key].push(...pole.layers[ink][key])
    if(kind==='light'){
      // Current master has a two-column, two-row head arrangement.
      for(const y of [h-.5,h-2]) {
        g.line([-1.8,y,0],[1.8,y,0])
        for(const x of [-2.4,.6])g.box(x,y-.35,-.1,1.8,.7,.2)
      }
    }else {
      g.box(-1,4,.2,2,.8,.08);g.cylinder(0,5,0,.4,1)
      const wind=new Linework(spacing);for(let i=0;i<3;i++){const a=i*2*Math.PI/3;wind.line([0,0,0],[Math.cos(a)*1.4,0,Math.sin(a)*1.4]);wind.circle([Math.cos(a)*1.4,0,Math.sin(a)*1.4],.22)}
      part('Anemometer','wind',wind,[0,h,0])
    }
  }else if(kind==='treatment') {
    g.box(-w/2,0,-d/2,w,.4,d)
    for(const x of [-3,3]){g.cylinder(x,.4,0,2.3,4.5);g.path([[x-2,5,-1],[x-2,6,-1],[x+2,6,-1],[x+2,5,-1]])}
    g.line([-3,5,0],[3,5,0]);g.box(w/2-1,.4,d/2-2,1.5,2,1.5)
    for(let y=.4;y<5;y+=.5)g.line([-5,y,2],[-4,y,2])
    g.line([-5,.4,2],[-5,5,2]).line([-4,.4,2],[-4,5,2])
  }else if(kind==='gate') {
    g.box(-w/2,0,-.6,1,3,1.2)
    const arm=new Linework(spacing);arm.line([0,0,0],[w-1,0,0],'activity');for(let x=.5;x<w-1;x+=1)arm.line([x,-.1,0],[x+.4,.1,0])
    part('Entrance boom','gate',arm,[-w/2+.5,2.8,0])
    g.line([w/2-.5,0,0],[w/2-.5,2.8,0])
  }else if(kind==='fuel') {
    g.box(-1.2,0,-.8,2.4,3.5,1.6).box(-1,2,.82,2,1,.1)
    g.path([[1,3,0],[2,3,0],[2.3,1,0],[1.5,.4,0],[1.3,2,0]],'activity')
  }else if(kind==='bore') {
    g.box(-w/2,0,-d/2,w,.3,d)
    g.cylinder(0,.3,0,.4,h-.3).cylinder(0,h,0,.48,.15)
    for(const x of [-1.5,1.5])g.cylinder(x,.3,1,.10,1).cylinder(x,1.3,1,.10,.18,'activity')
  }else if(kind==='stake') {
    g.cylinder(0,0,0,.2,h);g.circle([0,.05,0],w/2);g.line([0,h,0],[.8,h,0],'activity')
  }else if(kind==='windrow'){
    const left:V3[]=[[-w/2,0,-d/2],[-w/2,0,d/2],[-w/2,h,0]],right=left.map(p=>[w/2,p[1],p[2]] as V3)
    g.face(left,'terrain').face([...right].reverse(),'terrain')
    for(let i=0;i<3;i++){const j=(i+1)%3;g.face([left[i],right[i],right[j],left[j]],'terrain');g.line(left[i],right[i],'terrain')}
    g.path(left,'terrain',true).path(right,'terrain',true)
  }
  addLinework(root,g,materials)
  return {root,animate(time,amplitude,travel){
    for(const {group,role} of moving){
      if(role==='wheel')group.rotation.z=-travel/group.userData.radius
      else if(role==='head')group.position.y=2.7+(1-Math.cos(time*.7))*.9*amplitude
      else if(role==='fan')group.rotation.z=time*3*amplitude
      else if(role==='wind')group.rotation.y=time*1.8*amplitude
      else if(role==='fork')group.position.y=.25+(1-Math.cos(time*.65))*.65*amplitude
      else if(role==='gate')group.rotation.z=(.5+.5*Math.sin(time*.15))*Math.PI*.38*amplitude
      else if(role==='blade')group.position.y=(1-Math.cos(time*.45))*.18*amplitude
    }
    if(kind==='generator')root.rotation.z=Math.sin(time*19)*.002*amplitude
  }}
}
