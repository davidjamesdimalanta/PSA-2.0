import { paintedRanges } from './paletteLinework'
import { productionPartColour } from './productionMaterials'
import { Color, Vector3 } from 'three'
import type { MineSiteConfig } from '../config/validateMineSiteConfig'
import { instanceArtefactSettings } from './artefactSettings'
import { emitDevelopmentVehicle, settleDevelopmentVehicle } from './developmentVehicles'
import { Linework, type V3 } from './linework'
import { productionTargets } from './productionPlacements'
import { westYardPoint } from './productionSupportLayout'
import source from './productionWorkshop.json'

type Feature =
  | { type: 'box'; name: string; bounds: [number,number,number,number,number,number]; tones: string[] }
  | { type: 'shaft'; name: string; axis: [number,number,number,number]; radii: [number,number]; fill: string }
  | { type: 'panel' | 'line'; name: string; points: V3[]; fill: string | null }
type Part = { name: string; features: Feature[] }
type Ground = (x: number, z: number) => number
type Mount = (uvh: V3) => V3
type Settings = Pick<MineSiteConfig, 'objects' | 'artefacts'>

const sources = source as unknown as { workshop: Part[]; stores: Part[] }
const palette = Object.fromEntries(Object.entries({
  muted: '#a6b7c1', recess: '#859aa9', shaded: '#c6d3dc', base: '#dfe7ec',
  lit: '#eff4f6', steel: '#a5b5c1',
}).map(([name, hex]) => [name, new Color(hex)]))
const buffers = ['faces', 'lines', 'dots'] as const
const masterIds = { workshop: '9603:76400', stores: '9603:77192' }
const instances = { workshop: 'I9604:10257;9604:1370', stores: 'I9604:10257;9604:1758' }

/** The native drawing already contains the back, front and underside of each box.
 * Rebuild only its actual perimeter, suppressing coincident edges and cap seams. */
