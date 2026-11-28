export function hexToRgb(hex: string) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) }
export function rgbToHex(rgb: number[]) { return '#' + rgb.map(n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('').toUpperCase() }
export function hexToHsv(hex: string) {
  const [r, g, b] = hexToRgb(hex).map(n => n / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, max === 0 ? 0 : d / max, max]
}
export function hsvToHex(h: number, s: number, v: number) {
  const f = (n: number) => { const k = (n + h / 60) % 6; return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) }
  return rgbToHex([f(5), f(3), f(1)])
}
export function hexToHsl(hex: string) {
  const [h, s, v] = hexToHsv(hex), l = v * (1 - s / 2)
  return [h, l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l), l]
}
export function hslToHex(h: number, s: number, l: number) { const v = l + s * Math.min(l, 1 - l); return hsvToHex(h, v === 0 ? 0 : 2 * (1 - l / v), v) }
