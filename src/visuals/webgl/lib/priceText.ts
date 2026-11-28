import latoBoldUrl from '@fontsource/lato/files/lato-latin-700-normal.woff2?url'
import type { PriceConfig } from '../config/validatePriceConfig'
import { samplePriceMask } from './priceGeometry'

let fontReady: Promise<FontFace> | undefined
export async function buildPriceText(config: PriceConfig) {
  fontReady ??= new FontFace('Price Lato', `url("${latoBoldUrl}")`, { weight: '700', style: 'normal' }).load()
  const font = await fontReady
  document.fonts.add(font)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Could not create the Lato Bold text mask.')
  const fontStyle = '700 320px "Price Lato"'
  context.font = fontStyle
  const metrics = context.measureText(config.text)
  canvas.width = Math.ceil(metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight) + 4
  canvas.height = Math.ceil(metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) + 4
  context.font = fontStyle
  context.fillStyle = '#ffffff'
  context.fillText(config.text, metrics.actualBoundingBoxLeft + 2, metrics.actualBoundingBoxAscent + 2)
  return samplePriceMask(config, context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
}
