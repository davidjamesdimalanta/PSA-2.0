import * as THREE from 'three'
import anchorShader from '../shaders/anchored-cursor.glsl?raw'
import stateFragmentShader from '../shaders/anchored-cursor.frag.glsl?raw'

export const withAnchoredCursor = (vertexShader: string) => `${anchorShader}\n${vertexShader}`

export function anchoredCursorUniforms() {
  return {
    uAnchorState: { value: null as THREE.Texture | null },
    uAnchorSize: { value: new THREE.Vector2(1, 1) },
    uAnchorPointer: { value: new THREE.Vector2(8, 8) },
    uAnchorPass: { value: 0 }, uAnchorEnabled: { value: 0 }, uAnchorActive: { value: 0 },
    uAnchorAspect: { value: 1 }, uAnchorRadius: { value: 0.26 }, uAnchorStrength: { value: 0.14 },
    uAnchorDelta: { value: 0 }, uAnchorReturn: { value: 8 }, uAnchorVelocity: { value: 0 },
  }
}

type CursorConfig = {
  cursorForceMode: string
  cursorForceEnabled: boolean
  cursorForceStrength: number
  cursorForceRadius: number
  cursorForceReturn: number
}

/** A packed GPU bend per dot, optionally shared by connected scene elements. */
export class AnchoredCursor {
  private targets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] | null = null
  private readonly uniforms: ReturnType<typeof anchoredCursorUniforms>
  private readonly scene = new THREE.Scene()
  private readonly simulation: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly clearColor = new THREE.Color()
  private readonly viewport = new THREE.Vector4()
  private readonly scissor = new THREE.Vector4()
  private active = false
  private velocity = 0
  private lastX = 0
  private lastTime = 0
  private enabled = false
  private settleTime = 0
  private bendPixels: Uint8Array | null = null

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>,
    private readonly host: HTMLElement = renderer.domElement,
  ) {
    this.uniforms = points.material.uniforms as typeof this.uniforms
    const count = points.geometry.getAttribute('position').count
    const indices = Float32Array.from({ length: count }, (_, index) => index)
    points.geometry.setAttribute('aAnchorIndex', new THREE.BufferAttribute(indices, 1))
    const material = new THREE.ShaderMaterial({
      vertexShader: points.material.vertexShader,
      defines: { ...points.material.defines },
      fragmentShader: stateFragmentShader,
      uniforms: points.material.uniforms,
      depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false,
    })
    this.simulation = new THREE.Points(points.geometry, material)
    this.simulation.frustumCulled = false
    this.simulation.matrixAutoUpdate = false
    this.scene.add(this.simulation)
    host.addEventListener('pointermove', this.pointerMove)
    host.addEventListener('pointerleave', this.pointerLeave)
    host.addEventListener('pointercancel', this.pointerLeave)
  }

  private pointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
    const rect = this.host.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const seconds = THREE.MathUtils.clamp((event.timeStamp - this.lastTime) / 1000, 1 / 240, 0.1)
    this.velocity = this.active
      ? THREE.MathUtils.clamp((event.clientX - this.lastX) * 2 / rect.height / seconds, -4, 4)
      : 0
    this.lastX = event.clientX
    this.lastTime = event.timeStamp
    this.uniforms.uAnchorPointer.value.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2)
    this.active = true
  }

  private pointerLeave = () => { this.active = false; this.velocity = 0 }

  private allocate() {
    const count = this.points.geometry.getAttribute('position').count
    const width = Math.min(256, Math.ceil(Math.sqrt(count)))
    const height = Math.ceil(count / width)
    const create = () => new THREE.WebGLRenderTarget(width, height, {
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
      depthBuffer: false, stencilBuffer: false,
    })
    this.targets = [create(), create()]
    this.uniforms.uAnchorSize.value.set(width, height)
    this.reset()
  }

  reset() {
    if (!this.targets) return
    const target = this.renderer.getRenderTarget()
    const alpha = this.renderer.getClearAlpha()
    this.renderer.getClearColor(this.clearColor)
    this.renderer.getViewport(this.viewport)
    this.renderer.getScissor(this.scissor)
    const scissorTest = this.renderer.getScissorTest()
    this.renderer.setScissorTest(false)
    for (const buffer of this.targets) {
      this.renderer.setRenderTarget(buffer)
      // Select the data target before setting its clear color: canvas sRGB
      // conversion would turn the encoded neutral bend into a positive bend.
      this.renderer.setClearColor(new THREE.Color(127 / 255, 128 / 255, 0), 1)
      this.renderer.clear()
    }
    this.renderer.setRenderTarget(target)
    this.renderer.setViewport(this.viewport)
    this.renderer.setScissor(this.scissor)
    this.renderer.setScissorTest(scissorTest)
    this.renderer.setClearColor(this.clearColor, alpha)
    this.uniforms.uAnchorState.value = this.targets[0].texture
    this.settleTime = 0
  }

  /** Returns whether dots need rendering while a paused scene settles. */
  step(camera: THREE.Camera, delta: number, config: CursorConfig, allowed = true, radiusScale = 1) {
    const enabled = config.cursorForceEnabled && config.cursorForceMode === 'anchored' && allowed
    this.uniforms.uAnchorEnabled.value = enabled ? 1 : 0
    if (!enabled) {
      if (this.enabled) { this.reset(); this.pointerLeave() }
      this.enabled = false
      return false
    }
    this.enabled = true
    if (!this.targets) this.allocate()
    const [read, write] = this.targets!
    const returnRate = Math.max(config.cursorForceReturn, 0.1)
    if (this.active) this.settleTime = 12 / returnRate
    else this.settleTime = Math.max(0, this.settleTime - delta)
    this.uniforms.uAnchorAspect.value = this.host.clientWidth / Math.max(this.host.clientHeight, 1)
    this.uniforms.uAnchorActive.value = this.active ? 1 : 0
    this.uniforms.uAnchorVelocity.value = this.velocity
    this.uniforms.uAnchorRadius.value = config.cursorForceRadius * radiusScale
    this.uniforms.uAnchorStrength.value = config.cursorForceStrength
    this.uniforms.uAnchorReturn.value = returnRate
    this.uniforms.uAnchorDelta.value = Math.min(delta, 0.05)
    this.uniforms.uAnchorState.value = read.texture
    this.points.updateWorldMatrix(true, false)
    this.simulation.matrix.copy(this.points.matrixWorld)

    const target = this.renderer.getRenderTarget()
    const autoClear = this.renderer.autoClear
    this.renderer.getViewport(this.viewport)
    this.renderer.getScissor(this.scissor)
    const scissorTest = this.renderer.getScissorTest()
    try {
      this.uniforms.uAnchorPass.value = 1
      this.renderer.autoClear = false
      this.renderer.setScissorTest(false)
      this.renderer.setRenderTarget(write)
      this.renderer.render(this.scene, camera)
    } finally {
      this.uniforms.uAnchorPass.value = 0
      this.renderer.setRenderTarget(target)
      this.renderer.setViewport(this.viewport)
      this.renderer.setScissor(this.scissor)
      this.renderer.setScissorTest(scissorTest)
      this.renderer.autoClear = autoClear
    }
    this.targets = [write, read]
    this.uniforms.uAnchorState.value = write.texture
    this.velocity *= Math.exp(-9.75 * delta)
    return this.active || this.settleTime > 0
  }

  /** Opt-in small state readback for DOM labels that must match this GPU frame. */
  readBends(output: Float32Array) {
    if (!this.enabled || !this.targets) { output.fill(0); return }
    const target = this.targets[0]
    const size = target.width * target.height * 4
    if (!this.bendPixels || this.bendPixels.length !== size) this.bendPixels = new Uint8Array(size)
    this.renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, this.bendPixels)
    for (let index = 0; index < output.length; index++) {
      const offset = index * 4
      const bend = (this.bendPixels[offset] / 255 + this.bendPixels[offset + 1] / 65025) * 2.2 - 1.1
      output[index] = Math.abs(bend) < .0003 ? 0 : bend
    }
  }

  dispose() {
    this.host.removeEventListener('pointermove', this.pointerMove)
    this.host.removeEventListener('pointerleave', this.pointerLeave)
    this.host.removeEventListener('pointercancel', this.pointerLeave)
    this.simulation.material.dispose()
    this.targets?.forEach(target => target.dispose())
    this.bendPixels = null
    this.uniforms.uAnchorState.value = null
    this.uniforms.uAnchorEnabled.value = 0
  }
}
