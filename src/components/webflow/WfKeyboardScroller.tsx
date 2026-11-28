/**
 * WfKeyboardScroller — Lightweight accessibility & marquee initializer for Product/Solution pages.
 *
 * 1. Enables keyboard horizontal scrolling (`ArrowLeft`, `ArrowRight`, `Home`, `End`) on wide
 *    diagram containers (`figure`, `.erp-example`, `.rotable-process-scroll`).
 * 2. Promotes `.client-logo-strip` containers into continuous CSS marquee tracks (cloning the
 *    logo group once as an `aria-hidden` sibling for seamless looping).
 */

import { useEffect } from 'react';

export default function WfKeyboardScroller() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];

    // 1. Horizontal keyboard scrolling for wide diagrams.
    const figures = Array.from(
      document.querySelectorAll<HTMLElement>('figure, .erp-example, .rotable-process-scroll'),
    );
    for (const figure of figures) {
      if (figure.dataset.diagramKeysReady) continue;
      figure.dataset.diagramKeysReady = 'true';

      const onKeydown = (event: KeyboardEvent) => {
        if (event.target !== figure || event.altKey || event.ctrlKey || event.metaKey) return;
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        let owner: HTMLElement | null = figure;
        while (
          owner &&
          !(
            owner.scrollWidth > owner.clientWidth + 1 &&
            /auto|scroll/.test(window.getComputedStyle(owner).overflowX)
          )
        ) {
          owner = owner.parentElement;
        }
        if (!owner) return;
        event.preventDefault();
        const step = Math.max(40, owner.clientWidth * 0.8);
        const left =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? owner.scrollWidth
              : owner.scrollLeft + (event.key === 'ArrowRight' ? step : -step);
        owner.scrollTo({ left, behavior: 'instant' });
      };

      figure.addEventListener('keydown', onKeydown);
      cleanups.push(() => {
        figure.removeEventListener('keydown', onKeydown);
        delete figure.dataset.diagramKeysReady;
      });
    }

    // 2. Seamless CSS marquee promotion on `.client-logo-strip` instances.
    const strips = Array.from(document.querySelectorAll<HTMLElement>('.client-logo-strip'));
    for (const strip of strips) {
      if (strip.classList.contains('marquee-ready')) continue;
      const items = Array.from(strip.children) as HTMLElement[];
      if (items.length < 3) continue;

      const win = document.createElement('div');
      win.className = 'logo-marquee-window';
      const track = document.createElement('div');
      track.className = 'logo-marquee-track';
      const groupA = document.createElement('div');
      groupA.className = 'logo-marquee-group';
      for (const item of items) groupA.appendChild(item);

      const groupB = groupA.cloneNode(true) as HTMLElement;
      groupB.setAttribute('aria-hidden', 'true');
      groupB.querySelectorAll('a, button').forEach((el) => el.setAttribute('tabindex', '-1'));

      track.append(groupA, groupB);
      win.appendChild(track);
      strip.appendChild(win);
      strip.classList.add('marquee-ready');
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, []);

  return null;
}
