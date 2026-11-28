import { GIFEncoder, quantize, applyPalette } from 'gifenc'

const encoder = GIFEncoder()
self.onmessage = (event: MessageEvent) => {
  try {
    if (event.data.type === 'finish') {
      encoder.finish()
      const buffer = new Uint8Array(encoder.bytes()).buffer
      self.postMessage({ buffer }, { transfer: [buffer] })
    } else {
      const { rgba, width, height, delay } = event.data
      const data = new Uint8Array(rgba)
      const palette = quantize(data, 256)
      encoder.writeFrame(applyPalette(data, palette), width, height, { palette, delay, repeat: 0 })
      self.postMessage({ ok: true })
    }
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'GIF encoding failed.' })
  }
}
