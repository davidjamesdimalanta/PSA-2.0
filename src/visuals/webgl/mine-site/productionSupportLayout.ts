import type { DevelopmentOccurrence } from './developmentLayout'
import { productionProjection, productionWorld } from './productionCoordinates'

// The workshop drawing has its own local grid. Its (0,0) is the northwest
// corner of the southwest Production hardstand, on the 1.25-drawing-unit grade.
export const westYardPoint = (u: number, v: number, h = 0) => productionWorld(u - 29, v + 21, h + 1.25)
export const productionWeighbridgePosition = westYardPoint(25.5, 11.875)

// The source places the eight-module camp and dispatch apron on the 1.5 datum.
// Changes are offsets from the linked Development drawing, in source grid units.
const relocated = new Map<string, [number, number]>([
  ...['9315:453913', '9315:454139', '9315:454258', '9315:454460'].map(id => [id, [-1.75, 0]] as [string, [number, number]]),
  ['9315:455089', [-8.5, 2.75]],      // first aid beside the laundry
  ['9315:455329', [-3.5, -.75]],       // warehouse intake shed
  ['9315:457093', [-1.125, -5.75]],    // enclosed dispatch store
])

// These former workshops, duplicates and erection stock are absent in the final master.
const retired = new Set([
  '9315:454912', '9315:455210', '9315:455497', '9315:455553',
  '9315:455599', '9315:455974', '9315:456181', '9315:457509', '9315:457557',
])
const westPositions = new Map<string, [number, number]>([
  ['9315:456419', [32, 1.25]],          // secure consumables spur
  ['9315:457212', [35.25, 3.125]],      // long stock on saddles
  ['9315:457256', [35.875, 15.625]],    // unloading stand
  ['9315:457373', [30.125, 14.875]],    // forklift
  ['9315:457333', [27.25, 14.625]],     // exchange pallet
])

// Runtime model placement takes ground-plane source pixels and samples the new
// landform. Undo the survey's height projection before forwarding those pixels.
function padElevation(item: DevelopmentOccurrence) {
  if (item.key === 'survey-stake') return item.id === '9315:453409' ? 1.625 : 1.125
  if (item.key === 'boom-access-gate') return 1.75
  if (item.key === 'monitoring-bore') return 2.5
  if (item.name.startsWith('Water management /')) return .5
  if (item.name.startsWith('Electrical services /')) return 1
  if (/^(Fuel services|Power services) \//.test(item.name)) return 1.25
  if (/^(Planning|Geology office|Environmental monitoring) \//.test(item.name)) return 2
  return 1.5
}

function onSurveyGrid(item: DevelopmentOccurrence, u: number, v: number) {
  const [ax, ay] = item.groundAnchor
  const [x,y] = productionProjection(u,v,0)
  return { ...item, x: x-ax, y: y-ay }
}

export function productionSupportOccurrences(items: readonly DevelopmentOccurrence[]): DevelopmentOccurrence[] {
  const existing = items.filter(item => item.runtimeMaster && !retired.has(item.id)).map(item => {
    const yard = westPositions.get(item.id)
    if (yard) return onSurveyGrid(item, yard[0] - 29, yard[1] + 21)
    const [du, dv] = relocated.get(item.id) ?? [0, 0]
    return { ...item, x: item.x + 52.225 * (du - dv),
      y: item.y + 30.1521 * (du + dv + 2 * padElevation(item)) }
  })
  // Both dispatch occurrences are linked instances of the existing fleet/stock masters.
  for (const [template, id, name, u, v] of [
    ['9315:457256', '9613:10743', 'Warehouse / Inbound stores transfer at intake bay', -4.125, 13.625],
    ['9315:457333', '9613:10814', 'Dispatch / Pallet at secure sample store', 10.5, 8.5],
  ] as const) {
    const item = items.find(o => o.id === template)
    if (item) existing.push(onSurveyGrid({ ...item, id, legacyId: undefined, name }, u, v))
  }
  return existing
}
