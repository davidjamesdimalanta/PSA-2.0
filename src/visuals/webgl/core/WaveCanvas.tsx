import vertexShader from '../shaders/wave.vert.glsl?raw'
import fragmentShader from '../shaders/wave.frag.glsl?raw'
import cloudConnectionVertexShader from '../shaders/wave-connection.vert.glsl?raw'
import cloudConnectionFragmentShader from '../shaders/wave-connection.frag.glsl?raw'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  buildCloudConnectionChains,
  buildCloudPositions,
  cloudHash,
  CLOUD_STREAK_MAX_SEGMENTS,
  getCloudGeometryOptions,
  transformCloudPositions,
} from '../lib/cloudGeometry'
import { evaluateMorphEasing } from '../lib/morphEasing'
import { getSourcePointCount } from '../lib/pointCount'
import { WaterFieldSimulation, type WaterImpulse } from '../lib/waterField'
import { AnchoredCursor, anchoredCursorUniforms, withAnchoredCursor } from '../lib/anchoredCursor'
import type { CameraPose, SurfaceShape, WaveConfig } from '../types'

const CAMERA_RADIUS = Math.hypot(15, 22)

const cameraKeys: (keyof CameraPose)[] = [
  'cameraAzimuth',
  'cameraElevation',
  'cameraTargetX',
  'cameraTargetY',
  'cameraTargetZ',
  'cameraZoom',
]

function sameCameraPose(left: CameraPose, right: CameraPose) {
  return cameraKeys.every((key) => left[key] === right[key])
}

function roundCameraValue(value: number) {
  return Number(value.toFixed(2))
}

function getSurfaceMode(shape: SurfaceShape) {
  if (shape === 'globeFibonacci') return 1
  if (shape === 'globeGrid') return 2
  if (shape === 'globeMap') return 3
  if (shape === 'cloud') return 4
  return 0
}

