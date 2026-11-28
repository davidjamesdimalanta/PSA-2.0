import facets from './terrainFacetPaint.json'
import {sitePixelScale} from './siteLayout'
import {terrainHeightAt} from './terrainSurface'

type Point=number[]
type Entry={group:number;region:number;points:Point[];bounds:number[]}
const cells=new Map<string,Entry[]>(),step=256
facets.forEach((group,g)=>group.regions.forEach((region,r)=>region.loops.forEach(points=>{
 const bounds=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],entry={group:g,region:r,points,bounds}
 for(let x=Math.floor(bounds[0]/step);x<=Math.floor(bounds[2]/step);x++)for(let y=Math.floor(bounds[1]/step);y<=Math.floor(bounds[3]/step);y++){const key=x+','+y;if(!cells.has(key))cells.set(key,[]);cells.get(key)!.push(entry)}
})))
function winding(x:number,y:number,poly:Point[]){let n=0;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i],cross=(b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]);if(a[1]<=y&&b[1]>y&&cross>0)n++;else if(a[1]>y&&b[1]<=y&&cross<0)n--}return n}
/** Project the physical terrain back into its native drawing coordinates. Color
 * regions stay attached to the land when camera or relief settings change. */
export function sourceFacetIdsAt(x:number,z:number){
 const h=terrainHeightAt(x,z),px=(x-z)*Math.sqrt(3)*sitePixelScale/2+4800,py=(x+z)*sitePixelScale/2-h*sitePixelScale+2050,counts=new Map<string,number>()
 for(const e of cells.get(Math.floor(px/step)+','+Math.floor(py/step))??[]){if(px<e.bounds[0]||px>e.bounds[2]||py<e.bounds[1]||py>e.bounds[3])continue;const key=e.group+','+e.region;counts.set(key,(counts.get(key)??0)+winding(px,py,e.points))}
 return facets.filter((g,i)=>g.regions.some((r,j)=>{const n=counts.get(i+','+j)??0;return r.windingRule==='EVENODD'?Math.abs(n)%2===1:n!==0})).map(g=>g.id)
}
