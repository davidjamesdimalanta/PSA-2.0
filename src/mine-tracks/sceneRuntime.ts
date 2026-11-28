/**
 * Exploration 3D MineSite runtime adapter.
 * Connects ScrollingMineSite to the shared Three.js createMineSiteField engine
 * using the authored Webflow Exploration route artifact without duplicating engine files.
 */
import { createMineSiteField } from '../visuals/webgl/core/createMineSiteField'
import { parseMineSiteConfig } from '../visuals/webgl/config/validateMineSiteConfig'
import { cameraViews } from '../visuals/webgl/mine-site/siteGeometry'
import { cameraAt, cameraFollowAt, milestoneProgress, parseWebsite } from '../studio/mineWebsite'
import { parseResponsiveCompositions, type ResponsiveCompositions } from '../studio/mineResponsive'
import { createCompositionPreview } from '../studio/mineCompositionPreview'
import { blendOpeningAppearance, openingDarkness } from '../studio/mineOpeningAppearance'
import type { TerrainSnapshot } from './terrain-cache'
import route from './route.json'

const source = route as typeof route & { version?: number; responsive?: unknown }
const scene = parseMineSiteConfig(source.scene)
const light = parseMineSiteConfig(source.lightScene)
const website = parseWebsite(source.website)
const responsive: ResponsiveCompositions | undefined =
  source.version === 3 ? parseResponsiveCompositions(source.responsive, website) : undefined

function createScene(host: HTMLDivElement, raw: number, deferBuild: boolean, fixedFrame = false, continuous = false) {
  const cameraProgress = (fraction: number) => {
    const clamped = Math.max(0, Math.min(1, fraction))
    return continuous ? clamped : milestoneProgress(clamped, website.stops.length + 1)
  }
  const initialProgress = cameraProgress(raw)
  const initialDarkness = openingDarkness(initialProgress, website.stops.length)
  const initialAppearance = blendOpeningAppearance(scene, light, initialDarkness)
  const baseTarget = cameraViews[scene.focus].target
  const field = createMineSiteField(
    host,
    initialAppearance,
    true,
    fixedFrame || !!responsive,
    { target: baseTarget },
    false,
    { opening: light, closing: scene, amount: initialDarkness },
    deferBuild,
  )
  field.setCameraInteraction(false)

  let activeComposition: ResponsiveCompositions | undefined
  let sizeKey = ''
  let preview: ReturnType<typeof createCompositionPreview> | undefined
  let state = {
    progress: -1,
    darkness: initialDarkness,
    background: initialAppearance.backgroundColor,
    placement: { width: website.width, x: website.x, y: website.y },
  }

  return {
    prepare: (isCurrent: () => boolean, _takeTerrain?: () => TerrainSnapshot | undefined) =>
      field.prepareInitialBuild(isCurrent),
    snapshotTerrain: (): TerrainSnapshot | undefined => undefined,
    update(
      nextRaw: number,
      width = host.ownerDocument.defaultView!.innerWidth,
      height = host.ownerDocument.defaultView!.innerHeight,
      composition = responsive,
    ) {
      const progress = cameraProgress(nextRaw)
      const nextKey = `${width}x${height}`
      const framingChanged = nextKey !== sizeKey || activeComposition !== composition
      if (progress === state.progress && !framingChanged) return state
      if (composition && framingChanged) {
        preview = createCompositionPreview(website, composition, 'auto', width, height, [...baseTarget])
      }
      activeComposition = composition
      sizeKey = nextKey
      const resolved = preview?.at(progress)
      const cam = resolved?.camera ?? cameraAt(website, progress, baseTarget)
      const darkness = openingDarkness(progress, website.stops.length)
      const { target, ...cameraValues } = cam
      const config = { ...blendOpeningAppearance(scene, light, darkness), ...cameraValues }
      field.configure(config, { opening: light, closing: scene, amount: darkness })
      field.setCameraTarget(target)
      field.setCameraFollow(resolved?.follow ?? cameraFollowAt(website, progress))
      state = {
        progress,
        darkness,
        background: config.backgroundColor,
        placement: resolved?.placement ?? { width: website.width, x: website.x, y: website.y },
      }
      return state
    },
    setBeforeFrame: (_cb: (() => void) | null) => {},
    renderFrame: () => {},
    resize: () => {},
    setViewportCover: (placement: Parameters<typeof field.setViewportCover>[0]) => field.setViewportCover(placement),
    setAnnotationLayer: (layer: HTMLElement | null) => field.setAnnotationLayer(layer),
    setViewportPlacement: (_placement: { scale: number; tx: number; ty: number; top: number }) => {},
    capture: () => field.capture(),
    dispose: () => field.dispose(),
  }
}

export function mountScene(host: HTMLDivElement) {
  return createScene(host, 0, false)
}

export async function prepareScene(
  host: HTMLDivElement,
  raw: number,
  isCurrent: () => boolean,
  takeTerrain?: () => TerrainSnapshot | undefined,
  fixedFrame = false,
  continuous = false,
) {
  if (!isCurrent()) return null
  const created = createScene(host, raw, true, fixedFrame, continuous)
  const ok = await created.prepare(isCurrent, takeTerrain)
  if (!ok) {
    created.dispose()
    return null
  }
  return { scene: created, profile: { terrainCacheHit: false, landformCodec: 'procedural' } }
}
