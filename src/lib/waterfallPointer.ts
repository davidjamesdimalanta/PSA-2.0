import type { WaveConfig } from '../types'

/** Shared hover repulsion lifecycle for the studio and exported asset. */
export function createWaterfallPointer(element: HTMLElement, wake: () => void) {
  let inside = false, dragging = false, cooldown = 0, live = false
  let targetX = 8, targetY = 8
  const state = { x: 8, y: 8, influence: 0, aspect: 1 }
  const view = element.ownerDocument.defaultView!
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
    const rect = element.getBoundingClientRect()
    targetX = (event.clientX - rect.left) / Math.max(1, rect.width) * 2 - 1
    targetY = 1 - (event.clientY - rect.top) / Math.max(1, rect.height) * 2
    state.aspect = rect.width / Math.max(1, rect.height)
    if (!inside) { state.x = targetX; state.y = targetY }
    inside = true
    wake()
  }
  const leave = () => { inside = false; wake() }
  const down = () => { dragging = true; wake() }
  const up = () => { dragging = false; cooldown = .15; wake() }
  const wheel = () => { cooldown = .3; wake() }
  element.addEventListener('pointermove', move)
  element.addEventListener('pointerleave', leave)
  element.addEventListener('pointerdown', down)
  element.addEventListener('wheel', wheel, { passive: true })
  view.addEventListener('pointerup', up)
  view.addEventListener('pointercancel', up)
  view.addEventListener('blur', leave)
  return {
    get active() { return live },
    update(delta: number, config: WaveConfig, reducedMotion: boolean, cameraInteracting: boolean) {
      const dt = Math.min(Math.max(delta, 0), .05)
      cooldown = Math.max(0, cooldown - dt)
      const enabled = config.cursorForceEnabled && config.cursorForceMode === 'repel' && !reducedMotion
      const target = enabled && inside && !dragging && !cameraInteracting && cooldown === 0 ? 1 : 0
      const rate = target ? 18 : config.cursorForceReturn
      state.influence += (target - state.influence) * (1 - Math.exp(-rate * dt))
      if (!enabled || dragging || cameraInteracting || state.influence < .0005) state.influence = 0
      state.x += (targetX - state.x) * (1 - Math.exp(-26 * dt))
      state.y += (targetY - state.y) * (1 - Math.exp(-26 * dt))
      live = Boolean(target || state.influence > 0 || (enabled && inside && cooldown > 0))
      return state
    },
    dispose() {
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', leave)
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('wheel', wheel)
      view.removeEventListener('pointerup', up)
      view.removeEventListener('pointercancel', up)
      view.removeEventListener('blur', leave)
    },
  }
}
