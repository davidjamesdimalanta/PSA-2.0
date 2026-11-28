import * as THREE from 'three'
import partData from './servicesParts.json'
import data from './servicesSource.json'
import terrain from './sourceTerrain.json'
import {sourceToWorld} from './coordinates'
const sources=data as Record<string,{masterId:string;sourceRootPixel:number[]}>
function inside(x:number,y:number,p:number[][]){let result=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])result=!result}return result}
/** Exact source projection root. Ground datum changes move along the projection
 * depth ray through sourceToWorld; source image XY stays fixed. */
export function servicesScenePosition(item:{master:string;x:number;y:number}){const source=Object.values(sources).find(s=>s.masterId===item.master);if(!source)return null;const x=item.x+source.sourceRootPixel[0],y=item.y+source.sourceRootPixel[1];let onPad=terrain.roads.some(r=>r.sourceRole==='lot-hardstand'&&r.paths.some(p=>inside(x,y,p)))
 if(item.master==='5550:7484'){const ps=partData.assets.bore.find(p=>p.id==='bore/apron')!.positions,us=ps.map(p=>p[0]),vs=ps.map(p=>p[1]),corners=[Math.min(...us),Math.max(...us)].flatMap(u=>[Math.min(...vs),Math.max(...vs)].map(v=>[x+52.225*(u-v),y+30.1521*(u+v)]));onPad=terrain.roads.some(r=>r.sourceRole==='lot-hardstand'&&r.paths.some(p=>corners.every(([cx,cy])=>inside(cx,cy,p))))}
 return sourceToWorld(x,y,onPad?.06:-.18)}

const sourceByMaster=new Map(Object.entries(data).map(([kind,s])=>[s.masterId,{kind,center:s.center}]))
export const isServicesMaster=(master:string)=>sourceByMaster.has(master)
const localEnvelopes=new Map<string,THREE.Box3>()
export function servicesSceneEnvelope(item:{master:string;x:number;y:number},heading=0){const source=sourceByMaster.get(item.master);if(!source)throw new Error(`Unknown services master ${item.master}`);let box=localEnvelopes.get(item.master);if(!box){box=new THREE.Box3();for(const part of (partData.assets as unknown as Record<string,{positions:number[][]}[]>)[source.kind])for(const p of part.positions)box.expandByPoint(new THREE.Vector3(2*(p[0]-source.center[0]),2*p[2],2*(p[1]-source.center[1])));localEnvelopes.set(item.master,box)}return box.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...servicesScenePosition(item)!),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),THREE.MathUtils.degToRad(heading)),new THREE.Vector3(1,1,1)))}
