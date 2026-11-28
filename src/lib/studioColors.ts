import slate from './slate-website-colours.json'
import { mineHiFiColours } from '../visuals/webgl/mine-site/mineHiFiPalette'

export type PaletteColour = { name: string; value: string }
export type PaletteGroup = { name: string; colours: PaletteColour[] }
export const slateColourSource = `https://www.figma.com/design/${slate.fileKey}/Slate-Website?node-id=${slate.nodeId.replace(':', '-')}`

// Requested PSA artwork colours. Keep these literal choices separate from
// semantic roles so selecting a swatch never changes another saved setting.
const psa: PaletteGroup[] = [
  { name: 'Brand', colours: [
    { name: 'Blue', value: '#0094F8' }, { name: 'Indigo', value: '#0018F8' },
    { name: 'Turquoise', value: '#00F8E0' }, { name: 'Orange', value: '#F86400' },
  ] },
  { name: 'Surfaces', colours: [
    { name: 'White', value: '#FFFFFF' }, { name: 'Light', value: '#F8FAFC' },
    { name: 'Surface', value: '#EDF1F4' }, { name: 'Charcoal', value: '#1B2730' },
  ] },
  { name: 'Linework', colours: [
    { name: 'Pale blue', value: '#BFD7FF' }, { name: 'Grey', value: '#C7D0D6' },
    { name: 'Navy', value: '#001579' }, { name: 'Dark red', value: '#790000' },
  ] },
]
const families = ['Primary/PSA Blue', 'Primary/PSA Indigo', 'Primary/PSA Turquoise', 'Primary/PSA Orange', 'Neutral', 'Success/PSA Green', 'Error/PSA Pink']
const slateGroups: PaletteGroup[] = families.map(family => ({
  name: family.split('/').at(-1)!,
  colours: slate.tokens.filter(token => token.name.startsWith(family + '/')).sort((a, b) => Number(a.name.split('/').at(-1)) - Number(b.name.split('/').at(-1))).map(token => ({ name: token.name.split('/').at(-1)!, value: token.value })),
}))
export const studioPalettes = [
  { name: 'PSA', groups: psa },
  { name: 'Slate Website', groups: slateGroups, source: slateColourSource },
  { name: 'Mine site', groups: [{ name: 'Materials', colours: Object.values(mineHiFiColours).map(colour => ({ name: colour.label, value: colour.value })) }] },
]
