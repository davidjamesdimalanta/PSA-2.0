import type * as Three from 'three'
import type { WaveConfig } from '../types'

/** Self-contained: the same fill sampler and shader integration ship inside every embed. */
export function createFillRuntime(THREE: typeof Three, scene: Three.Scene) {
  const keys = ['pointColor', 'highlightColor', 'backgroundColor', 'cloudConnectionColor', 'waterfallIncreaseColor', 'waterfallStructureColor'] as const
  const width = 1024, rows = 18
  const pixels = new Uint8Array(width * rows * 4)
  const texture = new THREE.DataTexture(pixels, width, rows)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  const uniforms = {
    uFillAtlas: { value: texture }, uFillViewport: { value: new THREE.Vector2(1, 1) },
    uFillTypes: { value: new Float32Array(rows) },
    uFillStarts: { value: Array.from({ length: rows }, () => new THREE.Vector2()) },
    uFillEnds: { value: Array.from({ length: rows }, () => new THREE.Vector2(1, 0)) },
    uFillWidths: { value: Array.from({ length: rows }, () => new THREE.Vector2(0, 1)) },
  }
  const glsl = `// studio-gradient-fill
uniform sampler2D uFillAtlas;
uniform vec2 uFillViewport;
uniform float uFillTypes[18];
uniform vec2 uFillStarts[18], uFillEnds[18], uFillWidths[18];
vec4 studioFill(int slot) {
  vec2 uv = vec2(gl_FragCoord.x / uFillViewport.x, 1.0 - gl_FragCoord.y / uFillViewport.y);
  vec2 d = uv - uFillStarts[slot], x = uFillEnds[slot] - uFillStarts[slot], y = uFillWidths[slot] - uFillStarts[slot];
  float t = 0.0;
  if (uFillTypes[slot] > 0.5) t = dot(d, x) / max(dot(x, x), .000001);
  if (uFillTypes[slot] > 1.5) {
    float det = x.x * y.y - x.y * y.x;
    if (abs(det) < .000001) { y = vec2(-x.y, x.x); det = max(dot(x, x), .000001); }
    t = length(vec2(d.x * y.y - d.y * y.x, x.x * d.y - x.y * d.x) / det);
  }
  return texture2D(uFillAtlas, vec2((clamp(t, 0.0, 1.0) * 1023.0 + .5) / 1024.0, (float(slot) + .5) / 18.0));
}
`
  const backgroundMaterial = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,1.0,1.0);}',
    fragmentShader: glsl + 'void main(){gl_FragColor=studioFill(2);\n#include <colorspace_fragment>\n}',
  })
  const background = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), backgroundMaterial)
  background.renderOrder = -10000; background.frustumCulled = false; background.userData.studioBackground = true
  scene.add(background)
  let cache = ''
  const originalBefore = scene.onBeforeRender
  const patched = new Map<Three.ShaderMaterial, { vertex: string; fragment: string; before: Three.ShaderMaterial['onBeforeRender'] }>()
  const lineMaterials = new Set<Three.Material>()
  const viewport = (renderer: Three.WebGLRenderer) => {
    const target = renderer.getRenderTarget()
    if (target) uniforms.uFillViewport.value.set(target.width, target.height)
    else renderer.getDrawingBufferSize(uniforms.uFillViewport.value)
  }
  function decorate(material: Three.ShaderMaterial) {
    if (material.fragmentShader.includes('// studio-gradient-fill')) return
    const original = { vertex: material.vertexShader, fragment: material.fragmentShader, before: material.onBeforeRender }
    let fragment = material.fragmentShader, vertex = material.vertexShader, extra = ''
    if (fragment.includes('vHighlight') && fragment.includes('vec3 pointColor =')) {
      fragment = fragment.replace('vec3 pointColor = mix(uColor, uHighlightColor, clamp(vHighlight, 0.0, 1.0));', 'vec4 fillColor = mix(studioFill(0), studioFill(1), clamp(vHighlight, 0.0, 1.0));\nvec3 pointColor = fillColor.rgb;')
        .replace('mix(uColorOpacity.x, uColorOpacity.y, clamp(vHighlight, 0.0, 1.0))', 'fillColor.a')
    } else if (vertex.includes('aPrice;')) {
      vertex = vertex.replace(' * mix(uColorOpacity.x, uColorOpacity.y, clamp(uMorph, 0.0, 1.0))', '')
      extra = 'uniform float uMorph;\n'
      fragment = fragment.replace('float radius =', 'vec4 fillColor = mix(studioFill(0), studioFill(1), clamp(uMorph, 0.0, 1.0));\nfloat radius =').replace('* vOpacity;', '* vOpacity * fillColor.a;').replace('vec4(vColor, alpha)', 'vec4(fillColor.rgb, alpha)')
    } else if (fragment.includes('vMultiplicity')) {
      extra = 'uniform float uMorph, uKeepSeriesColor;\nvarying vec3 vFillRoles;\n'
      vertex = 'varying vec3 vFillRoles;\n' + vertex.replace('void main() {', 'void main() {\nvFillRoles = vec3(aSeriesType, aTargetKind, aRampDot);')
      fragment = fragment.replace('float r =', `vec4 sourceFill = vFillRoles.x < .5 ? (uKeepSeriesColor > .5 ? studioFill(0) : studioFill(4)) : vFillRoles.x < 1.5 ? studioFill(1) : studioFill(0);
vec4 targetFill = uKeepSeriesColor > .5 ? mix(studioFill(0), studioFill(1), vFillRoles.z) : mix(studioFill(0), studioFill(5), vFillRoles.y);
vec4 fillColor = mix(sourceFill, targetFill, clamp(uMorph, 0.0, 1.0));
float r =`).replace('* vColorAlpha *', '* fillColor.a *').replace('vec4(vColor, alpha)', 'vec4(fillColor.rgb, alpha)')
    } else if (material.userData.studioFillIndex != null) {
      const slot = Number(material.userData.studioFillIndex)
      if (fragment.includes('vAlpha')) fragment = fragment.replace('void main() {', `void main() {\nvec4 fillColor = studioFill(${slot});`).replace('vec4(vColor, vAlpha)', 'vec4(fillColor.rgb, vAlpha * fillColor.a)').replace('* vAlpha;', '* vAlpha * fillColor.a;').replace('vec4(vColor, alpha)', 'vec4(fillColor.rgb, alpha)')
      else fragment = fragment.replace('vec4(uColor, alpha)', `vec4(studioFill(${slot}).rgb, alpha * studioFill(${slot}).a)`)
    } else if (fragment.includes('vConnectionAlpha')) {
      fragment = fragment.replace('vec4(uColor, alpha)', 'vec4(studioFill(3).rgb, alpha * studioFill(3).a)')
    } else if (fragment.includes('varying float vAlpha') && fragment.includes('uniform vec3 color')) {
      fragment = fragment.replace('vec4(color,a)', 'vec4(studioFill(3).rgb,a*studioFill(3).a)')
    } else return
    if (!patched.has(material)) patched.set(material, original)
    Object.assign(material.uniforms, uniforms)
    material.fragmentShader = glsl + extra + fragment
    material.vertexShader = vertex
    material.onBeforeRender = viewport
    material.needsUpdate = true
  }
  scene.onBeforeRender = function(renderer, ...args) {
    originalBefore.call(this, renderer, ...args)
    viewport(renderer)
    renderer.setClearColor(0, 0)
    scene.traverse(object => {
      const material = (object as Three.Mesh).material
      for (const mat of material ? Array.isArray(material) ? material : [material] : []) {
        if (mat === backgroundMaterial) continue
        if ((mat as Three.ShaderMaterial).isShaderMaterial) decorate(mat as Three.ShaderMaterial)
        else if (mat.userData.studioFillIndex != null && !lineMaterials.has(mat)) {
          lineMaterials.add(mat)
          const slot = Number(mat.userData.studioFillIndex)
          mat.onBeforeCompile = shader => { Object.assign(shader.uniforms, uniforms); shader.fragmentShader = glsl + shader.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec4 fillColor = studioFill(${slot});\nvec4 diffuseColor = vec4(fillColor.rgb, opacity * fillColor.a);`) }
          mat.onBeforeRender = viewport; mat.customProgramCacheKey = () => `studio-fill-${slot}`; mat.needsUpdate = true
        }
      }
    })
  }
  return {
    update(config: WaveConfig) {
      const signature = JSON.stringify([config.colorFills, config.colorOpacity, keys.map(k => config[k]), config.globeCoordinates])
      if (signature === cache) return
      cache = signature
      for (let row = 0; row < rows; row++) {
        const coordinate = config.globeCoordinates?.[row - keys.length]
        const key = keys[row]
        const fill = key ? config.colorFills?.[key] : coordinate?.colorFill
        const solid = key ? config[key] ?? config.pointColor : coordinate?.color ?? config.pointColor
        const opacity = key ? config.colorOpacity?.[key] ?? 1 : coordinate?.colorOpacity ?? 1
        const gradient = fill && fill.type !== 'solid' && fill.stops.length >= 2
        const stops = gradient ? [...fill.stops].sort((a, b) => a.position - b.position) : [{ color: solid, opacity, position: 0 }]
        uniforms.uFillTypes.value[row] = gradient ? fill.type === 'linear' ? 1 : 2 : 0
        if (fill) {
          uniforms.uFillStarts.value[row].set(fill.start.x, fill.start.y)
          uniforms.uFillEnds.value[row].set(fill.end.x, fill.end.y)
          uniforms.uFillWidths.value[row].set(fill.width.x, fill.width.y)
        }
        for (let x = 0; x < width; x++) {
          const t = x / (width - 1), right = stops.findIndex(stop => stop.position > t)
          const a = stops[Math.max(0, right < 0 ? stops.length - 1 : right - 1)], b = stops[right < 0 ? stops.length - 1 : right]
          const f = a === b ? 0 : Math.max(0, Math.min(1, (t - a.position) / Math.max(.000001, b.position - a.position)))
          const index = (row * width + x) * 4
          for (let channel = 0; channel < 3; channel++) pixels[index + channel] = Math.round(parseInt(a.color.slice(1 + channel * 2, 3 + channel * 2), 16) * (1 - f) + parseInt(b.color.slice(1 + channel * 2, 3 + channel * 2), 16) * f)
          pixels[index + 3] = Math.round((a.opacity * (1 - f) + b.opacity * f) * 255)
        }
      }
      texture.needsUpdate = true
    },
    dispose() {
      scene.onBeforeRender = originalBefore
      scene.remove(background); background.geometry.dispose(); backgroundMaterial.dispose(); texture.dispose()
      for (const [material, original] of patched) { material.vertexShader = original.vertex; material.fragmentShader = original.fragment; material.onBeforeRender = original.before; material.needsUpdate = true }
      // Scene-owned line materials are disposed by their model.
    },
  }
}
