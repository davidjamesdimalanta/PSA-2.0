import { paintedLayer } from './paletteLinework'
import {sourceFacetIdsAt} from './figmaTerrainPaint'
import {developmentTerrainPaint} from './siteLandform'
import * as THREE from 'three'
import source from './figmaPaints.json'
import type {ModelKind} from './models'
import type {Linework} from './linework'
import {resolveMineHiFiPalette,type MineColourRole,type MinePalette} from './mineHiFiPalette'

export type SourcePaint={color:string;opacity:number}
const binding=source.bindings as Record<string,number>
export const figmaPalette={background:'#f8fafc',terrain:'#e6edf1',hardstand:'#e0e8ee',road:'#d6e0e7',edge:'#ccd7df',body:'#e0e7ec',top:'#edf1f4',dark:'#8296a4',glass:'#b9cfdc',stroke:'#718591',contour:'#b4c4cf',nature:'#91a6b5',activity:'#f86400'}
export function createSourceFillMaterial(){return new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})}
export function paintForNode(id:string):SourcePaint|undefined{const style=source.styles[binding[id.split(';').at(-1)!]];return style?{color:String(style[0]),opacity:Number(style[1])}:undefined}
/** Figma composites source paint in document sRGB. Resolve it against the source
 * support color before drawing the solid face, preserving proper 3D occlusion.
 * Applying raw mesh transparency would expose hidden backs and interior solids. */
export function compositeSourcePaint(paint:SourcePaint,backdrop:string){
 const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),a=rgb(paint.color),b=rgb(backdrop)
 return new THREE.Color().setRGB(...a.map((v,i)=>v*paint.opacity+b[i]*(1-paint.opacity))as[number,number,number],THREE.SRGBColorSpace)
}
function prepareModelPaint(paint: SourcePaint) {
 const linear = new THREE.Color(paint.color)
 return { paint, linear, lightness: linear.getHSL({h:0,s:0,l:0}).l, fill: compositeSourcePaint(paint,figmaPalette.hardstand) }
}
type ModelPaint = ReturnType<typeof prepareModelPaint>

const modelPaintPool = new Map<string, ModelPaint>()
const modelSourcePaints = source.styles.map(([color,opacity]) => {
 const paint = {color:String(color),opacity:Number(opacity)}
 const key = paint.color + ':' + paint.opacity
 let prepared = modelPaintPool.get(key)
 if (!prepared) {
  prepared = prepareModelPaint(paint)
  modelPaintPool.set(key, prepared)
 }
 return prepared
})
const solidModelPaints = modelSourcePaints.filter(({paint}) => paint.opacity === 1)
const opaqueModelPaint = (color: string) => modelPaintPool.get(color + ':1') ?? prepareModelPaint({color,opacity:1})
const modelPaint = {
 activity: prepareModelPaint({color:'#ffffff',opacity:1}),
 stroke: opaqueModelPaint(figmaPalette.stroke),
 glass: opaqueModelPaint(figmaPalette.glass),
 dark: opaqueModelPaint(figmaPalette.dark),
 body: opaqueModelPaint(figmaPalette.body),
 edge: opaqueModelPaint(figmaPalette.edge),
 top: opaqueModelPaint(figmaPalette.top),
 stakeTop: modelSourcePaints[binding['5534:108746']],
 stakeSide: modelSourcePaints[binding['5534:108745']],
}

function ownerPaints(object: THREE.Object3D, root: THREE.Object3D) {
 const paints = new Set<ModelPaint>()
 const collect = (id: string) => {
  const paint = modelSourcePaints[binding[id.slice(id.lastIndexOf(';')+1)]]
  if (paint) paints.add(paint)
 }
 for (let node: THREE.Object3D | null = object; node; node = node.parent) {
  const data = node.userData
  for (const id of data.sourceNodes ?? data.anatomy?.sourceNodes ?? data.anatomy?.landmarks?.sourceNodes ?? []) collect(id)
  for (const id of [data.sourceNode, data.anatomy?.landmarks?.sourceNode]) if (typeof id === 'string') collect(id)
  if (node === root) break
 }
 return [...paints].sort((a,b) => a.lightness-b.lightness)
}

