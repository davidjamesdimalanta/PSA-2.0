/**
 * Development & Construction 3D MineSite runtime adapter.
 * Reuses the shared Three.js createMineSiteField engine with the authored
 * Webflow Development route artifact (v3 responsive compositions).
 */
import { createMineSiteField } from '../../visuals/webgl/core/createMineSiteField'
import { parseMineWebsiteArtifact } from '../../studio/mineWebsiteArtifact'
import { createCompositionPreview } from '../../studio/mineCompositionPreview'
import { blendOpeningAppearance, openingDarkness } from '../../studio/mineOpeningAppearance'
import source from './route.json'

const artifact = parseMineWebsiteArtifact(source)
if (artifact.version !== 3) throw Error('Development requires responsive compositions')
const { scene, website, responsive } = artifact
const opening = artifact.lightScene ?? scene

export async function prepareDevelopment(
  host: HTMLDivElement,
  isCurrent: () => boolean,
  width: number,
  height: number,
  progress: number,
) {
  let activeComposition = responsive
  let preview = createCompositionPreview(website, responsive, 'auto', width, height, [0, 0, 0])
  let darkness = openingDarkness(progress, website.stops.length)
  const initial = preview.at(progress)
  const { target, ...camera } = initial.camera
  const field = createMineSiteField(
    host,
    { ...blendOpeningAppearance(scene, opening, darkness), ...camera },
    true,
    true,
    { target },
    true,
    { opening, closing: scene, amount: darkness },
    true,
  )
  field.setCameraInteraction(false)
  try {
    if (!(await field.prepareInitialBuild(isCurrent))) {
      field.dispose()
      return null
    }
  } catch (error) {
    field.dispose()
    throw error
  }
  let key = `${width}x${height}`
  return {
    update(nextProgress: number, nextWidth: number, nextHeight: number, composition = responsive) {
      if (key !== `${nextWidth}x${nextHeight}` || activeComposition !== composition) {
        activeComposition = composition
        key = `${nextWidth}x${nextHeight}`
        preview = createCompositionPreview(website, composition, 'auto', nextWidth, nextHeight, [0, 0, 0])
      }
      const { camera: { target: nextTarget, ...nextCam }, placement } = preview.at(nextProgress)
      darkness = openingDarkness(nextProgress, website.stops.length)
      const config = { ...blendOpeningAppearance(scene, opening, darkness), ...nextCam }
      field.configure(config, { opening, closing: scene, amount: darkness })
      field.setCameraTarget(nextTarget)
      return { background: config.backgroundColor, placement, darkness }
    },
    setAnnotationLayer: field.setAnnotationLayer,
    setViewportCover: field.setViewportCover,
    pause: field.pause,
    dispose: field.dispose,
  }
}
