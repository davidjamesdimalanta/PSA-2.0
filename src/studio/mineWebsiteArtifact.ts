import { parseMineSiteConfig, type MineSiteConfig } from '../visuals/webgl/config/validateMineSiteConfig'
import { parseWebsite, type MineWebsiteSettings } from './mineWebsite'
import { parseResponsiveCompositions, type ResponsiveCompositions } from './mineResponsive'

export type MineRoutePreset = 'custom' | 'financial' | 'exploration' | 'development' | 'production'
export const mineVisualPresets = [
  { label:'Hi-Fi → Dark technical', value:'full-to-dark' },
  { label:'Dark technical', value:'dark-technical' },
  { label:'Hi-Fi', value:'hi-fi' },
  { label:'Full colour', value:'full' },
  { label:'Original', value:'original' },
  { label:'Blue terrain', value:'blue' },
] as const
export type MineVisualVariant = typeof mineVisualPresets[number]['value']
export const isMineVisualVariant = (value:unknown): value is MineVisualVariant => mineVisualPresets.some(preset=>preset.value===value)
export const hasOpeningAppearance = (variant:MineVisualVariant) => variant==='dark-technical'||variant==='full-to-dark'

/** An editable configuration artifact. It is not a runnable Webflow component. */
export type MineWebsiteArtifact = {
  version: 2
  kind: 'mine-site'
  scene: MineSiteConfig
  website: MineWebsiteSettings
  routePreset: MineRoutePreset
  variant: MineVisualVariant
  lightScene?: MineSiteConfig
}

type LegacyMineWebsiteArtifact = {
  version: 1
  scene: MineSiteConfig
  website: MineWebsiteSettings
}
export type ResponsiveMineWebsiteArtifact = Omit<MineWebsiteArtifact,'version'> & { version: 3; responsive: ResponsiveCompositions }

/** Validate external data before using it in either the editor or a runtime. */
export function parseMineWebsiteArtifact(value: unknown): MineWebsiteArtifact | LegacyMineWebsiteArtifact | ResponsiveMineWebsiteArtifact {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid website preset.')
  const raw = value as Record<string, unknown>
  if (raw.version === 1) return { version: 1, scene: parseMineSiteConfig(raw.scene), website: parseWebsite(raw.website) }
  if ((raw.version !== 2 && raw.version !== 3) || raw.kind !== 'mine-site') throw Error('Unsupported website preset.')
  if(raw.version===3 && Object.keys(raw).some(key=>!['version','kind','scene','website','routePreset','variant','lightScene','responsive'].includes(key))) throw Error('Unknown website artifact field.')
  if (!['custom', 'financial', 'exploration', 'development', 'production'].includes(raw.routePreset as string)) throw Error('Invalid camera route.')
  if (!isMineVisualVariant(raw.variant)) throw Error('Invalid visual preset.')
  if (hasOpeningAppearance(raw.variant) && raw.lightScene === undefined) throw Error('Missing opening appearance.')
  if (!hasOpeningAppearance(raw.variant) && raw.lightScene !== undefined) throw Error('Unexpected opening appearance.')
  const website=parseWebsite(raw.website)
  const common = {
    kind: 'mine-site',
    scene: parseMineSiteConfig(raw.scene),
    website,
    routePreset: raw.routePreset as MineRoutePreset,
    variant: raw.variant,
    ...(raw.lightScene === undefined ? {} : { lightScene: parseMineSiteConfig(raw.lightScene) }),
  } as const
  return raw.version===3 ? {...common,version:3,responsive:parseResponsiveCompositions(raw.responsive,website)} : {...common,version:2}
}

export function createResponsiveMineWebsiteArtifact(scene: MineSiteConfig, website: MineWebsiteSettings, routePreset: MineRoutePreset, variant: MineVisualVariant, responsive: ResponsiveCompositions, lightScene?: MineSiteConfig): ResponsiveMineWebsiteArtifact {
  const result=parseMineWebsiteArtifact({version:3,kind:'mine-site',scene,website,routePreset,variant,responsive,...(lightScene===undefined?{}:{lightScene})})
  if(result.version!==3) throw Error('Invalid website preset.')
  return result
}

export function createMineWebsiteArtifact(scene: MineSiteConfig, website: MineWebsiteSettings, routePreset: MineRoutePreset, variant: MineVisualVariant, lightScene?: MineSiteConfig): MineWebsiteArtifact {
  const result = parseMineWebsiteArtifact({ version: 2, kind: 'mine-site', scene, website, routePreset, variant, ...(lightScene === undefined ? {} : { lightScene }) })
  if (result.version !== 2) throw Error('Invalid website preset.')
  return result
}
