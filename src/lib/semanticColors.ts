import library from './semantic-colours.json'
export type ColorBinding = { tokenId: string; mode: number }
export type ColorKey = 'pointColor' | 'highlightColor' | 'backgroundColor' | 'cloudConnectionColor' | 'waterfallIncreaseColor' | 'waterfallStructureColor'
export const semanticModes = library.modes
export const semanticTokens = library.tokens
export const semanticSource = `https://www.figma.com/design/${library.fileKey}/Website?node-id=4647-31700`
export function resolveColor(binding: ColorBinding) {
  const token = semanticTokens.find(item => item.id === binding.tokenId)
  return token ? { value: token.values[binding.mode] ?? token.values[0], alpha: token.opacity ?? 1, name: token.name } : undefined
}
export function semanticColor(name: string, mode = 0) {
  const token = semanticTokens.find(item => item.name === name)
  if (!token) throw new Error(`Unknown semantic colour: ${name}`)
  return { value: token.values[mode], binding: { tokenId: token.id, mode }, alpha: token.opacity ?? 1 }
}

export function presetPalette(surface: string) {
  const mode = surface === 'price' || surface === 'iceberg' ? 1 : 0
  const roles: Record<ColorKey, ReturnType<typeof semanticColor>> = {
    pointColor: semanticColor('Primary', surface === 'waterfall' ? 4 : mode),
    highlightColor: semanticColor(surface === 'price' ? 'On Surface' : surface === 'iceberg' ? 'Outline' : surface === 'waterfall' ? 'Error' : 'Primary', surface === 'price' || surface === 'iceberg' ? mode : surface === 'waterfall' ? 0 : 4),
    backgroundColor: semanticColor('Background', mode), cloudConnectionColor: semanticColor('Primary', 4),
    waterfallIncreaseColor: semanticColor('Success'), waterfallStructureColor: semanticColor('Outline Variant'),
  }
  const values = Object.fromEntries(Object.entries(roles).map(([key, role]) => [key, role.value])) as Record<ColorKey, string>
  const colorBindings = Object.fromEntries(Object.entries(roles).map(([key, role]) => [key, role.binding])) as Record<ColorKey, ColorBinding>
  return { ...values, colorBindings }
}