/** Appearance-only runtime adapter. Authoring positions, normals, IDs and physical
 * parts remain untouched, and the same painted buffers feed parked and road models. */
export function applyFigmaModelPaint(root: THREE.Object3D, kind: ModelKind) {
 root.updateMatrixWorld(true)
 const stats = {meshes:0,sourceBound:0,derived:0,composited:0}
 const normal = new THREE.Vector3()
 const base = modelPaint.body.linear
 // Only tinted builder colours need nearest-paint lookup. Most vertices can
 // select a prepared paint directly from the face direction.
 const tints = new Map<number, Map<number, Map<number, ModelPaint>>>()
 const tintedPaint = (r: number, g: number, b: number) => {
  let byGreen = tints.get(r)
  if (!byGreen) tints.set(r, byGreen = new Map())
  let byBlue = byGreen.get(g)
  if (!byBlue) byGreen.set(g, byBlue = new Map())
  let paint = byBlue.get(b)
  if (!paint) {
   const red = r*base.r, green = g*base.g, blue = b*base.b
   let distance = Infinity
   paint = solidModelPaints[0]
   for (const candidate of solidModelPaints) {
    const {r,g,b} = candidate.linear
    const next = Math.hypot(r-red,g-green,b-blue)
    if (next < distance) {
     distance = next
     paint = candidate
    }
   }
   byBlue.set(b,paint)
  }
  return paint
 }

 root.traverse(object => {
  if (!(object instanceof THREE.Mesh)) return
  const colors = object.geometry.getAttribute('color'), normals = object.geometry.getAttribute('normal')
  if (!colors || !normals) return
  // The mill builder already assigns the approved face colours and shades
  // the cylindrical shell. A second body tint flattens its light steel finish.
  if(kind==='production-grinding-mill'){
   stats.meshes++;stats.derived++
   return
  }
  const paints = ownerPaints(object,root)
  const feature = !!object.userData.featureId || !!object.parent?.userData.featureId
  const part = String(object.userData.partId ?? object.parent?.userData.partId ?? object.parent?.name ?? '')
  const activity = object.userData.ink === 'activity'
  const tripod = /^equipment\.weather-station\.tripod-leg-[123]$/.test(part)
  const bound = paints.length > 0 && !feature && !activity && !tripod
  const fixed = activity ? modelPaint.activity : feature || tripod ? modelPaint.stroke :
   bound ? undefined : /glaz|window|display/.test(part) ? modelPaint.glass :
   /bore|belt|tread|rubber|roller-end/.test(part) ? modelPaint.dark : undefined
  const normalMatrix = fixed ? undefined : new THREE.Matrix3().getNormalMatrix(object.matrixWorld)
  // The reviewed scale drawing specifies an opaque steel deck and lighter
  // concrete slopes. Its legacy builder colours are absolute, not body tints.
  const scaleDeck = kind === 'receiving-weighbridge' && part === 'platform/deck'
  const scaleApproach = kind === 'receiving-weighbridge' && part.startsWith('approach/')
  const allowTint = !feature && !activity && !scaleDeck && !scaleApproach
  stats.meshes++
  if (paints.length && !feature) stats.sourceBound++
  else stats.derived++

  let translucent = false
  for (let i=0; i<colors.count; i++) {
   let paint = fixed
   if (allowTint) {
    const r = colors.getX(i), g = colors.getY(i), b = colors.getZ(i)
    if (Math.max(r,g,b)-Math.min(r,g,b) > .015) paint = tintedPaint(r,g,b)
   }
   if (!paint) {
    normal.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix!).normalize()
    if (bound) {
     paint = normal.y>.5 ? paints[paints.length-1] : normal.y<-.5 ? paints[0] :
      paints[Math.min(paints.length-1,normal.x>0?1:0)]
    } else if (scaleApproach) {
     paint = normal.y>.5 ? modelPaint.body : modelPaint.edge
    } else if (kind === 'stake') {
     paint = normal.y>.5 ? modelPaint.stakeTop : normal.z>0 ? modelPaint.stakeSide : modelPaint.edge
    } else {
     paint = normal.y>.5 ? modelPaint.top : normal.x>0 ? modelPaint.body : modelPaint.edge
    }
   }
   colors.setXYZ(i,paint.fill.r,paint.fill.g,paint.fill.b)
   translucent ||= paint.paint.opacity < 1
  }
  colors.needsUpdate = true
  if (translucent) stats.composited++
  object.userData.sourcePaint = {boundPaints:paints.map(({paint})=>paint),opacityMode:'source sRGB paint composite with solid depth occlusion',backdrop:figmaPalette.hardstand}
 })
 root.userData.paintCoverage = stats
 return stats
}

