import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useArtefactLibrary } from '../mine-site/useArtefactLibrary'
import type { ArtefactOverrides } from '../mine-site/artefactSettings'
import { createQuestionLoop, type QuestionLoopHandle } from './createQuestionLoop'
import { storyFor, type CardId } from './stories'

export const QuestionLoop = forwardRef<QuestionLoopHandle | null, { id: CardId; speed?: number; annotations?: boolean; paused?: boolean; frozenLibrary?: ArtefactOverrides }>(function QuestionLoop({ id, speed = 1, annotations = true, paused = false, frozenLibrary }, ref) {
  const host = useRef<HTMLDivElement>(null), runtime = useRef<QuestionLoopHandle | null>(null), [error, setError] = useState('')
  const shared = useArtefactLibrary(), library = frozenLibrary ?? shared
  const initial = useRef({ speed, annotations, library })
  useImperativeHandle(ref, () => ({
    configure: next => runtime.current?.configure(next), pause: value => runtime.current?.pause(value), seek: seconds => runtime.current?.seek(seconds), dispose: () => runtime.current?.dispose(),
    capture: (...args) => { if (!runtime.current) throw Error('Loop is loading'); return runtime.current.capture(...args) },
    inspect: () => { if (!runtime.current) throw Error('Loop is loading'); return runtime.current.inspect() },
  }), [])
  useEffect(() => {
    try {
      runtime.current = createQuestionLoop(host.current!, storyFor(id), initial.current)
      if (import.meta.env.DEV) Object.assign(host.current!, { __questionLoop: runtime.current })
      runtime.current.pause(paused); setError('')
    } catch (e) { setError(String(e)) }
    return () => { runtime.current?.dispose(); runtime.current = null; if (host.current) delete (host.current as HTMLDivElement & { __questionLoop?: unknown }).__questionLoop }
  }, [id])
  useEffect(() => runtime.current?.configure({ speed, annotations, library }), [speed, annotations, library, id])
  useEffect(() => runtime.current?.pause(paused), [paused, id])
  return <div ref={host} data-question-loop={id} role="img" aria-label={`${storyFor(id).name}: ${storyFor(id).annotations.map(a => a.record).join(', ')}`} style={{ position: 'relative', width: '100%', height: '100%' }}>{error && <p role="alert" data-scene-error={error}>{error}</p>}</div>
})
