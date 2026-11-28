import * as THREE from 'three'
import { addLinework, type BatchRange, type Ink, type InkMaterials, type Linework, type StrokeData } from './linework'

import type { MineColourRole } from './mineHiFiPalette'

export const mineDarkColor = 'mineDarkColor'
type PaintedStrokeData = StrokeData & { darkFaceColors?: number[] }

type PaintedRange = BatchRange & { hiFiRole?: MineColourRole }

export function paintedRanges(work:Linework,ink:Ink):Partial<Record<keyof Linework['ranges'][Ink],PaintedRange[]>> {
  return work.ranges[ink]
}

export function paintedLayer(work:Linework,ink:Ink):PaintedStrokeData {
  return work.layers[ink]
}

/** Copy matching vertex colours in the same order as the batched face positions. */
export function appendFaceColors(layer: PaintedStrokeData, geometry: THREE.BufferGeometry) {
  const colors = geometry.getAttribute('color').array
  const darkColors = geometry.getAttribute(mineDarkColor)?.array
  if (darkColors && !layer.darkFaceColors) layer.darkFaceColors = layer.faceColors.slice()
  if (layer.darkFaceColors) {
    for (const value of darkColors ?? colors) layer.darkFaceColors.push(value)
  }
  for (const value of colors) layer.faceColors.push(value)
}

export function addPaintedLinework(parent:THREE.Object3D,work:Linework,materials:InkMaterials){
  const first=parent.children.length
  addLinework(parent,work,materials)
  for(let i=first;i<parent.children.length;i++){
    const object=parent.children[i]
    if(!(object instanceof THREE.Mesh))continue
    const colours=paintedLayer(work,object.userData.ink as Ink).darkFaceColors
    if(colours)object.geometry.setAttribute(mineDarkColor,new THREE.Float32BufferAttribute(colours,3))
  }
}
