import { Color } from 'three'
import { Linework, type BatchRange, type V3 } from './linework'
import payload from './developmentProcessingSource.json'

type ProcessingAsset = {
  sourceNodeId: string
  sourceInstanceId: string
  masterId?: string
  groundAnchor: [number, number]
  vertices: V3[]
  parts: {
    id: string
    path: string
    faces: { paint: keyof typeof payload.palette; points: number[] }[]
    edges: number[][]
    details: { name: string; index: number; ink: keyof typeof payload.palette; points: number[]; ribbon?: number[][] }[]
  }[]
  anchors: { body: V3; inlet?: V3; discharge?: V3 }
}

export type DevelopmentProcessingKind = keyof typeof payload.assets
export const developmentProcessingSource = payload.assets as unknown as Record<DevelopmentProcessingKind, ProcessingAsset>
export const developmentProcessingScale = payload.sourceUnitsToStudio

const colors = Object.fromEntries(Object.entries(payload.palette).map(([role, hex]) => [role, new Color(hex)]))

/** Emits complete authored faces in the source U/V/Z frame. The mount maps
 * that frame to Studio X/Z/Y, so each polygon reverses its winding. */
export function emitDevelopmentProcessing(
  work: Linework,
  kind: DevelopmentProcessingKind,
  mount: (point: V3) => V3,
  installation?: {
    instanceId:string
    parts:ProcessingAsset['parts']
    project:(point:V3, path:string, partId:string)=>V3
  },
) {
  const source = developmentProcessingSource[kind]
  const sharedVertices = installation ? undefined : source.vertices.map(mount)
  let vertexAt:(index:number)=>V3
  const { structure } = work.layers
  const ranges = work.ranges.structure

  const record = (primitive: 'faces' | 'lines' | 'dots', start: number, owner: Omit<BatchRange, 'start' | 'count'>) => {
    const count = structure[primitive].length / 3 - start
    if (count) (ranges[primitive] ??= []).push({ ...owner, start, count })
  }

  const strokes = (owner: Omit<BatchRange, 'start' | 'count'>, draw: () => void) => {
    const lineStart = structure.lines.length / 3
    const dotStart = structure.dots.length / 3
    draw()
    record('lines', lineStart, owner)
    record('dots', dotStart, owner)
  }

  const drawFace = (points: number[], role: keyof typeof payload.palette) => {
    const paint = colors[role]
    const colorStart = structure.faceColors.length
    work.face(points.map(vertexAt).reverse())
    for (let i = colorStart; i < structure.faceColors.length; i += 3) {
      structure.faceColors[i] = paint.r
      structure.faceColors[i + 1] = paint.g
      structure.faceColors[i + 2] = paint.b
    }
  }

  for (const part of installation?.parts ?? source.parts) {
    const local=new Map<number,V3>()
    vertexAt=sharedVertices ? index=>sharedVertices[index] : index=>{
      let point=local.get(index)
      if(!point){point=installation!.project(source.vertices[index],part.path,part.id);local.set(index,point)}
      return point
    }
    const owner = {
      sourceInstanceId: installation?.instanceId ?? source.sourceInstanceId,
      masterId: source.masterId,
      partId: part.id,
      sourcePath: part.path,
    }
    const start = structure.faces.length / 3
    for (const face of part.faces) drawFace(face.points, face.paint)
    record('faces', start, owner)

    strokes(owner, () => {
      for (const [a, b] of part.edges) work.line(vertexAt(a), vertexAt(b))
    })
    for (const detail of part.details) {
      const feature = { ...owner, featureId: part.id + '/' + detail.name + '/' + detail.index, hostPartId: part.id }
      if (detail.ribbon) {
        const featureStart = structure.faces.length / 3
        for (const face of detail.ribbon) drawFace(face, detail.ink)
        record('faces', featureStart, feature)
      } else {
        strokes(feature, () => work.path(detail.points.map(vertexAt)))
      }
    }
  }

  const { body, inlet, discharge } = source.anchors
  return { body: mount(body), inlet: inlet && mount(inlet), discharge: discharge && mount(discharge) }
}
