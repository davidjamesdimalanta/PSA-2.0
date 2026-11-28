import type{V3}from'./linework'
export type XZ=readonly[number,number]
const boundsCache=new WeakMap<readonly XZ[],{minX:number;maxX:number;minZ:number;maxZ:number}>()
/** Retain the outside of an actual convex receiving column. Optional bottom
 * limits a blind notch, retaining the supporting material below its seat. */
export function outsideReceivingColumn(polygon:V3[],footprint:readonly XZ[],minimumY?:number):V3[][]{
 if(footprint.length<3)return[polygon]
 if(minimumY!==undefined&&polygon.every(p=>p[1]<=minimumY))return[polygon]
 let bounds=boundsCache.get(footprint);if(!bounds){bounds={minX:Math.min(...footprint.map(p=>p[0])),maxX:Math.max(...footprint.map(p=>p[0])),minZ:Math.min(...footprint.map(p=>p[1])),maxZ:Math.max(...footprint.map(p=>p[1]))};boundsCache.set(footprint,bounds)}
 if(polygon.every(p=>p[0]<=bounds!.minX)||polygon.every(p=>p[0]>=bounds!.maxX)||polygon.every(p=>p[2]<=bounds!.minZ)||polygon.every(p=>p[2]>=bounds!.maxZ))return[polygon]
 const clip=(points:V3[],distance:(p:V3)=>number,inside:boolean)=>{const out:V3[]=[];if(!points.length)return out;let a=points.at(-1)!,da=distance(a);for(const b of points){const db=distance(b),ia=inside?da>=0:da<=0,ib=inside?db>=0:db<=0;if(ia!==ib){const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t)as V3)}if(ib)out.push(b);a=b;da=db}return out}
 const planes:((p:V3)=>number)[]=[]
 if(minimumY!==undefined)planes.push(p=>p[1]-minimumY)
 for(let i=0;i<footprint.length;i++){const a=footprint[i],b=footprint[(i+1)%footprint.length];planes.push(p=>(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]))}
 const pieces:V3[][]=[];let remaining=polygon
 for(const plane of planes){const outside=clip(remaining,plane,false);if(outside.length>=3)pieces.push(outside);remaining=clip(remaining,plane,true);if(remaining.length<3)break}
 return pieces
}
/** Monotone convex section hull and a real parallel-edge receiving allowance. */
export function convexSection(points:readonly XZ[],allowance=0):[number,number][]{
 const p=[...new Map(points.map(p=>[p.join(','),[p[0],p[1]]as[number,number]])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return[]
 const cross=(a:XZ,b:XZ,c:XZ)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),lo:typeof p=[],hi:typeof p=[]
 for(const v of p){while(lo.length>1&&cross(lo.at(-2)!,lo.at(-1)!,v)<=1e-14)lo.pop();lo.push(v)}
 for(const v of [...p].reverse()){while(hi.length>1&&cross(hi.at(-2)!,hi.at(-1)!,v)<=1e-14)hi.pop();hi.push(v)}
 const hull=[...lo.slice(0,-1),...hi.slice(0,-1)];if(!allowance||hull.length<3)return hull
 const outward=(a:XZ,b:XZ)=>{const x=b[0]-a[0],z=b[1]-a[1],length=Math.hypot(x,z);return[z/length,-x/length]as[number,number]}
 return hull.map((v,i)=>{const a=outward(hull[(i+hull.length-1)%hull.length],v),b=outward(v,hull[(i+1)%hull.length]),denominator=1+a[0]*b[0]+a[1]*b[1];if(denominator<1e-8)throw new Error('Degenerate receiving-section corner');return[v[0]+(a[0]+b[0])*allowance/denominator,v[1]+(a[1]+b[1])*allowance/denominator]})
}
/** Keep only the visible source stroke outside the same finite receiving cut. */
export function outsideReceivingSegment(a:V3,b:V3,footprint:readonly XZ[]):[V3,V3][]{
 if(footprint.length<3)return[[a,b]]
 let lo=0,hi=1
 for(let i=0;i<footprint.length;i++){const p=footprint[i],q=footprint[(i+1)%footprint.length],d=(v:V3)=>(q[0]-p[0])*(v[2]-p[1])-(q[1]-p[1])*(v[0]-p[0]),da=d(a),delta=d(b)-da;if(Math.abs(delta)<1e-15){if(da<0)return[[a,b]];continue}const t=-da/delta;if(delta>0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>=hi)return[[a,b]]}
 const at=(t:number)=>a.map((v,k)=>v+(b[k]-v)*t)as V3,result:[V3,V3][]=[];if(lo>1e-12)result.push([a,at(lo)]);if(hi<1-1e-12)result.push([at(hi),b]);return result
}
