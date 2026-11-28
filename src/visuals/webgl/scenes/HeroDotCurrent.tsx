import type {WaveConfig} from '../types'
import vertexShader from '../shaders/hero.vert.glsl?raw'
import fragmentShader from '../shaders/hero.frag.glsl?raw'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { WaterFieldSimulation, type WaterImpulse } from '../lib/waterField'
import { AnchoredCursor, anchoredCursorUniforms, withAnchoredCursor } from '../lib/anchoredCursor'
import configData from '../config/heroMorphConfig.json'
import { parseWaveConfig } from '../config/validateWaveConfig'

const defaultConfig = parseWaveConfig(configData, 'hero')

const CAMERA_RADIUS = Math.hypot(15, 22)
const MAX_PIXEL_RATIO = 2
const WATER_STEP = 1 / 30


function createGeometry(config:WaveConfig) {
  const count = Math.min(
    64512,
    Math.max(1, Math.round(config.columns * config.rows)),
  )
  const positions = new Float32Array(count * 3)
  const pointIndices = new Float32Array(count)
  const fieldWidth = config.fieldWidth * config.currentSpan
  const fieldHeight = config.fieldHeight * config.currentSpan

  for (let index = 0; index < count; index += 1) {
    const row = Math.floor(index / config.columns)
    const column = index % config.columns
    const u = (column + 0.5) / config.columns
    const v = (row + 0.5) / config.rows
    const positionIndex = index * 3
    positions[positionIndex] = (u - 0.5) * fieldWidth
    positions[positionIndex + 1] = 0
    positions[positionIndex + 2] = (v - 0.5) * fieldHeight
    pointIndices[index] = index
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aPointIndex', new THREE.BufferAttribute(pointIndices, 1))
  return geometry
}

export default function HeroDotCurrent({config=defaultConfig, paused=false}:{config?:WaveConfig; paused?:boolean}={}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'),
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      host.dataset.webglUnavailable = 'true'
      return
    }

    const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
    const fieldWidth = config.fieldWidth * config.currentSpan
    const fieldHeight = config.fieldHeight * config.currentSpan
    const scene = new THREE.Scene()
    scene.background = null

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
    const lookAt = new THREE.Vector3(
      config.cameraTargetX,
      config.cameraTargetY,
      config.cameraTargetZ,
    )
    const spherical = new THREE.Spherical(
      CAMERA_RADIUS,
      THREE.MathUtils.degToRad(90 - config.cameraElevation),
      THREE.MathUtils.degToRad(config.cameraAzimuth),
    )
    camera.position.setFromSpherical(spherical).add(lookAt)
    camera.lookAt(lookAt)

    const geometry = createGeometry(config)
    const cursor = new THREE.Vector2(8, 8)
    const cursorTarget = new THREE.Vector2(8, 8)
    const zeroWaterTexture = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 0]),
      1,
      1,
      THREE.RGBAFormat,
    )
    zeroWaterTexture.needsUpdate = true
    const uniforms = {
      ...anchoredCursorUniforms(),
      uTime: { value: 0 },
      uFieldWidth: { value: fieldWidth },
      uFieldHeight: { value: fieldHeight },
      uAmplitude: { value: config.amplitude },
      uFrequencyZ: { value: config.frequencyZ },
      uCurrentDirection: { value: config.currentDirection },
      uCurrentSpeed: { value: config.currentSpeed },
      uCurrentMeander: { value: config.currentMeander },
      uCurrentSurfaceScale: { value: config.currentSurfaceScale },
      uTwistX: { value: config.twistX },
      uTwistY: { value: config.twistY },
      uTwistZ: { value: config.twistZ },
      uTwistPowerX: { value: config.twistPowerX },
      uTwistPowerY: { value: config.twistPowerY },
      uTwistPowerZ: { value: config.twistPowerZ },
      uPointSize: { value: config.pointSize * pixelRatio },
      uSourceScale: {
        value: new THREE.Vector3(config.scaleX, config.scaleY, config.scaleZ),
      },
      uSourceRotation: {
        value: new THREE.Vector3(
          THREE.MathUtils.degToRad(config.rotationX),
          THREE.MathUtils.degToRad(config.rotationY),
          THREE.MathUtils.degToRad(config.rotationZ),
        ),
      },
      uCursor: { value: cursor },
      uCursorInfluence: { value: 0 },
      uCursorForceStrength: { value: config.cursorForceStrength },
      uCursorForceRadius: { value: config.cursorForceRadius },
      uViewportAspect: { value: 1 },
      uWaterField: { value: zeroWaterTexture as THREE.Texture },
      uWaterEnabled: { value: 0 },
      uColor: { value: new THREE.Color(config.pointColor) },
      uOpacity: { value: config.opacity },
    }
    const material = new THREE.ShaderMaterial({
      depthWrite: true,
      fragmentShader,
      transparent: true,
      uniforms,
      vertexShader: withAnchoredCursor(vertexShader),
    })
    const points = new THREE.Points(geometry, material)
    points.frustumCulled = false
    points.scale.setScalar(config.scale)
    scene.add(points)
    const anchoredCursor = new AnchoredCursor(renderer, points, host)

    const waterSimulation = new WaterFieldSimulation(renderer)
    if (waterSimulation.supported) {
      uniforms.uWaterField.value = waterSimulation.texture
    }

    renderer.setPixelRatio(pixelRatio)
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.setAttribute('aria-hidden', 'true')
    host.appendChild(renderer.domElement)

    let hostWidth = 1
    let hostHeight = 1
    let intersectsViewport = true
    let pointerActive = false
    let cursorInfluence = 0
    let waterAccumulator = 0
    let elapsed = 0
    let lastFrame = performance.now()
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const rawPointerVelocity = new THREE.Vector2()
    const pointerInput = {
      tracking: false,
      clientX: 0,
      clientY: 0,
      time: 0,
      smoothedVelocity: new THREE.Vector2(),
    }
    const pendingImpulse: WaterImpulse & { active: boolean } = {
      position: new THREE.Vector2(0.5, 0.5),
      velocity: new THREE.Vector2(),
      active: false,
    }

    const resize = () => {
      const width = Math.max(host.clientWidth, 1)
      const height = Math.max(host.clientHeight, 1)
      hostWidth = width
      hostHeight = height
      renderer.setSize(width, height, false)
      camera.left = -width / 2
      camera.right = width / 2
      camera.top = height / 2
      camera.bottom = -height / 2
      camera.zoom = config.cameraZoom * Math.min(1, width / 880)
      camera.updateProjectionMatrix()
      uniforms.uViewportAspect.value = width / height
    }

    const updateCursor = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      const bounds = host.getBoundingClientRect()
      cursorTarget.set(
        ((event.clientX - bounds.left) / hostWidth) * 2 - 1,
        1 - ((event.clientY - bounds.top) / hostHeight) * 2,
      )
      pointerActive = config.cursorForceEnabled

      if (config.cursorForceMode !== 'water' || reducedMotion.matches) return
      if (!pointerInput.tracking) {
        pointerInput.tracking = true
        pointerInput.clientX = event.clientX
        pointerInput.clientY = event.clientY
        pointerInput.time = event.timeStamp
        return
      }

      const deltaX = event.clientX - pointerInput.clientX
      const deltaY = event.clientY - pointerInput.clientY
      if (Math.hypot(deltaX, deltaY) < 0.75) return

      const pointerDelta = THREE.MathUtils.clamp(
        (event.timeStamp - pointerInput.time) / 1000,
        1 / 240,
        0.05,
      )
      pointerInput.clientX = event.clientX
      pointerInput.clientY = event.clientY
      pointerInput.time = event.timeStamp
      rawPointerVelocity
        .set(
          (deltaX / hostWidth) * 2 / pointerDelta,
          (-deltaY / hostHeight) * 2 / pointerDelta,
        )
        .clampLength(0, 4)
      pointerInput.smoothedVelocity.lerp(rawPointerVelocity, 0.58)
      pendingImpulse.position.set(
        THREE.MathUtils.clamp((event.clientX - bounds.left) / hostWidth, 0, 1),
        THREE.MathUtils.clamp(1 - (event.clientY - bounds.top) / hostHeight, 0, 1),
      )
      pendingImpulse.velocity
        .copy(pointerInput.smoothedVelocity)
        .multiplyScalar(0.5)
      pendingImpulse.active = true
    }

    const clearCursor = () => {
      pointerActive = false
      cursorTarget.set(8, 8)
      pointerInput.tracking = false
      pointerInput.smoothedVelocity.set(0, 0)
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    resize()

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        intersectsViewport = entry.isIntersecting
        if (intersectsViewport) lastFrame = performance.now()
      },
      { threshold: 0.01 },
    )
    intersectionObserver.observe(host)

    host.addEventListener('pointerenter', updateCursor)
    host.addEventListener('pointermove', updateCursor)
    host.addEventListener('pointerleave', clearCursor)
    host.addEventListener('pointercancel', clearCursor)

    const render = (now: number) => {
      if (!intersectsViewport || document.hidden) {
        lastFrame = now
        return
      }

      const delta = Math.min((now - lastFrame) / 1000, 0.05)
      lastFrame = now
      if (!reducedMotion.matches && !pausedRef.current) elapsed += delta
      uniforms.uTime.value = elapsed
      cursor.lerp(cursorTarget, 1 - Math.exp(-26 * delta))

      const influenceTarget = pointerActive
        && config.cursorForceMode === 'repel'
        && !reducedMotion.matches
        ? 1
        : 0
      const influenceRate = influenceTarget > 0.5 ? 18 : config.cursorForceReturn
      cursorInfluence = THREE.MathUtils.lerp(
        cursorInfluence,
        influenceTarget,
        1 - Math.exp(-influenceRate * delta),
      )
      uniforms.uCursorInfluence.value = cursorInfluence

      const waterEnabled = config.cursorForceEnabled
        && config.cursorForceMode === 'water'
        && !reducedMotion.matches
        && waterSimulation.supported
      uniforms.uWaterEnabled.value = waterEnabled ? 1 : 0
      if (waterEnabled) {
        waterAccumulator = Math.min(waterAccumulator + delta, WATER_STEP * 3)
        let steps = 0
        while (waterAccumulator >= WATER_STEP && steps < 2) {
          waterSimulation.step(
            config.cursorWaterModel,
            config,
            pendingImpulse.active ? pendingImpulse : null,
            hostWidth / Math.max(hostHeight, 1),
            WATER_STEP,
          )
          pendingImpulse.active = false
          waterAccumulator -= WATER_STEP
          steps += 1
        }
        uniforms.uWaterField.value = waterSimulation.texture
      }
      anchoredCursor.step(camera, delta, config, !reducedMotion.matches)
      renderer.render(scene, camera)
    }

    renderer.setAnimationLoop(render)

    return () => {
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      host.removeEventListener('pointerenter', updateCursor)
      host.removeEventListener('pointermove', updateCursor)
      host.removeEventListener('pointerleave', clearCursor)
      host.removeEventListener('pointercancel', clearCursor)
      scene.remove(points)
      anchoredCursor.dispose()
      waterSimulation.dispose()
      zeroWaterTexture.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [config])

  return <div ref={hostRef} className="hero-dot-current" aria-hidden="true" />
}