/** Match the weather-station tripod's solid faces to its configured outline.
 * Batched scene meshes retain part ranges; the standalone artefact retains IDs. */
export function matchWeatherStationLegs(root:THREE.Object3D,outline:string){
 const target=new THREE.Color(outline)
 root.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return
  const colors=object.geometry.getAttribute('color'),material=Array.isArray(object.material)?object.material[0]:object.material
  if(!colors||!('color' in material))return
  const tint=(material as THREE.MeshBasicMaterial).color
  const color=new THREE.Color().setRGB(tint.r?target.r/tint.r:0,tint.g?target.g/tint.g:0,tint.b?target.b/tint.b:0)
  const ranges: {partId?:string|null;featureId?:string|null;start:number;count:number}[]=object.userData.partRanges??[]
  for(const range of ranges){
   if(range.featureId||!/^equipment\.weather-station\.tripod-leg-[123]$/.test(range.partId??''))continue
   for(let i=range.start;i<range.start+range.count;i++)colors.setXYZ(i,color.r,color.g,color.b)
   colors.needsUpdate=true
  }
 })
}

/** Match the authored geological facet palette without directional-light tint. */
export function paintNaturalTerrain(work:Linework,palette?:MinePalette,keepSource=false){
 for(const _ of prepareNaturalTerrainPaint(work,palette,keepSource)){}
}
export function* prepareNaturalTerrainPaint(work:Linework,palette?:MinePalette,keepSource=false){
 const targets=palette?{terrain:new THREE.Color(palette.terrain),water:new THREE.Color(palette.water)}:undefined
 const layer=paintedLayer(work,'terrain')
 const sourceColours=keepSource?layer.darkFaceColors=new Array<number>(layer.faceColors.length):undefined
 const resolve=(color:THREE.Color,isWater:boolean)=>{
  const painted=targets?recolourSourceShade(color.clone(),isWater?targets.water:targets.terrain,isWater?.53:.83):color
  return {source:color,painted}
 }
 const groundPaints=new Map<string,ReturnType<typeof resolve>>([['',resolve(new THREE.Color(figmaPalette.terrain),false)]])
 const waterPaints=new Map<number,ReturnType<typeof resolve>>()
 for(let i=0;i<layer.faces.length;i+=9){
  if(i%(4096*9)===0)yield
  const shade=layer.faceColors[i]
  const approved=developmentTerrainPaint.get(shade)
  let colors:ReturnType<typeof resolve>
  if(approved?.region==='water'||Math.abs(shade-.77)<.001){
   let paint=waterPaints.get(shade)
   if(!paint){
    paint=resolve(new THREE.Color(approved?.color??figmaPalette.glass),true)
    waterPaints.set(shade,paint)
   }
   colors=paint
  }else{
   const x=(layer.faces[i]+layer.faces[i+3]+layer.faces[i+6])/3,z=(layer.faces[i+2]+layer.faces[i+5]+layer.faces[i+8])/3
   const ids=sourceFacetIdsAt(x,z),key=ids.join(';')
   let paint=groundPaints.get(key)
   if(!paint){
    let color=new THREE.Color(figmaPalette.terrain)
    for(const id of ids)color=compositeSourcePaint(paintForNode(id)!, '#'+color.getHexString())
    paint=resolve(color,false)
    groundPaints.set(key,paint)
   }
   colors=paint
  }
  for(let j=i;j<i+9;j+=3){
   colors.painted.toArray(layer.faceColors,j)
   if(sourceColours)colors.source.toArray(sourceColours,j)
  }
 }
}
export function paintSiteSurfaces(work:Linework,earth=false,palette?:MinePalette,keepSource=false){
 const layer=paintedLayer(work,'terrain')
 const colours=new Map<number,{painted:THREE.Color;source:THREE.Color}>()
 const sourceColours=keepSource?layer.darkFaceColors=new Array<number>(layer.faceColors.length):undefined
 for(let i=0;i<layer.faces.length;i+=9){
  const shade=layer.faceColors[i]
  let coloursForShade=colours.get(shade)
  if(!coloursForShade){
   const approved=developmentTerrainPaint.get(shade)
   let paint:SourcePaint
   if(approved)paint={color:approved.color,opacity:1}
   else if(!earth)paint={color:Math.abs(shade-.91)<.001?figmaPalette.hardstand:figmaPalette.road,opacity:1}
   else if(Math.abs(shade-.8)<.001)paint=paintForNode('6493:215161')!
   else if(Math.abs(shade-.82)<.001)paint=paintForNode('6500:215406')!
   else if(Math.abs(shade-.79)<.001)paint={color:'#CCD7DF',opacity:1}
   else if(Math.abs(shade-.81)<.001)paint={color:'#B9CFDC',opacity:1}
   else paint={color:figmaPalette.hardstand,opacity:1}
   const source=compositeSourcePaint(paint,figmaPalette.terrain)
   const role=approved?.region==='water'?'water':approved?.region==='lot'||Math.abs(shade-.91)<.001?'pads':earth?'earth':'roads'
   const painted=palette?recolourSourceShade(source.clone(),new THREE.Color(palette[role]),.72):source
   coloursForShade={painted,source}
   colours.set(shade,coloursForShade)
  }
  for(let j=i;j<i+9;j+=3){
   coloursForShade.painted.toArray(layer.faceColors,j)
   if(sourceColours)coloursForShade.source.toArray(sourceColours,j)
  }
 }
}

