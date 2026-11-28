import type * as Three from 'three'
import type { WaveConfig } from '../types'
import type { IcebergData } from './icebergGeometry'
import type { icebergShaders } from './icebergShaders'

/** Dependency-injected so the Studio and exported embed use the exact same scene. */
export function createIcebergScene(THREE: typeof Three, data: IcebergData, shaders: typeof icebergShaders) {
  const group = new THREE.Group()
  const resources: Array<Three.BufferGeometry | Three.Material> = []
  const parts = Object.entries(data).map(([name, part]) => {
    const root = new THREE.Group()
    const uniforms = {
      uReveal: { value: 0 },
      uOpacity: { value: 1 },
      uColor: { value: new THREE.Color() },
      uPointSize: { value: 4 },
      uPixelRatio: { value: 1 },
    }
    const geometry = (position: number[]) => {
      const result = new THREE.BufferGeometry()
      result.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
      resources.push(result)
      return result
    }
    const edges = geometry(part.edges.position)
    edges.setAttribute('normal', new THREE.Float32BufferAttribute(part.edges.normal, 3))
    edges.setAttribute('aAdjacent', new THREE.Float32BufferAttribute(part.edges.adjacent, 3))
    edges.setAttribute('aTrace', new THREE.Float32BufferAttribute(part.edges.trace, 1))
    const lineMaterial = new THREE.ShaderMaterial({
      uniforms, vertexShader: shaders.lineVertex, fragmentShader: shaders.lineFragment,
      transparent: true, depthWrite: false, toneMapped: false,
    })
    lineMaterial.userData.studioFillIndex = name === 'tip' ? 1 : 0
    const lines = new THREE.LineSegments(edges, lineMaterial)
    lines.renderOrder = 1
    root.add(lines)

    const dots = geometry(part.dots.position)
    dots.setAttribute('aTrace', new THREE.Float32BufferAttribute(part.dots.trace, 1))
    const dotMaterial = new THREE.ShaderMaterial({
      uniforms, vertexShader: shaders.dotVertex, fragmentShader: shaders.dotFragment,
      transparent: true, depthWrite: false, toneMapped: false,
    })
    dotMaterial.userData.studioFillIndex = name === 'tip' ? 1 : 0
    const particles = new THREE.Points(dots, dotMaterial)
    particles.renderOrder = 2
    root.add(particles)
    resources.push(lineMaterial, dotMaterial)
    group.add(root)
    return { name, root, uniforms }
  })

  return {
    group,
    update(config: WaveConfig, reveal: number, pixelRatio: number) {
      group.rotation.set(THREE.MathUtils.degToRad(config.rotationX), THREE.MathUtils.degToRad(config.rotationY), THREE.MathUtils.degToRad(config.rotationZ))
      group.scale.set(config.scale * config.scaleX, config.scale * config.scaleY, config.scale * config.scaleZ)
      for (const part of parts) {
        const tip = part.name === 'tip'
        part.root.position.y = tip ? config.icebergGap ?? 0.9 : 0
        part.uniforms.uReveal.value = reveal
        part.uniforms.uOpacity.value = config.opacity
        part.uniforms.uPointSize.value = config.pointSize
        part.uniforms.uPixelRatio.value = pixelRatio
        part.uniforms.uColor.value.set(tip ? config.highlightColor : config.pointColor)
      }
    },
    dispose() { resources.forEach((resource) => resource.dispose()) },
  }
}
