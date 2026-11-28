import type { ColorBinding } from './semanticColors'
export type FillStop = { id: string; position: number; color: string; opacity: number; binding?: ColorBinding }
export type FillPoint = { x: number; y: number }
export type ColorFill = { type: 'solid' | 'linear' | 'radial'; stops: FillStop[]; start: FillPoint; end: FillPoint; width: FillPoint }
export function createGradient(color: string, opacity: number, binding?: ColorBinding): ColorFill {
  return { type: 'linear', start: { x: 0, y: .5 }, end: { x: 1, y: .5 }, width: { x: 0, y: 1 }, stops: [
    { id: crypto.randomUUID(), position: 0, color, opacity, binding },
    { id: crypto.randomUUID(), position: 1, color, opacity: 0, binding },
  ] }
}
export function sortedStops(fill: ColorFill) { return [...fill.stops].sort((a, b) => a.position - b.position) }
export function stopCss(stop: FillStop) { return `${stop.color}${Math.round(stop.opacity * 255).toString(16).padStart(2, '0')}` }
export function fillRampCss(fill: ColorFill) { return `linear-gradient(90deg, ${sortedStops(fill).map(s => `${stopCss(s)} ${s.position * 100}%`).join(',')})` }
export function sampleStop(fill: ColorFill, position: number): FillStop {
  const stops = sortedStops(fill)
  const right = stops.findIndex(s => s.position > position)
  const a = stops[Math.max(0, right < 0 ? stops.length - 1 : right - 1)], b = stops[right < 0 ? stops.length - 1 : right]
  const t = a === b ? 0 : Math.max(0, Math.min(1, (position - a.position) / Math.max(.00001, b.position - a.position)))
  const color = '#' + [1, 3, 5].map(i => Math.round(parseInt(a.color.slice(i, i + 2), 16) * (1 - t) + parseInt(b.color.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('').toUpperCase()
  return { id: crypto.randomUUID(), position, color, opacity: a.opacity * (1 - t) + b.opacity * t }
}
