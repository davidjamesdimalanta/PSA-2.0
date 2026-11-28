const storageKey = 'psa-mine-startup-diagnostics'
const workerSource = `
  const report = done => self.postMessage({ at: performance.timeOrigin + performance.now(), done })
  report(false)
  const heartbeat = setInterval(() => report(false), 50)
  self.onmessage = () => {
    clearInterval(heartbeat)
    report(true)
  }
`

type Interval = { start: number; end: number }
type Slice = Interval & { stage: string; subject?: string; stageMs: number }
type ImageState = { state: 'pending' | 'ready' | 'error'; observedAtMs?: number }
type WorkerState = 'starting' | 'running' | 'complete' | 'unavailable' | 'error' | 'timeout'

function duration(interval: Interval) {
  return interval.end - interval.start
}

function describe(gaps: Interval[]) {
  const ordered = gaps.map(duration).sort((a, b) => a - b)
  return {
    count: ordered.length,
    p90Ms: Math.round(ordered[Math.ceil(ordered.length * .9) - 1] ?? 0),
    maxMs: Math.round(ordered.at(-1) ?? 0),
  }
}

function longest<T extends Interval>(gaps: T[], gap: T) {
  gaps.push(gap)
  gaps.sort((a, b) => duration(b) - duration(a))
  if (gaps.length > 3) gaps.pop()
}

function overlappingGap(gaps: Interval[], interval: Interval) {
  let max: number | null = null
  for (const gap of gaps) {
    if (gap.start < interval.end && gap.end > interval.start) max = Math.max(max ?? 0, duration(gap))
  }
  return max === null ? null : Math.round(max)
}

const active = new WeakMap<HTMLElement, NonNullable<ReturnType<typeof startMineStartupDiagnostics>>>()

export function getMineStartupDiagnostics(host: HTMLElement) {
  return active.get(host)
}

export function startMineStartupDiagnostics(host: HTMLElement, openingImage?: HTMLImageElement | null) {
  const document = host.ownerDocument
  const view = document.defaultView
  if (!view) return
  try {
    if (view.sessionStorage.getItem(storageKey) !== '1') return
  } catch {
    return
  }
  active.get(host)?.cancel()

  const now = () => view.performance.now()
  const started = now()
  let ended = started
  let frame = 0
  let previousFrame = started
  let worker: Worker | undefined
  let workerURL: string | undefined
  let workerState: WorkerState = 'starting'
  let finishTimer = 0
  let stopped = false
  let imageState: ImageState = { state: 'pending' }
  const frames: Interval[] = []
  const workerGaps: Interval[] = []
  const workerTicks: { at: number; delivered: number }[] = []
  const waits: Interval[] = []
  const slices: Slice[] = []
  const stages: [number, string][] = []
  const visibility: [number, DocumentVisibilityState][] = [[Math.round(started), document.visibilityState]]
  let finishPromise: Promise<ReturnType<typeof report> | null> | undefined
  let resolveFinish: ((value: ReturnType<typeof report> | null) => void) | undefined

  function recordFrame() {
    const at = now()
    frames.push({ start: previousFrame, end: at })
    previousFrame = at
    frame = view!.requestAnimationFrame(recordFrame)
  }

  function recordVisibility() {
    visibility.push([Math.round(now()), document.visibilityState])
  }

  function observeImage(state: 'ready' | 'error') {
    if (imageState.state === 'pending') imageState = { state, observedAtMs: Math.round(now()) }
  }

  const imageLoaded = () => observeImage('ready')
  const imageFailed = () => observeImage('error')
  function readImage() {
    if (openingImage?.complete && openingImage.naturalWidth > 0) imageLoaded()
    else if (openingImage?.complete && openingImage.currentSrc) imageFailed()
  }

  function correlate(interval: Interval) {
    const ticks = workerTicks.filter(({ at }) => at >= interval.start && at <= interval.end)
    return {
      atMs: Math.round(interval.start),
      ms: Math.round(duration(interval)),
      frameGapMs: overlappingGap(frames, interval),
      workerGapMs: overlappingGap(workerGaps, interval),
      workerTicks: ticks.length,
      workerDeliveryMaxMs: ticks.length ? Math.round(Math.max(0, ...ticks.map(tick => tick.delivered - tick.at))) : null,
    }
  }

  function report() {
    return {
      startMs: Math.round(started),
      endMs: Math.round(ended),
      visibility,
      stages,
      image: openingImage ? imageState : undefined,
      frames: describe(frames),
      worker: {
        state: workerState,
        firstAtMs: workerTicks.length ? Math.round(workerTicks[0].at) : null,
        ...describe(workerGaps),
      },
      waits: waits.map(correlate),
      slices: slices.map(slice => ({
        ...correlate(slice),
        stage: slice.stage,
        subject: slice.subject,
        stageMs: Math.round(slice.stageMs),
      })),
    }
  }

  function closeWorker() {
    worker?.terminate()
    worker = undefined
    if (workerURL) view!.URL.revokeObjectURL(workerURL)
    workerURL = undefined
  }

  function stop() {
    stopped = true
    view!.cancelAnimationFrame(frame)
    view!.clearTimeout(finishTimer)
    document.removeEventListener('visibilitychange', recordVisibility)
    openingImage?.removeEventListener('load', imageLoaded)
    openingImage?.removeEventListener('error', imageFailed)
    closeWorker()
    if (active.get(host) === diagnostics) active.delete(host)
  }

  function settle(success: boolean) {
    if (stopped) return
    const result = success ? report() : null
    stop()
    resolveFinish?.(result)
  }

  const diagnostics = {
    mark(name: string) {
      if (!stopped) stages.push([Math.round(now()), name])
    },
    recordBuildSlice(start: number, end: number, stage: string, subject: string | undefined, stageMs: number) {
      if (!stopped) longest(slices, { start, end, stage, subject, stageMs })
    },
    recordPostedTask(start: number, end: number) {
      if (!stopped) longest(waits, { start, end })
    },
    finish() {
      if (finishPromise) return finishPromise
      if (stopped) return Promise.resolve(null)
      ended = now()
      readImage()
      frames.push({ start: previousFrame, end: ended })
      view.cancelAnimationFrame(frame)
      finishPromise = new Promise(resolve => {
        resolveFinish = resolve
        if (!worker) {
          settle(true)
          return
        }
        finishTimer = view.setTimeout(() => {
          workerState = 'timeout'
          settle(true)
        }, 500)
        try {
          worker.postMessage(null)
        } catch {
          workerState = 'error'
          settle(true)
        }
      })
      return finishPromise
    },
    cancel() {
      settle(false)
    },
  }

  active.set(host, diagnostics)
  readImage()
  openingImage?.addEventListener('load', imageLoaded)
  openingImage?.addEventListener('error', imageFailed)
  document.addEventListener('visibilitychange', recordVisibility)
  frame = view.requestAnimationFrame(recordFrame)
  try {
    workerURL = view.URL.createObjectURL(new view.Blob([workerSource], { type: 'text/javascript' }))
    worker = new view.Worker(workerURL, { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<{ at: number; done: boolean }>) => {
      const at = data.at - view.performance.timeOrigin
      const previous = workerTicks.at(-1)
      if (previous) workerGaps.push({ start: previous.at, end: at })
      workerTicks.push({ at, delivered: now() })
      workerState = data.done ? 'complete' : 'running'
      if (data.done) settle(true)
    }
    worker.onerror = event => {
      event.preventDefault()
      workerState = 'error'
      closeWorker()
      if (resolveFinish) settle(true)
    }
  } catch {
    workerState = 'unavailable'
    closeWorker()
  }
  return diagnostics
}
