(function () {
  const ownSurround = document.currentScript?.closest('[data-mine-surround]')
  const variant = '.mine-opening-layout.w-variant-0797fb62-32b2-9467-6da8-4ad5f3e1c472'

  function measureOpening(surround) {
    const opening = surround.querySelector(':scope > [data-mine-track] > ' + variant)
    const hero = opening?.querySelector(':scope > [data-mine-hero]')
    const copy = hero?.querySelector('.hero-layout')
    if (!hero || !copy) return
    const phone = window.matchMedia('(max-width: 479px)')
    function measure() {
      // Match the Studio opening placement for the existing 105% poster.
      const artHeight = hero.clientWidth * 1.05 * 9 / 16
      const copyEdge = phone.matches ? copy.offsetHeight - artHeight * .38 : -Infinity
      opening.style.setProperty('--mine-poster-top', Math.max(copyEdge, hero.clientHeight - artHeight * .73) + 'px')
    }
    const observer = new ResizeObserver(measure)
    observer.observe(hero)
    observer.observe(copy)
    phone.addEventListener('change', measure)
    measure()
  }

  function initialize() {
    if (ownSurround) measureOpening(ownSurround)
    else document.querySelectorAll('[data-mine-surround]').forEach(measureOpening)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true })
  else requestAnimationFrame(initialize)
})()
