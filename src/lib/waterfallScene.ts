import type * as Three from 'three'
import type { WaveConfig } from '../types'
import type { WaterfallSceneData } from './waterfallGeometry'
import type { waterfallShaders } from './waterfallShaders'

/** One particle system carries the chart into the mine; optional monthly markers stay on the chart endpoint. */
export function createWaterfallScene(THREE: typeof Three, data: WaterfallSceneData, shaders: typeof waterfallShaders) {
  const group = new THREE.Group()
  const rotation = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...data.rotation as [number, number, number]))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.chart, 3))
  const target = new THREE.Float32BufferAttribute(data.target, 3)
  target.applyMatrix4(rotation)
  if (data.targetOffset) target.applyMatrix4(new THREE.Matrix4().makeTranslation(...data.targetOffset as [number, number, number]))
  geometry.setAttribute('aTarget', target)
  geometry.setAttribute('aOreGrade', new THREE.Float32BufferAttribute(data.grades, 1))
  geometry.setAttribute('aSeriesType', new THREE.Float32BufferAttribute(data.types, 1))
  // "ramp dots": retained per target point for precise colour emphasis.
  geometry.setAttribute('aRampEdgeDot', new THREE.Float32BufferAttribute(data.rampEdgeDots ?? new Float32Array(data.count), 1))
  geometry.setAttribute('aRampDot', new THREE.Float32BufferAttribute(data.rampDots ?? new Float32Array(data.count), 1))
  geometry.setAttribute('aTargetKind', new THREE.Float32BufferAttribute(data.targetKinds, 1))
  geometry.setAttribute('aMultiplicity', new THREE.Float32BufferAttribute(data.multiplicity, 2))
  const colors = new THREE.Float32BufferAttribute(new Float32Array(data.count * 3), 3)
  geometry.setAttribute('aChartColor', colors)
  const colorAlpha = new THREE.Float32BufferAttribute(new Float32Array(data.count), 1)
  geometry.setAttribute('aChartAlpha', colorAlpha)
  geometry.setAttribute('aChartTopEdge', new THREE.Float32BufferAttribute(data.chartTopEdges ?? new Float32Array(data.count), 1))
  geometry.setAttribute('aChartMarker', new THREE.Float32BufferAttribute(data.chartMarkers ?? new Float32Array(data.count), 1))
  const uniforms = {
    uSeriesPointSize: { value: new THREE.Vector2(4, 4) }, uKeepSeriesColor: { value: 0 }, uMorph: { value: 0 }, uPointSize: { value: 4 }, uPixelRatio: { value: 1 },
    uColorOpacity: { value: new THREE.Vector3(1, 1, 1) },
    uOreOpacity: { value: new THREE.Vector3(.08, 1, 1.4) },
    uOpacity: { value: 1 }, uOreColor: { value: new THREE.Color('#F86400') },
    uHighlightColor: { value: new THREE.Color('#F86400') },
    uStructureColor: { value: new THREE.Color('#8B969E') },
    uCursor: { value: new THREE.Vector2(8, 8) }, uCursorInfluence: { value: 0 },
    uCursorStrength: { value: .14 }, uCursorRadius: { value: .26 }, uAspect: { value: 1 },
  }
  const material = new THREE.ShaderMaterial({ vertexShader: shaders.vertex, fragmentShader: shaders.fragment, uniforms, transparent: true, depthWrite: false, toneMapped: false })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  group.add(points)
  // Lines connect selected existing particles; enlarged dots stay in the main point geometry.
  const chartSeries = (data.chartSeries ?? []).map(series => {
    const vertices = new THREE.BufferGeometry()
    vertices.setAttribute('position', new THREE.Float32BufferAttribute(series.positions, 3))
    const lineMaterial = new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })
    lineMaterial.userData.studioFillIndex = series.type === 0 ? 0 : 1
    const line = new THREE.Line(vertices, lineMaterial)
    line.renderOrder = 2 + series.type
    line.frustumCulled = false
    line.visible = false
    group.add(line)
    return { type: series.type, vertices, line, lineMaterial }
  })
  let paletteKey = ''
  return {
    group,
    update(config: WaveConfig, progress: number, pixelRatio: number) {
      const stacked = config.surfaceShape === 'stackedArea'
      uniforms.uKeepSeriesColor.value = stacked ? 1 : 0
      const palette = stacked ? [config.pointColor, config.highlightColor] : [config.waterfallIncreaseColor ?? '#74BB75', config.highlightColor, config.pointColor]
      const alphas = stacked ? [config.colorOpacity?.pointColor ?? 1, config.colorOpacity?.highlightColor ?? 1] : [config.colorOpacity?.waterfallIncreaseColor ?? 1, config.colorOpacity?.highlightColor ?? 1, config.colorOpacity?.pointColor ?? 1]
      const key = palette.join(':') + alphas.join(':')
      if (key !== paletteKey) {
        const color = new THREE.Color()
        data.types.forEach((type, i) => { color.set(palette[type]); colors.setXYZ(i, color.r, color.g, color.b); colorAlpha.setX(i, alphas[type]) })
        colors.needsUpdate = true
        colorAlpha.needsUpdate = true
        paletteKey = key
      }
      const chartOpacity = (1 - THREE.MathUtils.smoothstep(progress, 0, .2)) * config.opacity
      for (const series of chartSeries) {
        const color = series.type === 0 ? config.pointColor : config.highlightColor
        series.lineMaterial.color.set(color)
        series.lineMaterial.opacity = chartOpacity
        series.line.visible = chartOpacity > .001
      }
      uniforms.uMorph.value = progress
      uniforms.uPointSize.value = config.pointSize
      uniforms.uSeriesPointSize.value.set(config.stackedAreaFinancialPointSize ?? config.pointSize,
        config.stackedAreaMiningPointSize ?? config.pointSize)
      uniforms.uPixelRatio.value = pixelRatio
      uniforms.uOpacity.value = config.opacity
      uniforms.uColorOpacity.value.set(config.colorOpacity?.pointColor ?? 1, config.colorOpacity?.highlightColor ?? 1, config.colorOpacity?.waterfallStructureColor ?? 1)
      const low = Math.max(0, Math.min(1, config.waterfallOreOpacityMin ?? .08))
      const high = Math.max(low, Math.min(1, config.waterfallOreOpacityMax ?? 1))
      uniforms.uOreOpacity.value.set(low, high, Math.max(.3, Math.min(4, config.waterfallOreOpacityContrast ?? 1.4)))
      uniforms.uOreColor.value.set(config.pointColor)
      uniforms.uHighlightColor.value.set(config.highlightColor)
      uniforms.uStructureColor.value.set(config.waterfallStructureColor ?? (config.waterfallStructure === 'topology' ? '#CED3D7' : '#8B969E'))
    },
    setPointer(x: number, y: number, influence: number, aspect: number, config: WaveConfig) {
      uniforms.uCursor.value.set(x, y)
      uniforms.uCursorInfluence.value = influence
      uniforms.uAspect.value = Math.max(.01, aspect)
      uniforms.uCursorStrength.value = config.cursorForceStrength
      uniforms.uCursorRadius.value = config.cursorForceRadius
    },
    dispose() {
      geometry.dispose(); material.dispose()
      for (const series of chartSeries) { series.vertices.dispose(); series.lineMaterial.dispose() }
    },
  }
}
