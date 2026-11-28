import * as THREE from 'three';
import type { Ink, InkMaterials } from './linework';
import type { MineSiteConfig } from '../config/validateMineSiteConfig';
import type { ArtefactOverride } from './artefactSettings';
import { figmaPalette } from './figmaMaterials';
export function masterForObject(object: THREE.Object3D): string | undefined {
    let node: THREE.Object3D | null = object;
    while (node) {
        if (typeof node.userData.masterId === 'string')
            return node.userData.masterId;
        node = node.parent;
    }
}
/** Source face colours remain baked into geometry. Each edited master gets its
 * own ink materials; untouched masters retain the existing combined batch. */
export function styleArtefactMaterials(materials: InkMaterials, config: MineSiteConfig, override: ArtefactOverride = {}, viewportScale = 1, pixelRatio = 1) {
    const colors = { structure: config.structureColor, terrain: config.terrainColor, activity: config.activityColor };
    for (const ink of Object.keys(materials) as Ink[]) {
        const m = materials[ink];
        m.line.color.set(ink === 'activity' ? colors[ink] : override.lineColor ?? colors[ink]);
        m.line.opacity = ink === 'terrain' ? config.terrainOpacity : config.lineOpacity;
        const reference = new THREE.Color(ink === 'activity' ? figmaPalette.activity : figmaPalette.body), tint = new THREE.Color(ink === 'activity' ? config.activityColor : config.surfaceColor);
        if (ink === 'activity')
            m.fill.color.set(config.activityColor);
        else
            m.fill.color.setRGB(ink === 'terrain' ? 1 : tint.r / reference.r, ink === 'terrain' ? 1 : tint.g / reference.g, ink === 'terrain' ? 1 : tint.b / reference.b);
        m.dot.uniforms.uColor.value.set(override.dotColor ?? (ink === 'structure' ? config.dotColor : colors[ink]));
        m.dot.uniforms.uOpacity.value = ink === 'terrain' ? Math.min(1, config.terrainOpacity * 1.7) : .9;
        m.dot.uniforms.uPointSize.value = config.pointSize * pixelRatio * viewportScale * (ink === 'terrain' ? .8 : 1);
    }
}
export function artefactPrimitiveVisible(primitive: string, config: MineSiteConfig, override: ArtefactOverride = {}) {
    return primitive === 'faces' ? (override.showFills ?? config.showFills) : primitive === 'lines' ? (override.showLines ?? config.showLines) : primitive === 'dots' ? (override.showDots ?? config.showDots) : undefined;
}
