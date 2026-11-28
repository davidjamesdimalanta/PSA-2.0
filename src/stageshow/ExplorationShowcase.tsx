import { useLayoutEffect, useRef, useState } from 'react'
import { sceneDescriptions } from './ExplorationStageshow'
import { Narrative } from './narratives'
import './exploration-showcase.css'

const scenes = ['project', 'commitments', 'invoices'] as const
const marker = '[data-exploration-gallery]'
const selection = 'data-active-exploration-panel'

function findGallery(node: HTMLElement): HTMLElement | null {
  // Webflow mounts the component in a shadow root. The native slot stays in
  // the page DOM, so use its host to cross the boundary.
  for (let element: Element | null = node; element;) {
    const gallery = element.closest<HTMLElement>(marker)
    if (gallery) return gallery
    const root = element.getRootNode()
    element = root instanceof ShadowRoot ? root.host : null
  }
  return null
}

export function ExplorationShowcase() {
  const ref = useRef<HTMLDivElement>(null)
  const [{ panel, entered }, setSelection] = useState({ panel: 0, entered: false })

  useLayoutEffect(() => {
    const gallery = ref.current && findGallery(ref.current)
    if (!gallery) return
    const readPanel = () => {
      const value = Number(gallery.getAttribute(selection))
      return Number.isInteger(value) && value >= 0 && value < scenes.length ? value : 0
    }

    setSelection({ panel: readPanel(), entered: false })
    const observer = new MutationObserver(() => {
      const next = readPanel()
      setSelection(previous => previous.panel === next ? previous : { panel: next, entered: true })
    })
    observer.observe(gallery, { attributes: true, attributeFilter: [selection] })
    return () => observer.disconnect()
  }, [])

  return (
    <div className="exploration-showcase" ref={ref}>
      {scenes.map((scene, index) => {
        const active = index === panel
        return (
          <div
            key={scene}
            className="exploration-showcase-scene"
            data-exploration-scene={scene}
            data-active={active}
            data-enter={active && entered}
            role="img"
            aria-label={sceneDescriptions[scene]}
            aria-hidden={!active}
          >
            <Narrative id={scene} active={active} />
          </div>
        )
      })}
    </div>
  )
}
