import {createSourceFillMaterial} from '../mine-site/figmaMaterials'
import * as THREE from 'three'
import type { Ink, InkMaterials } from '../mine-site/linework'
import vertexShader from '../shaders/mine-site.vert.glsl?raw'
import fragmentShader from '../shaders/mine-site.frag.glsl?raw'

/** The same depth/material policy is used by production and the anatomy inspector. */
export function createMineMaterials(): InkMaterials {
  const materials = {} as InkMaterials
  for (const ink of ['structure', 'terrain', 'activity'] as Ink[]) materials[ink] = {
    line: new THREE.LineBasicMaterial({ transparent: true, depthWrite: false }),
    // The frozen authoring interface names Lambert; builders only consume common
    // fill properties. Keep that source recipe intact while the scene draws unlit.
    fill: createSourceFillMaterial() as unknown as THREE.MeshLambertMaterial,
    dot: new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uPointSize: { value: 1.65 }, uColor: { value: new THREE.Color() }, uOpacity: { value: 1 } }, transparent: true, depthWrite: false }),
  }
  return materials
}
