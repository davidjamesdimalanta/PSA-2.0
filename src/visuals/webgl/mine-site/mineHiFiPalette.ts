/** Common site materials use the accepted Development appearance as their reference. */
export const mineHiFiColours = {
  terrain: { label: 'Natural ground', value: '#B6A27E' },
  roads: { label: 'Roads', value: '#AE9A78' },
  pads: { label: 'Pads and foundations', value: '#C8B692' },
  earth: { label: 'Cut and fill', value: '#A68E6C' },
  water: { label: 'Water', value: '#83B8BE' },
  vegetation: { label: 'Vegetation', value: '#789362' },
  rock: { label: 'Rock and stockpiles', value: '#958775' },
  buildings: { label: 'Buildings', value: '#C9C8B9' },
  machinery: { label: 'Machinery', value: '#D9A632' },
  metal: { label: 'Metalwork', value: '#858D8D' },
  glass: { label: 'Glazing', value: '#7DA5B1' },
  rubber: { label: 'Tyres and belts', value: '#43484A' },
  timber: { label: 'Timber', value: '#B99062' },
  roofs: { label: 'Roofs', value: '#A9AFB0' },
  tanks: { label: 'Tanks and drums', value: '#B8BDB5' },
  samples: { label: 'Sample and core storage', value: '#A38970' },
} as const

export const mineHiFiLineColours = {
  terrain: '#8A7D66',
  structure: '#5D6259',
  vegetation: '#617C53',
} as const

export type MineColourRole = keyof typeof mineHiFiColours
export type MinePalette = Record<MineColourRole, string>
export const mineColourRoles = Object.keys(mineHiFiColours) as MineColourRole[]
export function resolveMineHiFiPalette(overrides: Partial<MinePalette> = {}): MinePalette {
  return Object.fromEntries(mineColourRoles.map(role => [role, overrides[role] ?? mineHiFiColours[role].value])) as MinePalette
}
