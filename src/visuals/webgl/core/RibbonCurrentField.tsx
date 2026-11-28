import vertexShader from '../shaders/ribbon.vert.glsl?raw'
import fragmentShader from '../shaders/ribbon.frag.glsl?raw'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { WaveConfig } from '../types'
import { AnchoredCursor, anchoredCursorUniforms, withAnchoredCursor } from '../lib/anchoredCursor'

const CAMERA_RADIUS = Math.hypot(15, 22)

function buildGeometry(config: WaveConfig) {
  const count = Math.min(
    64512,
    Math.max(1, Math.round(config.columns * config.rows)),
  )
  const positions = new Float32Array(count * 3)
  const pointIndices = new Float32Array(count)
  const gridUvs = new Float32Array(count * 2)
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
    gridUvs[index * 2] = u
    gridUvs[index * 2 + 1] = v
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute(
    'aPointIndex',
    new THREE.BufferAttribute(pointIndices, 1),
  )
  geometry.setAttribute('aGridUv', new THREE.BufferAttribute(gridUvs, 2))
  return geometry
}

type RibbonCurrentFieldProps = {
  className: string
  config: WaveConfig
}

export function RibbonCurrentField({ className, config }: RibbonCurrentFieldProps) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: location.pathname.startsWith('/studio/'),
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      host.dataset.webglUnavailable = 'true'
      return
    }

    const pixelRatio = Math.min(window.devicePixelRatio, 2)
    const fieldWidth = config.fieldWidth * config.currentSpan
    const fieldHeight = config.fieldHeight * config.currentSpan
    const geometry = buildGeometry(config)
    const uniforms = {
      ...anchoredCursorUniforms(),
      uAmplitude: { value: config.amplitude },
      uColor: { value: new THREE.Color(config.pointColor) },
      uCurrentDirection: { value: config.currentDirection },
      uCurrentMeander: { value: config.currentMeander },
      uCurrentSpeed: { value: config.currentSpeed },
      uCurrentSurfaceScale: { value: config.currentSurfaceScale },
      uFieldHeight: { value: fieldHeight },
      uFieldWidth: { value: fieldWidth },
      uFrequencyZ: { value: config.frequencyZ },
      uOpacity: { value: config.opacity },
      uPixelRatio: { value: pixelRatio },
      uPointSize: { value: config.pointSize },
      uSecondaryNoise: { value: config.secondaryNoise },
      uSourceRotation: {
        value: new THREE.Vector3(
          config.rotationX,
          config.rotationY,
          config.rotationZ,
        ),
      },
      uSourceScale: {
        value: new THREE.Vector3(config.scaleX, config.scaleY, config.scaleZ),
      },
      uTime: { value: 0 },
      uTwistPowerX: { value: config.twistPowerX },
      uTwistPowerY: { value: config.twistPowerY },
      uTwistPowerZ: { value: config.twistPowerZ },
      uTwistX: { value: config.twistX },
      uTwistY: { value: config.twistY },
      uTwistZ: { value: config.twistZ },
    }
    const material = new THREE.ShaderMaterial({
      depthTest: true,
      depthWrite: true,
      fragmentShader,
      transparent: true,
      uniforms,
      vertexShader: withAnchoredCursor(vertexShader),
    })
    const points = new THREE.Points(geometry, material)
    points.frustumCulled = false
    points.scale.setScalar(config.scale)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(config.backgroundColor)
    scene.add(points)
    const anchoredCursor = new AnchoredCursor(renderer, points, host)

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
    renderer.setClearColor(config.backgroundColor, 1)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.setAttribute('aria-hidden', 'true')
    host.appendChild(renderer.domElement)

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let animationFrame = 0
    let elapsed = 0
    let lastFrame = performance.now()
    let intersectsViewport = true
    let documentVisible = !document.hidden

    const resize = () => {
      const width = Math.max(host.clientWidth, 1)
      const height = Math.max(host.clientHeight, 1)
      renderer.setSize(width, height, false)
      camera.left = -width / 2
      camera.right = width / 2
      camera.top = height / 2
      camera.bottom = -height / 2
      camera.zoom = config.cameraZoom * Math.min(1, width / 880)
      camera.updateProjectionMatrix()
    }
    const frame = (now: number) => {
      animationFrame = window.requestAnimationFrame(frame)
      const delta = Math.min((now - lastFrame) / 1000, 0.05)
      lastFrame = now
      if (!intersectsViewport || !documentVisible) return
      if (!reducedMotion.matches) elapsed += delta
      uniforms.uTime.value = elapsed
      anchoredCursor.step(camera, delta, config, !reducedMotion.matches)
      renderer.render(scene, camera)
    }
    const resizeObserver = new ResizeObserver(resize)
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        intersectsViewport = entry.isIntersecting
      },
      { threshold: 0.01 },
    )
    const handleVisibilityChange = () => {
      documentVisible = !document.hidden
    }

    resizeObserver.observe(host)
    intersectionObserver.observe(host)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    resize()
    animationFrame = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(animationFrame)
      anchoredCursor.dispose()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      intersectionObserver.disconnect()
      resizeObserver.disconnect()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [config])

  return <div className={`ribbon-current-field ${className}`} ref={hostRef} />
}
