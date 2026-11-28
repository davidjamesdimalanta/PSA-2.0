/** The motion-system contract. Presets inherit these; geometry may override density. */
export const dotControls = { min: 4, max: 16, step: .1, defaultSize: 4, chartSize: 6, chartSpacing: 12 } as const
export const transformationControls = { min: 0, max: 4, step: .1 } as const
export const motionDefaults = {
  morphDuration: 1, morphEasing: 'customBezier',
  morphBezierX1: .76, morphBezierY1: 0, morphBezierX2: 0, morphBezierY2: 1.03,
} as const
