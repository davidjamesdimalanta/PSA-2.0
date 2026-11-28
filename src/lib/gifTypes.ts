export type GifCaptureSource = {
  size: () => { width: number; height: number }
  draw: (context: CanvasRenderingContext2D) => void
}
export type GifOptions = { seconds: number; fps: number; maxSize: number }

export type GifSettings = { duration: string; fps: number; maxSize: number }
export const defaultGifSettings: GifSettings = { duration: 'auto', fps: 15, maxSize: 640 }
