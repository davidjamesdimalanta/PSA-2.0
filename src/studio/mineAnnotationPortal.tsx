import {createContext} from 'react'
import type { OpeningProjection } from '../frame-policy.mjs'

/** The sticky page stage and the projection used while moving into its crop. */
export const MineAnnotationPortalContext = createContext<{stage:HTMLElement; opening?:OpeningProjection}|null>(null)
