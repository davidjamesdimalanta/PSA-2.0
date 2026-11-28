import * as THREE from 'three'
import type { CursorWaterModel, WaveConfig } from '../types'

const FIELD_SIZE = 96
const PRESSURE_ITERATIONS = 14
// At a 2,000px viewport this is under 0.02 CSS pixels of displacement.
const SLEEP_DISPLACEMENT = 0.00002

const fullscreenVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const maximumDisplacementShader = /* glsl */ `
  precision highp float;
  uniform sampler2D uState;
  uniform vec2 uSourceSize;
  uniform float uFirst;
  uniform float uRipple;
  void main() {
    vec2 first = floor(gl_FragCoord.xy) * 3.0;
    float maximum = 0.0;
    for (int y = 0; y < 3; y++) {
      for (int x = 0; x < 3; x++) {
        vec2 pixel = min(first + vec2(float(x), float(y)), uSourceSize - 1.0);
        vec4 state = abs(texture2D(uState, (pixel + 0.5) / uSourceSize));
        float value = uFirst > 0.5
          ? max(max(state.x, state.y), max(state.z, state.w) * uRipple)
          : state.x;
        maximum = max(maximum, value);
      }
    }
    gl_FragColor = vec4(maximum, 0.0, 0.0, 0.0);
  }
`

const fluidAdvectShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform vec2 uImpulsePosition;
  uniform vec2 uImpulseVelocity;
  uniform float uImpulseActive;
  uniform float uImpulseRadius;
  uniform float uImpulseForce;
  uniform float uDelta;
  uniform float uDissipation;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    vec2 previousUv = clamp(vUv - velocity * uDelta, 0.001, 0.999);
    velocity = texture2D(uVelocity, previousUv).xy * uDissipation;

    vec2 impulseDelta = (vUv - uImpulsePosition) * vec2(uAspect, 1.0);
    float radius = max(uImpulseRadius, 0.0001);
    float splat = exp(-dot(impulseDelta, impulseDelta) / (radius * radius));
    velocity += uImpulseVelocity * splat * uImpulseForce * uImpulseActive;
    velocity = clamp(velocity, vec2(-0.32), vec2(0.32));

    vec2 edge = smoothstep(vec2(0.0), vec2(0.025), vUv)
      * smoothstep(vec2(0.0), vec2(0.025), 1.0 - vUv);
    velocity *= edge.x * edge.y;
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`

const curlShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform vec2 uTexel;
  varying vec2 vUv;

  void main() {
    float left = texture2D(uVelocity, vUv - vec2(uTexel.x, 0.0)).y;
    float right = texture2D(uVelocity, vUv + vec2(uTexel.x, 0.0)).y;
    float bottom = texture2D(uVelocity, vUv - vec2(0.0, uTexel.y)).x;
    float top = texture2D(uVelocity, vUv + vec2(0.0, uTexel.y)).x;
    gl_FragColor = vec4(0.5 * (right - left - top + bottom), 0.0, 0.0, 1.0);
  }
`

const vorticityShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform vec2 uTexel;
  uniform float uDelta;
  uniform float uVorticity;
  varying vec2 vUv;

  void main() {
    float left = abs(texture2D(uCurl, vUv - vec2(uTexel.x, 0.0)).x);
    float right = abs(texture2D(uCurl, vUv + vec2(uTexel.x, 0.0)).x);
    float bottom = abs(texture2D(uCurl, vUv - vec2(0.0, uTexel.y)).x);
    float top = abs(texture2D(uCurl, vUv + vec2(0.0, uTexel.y)).x);
    float center = texture2D(uCurl, vUv).x;
    vec2 gradient = 0.5 * vec2(right - left, top - bottom);
    gradient /= length(gradient) + 0.0001;
    vec2 confinement = vec2(gradient.y, -gradient.x) * center * uVorticity;
    vec2 velocity = texture2D(uVelocity, vUv).xy + confinement * uDelta;
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`

const divergenceShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform vec2 uTexel;
  varying vec2 vUv;

  void main() {
    float left = texture2D(uVelocity, vUv - vec2(uTexel.x, 0.0)).x;
    float right = texture2D(uVelocity, vUv + vec2(uTexel.x, 0.0)).x;
    float bottom = texture2D(uVelocity, vUv - vec2(0.0, uTexel.y)).y;
    float top = texture2D(uVelocity, vUv + vec2(0.0, uTexel.y)).y;
    float divergence = 0.5 * (right - left + top - bottom);
    gl_FragColor = vec4(divergence, 0.0, 0.0, 1.0);
  }
`

const pressureShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform vec2 uTexel;
  varying vec2 vUv;

  void main() {
    float left = texture2D(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
    float right = texture2D(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
    float bottom = texture2D(uPressure, vUv - vec2(0.0, uTexel.y)).x;
    float top = texture2D(uPressure, vUv + vec2(0.0, uTexel.y)).x;
    float divergence = texture2D(uDivergence, vUv).x;
    gl_FragColor = vec4((left + right + bottom + top - divergence) * 0.25, 0.0, 0.0, 1.0);
  }
`

const projectionShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform sampler2D uPressure;
  uniform vec2 uTexel;
  uniform float uViscosity;
  varying vec2 vUv;

  void main() {
    float left = texture2D(uPressure, vUv - vec2(uTexel.x, 0.0)).x;
    float right = texture2D(uPressure, vUv + vec2(uTexel.x, 0.0)).x;
    float bottom = texture2D(uPressure, vUv - vec2(0.0, uTexel.y)).x;
    float top = texture2D(uPressure, vUv + vec2(0.0, uTexel.y)).x;
    vec2 velocity = texture2D(uVelocity, vUv).xy - 0.5 * vec2(right - left, top - bottom);
    vec2 neighbourAverage = 0.25 * (
      texture2D(uVelocity, vUv - vec2(uTexel.x, 0.0)).xy
      + texture2D(uVelocity, vUv + vec2(uTexel.x, 0.0)).xy
      + texture2D(uVelocity, vUv - vec2(0.0, uTexel.y)).xy
      + texture2D(uVelocity, vUv + vec2(0.0, uTexel.y)).xy
    );
    velocity = mix(velocity, neighbourAverage, clamp(uViscosity, 0.0, 0.8));
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`

const rippleShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uState;
  uniform vec2 uTexel;
  uniform vec2 uImpulsePosition;
  uniform vec2 uImpulseVelocity;
  uniform float uImpulseActive;
  uniform float uImpulseRadius;
  uniform float uImpulseForce;
  uniform float uDamping;
  uniform float uTension;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec4 center = texture2D(uState, vUv);
    vec2 neighbours = texture2D(uState, vUv - vec2(uTexel.x, 0.0)).xy
      + texture2D(uState, vUv + vec2(uTexel.x, 0.0)).xy
      + texture2D(uState, vUv - vec2(0.0, uTexel.y)).xy
      + texture2D(uState, vUv + vec2(0.0, uTexel.y)).xy;
    vec2 propagated = neighbours * 0.5 - center.zw;
    vec2 next = mix(center.xy, propagated, uTension) * uDamping;

    vec2 impulseDelta = (vUv - uImpulsePosition) * vec2(uAspect, 1.0);
    float radius = max(uImpulseRadius, 0.0001);
    float splat = exp(-dot(impulseDelta, impulseDelta) / (radius * radius));
    next += uImpulseVelocity * splat * uImpulseForce * uImpulseActive;
    next = clamp(next, vec2(-0.32), vec2(0.32));
    gl_FragColor = vec4(next, center.xy);
  }
`

function createTarget(filter: THREE.MagnificationTextureFilter) {
  const target = new THREE.WebGLRenderTarget(FIELD_SIZE, FIELD_SIZE, {
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
    minFilter: filter,
    magFilter: filter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
  })
  target.texture.generateMipmaps = false
  return target
}

function createMaterial(
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>,
) {
  return new THREE.ShaderMaterial({
    vertexShader: fullscreenVertexShader,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  })
}

export type WaterImpulse = {
  position: THREE.Vector2
  velocity: THREE.Vector2
}

export class WaterFieldSimulation {
  readonly supported: boolean

  private readonly renderer: THREE.WebGLRenderer
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly scene = new THREE.Scene()
  private readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private readonly targets: THREE.WebGLRenderTarget[]
  private readonly velocityTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]
  private readonly pressureTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]
  private readonly divergenceTarget: THREE.WebGLRenderTarget
  private readonly curlTarget: THREE.WebGLRenderTarget
  private readonly rippleTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]
  private readonly texel = new THREE.Vector2(1 / FIELD_SIZE, 1 / FIELD_SIZE)
  private readonly impulsePosition = new THREE.Vector2(0.5, 0.5)
  private readonly impulseVelocity = new THREE.Vector2()
  private readonly fluidAdvectMaterial: THREE.ShaderMaterial
  private readonly curlMaterial: THREE.ShaderMaterial
  private readonly vorticityMaterial: THREE.ShaderMaterial
  private readonly divergenceMaterial: THREE.ShaderMaterial
  private readonly pressureMaterial: THREE.ShaderMaterial
  private readonly projectionMaterial: THREE.ShaderMaterial
  private readonly rippleMaterial: THREE.ShaderMaterial
  private readonly maximumMaterial: THREE.ShaderMaterial
  private readonly reductionTargets: THREE.WebGLRenderTarget[] = []
  private readonly maximumReadback = new Float32Array(4)
  private readonly savedClearColor = new THREE.Color()
  private velocityIndex = 0
  private rippleIndex = 0
  private activeModel: CursorWaterModel | null = null
  private awake = false
  private secondsWithoutInput = 0
  private secondsSinceMeasurement = 0
  private inputGeneration = 0
  private measuring = false
  private measurementSupported = true
  private disposed = false

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer
    this.supported = renderer.capabilities.isWebGL2
      && renderer.extensions.has('EXT_color_buffer_float')

    this.maximumMaterial = createMaterial(maximumDisplacementShader, {
      uState: { value: null },
      uSourceSize: { value: new THREE.Vector2(FIELD_SIZE, FIELD_SIZE) },
      uFirst: { value: 1 },
      uRipple: { value: 0 },
    })
    for (let size = Math.ceil(FIELD_SIZE / 3);; size = Math.ceil(size / 3)) {
      const target = new THREE.WebGLRenderTarget(size, size, {
        type: THREE.FloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: false,
        stencilBuffer: false,
      })
      target.texture.generateMipmaps = false
      this.reductionTargets.push(target)
      if (size === 1) break
    }

    this.velocityTargets = [
      createTarget(THREE.LinearFilter),
      createTarget(THREE.LinearFilter),
    ]
    this.pressureTargets = [
      createTarget(THREE.NearestFilter),
      createTarget(THREE.NearestFilter),
    ]
    this.divergenceTarget = createTarget(THREE.NearestFilter)
    this.curlTarget = createTarget(THREE.NearestFilter)
    this.rippleTargets = [
      createTarget(THREE.LinearFilter),
      createTarget(THREE.LinearFilter),
    ]
    this.targets = [
      ...this.velocityTargets,
      ...this.pressureTargets,
      this.divergenceTarget,
      this.curlTarget,
      ...this.rippleTargets,
    ]

    const impulseUniforms = {
      uImpulsePosition: { value: this.impulsePosition },
      uImpulseVelocity: { value: this.impulseVelocity },
      uImpulseActive: { value: 0 },
      uImpulseRadius: { value: 0.19 },
      uImpulseForce: { value: 0.035 },
      uAspect: { value: 1 },
    }

    this.fluidAdvectMaterial = createMaterial(fluidAdvectShader, {
      uVelocity: { value: null },
      uDelta: { value: 1 / 30 },
      uDissipation: { value: 0.98 },
      ...impulseUniforms,
    })
    this.curlMaterial = createMaterial(curlShader, {
      uVelocity: { value: null },
      uTexel: { value: this.texel },
    })
    this.vorticityMaterial = createMaterial(vorticityShader, {
      uVelocity: { value: null },
      uCurl: { value: this.curlTarget.texture },
      uTexel: { value: this.texel },
      uDelta: { value: 1 / 30 },
      uVorticity: { value: 1.2 },
    })
    this.divergenceMaterial = createMaterial(divergenceShader, {
      uVelocity: { value: null },
      uTexel: { value: this.texel },
    })
    this.pressureMaterial = createMaterial(pressureShader, {
      uPressure: { value: null },
      uDivergence: { value: this.divergenceTarget.texture },
      uTexel: { value: this.texel },
    })
    this.projectionMaterial = createMaterial(projectionShader, {
      uVelocity: { value: null },
      uPressure: { value: null },
      uTexel: { value: this.texel },
      uViscosity: { value: 0.12 },
    })
    this.rippleMaterial = createMaterial(rippleShader, {
      uState: { value: null },
      uTexel: { value: this.texel },
      uDamping: { value: 0.985 },
      uTension: { value: 0.82 },
      ...impulseUniforms,
    })

    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fluidAdvectMaterial)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    if (this.supported) this.reset()
  }

  get texture() {
    if (this.activeModel === 'ripple') return this.rippleTargets[this.rippleIndex].texture
    return this.velocityTargets[this.velocityIndex].texture
  }

  get active() {
    return this.awake
  }

  reset() {
    this.awake = false
    this.secondsWithoutInput = 0
    this.secondsSinceMeasurement = 0
    this.inputGeneration += 1
    if (!this.supported) return
    const previousTarget = this.renderer.getRenderTarget()
    const previousColor = this.renderer.getClearColor(this.savedClearColor)
    const previousAlpha = this.renderer.getClearAlpha()
    this.renderer.setClearColor(0x000000, 0)
    this.targets.forEach((target) => {
      this.renderer.setRenderTarget(target)
      this.renderer.clear(true, false, false)
    })
    this.renderer.setRenderTarget(previousTarget)
    this.renderer.setClearColor(previousColor, previousAlpha)
    this.velocityIndex = 0
    this.rippleIndex = 0
    this.activeModel = null
  }

  step(
    model: CursorWaterModel,
    config: WaveConfig,
    impulse: WaterImpulse | null,
    aspect: number,
    delta = 1 / 30,
  ) {
    if (!this.supported || model === 'trail') return
    if (this.activeModel !== model) {
      this.reset()
      this.activeModel = model
    }

    const hasImpulse = Boolean(impulse && impulse.velocity.lengthSq() > 0)
    if (hasImpulse) {
      this.awake = true
      this.secondsWithoutInput = 0
      this.inputGeneration += 1
    } else {
      this.secondsWithoutInput += delta
    }
    if (!this.awake) return

    if (impulse) {
      this.impulsePosition.copy(impulse.position)
      this.impulseVelocity.copy(impulse.velocity)
    } else {
      this.impulseVelocity.set(0, 0)
    }

    if (model === 'ripple') {
      this.stepRipple(config, hasImpulse, aspect)
    } else {
      this.stepFluid(config, hasImpulse, aspect, delta)
    }
    this.secondsSinceMeasurement += delta
    if (this.secondsWithoutInput > 1 && this.secondsSinceMeasurement > 0.75) {
      this.measureSettledState()
    }
  }

  dispose() {
    this.disposed = true
    this.inputGeneration += 1
    this.targets.forEach((target) => target.dispose())
    this.reductionTargets.forEach((target) => target.dispose())
    this.maximumMaterial.dispose()
    this.fluidAdvectMaterial.dispose()
    this.curlMaterial.dispose()
    this.vorticityMaterial.dispose()
    this.divergenceMaterial.dispose()
    this.pressureMaterial.dispose()
    this.projectionMaterial.dispose()
    this.rippleMaterial.dispose()
    this.quad.geometry.dispose()
  }

  private measureSettledState() {
    if (this.measuring || !this.measurementSupported) return
    this.measuring = true
    this.secondsSinceMeasurement = 0
    const generation = this.inputGeneration
    const previousTarget = this.renderer.getRenderTarget()
    let source = this.texture
    let size = FIELD_SIZE
    for (let index = 0; index < this.reductionTargets.length; index += 1) {
      const target = this.reductionTargets[index]
      this.maximumMaterial.uniforms.uState.value = source
      this.maximumMaterial.uniforms.uSourceSize.value.set(size, size)
      this.maximumMaterial.uniforms.uFirst.value = index === 0 ? 1 : 0
      this.maximumMaterial.uniforms.uRipple.value = this.activeModel === 'ripple' ? 1 : 0
      this.render(this.maximumMaterial, target)
      source = target.texture
      size = target.width
    }
    this.renderer.setRenderTarget(previousTarget)
    const last = this.reductionTargets[this.reductionTargets.length - 1]
    // A GPU fence makes this asynchronous; there is no synchronous readPixels
    // stall in the animation loop. New input invalidates an in-flight result.
    void this.renderer.readRenderTargetPixelsAsync(last, 0, 0, 1, 1, this.maximumReadback)
      .then(() => {
        if (this.disposed || generation !== this.inputGeneration) return
        if (this.maximumReadback[0] < SLEEP_DISPLACEMENT) {
          const model = this.activeModel
          this.reset()
          this.activeModel = model
        }
      })
      .catch(() => { this.measurementSupported = false })
      .finally(() => { this.measuring = false })
  }

  private render(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget) {
    this.quad.material = material
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.scene, this.camera)
  }

  private configureImpulse(
    material: THREE.ShaderMaterial,
    active: boolean,
    config: WaveConfig,
    aspect: number,
  ) {
    material.uniforms.uImpulseActive.value = active ? 1 : 0
    material.uniforms.uImpulseRadius.value = config.cursorWaterRadius * 0.5
    material.uniforms.uImpulseForce.value = config.cursorWaterStrength * 6
    material.uniforms.uAspect.value = aspect
  }

  private stepFluid(
    config: WaveConfig,
    hasImpulse: boolean,
    aspect: number,
    delta: number,
  ) {
    const previousTarget = this.renderer.getRenderTarget()
    const previousColor = this.renderer.getClearColor(this.savedClearColor)
    const previousAlpha = this.renderer.getClearAlpha()
    const readVelocity = this.velocityTargets[this.velocityIndex]
    const advectedVelocity = this.velocityTargets[1 - this.velocityIndex]

    this.fluidAdvectMaterial.uniforms.uVelocity.value = readVelocity.texture
    this.fluidAdvectMaterial.uniforms.uDelta.value = delta
    this.fluidAdvectMaterial.uniforms.uDissipation.value = Math.exp(
      -(config.cursorWaterDecay * 0.12 + config.cursorWaterViscosity * 0.5) * delta,
    )
    this.configureImpulse(this.fluidAdvectMaterial, hasImpulse, config, aspect)
    this.render(this.fluidAdvectMaterial, advectedVelocity)

    this.curlMaterial.uniforms.uVelocity.value = advectedVelocity.texture
    this.render(this.curlMaterial, this.curlTarget)

    this.vorticityMaterial.uniforms.uVelocity.value = advectedVelocity.texture
    this.vorticityMaterial.uniforms.uDelta.value = delta
    this.vorticityMaterial.uniforms.uVorticity.value = config.cursorWaterVorticity
    this.render(this.vorticityMaterial, readVelocity)

    this.divergenceMaterial.uniforms.uVelocity.value = readVelocity.texture
    this.render(this.divergenceMaterial, this.divergenceTarget)

    this.renderer.setRenderTarget(this.pressureTargets[0])
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.clear(true, false, false)
    let pressureIndex = 0
    for (let iteration = 0; iteration < PRESSURE_ITERATIONS; iteration += 1) {
      const nextPressureIndex = 1 - pressureIndex
      this.pressureMaterial.uniforms.uPressure.value = this.pressureTargets[pressureIndex].texture
      this.render(this.pressureMaterial, this.pressureTargets[nextPressureIndex])
      pressureIndex = nextPressureIndex
    }

    this.projectionMaterial.uniforms.uVelocity.value = readVelocity.texture
    this.projectionMaterial.uniforms.uPressure.value = this.pressureTargets[pressureIndex].texture
    this.projectionMaterial.uniforms.uViscosity.value = config.cursorWaterViscosity
    this.render(this.projectionMaterial, advectedVelocity)

    this.velocityIndex = 1 - this.velocityIndex
    this.renderer.setRenderTarget(previousTarget)
    this.renderer.setClearColor(previousColor, previousAlpha)
  }

  private stepRipple(config: WaveConfig, hasImpulse: boolean, aspect: number) {
    const previousTarget = this.renderer.getRenderTarget()
    const readTarget = this.rippleTargets[this.rippleIndex]
    const writeTarget = this.rippleTargets[1 - this.rippleIndex]
    this.rippleMaterial.uniforms.uState.value = readTarget.texture
    this.rippleMaterial.uniforms.uDamping.value = Math.exp(-config.cursorWaterDecay * 0.003)
    this.rippleMaterial.uniforms.uTension.value = config.cursorWaterTension
    this.configureImpulse(this.rippleMaterial, hasImpulse, config, aspect)
    this.render(this.rippleMaterial, writeTarget)
    this.rippleIndex = 1 - this.rippleIndex
    this.renderer.setRenderTarget(previousTarget)
  }
}
