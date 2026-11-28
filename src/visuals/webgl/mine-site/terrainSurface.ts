import data from './terrainSurface.json'
import {Linework,type V3} from './linework'

export const terrainVertices=data.vertices as V3[]
const vertices=terrainVertices,triangles=data.triangles,size=16,cells=new Map<string,number[]>()
for(let i=0;i<triangles.length;i++){
 const points=triangles[i].map(j=>vertices[j])
 for(let x=Math.floor(Math.min(...points.map(p=>p[0]))/size);x<=Math.floor(Math.max(...points.map(p=>p[0]))/size);x++)for(let z=Math.floor(Math.min(...points.map(p=>p[2]))/size);z<=Math.floor(Math.max(...points.map(p=>p[2]))/size);z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key)!.push(i)}
}
/** Query the exact same TIN triangles that are rendered as the natural terrain. */
export function terrainHeightAt(x:number,z:number,relief=1){
 for(const index of cells.get(Math.floor(x/size)+','+Math.floor(z/size))??[]){
  const [a,b,c]=triangles[index].map(i=>vertices[i]),det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-14)continue
  const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v
  if(Math.min(u,v,w)>=-1e-8)return (u*a[1]+v*b[1]+w*c[1])*relief
 }
 return 0
}
export function buildNaturalTerrain(spacing:number,relief:number){
 const work=new Linework(spacing),layer=work.layers.terrain
 for(const tri of triangles){const points=tri.map(i=>{const p=vertices[i];return[p[0],p[1]*relief,p[2]]as V3}),[a,b,c]=points;if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)points.reverse();for(const p of points){layer.faces.push(...p);layer.faceColors.push(1,1,1)}}
 return work
}
