// Shared limits keep the editor, imported presets and GPU allocations in agreement.
const control = (label: string, min: number, max: number, step: number, group: string) => ({ label, min, max, step, group })

export const horizonControls = {
  horizonPosition: control('Horizon position', -1.5, 3, 0.01, 'Shape'),
  baseWidth: control('Base width', 0, 1, 0.005, 'Shape'),
  flareSpan: control('Flare span', 0, 2, 0.005, 'Shape'),
  flareCurve: control('Flare curve', 0.2, 4, 0.01, 'Shape'),
  railCount: control('Count', 2, 30, 1, 'Lines'),
  coreHeat: control('Core heat', 0, 1, 0.01, 'Lines'),
  strokeWidth: control('Stroke width', 0.12, 1, 0.01, 'Lines'),
  outerEdge: control('Outer edge', 0.2, 2, 0.01, 'Lines'),
  centreSeam: control('Centre seam', 0, 1, 0.01, 'Lines'),
  seamWidth: control('Seam width', 0.005, 0.3, 0.001, 'Lines'),
  runSpeed: control('Run speed', 0, 3, 0.01, 'Gradient run'),
  runStretch: control('Run stretch', 0, 3, 0.01, 'Gradient run'),
  runSpread: control('Run spread', 0, 2, 0.001, 'Gradient run'),
  runJitter: control('Run jitter', 0, 1, 0.01, 'Gradient run'),
  trailHold: control('Trail hold', 0, 1, 0.01, 'Gradient run'),
  period: control('Period (s)', 0.4, 12, 0.01, 'Timing'),
  lifetime: control('Lifetime', 0.1, 1, 0.005, 'Timing'),
  topLag: control('Top lag', -0.2, 0.3, 0.001, 'Timing'),
  rise: control('Rise', 0.001, 0.3, 0.001, 'Timing'),
  fallStart: control('Fall start', 0.1, 1, 0.005, 'Timing'),
  flip0: control('Flip 0', 0.01, 0.99, 0.001, 'Timing'),
  flip1: control('Flip 1', 0.01, 0.99, 0.001, 'Timing'),
  flip2: control('Flip 2', 0.01, 0.99, 0.001, 'Timing'),
  flip3: control('Flip 3', 0.01, 0.99, 0.001, 'Timing'),
  leadIn: control('Lead-in', 0.02, 0.6, 0.001, 'Timing'),
  tail: control('Tail', 0.05, 1.5, 0.005, 'Timing'),
  dipAt: control('Dip at', 0, 1, 0.005, 'Timing'),
  dipWidth: control('Dip width', 0.005, 0.2, 0.001, 'Timing'),
  dipDepth: control('Dip depth', 0, 1, 0.01, 'Timing'),
  bezierX1: control('Bézier X1', 0, 1, 0.01, 'Timing'),
  bezierY1: control('Bézier Y1', 0, 1, 0.01, 'Timing'),
  bezierX2: control('Bézier X2', 0, 1, 0.01, 'Timing'),
  bezierY2: control('Bézier Y2', 0, 1, 0.01, 'Timing'),
  hollow: control('Hollow (outline)', 0, 1, 0.01, 'Look'),
  angle: control('Angle°', -180, 180, 1, 'Look'),
  grain: control('Grain', 0, 0.25, 0.005, 'Look'),
  gain: control('Gain', 0.1, 3, 0.01, 'Look'),
  blur: control('Blur', 0.02, 0.6, 0.005, 'Look'),
  glow: control('Glow', 0, 1.5, 0.01, 'Look'),
  blowOut: control('Blow-out', 0, 1, 0.01, 'Look'),
  sway: control('Sway', 0, 0.08, 0.001, 'Look'),
  rows: control('Dots along each strand', 16, 512, 1, 'PSA dots'),
  columns: control('Strands per rail', 1, 4, 1, 'PSA dots'),
  pointSize: control('Point size', 0.5, 16, 0.1, 'PSA dots'),
  sizeVariation: control('Size variation', 0, 1, 0.01, 'PSA dots'),
  pointTaper: control('Size taper at bottom', 0, 0.9, 0.01, 'PSA dots'),
  opacity: control('Opacity', 0, 1, 0.01, 'PSA dots'),
  paletteMix: control('Gradient colour mix', 0, 1, 0.01, 'PSA dots'),
  amplitude: control('Wave amplitude', -0.5, 0.5, 0.005, 'PSA motion'),
  frequencyX: control('Across-rail frequency', 0, 8, 0.05, 'PSA motion'),
  frequencyZ: control('Along-rail frequency', 0, 8, 0.05, 'PSA motion'),
  secondaryNoise: control('Secondary noise', 0, 0.2, 0.001, 'PSA motion'),
  speed: control('Wave speed', 0, 2, 0.01, 'PSA motion'),
  currentSpeed: control('Dot flow speed', -0.2, 0.2, 0.001, 'PSA motion'),
  currentMeander: control('Current meander', 0, 0.2, 0.001, 'PSA motion'),
  twistX: control('Twist X', -2, 2, 0.01, 'PSA transform'),
  twistY: control('Twist Y', -2, 2, 0.01, 'PSA transform'),
  twistZ: control('Twist Z', -2, 2, 0.01, 'PSA transform'),
  rotationX: control('Rotation X', -180, 180, 1, 'PSA transform'),
  rotationY: control('Rotation Y', -180, 180, 1, 'PSA transform'),
  rotationZ: control('Rotation Z', -180, 180, 1, 'PSA transform'),
  scale: control('Scale', 0.1, 3, 0.01, 'PSA transform'),
  scaleX: control('Scale X', 0.1, 3, 0.01, 'PSA transform'),
  scaleY: control('Scale Y', 0.1, 3, 0.01, 'PSA transform'),
  scaleZ: control('Scale Z', 0.1, 3, 0.01, 'PSA transform'),
  cameraAzimuth: control('Camera azimuth', -180, 180, 1, 'PSA camera'),
  cameraElevation: control('Camera elevation', -80, 80, 1, 'PSA camera'),
  cameraTargetX: control('Camera target X', -2, 2, 0.01, 'PSA camera'),
  cameraTargetY: control('Camera target Y', -2, 2, 0.01, 'PSA camera'),
  cameraTargetZ: control('Camera target Z', -2, 2, 0.01, 'PSA camera'),
  cameraZoom: control('Camera zoom', 0.2, 3, 0.01, 'PSA camera'),
  cursorForceStrength: control('Pointer strength', 0, 0.3, 0.005, 'PSA pointer'),
  cursorForceRadius: control('Pointer radius', 0.02, 0.6, 0.01, 'PSA pointer'),
  cursorForceReturn: control('Pointer return', 1, 20, 0.5, 'PSA pointer'),
} as const

export type HorizonNumber = keyof typeof horizonControls
export const horizonNumberKeys = Object.keys(horizonControls) as HorizonNumber[]
export const dotTextures = ['disc', 'ring', 'grain', 'diamond', 'square', 'soft'] as const
export type DotTexture = typeof dotTextures[number]
export type RailStyle = { color: string; size: number; texture: DotTexture }
export type HorizonConfig = Record<HorizonNumber, number> & {
  kind: 'horizon-dots'
  motion: 'solid' | 'trails' | 'pulse'
  backgroundColor: string
  cursorForceEnabled: boolean
  cursorForceMode: 'repel' | 'water' | 'anchored'
  gradientStops: string[]
  railStyles: RailStyle[]
}