function buildGridGeometry(config: WaveConfig) {
  const sourceCount = getSourcePointCount(config)
  const count = sourceCount
  const positions = new Float32Array(count * 3)
  const uvs = new Float32Array(count * 2)
  const pointIndices = new Float32Array(count)
  let positionIndex = 0
  let uvIndex = 0
  let pointIndex = 0
  const fieldSpan = config.surfaceShape === 'ribbon' && config.motionMode === 'current'
    ? config.currentSpan
    : 1
  const fieldWidth = config.fieldWidth * fieldSpan
  const fieldHeight = config.fieldHeight * fieldSpan
  const cloudPositions = config.surfaceShape === 'cloud'
    ? buildCloudPositions(sourceCount, getCloudGeometryOptions(config))
    : null

  for (let index = 0; index < count; index += 1) {
    const sourceIndex = index < sourceCount
      ? index
      : Math.floor(
        (((index - sourceCount + 1) * 0.61803398875) % 1) * sourceCount,
      )
    const row = Math.floor(sourceIndex / config.columns)
    const column = sourceIndex % config.columns
    const currentMode = config.surfaceShape === 'ribbon' && config.motionMode === 'current'
    const v = currentMode
      ? (row + 0.5) / config.rows
      : config.rows === 1 ? 0.5 : row / (config.rows - 1)
    const u = currentMode
      ? (column + 0.5) / config.columns
      : config.columns === 1 ? 0.5 : column / (config.columns - 1)
    if (cloudPositions) {
      const cloudPositionIndex = sourceIndex * 3
      positions[positionIndex] = cloudPositions[cloudPositionIndex]
      positions[positionIndex + 1] = cloudPositions[cloudPositionIndex + 1]
      positions[positionIndex + 2] = cloudPositions[cloudPositionIndex + 2]
    } else {
      positions[positionIndex] = (u - 0.5) * fieldWidth
      positions[positionIndex + 1] = 0
      positions[positionIndex + 2] = (v - 0.5) * fieldHeight
    }
    uvs[uvIndex] = u
    uvs[uvIndex + 1] = v
    pointIndices[pointIndex] = sourceIndex
    positionIndex += 3
    uvIndex += 2
    pointIndex += 1
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aGridUv', new THREE.BufferAttribute(uvs, 2))
  geometry.setAttribute('aPointIndex', new THREE.BufferAttribute(pointIndices, 1))
  geometry.setAttribute('aMorphTarget', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute(
    'aSourceHighlight',
    new THREE.BufferAttribute(new Float32Array(count), 1),
  )
  geometry.setAttribute(
    'aTargetHighlight',
    new THREE.BufferAttribute(new Float32Array(count), 1),
  )
  geometry.computeBoundingSphere()
  return geometry
}

const MAX_ACTIVE_CLOUD_STREAKS = 16
const CLOUD_STREAK_DURATION = 0.88
const CLOUD_STREAK_DRAW_DURATION = 0.46
const CLOUD_STREAK_HOLD_DURATION = 0.14

type ActiveCloudStreak = {
  chainIndex: number
  age: number
}

const CLOUD_QUAD_ALONG = [0, 0, 1, 0, 1, 1] as const
// Keep both triangles counter-clockwise in screen space. The previous side
// order wound every camera-facing quad clockwise, so Three.js culled the
// complete streak layer as back faces before it reached the fragment shader.
const CLOUD_QUAD_SIDE = [1, -1, 1, -1, -1, 1] as const

function cloudParticlePhase(index: number) {
  const value = Math.sin(index * 91.173) * 43758.5453
  return (value - Math.floor(value)) * Math.PI * 2
}

function writeCloudStreakSegment(
  starts: Float32Array,
  ends: Float32Array,
  alphas: Float32Array,
  transformedPositions: Float32Array,
  slot: number,
  segment: number,
  chain: number[],
  amount: number,
  alpha: number,
  cloudTime: number,
  breathing: number,
  breathingSpeed: number,
) {
  const firstVertex = (slot * CLOUD_STREAK_MAX_SEGMENTS + segment) * 6
  const startOffset = chain[segment] * 3
  const endOffset = chain[segment + 1] * 3
  const startLength = Math.max(Math.hypot(
    transformedPositions[startOffset],
    transformedPositions[startOffset + 1],
    transformedPositions[startOffset + 2],
  ), 0.0001)
  const endLength = Math.max(Math.hypot(
    transformedPositions[endOffset],
    transformedPositions[endOffset + 1],
    transformedPositions[endOffset + 2],
  ), 0.0001)
  const startBreath = Math.sin(
    cloudTime * breathingSpeed + cloudParticlePhase(chain[segment]),
  ) * breathing
  const endBreath = Math.sin(
    cloudTime * breathingSpeed + cloudParticlePhase(chain[segment + 1]),
  ) * breathing
  const startX = transformedPositions[startOffset]
    + transformedPositions[startOffset] / startLength * startBreath
  const startY = transformedPositions[startOffset + 1]
    + transformedPositions[startOffset + 1] / startLength * startBreath
  const startZ = transformedPositions[startOffset + 2]
    + transformedPositions[startOffset + 2] / startLength * startBreath
  const breathedEndX = transformedPositions[endOffset]
    + transformedPositions[endOffset] / endLength * endBreath
  const breathedEndY = transformedPositions[endOffset + 1]
    + transformedPositions[endOffset + 1] / endLength * endBreath
  const breathedEndZ = transformedPositions[endOffset + 2]
    + transformedPositions[endOffset + 2] / endLength * endBreath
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

type CloudConnectionsProps = {
  config: WaveConfig
  playing: boolean
  morphActive: boolean
  reducedMotion: boolean
}

function CloudConnections({
  config,
  playing,
  morphActive,
  reducedMotion,
}: CloudConnectionsProps) {
  const { size } = useThree()
  const materialRef = useRef<THREE.ShaderMaterial>(null)
  const activeStreaksRef = useRef<ActiveCloudStreak[]>([])
  const spawnAccumulatorRef = useRef(0.82)
  const spawnSequenceRef = useRef(0)
  const cloudTimeRef = useRef(0)
  const sourceCount = getSourcePointCount(config)
  const sourcePositions = useMemo(
    () => buildCloudPositions(sourceCount, getCloudGeometryOptions(config)),
    [
      config.cloudDepth,
      config.cloudEdgeSoftness,
      config.cloudLobeDefinition,
      config.fieldHeight,
      config.fieldWidth,
      sourceCount,
    ],
  )
  const transformedPositions = useMemo(
    () => transformCloudPositions(
      sourcePositions,
      new THREE.Vector3(config.scaleX, config.scaleY, config.scaleZ),
      new THREE.Vector3(config.rotationX, config.rotationY, config.rotationZ),
    ),
    [
      config.rotationX,
      config.rotationY,
      config.rotationZ,
      config.scaleX,
      config.scaleY,
      config.scaleZ,
      sourcePositions,
    ],
  )
  const chains = useMemo(
    () => buildCloudConnectionChains(sourcePositions, sourceCount),
    [sourceCount, sourcePositions],
  )
  const geometry = useMemo(() => {
    const vertexCount = MAX_ACTIVE_CLOUD_STREAKS * CLOUD_STREAK_MAX_SEGMENTS * 6
    const starts = new Float32Array(vertexCount * 3)
    const ends = new Float32Array(vertexCount * 3)
    const alphas = new Float32Array(vertexCount)
    const along = new Float32Array(vertexCount)
    const sides = new Float32Array(vertexCount)
    const nextGeometry = new THREE.BufferGeometry()
    const positionAttribute = new THREE.BufferAttribute(starts, 3)
    const endAttribute = new THREE.BufferAttribute(ends, 3)
    const alphaAttribute = new THREE.BufferAttribute(alphas, 1)
    positionAttribute.setUsage(THREE.DynamicDrawUsage)
    endAttribute.setUsage(THREE.DynamicDrawUsage)
    alphaAttribute.setUsage(THREE.DynamicDrawUsage)
    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      along[vertex] = CLOUD_QUAD_ALONG[vertex % 6]
      sides[vertex] = CLOUD_QUAD_SIDE[vertex % 6]
    }
    nextGeometry.setAttribute('position', positionAttribute)
    nextGeometry.setAttribute('aConnectionEnd', endAttribute)
    nextGeometry.setAttribute('aConnectionAlong', new THREE.BufferAttribute(along, 1))
    nextGeometry.setAttribute('aConnectionSide', new THREE.BufferAttribute(sides, 1))
    nextGeometry.setAttribute('aConnectionAlpha', alphaAttribute)
    return nextGeometry
  }, [])
  const uniforms = useMemo(() => ({
    uColor: { value: new THREE.Color(config.cloudConnectionColor) },
    uOpacity: { value: config.opacity * 0.9 },
    uResolution: { value: new THREE.Vector2(size.width, size.height) },
    uDiameter: { value: config.cloudConnectionDiameter },
  }), [])

  useEffect(() => () => geometry.dispose(), [geometry])

  useEffect(() => {
    activeStreaksRef.current = []
    spawnAccumulatorRef.current = 0.82
    spawnSequenceRef.current = 0
    cloudTimeRef.current = 0
    const alphaAttribute = geometry.getAttribute('aConnectionAlpha') as THREE.BufferAttribute
    ;(alphaAttribute.array as Float32Array).fill(0)
    alphaAttribute.needsUpdate = true
  }, [chains, geometry])

  useEffect(() => {
    const material = materialRef.current
    if (!material) return
    material.uniforms.uColor.value.set(config.cloudConnectionColor)
    material.uniforms.uOpacity.value = config.opacity * 0.9
    material.uniforms.uResolution.value.set(size.width, size.height)
    material.uniforms.uDiameter.value = config.cloudConnectionDiameter
  }, [config.cloudConnectionColor, config.cloudConnectionDiameter, config.opacity, size.height, size.width])

  useFrame((_, delta) => {
    if (config.surfaceShape !== 'cloud') return
    const positionAttribute = geometry.getAttribute('position') as THREE.BufferAttribute
    const endAttribute = geometry.getAttribute('aConnectionEnd') as THREE.BufferAttribute
    const alphaAttribute = geometry.getAttribute('aConnectionAlpha') as THREE.BufferAttribute
    const starts = positionAttribute.array as Float32Array
    const ends = endAttribute.array as Float32Array
    const alphas = alphaAttribute.array as Float32Array
    alphas.fill(0)
    const chainLength = THREE.MathUtils.clamp(
      Math.round(config.cloudConnectionChainLength),
      1,
      CLOUD_STREAK_MAX_SEGMENTS,
    )
    const frameDelta = Math.min(delta, 0.05)
    if (playing && !reducedMotion) cloudTimeRef.current += frameDelta

    if (morphActive || chains.length === 0) {
      alphaAttribute.needsUpdate = true
      return
    }

    if (reducedMotion) {
      const staticCount = Math.min(3, chains.length)
      for (let streakIndex = 0; streakIndex < staticCount; streakIndex += 1) {
        const chain = chains[streakIndex * 17 % chains.length]
        for (let segment = 0; segment < chainLength; segment += 1) {
          writeCloudStreakSegment(
            starts,
            ends,
            alphas,
            transformedPositions,
            streakIndex,
            segment,
            chain,
            1,
            0.24,
            cloudTimeRef.current,
            0,
            config.cloudBreathingSpeed,
          )
        }
      }
      positionAttribute.needsUpdate = true
      endAttribute.needsUpdate = true
      alphaAttribute.needsUpdate = true
      return
    }

    if (playing) {
      spawnAccumulatorRef.current += frameDelta * config.cloudConnectionFrequency
      let spawnedThisFrame = 0
      while (spawnAccumulatorRef.current >= 1 && spawnedThisFrame < 2) {
        spawnAccumulatorRef.current -= 1
        const sequence = spawnSequenceRef.current
        spawnSequenceRef.current += 1
        activeStreaksRef.current.push({
          chainIndex: Math.floor(cloudHash(sequence, 89) * chains.length),
          age: 0,
        })
        if (activeStreaksRef.current.length > MAX_ACTIVE_CLOUD_STREAKS) {
          activeStreaksRef.current.shift()
        }
        spawnedThisFrame += 1
      }

      for (let index = activeStreaksRef.current.length - 1; index >= 0; index -= 1) {
        activeStreaksRef.current[index].age += frameDelta
        const duration = CLOUD_STREAK_DURATION / Math.max(config.cloudConnectionSpeed, 0.05)
        if (activeStreaksRef.current[index].age >= duration) {
          activeStreaksRef.current.splice(index, 1)
        }
      }
    }

    const streakSpeed = Math.max(config.cloudConnectionSpeed, 0.05)
    const streakDuration = CLOUD_STREAK_DURATION / streakSpeed
    const drawDuration = CLOUD_STREAK_DRAW_DURATION / streakSpeed
    const fadeStart = (CLOUD_STREAK_DRAW_DURATION + CLOUD_STREAK_HOLD_DURATION) / streakSpeed
    activeStreaksRef.current.forEach((streak, streakIndex) => {
      const chain = chains[streak.chainIndex]
      const rawDrawProgress = THREE.MathUtils.clamp(
        streak.age / drawDuration,
        0,
        1,
      )
      const drawProgress = THREE.MathUtils.clamp(
        evaluateMorphEasing(config.cloudConnectionEasing, rawDrawProgress),
        0,
        1,
      )
      const fade = streak.age <= fadeStart
        ? 1
        : 1 - THREE.MathUtils.clamp(
          (streak.age - fadeStart) / (streakDuration - fadeStart),
          0,
          1,
        )

      for (let segment = 0; segment < chainLength; segment += 1) {
        const localProgress = THREE.MathUtils.clamp(
          drawProgress * chainLength - segment,
          0,
          1,
        )
        if (localProgress <= 0) continue
        const segmentAlpha = fade * (0.6 + localProgress * 0.4)
        writeCloudStreakSegment(
          starts,
          ends,
          alphas,
          transformedPositions,
          streakIndex,
          segment,
          chain,
          localProgress,
          segmentAlpha,
          cloudTimeRef.current,
          config.cloudBreathing,
          config.cloudBreathingSpeed,
        )
      }
    })

    positionAttribute.needsUpdate = true
    endAttribute.needsUpdate = true
    alphaAttribute.needsUpdate = true
  })

  return (
    <mesh
      geometry={geometry}
      scale={config.scale}
      frustumCulled={false}
      renderOrder={1}
    >
      <shaderMaterial
        ref={materialRef}
        args={[{
          vertexShader: cloudConnectionVertexShader,
          fragmentShader: cloudConnectionFragmentShader,
          uniforms,
          transparent: true,
          depthTest: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
        }]}
      />
    </mesh>
  )
}

type DotFieldProps = {
  config: WaveConfig
  playing: boolean
  morphActive: boolean
  cursorForceActive: boolean
  cameraInteracting: boolean
  reducedMotion: boolean
}

type TrailSample = {
  position: THREE.Vector2
  velocity: THREE.Vector2
  age: number
}

const MAX_WATER_TRAIL_SAMPLES = 12
const WATER_STEP = 1 / 30

function DotField({
  config,
  playing,
  morphActive,
  cursorForceActive,
  cameraInteracting,
  reducedMotion,
}: DotFieldProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)
  const pointsRef = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null)
  const anchoredCursorRef = useRef<AnchoredCursor | null>(null)
  const cursorPositionRef = useRef(new THREE.Vector2(8, 8))
  const waterSimulationRef = useRef<WaterFieldSimulation | null>(null)
  const waterAccumulatorRef = useRef(0)
  const waterClockRef = useRef(0)
  const waterSuspendedRef = useRef(false)
  const trailSamplesRef = useRef<TrailSample[]>([])
  const pendingImpulseRef = useRef<WaterImpulse & { active: boolean }>({
    position: new THREE.Vector2(0.5, 0.5),
    velocity: new THREE.Vector2(),
    active: false,
  })
  const pointerInputRef = useRef({
    tracking: false,
    clientX: 0,
    clientY: 0,
    time: 0,
    smoothedVelocity: new THREE.Vector2(),
  })
  const interactionStateRef = useRef({
    cursorForceActive,
    cameraInteracting,
    morphActive,
    reducedMotion,
    forceEnabled: config.cursorForceEnabled,
    forceMode: config.cursorForceMode,
  })
  interactionStateRef.current = {
    cursorForceActive,
    cameraInteracting,
    morphActive,
    reducedMotion,
    forceEnabled: config.cursorForceEnabled,
    forceMode: config.cursorForceMode,
  }
  const { gl, pointer, size, camera } = useThree()
  const waterTrailUniforms = useMemo(
    () => Array.from(
      { length: MAX_WATER_TRAIL_SAMPLES },
      () => new THREE.Vector4(0, 0, 0, 0),
    ),
    [],
  )
  const waterTrailVelocityUniforms = useMemo(
    () => Array.from(
      { length: MAX_WATER_TRAIL_SAMPLES },
      () => new THREE.Vector2(),
    ),
    [],
  )
  const zeroWaterTexture = useMemo(() => {
    const texture = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 0]),
      1,
      1,
      THREE.RGBAFormat,
    )
    texture.needsUpdate = true
    return texture
  }, [])
  const geometry = useMemo(
    () => buildGridGeometry(config),
    [
      config.columns,
      config.rows,
      config.fieldWidth,
      config.fieldHeight,
      config.cloudDensity,
      config.cloudDepth,
      config.cloudEdgeSoftness,
      config.cloudLobeDefinition,
      config.surfaceShape,
      config.motionMode,
      config.currentSpan,
    ],
  )

  const uniforms = useMemo(
    () => ({
      ...anchoredCursorUniforms(),
      uTime: { value: 0 },
      uSpeed: { value: config.speed },
      uSurfaceMode: { value: getSurfaceMode(config.surfaceShape) },
      uMotionMode: { value: config.motionMode === 'current' ? 1 : 0 },
      uStripeFold: { value: config.stripeFold ? 1 : 0 },
      uPointCount: { value: getSourcePointCount(config) },
      uGlobeRadius: { value: config.fieldWidth * 0.5 },
      uFieldWidth: {
        value: config.fieldWidth * (config.motionMode === 'current' ? config.currentSpan : 1),
      },
      uFieldHeight: {
        value: config.fieldHeight * (config.motionMode === 'current' ? config.currentSpan : 1),
      },
      uAmplitude: { value: config.amplitude },
      uFrequencyX: { value: config.frequencyX },
      uFrequencyZ: { value: config.frequencyZ },
      uSecondaryNoise: { value: config.secondaryNoise },
      uCurrentDirection: { value: config.currentDirection },
      uCurrentSpeed: { value: config.currentSpeed },
      uCurrentMeander: { value: config.currentMeander },
      uCurrentSurfaceScale: { value: config.currentSurfaceScale },
      uCloudBreathing: { value: config.cloudBreathing },
      uCloudBreathingSpeed: { value: config.cloudBreathingSpeed },
      uTwistX: { value: config.twistX },
      uTwistY: { value: config.twistY },
      uTwistZ: { value: config.twistZ },
      uTwistPowerX: { value: config.twistPowerX },
      uTwistPowerY: { value: config.twistPowerY },
      uTwistPowerZ: { value: config.twistPowerZ },
      uPointSize: { value: config.pointSize },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uColor: { value: new THREE.Color(config.pointColor) },
      uHighlightColor: { value: new THREE.Color(config.highlightColor) },
      uOpacity: { value: config.opacity },
      uMorphProgress: { value: 0 },
      uSourceScale: {
        value: new THREE.Vector3(config.scaleX, config.scaleY, config.scaleZ),
      },
      uSourceRotation: {
        value: new THREE.Vector3(config.rotationX, config.rotationY, config.rotationZ),
      },
      uMorphRotation: {
        value: new THREE.Vector3(
          config.morphRotationX,
          config.morphRotationY,
          config.morphRotationZ,
        ),
      },
      uMorphOffset: {
        value: new THREE.Vector3(
          config.morphOffsetX,
          config.morphOffsetY,
          config.morphOffsetZ,
        ),
      },
      uMorphBezier: {
        value: new THREE.Vector4(
          config.morphBezierX1,
          config.morphBezierY1,
          config.morphBezierX2,
          config.morphBezierY2,
        ),
      },
      uCursor: { value: new THREE.Vector2(8, 8) },
      uCursorInfluence: { value: 0 },
      uCursorForceStrength: { value: config.cursorForceStrength },
      uCursorForceRadius: { value: config.cursorForceRadius },
      uWaterField: { value: zeroWaterTexture as THREE.Texture },
      uWaterEnabled: { value: 0 },
      uWaterFieldMix: { value: 0 },
      uCursorWaterStrength: { value: config.cursorWaterStrength },
      uCursorWaterRadius: { value: config.cursorWaterRadius },
      uCursorWaterDecay: { value: config.cursorWaterDecay },
      uCursorWaterTrailCurl: { value: config.cursorWaterTrailCurl },
      uCursorWaterTrailCount: { value: 0 },
      uCursorWaterTrail: { value: waterTrailUniforms },
      uCursorWaterTrailVelocity: { value: waterTrailVelocityUniforms },
      uViewportAspect: { value: 1 },
    }),
    [],
  )

  useEffect(() => () => geometry.dispose(), [geometry])

  useEffect(() => {
    if (!pointsRef.current) return
    // Page canvases are decorative and ignore pointer events; their wrapper
    // still receives hover without enabling camera dragging over the artwork.
    const cursor = new AnchoredCursor(gl, pointsRef.current, gl.domElement.parentElement ?? gl.domElement)
    anchoredCursorRef.current = cursor
    return () => {
      cursor.dispose()
      if (anchoredCursorRef.current === cursor) anchoredCursorRef.current = null
    }
  }, [gl, geometry])

  useEffect(() => () => zeroWaterTexture.dispose(), [zeroWaterTexture])

  useEffect(() => {
    const simulation = new WaterFieldSimulation(gl)
    waterSimulationRef.current = simulation
    if (simulation.supported) {
      uniforms.uWaterField.value = simulation.texture
    }

    return () => {
      simulation.dispose()
      if (waterSimulationRef.current === simulation) {
        waterSimulationRef.current = null
      }
    }
  }, [gl, uniforms])

  useEffect(() => {
    const canvas = gl.domElement
    let bounds = canvas.getBoundingClientRect()
    const rawVelocity = new THREE.Vector2()
    const resizeObserver = new ResizeObserver(() => {
      bounds = canvas.getBoundingClientRect()
    })

    const stopTracking = () => {
      pointerInputRef.current.tracking = false
      pointerInputRef.current.smoothedVelocity.set(0, 0)
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      const state = interactionStateRef.current
      const waterInputEnabled = state.forceEnabled
        && state.forceMode === 'water'
        && state.cursorForceActive
        && !state.cameraInteracting
        && !state.morphActive
        && !state.reducedMotion
      if (!waterInputEnabled || bounds.width <= 0 || bounds.height <= 0) {
        stopTracking()
        return
      }

      const input = pointerInputRef.current
      if (!input.tracking) {
        input.tracking = true
        input.clientX = event.clientX
        input.clientY = event.clientY
        input.time = event.timeStamp
        return
      }

      const deltaX = event.clientX - input.clientX
      const deltaY = event.clientY - input.clientY
      if (Math.hypot(deltaX, deltaY) < 0.75) return

      const elapsed = THREE.MathUtils.clamp(
        (event.timeStamp - input.time) / 1000,
        1 / 240,
        0.05,
      )
      input.clientX = event.clientX
      input.clientY = event.clientY
      input.time = event.timeStamp

      rawVelocity
        .set(
          (deltaX / bounds.width) * 2 / elapsed,
          (-deltaY / bounds.height) * 2 / elapsed,
        )
        .clampLength(0, 4)
      input.smoothedVelocity.lerp(rawVelocity, 0.58)

      const uvX = THREE.MathUtils.clamp((event.clientX - bounds.left) / bounds.width, 0, 1)
      const uvY = THREE.MathUtils.clamp(1 - (event.clientY - bounds.top) / bounds.height, 0, 1)
      const pendingImpulse = pendingImpulseRef.current
      pendingImpulse.position.set(uvX, uvY)
      pendingImpulse.velocity.copy(input.smoothedVelocity).multiplyScalar(0.5)
      pendingImpulse.active = true

      trailSamplesRef.current.unshift({
        position: new THREE.Vector2(uvX * 2 - 1, uvY * 2 - 1),
        velocity: input.smoothedVelocity.clone(),
        age: 0,
      })
      if (trailSamplesRef.current.length > MAX_WATER_TRAIL_SAMPLES) {
        trailSamplesRef.current.length = MAX_WATER_TRAIL_SAMPLES
      }
    }

    const refreshBounds = () => {
      bounds = canvas.getBoundingClientRect()
      stopTracking()
    }

    resizeObserver.observe(canvas)
    canvas.addEventListener('pointerenter', refreshBounds)
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerleave', stopTracking)
    canvas.addEventListener('pointercancel', stopTracking)
    window.addEventListener('scroll', refreshBounds, true)

    return () => {
      resizeObserver.disconnect()
      canvas.removeEventListener('pointerenter', refreshBounds)
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('pointerleave', stopTracking)
      canvas.removeEventListener('pointercancel', stopTracking)
      window.removeEventListener('scroll', refreshBounds, true)
    }
  }, [gl])

  useEffect(() => {
    waterAccumulatorRef.current = 0
    waterClockRef.current = 0
    waterSuspendedRef.current = false
    pendingImpulseRef.current.active = false
    pointerInputRef.current.tracking = false
    pointerInputRef.current.smoothedVelocity.set(0, 0)
    trailSamplesRef.current = []
    waterSimulationRef.current?.reset()
  }, [
    config.cursorForceEnabled,
    config.cursorForceMode,
    config.cursorWaterModel,
  ])

  useEffect(() => {
    const material = materialRef.current
    if (!material) return
    material.uniforms.uSpeed.value = config.speed
    material.uniforms.uSurfaceMode.value = getSurfaceMode(config.surfaceShape)
    material.uniforms.uMotionMode.value = config.motionMode === 'current' ? 1 : 0
    material.uniforms.uStripeFold.value = config.stripeFold ? 1 : 0
    material.uniforms.uPointCount.value = getSourcePointCount(config)
    material.uniforms.uGlobeRadius.value = config.fieldWidth * 0.5
    const fieldSpan = config.surfaceShape === 'ribbon' && config.motionMode === 'current'
      ? config.currentSpan
      : 1
    material.uniforms.uFieldWidth.value = config.fieldWidth * fieldSpan
    material.uniforms.uFieldHeight.value = config.fieldHeight * fieldSpan
    material.uniforms.uAmplitude.value = config.amplitude
    material.uniforms.uFrequencyX.value = config.frequencyX
    material.uniforms.uFrequencyZ.value = config.frequencyZ
    material.uniforms.uSecondaryNoise.value = config.secondaryNoise
    material.uniforms.uCurrentDirection.value = config.currentDirection
    material.uniforms.uCurrentSpeed.value = config.currentSpeed
    material.uniforms.uCurrentMeander.value = config.currentMeander
    material.uniforms.uCurrentSurfaceScale.value = config.currentSurfaceScale
    material.uniforms.uCloudBreathing.value = reducedMotion ? 0 : config.cloudBreathing
    material.uniforms.uCloudBreathingSpeed.value = config.cloudBreathingSpeed
    material.uniforms.uTwistX.value = config.twistX
    material.uniforms.uTwistY.value = config.twistY
    material.uniforms.uTwistZ.value = config.twistZ
    material.uniforms.uTwistPowerX.value = config.twistPowerX
    material.uniforms.uTwistPowerY.value = config.twistPowerY
    material.uniforms.uTwistPowerZ.value = config.twistPowerZ
    material.uniforms.uPointSize.value = config.pointSize
    material.uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2)
    material.uniforms.uColor.value.set(config.pointColor)
    material.uniforms.uHighlightColor.value.set(config.highlightColor)
    material.uniforms.uOpacity.value = config.opacity
    material.uniforms.uSourceScale.value.set(config.scaleX, config.scaleY, config.scaleZ)
    material.uniforms.uSourceRotation.value.set(
      config.rotationX,
      config.rotationY,
      config.rotationZ,
    )
    material.uniforms.uMorphRotation.value.set(
      config.morphRotationX,
      config.morphRotationY,
      config.morphRotationZ,
    )
    material.uniforms.uMorphOffset.value.set(
      config.morphOffsetX,
      config.morphOffsetY,
      config.morphOffsetZ,
    )
    material.uniforms.uMorphBezier.value.set(
      config.morphBezierX1,
      config.morphBezierY1,
      config.morphBezierX2,
      config.morphBezierY2,
    )
    material.uniforms.uCursorForceStrength.value = config.cursorForceStrength
    material.uniforms.uCursorForceRadius.value = config.cursorForceRadius
    material.uniforms.uCursorWaterStrength.value = config.cursorWaterStrength
    material.uniforms.uCursorWaterRadius.value = config.cursorWaterRadius
    material.uniforms.uCursorWaterDecay.value = config.cursorWaterDecay
    material.uniforms.uCursorWaterTrailCurl.value = config.cursorWaterTrailCurl
    material.uniforms.uViewportAspect.value = size.width / Math.max(size.height, 1)
  }, [config, gl, reducedMotion, size.height, size.width])

  useEffect(() => {
    if (!reducedMotion || !materialRef.current) return
    materialRef.current.uniforms.uMorphProgress.value = morphActive ? 1 : 0
  }, [morphActive, reducedMotion])

  useFrame((_, delta) => {
    const material = materialRef.current
    if (!material) return
    const frameDelta = Math.min(delta, 0.05)
    if (playing) material.uniforms.uTime.value += frameDelta
    anchoredCursorRef.current?.step(camera, frameDelta, config, !reducedMotion && !morphActive && !cameraInteracting)

    const waterConfigured = config.cursorForceEnabled
      && config.cursorForceMode === 'water'
    const waterSuspended = reducedMotion || morphActive || cameraInteracting

    if (waterSuspended) {
      cursorPositionRef.current.set(8, 8)
      material.uniforms.uCursor.value.copy(cursorPositionRef.current)
      material.uniforms.uCursorInfluence.value = 0
      material.uniforms.uWaterEnabled.value = 0
      material.uniforms.uWaterFieldMix.value = 0
      material.uniforms.uCursorWaterTrailCount.value = 0

      if (!waterSuspendedRef.current) {
        pendingImpulseRef.current.active = false
        pointerInputRef.current.tracking = false
        pointerInputRef.current.smoothedVelocity.set(0, 0)
        trailSamplesRef.current = []
        waterAccumulatorRef.current = 0
        waterSimulationRef.current?.reset()
      }
      waterSuspendedRef.current = true
    } else {
      waterSuspendedRef.current = false
      const cursorFollow = 1 - Math.exp(-26 * frameDelta)
      cursorPositionRef.current.lerp(pointer, cursorFollow)
      material.uniforms.uCursor.value.copy(cursorPositionRef.current)

      const influenceTarget = cursorForceActive && config.cursorForceMode === 'repel'
        ? 1
        : 0
      const influenceRate = influenceTarget > 0.5 ? 18 : config.cursorForceReturn
      const influenceFollow = 1 - Math.exp(-influenceRate * frameDelta)
      const currentInfluence = material.uniforms.uCursorInfluence.value as number
      const nextInfluence = THREE.MathUtils.lerp(
        currentInfluence,
        influenceTarget,
        influenceFollow,
      )
      material.uniforms.uCursorInfluence.value = Math.abs(nextInfluence - influenceTarget) < 0.0005
        ? influenceTarget
        : nextInfluence

      material.uniforms.uWaterEnabled.value = waterConfigured ? 1 : 0
      if (waterConfigured) {
        waterClockRef.current += frameDelta
        const simulation = waterSimulationRef.current
        const fieldModel = config.cursorWaterModel !== 'trail'
          && simulation?.supported

        if (fieldModel && simulation) {
          waterAccumulatorRef.current = Math.min(
            waterAccumulatorRef.current + frameDelta,
            WATER_STEP * 3,
          )
          let steps = 0
          while (waterAccumulatorRef.current >= WATER_STEP && steps < 2) {
            const pendingImpulse = pendingImpulseRef.current
            simulation.step(
              config.cursorWaterModel,
              config,
              pendingImpulse.active ? pendingImpulse : null,
              size.width / Math.max(size.height, 1),
              WATER_STEP,
            )
            pendingImpulse.active = false
            waterAccumulatorRef.current -= WATER_STEP
            steps += 1
          }
          material.uniforms.uWaterField.value = simulation.texture
          material.uniforms.uWaterFieldMix.value = 1
          material.uniforms.uCursorWaterTrailCount.value = 0
        } else {
          material.uniforms.uWaterField.value = zeroWaterTexture
          material.uniforms.uWaterFieldMix.value = 0

          const samples = trailSamplesRef.current
          const maximumAge = Math.min(1.6, 5 / Math.max(config.cursorWaterDecay, 0.1))
          for (let index = samples.length - 1; index >= 0; index -= 1) {
            samples[index].age += frameDelta
            if (samples[index].age > maximumAge) samples.splice(index, 1)
          }

          const trailCount = Math.min(
            Math.round(config.cursorWaterTrailLength),
            samples.length,
            MAX_WATER_TRAIL_SAMPLES,
          )
          material.uniforms.uCursorWaterTrailCount.value = trailCount
          for (let index = 0; index < MAX_WATER_TRAIL_SAMPLES; index += 1) {
            const sample = index < trailCount ? samples[index] : null
            if (sample) {
              waterTrailUniforms[index].set(
                sample.position.x,
                sample.position.y,
                sample.age,
                1,
              )
              waterTrailVelocityUniforms[index].copy(sample.velocity)
            } else {
              waterTrailUniforms[index].set(0, 0, 0, 0)
              waterTrailVelocityUniforms[index].set(0, 0)
            }
          }
        }
      } else {
        material.uniforms.uWaterEnabled.value = 0
        material.uniforms.uWaterFieldMix.value = 0
        material.uniforms.uCursorWaterTrailCount.value = 0
      }
    }

    const targetProgress = morphActive && config.morphTarget !== 'none' ? 1 : 0
    if (reducedMotion) {
      material.uniforms.uMorphProgress.value = targetProgress
      return
    }

    const currentProgress = material.uniforms.uMorphProgress.value as number
    const maxStep = frameDelta / Math.max(config.morphDuration, 0.05)
    if (currentProgress < targetProgress) {
      material.uniforms.uMorphProgress.value = Math.min(targetProgress, currentProgress + maxStep)
    } else if (currentProgress > targetProgress) {
      material.uniforms.uMorphProgress.value = Math.max(targetProgress, currentProgress - maxStep)
    }
  })

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      scale={config.scale}
      frustumCulled={false}
    >
      <shaderMaterial
        ref={materialRef}
        args={[
          {
            vertexShader: withAnchoredCursor(vertexShader),
            fragmentShader,
            uniforms,
            transparent: true,
            depthTest: true,
            depthWrite: true,
            alphaTest: 0.02,
          },
        ]}
      />
    </points>
  )
}