function emitBuilding(work: Linework, kind: keyof typeof masterIds, mount: Mount) {
  const layer = work.layers.structure
  function face(points: V3[], tone: string) {
    const start = layer.faceColors.length
    work.face(points)
    const color = palette[tone]
    for (let i = start; i < layer.faceColors.length; i += 3) color.toArray(layer.faceColors, i)
  }
  function solid(first: V3[], last: V3[], tones: string[], rim = true, angular = true) {
    const a = first.map(mount), b = last.map(mount)
    const normal = new Vector3()
    for (let i = 0; i < a.length; i++) {
      normal.add(new Vector3(...a[i]).cross(new Vector3(...a[(i+1)%a.length])))
    }
    if (normal.dot(new Vector3(...b[0]).sub(new Vector3(...a[0]))) > 0) {
      a.reverse()
      b.reverse()
    }
    face(a, tones[0])
    face([...b].reverse(), tones[2] ?? tones[0])
    const firstRingMidY = a.reduce((sum, p) => sum + p[1], 0) / a.length
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      const highArc = !angular && tones.length === 3 && a[i][1]+a[j][1] > firstRingMidY*2
      face([a[i], b[i], b[j], a[j]], highArc ? tones[1] : angular ? tones[i % 2] ?? tones[0] : tones[0])
      if (angular) work.line(a[i], b[i], 'structure', false)
    }
    if (rim) work.path(a, 'structure', true, false).path(b, 'structure', true, false)
  }
  function block(u: number, v: number, h: number, U: number, V: number, H: number, tones: string[]) {
    const ring = (height: number): V3[] => [[u,v,height], [U,v,height], [U,V,height], [u,V,height]]
    solid(ring(h), ring(H), tones)
  }
  function owned(owner: string, draw: () => void) {
    const starts = buffers.map(key => layer[key].length / 3)
    draw()
    for (const [i, key] of buffers.entries()) {
      const start = starts[i], count = layer[key].length / 3 - start
      if (count) (paintedRanges(work,'structure')[key] ??= []).push({
        hiFiRole: productionPartColour(kind, owner), sourceInstanceId: instances[kind], masterId: masterIds[kind], partId: owner,
        sourcePath: (kind === 'workshop' ? 'Mechanical workshop / ' : 'Dispatch stores / ') + owner,
        start, count,
      })
    }
  }

  const shafts = sources[kind].flatMap(part => part.features).filter(f => f.type === 'shaft')
  for (const part of sources[kind]) owned(part.name, () => {
    const cheeks = part.features.find(f => f.type === 'panel' && f.name === 'Cradle cheeks')
    const seat = (u: number) => {
      // A V-block is tangent to the host barrel on both sides. At a step in
      // the casting use the outer envelope present at this axial station.
      const sections = shafts.filter(f => u >= f.axis[0] && u <= f.axis[1])
      return Math.min(...sections.map(f => {
        const [lo,hi,,axisHeight] = f.axis
        const r = f.radii[0]+(f.radii[1]-f.radii[0])*(u-lo)/(hi-lo)
        return axisHeight-r*Math.hypot(1,.6)
      }))
    }
    for (const f of part.features) {
      if (f.type === 'box') {
        const [u,v,h,U,V,H] = f.bounds
        const top = cheeks && f.name === 'Welded pedestal' ? Math.min(seat(u),seat(U))-.08 : H
        block(u, v, f.name === 'Base shoe' ? .125 : h, U, V, top, f.tones)
      } else if (f.type === 'shaft') {
        const [start,end,v,h] = f.axis
        const ring = (u: number, r: number): V3[] => Array.from({length:24}, (_,i) => {
          const t = 2 * Math.PI * i / 24
          return [u, v + r * Math.cos(t), h + r * Math.sin(t)]
        })
        solid(ring(start,f.radii[0]), ring(end,f.radii[1]), [f.fill,'base','base'], true, false)
      } else if (f.type === 'line') {
        // Hosted surface marks receive a drawing-unit offset perpendicular to their panel.
        const d: V3 = part.name.startsWith('Near gable') ? [.009,0,0]
          : part.name.startsWith('Roof') ? [0,0,.009]
          : part.name.startsWith('Open working bay') ? [0,.009,0] : [0,0,0]
        work.path(f.points.map(([u,v,h]) => mount([u+d[0],v+d[1],h+d[2]])), 'structure', false, false)
      } else if (f.fill && !f.name.endsWith(' / Form')) {
        // The crown owns a complete revolved circle; replace the source's
        // camera-facing silhouette strip with a continuous cylindrical sidewall.
        if (f.name === 'Cradle cheeks') {
          const hi = f.points[0][0], lo = hi-.28
          const v = (f.points[0][1]+f.points[1][1])/2
          const bottom = Math.min(seat(lo),seat(hi))-.08
          const saddle = (u: number): V3[] => [
            [u,v-.41,bottom],[u,v+.41,bottom],[u,v+.41,seat(u)+.41*.6],
            [u,v,seat(u)],[u,v-.41,seat(u)+.41*.6],
          ]
          solid(saddle(lo),saddle(hi),[f.fill])
          continue
        }
        const head = f.name.endsWith(' / Crown')
        const interior = /Coverall leg|torso|Sleeve|Forearm/.test(f.name)
        let d: V3 = [0, 0, -.065]
        if (head) d = [0,0,f.name.startsWith('Face') ? -.22 : f.name.startsWith('Hard hat brim') ? -.035 : -.11]
        else if (interior) d = [0,.11,0]
        else if (f.name === 'West gable infill') d = [.065,0,0]
        else if (f.name === 'Clad gable facade') d = [-.065,0,0]
        else if (f.name === 'Internal lining') d = [0,.065,0]
        else if (f.name === 'Front eave flashing') d = [0,-.035,0]
        else if (/door|louvre/.test(f.name)) d = [.016,0,0]
        const ends = f.points.map(([u,v,h]): V3 => [u+d[0],v+d[1],h+d[2]])
        solid(f.points, ends, [f.fill], true, !head)
      }
    }
  })

  // Both portals carry their roof on rafters. The two vertical hangers link
  // the chain-hoist runway to the roof steel above the transmission stand.
  const workshop = kind === 'workshop'
  const u = workshop ? 2.25 : 22, v = .875
  const count = workshop ? 3 : 2, width = workshop ? 12 : 7
  const depth = workshop ? 4.75 : 4, eave = workshop ? 4.15 : 3.45
  const ridge = v + depth / 2
  for (let bay = 0; bay <= count; bay++) owned('Roof steel / Portal ' + (bay+1), () => {
    const x = u + width*bay/count
    for (const y of [v+.04, v+depth-.10]) {
      const side: V3[] = [[x-.06,y,eave], [x-.06,ridge,eave+.78],
        [x-.06,ridge,eave+.62], [x-.06,y,eave-.16]]
      solid(side, side.map(([a,b,c]) => [a+.12,b,c]), ['muted'])
    }
  })
  if (workshop) owned('Transmission / Suspended runway supports', () => {
    const y = v+3.96, x = u+4
    // Two cross-beams span between the portal frames at the sides of this bay.
    for (const span of [x+.52, x+3.45]) {
      const upper = eave+.78*(v+depth-y)/(depth/2)
      block(span-.06, y-.08, 3.22, span+.06, y+.08, upper, ['muted'])
    }
    const upper = eave+.78*(v+depth-y)/(depth/2)
    block(x, y-.10, upper-.105, x+4, y+.10, upper+.035, ['muted'])
  })
}

export function emitProductionSupport(work: Linework, ground: Ground, anchors: Map<string,V3>, settings?: Settings) {
  for (const kind of ['workshop', 'stores'] as const) {
    const id = kind === 'stores' ? productionTargets.stores : instances.workshop
    const overrides = settings?.objects[id]
    if (overrides?.visible === false) continue
    const u = kind === 'workshop' ? 8.25 : 25.5, v = kind === 'workshop' ? 3.25 : 2.875
    const centre = westYardPoint(u,v), base = ground(centre[0],centre[2])
    const angle = instanceArtefactSettings(settings?.artefacts[masterIds[kind]], overrides).heading * Math.PI/180
    const c = Math.cos(angle), s = Math.sin(angle)
    const mount: Mount = ([x,z,h]) => [
      centre[0]+3*((x-u)*c+(z-v)*s), base+3*h, centre[2]+3*((z-v)*c-(x-u)*s),
    ]
    emitBuilding(work,kind,mount)
    const bay = mount([u,v+(kind === 'workshop' ? 2.375 : 2),2.1])
    anchors.set(id,bay)
    anchors.set(instances[kind],bay)
  }
  const id = productionTargets.haulTruck
  if (settings?.objects[id]?.visible !== false) {
    const origin = westYardPoint(18,13)
    const yaw = -instanceArtefactSettings(settings?.artefacts['9204:8813'],settings?.objects[id]).heading * Math.PI/180
    const mount = settleDevelopmentVehicle('mine-haul-truck', ground, { origin, yaw })
    const truck = emitDevelopmentVehicle(work, 'mine-haul-truck', id, mount)
    anchors.set(id,truck.anchors.cab!)
  }
}
