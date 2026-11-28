import { beginTerrainCache } from './terrain-cache'
import { terrainCacheVersion } from './terrain-cache-version'
import React, { useEffect, useRef } from 'react'
import route from './route.json'
import { trackEnhancement } from './track-enhancement'
import { walkthroughArrowStyles } from './walkthrough-arrows'
import { bindMineAnnotations, mineAnnotationEnhancement } from './mine-annotations'
import { bindMineScroll } from './track-scroll'
import { bindLiveRoute } from './live-route'
import { startMineStartupDiagnostics } from './startup-diagnostics'
import { milestoneDistance, milestoneHold, parseWebsite } from '../studio/mineWebsite'
import { compositionAtWidth, compositionBreakpoints, compositionCanvasBaseWidth, parseResponsiveCompositions } from '../studio/mineResponsive'
import { createHandoffTransform } from './handoff-transform.mjs'
import { sanitizeHandoffClone } from './sanitize-handoff-clone.mjs'
import openingStyles from './mine-viewport-opening.generated'
import { createRenderFrameSync } from './render-frame-sync.mjs'
import { openingPinOffset, openingViewportOffset } from './opening-progress.mjs'
import { mountChapterPanelRails } from './chapter-panel-rails'
import { createAnnotationPresentation, createChapterPresentation } from './chapter-controller.mjs'

const routeData = route as typeof route & { version?: number; responsive?: unknown; nativeStopIds?: string[] }
const responsiveEnabled = routeData.version === 3
let responsiveModel: ReturnType<typeof parseResponsiveCompositions> | undefined
if (responsiveEnabled) { try { responsiveModel=parseResponsiveCompositions(routeData.responsive,parseWebsite(route.website)) } catch { /* native fallback remains available */ } }
const responsiveValid = !responsiveEnabled || !!responsiveModel

const lastStep = route.website.stops.length + 1
type Scene = ReturnType<typeof import('./sceneRuntime').mountScene>
type RuntimePhase = 'waiting' | 'loading' | 'ready' | 'fallback'

function minimumStageHeight(width: number) {
  // Leave room for the question, navigation, and projected callouts at short viewports.
  if (width < 360) return 550
  if (width < 375) return 530
  return width < 992 ? 480 : 360
}

function findTrack(stage: HTMLElement, view: Window & typeof globalThis) {
  let element: Element = stage
  while (true) {
    const track = element.closest<HTMLElement>('[data-mine-track]')
    if (track) return track
    const tree = element.getRootNode()
    if (!(tree instanceof view.ShadowRoot)) return null
    element = tree.host
  }
}