type CameraRigProps = {
  config: WaveConfig
  onCameraChange: (pose: CameraPose) => void
  onInteractionChange: (active: boolean) => void
}

function CameraRig({ config, onCameraChange, onInteractionChange }: CameraRigProps) {
  const { camera, gl, size } = useThree()
  const responsiveZoomScale = Math.min(1, size.width / 880)
  const controlsRef = useRef<OrbitControls | null>(null)
  const applyingConfigRef = useRef(false)
  const lastEmittedPoseRef = useRef<CameraPose | null>(null)
  const onCameraChangeRef = useRef(onCameraChange)
  const onInteractionChangeRef = useRef(onInteractionChange)

  useEffect(() => {
    onCameraChangeRef.current = onCameraChange
  }, [onCameraChange])

  useEffect(() => {
    onInteractionChangeRef.current = onInteractionChange
  }, [onInteractionChange])

  useEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return

    const controls = new OrbitControls(camera, gl.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.09
    controls.rotateSpeed = 0.62
    controls.panSpeed = 0.72
    controls.zoomSpeed = 0.8
    controls.screenSpacePanning = true
    controls.zoomToCursor = true
    controls.minZoom = 6
    controls.maxZoom = 72
    controls.minPolarAngle = THREE.MathUtils.degToRad(5)
    controls.maxPolarAngle = THREE.MathUtils.degToRad(175)

    const emitCameraPose = () => {
      if (applyingConfigRef.current) return

      const offset = camera.position.clone().sub(controls.target)
      const spherical = new THREE.Spherical().setFromVector3(offset)
      const pose: CameraPose = {
        cameraAzimuth: roundCameraValue(THREE.MathUtils.radToDeg(spherical.theta)),
        cameraElevation: roundCameraValue(90 - THREE.MathUtils.radToDeg(spherical.phi)),
        cameraTargetX: roundCameraValue(controls.target.x),
        cameraTargetY: roundCameraValue(controls.target.y),
        cameraTargetZ: roundCameraValue(controls.target.z),
        cameraZoom: roundCameraValue(camera.zoom / responsiveZoomScale),
      }

      lastEmittedPoseRef.current = pose
      onCameraChangeRef.current(pose)
    }

    let interactionEndTimer = 0
    const startCameraInteraction = () => {
      window.clearTimeout(interactionEndTimer)
      gl.domElement.classList.add('is-grabbing')
      onInteractionChangeRef.current(true)
    }
    const endCameraInteraction = () => {
      gl.domElement.classList.remove('is-grabbing')
      window.clearTimeout(interactionEndTimer)
      interactionEndTimer = window.setTimeout(() => {
        onInteractionChangeRef.current(false)
      }, 80)
    }
    const preventContextMenu = (event: MouseEvent) => event.preventDefault()

    controls.addEventListener('change', emitCameraPose)
    controls.addEventListener('start', startCameraInteraction)
    controls.addEventListener('end', endCameraInteraction)
    gl.domElement.addEventListener('contextmenu', preventContextMenu)
    controlsRef.current = controls

    return () => {
      controls.removeEventListener('change', emitCameraPose)
      controls.removeEventListener('start', startCameraInteraction)
      controls.removeEventListener('end', endCameraInteraction)
      window.clearTimeout(interactionEndTimer)
      gl.domElement.removeEventListener('contextmenu', preventContextMenu)
      gl.domElement.classList.remove('is-grabbing')
      controls.dispose()
      controlsRef.current = null
    }
  }, [camera, gl, responsiveZoomScale])

  useEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return
    const controls = controlsRef.current
    if (!controls) return

    const requestedPose: CameraPose = {
      cameraAzimuth: config.cameraAzimuth,
      cameraElevation: config.cameraElevation,
      cameraTargetX: config.cameraTargetX,
      cameraTargetY: config.cameraTargetY,
      cameraTargetZ: config.cameraTargetZ,
      cameraZoom: config.cameraZoom,
    }

    if (
      lastEmittedPoseRef.current
      && sameCameraPose(requestedPose, lastEmittedPoseRef.current)
    ) {
      return
    }

    applyingConfigRef.current = true
    lastEmittedPoseRef.current = null

    controls.target.set(
      requestedPose.cameraTargetX,
      requestedPose.cameraTargetY,
      requestedPose.cameraTargetZ,
    )

    const spherical = new THREE.Spherical(
      CAMERA_RADIUS,
      THREE.MathUtils.degToRad(90 - requestedPose.cameraElevation),
      THREE.MathUtils.degToRad(requestedPose.cameraAzimuth),
    )
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical))
    camera.zoom = requestedPose.cameraZoom * responsiveZoomScale
    camera.updateProjectionMatrix()
    camera.lookAt(controls.target)
    controls.update()
    applyingConfigRef.current = false
  }, [
    camera,
    config.cameraAzimuth,
    config.cameraElevation,
    config.cameraTargetX,
    config.cameraTargetY,
    config.cameraTargetZ,
    config.cameraZoom,
    responsiveZoomScale,
  ])

  useFrame(() => {
    controlsRef.current?.update()
  })

  return null
}

