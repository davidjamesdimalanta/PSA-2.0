import { Color, type MeshBasicMaterial, type MeshLambertMaterial } from 'three'
import { mineDarkColor } from '../mine-site/paletteLinework'

export { mineDarkColor }
export const mineWeatherLeg = 'mineWeatherLeg'

export function createMinePaletteUniforms() {
  return {
    amount: { value: 0 },
    terrainBackdrop: { value: new Color() },
    terrainFillMix: { value: 1 },
    weatherLegColour: { value: new Color() },
  }
}

type MinePaletteUniforms = ReturnType<typeof createMinePaletteUniforms>

/** Keep Three's depth and material shading. Blend paint before its colour-space conversion. */
export function bindMinePalette<T extends MeshBasicMaterial | MeshLambertMaterial>(
  material: T,
  uniforms: MinePaletteUniforms,
  { paired = false, terrain = false, weather = false }: { paired?: boolean; terrain?: boolean; weather?: boolean },
): T {
  material.onBeforeCompile = shader => {
    const declarations: string[] = []
    const paint: string[] = []
    if (paired) {
      shader.uniforms.minePaletteAmount = uniforms.amount
      declarations.push(`attribute vec3 ${mineDarkColor};`, 'uniform float minePaletteAmount;')
      paint.push(`vColor.rgb = mix(vColor.rgb, ${mineDarkColor}, minePaletteAmount);`)
    }
    if (terrain) {
      shader.uniforms.mineTerrainBackdrop = uniforms.terrainBackdrop
      shader.uniforms.mineTerrainFillMix = uniforms.terrainFillMix
      declarations.push('uniform vec3 mineTerrainBackdrop;', 'uniform float mineTerrainFillMix;')
      paint.push('vColor.rgb = mix(mineTerrainBackdrop, vColor.rgb, mineTerrainFillMix);')
    }
    if (weather) {
      shader.uniforms.mineWeatherLegColour = uniforms.weatherLegColour
      declarations.push(`attribute float ${mineWeatherLeg};`, 'uniform vec3 mineWeatherLegColour;')
      paint.push(`vColor.rgb = mix(vColor.rgb, mineWeatherLegColour, ${mineWeatherLeg});`)
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <color_pars_vertex>', ['#include <color_pars_vertex>', ...declarations].join('\n'))
      .replace('#include <color_vertex>', ['#include <color_vertex>', '#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)', ...paint, '#endif'].join('\n'))
  }
  material.customProgramCacheKey = () => `mine-palette:${paired}:${terrain}:${weather}`
  material.needsUpdate = true
  return material
}
