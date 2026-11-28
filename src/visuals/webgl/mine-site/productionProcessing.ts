import { productionPartColour } from './productionMaterials'
import { Color, Group, Vector3 } from 'three'
import { addLinework, Linework, type InkMaterials, type V3 } from './linework'
import type { Model } from './models'

// Illustrative trunnion-supported horizontal mill. The shell, tapered heads,
// open trunnions, bearings and parallel drive follow the Select mill assembly.
// The sizing fits PSA's plant apron; see docs/production-mine-site.md.
const millId = 'production-grinding-mill'
const millAxis = { y: 5.625, z: -.75 }
const paint = {
  concrete: '#ccd7df', shell: '#dce5eb', head: '#b8cad4',
  steel: '#91a6b5', bearing: '#758a98', guard: '#9aaebd',
}

type Profile = [x: number, radius: number]

/** In a section normal to +X the vertices wind from +Y toward +Z.
 * Joining successive sections retains the bore, including reverse views. */
function ring([x, radius]: Profile, y: number, z: number, flatBottom?: number): V3[] {
  return Array.from({ length: 24 }, (_, i) => {
    const angle = Math.PI * i / 12
    return [x, Math.max(flatBottom ?? -Infinity, y + radius * Math.cos(angle)), z + radius * Math.sin(angle)]
  })
}

function skin(work: Linework, first: V3[], last: V3[], inward = false) {
  for (let i = 0; i < first.length; i++) {
    const j = (i + 1) % first.length
    const quad = [first[i], first[j], last[j], last[i]]
    work.face(inward ? quad.reverse() : quad)
  }
}

function tube(work: Linework, stations: Profile[], bore: number | Profile[], y = millAxis.y, z = millAxis.z, flatBottom?: number) {
  const outer = stations.map(p => ring(p, y, z, flatBottom))
  const innerProfile = typeof bore === 'number' ? [[stations[0][0], bore], [stations.at(-1)![0], bore]] as Profile[] : bore
  const inner = innerProfile.map(p => ring(p, y, z))
  for (let i = 1; i < outer.length; i++) skin(work, outer[i-1], outer[i])
  for (let i = 1; i < inner.length; i++) skin(work, inner[i-1], inner[i], true)
  skin(work, outer[0], inner[0], true)
  skin(work, outer.at(-1)!, inner.at(-1)!)
  for (const edge of [...outer, inner[0], inner.at(-1)!]) work.path(edge, 'structure', true, false)
}

function axle(work: Linework, x1: number, x2: number, y: number, z: number, radius: number) {
  const left = ring([x1, radius], y, z), right = ring([x2, radius], y, z)
  skin(work, left, right)
  work.face([...left].reverse()).face(right)
  work.path(left, 'structure', true, false).path(right, 'structure', true, false)
}

function colourFaces(work: Linework, color: string, from = 0) {
  const rgb = new Color(color), { faces, faceColors } = work.layers.structure
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  const light = new Vector3(-.45,.85,.3).normalize()
  // Source fills carry a restrained facet value even in the unlit drawing
  // preset. The same value distinguishes the underside and the bore interior.
  for (let i = from; i < faceColors.length; i += 9) {
    a.fromArray(faces,i)
    b.fromArray(faces,i+3).sub(a)
    c.fromArray(faces,i+6).sub(a)
    const intensity = .86 + .14 * b.cross(c).normalize().dot(light)
    for (let n=i; n<i+9; n+=3) {
      faceColors[n] = rgb.r * intensity
      faceColors[n+1] = rgb.g * intensity
      faceColors[n+2] = rgb.b * intensity
    }
  }
}

