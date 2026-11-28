import * as THREE from 'three'
import type {V3} from './linework'
/** Source-selected diagonal spacing, reconstructed as finite connected pickets.
 * Depth displacements follow the source projection's null ray [1,1,1]. */
export function sourceWeave(world:V3[],point:(p:V3)=>V3) {
 const axis=Math.abs(world[1][0]-world[0][0])>1e-7?0:1,edges:{a:number;b:number;points:THREE.Vector3[]}[]=[],ends:{p:V3;edge:number;end:number;vertex:number}[]=[],amplitude=.0105
 const vertices=new Map<string,number>(),vertex=(p:V3)=>{const key=p.map(n=>n.toFixed(6)).join(',');if(!vertices.has(key))vertices.set(key,vertices.size);return vertices.get(key)!}
 const lines=Array.from({length:world.length/2},(_,i)=>[world[i*2],world[i*2+1]])
 for(let i=0;i<lines.length;i++){
  const [a,b]=lines[i],knots:{t:number;lift:number}[]=[{t:0,lift:0},{t:1,lift:0}]
  for(let j=0;j<lines.length;j++)if(i!==j){const [c,d]=lines[j],dx=b[axis]-a[axis],dy=b[2]-a[2],ex=d[axis]-c[axis],ey=d[2]-c[2],den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const cx=c[axis]-a[axis],cy=c[2]-a[2],t=(cx*ey-cy*ex)/den,u=(cx*dy-cy*dx)/den;if(t>.00001&&t<.99999&&u>.00001&&u<.99999){const h=a[2]+dy*t,row=Math.round(h/.1875),sign=(dy>0?1:-1)*(row%2?1:-1);knots.push({t,lift:sign*amplitude})}}
  knots.sort((a,b)=>a.t-b.t);const unique=knots.filter((k,j)=>!j||k.t-knots[j-1].t>1e-6),samples:THREE.Vector3[]=[]
  for(let j=1;j<unique.length;j++){const p=unique[j-1],q=unique[j];for(let k=0;k<4;k++){const t=p.t+(q.t-p.t)*k/4,blend=(1-Math.cos(Math.PI*k/4))/2,lift=p.lift+(q.lift-p.lift)*blend,v=a.map((n,c)=>n+(b[c]-n)*t+(c===1-axis?lift:0)) as V3;samples.push(new THREE.Vector3(...point(v)))}}
  samples.push(new THREE.Vector3(...point(b)));const ai=vertex(a),bi=vertex(b);ends.push({p:a,edge:i,end:0,vertex:ai},{p:b,edge:i,end:1,vertex:bi});edges.push({a:ai,b:bi,points:samples})
 }
 // Pair matching edge ends into knuckled returns. Ends cut at terminal posts remain open-ended wire ends.
 for(const level of [.07,.68]){const ids=ends.map((e,i)=>({e,i})).filter(({e})=>Math.abs(e.p[2]-level)<1e-6).sort((a,b)=>a.e.p[axis]-b.e.p[axis]);for(let k=1;k<ids.length;k+=2){const a=ids[k-1],b=ids[k],p=new THREE.Vector3(...point(a.e.p)),q=new THREE.Vector3(...point(b.e.p)),up=new THREE.Vector3(0,level>.3?.035:-.035,0),curve=new THREE.CubicBezierCurve3(p,p.clone().add(up),q.clone().add(up),q);edges.push({a:a.e.vertex,b:b.e.vertex,points:curve.getPoints(8)})}}
 const adjacency=new Map<number,number[]>();edges.forEach((e,i)=>{for(const n of[e.a,e.b])adjacency.set(n,[...(adjacency.get(n)??[]),i])});const used=new Set<number>(),paths:{points:THREE.Vector3[];closed:boolean}[]=[]
 for(let seed=0;seed<edges.length;seed++)if(!used.has(seed)){
  let start=edges[seed].a;const component=new Set<number>(),todo=[start];while(todo.length){const n=todo.pop()!;if(component.has(n))continue;component.add(n);for(const ei of adjacency.get(n)??[]){const e=edges[ei];todo.push(e.a===n?e.b:e.a)}}
  start=[...component].find(n=>(adjacency.get(n)?.length??0)===1)??start;let node=start;const points:THREE.Vector3[]=[]
  while(true){const ei=adjacency.get(node)?.find(i=>!used.has(i));if(ei===undefined)break;used.add(ei);const e=edges[ei],p=e.a===node?e.points:[...e.points].reverse();points.push(...(points.length?p.slice(1):p));node=e.a===node?e.b:e.a}
  const closed=node===start;if(closed)points.pop();paths.push({points,closed})
 }
 return paths
}