type WaveCanvasProps = {
  config: WaveConfig
  playing: boolean
  morphActive: boolean
  cursorForceActive: boolean
  cameraInteracting: boolean
  reducedMotion: boolean
  onCameraChange: (pose: CameraPose) => void
  onCameraInteractionChange: (active: boolean) => void
  onCaptureReady: (capture: () => Promise<Blob | null>) => void
}

function captureTransparentPng(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
) {
  // The live canvas is capped at 2 device pixels per CSS pixel. Export at
  // 4 px/CSS px so every PNG is at least twice that maximum live density,
  // regardless of whether the current display reports a 1x or Retina DPR.
  const exportScale = 4 / gl.getPixelRatio()
  const drawingBufferSize = gl.getDrawingBufferSize(new THREE.Vector2())
  const width = Math.max(1, Math.round(drawingBufferSize.x * exportScale))
  const height = Math.max(1, Math.round(drawingBufferSize.y * exportScale))
  const renderTarget = new THREE.WebGLRenderTarget(width, height, {
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  })
  renderTarget.texture.colorSpace = gl.outputColorSpace

  const liveBackground = scene.background
  const liveRenderTarget = gl.getRenderTarget()
  const liveClearColor = gl.getClearColor(new THREE.Color())
  const liveClearAlpha = gl.getClearAlpha()
  const pixels = new Uint8Array(width * height * 4)
  const scaledPointMaterials: Array<{
    material: THREE.ShaderMaterial
    pixelRatio: number
  }> = []

  scene.traverse((object) => {
    if (!(object instanceof THREE.Points)) return
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material]

    materials.forEach((material) => {
      if (!(material instanceof THREE.ShaderMaterial)) return
      const pixelRatio = material.uniforms.uPixelRatio?.value
      if (typeof pixelRatio !== 'number') return
      scaledPointMaterials.push({ material, pixelRatio })
      material.uniforms.uPixelRatio.value = pixelRatio * exportScale
    })
  })

  try {
    scene.background = null
    gl.setRenderTarget(renderTarget)
    gl.setClearColor(0x000000, 0)
    gl.clear(true, true, true)
    gl.render(scene, camera)
    gl.readRenderTargetPixels(renderTarget, 0, 0, width, height, pixels)
  } finally {
    scaledPointMaterials.forEach(({ material, pixelRatio }) => {
      material.uniforms.uPixelRatio.value = pixelRatio
    })
    scene.background = liveBackground
    gl.setRenderTarget(liveRenderTarget)
    gl.setClearColor(liveClearColor, liveClearAlpha)
    renderTarget.dispose()
  }

  const exportCanvas = document.createElement('canvas')
  exportCanvas.width = width
  exportCanvas.height = height
  const context = exportCanvas.getContext('2d')
  if (!context) return Promise.resolve(null)

  const imageData = context.createImageData(width, height)
  const rowLength = width * 4
  for (let row = 0; row < height; row += 1) {
    const sourceRow = (height - row - 1) * rowLength
    const targetRow = row * rowLength
    for (let column = 0; column < rowLength; column += 4) {
      const sourceIndex = sourceRow + column
      const targetIndex = targetRow + column
      const alpha = pixels[sourceIndex + 3]
      const unpremultiply = alpha > 0 && alpha < 255 ? 255 / alpha : 1

      imageData.data[targetIndex] = Math.min(255, pixels[sourceIndex] * unpremultiply)
      imageData.data[targetIndex + 1] = Math.min(
        255,
        pixels[sourceIndex + 1] * unpremultiply,
      )
      imageData.data[targetIndex + 2] = Math.min(
        255,
        pixels[sourceIndex + 2] * unpremultiply,
      )
      imageData.data[targetIndex + 3] = alpha
    }
  }
  context.putImageData(imageData, 0, 0)

  return new Promise<Blob | null>((resolve) => {
    exportCanvas.toBlob(resolve, 'image/png')
  })
}

