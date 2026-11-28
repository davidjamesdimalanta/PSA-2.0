import type { GifCaptureSource, GifOptions } from './gifTypes'

/** Record the existing renderer. Encoding runs off-thread and holds only two RGBA frames. */
export async function exportGif(source: GifCaptureSource, options: GifOptions, signal: AbortSignal, onProgress: (value: number) => void) {
  const { width: sourceWidth, height: sourceHeight } = source.size()
  if (!sourceWidth || !sourceHeight) throw new Error('The preview is still loading.')
  const ratio = Math.min(1, options.maxSize / Math.max(sourceWidth, sourceHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(sourceWidth * ratio)); canvas.height = Math.max(1, Math.round(sourceHeight * ratio))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Image capture is unavailable in this browser.')
  const worker = new Worker(new URL('./gifEncoder.worker.ts', import.meta.url), { type: 'module' })
  const check = () => { signal.throwIfAborted(); if (document.hidden) throw new Error('Recording stopped because the Studio was hidden. Keep this tab visible while recording.') }
  const send = (data: object, transfer: Transferable[] = []) => new Promise<{ buffer?: ArrayBuffer }>((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); worker.removeEventListener('message', message); worker.removeEventListener('error', error); signal.removeEventListener('abort', abort) }
    const message = (e: MessageEvent) => { cleanup(); e.data.error ? reject(new Error(e.data.error)) : resolve(e.data) }
    const error = () => { cleanup(); reject(new Error('The GIF encoder could not start. Please try again.')) }
    const abort = () => { cleanup(); reject(new DOMException('Export cancelled', 'AbortError')) }
    const timer = window.setTimeout(() => { cleanup(); reject(new Error('GIF encoding timed out. Try a smaller size.')) }, 30000)
    worker.addEventListener('message', message); worker.addEventListener('error', error); signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) { abort(); return }
    worker.postMessage(data, transfer)
  })
  const snapshot = () => {
    check()
    // GIF has no partial alpha. Composite the preview over a white matte.
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height)
    source.draw(context)
    return context.getImageData(0, 0, canvas.width, canvas.height).data.buffer
  }
  try {
    let previous = snapshot(), previousTick = 0
    const start = performance.now(), duration = options.seconds * 1000, interval = 1000 / options.fps
    // Preserve elapsed time when a device cannot sustain the requested frame rate.
    while (performance.now() - start < duration) {
      const elapsed = performance.now() - start
      await new Promise<void>(resolve => window.setTimeout(resolve, Math.max(0, Math.min(duration, (Math.floor(elapsed / interval) + 1) * interval) - elapsed)))
      check()
      const now = performance.now() - start
      if (now >= duration) break
      const tick = Math.round(now / 10)
      if (tick >= Math.round(duration / 10)) break
      const next = snapshot()
      await send({ rgba: previous, width: canvas.width, height: canvas.height, delay: Math.max(10, (tick - previousTick) * 10) }, [previous])
      previous = next; previousTick = tick
      onProgress(Math.min(99, Math.round(now / duration * 100)))
    }
    check()
    await send({ rgba: previous, width: canvas.width, height: canvas.height, delay: Math.max(10, (Math.round(duration / 10) - previousTick) * 10) }, [previous])
    onProgress(100)
    const result = await send({ type: 'finish' })
    if (!result.buffer) throw new Error('The GIF encoder returned an empty file.')
    return new Blob([result.buffer], { type: 'image/gif' })
  } finally { worker.terminate(); canvas.width = canvas.height = 1 }
}