const machinery=new Set<ModelKind>(['truck','utility','rig','generator','forklift','dozer'])

/** Preserve contrast between source faces after opacity has been composited. */
export function recolourSourceShade(source:THREE.Color,target:THREE.Color,midpoint=.62){
 const lightness=.2126*source.r+.7152*source.g+.0722*source.b
 return source.copy(target).multiplyScalar(1+(lightness-midpoint)*.52)
}

export function minePartColour(part:string,fallback:MineColourRole):MineColourRole {
 if(/glaz|window|windscreen|windshield|glass|display/.test(part))return 'glass'
 if(/water.surface/.test(part))return 'water'
 if(/roof/.test(part))return 'roofs'
 if(/concrete|foundation|bearing plinth|footing|dunnage/.test(part))return 'pads'
 if(!/roller|sprocket|idler|hub|rim|guard|frame|pulley|scraper/.test(part)&&/tyre|tire|rubber|tread|track.shoe|belt|hose|cable/.test(part))return 'rubber'
 if(/wood|timber|pallet|crate/.test(part))return 'timber'
 if(/sample|core/.test(part))return 'samples'
 if(/stockpile|rock|aggregate|topsoil/.test(part))return 'rock'
 if(/steel|rail|frame|rack|pipe|mast|chassis|axle|roller|sprocket|idler|hub|rim/.test(part))return 'metal'
 return fallback
}

