import type {WaveConfig} from '../types'
import { parseWaveConfig } from '../config/validateWaveConfig'
import pointVertexShader from '../shaders/cloud.vert.glsl'
import pointFragmentShader from '../shaders/cloud.frag.glsl'
import connectionVertexShader from '../shaders/cloud-connection.vert.glsl'
import connectionFragmentShader from '../shaders/cloud-connection.frag.glsl'
import { useEffect, useRef, type ReactElement } from 'react'
import * as THREE from 'three'
import {
  buildCloudConnectionChains,
  buildCloudPositions,
  cloudHash,
  CLOUD_STREAK_MAX_SEGMENTS,
  getCloudGeometryOptions,
  transformCloudPositions,
} from '../lib/cloudGeometry'
import { evaluateBezier, evaluateMorphEasing } from '../lib/morphEasing'
import { AnchoredCursor, anchoredCursorUniforms, withAnchoredCursor } from '../lib/anchoredCursor'
import configData from '../config/cloudCardConfig.json'

const defaultConfig = parseWaveConfig(configData, 'CloudCardField')
const CAMERA_RADIUS = Math.hypot(15, 22)
const HERO_WIDTH = 1200
const HERO_HEIGHT = 422
const HERO_ZOOM_RATIO = 0.69
const HERO_SURFACE = '#f4f6f8'
const EXPRESSIVE = [0.4, 0.14, 0.3, 1] as const
const BALL_HOLD_MS = 100
const EXPANSION_MS = 400
const BALL_RADIUS = 1.65
const MAX_ACTIVE_STREAKS = 16
const STREAK_DURATION = 0.88
const STREAK_DRAW_DURATION = 0.46
const STREAK_HOLD_DURATION = 0.14
const QUAD_ALONG = [0, 0, 1, 0, 1, 1] as const
const QUAD_SIDE = [1, -1, 1, -1, -1, 1] as const

type ActiveStreak = {
  age: number
  chainIndex: number
}

function particlePhase(index: number) {
  const value = Math.sin(index * 91.173) * 43758.5453
  return (value - Math.floor(value)) * Math.PI * 2
}

function writeStreakSegment(
  starts: Float32Array,
  ends: Float32Array,
  alphas: Float32Array,
  positions: Float32Array,
  slot: number,
  segment: number,
  chain: number[],
  amount: number,
  alpha: number,
  time: number,
  breathing: number,
  config: WaveConfig,
) {
  const firstVertex = (slot * CLOUD_STREAK_MAX_SEGMENTS + segment) * 6
  const startIndex = chain[segment]
  const endIndex = chain[segment + 1]
  const startOffset = startIndex * 3
  const endOffset = endIndex * 3
  const startLength = Math.max(Math.hypot(
    positions[startOffset],
    positions[startOffset + 1],
    positions[startOffset + 2],
  ), 0.0001)
  const endLength = Math.max(Math.hypot(
    positions[endOffset],
    positions[endOffset + 1],
    positions[endOffset + 2],
  ), 0.0001)
  const startBreath = Math.sin(
    time * config.cloudBreathingSpeed + particlePhase(startIndex),
  ) * breathing
  const endBreath = Math.sin(
    time * config.cloudBreathingSpeed + particlePhase(endIndex),
  ) * breathing
  const startX = positions[startOffset]
    + positions[startOffset] / startLength * startBreath
  const startY = positions[startOffset + 1]
    + positions[startOffset + 1] / startLength * startBreath
  const startZ = positions[startOffset + 2]
    + positions[startOffset + 2] / startLength * startBreath
  const breathedEndX = positions[endOffset]
    + positions[endOffset] / endLength * endBreath
  const breathedEndY = positions[endOffset + 1]
    + positions[endOffset + 1] / endLength * endBreath
  const breathedEndZ = positions[endOffset + 2]
    + positions[endOffset + 2] / endLength * endBreath
  const endX = THREE.MathUtils.lerp(startX, breathedEndX, amount)
  const endY = THREE.MathUtils.lerp(startY, breathedEndY, amount)
  const endZ = THREE.MathUtils.lerp(startZ, breathedEndZ, amount)

  for (let vertex = 0; vertex < 6; vertex += 1) {
    const vertexIndex = firstVertex + vertex
    const outputOffset = vertexIndex * 3
    starts[outputOffset] = startX
    starts[outputOffset + 1] = startY
    starts[outputOffset + 2] = startZ
    ends[outputOffset] = endX
    ends[outputOffset + 1] = endY
    ends[outputOffset + 2] = endZ
    alphas[vertexIndex] = alpha
  }
}

