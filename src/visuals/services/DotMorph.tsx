import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useReducedMotion } from '../../studio/useReducedMotion'
import { createDotField, type DotSurface } from './createDotField'
import { buildStudy, type ServiceStudy, type StudyId } from './studies'
import type { Capability } from './capabilities'
import './dot-morph.css'

type Props = { capability: Capability; replay?: number; endpoint?: 'start' | 'end'; surface?: DotSurface; gridBackdrop?: RefObject<HTMLCanvasElement | null>; study?: ServiceStudy; onSettled?: (id: StudyId, replay: number) => void }

export default function DotMorph({ capability, replay = 0, endpoint, surface = 'dark', gridBackdrop, study, onSettled }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const field = useRef<ReturnType<typeof createDotField>>(null)
  const lastReplay = useRef<number | null>(null)
  const reduced = useReducedMotion()
  const geometry = useMemo(() => study ?? buildStudy(capability.id), [study, capability.id])

  useLayoutEffect(() => {
    field.current = createDotField(canvas.current!, surface, gridBackdrop?.current ?? undefined)
    return () => {
      field.current?.dispose()
      field.current = null
      lastReplay.current = null
    }
  }, [surface, gridBackdrop])

  useLayoutEffect(() => {
    const { start, end, grid, linework } = geometry
    field.current?.setGrid(grid)
    const settled = () => onSettled?.(capability.id, replay)
    if (endpoint === 'start') field.current?.show(start)
    else if (endpoint === 'end' || reduced) {
      field.current?.show(end, linework)
      settled()
    }
    else {
      const playStudy = lastReplay.current !== replay
      field.current?.morph(capability.id, end, linework, playStudy ? start : undefined, settled)
    }
    lastReplay.current = replay
  }, [capability.id, endpoint, geometry, reduced, replay, surface, gridBackdrop, onSettled])

  return <div className="service-dot-field" data-surface={surface}>
    <canvas ref={canvas} role="img" aria-label={capability.visual} data-service-visual={capability.id}/>
  </div>
}