export function applyHiFiModel(root:THREE.Object3D,kind:ModelKind,palette:MinePalette){
 const base:MineColourRole=machinery.has(kind)?'machinery':kind==='crate'?'timber':kind==='sample'?'samples':['tank','drum','fuel'].includes(kind)?'tanks':'buildings'
 const source=new THREE.Color()
 root.traverse(object=>{
  if(!(object instanceof THREE.Mesh)||object.userData.ink==='activity')return
  const authoredRole:MineColourRole|undefined=object.parent?.userData.hiFiRole
  if(!authoredRole&&(object.userData.featureId||object.parent?.userData.featureId))return
  const colors=object.geometry.getAttribute('color');if(!colors)return
  const part=String(object.userData.partId??object.parent?.userData.partId??object.name).toLowerCase()
  const target=new THREE.Color(palette[authoredRole??minePartColour(part,base)])
  for(let i=0;i<colors.count;i++){
   recolourSourceShade(source.fromBufferAttribute(colors,i),target)
   colors.setXYZ(i,source.r,source.g,source.b)
  }
  colors.needsUpdate=true
 })
}

export function recolourMineFaces(colours:number[],start:number,count:number,hex:string,shaded:boolean){
 const target=new THREE.Color(hex),source=new THREE.Color()
 for(let i=start*3;i<(start+count)*3;i+=3){
  const color=shaded?recolourSourceShade(source.fromArray(colours,i),target):target
  colours[i]=color.r;colours[i+1]=color.g;colours[i+2]=color.b
 }
}

// Flat illustrative paint based on common site materials.
export function applyFullColorModel(root:THREE.Object3D,kind:ModelKind){
 root.traverse(object=>{
  if(!(object instanceof THREE.Mesh) || object.userData.ink==='activity')return
  const colors=object.geometry.getAttribute('color');if(!colors)return
  let node:THREE.Object3D|null=object;const names:string[]=[]
  while(node){names.push(node.name,String(node.userData.partId??''),String(node.userData.featureId??''));if(node===root)break;node=node.parent}
  const part=names.join(' ').toLowerCase()
  let hex=machinery.has(kind)?fullColourPalette.machinery:fullColourPalette.buildings
  if(/window|glaz|windscreen|windshield|glass|display/.test(part))hex=fullColourPalette.glass
  else if(/tyre|tire|rubber|tread|belt|hose|cable|bore/.test(part))hex=fullColourPalette.rubber
  else if(/roof/.test(part))hex=fullColourPalette.roofs
  else if(/steel|rail|frame|rack|pipe|mast|chassis|axle/.test(part))hex=fullColourPalette.metal
  else if(/wood|timber|pallet|crate/.test(part)||kind==='crate')hex=fullColourPalette.timber
  else if(/sample|core/.test(part)||kind==='sample')hex=fullColourPalette.samples
  else if(kind==='tank'||kind==='drum'||kind==='fuel')hex=fullColourPalette.tanks
  const color=new THREE.Color(hex)
  for(let i=0;i<colors.count;i++)colors.setXYZ(i,color.r,color.g,color.b)
  colors.needsUpdate=true
 })
}
export const fullColourPalette:MinePalette=resolveMineHiFiPalette()

export function paintFullColorTerrain(work:Linework,kind:'natural'|'site'|'earth'){
 const layer=work.layers.terrain
 const colours=new Map<number,THREE.Color>()
 for(let i=0;i<layer.faces.length;i+=9){
  const shade=layer.faceColors[i]
  let colour=colours.get(shade)
  if(!colour){
   const region=developmentTerrainPaint.get(shade)?.region
   const role=region==='water'||Math.abs(shade-.77)<.001?'water':
    kind==='natural'?'terrain':kind==='earth'?'earth':region==='lot'||Math.abs(shade-.91)<.001?'pads':'roads'
   colour=new THREE.Color(fullColourPalette[role])
   colours.set(shade,colour)
  }
  for(let j=i;j<i+9;j+=3)colour.toArray(layer.faceColors,j)
 }
}
