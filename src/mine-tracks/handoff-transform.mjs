/** Temporarily translate a native content container without losing its style. */
export function createHandoffTransform(style, computedTransform) {
  const original = style.getPropertyValue('transform')
  const priority = style.getPropertyPriority('transform')
  const base = computedTransform && computedTransform !== 'none' ? ` ${computedTransform}` : ''
  return {
    set(offset) { style.setProperty('transform', `translateY(${offset}px)${base}`, 'important') },
    restore() {
      if (original) style.setProperty('transform', original, priority)
      else style.removeProperty('transform')
    },
  }
}
