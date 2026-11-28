import { expressiveStandardProgress } from '../../lib/expressiveMotion'

export const terraformDelayMs = 240
export const terraformDurationMs = 1400
export const terraformEndMs = terraformDelayMs + terraformDurationMs

export function scrollTerraformProgress(elapsedMs: number) {
  return expressiveStandardProgress((elapsedMs - terraformDelayMs) / terraformDurationMs)
}

export function advanceScrollTerraform(elapsedMs: number, fullyVisible: boolean, dtMs: number) {
  // Cancel an interrupted delay; once the rise begins, retain it on scroll-out.
  if (!fullyVisible && elapsedMs <= terraformDelayMs) return 0
  return Math.min(terraformEndMs, elapsedMs + dtMs)
}
