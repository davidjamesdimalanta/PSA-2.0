import { milestoneDistance } from '../studio/mineWebsite'
import { createOpeningProgress } from './opening-progress.mjs'
import type { LiveRoute } from './live-route'
import { createChapterController } from './chapter-controller.mjs'

const settleDelay = 180
const interruptEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown']

export function bindMineScroll(track: HTMLElement, steps: HTMLElement[], update: () => void, settled: (distance: number) => void, nativeNavigation?: () => void, liveRoute?: LiveRoute, exitNavigation?: (destination: HTMLElement) => void, nativeChapters = false) {
  const nativeSteps = liveRoute?.nativeSteps ?? steps
  const view = track.ownerDocument.defaultView!
  const travel = milestoneDistance * (steps.length - 1)
  const beforeMain = track.closest('.page-canvas')?.previousElementSibling
  const navigation = beforeMain?.matches('.product-page-navigation[data-product-navigation]') ? beforeMain : null
  let stickyTop = 0
  let timer = 0
  let previousY = view.scrollY
  let lastScrollActivity = -Infinity
  let touching = false
  let nativeScrollSettled = true
  let onNativeIdle: (() => void) | undefined
  let requestedStep: number | null = null
  const clearRequestedStep = () => { requestedStep = null }

  let openingRunway = 0
  const requestedFinalDistance = Number(track.getAttribute('data-mine-final-distance'))
  const finalDistance = Number.isFinite(requestedFinalDistance) && requestedFinalDistance > 0
    ? Math.min(milestoneDistance, requestedFinalDistance) : milestoneDistance
  const progress = createOpeningProgress(steps.length - 1, milestoneDistance, finalDistance)
  const ready = () => track.hasAttribute('data-mine-ready')
  const rawDistance = () => stickyTop + view.scrollY - trackDocumentTop
  function updateLiveTravel() {
    if (openingRunway > 0) track.style.setProperty('--mine-live-travel', progress.remainingTravel(openingRunway) + 'px')
    else track.style.removeProperty('--mine-live-travel')
  }
  // Cache the track's document position; scrolling itself does not change it.
  // Measure only after observed layout changes, never on each scroll frame.
  let trackDocumentTop = track.getBoundingClientRect().top + view.scrollY
  const chapters = nativeChapters ? createChapterController(steps, track) : undefined
  function measureChapters() {
    chapters?.measure()
  }
  let measureFrame = 0
  function schedulePositionMeasure() {
    if (measureFrame) return
    measureFrame = view.requestAnimationFrame(() => {
      measureFrame = 0
      const previousRaw = rawDistance()
      trackDocumentTop = track.getBoundingClientRect().top + view.scrollY
      const nextRaw = rawDistance()
      if (nativeChapters) {
        measureChapters()
        update()
        return
      }
      if (nextRaw === previousRaw) return
      if (ready() && openingRunway > 0) {
        progress.preserve(previousRaw, openingRunway, nextRaw, openingRunway)
        updateLiveTravel()
      }
      update()
    })
  }
  const positionObserver = new view.ResizeObserver(schedulePositionMeasure)
  if (nativeChapters) for (const step of steps) positionObserver.observe(step)
  const positionMutations = new view.MutationObserver(schedulePositionMeasure)
  let ancestor: Element | null = track
  while (ancestor?.parentElement) {
    const parent: HTMLElement = ancestor.parentElement
    positionObserver.observe(parent)
    positionMutations.observe(parent, { attributes: true, attributeFilter: nativeChapters ? ['class', 'hidden'] : ['class', 'style', 'hidden'], childList: true })
    for (let previous = ancestor.previousElementSibling; previous; previous = previous.previousElementSibling) {
      positionObserver.observe(previous)
      positionMutations.observe(previous, { attributes: true, attributeFilter: ['class', 'style', 'hidden'], subtree: true, childList: true })
    }
    ancestor = parent
  }
  view.addEventListener('resize', schedulePositionMeasure, { passive: true })
  view.visualViewport?.addEventListener('resize', schedulePositionMeasure, { passive: true })
  track.ownerDocument.addEventListener('load', schedulePositionMeasure, true)
  track.ownerDocument.fonts?.addEventListener('loadingdone', schedulePositionMeasure)
  const distance = () => {
    if (chapters) return chapters.position(rawDistance()) * milestoneDistance
    return progress.distance(rawDistance(),openingRunway) ?? -1
  }
  // distance() is intentionally clamped for scene sampling. Use raw geometry
  // when deciding whether teardown should restore a walkthrough step.
  const withinLiveRange = () => openingRunway > 0 && rawDistance() >= 0 &&
    rawDistance() <= (chapters ? chapters.end() : progress.targetRaw(travel, openingRunway))
  const logo = steps[0].querySelector<HTMLElement>(':scope > [data-mine-marquee]')
  const hero = steps[0].querySelector<HTMLElement>(':scope > [data-mine-hero]')
  function measureOpening() {
    const previous = openingRunway, raw = rawDistance()
    const measured = logo && hero ? logo.getBoundingClientRect().bottom - track.getBoundingClientRect().top : 0
    openingRunway = Number.isFinite(measured) && measured > 0 ? measured : 0
    if (!nativeChapters && ready() && previous > 0 && openingRunway > 0 && previous !== openingRunway) {
      progress.preserve(raw, previous, raw, openingRunway)
    }
    track.style.setProperty('--mine-opening-runway', openingRunway + 'px')
    if (nativeChapters) measureChapters()
    else updateLiveTravel()
  }
  measureOpening()
  const openingObserver = new view.ResizeObserver(() => { measureOpening(); update() })
  openingObserver.observe(steps[0])
  if (logo) openingObserver.observe(logo)
  if (hero) openingObserver.observe(hero)
  view.addEventListener('resize', measureOpening, { passive: true })

  function measureNavigation() {
    if (!navigation) return
    const previousRaw = rawDistance()
    const style = view.getComputedStyle(navigation)
    stickyTop = style.position === 'sticky'
      ? navigation.getBoundingClientRect().height + (parseFloat(style.top) || 0)
      : 0
    track.style.setProperty('--mine-nav-inset', stickyTop + 'px')
    if (!nativeChapters && ready() && openingRunway > 0) {
      const nextRaw = rawDistance()
      progress.preserve(previousRaw, openingRunway, nextRaw, openingRunway)
      updateLiveTravel()
    }
  }

  measureNavigation()
  const navigationObserver = navigation ? new view.ResizeObserver(() => {
    measureNavigation()
    update()
  }) : null
  if (navigation) navigationObserver?.observe(navigation)

  function stop() {
    clearRequestedStep()
    view.clearTimeout(timer)
    previousY = view.scrollY
    settleNativeScroll()
  }

  function settleNativeScroll() {
    nativeScrollSettled = true
    const resume = onNativeIdle
    onNativeIdle = undefined
    resume?.()
  }

  function finish() {
    if (touching) return
    view.clearTimeout(timer)
    if (!ready()) {
      settleNativeScroll()
      return
    }
    // Match Development: the visitor owns the document position. Record it at
    // rest without pulling the page toward a camera stop after wheel or touch.
    if (openingRunway > 0) settled(distance())
  }

  const hasScrollEnd = 'onscrollend' in view.document
  function queueFinish() {
    if (hasScrollEnd && ready()) return
    view.clearTimeout(timer)
    timer = view.setTimeout(finish, settleDelay)
  }

  function scroll() {
    const current = view.scrollY
    if (current !== previousY) lastScrollActivity = view.performance.now()
    if (!ready() && current !== previousY) nativeScrollSettled = false
    previousY = current
    update()
    queueFinish()
  }

  function touchStart() {
    touching = true
    lastScrollActivity = view.performance.now()
    view.clearTimeout(timer)
  }
  function touchEnd() {
    touching = false
    lastScrollActivity = view.performance.now()
    queueFinish()
  }

  function hashTarget(hash: string) {
    return track.ownerDocument.getElementById(hash.slice(1))
  }

  function stepFromHash(hash: string) {
    const step = hashTarget(hash)?.closest<HTMLElement>('[data-mine-step]')
    const nativeIndex = step ? nativeSteps.indexOf(step) : -1
    if (!ready() || !liveRoute) return nativeIndex
    return nativeIndex >= 0 ? liveRoute.liveIndex(nativeIndex) : liveRoute.addedIndex(hash)
  }

  function jumpToDistance(at: number) {
    if (openingRunway <= 0) { update(); return }
    stop()
    requestedStep = Math.round(at / milestoneDistance)
    const target = chapters ? chapters.start(requestedStep) : progress.targetRaw(at, openingRunway)
    if (!Number.isFinite(target)) return
    view.scrollTo({ top: view.scrollY + target - rawDistance(), behavior: 'instant' })
    update()
    settled(distance())
  }

  function hashChanged() {
    if (ready() && openingRunway <= 0) { update(); return }
    if (!ready()) {
      nativeNavigation?.()
      return
    }
    const index = stepFromHash(view.location.hash)
    if (index >= 0) jumpToDistance(index * milestoneDistance)
  }

  function scrollToNativeTarget(hash: string) {
    hashTarget(hash)?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }

  function alignInitialNativeFragment() {
    const navigationEntry = view.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (navigationEntry?.type !== 'navigate') return
    const hash = view.location.hash
    const target = hashTarget(hash)
    const added = liveRoute?.addedIndex(hash) ?? -1
    if (!target && liveRoute && added >= 0) {
      liveRoute.fallbackStep(added).scrollIntoView({ block: 'start', behavior: 'instant' })
      return
    }
    if (!target?.matches('.mine-step, #requirements, .mine-step-content[id]') || stepFromHash(hash) < 0) return

    // The canvas can insert its content after the browser attempts the initial anchor jump.
    if (Math.abs(view.scrollY) <= 1 || (stickyTop > 0 && Math.abs(target.getBoundingClientRect().top) <= 1)) {
      scrollToNativeTarget(hash)
    }
  }

  function focusNativeElement(element: HTMLElement) {
    element.focus({ preventScroll: true })
    if (element.ownerDocument.activeElement !== element) return
    const { top, bottom } = element.getBoundingClientRect()
    const topEdge = stickyTop + 8
    const bottomEdge = view.innerHeight - 8
    const offset = top < topEdge ? top - topEdge : bottom > bottomEdge ? bottom - bottomEdge : 0
    if (offset) view.scrollBy({ top: offset, behavior: 'instant' })
  }

  function focusStepHeading(step: HTMLElement, reveal = false) {
    view.requestAnimationFrame(() => {
      const heading = step.querySelector<HTMLElement>('h1,h2,h3')
      if (!heading) return
      heading.tabIndex = -1
      if (reveal && !ready()) focusNativeElement(heading)
      else heading.focus({ preventScroll: true })
    })
  }

  function click(event: MouseEvent) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const target = event.target
    if (!(target instanceof view.Element)) return
    const link = target.closest<HTMLAnchorElement>('a[href^="#"]')
    if (!link) return
    const index = stepFromHash(link.hash)
    if (index < 0) {
      const destination = hashTarget(link.hash)
      if (!destination || track.contains(destination) || !link.closest('[data-mine-page-navigation]')) return
      event.preventDefault()
      event.stopPropagation()
      exitNavigation?.(destination)
      if (link.hash !== view.location.hash) view.history.pushState(null, '', link.hash)
      destination.scrollIntoView({ block: 'start', behavior: 'instant' })
      if (event.detail === 0) {
        const heading = destination.querySelector<HTMLElement>('h1,h2,h3')
        if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }) }
      }
      return
    }
    const live = ready()
    if (live && openingRunway <= 0) { update(); return }
    if (!live) nativeNavigation?.()
    const step = (live ? steps : nativeSteps)[index]
    const progressLink = link.closest('.mine-step-nav')
    if (!live && !progressLink && !link.matches('.mine-entry-link')) {
      if (event.detail === 0) focusStepHeading(step)
      return
    }
    event.preventDefault()
    event.stopPropagation()
    // Preserve fragment history for native and page navigation links.
    if (!live || !progressLink) {
      if (link.hash !== view.location.hash) view.history.pushState(null, '', link.hash)
    }
    if (live) jumpToDistance(index * milestoneDistance)
    else scrollToNativeTarget(link.hash)

    if (event.detail !== 0) return
    if (!live || !progressLink) { focusStepHeading(step, !live); return }
    view.requestAnimationFrame(() => {
      if (requestedStep !== index || !ready()) return
      const current = step.querySelector<HTMLElement>(liveRoute ? '[data-mine-live-nav] [aria-current="step"]' : '[aria-current="step"]')
      if (current) current.focus({ preventScroll: true })
      else focusStepHeading(step)
    })
  }

  view.addEventListener('scroll', scroll, { passive: true })
  view.document.addEventListener('scrollend', finish)
  view.addEventListener('touchstart', touchStart, { passive: true })
  view.addEventListener('touchend', touchEnd, { passive: true })
  view.addEventListener('touchcancel', touchEnd, { passive: true })
  view.addEventListener('hashchange', hashChanged)
  view.document.addEventListener('click', click, true)
  for (const event of interruptEvents) view.addEventListener(event, clearRequestedStep, { capture: true, passive: true })
  alignInitialNativeFragment()

  return {
    distance,
    rawDistance,
    withinLiveRange,
    requestedStep: () => requestedStep,
    // Browsers round programmatic scroll targets to device pixels. Compare
    // physical page geometry with the same 1px tolerance as native anchors.
    atExit: () => openingRunway > 0 && rawDistance() >= (chapters ? chapters.start(steps.length - 1) : progress.targetRaw(travel, openingRunway)) - 1,
    documentTop: () => trackDocumentTop,
    measureChapters,
    adopt(index: number) {
      const result = progress.adopt(rawDistance(), openingRunway, index)
      updateLiveTravel()
      return result
    },
    openingRunway: () => openingRunway,
    stickyTop: () => stickyTop,
    travel,
    stepFromHash,
    focusNativeElement,
    isQuiet: () => !touching && view.performance.now() - lastScrollActivity >= 400,
    waitForNativeIdle() {
      if (!touching && nativeScrollSettled) return
      return new Promise<void>(resolve => { onNativeIdle = resolve })
    },
    jumpToDistance,
    stop,
    dispose() {
      stop()
      navigationObserver?.disconnect()
      openingObserver.disconnect()
      view.removeEventListener('resize', measureOpening)
      positionObserver.disconnect()
      positionMutations.disconnect()
      view.cancelAnimationFrame(measureFrame)
      view.removeEventListener('resize', schedulePositionMeasure)
      view.visualViewport?.removeEventListener('resize', schedulePositionMeasure)
      track.ownerDocument.removeEventListener('load', schedulePositionMeasure, true)
      track.ownerDocument.fonts?.removeEventListener('loadingdone', schedulePositionMeasure)
      track.style.removeProperty('--mine-nav-inset')
      track.style.removeProperty('--mine-opening-runway')
      track.style.removeProperty('--mine-live-travel')
      view.removeEventListener('scroll', scroll)
      view.document.removeEventListener('scrollend', finish)
      view.removeEventListener('touchstart', touchStart)
      view.removeEventListener('touchend', touchEnd)
      view.removeEventListener('touchcancel', touchEnd)
      view.removeEventListener('hashchange', hashChanged)
      view.document.removeEventListener('click', click, true)
      for (const event of interruptEvents) view.removeEventListener(event, clearRequestedStep, true)
    },
  }
}
