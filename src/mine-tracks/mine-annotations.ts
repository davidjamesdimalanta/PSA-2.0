const svgNamespace = 'http://www.w3.org/2000/svg'

export const mineAnnotationEnhancement = `
.mine-track[data-mine-renderer] > [data-mine-annotations] {
  grid-area: 1 / 1;
  align-self: start;
  position: sticky;
  top: var(--mine-nav-inset, 0px);
  height: var(--mine-view-height);
  z-index: 1;
  overflow: hidden;
  pointer-events: none;
}
[data-mine-annotations] [data-mine-annotation-step] {
  position: absolute;
  inset: 0;
}
[data-mine-annotations][hidden],
[data-mine-annotations] [data-mine-annotation-step][hidden] {
  display: none !important;
}
[data-mine-annotations] [data-annotation-target] {
  position: absolute;
  visibility: hidden;
}
[data-mine-annotation-connectors] {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  color: var(--mine-annotation-accent, #40d4ff);
}
@media (max-width: 359px) {
  [data-mine-annotations] .mine-annotation {
    max-width: calc(50% - 30px);
    padding: 6px;
    font-size: 10px;
    line-height: 12px;
  }
  [data-mine-annotations] .mine-annotation-title { margin-bottom: 4px; }
  [data-mine-annotations] :is(.mine-annotation-fields, dl) { gap: 4px; }
  [data-mine-annotations] :is(.mine-annotation-value, dd) { font-size: 11px; line-height: 13px; }
  .mine-track[data-mine-ready] > [data-mine-step="2"] .mine-step-card { padding-block-start: 12px; }
}
`

export function bindMineAnnotations(track: HTMLElement) {
  const stage = track.querySelector<HTMLElement>(':scope > [data-mine-annotations]')
  const groups = Array.from(stage?.querySelectorAll<HTMLElement>('[data-mine-annotation-step]') ?? [])
  const byStep = new Map<number, HTMLElement>()
  const detach = groups.map(group => {
    const step = Number(group.dataset.mineAnnotationStep)
    const targets = Array.from(group.querySelectorAll<HTMLElement>('[data-annotation-target]'))
    if (targets.length) byStep.set(step, group)
    const owner = group.ownerDocument
    const svg = owner.createElementNS(svgNamespace, 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('data-mine-annotation-connectors', '')
    const releaseTargets = targets.map((target, index) => {
      const lineGroup = owner.createElementNS(svgNamespace, 'g')
      const line = owner.createElementNS(svgNamespace, 'line')
      const detour = owner.createElementNS(svgNamespace, 'polyline')
      const tip = owner.createElementNS(svgNamespace, 'circle')
      const originalIndex = target.dataset.annotationIndex
      target.dataset.annotationIndex = String(index)
      lineGroup.setAttribute('data-annotation-line', String(index))
      lineGroup.setAttribute('visibility', 'hidden')
      line.setAttribute('stroke', 'currentColor')
      line.setAttribute('stroke-width', '2')
      detour.setAttribute('visibility', 'hidden')
      detour.setAttribute('fill', 'none')
      detour.setAttribute('stroke', 'currentColor')
      detour.setAttribute('stroke-width', '2')
      detour.setAttribute('stroke-linejoin', 'round')
      tip.setAttribute('r', '3')
      tip.setAttribute('fill', 'currentColor')
      lineGroup.append(line, detour, tip)
      svg.append(lineGroup)
      return () => {
        if (originalIndex === undefined) delete target.dataset.annotationIndex
        else target.dataset.annotationIndex = originalIndex
        delete target.dataset.offscreen
        target.style.removeProperty('left')
        target.style.removeProperty('top')
        target.style.removeProperty('visibility')
        const status = target.querySelector<HTMLElement>('[data-annotation-offscreen]')
        if (status) {
          status.hidden = true
          status.style.removeProperty('display')
        }
      }
    })
    group.prepend(svg)
    group.hidden = true
    return () => {
      svg.remove()
      releaseTargets.forEach(release => release())
    }
  })
  let current: HTMLElement | null = null

  function setStep(step: number | null) {
    const next = step === null ? null : byStep.get(step) ?? null
    if (current === next) return current
    if (current) current.hidden = true
    if (next) next.hidden = false
    if (stage) stage.hidden = !next
    current = next
    return current
  }

  return {
    setStep,
    dispose() {
      setStep(null)
      detach.forEach(release => release())
    },
  }
}