export function createProductionGrindingMill(materials: InkMaterials, spacing: number): Model {
  const root = new Group()
  root.name = millId
  root.userData.masterId = millId
  const assembly = (name: string) => {
    const group = new Group()
    group.name = millId + '/' + name
    group.userData.assemblyId = group.name
    root.add(group)
    return group
  }
  const base = assembly('foundations'), rotating = assembly('rotating-mill'), drive = assembly('parallel-drive')
  const part = (parent: Group, name: string, color: string, build: (work: Linework) => void) => {
    const group = new Group(), work = new Linework(spacing)
    group.name = parent.name + '/' + name
    group.userData.partId = group.name
    group.userData.hiFiRole = productionPartColour(millId, name)
    build(work)
    colourFaces(work, color)
    addLinework(group, work, materials)
    for (const primitive of group.children) {
      const { primitive: kind } = primitive.userData as { primitive: 'faces' | 'lines' | 'dots' }
      primitive.userData.partId = group.name
      primitive.userData.partRanges = [{
        masterId: millId, partId: group.name, sourcePath: group.name,
        start: 0, count: work.layers.structure[kind].length / 3,
      }]
    }
    parent.add(group)
  }

  part(base, 'concrete-slab', paint.concrete, w => w.box(-10.5, 0, -5.25, 21, .375, 10.5))
  for (const [end, x] of [['feed', 8.25], ['discharge', -8.25]] as const) {
    part(base, end + '-bearing-plinth', paint.concrete, w => w.box(x-1.125, .375, -2.625, 2.25, 4.125, 3.75))
    part(base, end + '-bearing-housing', paint.bearing, w => tube(w, [[x-.75, 1.5], [x+.75, 1.5]], .875, millAxis.y, millAxis.z, 4.5))
  }

  // The heads expand from the journal bore to the shell cavity. Each cast head,
  // journal and shell keeps its own closed material volume and native owner.
  part(rotating, 'steel-drum-shell', paint.shell, w => tube(w, [[-5.625,3.75],[5.625,3.75]],3.5))
  for (const [end,sign] of [['feed',1],['discharge',-1]] as const) {
    const profile = (entries: Profile[]): Profile[] => entries.map(([x,r]): Profile => [sign*x,r]).sort((a,b) => a[0]-b[0])
    part(rotating, end+'-cast-head', paint.head, w => tube(w,
      profile([[5.625,3.75],[7.125,.875]]), profile([[5.625,3.5],[7.125,.625]])))
    part(rotating, end+'-hollow-trunnion', paint.steel, w => tube(w, profile([[7.125,.875],[10.5,.875]]), .625))
  }
  for (const x of [-4.875, -.375]) {
    part(rotating, x < -1 ? 'feed-shell-flange' : 'centre-shell-flange', paint.steel,
      w => tube(w, [[x,3.875],[x+.25,3.875]],3.75))
  }
  part(rotating, 'girth-gear-guard', paint.guard, w => tube(w, [[3.125,4.25],[4.125,4.25]],3.75))

  // Offset the motor axis to meet the guarded pinion at the girth gear.
  const driveY = 3.625, driveZ = 3.75
  part(drive, 'motor-concrete-plinth', paint.concrete, w => w.box(-.375,.375,2.375,5,1.875,2.75))
  for (const [i,x] of [.125,1.125].entries()) {
    part(drive, 'motor-mounting-foot-'+(i+1), paint.steel, w => w.box(x,2.25,driveZ-.875,.25,.625,1.75))
  }
  part(drive, 'motor-housing', paint.steel, w => axle(w,-.375,1.875,driveY,driveZ,1.125))
  for (const [i,x] of [-.125,.375,.875,1.375].entries()) {
    part(drive, 'motor-cooling-fin-'+(i+1), paint.steel, w => tube(w, [[x,1.25],[x+.125,1.25]],1.125,driveY,driveZ))
  }
  part(drive, 'motor-coupling', paint.bearing, w => axle(w,1.875,2.375,driveY,driveZ,.375))
  part(drive, 'pinion-gearcase', paint.head, w => w.box(2.375,2.25,2.625,2.25,2.25,2.25))
  return { root, animate() {} }
}

type Mount = (point: V3) => V3

/** Cladding belongs to the existing portal frames, in their U/V/elevation
 * coordinates. The east-end transfer opening, open service bays, and access to
 * the original platform stair remain clear. The roof is already in the master. */
export function emitProductionProcessing(work: Linework, mount: Mount) {
  const panel = (id: string, min: V3, max: V3, color = paint.shell, host = '9204:12012') => {
    const layer = work.layers.structure
    const before = { faces: layer.faces.length, lines: layer.lines.length, dots: layer.dots.length }
    const [u,v,h] = min, [U,V,H] = max
    const bottom = [[u,v,h],[U,v,h],[U,V,h],[u,V,h]].map(p => mount(p as V3))
    const top = [[u,v,H],[U,v,H],[U,V,H],[u,V,H]].map(p => mount(p as V3))
    work.face(bottom).face([...top].reverse())
    for (let i=0;i<4;i++) {
      const j=(i+1)%4
      work.face([bottom[i],top[i],top[j],bottom[j]])
      work.line(bottom[i],top[i],'structure',false)
    }
    work.path(bottom,'structure',true,false).path(top,'structure',true,false)
    colourFaces(work, color, before.faces)
    for (const primitive of ['faces','lines','dots'] as const) {
      const start = before[primitive]/3, count = layer[primitive].length/3-start
      if (count) (work.ranges.structure[primitive] ??= []).push({
        sourceInstanceId: 'production-mill-hall', masterId: 'production-mill-hall-cladding',
        partId: id, hostPartId: host, sourcePath: 'Operating mill hall / '+id, start, count,
      })
    }
  }
  panel('near-eave-sill', [.5,8.75,3.75], [12.5,8.875,4.375])
  panel('near-eave-header', [.5,8.75,5.125], [12.5,8.875,5.5])
  // Glazing is recessed into a real opening bounded by the sill, header and
  // bay jambs. End jambs are half width at the portal-frame limits.
  for (let bay=0; bay<=6; bay++) {
    const u = .5 + 2*bay
    panel('clerestory-jamb-'+(bay+1), [Math.max(.5,u-.125),8.75,4.375], [Math.min(12.5,u+.125),8.875,5.125])
    if (bay<6) panel('clerestory-glass-'+(bay+1), [u+.125,8.75,4.375], [u+1.875,8.8125,5.125], '#88a6b8', 'near-eave-sill')
  }
  panel('far-wall-cladding', [.5,.375,.25], [12.5,.5,5.5])
  panel('east-transfer-lintel', [12.5,.5,3.75], [12.625,8.75,5.5])
  panel('east-end-infill', [12.5,4.75,.25], [12.625,8.75,3.75])
  return { body: mount([6.5,8.875,4.75]) }
}