type CloudCardFieldProps = {
  config?: WaveConfig
}

export default function CloudCardField({
  config = defaultConfig,
}: CloudCardFieldProps = {}): ReactElement | null {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      host.dataset.webglUnavailable = 'true'
      return
    }

    let renderFailed = false
    renderer.debug.onShaderError = () => {
      renderFailed = true
      renderer.domElement.style.visibility = 'hidden'
    }

    const pixelRatio = Math.min(window.devicePixelRatio, 2)
    const pointCount = Math.min(
      64512,
      Math.max(1, Math.round(config.columns * config.rows * config.cloudDensity)),
    )
    const sourcePositions = buildCloudPositions(
      pointCount,
      getCloudGeometryOptions(config),
    )
    const transformedPositions = transformCloudPositions(
      sourcePositions,
      new THREE.Vector3(config.scaleX, config.scaleY, config.scaleZ),
      new THREE.Vector3(config.rotationX, config.rotationY, config.rotationZ),
    )
    const phases = new Float32Array(pointCount)
    const ballPositions = new Float32Array(pointCount * 3)
    for (let index = 0; index < pointCount; index += 1) {
      phases[index] = particlePhase(index)
      // Match the destination octant so the burst travels outward from the ball.
      const y = cloudHash(index, 73)
      const azimuth = cloudHash(index, 74) * Math.PI / 2
      const radius = BALL_RADIUS * Math.cbrt(cloudHash(index, 75))
      const ring = radius * Math.sqrt(1 - y * y)
      const offset = index * 3
      ballPositions[offset] = Math.sign(transformedPositions[offset]) * ring * Math.cos(azimuth)
      ballPositions[offset + 1] = Math.sign(transformedPositions[offset + 1]) * radius * y
      ballPositions[offset + 2] = Math.sign(transformedPositions[offset + 2]) * ring * Math.sin(azimuth)
    }

    const pointGeometry = new THREE.BufferGeometry()
    pointGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(transformedPositions, 3),
    )
    pointGeometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    pointGeometry.setAttribute('aBallPosition', new THREE.BufferAttribute(ballPositions, 3))
    pointGeometry.computeBoundingSphere()
    const pointUniforms = {
      ...anchoredCursorUniforms(),
      uExpansion: { value: 0 },
      uBreathing: { value: config.cloudBreathing },
      uBreathingSpeed: { value: config.cloudBreathingSpeed },
      uColor: { value: new THREE.Color(config.pointColor) },
      uOpacity: { value: config.opacity },
      uPointSize: { value: config.pointSize * pixelRatio },
      uTime: { value: 0 },
    }
    const pointMaterial = new THREE.ShaderMaterial({
      depthTest: true,
      depthWrite: true,
      fragmentShader: pointFragmentShader,
      transparent: true,
      uniforms: pointUniforms,
      vertexShader: withAnchoredCursor(pointVertexShader),
    })
    const points = new THREE.Points(pointGeometry, pointMaterial)
    points.frustumCulled = false
    points.scale.setScalar(config.scale)
    const anchoredCursor = new AnchoredCursor(renderer, points, host)

    const vertexCount = MAX_ACTIVE_STREAKS * CLOUD_STREAK_MAX_SEGMENTS * 6
    const starts = new Float32Array(vertexCount * 3)
    const ends = new Float32Array(vertexCount * 3)
    const alphas = new Float32Array(vertexCount)
    const along = new Float32Array(vertexCount)
    const sides = new Float32Array(vertexCount)
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      along[vertex] = QUAD_ALONG[vertex % 6]
      sides[vertex] = QUAD_SIDE[vertex % 6]
    }
    const positionAttribute = new THREE.BufferAttribute(starts, 3)
    const endAttribute = new THREE.BufferAttribute(ends, 3)
    const alphaAttribute = new THREE.BufferAttribute(alphas, 1)
    positionAttribute.setUsage(THREE.DynamicDrawUsage)
    endAttribute.setUsage(THREE.DynamicDrawUsage)
    alphaAttribute.setUsage(THREE.DynamicDrawUsage)
    const connectionGeometry = new THREE.BufferGeometry()
    connectionGeometry.setAttribute('position', positionAttribute)
    connectionGeometry.setAttribute('aConnectionEnd', endAttribute)
    connectionGeometry.setAttribute(
      'aConnectionAlong',
      new THREE.BufferAttribute(along, 1),
    )
    connectionGeometry.setAttribute(
      'aConnectionSide',
      new THREE.BufferAttribute(sides, 1),
    )
    connectionGeometry.setAttribute('aConnectionAlpha', alphaAttribute)
    const connectionUniforms = {
      uColor: { value: new THREE.Color(config.cloudConnectionColor) },
      uDiameter: { value: config.cloudConnectionDiameter },
      uOpacity: { value: config.opacity * 0.9 },
      uResolution: { value: new THREE.Vector2(1, 1) },
    }
    const connectionMaterial = new THREE.ShaderMaterial({
      depthTest: true,
      depthWrite: false,
      fragmentShader: connectionFragmentShader,
      transparent: true,
      uniforms: connectionUniforms,
      vertexShader: connectionVertexShader,
    })
    const connections = new THREE.Mesh(connectionGeometry, connectionMaterial)
    connections.frustumCulled = false
    connections.renderOrder = 1
    connections.scale.setScalar(config.scale)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(HERO_SURFACE)
    scene.add(points, connections)

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
    const lookAt = new THREE.Vector3(
      config.cameraTargetX,
      config.cameraTargetY,
      config.cameraTargetZ,
    )
    camera.position.setFromSpherical(new THREE.Spherical(
      CAMERA_RADIUS,
      THREE.MathUtils.degToRad(90 - config.cameraElevation),
      THREE.MathUtils.degToRad(config.cameraAzimuth),
    )).add(lookAt)
    camera.lookAt(lookAt)

    renderer.setPixelRatio(pixelRatio)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.setAttribute('aria-hidden', 'true')
    Object.assign(renderer.domElement.style, { display: 'block', width: '100%', height: '100%', visibility: 'hidden' })
    host.appendChild(renderer.domElement)

    const onContextLost = () => {
      renderer.domElement.style.visibility = 'hidden'
    }
    const onContextRestored = () => {
      renderFailed = false
      requestFrame()
    }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored)

    const chains = buildCloudConnectionChains(sourcePositions, pointCount)
    const activeStreaks: ActiveStreak[] = []
    const chainLength = THREE.MathUtils.clamp(
      Math.round(config.cloudConnectionChainLength),
      1,
      CLOUD_STREAK_MAX_SEGMENTS,
    )
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let animationFrame = 0
    let firstPaintTime: number | undefined
    let expanded = false
    let elapsed = 0
    let lastFrame = performance.now()
    let spawnAccumulator = 0.82
    let spawnSequence = 0
    let intersectsViewport = true
    let documentVisible = !document.hidden

    function requestFrame() {
      if (!animationFrame && intersectsViewport && documentVisible) {
        animationFrame = window.requestAnimationFrame(frame)
      }
    }

    const resize = () => {
      const width = Math.max(host.clientWidth, 1)
      const height = Math.max(host.clientHeight, 1)
      renderer.setSize(width, height, false)
      camera.left = -width / 2
      camera.right = width / 2
      camera.top = height / 2
      camera.bottom = -height / 2
      const fit = Math.min(1, width / HERO_WIDTH, height / HERO_HEIGHT)
      camera.zoom = config.cameraZoom * HERO_ZOOM_RATIO * fit
      camera.updateProjectionMatrix()
      pointUniforms.uPointSize.value = config.pointSize * pixelRatio * Math.max(0.6, fit)
      connectionUniforms.uResolution.value.set(width, height)
      requestFrame()
    }

    const updateConnections = (delta: number, isReduced: boolean) => {
      alphas.fill(0)
      const breathing = isReduced ? 0 : config.cloudBreathing

      if (isReduced) {
        const staticCount = Math.min(3, chains.length)
        for (let slot = 0; slot < staticCount; slot += 1) {
          const chain = chains[slot * 17 % chains.length]
          for (let segment = 0; segment < chainLength; segment += 1) {
            writeStreakSegment(
              starts,
              ends,
              alphas,
              transformedPositions,
              slot,
              segment,
              chain,
              1,
              0.24,
              elapsed,
              0,
              config,
            )
          }
        }
      } else {
        spawnAccumulator += delta * config.cloudConnectionFrequency
        let spawnedThisFrame = 0
        while (spawnAccumulator >= 1 && spawnedThisFrame < 2 && chains.length) {
          spawnAccumulator -= 1
          activeStreaks.push({
            age: 0,
            chainIndex: Math.floor(cloudHash(spawnSequence, 89) * chains.length),
          })
          spawnSequence += 1
          if (activeStreaks.length > MAX_ACTIVE_STREAKS) activeStreaks.shift()
          spawnedThisFrame += 1
        }

        const streakSpeed = Math.max(config.cloudConnectionSpeed, 0.05)
        const duration = STREAK_DURATION / streakSpeed
        for (let index = activeStreaks.length - 1; index >= 0; index -= 1) {
          activeStreaks[index].age += delta
          if (activeStreaks[index].age >= duration) activeStreaks.splice(index, 1)
        }

        const drawDuration = STREAK_DRAW_DURATION / streakSpeed
        const fadeStart = (STREAK_DRAW_DURATION + STREAK_HOLD_DURATION) / streakSpeed
        activeStreaks.forEach((streak, slot) => {
          const chain = chains[streak.chainIndex]
          const draw = THREE.MathUtils.clamp(evaluateMorphEasing(
            config.cloudConnectionEasing,
            THREE.MathUtils.clamp(streak.age / drawDuration, 0, 1),
          ), 0, 1)
          const fade = streak.age <= fadeStart
            ? 1
            : 1 - THREE.MathUtils.clamp(
              (streak.age - fadeStart) / (duration - fadeStart),
              0,
              1,
            )

          for (let segment = 0; segment < chainLength; segment += 1) {
            const amount = THREE.MathUtils.clamp(
              draw * chainLength - segment,
              0,
              1,
            )
            if (amount <= 0) continue
            writeStreakSegment(
              starts,
              ends,
              alphas,
              transformedPositions,
              slot,
              segment,
              chain,
              amount,
              fade * (0.6 + amount * 0.4),
              elapsed,
              breathing,
              config,
            )
          }
        })
      }

      positionAttribute.needsUpdate = true
      endAttribute.needsUpdate = true
      alphaAttribute.needsUpdate = true
    }

    function frame(now: number) {
      animationFrame = 0
      const delta = THREE.MathUtils.clamp((now - lastFrame) / 1000, 0, 0.05)
      lastFrame = now
      if (!intersectsViewport || !documentVisible || renderFailed || renderer.getContext().isContextLost()) return

      const isReduced = reducedMotion.matches
      if (!expanded) {
        const progress = firstPaintTime === undefined ? 0 : (now - firstPaintTime - BALL_HOLD_MS) / EXPANSION_MS
        expanded = isReduced || progress >= 1
        pointUniforms.uExpansion.value = expanded ? 1 : evaluateBezier(EXPRESSIVE, progress)
      }
      if (!isReduced) elapsed += delta
      pointUniforms.uTime.value = elapsed
      pointUniforms.uBreathing.value = isReduced ? 0 : config.cloudBreathing
      connections.visible = expanded
      if (expanded) updateConnections(delta, isReduced)
      anchoredCursor.step(camera, delta, config, expanded && !isReduced)
      renderer.render(scene, camera)
      if (renderFailed) return
      renderer.domElement.style.visibility = 'visible'
      firstPaintTime ??= performance.now()
      if (!isReduced) requestFrame()
    }

    const resizeObserver = new ResizeObserver(resize)
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        intersectsViewport = entry.isIntersecting
        requestFrame()
      },
      { threshold: 0.01 },
    )
    const handleVisibilityChange = () => {
      documentVisible = !document.hidden
      requestFrame()
    }

    resizeObserver.observe(host)
    intersectionObserver.observe(host)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    reducedMotion.addEventListener('change', requestFrame)
    resize()

    return () => {
      window.cancelAnimationFrame(animationFrame)
      anchoredCursor.dispose()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      reducedMotion.removeEventListener('change', requestFrame)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored)
      intersectionObserver.disconnect()
      resizeObserver.disconnect()
      pointGeometry.dispose()
      pointMaterial.dispose()
      connectionGeometry.dispose()
      connectionMaterial.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [config])

  return <div ref={hostRef} style={{ width: '100%', height: '100%' }} />
}
