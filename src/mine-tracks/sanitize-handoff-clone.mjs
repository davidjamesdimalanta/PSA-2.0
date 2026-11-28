// A handoff clone is decorative. Remove document-wide identifiers and
// associations so it cannot become a fragment target or join a live form.
export function sanitizeHandoffClone(root) {
  const associations = ['id', 'name', 'form', 'for', 'list', 'headers', 'autofocus',
    'aria-activedescendant', 'aria-controls', 'aria-describedby', 'aria-details',
    'aria-errormessage', 'aria-flowto', 'aria-labelledby', 'aria-owns',
    'popovertarget', 'commandfor']
  for (const node of [root, ...root.querySelectorAll('*')]) {
    for (const attribute of associations) node.removeAttribute(attribute)
    if (node.localName === 'a') {
      const href = node.getAttribute('href')
      const xlinkHref = node.getAttribute('xlink:href')
      if (href?.startsWith('#')) node.removeAttribute('href')
      if (xlinkHref?.startsWith('#')) node.removeAttribute('xlink:href')
    }
    if (['button', 'input', 'select', 'textarea', 'fieldset'].includes(node.localName)) node.setAttribute('disabled', '')
  }
  return root
}
