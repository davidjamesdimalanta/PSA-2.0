import type { MorphEasing } from '../types'

export const morphEasingOptions: readonly {
  value: MorphEasing
  label: string
  description: string
  bezier: readonly [number, number, number, number] | null
}[] = [
  {
    value: 'linear',
    label: 'Linear',
    description: 'Constant speed with no acceleration.',
    bezier: [0, 0, 1, 1],
  },
  {
    value: 'easeIn',
    label: 'Ease in',
    description: 'Starts gently, then accelerates into the target.',
    bezier: [0.42, 0, 1, 1],
  },
  {
    value: 'easeOut',
    label: 'Ease out',
    description: 'Moves quickly, then decelerates on arrival.',
    bezier: [0, 0, 0.58, 1],
  },
  {
    value: 'easeInOut',
    label: 'Ease in and out',
    description: 'Balanced acceleration and deceleration. Recommended for hover.',
    bezier: [0.42, 0, 0.58, 1],
  },
  {
    value: 'easeInOutSine',
    label: 'Ease in and out · Sine',
    description: 'A softer, more gradual symmetric transition.',
    bezier: [0.37, 0, 0.63, 1],
  },
  {
    value: 'easeInOutExpo',
    label: 'Ease in and out · Expo',
    description: 'Very soft endpoints with a decisive middle.',
    bezier: [0.87, 0, 0.13, 1],
  },
  {
    value: 'easeInBack',
    label: 'Ease in back',
    description: 'Pulls away briefly before accelerating forward.',
    bezier: [0.36, 0, 0.66, -0.4],
  },
  {
    value: 'easeOutBack',
    label: 'Ease out back',
    description: 'Briefly passes the target before settling.',
    bezier: [0.34, 1.4, 0.64, 1],
  },
  {
    value: 'easeInOutBack',
    label: 'Ease in and out back',
    description: 'Adds anticipation and overshoot to both ends.',
    bezier: [0.68, -0.4, 0.32, 1.4],
  },
  {
    value: 'customBezier',
    label: 'Custom bezier',
    description: 'A curve drawn directly with the two control handles.',
    bezier: null,
  },
]

export function getMorphEasingBezier(easing: MorphEasing) {
  return morphEasingOptions.find((option) => option.value === easing)?.bezier ?? null
}

function cubicCoordinate(parameter: number, first: number, second: number) {
  const inverse = 1 - parameter
  return 3 * inverse * inverse * parameter * first
    + 3 * inverse * parameter * parameter * second
    + parameter * parameter * parameter
}

function cubicSlope(parameter: number, first: number, second: number) {
  const inverse = 1 - parameter
  return 3 * inverse * inverse * first
    + 6 * inverse * parameter * (second - first)
    + 3 * parameter * parameter * (1 - second)
}

export function evaluateMorphEasing(easing: MorphEasing, value: number) {
  return evaluateBezier(getMorphEasingBezier(easing) ?? [0.42, 0, 0.58, 1], value)
}

export function evaluateBezier(bezier: readonly [number, number, number, number], value: number) {
  const progress = Math.min(1, Math.max(0, value))
  let parameter = progress

  for (let iteration = 0; iteration < 5; iteration += 1) {
    const error = cubicCoordinate(parameter, bezier[0], bezier[2]) - progress
    const slope = cubicSlope(parameter, bezier[0], bezier[2])
    if (Math.abs(slope) > 0.0001) {
      parameter = Math.min(1, Math.max(0, parameter - error / slope))
    }
  }

  return cubicCoordinate(parameter, bezier[1], bezier[3])
}
