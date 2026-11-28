import { productionPartColour } from './productionMaterials'
import { Color, Group } from 'three'
import { annulusU, extrudeU, type PointMap } from './boundarySolids'
import { addLinework, Linework, type InkMaterials, type V3 } from './linework'
import type { Model } from './models'

export type ProductionOperationKind = 'receiving-weighbridge' | 'reclaim-pump-skid'

const paint = { concrete: '#cbd7df', frame: '#839aa9', deck: '#bdcdd6', housing: '#abbfc9', guard: '#ea985b', window: '#63808e' }
const primitives = ['faces', 'lines', 'dots'] as const

/** Extrusions use the drawing's U,V,height axis order; mounting converts to Three Y-up. */
export function emitProductionOperation(work: Linework, kind: ProductionOperationKind, instanceId: string, mount: PointMap) {
  const layer = work.layers.structure
  const alongX: PointMap = ([u, v, h]) => mount([u, h, v])
  const alongZ: PointMap = ([u, v, h]) => mount([-v, h, u])
  const alongY: PointMap = ([u, v, h]) => mount([v, u, h])

  function part(id: string, color: string, build: () => void, host?: string) {
    const starts = primitives.map(key => layer[key].length / 3)
    build()
    for (const [i, key] of primitives.entries()) {
      const start = starts[i], count = layer[key].length / 3 - start
      if (!count) continue
      const parent = host ?? id
      const ranges = work.ranges.structure[key] ??= []
      ranges.push({
        sourceInstanceId: instanceId, masterId: kind, partId: parent,
        featureId: host ? id : undefined, hostPartId: host,
        sourcePath: kind + '/' + id, start, count,
      })
    }
    const tint = new Color(color)
    for (let i = starts[0] * 3; i < layer.faceColors.length; i += 3) tint.toArray(layer.faceColors, i)
  }

  function block(id: string, color: string, lo: V3, hi: V3) {
    part(id, color, () => {
      extrudeU(work, alongX, lo[0], hi[0], [
        [lo[2], lo[1]], [hi[2], lo[1]], [hi[2], hi[1]], [lo[2], hi[1]],
      ])
      for (const x of [lo[0], hi[0]]) for (const z of [lo[2], hi[2]]) layer.dots.push(...mount([x, hi[1], z]))
    })
  }

  function round(id: string, color: string, axis: PointMap, begin: number, end: number,
    cross: number, height: number, radius: number, bore = 0) {
    part(id, color, () => annulusU(work, axis, begin, end, cross, height, radius, bore, 'structure', 24))
  }

  if (kind === 'receiving-weighbridge') {
    // 30 x 12 ft OTR on four load cells. Deck elevation and underside clearance
    // use the drawing's 16.5-inch and 4.19-inch profile at 36 inches per unit.
    const deckY = 16.5 / 36, clearance = 4.19 / 36
    const railRadius = 2 / 36, railZ = (12 * 12 - 1.5) / 72 + railRadius
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const x = end * 4.625, z = side * 1.625
        const prefix = 'bearing/' + end + '/' + side
        block(prefix + '/concrete-pad', paint.concrete, [x - .25, 0, z - .25], [x + .25, .0625, z + .25])
        block(prefix + '/load-cell', paint.frame, [x - .125, .0625, z - .125], [x + .125, clearance, z + .125])
      }
      const z = side * 1.625
      block('platform/girder-' + side, paint.frame, [-5, clearance, z - .125], [5, deckY - .0625, z + .125])
      for (const x of [-4.625, 0, 4.625]) {
        // Side brackets attach the guides outside the platform's vehicle envelope.
        block('guide/' + side + '/bracket-' + x, paint.frame,
          [x - .0625, deckY - .125, Math.min(z, side * railZ) - .03],
          [x + .0625, deckY - .0625, Math.max(z, side * railZ) + .03])
        round('guide/' + side + '/post-' + x, paint.frame, alongY,
          deckY - .0625, deckY + .31, x, side * railZ, .045)
      }
      round('guide/' + side + '/rail', paint.guard, alongX, -4.875, 4.875, side * railZ, deckY + .31, railRadius)
    }
    block('platform/deck', paint.deck, [-5, deckY - .0625, -2], [5, deckY, 2])
    for (const side of [-1, 1]) {
      part('approach/' + side + '/concrete', paint.concrete, () =>
        extrudeU(work, alongZ, -2, 2, [[-side * 10, 0], [-side * 5, 0], [-side * 5, deckY]]))
    }

    const postX = 3.75, postZ = 2.375
    block('indicator/concrete-foot', paint.concrete, [postX - .25, 0, postZ - .25], [postX + .25, .125, postZ + .25])
    round('indicator/post', paint.frame, alongY, .125, 1.5, postX, postZ, .075)
    const nearFace = postZ - .125, y = 1.5, halfWidth = .625, height = .5
    block('indicator/enclosure', paint.housing, [postX - halfWidth, y, nearFace], [postX + halfWidth, y + height, postZ + .125])
    part('indicator/glazing', paint.window, () => {
      const inset = .075, z = nearFace - .007
      const screen: V3[] = [[postX - halfWidth + inset, y + inset, z], [postX - halfWidth + inset, y + height - inset, z],
        [postX + halfWidth - inset, y + height - inset, z], [postX + halfWidth - inset, y + inset, z]]
      const points = screen.map(mount)
      work.face(points).path(points, 'structure', true, false)
    }, 'indicator/enclosure')
    return
  }

  // Common baseplate, shaft axis and nozzle interfaces follow the e-1510
  // installation drawing. Clearances and dimensions are illustrative.
  const shaftY = 1.125
  block('skid/concrete-foundation', paint.concrete, [-3, 0, -1.25], [3, .125, 1.25])
  block('skid/baseplate', paint.frame, [-2.75, .125, -.875], [2.75, .25, .875])
  for (const side of [-1, 1]) {
    const z = side * .375
    block('pump/foot-' + side, paint.frame, [-1.75, .25, z - .125], [-1, .625, z + .125])
    block('motor/foot-' + side, paint.frame, [.5, .25, z - .125], [2.25, .75, z + .125])
  }
  round('pump/volute-casing', paint.housing, alongX, -1.875, -.875, 0, shaftY, .75, .1875)
  round('pump/suction-neck', paint.housing, alongX, -2.75, -1.875, 0, shaftY, .275, .1875)
  round('pump/suction-flange', paint.frame, alongX, -2.875, -2.75, 0, shaftY, .4375, .1875)
  round('pump/discharge-neck', paint.housing, alongY, 1.625, 2.125, -1.375, .375, .225, .125)
  round('pump/discharge-flange', paint.frame, alongY, 2.125, 2.25, -1.375, .375, .375, .125)
  round('drive/bearing-frame', paint.frame, alongX, -.875, -.5, 0, shaftY, .35)
  round('drive/coupling-guard', paint.guard, alongX, -.5, .25, 0, shaftY, .3)
  round('motor/barrel', paint.housing, alongX, .25, 2.5, 0, shaftY, .625)
  round('motor/fan-cover', paint.frame, alongX, 2.5, 2.6875, 0, shaftY, .625)
  block('motor/terminal-box', paint.housing, [1.25, 1.6875, -.1875], [1.875, 2, .1875])
}

