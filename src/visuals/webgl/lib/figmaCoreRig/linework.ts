import * as THREE from 'three'

export type V3 = [number, number, number]
export type Ink = 'structure' | 'terrain' | 'activity'
export type BatchRange = { sourceInstanceId?:string; masterId?:string; partId:string|null; featureId?:string|null; hostPartId?:string|null; sourcePath?:string; start:number; count:number }
export type StrokeData = { lines: number[]; dots: number[]; faces: number[]; faceColors: number[]; faceNormals: number[] }

/** Shared geometry for filled shells with matching outlines and sampled dots. */
export class Linework {
  readonly layers: Record<Ink, StrokeData> = {
    structure: { lines: [], dots: [], faces: [], faceColors: [], faceNormals: [] }, terrain: { lines: [], dots: [], faces: [], faceColors: [], faceNormals: [] }, activity: { lines: [], dots: [], faces: [], faceColors: [], faceNormals: [] },
  }
  readonly ranges: Record<Ink, Partial<Record<'faces'|'lines'|'dots',BatchRange[]>>> = {structure:{},terrain:{},activity:{}}
  constructor(readonly spacing = 0.75) {}
  face(points: V3[], ink: Ink='structure', shade=1) {
    const clean=points.filter((p,i)=>!i||p.some((n,j)=>Math.abs(n-points[i-1][j])>1e-7))
    if(clean.length>2&&clean[0].every((n,j)=>Math.abs(n-clean[clean.length-1][j])<1e-7))clean.pop()
    if(clean.length<3)return this
    const normal=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3()
    for(let i=0;i<clean.length;i++)normal.add(a.fromArray(clean[i]).cross(b.fromArray(clean[(i+1)%clean.length])))
    const axes=[Math.abs(normal.x),Math.abs(normal.y),Math.abs(normal.z)],drop=axes.indexOf(Math.max(...axes))
    const contour=clean.map(p=>new THREE.Vector2(...p.filter((_,i)=>i!==drop) as [number,number]))
    for(const triangle of THREE.ShapeUtils.triangulateShape(contour,[])) {
      // Earcut works in a dropped-axis plane. Restore the declared 3D face orientation.
      const p=new THREE.Vector3().fromArray(clean[triangle[0]]),q=new THREE.Vector3().fromArray(clean[triangle[1]]),r=new THREE.Vector3().fromArray(clean[triangle[2]])
      if(q.sub(p).cross(r.sub(p)).dot(normal)<0)triangle.reverse()
      for(const index of triangle){this.layers[ink].faces.push(...clean[index]);this.layers[ink].faceColors.push(shade,shade,shade)}
    }
    return this
  }
  line(a: V3, b: V3, ink: Ink = 'structure', dotted = true) {
    const layer = this.layers[ink]
    layer.lines.push(...a, ...b)
    if (dotted) {
      const steps = Math.max(1, Math.ceil(Math.hypot(...a.map((n, i) => n - b[i])) / this.spacing))
      for (let i = 0; i < steps; i++) { const t = i / steps; layer.dots.push(...a.map((n, j) => n + (b[j] - n) * t)) }
    }
    return this
  }
  path(points: V3[], ink: Ink = 'structure', close = false, dotted = true) {
    for (let i = 1; i < points.length; i++) this.line(points[i - 1], points[i], ink, dotted)
    if (close && points.length > 2) this.line(points[points.length - 1], points[0], ink, dotted)
    return this
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, ink: Ink = 'structure') {
    const a: V3[] = [[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]]
    const b = a.map(([u,v,t]) => [u,v+h,t] as V3)
    this.path(a,ink,true); this.path(b,ink,true)
    this.face(a,ink).face([...b].reverse(),ink)
    a.forEach((v,i) => this.line(v,b[i],ink))
    a.forEach((v,i)=>this.face([v,b[i],b[(i+1)%4],a[(i+1)%4]],ink))
    return this
  }
  circle(center: V3, radius: number, plane: 'xz' | 'xy' | 'yz' = 'xz', ink: Ink = 'structure', segments = 20, fillShade?:number) {
    const points: V3[] = []
    for (let i=0; i<segments; i++) {
      const a=i/segments*Math.PI*2, c=Math.cos(a)*radius, s=Math.sin(a)*radius
      points.push([center[0]+(plane==='yz'?0:c),center[1]+(plane==='xz'?0:plane==='xy'?s:c),center[2]+(plane==='xy'?0:s)])
    }
    if(fillShade!==undefined)this.face(points,ink,fillShade)
    return this.path(points,ink,true)
  }
  cylinder(x: number,y: number,z: number,r: number,h: number,ink: Ink='structure') {
    this.circle([x,y,z],r,'xz',ink,20,1);this.circle([x,y+h,z],r,'xz',ink,20)
    const top:V3[]=Array.from({length:20},(_,i)=>{const a=-i/20*Math.PI*2;return [x+Math.cos(a)*r,y+h,z+Math.sin(a)*r]})
    this.face(top,ink)
    for(let i=0;i<20;i++){const a=i/20*Math.PI*2,b=(i+1)/20*Math.PI*2;this.face([[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r],[x+Math.cos(b)*r,y+h,z+Math.sin(b)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r]],ink)}
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;this.line([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r],ink)}
    return this
  }
  surface(a: V3, b: V3, c: V3, step = this.spacing * 1.6, ink: Ink = 'structure') {
    const u = b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i])
    this.face([a,b,b.map((n,i)=>n+v[i]) as V3,c],ink)
    const columns=Math.max(1,Math.ceil(Math.hypot(...u)/step)),rows=Math.max(1,Math.ceil(Math.hypot(...v)/step))
    for(let i=1;i<columns;i++) for(let j=1;j<rows;j++) this.layers[ink].dots.push(...a.map((n,k)=>n+u[k]*i/columns+v[k]*j/rows))
    return this
  }
}

export type InkMaterials = Record<Ink, { line: THREE.LineBasicMaterial; dot: THREE.ShaderMaterial; fill: THREE.MeshLambertMaterial }>
export function addLinework(parent: THREE.Object3D, work: Linework, materials: InkMaterials) {
  for (const ink of Object.keys(work.layers) as Ink[]) {
    const data=work.layers[ink]
    for(const kind of ['faces','lines','dots'] as const) {
      if(!data[kind].length)continue
      const geometry=new THREE.BufferGeometry()
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(data[kind],3))
      if(kind==='faces'){geometry.setAttribute('color',new THREE.Float32BufferAttribute(data.faceColors,3));if(data.faceNormals.length===data.faces.length)geometry.setAttribute('normal',new THREE.Float32BufferAttribute(data.faceNormals,3));else geometry.computeVertexNormals()}
      const object=kind==='faces'?new THREE.Mesh(geometry,materials[ink].fill):kind==='lines'?new THREE.LineSegments(geometry,materials[ink].line):new THREE.Points(geometry,materials[ink].dot)
      object.name=`${ink}/${kind}`;object.userData.ink=ink;object.userData.primitive=kind;object.userData.partRanges=work.ranges[ink][kind]??[]
      parent.add(object)
    }
  }
}
