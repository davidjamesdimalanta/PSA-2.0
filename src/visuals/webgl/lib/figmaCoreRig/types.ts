import type { Group } from 'three'

export type ModelSpec = { kind: string; w: number; d: number; h: number }
export type Model = { root: Group; animate(time: number, amplitude: number): void }