export function createProductionOperation(kind: ProductionOperationKind, materials: InkMaterials, spacing: number): Model {
  const root = new Group(), work = new Linework(spacing)
  root.name = kind
  emitProductionOperation(work, kind, kind, point => point)
  const parts = new Map<string, { group: Group, geometry: Linework }>()
  for (const key of primitives) {
    for (const range of work.ranges.structure[key] ?? []) {
      const id = range.featureId ?? range.partId!
      if (!parts.has(id)) {
        const group = new Group()
        group.name = id
        Object.assign(group.userData, { hiFiRole: productionPartColour(kind, id), partId: range.partId, featureId: range.featureId, hostPartId: range.hostPartId })
        parts.set(id, { group, geometry: new Linework(spacing) })
      }
      const { geometry } = parts.get(id)!
      const begin = range.start * 3, end = begin + range.count * 3
      geometry.layers.structure[key] = work.layers.structure[key].slice(begin, end)
      geometry.ranges.structure[key] = [{ ...range, start: 0 }]
      if (key === 'faces') geometry.layers.structure.faceColors = work.layers.structure.faceColors.slice(begin, end)
    }
  }
  for (const { group, geometry } of parts.values()) {
    const host = parts.get(group.userData.hostPartId)
    const parent = host?.group ?? root
    parent.add(group)
    addLinework(group, geometry, materials)
  }
  return {root, animate() {}}
}