export function ScrollingMineSite({ controls }: { controls?: import('./walkthrough-controls').WalkthroughControls } = {}) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = root.current
    const host = canvas.current
    const glowElement = glow.current
    if (!stage || !host || !glowElement) return

    const ownerDocument = stage.ownerDocument
    const view = ownerDocument.defaultView
    const track = view ? findTrack(stage, view) : null

    function setStatus(phase: RuntimePhase, reason?: string) {
      if (stage!.dataset.minePhase === phase && stage!.dataset.mineReason === reason) return
      for (const element of [stage, track]) {
        if (!element) continue
        element.dataset.minePhase = phase
        if (reason) element.dataset.mineReason = reason
        else delete element.dataset.mineReason
      }
    }

    if (!view || !track) {
      setStatus('fallback', view ? 'track-not-found' : 'owner-window-unavailable')
      return
    }

    if (!responsiveValid) { setStatus('fallback','invalid-responsive-route');return }

    const nativeSteps = Array.from(track.querySelectorAll<HTMLElement>('[data-mine-step]'))
    const nativeIds = routeData.nativeStopIds
    if (nativeSteps.length !== (nativeIds ? nativeIds.length + 2 : lastStep + 1) ||
        nativeSteps.some((step, index) => Number(step.dataset.mineStep) !== index)) {
      setStatus('fallback', 'invalid-step-order')
      return
    }

    const { stops } = route.website
    const editedOrder = nativeIds && (nativeIds.length !== stops.length || stops.some((stop, index) => stop.id !== nativeIds[index]))
    if (editedOrder && nativeSteps.some(step => !step.id || ownerDocument.getElementById(step.id) !== step)) {
      setStatus('fallback', 'invalid-native-step-anchors')
      return
    }
    const liveRoute = editedOrder ? bindLiveRoute(track, nativeSteps, nativeIds, stops) : undefined
    const steps = liveRoute?.steps ?? nativeSteps
    const currentLink = liveRoute ? '[data-mine-live-nav] [aria-current="step"]' : '[aria-current="step"]'

    const viewportOpening = steps[0].matches('[data-mine-opening-viewport], .mine-opening-layout.w-variant-0797fb62-32b2-9467-6da8-4ad5f3e1c472')
    const nativeChapters = viewportOpening && !liveRoute && !!track.closest('[data-mine-native-chapters]')
    if (nativeChapters) track.dataset.mineNativeLayout = ''
    const hadOpeningAttribute = steps[0].hasAttribute('data-mine-opening-viewport')
    if (viewportOpening) {
      track.dataset.mineViewportOpening = ''
      steps[0].dataset.mineOpeningViewport = ''
    }
    const stylesheet = ownerDocument.createElement('style')
    stylesheet.textContent = trackEnhancement + walkthroughArrowStyles + mineAnnotationEnhancement + (viewportOpening ? openingStyles : '')
    track.prepend(stylesheet)
    track.dataset.mineRenderer = 'true'

    const openingBackdrop = track.querySelector<HTMLElement>(':scope > [data-mine-opening-backdrop]')
    const surround = track.closest<HTMLElement>('[data-mine-surround]')
    const surroundColor = surround?.style.getPropertyValue('background-color') ?? ''
    const surroundPriority = surround?.style.getPropertyPriority('background-color') ?? ''
    let paintedSurround = ''
    const nativeOpening = !viewportOpening && openingBackdrop?.querySelector('[data-mine-opening-glow]') &&
      view.getComputedStyle(openingBackdrop).getPropertyValue('--mine-opening-native').trim() === '1'
      ? openingBackdrop
      : null
    const originalBackground = stage.style.backgroundColor
    if (nativeOpening) stage.style.backgroundColor = 'transparent'
    // In the Viewport variant the opening glow belongs to the hero crop only.
    if (nativeOpening || viewportOpening) glowElement.hidden = true

    const media = view.matchMedia('(prefers-reduced-motion: reduce)')
    const hero = steps[0].querySelector<HTMLElement>(':scope > [data-mine-hero]')
    const openingLayout = hero?.querySelector<HTMLElement>('.hero-layout')
    // Move a DOM host, not the Webflow code island or React tree, across the handoff.
    const heroArt = viewportOpening && hero ? ownerDocument.createElement('div') : null
    const renderHost = heroArt ? ownerDocument.createElement('div') : host
    if (heroArt) {
      heroArt.dataset.mineHeroArt = ''
      heroArt.setAttribute('aria-hidden', 'true')
      hero!.prepend(heroArt)
      host.append(renderHost)
      Object.assign(host.style, { inset: '0', width: '100%', height: '100%', aspectRatio: 'auto', minHeight: '0', transform: 'none' })
      Object.assign(renderHost.style, { position: 'absolute', inset: '0', pointerEvents: 'none' })
    }
    const marquee = steps[0].querySelector<HTMLElement>(':scope > [data-mine-marquee]')
    const phone = view.matchMedia(`(max-width: ${compositionBreakpoints.phone}px)`)
    let routeCanvasTransform = host.style.transform
    let placementScale = 1, placementTX = 0, placementTY = 0, placementKey = ''
    const landscape = view.matchMedia(`(max-width: ${compositionBreakpoints.mobileLandscape}px)`)
    const tablet = view.matchMedia(`(max-width: ${compositionBreakpoints.tablet}px)`)
    const profileWidth = () => viewportOpening ? view.innerWidth : phone.matches ? compositionBreakpoints.phone : landscape.matches ? compositionBreakpoints.mobileLandscape : tablet.matches ? compositionBreakpoints.tablet : compositionBreakpoints.tablet + 1
    let viewportWidth = profileWidth(), viewportHeight = view.innerHeight
    let canvasBaseWidth = responsiveModel ? compositionCanvasBaseWidth(responsiveModel,viewportWidth,viewportHeight) : 100
    if(responsiveEnabled && !viewportOpening)host.style.width=canvasBaseWidth+'%'
    let openingArtTop = 0, heroWidth = 0, heroHeight = 0, copyHeight = 0
    let cropDirty = true, heroArtKey = '', heroGlowOpacity = ''
    let liveArtTop = 0, openingOffset = -1, openingPin = -1

    let field: Scene | undefined
    let startupTrace: ReturnType<typeof startMineStartupDiagnostics>
    let terrainCache: ReturnType<typeof beginTerrainCache> | undefined
    let generation = 0
    let visible = false
    let loading = false
    let failed = false
    let active = -1
    let terminalCardReached = false
    const presentAnnotations = createAnnotationPresentation()
    const presentChapter = createChapterPresentation()
    let restoreChapterPanels: (() => void) | undefined
    let chapterRise = ''
    let chapterOpacity = ''
    let handoffOverlay: HTMLElement | undefined
    let handoffAnchor: {transform: ReturnType<typeof createHandoffTransform>; step: HTMLElement; delta: number; rawStart: number} | undefined
    let environmentFallback: ReturnType<typeof fallbackForEnvironment> | null = null
    let shortViewportInset: number | undefined
    let restoredDistance = -1
    let exitDestination: HTMLElement | undefined
    const frameSync = createRenderFrameSync(() => view!.scrollY, () => update())
    const scroll = bindMineScroll(track, steps, schedule, rememberPosition, () => { restoredDistance = -1 }, liveRoute, (destination) => {
      exitDestination = destination
      restoredDistance = -1
      if (nativeChapters) return
      // Drop a pending handoff before measuring a destination outside the
      // track. Otherwise its height can change during Webflow's anchor scroll.
      if (field || loading || track!.hasAttribute('data-mine-ready')) stop(false)
    }, nativeChapters)
    const annotations = bindMineAnnotations(track)
    const navigation = view.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const previous = view.history.state?.psaMineTrack
    restoredDistance = !nativeChapters && navigation?.type === 'reload' && previous?.id === track.id && previous.route === liveRoute?.key &&
      Number.isFinite(previous.distance) && previous.distance >= 0 && previous.distance <= scroll.travel
      ? previous.distance as number
      : -1
    track.style.setProperty('--mine-travel', scroll.travel + 'px')
    let { clientWidth: stageWidth, clientHeight: stageHeight } = stage

    function paintSurround(color: string) {
      if (!surround || color === paintedSurround) return
      surround.style.setProperty('background-color', color || surroundColor, color ? '' : surroundPriority)
      paintedSurround = color
    }

    function stop(restorePosition = true) {
      const preserveStep = restorePosition && track!.hasAttribute('data-mine-ready') &&
        scroll.withinLiveRange() && active >= 0
      const current = steps[active]
      const fallbackStep = liveRoute?.fallbackStep(active) ?? current
      const focus = preserveStep && current.contains(ownerDocument.activeElement)
        ? ownerDocument.activeElement as HTMLElement
        : undefined
      const replacedFocus = focus && liveRoute && (current !== fallbackStep || !!focus.closest('[data-mine-live-nav]'))
      generation++
      loading = false
      terrainCache?.cancel()
      terrainCache = undefined
      startupTrace?.cancel()
      startupTrace = undefined
      frameSync.reset()
      field?.setBeforeFrame(null)
      scroll.stop()
      field?.dispose()
      handoffOverlay?.remove()
      handoffOverlay = undefined
      handoffAnchor?.transform.restore()
      handoffAnchor = undefined
      if (heroArt) {
        host!.append(renderHost)
        Object.assign(renderHost.style, { inset: '0', width: '', height: '', aspectRatio: '', transform: '' })
        heroArtKey = ''
        delete track!.dataset.mineLiveStage
      } else positionOpeningArt(0)
      annotations.setStep(null)
      field = undefined
      paintSurround('')
      nativeOpening?.style.removeProperty('--mine-opening-background')
      nativeOpening?.style.removeProperty('--mine-opening-opacity')
      restoreChapterPanels?.()
      restoreChapterPanels = undefined
      delete track!.dataset.mineReady
      liveRoute?.deactivate()
      delete track!.dataset.mineIntro
      delete track!.dataset.mineStartupMs
      delete track!.dataset.mineReadyAtMs
      delete track!.dataset.mineImportMs
      delete track!.dataset.mineDrawMs
      delete track!.dataset.mineMountMs
      delete track!.dataset.mineFrameMs
      delete track!.dataset.mineHandoffWaitMs
      delete track!.dataset.mineBuildProfile
      delete track!.dataset.mineStartupDiagnostics
      delete track!.dataset.mineTerrainCacheWrite
      delete track!.dataset.mineActive
      track!.style.removeProperty('--mine-annotation-opacity')
      track!.style.removeProperty('--mine-chapter-opacity')
      delete track!.dataset.mineChapterContentVisible
      track!.style.removeProperty('--mine-chapter-rise')
      chapterRise = ''
      chapterOpacity = ''
      if (active >= 0) delete steps[active].dataset.mineCurrent
      active = -1
      terminalCardReached = false
      if (preserveStep) {
        fallbackStep.scrollIntoView({ block: 'start', behavior: 'instant' })
        const destination = replacedFocus
          ? fallbackStep.querySelector<HTMLElement>('[aria-current="step"], .mine-entry-link') ??
            fallbackStep.querySelector<HTMLElement>('h1, h2, h3')
          : focus
        if (destination) {
          if (destination.tabIndex < 0) destination.tabIndex = -1
          scroll.focusNativeElement(destination)
        }
      }
    }

    function fallBack(reason: string) {
      failed = true
      setStatus('fallback', reason)
      stop()
    }

    function contextLost() {
      fallBack('webgl-context-lost')
    }

    function positionOpeningArt(top: number) {
      if (top !== liveArtTop) {
        liveArtTop = top
        host!.style.transform = top ? `${routeCanvasTransform} translateY(${top / placementScale}px)` : routeCanvasTransform
      }
      if(responsiveEnabled)field?.setViewportPlacement({scale:placementScale,tx:placementTX,ty:placementTY,top})
    }
    function positionScene(placement: {width:number;x:number;y:number}) {
      if (!responsiveEnabled) return
      const key = `${placement.width}:${placement.x}:${placement.y}`
      if (key === placementKey) return
      placementKey = key
      placementScale = placement.width / canvasBaseWidth
      placementTX = Math.max(0,(100-placement.width)/2)*100/canvasBaseWidth + placement.x*placementScale
      placementTY = placement.y*placementScale
      routeCanvasTransform = `translate(${placementTX}%, ${placementTY}%) scale(${placementScale})`
      liveArtTop = NaN
    }

    function measureOpeningArt() {
      cropDirty = false
      if (heroArt && hero) {
        heroWidth = hero.clientWidth
        heroHeight = hero.clientHeight
        copyHeight = openingLayout?.offsetHeight ?? 0
        return
      }
      if (!openingLayout || !phone.matches) {
        openingArtTop = 0
        steps[0].style.removeProperty('--mine-opening-art-top')
        return
      }
      openingArtTop = Math.max(0, openingLayout.getBoundingClientRect().bottom - steps[0].getBoundingClientRect().top)
      steps[0].style.setProperty('--mine-opening-art-top', openingArtTop + 'px')
    }

    function updateViewport() {
      viewportWidth=profileWidth(); viewportHeight=view!.innerHeight
      if(responsiveModel && !viewportOpening){const next=compositionCanvasBaseWidth(responsiveModel,viewportWidth,viewportHeight);if(next!==canvasBaseWidth){canvasBaseWidth=next;host!.style.width=next+'%';placementKey=''}}
    }
    function openingLayoutChanged() {
      updateViewport()
      cropDirty = true
      schedule()
    }

    function positionViewportScene(placement: {width:number;x:number;y:number}, pinned: boolean, pinAt: number, frameBlend: number) {
      if (!heroArt || !field) return false
      const fullWidth = heroWidth * placement.width / 100
      const artHeight = fullWidth * 9 / 16
      const copyEdge = phone.matches ? copyHeight - artHeight * .38 : -Infinity
      const top = Math.max(-91, copyEdge, heroHeight - artHeight * .73)
      const destination = pinned ? host! : heroArt
      const moved = renderHost.parentElement !== destination
      if (pinned) {
        if (moved) {
          Object.assign(renderHost.style, { inset: '0', width: '', height: '', aspectRatio: '', transform: '' })
          heroArtKey = ''
        }
        // Match the hero's projected pixels at the pin point. Then move the
        // projection toward viewport cover without resizing the canvas again.
        field.setViewportCover(frameBlend < 1 && fullWidth > 0 ? {
          ...placement, opening: {
            fullWidth,
            offsetX: -fullWidth * placement.x / 100,
            offsetY: pinAt - top - artHeight * placement.y / 100,
            blend: frameBlend,
          },
        } : placement)
      } else {
        const opacity = String(Math.max(0, Math.min(1, 1 - scroll.rawDistance() / Math.max(1, pinAt))))
        if (opacity !== heroGlowOpacity) {
          heroArt.style.setProperty('--mine-opening-glow-opacity', opacity)
          heroGlowOpacity = opacity
        }
        const key = `${top}:${placement.width}:${placement.x}:${placement.y}`
        if (key !== heroArtKey) {
          Object.assign(renderHost.style, {
            inset: top + 'px 0 auto', width: placement.width + '%', height: 'auto', aspectRatio: '16 / 9',
            transform: `translate(${placement.x}%, ${placement.y}%)`,
          })
          heroArtKey = key
        }
        field.setViewportCover(null)
      }
      if (moved) {
        destination.append(renderHost)
        field.resize()
      }
      return moved
    }

    function update(at = scroll.distance()) {
      if (!field) return
      try {
        if (cropDirty) measureOpeningArt()
        const raw = scroll.rawDistance()
        const runway = scroll.openingRunway()
        const live = raw >= runway
        const pinAt = Math.min(160, heroHeight / 4)
        const pinned = raw >= pinAt
        const frameBlend = Math.max(0, Math.min(1, (raw - pinAt) / Math.max(1, runway - pinAt)))
        if (runway > 0 && !live) { if (!track!.hasAttribute('data-mine-intro')) track!.dataset.mineIntro = 'true' }
        else if (track!.hasAttribute('data-mine-intro')) delete track!.dataset.mineIntro
        // Spend the first half of the opening camera move while the native
        // logos pass in front. Keep the existing seek distances for every stop.
        const midpoint = milestoneDistance / 2
        const cameraDistance = nativeChapters || !heroArt ? at : !live ? midpoint * frameBlend :
          at < milestoneDistance ? midpoint + Math.max(0, at) / 2 : at
        const state = field.update(cameraDistance / scroll.travel, viewportWidth, viewportHeight, controls?.responsive)
        const moved = heroArt ? positionViewportScene(state.placement, pinned, pinAt, frameBlend) : false
        if (!heroArt) positionScene(state.placement)
        const opacity = String(1 - state.darkness)
        paintSurround(state.darkness > 0 ? state.background : '')
        if (nativeOpening) {
          nativeOpening.style.setProperty('--mine-opening-background', state.background)
          nativeOpening.style.setProperty('--mine-opening-opacity', opacity)
        } else {
          stage!.style.backgroundColor = state.background
          if (!viewportOpening) glowElement!.style.opacity = opacity
        }
        const presentation = nativeChapters ? presentChapter(at / milestoneDistance, controls?.motion, view!.matchMedia("(prefers-reduced-motion: reduce)").matches) : undefined
        if (presentation) {
          const annotation = presentAnnotations(at / milestoneDistance, controls?.motion, view!.matchMedia("(prefers-reduced-motion: reduce)").matches)
          track!.style.setProperty('--mine-annotation-opacity', annotation.opacity.toFixed(3))
          if (presentation.animating || annotation.animating) frameSync.invalidate()
        }
        if (presentation) {
          const rise = presentation.rise.toFixed(2) + 'px'
          if (rise !== chapterRise) {
            chapterRise = rise
            track!.style.setProperty('--mine-chapter-rise', rise)
          }
          const opacity = String(Math.round(presentation.opacity * 1000) / 1000)
          if (opacity !== chapterOpacity) {
            chapterOpacity = opacity
            track!.style.setProperty('--mine-chapter-opacity', opacity)
            track!.toggleAttribute('data-mine-chapter-content-visible', opacity !== '0')
          }
        }
        const sampledIndex = presentation ? presentation.step :
          heroArt && !live ? 0 : Math.round(state.progress * lastStep)
        // The terminal CTA belongs to the exit boundary. Showing it halfway
        // through the last camera interval leaves a visible scroll hold after
        // the visitor has already reached the final card.
        // Keep the reached CTA visible through small layout/scroll rounding
        // corrections. Explicit last-step navigation also selects its copy.
        // Ordinary reverse scrolling releases it at the preceding card.
        if (sampledIndex !== lastStep) terminalCardReached = false
        else if (scroll.atExit() || scroll.requestedStep() === lastStep) terminalCardReached = true
        const index = !nativeChapters && sampledIndex === lastStep && !terminalCardReached ? lastStep - 1 : sampledIndex
        if (!viewportOpening) positionOpeningArt(index === 0 ? Math.max(0, openingArtTop - Math.max(0, at)) : 0)
        if (index !== active) {
          const previous = steps[active]
          const wasFocused = previous?.contains(ownerDocument.activeElement)
          if (previous) delete previous.dataset.mineCurrent
          steps[index].dataset.mineCurrent = 'true'
          track!.dataset.mineActive = String(index)
          active = index
          const nativeIndex = liveRoute?.nativeIndices[index] ?? index
          field.setAnnotationLayer(annotations.setStep(nativeIndex >= 0 ? nativeIndex : null))
          if (wasFocused && !nativeChapters) steps[index].querySelector<HTMLElement>(currentLink)?.focus({ preventScroll: true })
          rememberPosition(at)
        }
        if (heroArt) {
          // Resizing clears the drawing buffer. Draw in the new slot before
          // changing visibility, on both the forward and reverse handoffs.
          if (moved && track!.hasAttribute('data-mine-ready')) field.renderFrame()
          track!.toggleAttribute('data-mine-live-stage', pinned)
        }
        if (handoffAnchor) {
          if (steps[index] !== handoffAnchor.step) {
            handoffAnchor.transform.restore()
            handoffAnchor = undefined
          } else {
            const factor = Math.max(0, 1 - Math.abs(scroll.rawDistance() - handoffAnchor.rawStart) / 500)
            if (factor === 0) {
              handoffAnchor.transform.restore()
              handoffAnchor = undefined
            } else handoffAnchor.transform.set(handoffAnchor.delta * factor)
          }
        }
      } catch {
        fallBack('scene-update-failed')
      }
    }

    function schedule() {
      // Track/document and navigation bounds are cached by bindMineScroll on
      // resize/layout invalidation; scrolling does not trigger geometry reads.
      if (!viewportOpening) {
        const offset=openingViewportOffset(scroll.documentTop(),scroll.stickyTop(),viewportHeight)
        if(offset!==openingOffset){openingOffset=offset;track!.style.setProperty('--mine-opening-offset',offset+'px')}
        const pin=openingPinOffset(scroll.rawDistance())
        if(pin!==openingPin){openingPin=pin;track!.style.setProperty('--mine-opening-pin',pin+'px')}
      }
      if (scroll.openingRunway() <= 0) {
        if (field || loading) fallBack('opening-unavailable')
        else setStatus('fallback', 'opening-unavailable')
        return
      }
      if (field) frameSync.invalidate()
      else void start()
    }

    function initialDistance() {
      if (exitDestination) {
        const rect = exitDestination.getBoundingClientRect()
        // A nearby destination may leave the tail of the native track visible.
        // Do not rebuild its sticky scene until the visitor returns to the track.
        if (rect.top < view!.innerHeight && rect.bottom > scroll.stickyTop()) return -1
        exitDestination = undefined
      }
      if (scroll.openingRunway() <= 0) return -1
      const distance = scroll.distance()
      if (nativeChapters) return scroll.withinLiveRange() || scroll.rawDistance() < 0 ? distance : -1
      if (restoredDistance >= 0) return restoredDistance
      const requested = liveRoute?.addedIndex(view!.location.hash) ?? -1
      if (requested >= 0) return requested * milestoneDistance
      const raw = scroll.rawDistance(), runway = scroll.openingRunway()
      // Start from the opening pose while the native hero/logo remain in flow.
      if (!track!.hasAttribute('data-mine-ready') && runway > 0 && raw < runway) return 0
      if (distance <= milestoneDistance * milestoneHold) return Math.max(0, distance)
      const top = scroll.stickyTop()
      const previousInset = shortViewportInset
      if (previousInset !== undefined && previousInset !== top) {
        // A resized sticky nav can move the reading line away from an aligned native step.
        const aligned = nativeSteps.findIndex(step => Math.abs(step.getBoundingClientRect().top - previousInset) <= 1)
        if (aligned > 0) return (liveRoute?.liveIndex(aligned) ?? aligned) * milestoneDistance
      }
      const index = nativeSteps.findIndex((step) => {
        const rect = step.getBoundingClientRect()
        return rect.top <= top + 1 && rect.bottom > top + 1
      })
      if (!track!.hasAttribute('data-mine-ready') && index > 0 && nativeSteps[index].contains(ownerDocument.activeElement)) return -1
      if (runway > 0 && index > 0) return Math.min(scroll.travel, distance)
      // Leave the lower part of the opening in document flow so its hero and logos stay in view.
      return index > 0 ? (liveRoute?.liveIndex(index) ?? index) * milestoneDistance : -1
    }

    async function start() {
      if (!visible || environmentFallback || media.matches || field || loading || failed) return
      if (scroll.openingRunway() <= 0) { setStatus('fallback', 'opening-unavailable'); return }
      if (initialDistance() < 0) {
        setStatus('waiting', 'outside-live-range')
        return
      }
      loading = true
      setStatus('loading', 'runtime-import')
      const attempt = ++generation
      const started = view!.performance.now()
      const trace = startupTrace = startMineStartupDiagnostics(host!, steps[0].querySelector<HTMLImageElement>('[data-mine-opening-scene] img'))
      trace?.mark('runtime-import')
      const cache = terrainCache = beginTerrainCache(view!, terrainCacheVersion)
      let failureReason = 'runtime-import-failed'
      try {
        const runtime = await import('./sceneRuntime')
        const imported = view!.performance.now()
        if (attempt !== generation) return
        if (media.matches) {
          environmentChanged()
          return
        }
        const beforeBuild = initialDistance()
        if (beforeBuild < 0) {
          cache.cancel()
          loading = false
          setStatus('waiting', 'outside-live-range')
          return
        }
        setStatus('loading', 'scene-mount')
        trace?.mark('scene-mount')
        failureReason = 'scene-mount-failed'
        const prepared = await runtime.prepareScene(renderHost, beforeBuild / scroll.travel, () => attempt === generation && !media.matches, cache.take, viewportOpening, nativeChapters)
        const cacheProfile = cache.finishLookup()
        let handoffWaitMs = 0
        if (!viewportOpening && prepared && attempt === generation && !media.matches) {
          const idle = scroll.waitForNativeIdle()
          if (idle) {
            setStatus('loading', 'waiting-for-scroll-idle')
            trace?.mark('waiting-for-scroll-idle')
            const waiting = view!.performance.now()
            await idle
            handoffWaitMs = view!.performance.now() - waiting
          }
        }
        if (attempt !== generation) {
          prepared?.scene.dispose()
          return
        }
        if (media.matches) {
          prepared?.scene.dispose()
          environmentChanged()
          return
        }
        let at = initialDistance()
        const restoring = restoredDistance >= 0 || (liveRoute?.addedIndex(view!.location.hash) ?? -1) >= 0
        if (!prepared || at < 0) {
          cache.cancel()
          prepared?.scene.dispose()
          loading = false
          setStatus('waiting', 'outside-live-range')
          return
        }
        field = prepared.scene
        field.setBeforeFrame(frameSync.frame)
        const focused = ownerDocument.activeElement
        const focusedStep = nativeSteps.find(step => step.contains(focused))
        // Preserve a visual copy of the native step while the live stage takes
        // over at the existing scroll position. This is a disposable prototype.
        const visibleIndex = nativeSteps.findIndex(step => {
          const rect = step.getBoundingClientRect()
          return rect.top <= scroll.stickyTop() + 1 && rect.bottom > scroll.stickyTop() + 1
        })
        // Native steps have different heights from the live scroll intervals.
        // Adopt the step actually being read before the sticky layout replaces
        // the native flow, without moving the document's scroll position.
        if (!nativeChapters && !restoring && scroll.rawDistance() >= scroll.openingRunway() && visibleIndex > 0) {
          at = scroll.adopt(liveRoute?.liveIndex(visibleIndex) ?? visibleIndex)
        }
        const visibleStep = nativeSteps[visibleIndex]
        const heading = !restoring && visibleIndex > 0 && steps[Math.round(at / milestoneDistance)] === visibleStep
          ? visibleStep.querySelector<HTMLElement>('.mine-step-content h1,.mine-step-content h2,.mine-step-content h3') : null
        const headingTop = heading?.getBoundingClientRect().top
        if (!viewportOpening && !restoring && scroll.openingRunway() && visibleIndex > 0 && !focusedStep) {
          const rect = visibleStep.getBoundingClientRect()
          const overlay = ownerDocument.createElement('div')
          overlay.setAttribute('aria-hidden', 'true')
          overlay.setAttribute('inert', '')
          Object.assign(overlay.style, { position:'fixed', left:rect.left+'px', top:rect.top+'px', width:rect.width+'px', height:rect.height+'px', zIndex:'100', pointerEvents:'none', overflow:'hidden', opacity:'1', transition:'opacity 300ms ease' })
          const copy = visibleStep.cloneNode(true) as HTMLElement
          sanitizeHandoffClone(copy)
          overlay.appendChild(copy)
          ownerDocument.body.appendChild(overlay)
          handoffOverlay = overlay
        }
        updateViewport()
        measureOpeningArt()
        update(at)
        if (!field) return
        const mounted = view!.performance.now()
        setStatus('loading', 'first-frame')
        trace?.mark('first-frame')
        failureReason = 'first-frame-failed'
        field.renderFrame()
        const drawn = view!.performance.now()
        if (attempt !== generation) return
        loading = false
        restoredDistance = -1
        shortViewportInset = undefined
        liveRoute?.activate()
        if (nativeChapters) restoreChapterPanels = mountChapterPanelRails(steps)
        track!.dataset.mineReady = 'true'
        scroll.measureChapters()
        frameSync.invalidate()
        if (!nativeChapters && heading && headingTop !== undefined) {
          const container = heading.closest<HTMLElement>('.mine-step-content')
          if (container) {
            const delta = headingTop - heading.getBoundingClientRect().top
            const transform = createHandoffTransform(container.style, view!.getComputedStyle(container).transform)
            handoffAnchor = { transform, step: visibleStep, delta, rawStart: scroll.rawDistance() }
            transform.set(delta)
          }
        }
        track!.dataset.mineStartupMs = String(Math.round(drawn - started))
        track!.dataset.mineReadyAtMs = String(Math.round(drawn))
        track!.dataset.mineImportMs = String(Math.round(imported - started))
        track!.dataset.mineDrawMs = String(Math.round(drawn - imported))
        track!.dataset.mineMountMs = String(Math.round(mounted - imported - handoffWaitMs))
        track!.dataset.mineFrameMs = String(Math.round(drawn - mounted))
        track!.dataset.mineHandoffWaitMs = String(Math.round(handoffWaitMs))
        track!.dataset.mineBuildProfile = JSON.stringify({ ...prepared.profile, terrainCache: cacheProfile })
        if (restoring || (at > 0 && !scroll.openingRunway())) scroll.jumpToDistance(at)
        else rememberPosition(scroll.distance())
        if (handoffOverlay) {
          const overlay = handoffOverlay
          view!.requestAnimationFrame(() => { overlay.style.opacity = '0' })
          view!.setTimeout(() => { overlay.remove(); if (handoffOverlay === overlay) handoffOverlay = undefined }, 350)
        }
        if (!nativeChapters && focusedStep && (focusedStep !== steps[active] ||
            liveRoute && focused?.closest('.mine-step-nav, .mine-entry-link'))) {
          const destination = steps[active].querySelector<HTMLElement>(currentLink) ??
            steps[active].querySelector<HTMLElement>('h1, h2, h3')
          if (destination) {
            if (destination.tabIndex < 0) destination.tabIndex = -1
            destination.focus({ preventScroll: true })
          }
        }
        setStatus('ready')
        if (!prepared.profile.terrainCacheHit) cache.scheduleWrite(prepared.scene.snapshotTerrain, scroll.isQuiet, state => {
          track!.dataset.mineTerrainCacheWrite = state
        })
        if (trace) void trace.finish().then(report => {
          if (startupTrace === trace) startupTrace = undefined
          if (report && attempt === generation) track!.dataset.mineStartupDiagnostics = JSON.stringify(report)
        })
      } catch {
        if (attempt === generation) fallBack(failureReason)
      } finally {
        if (trace && !track!.hasAttribute('data-mine-ready')) {
          trace.cancel()
          if (startupTrace === trace) startupTrace = undefined
        }
      }
    }

    function fallbackForEnvironment() {
      if (media.matches) return 'reduced-motion'
      if (!viewportOpening && stageHeight < minimumStageHeight(stageWidth)) return 'insufficient-viewport'
    }

    function environmentChanged() {
      if (failed) return
      const reason = fallbackForEnvironment()
      if (reason === 'insufficient-viewport') shortViewportInset = scroll.stickyTop()
      if (reason === environmentFallback) return
      environmentFallback = reason
      if (reason) {
        restoredDistance = -1
        setStatus('fallback', reason)
        stop()
      } else {
        setStatus('waiting', 'outside-preload-range')
        void start()
      }
    }

    function rememberPosition(distance: number) {
      if (nativeChapters) return
      const id = track!.id
      if (!id || !track!.hasAttribute('data-mine-ready')) return
      const history = view!.history
      const { psaMineTrack: saved, ...state } = history.state ?? {}
      const inside = scroll.withinLiveRange()
      if (inside ? saved?.id === id && saved.distance === distance && saved.route === liveRoute?.key : saved?.id !== id) return
      try {
        history.replaceState(inside ? { ...state, psaMineTrack: { id, distance, ...(liveRoute ? { route: liveRoute.key } : {}) } } : state, '')
      } catch {
        // History may be unavailable in the preview frame.
      }
    }

    environmentChanged()
    const stageObserver = new view.ResizeObserver(([{ contentRect }]) => {
      stageWidth = contentRect.width
      stageHeight = contentRect.height
      updateViewport()
      cropDirty = true
      environmentChanged()
      schedule()
    })
    stageObserver.observe(stage)
    const observer = new view.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) void start()
    }, { rootMargin: '400px' })
    observer.observe(track)
    renderHost.addEventListener('webglcontextlost', contextLost, true)
    media.addEventListener('change', environmentChanged)
    const openingObserver = openingLayout ? new view.ResizeObserver(openingLayoutChanged) : undefined
    if (openingLayout) openingObserver?.observe(openingLayout)
    if (viewportOpening) openingObserver?.observe(steps[0])
    if (marquee) openingObserver?.observe(marquee)
    measureOpeningArt()
    view.addEventListener('resize', openingLayoutChanged, { passive: true })
    ownerDocument.addEventListener('focusout', schedule)
    return () => {
      observer.disconnect()
      stageObserver.disconnect()
      stylesheet.remove()
      delete track.dataset.mineRenderer
      delete track.dataset.mineViewportOpening
      delete track.dataset.mineNativeLayout
      if (!hadOpeningAttribute) delete steps[0].dataset.mineOpeningViewport
      delete track.dataset.minePhase
      delete track.dataset.mineReason
      track.style.removeProperty('--mine-travel')
      track.style.removeProperty('--mine-opening-offset')
      track.style.removeProperty('--mine-opening-pin')
      stage.dataset.minePhase = 'mounting'
      delete stage.dataset.mineReason
      renderHost.removeEventListener('webglcontextlost', contextLost, true)
      media.removeEventListener('change', environmentChanged)
      view.removeEventListener('resize', openingLayoutChanged)
      ownerDocument.removeEventListener('focusout', schedule)
      openingObserver?.disconnect()
      steps[0].style.removeProperty('--mine-opening-art-top')
      scroll.dispose()
      stop(false)
      if (heroArt) renderHost.remove()
      heroArt?.remove()
      annotations.dispose()
      if (nativeOpening) stage.style.backgroundColor = originalBackground
      if (nativeOpening || viewportOpening) glowElement.hidden = false
    }
  }, [controls])

  return <div ref={root} aria-hidden="true" data-mine-phase="mounting" style={{ position: 'relative', height: 'var(--mine-view-height, 100svh)', overflow: 'var(--mine-stage-overflow, hidden)', pointerEvents: 'none', background: '#f8fafc' }}>
    <div ref={glow} style={{ position: 'absolute', top: 0, left: 0, width: '100%', aspectRatio: '1600 / 945', background: 'radial-gradient(ellipse 40% 50% at 76% 57%, #0094f8 0%, transparent 85%)' }} />
    <div ref={canvas} style={{ position: 'absolute', width: responsiveEnabled ? '100%' : route.website.width + '%', aspectRatio: '16 / 9', minHeight: responsiveEnabled ? undefined : '100%', left: 0, top: 0, transformOrigin: 'top left', transform: responsiveEnabled ? 'none' : `translate(${route.website.x}%, ${route.website.y}%)` }} />
  </div>
}
