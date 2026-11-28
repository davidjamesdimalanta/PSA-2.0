// Preserve the Figma 9432:686 tracks and extend only the opening photo hold.
export const ridgeSourceDuration = 1.9
export const ridgeHold = .2109 * ridgeSourceDuration * 3
export const ridgeDelay = ridgeHold - .2109 * ridgeSourceDuration
export const ridgeDuration = ridgeSourceDuration + ridgeDelay
export const ridgeTracks = {
  trace: { times: [0, .2109, .6057, 1], values: [.001 / 896, .001 / 896, 1, 1], easing: [[0, 0, 1, 1], [.42, 0, .58, 1], [0, 0, 1, 1]] },
  photo: { times: [0, .2109, .3155, 1], values: [1, 1, 0, 0], easing: [[0, 0, 1, 1], [.511, .16, 1, .357], [0, 0, 1, 1]] },
  opacity: { times: [0, .6057, .6767, 1], values: [0, 0, 1, 1], easing: [[0, 0, 1, 1], [0, 0, .58, 1], [0, 0, 1, 1]] },
  scale: { times: [0, .6057, 1], values: [.001, .001, 1], easing: [[0, 0, 1, 1], [0, 0, .58, 1]] },
} as const
const clamp = (x: number) => Math.min(1, Math.max(0, x))
function cubic(t: number, a: number, b: number) { const s=1-t;return 3*s*s*t*a+3*s*t*t*b+t*t*t }
export function ridgeTrack(track: typeof ridgeTracks[keyof typeof ridgeTracks], seconds: number) {
  const t=clamp(Math.max(0, seconds-ridgeDelay)/ridgeSourceDuration)
  for(let i=0;i<track.times.length-1;i++)if(t<=track.times[i+1]){
    const progress=clamp((t-track.times[i])/(track.times[i+1]-track.times[i])),[x1,y1,x2,y2]=track.easing[i]
    let low=0,high=1
    for(let n=0;n<22;n++){const middle=(low+high)/2;if(cubic(middle,x1,x2)<progress)low=middle;else high=middle}
    const eased=progress===0||progress===1?progress:cubic((low+high)/2,y1,y2)
    return track.values[i]+(track.values[i+1]-track.values[i])*eased
  }
  return track.values[track.values.length-1]
}
