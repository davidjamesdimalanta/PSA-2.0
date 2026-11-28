import * as THREE from 'three'

export function clearSegment(a:THREE.Vector3,b:THREE.Vector3,obstacles:THREE.Box2[]){
  const samples=Math.max(1,Math.ceil(a.distanceTo(b)/.25)),p=new THREE.Vector2()
  for(let i=0;i<=samples;i++){
    p.set(a.x+(b.x-a.x)*i/samples,a.z+(b.z-a.z)*i/samples)
    if(obstacles.some(box=>box.containsPoint(p)))return false
  }
  return true
}
export function nearestClearPoint(point:THREE.Vector3,obstacles:THREE.Box2[],radius=6){
  if(clearSegment(point,point,obstacles))return point
  let best:THREE.Vector3|undefined,distance=Infinity
  for(let x=-radius*2;x<=radius*2;x++)for(let z=-radius*2;z<=radius*2;z++){
    const candidate=new THREE.Vector3(Math.round(point.x*2)/2+x*.5,point.y,Math.round(point.z*2)/2+z*.5),d=candidate.distanceToSquared(point)
    if(d<distance&&clearSegment(candidate,candidate,obstacles)){best=candidate;distance=d}
  }
  // Combined source-derived vehicle/building footprints can cover the old
  // local search. Expand the junction search without reducing clearance.
  if(!best&&radius<96)return nearestClearPoint(point,obstacles,radius*2)
  if(!best)throw new Error(`No clear road junction within ${radius} illustration units`)
  return best
}
/** Local half-metre detours keep the rendered pavement and truck path together. */
export function detourSegment(a:THREE.Vector3,b:THREE.Vector3,obstacles:THREE.Box2[],margin=8):THREE.Vector3[]{
  if(clearSegment(a,b,obstacles))return [a,b]
  const step=.5,minX=Math.floor((Math.min(a.x,b.x)-margin)/step),maxX=Math.ceil((Math.max(a.x,b.x)+margin)/step)
  const minZ=Math.floor((Math.min(a.z,b.z)-margin)/step),maxZ=Math.ceil((Math.max(a.z,b.z)+margin)/step)
  const key=(x:number,z:number)=>`${x},${z}`,point=(k:string)=>{const [x,z]=k.split(',').map(Number);return new THREE.Vector3(x*step,a.y,z*step)}
  // Fractional bay endpoints can be clear while their nearest grid cell lies
  // inside an obstacle. Connect each endpoint to an actually reachable cell.
  const endpoint=(p:THREE.Vector3)=>{
    let selected:string|undefined,distance=Infinity
    for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){
      const candidate=key(Math.round(p.x/step)+dx,Math.round(p.z/step)+dz),q=point(candidate),d=q.distanceToSquared(p)
      if(d<distance&&clearSegment(p,q,obstacles)){selected=candidate;distance=d}
    }
    if(!selected)throw new Error('No reachable road grid cell at bay endpoint')
    return selected
  }
  const start=endpoint(a),end=endpoint(b)
  const closed=new Set<string>(),g=new Map([[start,0]]),previous=new Map<string,string>()
  // Match Set insertion order for equal scores, including when an existing
  // candidate receives a lower cost, while avoiding a full scan each step.
  const heap:{key:string;score:number;order:number}[]=[], indices=new Map<string,number>()
  let order=0
  const less=(a:number,b:number)=>heap[a].score<heap[b].score||(heap[a].score===heap[b].score&&heap[a].order<heap[b].order)
  const swap=(a:number,b:number)=>{[heap[a],heap[b]]=[heap[b],heap[a]];indices.set(heap[a].key,a);indices.set(heap[b].key,b)}
  const offer=(k:string,score:number)=>{
    let i=indices.get(k)
    if(i===undefined){i=heap.length;heap.push({key:k,score,order:order++});indices.set(k,i)}
    else heap[i].score=score
    while(i>0){const parent=Math.floor((i-1)/2);if(!less(i,parent))break;swap(i,parent);i=parent}
  }
  const take=()=>{
    const first=heap[0],last=heap.pop()!;indices.delete(first.key)
    if(heap.length){heap[0]=last;indices.set(last.key,0);let i=0
      for(;;){const left=i*2+1,right=left+1;let best=i;if(left<heap.length&&less(left,best))best=left;if(right<heap.length&&less(right,best))best=right;if(best===i)break;swap(i,best);i=best}}
    return first.key
  }
  offer(start,point(start).distanceTo(b))
  let found=false
  while(heap.length){
    const current=take()
    if(current===end){found=true;break}
    closed.add(current)
    const [x,z]=current.split(',').map(Number),p=point(current)
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      if(!dx&&!dz||x+dx<minX||x+dx>maxX||z+dz<minZ||z+dz>maxZ)continue
      const next=key(x+dx,z+dz),q=point(next)
      if(closed.has(next)||!clearSegment(p,q,obstacles))continue
      const cost=g.get(current)!+p.distanceTo(q)
      if(cost<(g.get(next)??Infinity)){g.set(next,cost);previous.set(next,current);offer(next,cost+q.distanceTo(b))}
    }
  }
  // Source-derived building envelopes can close an old short aisle. Search
  // farther around the real footprint while preserving every clearance buffer.
  if(!found&&margin<64)return detourSegment(a,b,obstacles,margin*2)
  if(!found)throw new Error(`No clear driveable connection: ${a.toArray()} to ${b.toArray()}; visited ${closed.size} cells`)
  const path=[b.clone()];let current=end
  while(current!==start){path.unshift(point(current));current=previous.get(current)!}
  path.unshift(point(start));path.unshift(a.clone())
  const simplified=[path[0]];let index=0
  while(index<path.length-1){let far=path.length-1;while(far>index+1&&!clearSegment(path[index],path[far],obstacles))far--;simplified.push(path[far]);index=far}
  return simplified
}
