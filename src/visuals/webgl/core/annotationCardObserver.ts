/** Watch external track geometry without observing the annotation layer's writes. */
export function createAnnotationCardObserver(invalidate: () => void) {
  let tracked: Element[] = []
  const mutations = new MutationObserver(invalidate)
  const sizes = new ResizeObserver(invalidate)
  return {
    setTrack(grid: Element | null, region: Element | null, card: Element | null) {
      const next: Element[] = []
      if (grid && region && region.contains(grid)) {
        let node: Element | null = grid
        while (node) { next.push(node); if (node === region) break; node = node.parentElement }
      }
      if (!grid && region) next.push(region)
      if (card && grid?.contains(card)) next.push(card)
      if (next.length === tracked.length && next.every((node, index) => node === tracked[index])) return
      mutations.disconnect(); sizes.disconnect(); tracked = next
      if (!region || !next.length) return
      // Observe the grid subtree and direct children of track ancestors, never the annotation subtree.
      if (grid) mutations.observe(grid, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] })
      for (const node of next) {
        sizes.observe(node)
        if (node !== grid && node !== card) mutations.observe(node, { childList: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] })
      }
    },
    disconnect() { mutations.disconnect(); sizes.disconnect(); tracked = [] },
  }
}
