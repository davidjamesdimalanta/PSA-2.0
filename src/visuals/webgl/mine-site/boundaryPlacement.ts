import data from'./boundarySource.json'
import terrain from'./sourceTerrain.json'
import reconciliations from'./sceneInterfacePlacements.json'
import{sourceToWorld}from'./coordinates'
const sources=data as Record<string,{masterId:string;sourceRootPixel:number[]}>
function inside(x:number,y:number,p:number[][]){let result=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])result=!result}return result}
export function boundaryScenePosition(item:{master:string;x:number;y:number;id?:string}){const source=Object.values(sources).find(s=>s.masterId===item.master);if(!source)return null;const x=item.x+source.sourceRootPixel[0],y=item.y+source.sourceRootPixel[1],pad=terrain.roads.some(r=>r.sourceRole==='lot-hardstand'&&r.paths.some(p=>inside(x,y,p)));const position=sourceToWorld(x,y,pad&&item.id!=='5661:27872'?.06:-.18),correction=item.id?(reconciliations as Record<string,{offset:number[]}>)[item.id]:undefined;return correction?position.map((v,i)=>v+correction.offset[i]) as [number,number,number]:position}
