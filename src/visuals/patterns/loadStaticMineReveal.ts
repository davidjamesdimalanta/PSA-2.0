import type { MineSiteConfig } from '../webgl/config/validateMineSiteConfig'
/** Build the canonical native asset once, then let Terrain Reveal own its scene. */
export async function loadStaticMineReveal(host: HTMLDivElement, isCurrent: () => boolean, options: { config?: MineSiteConfig; development?: boolean | 'production' } = {}) {
  const [{ createMineSiteField }, { parseMineSiteConfig }, source] = await Promise.all([
    import('../webgl/core/createMineSiteField'), import('../webgl/config/validateMineSiteConfig'), import('../webgl/config/mineSiteConfig.json'),
  ])
  if (!isCurrent()) return undefined
  const staging = document.createElement('div')
  Object.assign(staging.style, { position: 'absolute', inset: '0', visibility: 'hidden', pointerEvents: 'none' })
  host.append(staging)
  const defaults = parseMineSiteConfig({ ...source.default, colorTreatment: 'full', structureColor: '#5D6259', terrainColor: '#8A7D66', terrainOpacity: 1, siteLayout: 'hi-fi', terrainRelief: 1,
    showDots: false, showRoutes: false, trafficCount: 0, microMotion: 0 })
  const config = options.config ? {...options.config, trafficCount:0, microMotion:0} : defaults
  const runtime = createMineSiteField(staging, config, true, false, undefined, options.development ?? true, undefined, true)
  runtime.pause(true); runtime.setCameraInteraction(false)
  try {
    const built = await runtime.prepareInitialBuild(isCurrent)
    if (!built || !isCurrent()) { runtime.dispose(); staging.remove(); return undefined }
    const asset = runtime.detachStaticRevealContent()
    staging.remove()
    return { ...asset, dispose() { runtime.dispose(); staging.remove() } }
  } catch (error) { runtime.dispose(); staging.remove(); throw error }
}