export function WaveCanvas({
  config,
  playing,
  morphActive,
  cursorForceActive,
  cameraInteracting,
  reducedMotion,
  onCameraChange,
  onCameraInteractionChange,
  onCaptureReady,
}: WaveCanvasProps) {
  return (
    <Canvas
      aria-label="Animated blue-dot 3D surface preview"
      orthographic
      camera={{ position: [0, 15, 22], zoom: config.cameraZoom, near: 0.1, far: 100 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }}
      onCreated={({ camera, gl, scene }) => {
        camera.lookAt(0, 0, 0)
        onCaptureReady(() => captureTransparentPng(gl, scene, camera))
      }}
    >
      <color attach="background" args={[config.backgroundColor]} />
      <CameraRig
        config={config}
        onCameraChange={onCameraChange}
        onInteractionChange={onCameraInteractionChange}
      />
      {config.surfaceShape === 'cloud' && (
        <CloudConnections
          config={config}
          playing={playing}
          morphActive={morphActive}
          reducedMotion={reducedMotion}
        />
      )}
      <DotField
        config={config}
        playing={playing}
        morphActive={morphActive}
        cursorForceActive={cursorForceActive}
        cameraInteracting={cameraInteracting}
        reducedMotion={reducedMotion}
      />
    </Canvas>
  )
}
