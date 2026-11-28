/**
 * WfProductSubNav — Sticky secondary navigation bar for Product & Solution pages.
 *
 * Enhances the server-rendered `.product-page-navigation` bar with:
 * 1. Scroll-spy active anchor highlighting (`page-nav-anchor-active` + `aria-current="location"`).
 * 2. Smooth offset-compensated anchor scrolling (respecting `prefers-reduced-motion`).
 * 3. Collapsible mobile (`<= 767px`) breadcrumb path toggle with Escape key dismissal.
 */

import { useEffect } from 'react';

const CHEVRON_SVG =
  '<svg preserveAspectRatio="none" overflow="visible" style="display:block" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12.136 5.13636C12.4288 4.84352 12.9036 4.84363 13.1965 5.13636C13.4894 5.42925 13.4894 5.90401 13.1965 6.1969L8.53052 10.8639C8.23774 11.1567 7.76289 11.1565 7.46997 10.8639L2.80298 6.1969C2.51009 5.90401 2.51009 5.42925 2.80298 5.13636C3.09588 4.84346 3.57064 4.84346 3.86353 5.13636L7.99927 9.2721L12.136 5.13636Z" fill="currentColor"/></svg>';

export default function WfProductSubNav() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const bars = Array.from(document.querySelectorAll<HTMLElement>('.product-page-navigation'));

    for (const bar of bars) {
      if (bar.dataset.navigationReady) continue;
      bar.dataset.navigationReady = 'true';

      const links = Array.from(bar.querySelectorAll<HTMLAnchorElement>('.page-nav-anchor'));
      const targets = links.map((link) => (link.hash ? document.getElementById(link.hash.slice(1)) : null));
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let frameQueued = false;

      const activate = (activeLink: HTMLAnchorElement | undefined) => {
        for (const link of links) {
          const isActive = link === activeLink;
          link.classList.toggle('page-nav-anchor-active', isActive);
          if (isActive) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      };

      const updateActive = () => {
        frameQueued = false;
        let chosen = links[0];
        const line = bar.getBoundingClientRect().bottom + 4;
        targets.forEach((target, index) => {
          if (target && target.getBoundingClientRect().top <= line) {
            chosen = links[index];
          }
        });
        activate(chosen);
      };

      const onScroll = () => {
        if (!frameQueued) {
          frameQueued = true;
          window.requestAnimationFrame(updateActive);
        }
      };

      const linkHandlers: Array<[HTMLAnchorElement, (event: MouseEvent) => void]> = [];
      links.forEach((link, index) => {
        const onClick = (event: MouseEvent) => {
          const target = targets[index];
          if (
            !target ||
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          activate(link);
          if (window.location.hash !== link.hash) {
            window.history.pushState(null, '', link.hash);
          }
          const barHeight = bar.getBoundingClientRect().height;
          window.scrollTo({
            top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - barHeight),
            behavior: reduced.matches ? 'auto' : 'smooth',
          });
        };
        link.addEventListener('click', onClick);
        linkHandlers.push([link, onClick]);
      });

      window.addEventListener('scroll', onScroll, { passive: true });

      // Mobile collapsible breadcrumb path for multi-segment trails (e.g. Solutions stages).
      const breadcrumb = bar.querySelector<HTMLElement>('.page-breadcrumb');
      const trail = breadcrumb?.querySelector<HTMLElement>('.page-breadcrumb-list') ?? null;
      const items = trail ? (Array.from(trail.children) as HTMLElement[]) : [];
      const current = items[items.length - 1] ?? null;

      let cleanupBreadcrumb = () => {};
      if (breadcrumb && trail && current && items.length > 1) {
        const mobile = window.matchMedia('(max-width: 767px)');
        const toggle = document.createElement('button');
        const currentLabel = current.querySelector<HTMLElement>('.page-breadcrumb-current');
        const labelStyle = currentLabel?.getAttribute('style') ?? null;
        const original = [breadcrumb, trail, current].map((el) => el.getAttribute('style'));
        const itemStyles = items.map((el) => el.getAttribute('style'));
        const separators = Array.from(trail.querySelectorAll<HTMLElement>('.page-breadcrumb-separator'));
        const separatorStyles = separators.map((el) => el.getAttribute('style'));
        const chevron = document.createElement('span');
        let expanded = false;

        chevron.setAttribute('aria-hidden', 'true');
        chevron.style.cssText = 'display:flex;flex:0 0 16px;align-items:center;justify-content:center;';
        chevron.innerHTML = CHEVRON_SVG;

        toggle.type = 'button';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.style.cssText =
          'display:flex;align-items:center;gap:8px;max-width:100%;min-height:44px;padding:4px 0;border:0;background:transparent;color:var(--_website--semantic-colours---primary,#0094f8);font:inherit;letter-spacing:inherit;text-align:left;cursor:pointer;';

        const restore = (el: HTMLElement, style: string | null) => {
          if (style === null) el.removeAttribute('style');
          else el.setAttribute('style', style);
        };

        const renderBreadcrumb = () => {
          toggle.setAttribute('aria-expanded', String(expanded));
          [breadcrumb, trail, current].forEach((el, i) => restore(el, original[i]));
          items.forEach((el, i) => restore(el, itemStyles[i]));
          separators.forEach((el, i) => restore(el, separatorStyles[i]));
          if (currentLabel) restore(currentLabel, labelStyle);

          if (!mobile.matches) {
            if (currentLabel && currentLabel.parentNode === toggle) current.insertBefore(currentLabel, toggle);
            toggle.remove();
            return;
          }

          if (currentLabel && currentLabel.parentNode !== toggle) {
            current.appendChild(toggle);
            toggle.appendChild(currentLabel);
            toggle.appendChild(chevron);
          }
          toggle.setAttribute('aria-label', `${currentLabel?.textContent || 'Current page'}, breadcrumb path`);
          breadcrumb.style.minWidth = '0';
          trail.style.minWidth = '0';
          trail.style.display = 'flex';
          trail.style.flexDirection = 'column';
          trail.style.alignItems = 'flex-start';
          trail.style.gap = '8px';
          trail.style.width = '100%';
          separators.forEach((el) => {
            el.style.display = 'none';
          });
          items.slice(0, -1).forEach((el) => {
            if (!expanded) el.style.display = 'none';
          });
          current.style.maxWidth = '100%';
          current.style.minWidth = '0';
          if (currentLabel) {
            currentLabel.style.display = 'block';
            currentLabel.style.minWidth = '0';
            currentLabel.style.overflow = 'hidden';
            currentLabel.style.whiteSpace = 'nowrap';
            currentLabel.style.textOverflow = 'ellipsis';
          }
          chevron.style.transform = expanded ? 'rotate(180deg)' : '';
        };

        const onToggleClick = () => {
          expanded = !expanded;
          renderBreadcrumb();
        };
        const onKeydown = (event: KeyboardEvent) => {
          if (event.key === 'Escape' && expanded) {
            expanded = false;
            renderBreadcrumb();
            toggle.focus();
          }
        };
        const onMediaChange = () => {
          expanded = false;
          renderBreadcrumb();
        };

        toggle.addEventListener('click', onToggleClick);
        breadcrumb.addEventListener('keydown', onKeydown);
        mobile.addEventListener('change', onMediaChange);
        renderBreadcrumb();

        cleanupBreadcrumb = () => {
          toggle.removeEventListener('click', onToggleClick);
          breadcrumb.removeEventListener('keydown', onKeydown);
          mobile.removeEventListener('change', onMediaChange);
          if (currentLabel && currentLabel.parentNode === toggle) current.insertBefore(currentLabel, toggle);
          toggle.remove();
        };
      }

      updateActive();

      cleanups.push(() => {
        window.removeEventListener('scroll', onScroll);
        for (const [link, handler] of linkHandlers) link.removeEventListener('click', handler);
        cleanupBreadcrumb();
        delete bar.dataset.navigationReady;
      });
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, []);

  return null;
}
