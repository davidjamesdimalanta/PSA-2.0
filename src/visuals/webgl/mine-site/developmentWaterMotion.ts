import { BufferGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments } from 'three'
import { siteToWorld } from './siteLayout'

// The centre is inside the approved "Test water at reclaim end" footprint.
// The .5 source water datum is already projected in the terrain bake.
const u = 42, v = 8.75
const [x, , z] = siteToWorld(3850 + 52.225 * (u - v), 1850 + 30.1521 * (u + v - 1))
const largestRadius = 2.6
const period = 7.4
const spreadSeconds = 3.2

export function createDevelopmentWaterMotion(heightAt: (x: number, z: number) => number) {
  const root = new Group()
  root.name = 'Development / Reclaim test-water ripples'
  root.position.set(x, heightAt(x, z) + .04, z)
  root.rotation.y = -.4
  root.visible = false

  const positions: number[] = []
  const segments = 30
  const arcPoint = (i: number) => {
    const angle = .2 + i / segments * Math.PI * 1.66
    return [Math.cos(angle), 0, Math.sin(angle) * .74]
  }
  for (let i = 0; i < segments; i++) positions.push(...arcPoint(i), ...arcPoint(i + 1))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  const ripples = [.6, 1.25].map(delay => {
    const material = new LineBasicMaterial({color: '#e7f5f8', transparent: true, depthWrite: false, opacity: 0})
    const line = new LineSegments(geometry, material)
    line.name = 'Reclaim test water / Ripple crest'
    line.userData.primitive = 'lines'
    root.add(line)
    return {delay, line, material}
  })

  function animate(time: number, strength: number) {
    root.visible = false
    if (time <= 0 || strength <= 0) return
    for (const {delay, line, material} of ripples) {
      const phase = ((time + period - delay) % period) / spreadSeconds
      if (phase <= 0 || phase >= 1) {
        material.opacity = 0
        continue
      }
      root.visible = true
      const radius = .55 + (largestRadius - .55) * phase
      line.scale.set(radius, 1, radius)
      material.opacity = .66 * Math.min(1, strength) * Math.sin(Math.PI * phase) ** 2
    }
  }

  function dispose() {
    root.removeFromParent()
    geometry.dispose()
    for (const {material} of ripples) material.dispose()
  }

  return {root, animate, dispose}
}
