/** The sections remain native scroll targets. Each rail spans the track, so
 * its sticky panel can enter before its chapter reaches the reading line. */
export function mountChapterPanelRails(steps: HTMLElement[]) {
  const restore: (() => void)[] = []
  for (const step of steps.slice(1)) {
    const panel = step.querySelector<HTMLElement>(':scope > .mine-step-content')
    if (!panel) continue
    const rail = step.ownerDocument.createElement('div')
    rail.dataset.minePanelRail = ''
    panel.before(rail)
    // Keep deep links on their in-flow chapter when the panel becomes sticky.
    const anchor = panel.id ? step.ownerDocument.createElement('div') : undefined
    if (anchor) {
      anchor.id = panel.id
      panel.removeAttribute('id')
      rail.before(anchor)
    }
    rail.append(panel)
    restore.push(() => {
      rail.replaceWith(panel)
      if (anchor) {
        panel.id = anchor.id
        anchor.remove()
      }
    })
  }
  return () => restore.forEach(reset => reset())
}
