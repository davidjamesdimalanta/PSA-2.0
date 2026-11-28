import { useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from './studio/kit/reduced-motion'
import { FeatureScene } from './studio/src/FeatureScene'
import { APInboxHero } from './studio/src/hero-ap-inbox'
import { APResolveHero } from './studio/src/hero-ap-resolve'
import { APProcessHero } from './studio/src/hero-ap-process'
import { pageShots } from './studio/src/page-shots'
import './product-feature-stageshow.css'
import './ap-gallery-layout.css'

const shots = new Map(Object.values(pageShots).flatMap(group => group.flatMap(shot =>
  shot.id ? [[shot.id, shot.title] as const] : [],
)))

const invoiceScenes = new Map<string, { Scene: typeof APInboxHero; title: string }>([
  ['ap-capture', { Scene: APInboxHero, title: 'Supplier invoices arrive in the inbox and OCR fills the invoice fields.' }],
  ['ap-resolve', { Scene: APResolveHero, title: 'Correct a missing purchase order and save an invoice note.' }],
  ['ap-process', { Scene: APProcessHero, title: 'Assign the Mining department and accept the invoice.' }],
])

function findMedia(element: HTMLElement) {
  // Astro islands render inside light DOM; locate the enclosing product shot slot directly.
  const slot = element.closest<HTMLElement>('.showcase-product-shot')
  if (!slot) return
  const panel = slot.parentElement
  if (!panel?.matches('.showcase-panel-frame')) return
  const frame = getComputedStyle(panel).display === 'contents' ? slot : panel
  const still = [...slot.children].find(child => !child.contains(element) && child instanceof HTMLElement)
  if (still instanceof HTMLElement) return { frame, slot, still }
}

export function ProductFeatureStageshow({ scene = '' }: { scene?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const invoice = invoiceScenes.get(scene)
  const title = invoice?.title ?? shots.get(scene)
  const InvoiceScene = invoice?.Scene
  const [replay, setReplay] = useState(0)

  useLayoutEffect(() => {
    const overlay = host.current
    if (!overlay) return
    const root = overlay.getRootNode()
    const island = root instanceof ShadowRoot ? root.host : overlay
    const gallery = island.closest('.showcase-tabs')
    if (!gallery) return
    let media = findMedia(overlay)
    // Designer and the shared-frame script can relocate a mounted island.
    // Rebind sizing and selection observers to its actual media container.
    const relocation = new MutationObserver(() => {
      const next = findMedia(overlay)
      if (next?.frame === media?.frame && next?.slot === media?.slot && next?.still === media?.still) return
      media = next
      setReplay(value => value + 1)
    })
    relocation.observe(gallery, { childList: true, subtree: true })
    return () => relocation.disconnect()
  }, [scene, reduced])

  useLayoutEffect(() => {
    if (!host.current) return
    const media = findMedia(host.current)
    if (!media) return
    const { slot } = media
    let wasHidden = slot.hidden
    const selection = new MutationObserver(() => {
      if (wasHidden && !slot.hidden) setReplay(value => value + 1)
      wasHidden = slot.hidden
    })
    selection.observe(slot, { attributes: true, attributeFilter: ['hidden'] })
    return () => selection.disconnect()
  }, [scene, reduced, replay])

  useLayoutEffect(() => {
    const overlay = host.current
    const stage = overlay?.querySelector<HTMLElement>('.ss-fit')
    if (!overlay || !stage) return
    const media = findMedia(overlay)
    if (!media) {
      // Allow the component to render by itself on the component canvas.
      overlay.dataset.standalone = ''
      return () => { delete overlay.dataset.standalone }
    }

    const { frame, still } = media
    const previousPosition = frame.style.position
    const previousVisibility = still.style.visibility
    if (getComputedStyle(frame).position === 'static') frame.style.position = 'relative'
    // Let the kit choose its wide or compact canvas and fill the available width.
    overlay.dataset.ssFill = ''
    const fit = () => {
      const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(frame)
      overlay.style.padding = [paddingTop, paddingRight, paddingBottom, paddingLeft].join(' ')
      const availableHeight = overlay.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)
      const stageHeight = parseFloat(stage.style.height)
      const ready = stage.offsetWidth > 0 && stageHeight > 0 && availableHeight > 0
      // Fit the full canvas, including the cursor and any surfaces that animate in.
      if (ready) stage.style.scale = String(Math.min(1, availableHeight / stageHeight))
      overlay.toggleAttribute('data-ready', ready)
      still.style.visibility = ready ? 'hidden' : previousVisibility
    }

    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    observer.observe(frame)
    fit()
    return () => {
      observer.disconnect()
      delete overlay.dataset.ready
      delete overlay.dataset.ssFill
      overlay.style.removeProperty('padding')
      stage.style.removeProperty('scale')
      still.style.visibility = previousVisibility
      frame.style.position = previousPosition
    }
  }, [scene, reduced, replay])

  if (!title || reduced) return null
  return (
    <div ref={host} className="feature-stageshow" data-stageshow={scene} role="img" aria-label={title}>
      <div ref={node => { if (node) node.inert = true }} className="feature-stageshow__scene">
        {InvoiceScene
          ? <InvoiceScene key={replay} />
          : <FeatureScene key={`${scene}-${replay}`} id={scene} />}
      </div>
    </div>
  )
}
