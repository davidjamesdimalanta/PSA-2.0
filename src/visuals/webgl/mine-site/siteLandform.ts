import data from './siteLandform.json'
import developmentRoads from './developmentRoads.json'
import {Linework,type V3} from './linework'

export type LandRegion='natural'|'water'|'road'|'lot'|'road-earth'|'lot-earth'
type DevelopmentRegion=LandRegion|'berm'|'ditch'
export const landformTopology=data
// Exaggerate finished surface elevations from the lowest ground datum. Include
// the base fill as well as natural relief; model geometry is seated, not scaled.
export const landformElevationScale=3
export const landformBaseHeight=data.vertices.reduce((min,[,,base,height])=>Math.min(min,base+height),Infinity)
const size=12
const priority:Record<DevelopmentRegion,number>={lot:5,road:4,'lot-earth':3,'road-earth':2,berm:2,ditch:2,water:1,natural:0}
type Topology={vertices:number[][];triangles:number[][];regions:DevelopmentRegion[];lotIds:(string|null)[];sourceShades?:number[]}
function spatialIndex(topology:Topology){
 const cells=new Map<string,number[]>()
 topology.triangles.forEach((t,i)=>{
  const p=t.map(j=>topology.vertices[j])
  for(let x=Math.floor(Math.min(...p.map(v=>v[0]))/size);x<=Math.floor(Math.max(...p.map(v=>v[0]))/size);x++)for(let z=Math.floor(Math.min(...p.map(v=>v[1]))/size);z<=Math.floor(Math.max(...p.map(v=>v[1]))/size);z++){
   const key=x+','+z
   const candidates=cells.get(key)
   if(candidates)candidates.push(i)
   else cells.set(key,[i])
  }
 })
 return {topology,cells}
}
const explorationIndex=spatialIndex({...data,regions:data.regions as LandRegion[]})
const regionByTag:Record<string,DevelopmentRegion>={N:'natural',W:'water',L:'lot'}
const sourceShades:Record<string,number>={}
export const developmentTerrainPaint=new Map<number,{region:DevelopmentRegion;color:string}>()
Object.entries(developmentRoads.paint).forEach(([tag,[region,color]],i)=>{
 // These temporary shade values identify source paint before vertex RGB is applied.
 const shade=.5+i*.001
 regionByTag[tag]=region as DevelopmentRegion
 sourceShades[tag]=shade
 developmentTerrainPaint.set(shade,{region:region as DevelopmentRegion,color})
})
let developmentIndex:ReturnType<typeof spatialIndex>|undefined
function developmentLandformIndex(){
 if(developmentIndex)return developmentIndex
 // The bake partitions the same ground. Parent triangles intersecting the
 // source paint boundaries are replaced by their non-overlapping fragments.
 const topology:Topology={vertices:[...data.vertices,...developmentRoads.vertices],triangles:[],regions:[],lotIds:[],sourceShades:[]}
 for(const [i,deltaBase,deltaHeight] of developmentRoads.gradeRestoration){
  const [x,z,base,height]=topology.vertices[i]
  topology.vertices[i]=[x,z,base+deltaBase,height+deltaHeight]
 }
 for(const [i,platform,weight] of developmentRoads.platformWeights){
  const [apronBase,apronHeight]=developmentRoads.platformDatums[platform]
  const [x,z,base,height]=topology.vertices[i]
  topology.vertices[i]=[x,z,base+(apronBase-base)*weight,height+(apronHeight-height)*weight]
 }
 for(const [i,offset] of developmentRoads.marginOffsets){
  const [x,z,base,height]=topology.vertices[i]
  topology.vertices[i]=[x,z,base+offset,height]
 }
 for(const [i,base,height] of developmentRoads.basinDatums){
  const [x,z]=topology.vertices[i]
  topology.vertices[i]=[x,z,base,height]
 }
 data.triangles.forEach((triangle,i)=>{
  const tag=developmentRoads.labels[i]
  if(tag==='-')return
  topology.triangles.push(triangle)
  topology.regions.push(regionByTag[tag])
  topology.lotIds.push(tag==='L'?data.lotIds[i]:null)
  topology.sourceShades?.push(sourceShades[tag]??shades[regionByTag[tag]])
 })
 for(const fragment of developmentRoads.fragments){
  const [a,b,c,tag]=fragment as [number,number,number,string]
  topology.triangles.push([a,b,c])
  topology.regions.push(regionByTag[tag])
  topology.lotIds.push(null)
  topology.sourceShades?.push(sourceShades[tag]??shades[regionByTag[tag]])
 }
 developmentIndex=spatialIndex(topology)
 return developmentIndex
}
const caches=[new Map<number,ReturnType<typeof makeLandform>>(),new Map<number,ReturnType<typeof makeLandform>>()]
export function getSiteLandform(relief:number,development=false){
 const cache=caches[Number(development)]
 let field=cache.get(relief)
 if(!field){field=makeLandform(relief,development?developmentLandformIndex():explorationIndex);cache.set(relief,field)}
 return field
}
function makeLandform(relief:number,{topology,cells}:ReturnType<typeof spatialIndex>){
 const vertices=topology.vertices.map(([x,z,base,height])=>[x,landformBaseHeight+(base+height*relief-landformBaseHeight)*landformElevationScale,z]as V3)
 function surfaceAt(x:number,z:number){
  let hit:{height:number;region:DevelopmentRegion;lotId:string|null;triangle:number;normal:V3}|undefined
  const candidates=cells.get(Math.floor(x/size)+','+Math.floor(z/size))
  if(!candidates)return undefined
  for(const i of candidates){
   const region=topology.regions[i]
   if(hit&&priority[hit.region]>=priority[region])continue
   const triangle=topology.triangles[i]
   const a=vertices[triangle[0]],b=vertices[triangle[1]],c=vertices[triangle[2]]
   const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
   if(Math.abs(det)<1e-12)continue
   const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v
   if(Math.min(u,v,w)<-1e-7)continue
   const dx=((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]))/((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])),dz=((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])),length=Math.hypot(dx,1,dz)
   hit={height:u*a[1]+v*b[1]+w*c[1],region,lotId:topology.lotIds[i],triangle:i,normal:[-dx/length,1/length,-dz/length]}
  }
  return hit
 }
 return{vertices,surfaceAt,heightAt:(x:number,z:number)=>surfaceAt(x,z)?.height??0}
}
const shades:Record<DevelopmentRegion,number>={natural:1,water:.77,road:.94,lot:.91,'road-earth':.8,'lot-earth':.82,berm:.79,ditch:.81}
/** These are material batches of ONE conforming mesh, not layered land surfaces.
 * Every interface uses identical shared vertices and the same height query. */
