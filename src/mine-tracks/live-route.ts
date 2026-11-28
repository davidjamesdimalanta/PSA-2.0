import type { CameraStop } from '../studio/mineWebsite'

function nearestMappedIndex(indices: number[], index: number) {
  for (let offset = 0; offset < indices.length; offset++) {
    const before = indices[index - offset], after = indices[index + offset]
    if (before >= 0) return before
    if (after >= 0) return after
  }
  return 0
}

export function bindLiveRoute(track: HTMLElement, nativeSteps: HTMLElement[], nativeIds: string[], stops: Pick<CameraStop, 'id' | 'name' | 'content'>[]) {
  const document = track.ownerDocument
  const additions = new Map<string, number>()
  const generated: HTMLElement[] = []
  const insertions: { parent: HTMLElement; element: HTMLElement }[] = []
  const slots = new Map(nativeIds.map((id, index) => [id, index + 1]))
  const nativeIndices = [0, ...stops.map(stop => slots.get(stop.id) ?? -1), nativeSteps.length - 1]
  // An old fragment for a removed stop should open a live camera stop (or End).
  const liveIndices = nativeSteps.map((_, index) => index === 0 ? -1 : nativeIndices.indexOf(index))

  function element(tag: string, className: string, copy?: string) {
    const node = document.createElement(tag)
    node.className = className
    if (copy) node.textContent = copy
    return node
  }

  const steps = nativeIndices.map((nativeIndex, index) => {
    if (nativeIndex >= 0) return nativeSteps[nativeIndex]
    const { id, name, content } = stops[index - 1]
    const step = element('section', 'mine-step')
    step.id = `${track.id || nativeSteps[0].id}-live-${id}`
    additions.set(step.id, index)
    const layout = element('div', 'mine-step-content')
    const card = element('div', 'mine-step-card')
    card.dataset.mineLiveCard = ''
    card.append(element('h3', 'mine-step-title', content?.title || name))
    if (content?.body) card.append(element('p', 'mine-step-body', content.body))
    if (content?.annotations.length) {
      const fields = element('dl', 'mine-live-fields')
      for (const { label, value } of content.annotations) {
        if (label || value) fields.append(element('dt', '', label), element('dd', '', value))
      }
      if (fields.childElementCount) card.append(fields)
    }
    layout.append(card)
    step.append(layout)
    generated.push(step)
    return step
  })

  const last = steps.length - 1
  const labels = steps.map((step, index) => index === 0 ? 'Opening' : index === last ? 'End' :
    step.querySelector('h1,h2,h3')?.textContent?.trim() || stops[index - 1].name)
  for (let index = 1; index <= last; index++) {
    const step = steps[index]
    const layout = step.querySelector<HTMLElement>('.mine-step-content') ?? element('div', 'mine-step-content')
    const nav = element('nav', 'mine-step-nav')
    nav.dataset.mineLiveNav = ''
    nav.setAttribute('aria-label', 'Walkthrough steps')
    function link(destination: number, label: string, copy: string, current = false) {
      const anchor = element('a', 'mine-step-link', copy)
      anchor.setAttribute('href', '#' + steps[destination].id)
      anchor.setAttribute('aria-label', label)
      if (current) anchor.setAttribute('aria-current', 'step')
      nav.append(anchor)
    }
    link(index - 1, 'Previous step', '‹')
    for (let destination = 1; destination <= last; destination++) {
      link(destination, labels[destination], String(destination), destination === index)
    }
    if (index < last) link(index + 1, 'Next step', '›')
    if (layout.parentElement) insertions.push({ parent: layout, element: nav })
    else {
      layout.append(nav)
      insertions.push({ parent: step, element: layout })
    }
  }

  return {
    steps,
    nativeSteps,
    nativeIndices,
    key: JSON.stringify(stops.map(stop => stop.id)),
    addedIndex: (hash: string) => additions.get(hash.slice(1)) ?? -1,
    liveIndex: (nativeIndex: number) => nativeIndex === 0 ? 0 : nearestMappedIndex(liveIndices, nativeIndex),
    fallbackStep: (index: number) => nativeSteps[nearestMappedIndex(nativeIndices, index)],
    activate() {
      for (const step of generated) track.append(step)
      for (const { parent, element } of insertions) parent.append(element)
      track.dataset.mineLiveRoute = 'true'
    },
    deactivate() {
      delete track.dataset.mineLiveRoute
      for (const { element } of insertions) element.remove()
      for (const step of generated) step.remove()
    },
  }
}

export type LiveRoute = ReturnType<typeof bindLiveRoute>
