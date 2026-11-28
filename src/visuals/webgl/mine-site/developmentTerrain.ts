import { siteToWorld } from './siteLayout'
import { Linework, type V3 } from './linework'
import { getSiteLandform } from './siteLandform'
import pit from './developmentPit.json'
import earthworks from './developmentRoads.json'

/** Coordinates measured on the 9600 × 4200 Development drawing, at review scale. */
export const developmentPoint = (x: number, y: number, elevation = 0): V3 =>
  siteToWorld(x * 9600 / 2048, y * 9600 / 2048, elevation)
type HeightAt = (x: number, z: number) => number

const pitRim = pit.rim as V3[]
export const developmentExcavatorDatum = pit.excavator as V3
const basinRim = earthworks.basinRim.map(([x, z]): V3 => [x, 0, z])
const cross = (a:V3,b:V3,p:V3) => (b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0])
function winding(poly: V3[]) {
  return Math.sign(poly.reduce((sum, a, i) => { const b=poly[(i+1)%poly.length];return sum+a[0]*b[2]-a[2]*b[0] },0))
}
const inside = (poly: V3[], p: V3) => poly.every((a,i)=>cross(a,poly[(i+1)%poly.length],p)*winding(poly)>=-1e-7)

/** Subtract a convex opening from existing surface triangles, preserving their
 * interpolated boundary elevations and avoiding a second surface over the cut. */
function cut(work: Linework, rim: V3[]) {
  const sign=winding(rim)
  const xs=rim.map(p=>p[0]),zs=rim.map(p=>p[2])
  const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs)
  const overlaps=(points: V3[])=>!(points.every(p=>p[0]<minX)||points.every(p=>p[0]>maxX)||points.every(p=>p[2]<minZ)||points.every(p=>p[2]>maxZ))
  for (const layer of Object.values(work.layers)) {
    const faces:number[]=[], colors:number[]=[]
    for(let i=0;i<layer.faces.length;i+=9){
      let remaining=[0,3,6].map(j=>layer.faces.slice(i+j,i+j+3) as V3)
      const color=layer.faceColors.slice(i,i+3)
      const emit=(points:V3[])=>{for(let k=1;k+1<points.length;k++){faces.push(...points[0],...points[k],...points[k+1]);colors.push(...color,...color,...color)}}
      if(!overlaps(remaining)){emit(remaining);continue}
      for(let j=0;j<rim.length&&remaining.length>=3;j++){
        const a=rim[j],b=rim[(j+1)%rim.length],inward:V3[]=[],outward:V3[]=[]
        for(let k=0;k<remaining.length;k++){
          const p=remaining[k],q=remaining[(k+1)%remaining.length]
          const u=cross(a,b,p)*sign,v=cross(a,b,q)*sign
          ;(u>=0?inward:outward).push(p)
          if((u>=0)!==(v>=0)){
            const t=u/(u-v),m=p.map((x,index)=>x+(q[index]-x)*t) as V3
            inward.push(m);outward.push(m)
          }
        }
        emit(outward);remaining=inward
      }
    }
    layer.faces=faces;layer.faceColors=colors;layer.faceNormals=[]
    for(const [key,stride] of [['lines',6],['dots',3]] as const){
      const result:number[]=[]
      for(let i=0;i<layer[key].length;i+=stride){
        const p=layer[key].slice(i,i+stride),mid:V3=stride===3?p as V3:[(p[0]+p[3])/2,(p[1]+p[4])/2,(p[2]+p[5])/2]
        if(!overlaps([mid])||!inside(rim,mid))result.push(...p)
      }
      layer[key]=result
    }
  }
}

export function buildDevelopmentEarthworks(spacing:number,base:ReturnType<typeof getSiteLandform>,surface: Linework[]) {
  const work=new Linework(spacing),grade=base.heightAt
  for(const batch of surface)cut(batch,pitRim)
  const [mouthX,,mouthZ]=pit.mouth
  const datum=grade(mouthX,mouthZ)
  const lift=([x,height,z]:V3,rim:number):V3=>[x,rim?grade(x,z):datum+height,z]
  const pitTriangles=pit.triangles as [V3[],number[],number][]
  const pitLayer=work.layers.terrain
  for(const [vertices, rimFlags, shade] of pitTriangles){
    // The source footprint is already triangulated. Both drawing and the
    // bearing query consume these exact, seated physical triangles.
    vertices.forEach((vertex,i)=>{
      pitLayer.faces.push(...lift(vertex,rimFlags[i]))
      pitLayer.faceColors.push(shade,shade,shade)
    })
  }
  for(const [vertices,rimFlags] of pit.walls as [V3[],number[]][]){
    work.face(vertices.map((vertex,i)=>lift(vertex,rimFlags[i])),'terrain',.80)
  }
  for(const [a,b,aRim,bRim] of pit.outlines as [V3,V3,number,number][]){
    work.line(lift(a,aRim),lift(b,bRim),'terrain',false)
  }
  const floorHeight=datum+developmentExcavatorDatum[1]
  const rampTruck=lift(pit.truck as V3,0)
  const rampDirection=pit.upslopeYaw
  const cutFaces=work.layers.terrain.faces
  const cell=6
  const facesByCell=new Map<string,number[]>()
  for(let i=0;i<cutFaces.length;i+=9){
    const xs=[cutFaces[i],cutFaces[i+3],cutFaces[i+6]]
    const zs=[cutFaces[i+2],cutFaces[i+5],cutFaces[i+8]]
    for(let x=Math.floor((Math.min(...xs)-1e-5)/cell);x<=Math.floor((Math.max(...xs)+1e-5)/cell);x++){
      for(let z=Math.floor((Math.min(...zs)-1e-5)/cell);z<=Math.floor((Math.max(...zs)+1e-5)/cell);z++){
        const key=x+'/'+z
        const faces=facesByCell.get(key)??[]
        faces.push(i)
        facesByCell.set(key,faces)
      }
    }
  }
  // Use the rendered pit triangles within the opening and the joined
  // road, pad and basin surface everywhere else.
  const heightAt:HeightAt=(x,z)=>{
    if(!inside(pitRim,[x,0,z]))return grade(x,z)
    let height=-Infinity
    for(const i of facesByCell.get(Math.floor(x/cell)+'/'+Math.floor(z/cell))??[]){
      const ax=cutFaces[i],ay=cutFaces[i+1],az=cutFaces[i+2]
      const bx=cutFaces[i+3],by=cutFaces[i+4],bz=cutFaces[i+5]
      const cx=cutFaces[i+6],cy=cutFaces[i+7],cz=cutFaces[i+8]
      const determinant=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
      if(Math.abs(determinant)<1e-8)continue
      const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/determinant
      const v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/determinant
      const w=1-u-v
      if(Math.min(u,v,w)>=-1e-6)height=Math.max(height,u*ay+v*by+w*cy)
    }
    return Number.isFinite(height)?height:grade(x,z)
  }
  return {work, floorHeight, rampTruck, rampDirection, heightAt}
}
export const inDevelopmentCut=(x:number,z:number)=>inside(pitRim,[x,0,z])||inside(basinRim,[x,0,z])
