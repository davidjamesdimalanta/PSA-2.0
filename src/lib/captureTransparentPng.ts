import * as THREE from 'three'

export function captureTransparentPng(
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

  const backgrounds: THREE.Object3D[] = []
  scene.traverse(object => { if (object.userData.studioBackground && object.visible) { backgrounds.push(object); object.visible = false } })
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
    backgrounds.forEach(object => { object.visible = true })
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

