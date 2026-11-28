export const MAX_PIXELS = 9_200_000
export function frameBounds(span) {
  if (!Number.isFinite(span) || span <= 0) throw new RangeError('Invalid scene span')
  const horizontal = Math.max(span, span * .58 * 16 / 9)
  return { left: -horizontal / 2, right: horizontal / 2, top: horizontal * 9 / 32, bottom: -horizontal * 9 / 32 }
}
/** Crop a uniformly scaled 16:9 frame to the stage without widening the view. */
export function coverFrame(width, height, placement) {
  const fullWidth = Math.max(width * placement.width / 100, width, height * 16 / 9)
  const fullHeight = fullWidth * 9 / 16
  const offset = (full, visible, shift) => {
    const spare = Math.max(0, full - visible)
    return Math.max(0, Math.min(spare, spare / 2 - full * shift / 100))
  }
  const frame = {
    fullWidth,
    fullHeight,
    offsetX: offset(fullWidth, width, placement.x),
    offsetY: offset(fullHeight, height, placement.y),
    width,
    height,
  }
  if (placement.opening) {
    const { fullWidth: openingWidth, offsetX, offsetY, blend } = placement.opening
    const mix = (from, to) => from + (to - from) * blend
    frame.fullWidth = mix(openingWidth, frame.fullWidth)
    frame.fullHeight = frame.fullWidth * 9 / 16
    frame.offsetX = mix(offsetX, frame.offsetX)
    frame.offsetY = mix(offsetY, frame.offsetY)
  }
  return frame
}
export function drawingBuffer(width, height, dpr, maxWidth=Infinity, maxHeight=Infinity) {
  if (![width,height,dpr].every(value => Number.isFinite(value) && value > 0)) throw new RangeError('Invalid canvas dimensions or pixel ratio')
  const ratio = Math.min(dpr, 2, Math.sqrt(MAX_PIXELS / (width * height)), maxWidth / width, maxHeight / height)
  return { width, height, ratio, pixelWidth: Math.floor(width * ratio), pixelHeight: Math.floor(height * ratio) }
}
export function watchPixelRatio(view, callback) {
  let query, previous = view.devicePixelRatio || 1
  const arm = () => {
    query?.removeEventListener('change', check)
    query = view.matchMedia(`(resolution: ${previous}dppx)`)
    query.addEventListener('change', check)
  }
  const check = () => {
    const next=view.devicePixelRatio || 1
    if(next===previous)return
    previous=next;arm();callback()
  }
  arm()
  view.addEventListener('focus',check)
  view.document.addEventListener('visibilitychange',check)
  view.visualViewport?.addEventListener('resize',check)
  // Some emulation/display paths change DPR without delivering a media event.
  // Poll only while visible; no DOM geometry or frame-loop reads are involved.
  const timer=view.setInterval(()=>{if(!view.document.hidden)check()},1000)
  return () => {query?.removeEventListener('change',check);view.removeEventListener('focus',check);view.document.removeEventListener('visibilitychange',check);view.visualViewport?.removeEventListener('resize',check);view.clearInterval(timer)}
}
