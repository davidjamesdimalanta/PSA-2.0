import * as THREE from 'three'
import { drawingFillOpacity, drawingLayerInk, type DrawingLayer, type DrawingRevealState } from './timeline'
import { strokePaths } from './strokePaths'

/** Presentation pass over the original geometry. The final frame uses the native
 * materials untouched. Fill fades temporarily add a depth-only pass; the swipe
 * composites both appearances with the same renderer and camera. */
export function createDrawingPass(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, root: THREE.Object3D, terrainBoundary?: THREE.LineSegments) {
  const makePaper = (color: string) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  const paper = makePaper('#2e80f5'), terrainPaper = makePaper('#3b89fa'), roadPaper = makePaper('#307ff0')
  const fadedPaper = paper.clone(), fadedTerrain = terrainPaper.clone(), fadedRoad = roadPaper.clone()
  const depthPaper = makePaper('#000000'); depthPaper.colorWrite = false
  for (const material of [fadedPaper, fadedTerrain, fadedRoad]) { material.transparent = true; material.depthWrite = false; material.forceSinglePass = true }
  const roadColour = roadPaper.color.clone()
  const layers = ['terrain', 'roads', 'structures'] as const
  const inks = Object.fromEntries(layers.map(layer => [layer, { value: 0 }])) as Record<DrawingLayer, { value: number }>
  const pens = Object.fromEntries(layers.map(layer => {
    const pen = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: layer === 'terrain' ? .72 : .95, depthWrite: false })
    pen.customProgramCacheKey = () => 'drawing-' + layer
    pen.onBeforeCompile = shader => {
      shader.uniforms.uDrawingInk = inks[layer]
      shader.vertexShader = 'attribute vec3 drawingOrigin;\nuniform float uDrawingInk;\nattribute vec2 drawingRange;\nvarying float vDrawingInk;\n' + shader.vertexShader
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        vDrawingInk = uDrawingInk > drawingRange.x ? 1.0 : 0.0;
        float drawingAmount = clamp((uDrawingInk - drawingRange.x) / max(drawingRange.y - drawingRange.x, .0000001), 0.0, 1.0);
        vec3 transformed = mix(drawingOrigin, position, drawingAmount);
      `)
      // Lift survey ink by a small depth bias, avoiding cuts where a sampled
      // contour crosses the triangulated ground. Hidden back edges stay tested.
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z -= ' + (layer === 'terrain' ? '.00012' : '.00001') + ' * gl_Position.w;')
      shader.fragmentShader = 'varying float vDrawingInk;\n' + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vDrawingInk <= .001) discard;')
    }
    return [layer, pen]
  })) as Record<DrawingLayer, THREE.LineBasicMaterial>
  function layerFor(object: THREE.Object3D): DrawingLayer {
    for (let node: THREE.Object3D | null = object; node; node = node.parent) {
      if (layers.includes(node.userData.drawingLayer)) return node.userData.drawingLayer
      if (node === root) break
    }
    return 'structures'
  }
  const added = new Set<THREE.BufferGeometry>()
  const size = new THREE.Vector2(), clear = new THREE.Color()
  function prepare(geometry: THREE.BufferGeometry, layer: DrawingLayer) {
    if (geometry.hasAttribute('drawingOrigin')) return
    const positions = geometry.getAttribute('position')
    const values = new Float32Array(positions.count * 3)
    for (let i = 0; i < positions.count; i++) { values[i*3] = positions.getX(i); values[i*3+1] = positions.getY(i); values[i*3+2] = positions.getZ(i) }
    const { starts, ranges } = strokePaths(values, layer === 'terrain' ? 6 : layer === 'roads' ? 5 : 4)
    geometry.setAttribute('drawingOrigin', new THREE.BufferAttribute(starts, 3))
    geometry.setAttribute('drawingRange', new THREE.BufferAttribute(ranges, 2)); added.add(geometry)
  }

  return {
    render(state: DrawingRevealState) {
      if (state.wipe >= 1) { renderer.render(scene, camera); return }
      for (const layer of layers) inks[layer].value = terrainBoundary ? drawingLayerInk(state.ink, layer) : state.ink
      const fadeEnd = terrainBoundary ? .35 : .14
      const terrainOpacity = drawingFillOpacity(inks.terrain.value, fadeEnd), structureOpacity = drawingFillOpacity(inks.structures.value, fadeEnd)
      // Roads already support the terrain. Ease their tint from the existing
      // terrain colour instead of replacing that connected surface abruptly.
      roadPaper.color.copy(terrainPaper.color).lerp(roadColour, drawingFillOpacity(inks.roads.value, fadeEnd))
      fadedTerrain.color.copy(terrainPaper.color); fadedTerrain.opacity = terrainOpacity
      fadedRoad.color.copy(roadPaper.color); fadedRoad.opacity = terrainOpacity
      fadedPaper.color.copy(paper.color); fadedPaper.opacity = structureOpacity
      const fading = terrainOpacity > 0 && terrainOpacity < 1 || structureOpacity > 0 && structureOpacity < 1
      renderer.getClearColor(clear)
      const alpha = renderer.getClearAlpha(), autoClear = renderer.autoClear, scissorTest = renderer.getScissorTest(), scissor = renderer.getScissor(new THREE.Vector4())
      const changed: { object: THREE.Mesh | THREE.Line | THREE.Points; visible: boolean; material: THREE.Material | THREE.Material[]; renderOrder: number }[] = []
      const background = scene.background
      try {
        renderer.autoClear = true
        if (state.wipe > 0) renderer.render(scene, camera)
        // Snapshot for this draw only, so rebuilds, hidden parts and moving hosts
        // keep their native ownership and visibility between presentation frames.
        const present = (object: THREE.Object3D) => {
          if (!(object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points)) return
          changed.push({ object, visible: object.visible, material: object.material, renderOrder: object.renderOrder })
          const layer = layerFor(object)
          if (object instanceof THREE.Points || object.name.startsWith('Contact shadow')) object.visible = false
          else if (object instanceof THREE.LineSegments) { prepare(object.geometry, layer); object.material = pens[layer]; object.renderOrder = 1 }
          else if (object instanceof THREE.Line) object.visible = false
          else {
            const opacity = layer === 'structures' ? structureOpacity : terrainOpacity
            if (opacity <= 0) object.visible = false
            object.renderOrder = 0
            object.material = fading ? layer === 'terrain' ? fadedTerrain : layer === 'roads' ? fadedRoad : fadedPaper
              : layer === 'terrain' ? terrainPaper : layer === 'roads' ? roadPaper : paper
          }
        }
        root.traverse(present)
        if (terrainBoundary) { scene.add(terrainBoundary); terrainBoundary.traverse(present) }
        renderer.getSize(size)
        renderer.setScissorTest(true)
        if (state.direction === 'down') renderer.setScissor(0, 0, size.x, Math.round(size.y * (1 - state.wipe)))
        else { const x = Math.round(size.x * state.wipe); renderer.setScissor(x, 0, size.x - x, size.y) }
        scene.background = null
        renderer.setClearColor('#257cff', 0)
        if (fading) {
          // Write the nearest surfaces to depth before blending their colour.
          // Fading must not expose rear edges or stack translucent back faces.
          const presentation = changed.map(({object}) => ({object, visible: object.visible, material: object.material}))
          for (const {object} of presentation) {
            if (object instanceof THREE.Mesh) object.material = depthPaper
            else object.visible = false
          }
          renderer.render(scene, camera)
          for (const {object, visible, material} of presentation) { object.material = material; object.visible = visible }
          renderer.autoClear = false
        }
        renderer.render(scene, camera)
      } finally {
        terrainBoundary?.removeFromParent()
        for (const { object, visible, material, renderOrder } of changed) { object.material = material; object.visible = visible; object.renderOrder = renderOrder }
        scene.background = background
        renderer.setClearColor(clear, alpha); renderer.autoClear = autoClear
        renderer.setScissor(scissor); renderer.setScissorTest(scissorTest)
      }
    },
    dispose() { added.forEach(geometry => { geometry.deleteAttribute('drawingOrigin'); geometry.deleteAttribute('drawingRange') }); added.clear(); terrainBoundary?.geometry.dispose(); if (terrainBoundary) (terrainBoundary.material as THREE.Material).dispose(); paper.dispose(); terrainPaper.dispose(); roadPaper.dispose(); fadedPaper.dispose(); fadedTerrain.dispose(); fadedRoad.dispose(); depthPaper.dispose(); Object.values(pens).forEach(pen => pen.dispose()) },
  }
}
