export type SurfaceShape = 'ribbon' | 'globeFibonacci' | 'globeGrid' | 'globeMap' | 'cloud'
export type MotionMode = 'wave' | 'current'
export type MorphTarget = 'none'
export type MorphPreviewMode = 'source' | 'hover' | 'target'
export type InteractionZone = 'idle' | 'repel' | 'morph'
export type CursorForceMode = 'repel' | 'water' | 'anchored'
export type CursorWaterModel = 'fluid' | 'ripple' | 'trail'
export type MorphEasing =
  | 'linear'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'easeInOutSine'
  | 'easeInOutExpo'
  | 'easeInBack'
  | 'easeOutBack'
  | 'easeInOutBack'
  | 'customBezier'

export type WaveConfig = {
  surfaceShape: SurfaceShape
  motionMode: MotionMode
  stripeFold: boolean
  morphTarget: MorphTarget
  morphDuration: number
  morphEasing: MorphEasing
  morphBezierX1: number
  morphBezierY1: number
  morphBezierX2: number
  morphBezierY2: number
  morphScale: number
  morphOffsetX: number
  morphOffsetY: number
  morphOffsetZ: number
  morphRotationX: number
  morphRotationY: number
  morphRotationZ: number
  cursorForceEnabled: boolean
  cursorForceMode: CursorForceMode
  cursorForceStrength: number
  cursorForceRadius: number
  cursorForceReturn: number
  cursorWaterModel: CursorWaterModel
  cursorWaterStrength: number
  cursorWaterRadius: number
  cursorWaterDecay: number
  cursorWaterViscosity: number
  cursorWaterVorticity: number
  cursorWaterTension: number
  cursorWaterTrailCurl: number
  cursorWaterTrailLength: number
  cloudConnectionEasing: MorphEasing
  cloudConnectionFrequency: number
  cloudConnectionSpeed: number
  cloudConnectionDiameter: number
  cloudConnectionChainLength: number
  cloudConnectionColor: string
  cloudDensity: number
  cloudDepth: number
  cloudEdgeSoftness: number
  cloudLobeDefinition: number
  cloudBreathing: number
  cloudBreathingSpeed: number
  morphTriggerSize: number
  columns: number
  rows: number
  fieldWidth: number
  fieldHeight: number
  pointSize: number
  pointColor: string
  highlightColor: string
  backgroundColor: string
  opacity: number
  amplitude: number
  frequencyX: number
  frequencyZ: number
  secondaryNoise: number
  speed: number
  currentDirection: number
  currentSpeed: number
  currentMeander: number
  currentSpan: number
  currentSurfaceScale: number
  twistX: number
  twistY: number
  twistZ: number
  twistPowerX: number
  twistPowerY: number
  twistPowerZ: number
  rotationX: number
  rotationY: number
  rotationZ: number
  scale: number
  scaleX: number
  scaleY: number
  scaleZ: number
  cameraAzimuth: number
  cameraElevation: number
  cameraTargetX: number
  cameraTargetY: number
  cameraTargetZ: number
  cameraZoom: number
}

export type CameraPose = Pick<
  WaveConfig,
  | 'cameraAzimuth'
  | 'cameraElevation'
  | 'cameraTargetX'
  | 'cameraTargetY'
  | 'cameraTargetZ'
  | 'cameraZoom'
>

export type Preset = {
  name: string
  description: string
  config: WaveConfig
}