export function buildLandform(spacing:number,relief:number,development=false){
 const {topology}=development?developmentLandformIndex():explorationIndex
 const field=getSiteLandform(relief,development),grade=new Linework(spacing),roads=new Linework(spacing),earthworks=new Linework(spacing)
 topology.triangles.forEach((t,i)=>{
  const region=topology.regions[i],work=region==='road'||region==='lot'?roads:region.endsWith('earth')||region==='berm'||region==='ditch'?earthworks:grade
  const points=t.map(j=>field.vertices[j]);if((points[1][2]-points[0][2])*(points[2][0]-points[0][0])-(points[1][0]-points[0][0])*(points[2][2]-points[0][2])<0)points.reverse()
  const shade=topology.sourceShades?.[i]??shades[region]
  const layer=work.layers.terrain;for(const p of points){layer.faces.push(...p);layer.faceColors.push(shade,shade,shade)}
 })
 const edges=new Map<string,{a:number;b:number;regions:DevelopmentRegion[]}>()
 topology.triangles.forEach((t,i)=>{for(let j=0;j<3;j++){const a=Math.min(t[j],t[(j+1)%3]),b=Math.max(t[j],t[(j+1)%3]),key=a+','+b;let edge=edges.get(key);if(!edge){edge={a,b,regions:[]};edges.set(key,edge)}edge.regions.push(topology.regions[i])}})
 const persistentLotVertices=new Set<number>()
 if(development)topology.triangles.forEach((triangle,i)=>{if(topology.lotIds[i])triangle.forEach(v=>persistentLotVertices.add(v))})
 for(const edge of edges.values()){
  const top=edge.regions.some(r=>r==='lot'||r==='road'),transition=edge.regions.some(r=>r.endsWith('earth'))
  // A stage road uses the connected native perimeter. The Exploration
  // triangulation still provides its original road and lot edge treatment.
  if(development?(!edge.regions.includes('lot')||!edge.regions.includes('natural')||!persistentLotVertices.has(edge.a)||!persistentLotVertices.has(edge.b)):!(top&&transition))continue
  const a=[...field.vertices[edge.a]]as V3,b=[...field.vertices[edge.b]]as V3;a[1]+=.012;b[1]+=.012;roads.line(a,b,'terrain',false)
 }
 if(development){
  for(const [tag,path] of developmentRoads.outlines as [string,[number,number][]][]){
   const work=tag==='R'||tag==='M'?roads:earthworks
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1], [endX,endZ]=path[i]
    const pieces=Math.max(1,Math.ceil(Math.hypot(endX-x,endZ-z)/.5))
    let previous:V3|undefined
    const start=field.surfaceAt(x,z)
    if(start)previous=[x,start.height+.012,z]
    for(let j=1;j<=pieces;j++){
     const u=x+(endX-x)*j/pieces, v=z+(endZ-z)*j/pieces
     const hit=field.surfaceAt(u,v)
     const point:V3|undefined=hit?[u,hit.height+.012,v]:undefined
     if(point&&previous)work.line(previous,point,'terrain',false)
     previous=point
    }
   }
  }
 }
 return{grade,roads,earthworks}
}
