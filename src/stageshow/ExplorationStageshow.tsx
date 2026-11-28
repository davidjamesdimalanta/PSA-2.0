import { useEffect, useRef, useState } from 'react'
import { Narrative } from './narratives'

export type Scene = 'project' | 'commitments' | 'invoices' | 'expenditure'
export const sceneDescriptions: Record<Scene, string> = {
  project: 'Illustrative project setup for EX-26, including drilling, assays and field logistics budgets.',
  commitments: 'Illustrative purchase order PO-1042 and open project commitments for EX-26.',
  invoices: 'Illustrative supplier invoice INV-210, purchase order PO-1042 and EX-26 project transactions.',
  expenditure: 'Illustrative EX-26 budget, actual costs and open orders by activity.',
}

export function ExplorationStageshow({ scene = 'project' }: { scene?: Scene }) {
  const host = useRef<HTMLDivElement>(null)
  const [generation, setGeneration] = useState(0)
  useEffect(() => {
    const el = host.current
    if (!el) return
    let shown = false
    let seen = false
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !shown) {
        if (seen) setGeneration(n => n + 1)
        seen = true
      }
      shown = entry.isIntersecting
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [scene])
  return <div ref={host} role="img" aria-label={sceneDescriptions[scene]}><Narrative key={`${scene}-${generation}`} id={scene} /></div>
}
