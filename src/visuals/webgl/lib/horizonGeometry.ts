import { BufferAttribute, BufferGeometry, Color } from 'three'
import { dotTextures, type HorizonConfig } from '../config/horizonControls'
import { horizonPointCount } from '../config/validateHorizonConfig'

export function buildHorizonGeometry(config: HorizonConfig) {
  const count = horizonPointCount(config)
  const parameters = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const styles = new Float32Array(count * 3)
  const color = new Color()
  let index = 0
  config.railStyles.forEach((style, rail) => {
    color.set(style.color)
    for (let column = 0; column < config.columns; column++) {
      for (let row = 0; row < config.rows; row++, index++) {
        parameters.set([
          (rail + 0.5) / config.railCount * 2 - 1,
          (row + 0.5 + column / config.columns * 0.5) / config.rows,
          config.columns === 1 ? 0 : column / (config.columns - 1) * 2 - 1,
        ], index * 3)
        colors.set([color.r, color.g, color.b], index * 3)
        // Stable pseudo-randomness: no popping when motion or colour controls change.
        const seed = ((index * 16807 + 137) % 65521) / 65521
        styles.set([style.size, dotTextures.indexOf(style.texture), seed], index * 3)
      }
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(parameters, 3))
  geometry.setAttribute('aColor', new BufferAttribute(colors, 3))
  geometry.setAttribute('aStyle', new BufferAttribute(styles, 3))
  return geometry
}
