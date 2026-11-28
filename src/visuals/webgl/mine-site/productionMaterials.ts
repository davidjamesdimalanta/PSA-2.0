import type { MineColourRole } from './mineHiFiPalette'

/** Classify the physical owner from the Production drawing. A pipe sleeper,
 * stair tread or portal rafter can sit inside an assembly named for the water,
 * belt or roof above it. Only the owner describes the material being painted.
 */
export function productionPartColour(asset: string, owner: string): MineColourRole {
  const part = owner.toLowerCase()
  if (asset === 'production-reclaim-pool') return /waterline|operating reclaim pool/.test(part) ? 'water' : 'earth'
  if (asset === 'production-sediment-sump') {
    if (part.includes('operating water')) return 'water'
    if (part.includes('screened riser')) return 'metal'
    return part.includes('stone pitching') ? 'rock' : 'earth'
  }
  if (asset === 'production-toe-drain') return 'earth'
  if (asset === 'production-thickener-shell') {
    if (part === 'settling slurry') return 'water'
    return part.startsWith('tank') ? 'tanks' : 'metal'
  }

  if (/concrete|foundation|reinforced slab|cast edge|bearing-plinth/.test(part)) return 'pads'
  if (/glaz|clerestory-glass/.test(part)) return 'glass'
  if (/^(main roof|roof \/)|overhanging weather roof|roof (flashing|joint)|ridge monitor.*(curb|cap)/.test(part)) return 'roofs'
  if (/cladding|insulated liner|interior liner|continuous shell|weather enclosure|upper wall|wall \/ lined|gable \/ (closed|ribbed)|personnel door and sill/.test(part)) return 'buildings'

  if (asset === 'production-classification-bay' && /conical liner casing|tangential inlet chamber/.test(part)) return 'tanks'
  if (asset === 'production-screen-surge-bin') {
    if (part.startsWith('screened ore')) return 'rock'
    if (part.includes('discharge skirt')) return 'rubber'
  }
  if (asset === 'production-water-toe' && part.startsWith('collection chamber')) return 'pads'
  if (/buoyancy float|immersed hull/.test(part)) return 'tanks'
  if (part.includes('suction hose')) return 'rubber'

  if (/volute[ -]casing|coupling[ -]guard|motor[ /-]+(barrel|housing|fan|terminal|cooling|longitudinal)|electric motor|vertical motor|drive \/ (cooling rib|terminal housing)|gear housing|reduction gearbox|gear-guard|gearcase|chain hoist/.test(part)) return 'machinery'
  return 'metal'
}
