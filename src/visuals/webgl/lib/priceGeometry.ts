import type { PriceConfig } from '../config/validatePriceConfig'

export function priceRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

// A volume, not a shell or a planar spiral. Perspective supplies the depth cues.
export function buildPriceGalaxy(config: PriceConfig) {
  const random = priceRandom(config.seed)
  const positions = new Float32Array(config.pointCount * 3)
  const seeds = new Float32Array(config.pointCount)
  for (let index = 0; index < config.pointCount; index++) {
    const z = (random() - 0.5) * config.depth
    // Widen distant layers so all depths occupy the composition, without a dense core.
    const perspective = (30 - z) / 30
    positions[index * 3] = (random() - 0.5) * config.spread * perspective
    positions[index * 3 + 1] = (random() - 0.5) * config.spread * 0.62 * perspective
    positions[index * 3 + 2] = z
    seeds[index] = random()
  }
  return { positions, seeds }
}

export function priceProgress(seconds: number, config: PriceConfig) {
  const leg = config.holdSeconds + config.morphSeconds
  const time = seconds % (leg * 2)
  const forward = time < leg
  const local = forward ? time : time - leg
  const linear = Math.max(0, Math.min(1, (local - config.holdSeconds) / config.morphSeconds))
  const eased = linear * linear * linear * (linear * (linear * 6 - 15) + 10)
  return forward ? eased : 1 - eased
}

export function samplePriceMask(config: PriceConfig, pixels: Uint8ClampedArray, width: number, height: number) {
  const candidates: number[] = []
  for (let index = 0; index < width * height; index++) if (pixels[index * 4 + 3] > 200) candidates.push(index)
  if (candidates.length < config.pointCount) throw new Error('Lato Bold price mask has too few samples.')
  const random = priceRandom(config.seed + 1)
  // Shuffle without replacement: every destination lies inside the actual glyph mask.
  for (let index = candidates.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[candidates[index], candidates[other]] = [candidates[other], candidates[index]]
  }
  const target = new Float32Array(config.pointCount * 3)
  const scale = config.textWidth / width
  for (let index = 0; index < config.pointCount; index++) {
    const pixel = candidates[index]
    const x = (pixel % width - width / 2) * scale
    const y = (height / 2 - Math.floor(pixel / width)) * scale
    // A shallow extrusion keeps the front readable while giving the object volume.
    const z = -random() * config.textDepth
    target[index * 3] = x * Math.cos(0.06) + z * Math.sin(0.06)
    target[index * 3 + 1] = y
    target[index * 3 + 2] = -x * Math.sin(0.06) + z * Math.cos(0.06)
  }
  return target
}
