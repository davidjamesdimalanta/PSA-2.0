/**
 * WfShowcaseTabs — Lightweight replacement for Webflow's tab runtime + shared-frame script.
 *
 * Powers both `.showcase-tabs` (product & solution feature galleries) and `.w-tabs`
 * (such as the Pronto for Mining recipe tabs) without jQuery or `webflow.js`:
 * - Click & keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`) across `.w-tab-link`.
 * - Updates `.w--current`, `aria-selected`, `tabIndex`, and `.w--tab-active` on `.w-tab-pane`.
 * - Relocates `.showcase-product-shot` slots into one stationary gradient frame
 *   (`data-showcase-product-frame`) so switching tabs never flashes the frame and triggers
 *   mounted `ProductFeatureStageshow` / `ExplorationShowcase` scenes to replay cleanly.
 */

import { useEffect } from 'react';

interface ShotEntry {
  pane: HTMLElement;
  frame: HTMLElement | null;
  shot: HTMLElement | null;
}

export default function WfShowcaseTabs() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const tabGroups = Array.from(document.querySelectorAll<HTMLElement>('.w-tabs'));

    for (const group of tabGroups) {
      if (group.dataset.wfTabsReady) continue;
      group.dataset.wfTabsReady = 'true';

      const menu = group.querySelector<HTMLElement>(':scope > .w-tab-menu');
      const content = group.querySelector<HTMLElement>(':scope > .w-tab-content');
      if (!menu || !content) continue;

      const links = Array.from(menu.querySelectorAll<HTMLElement>(':scope > .w-tab-link'));
      const panes = Array.from(content.querySelectorAll<HTMLElement>(':scope > .w-tab-pane'));
      if (!links.length || !panes.length) continue;

      // Sync active tab index from initial classes or fall back to 0.
      let activeIndex = Math.max(
        0,
        links.findIndex((link) => link.classList.contains('w--current') || link.getAttribute('aria-selected') === 'true'),
      );

      let syncSharedShot: ((nextIndex: number) => void) | null = null;

      // Connect the stationary gradient frame for `.showcase-tabs` feature galleries.
      if (group.classList.contains('showcase-tabs') && !content.hasAttribute('data-showcase-shared')) {
        const menuVisible = window.getComputedStyle(menu).display !== 'none';
        const entries: ShotEntry[] = panes.map((pane) => {
          const frame = pane.querySelector<HTMLElement>(':scope > .showcase-panel-layout > .showcase-panel-frame');
          const shot = frame?.querySelector<HTMLElement>(':scope > .showcase-product-shot') ?? null;
          return { pane, frame, shot };
        });

        const canShareFrame =
          menuVisible &&
          entries.length >= 2 &&
          entries.every(({ frame, shot }) => Boolean(frame && shot && frame.children.length === 1));

        if (canShareFrame) {
          const sharedFrame = entries[0].frame!;
          const perTabCopy = window.getComputedStyle(sharedFrame).backgroundImage !== 'none';
          if (!perTabCopy) sharedFrame.classList.add('showcase-gradient', 'showcase-shot-pane');
          sharedFrame.setAttribute('data-showcase-product-frame', '');
          content.setAttribute('data-showcase-shared', perTabCopy ? 'per-tab' : 'base');

          const galleryHost =
            entries.length === 3 &&
            entries.slice(1).every(({ shot }) => !shot!.children.length && !shot!.textContent?.trim())
              ? entries[0].shot!.querySelector<HTMLElement>(':scope > [data-exploration-gallery]')
              : null;

          if (galleryHost) {
            const shot = entries[0].shot!;
            shot.id ||= `showcase-shot-${Math.random().toString(36).slice(2, 9)}`;
            content.append(sharedFrame);
            for (const entry of entries.slice(1)) entry.frame?.remove();

            syncSharedShot = (nextIndex: number) => {
              galleryHost.setAttribute('data-active-exploration-panel', String(nextIndex));
              entries.forEach(({ pane }, i) => {
                const owned = (pane.getAttribute('aria-owns') || '')
                  .split(/\s+/)
                  .filter((id) => id && id !== shot.id);
                if (i === nextIndex) owned.push(shot.id);
                if (owned.length) pane.setAttribute('aria-owns', owned.join(' '));
                else pane.removeAttribute('aria-owns');
              });
            };
          } else {
            content.append(sharedFrame);
            entries.forEach(({ pane, frame, shot }, i) => {
              if (!shot) return;
              shot.hidden = i !== activeIndex;
              shot.id ||= `showcase-shot-${Math.random().toString(36).slice(2, 9)}`;
              const owned = pane.getAttribute('aria-owns');
              pane.setAttribute('aria-owns', owned ? `${owned} ${shot.id}` : shot.id);
              if (frame && frame !== sharedFrame) {
                sharedFrame.append(shot);
                frame.remove();
              }
            });

            syncSharedShot = (nextIndex: number) => {
              entries.forEach(({ shot }, i) => {
                if (shot) shot.hidden = i !== nextIndex;
              });
            };
          }
        }
      }

      const selectTab = (nextIndex: number, focusLink = false) => {
        if (nextIndex < 0 || nextIndex >= links.length) return;
        activeIndex = nextIndex;
        const targetTabKey = links[nextIndex].getAttribute('data-w-tab');

        links.forEach((link, i) => {
          const selected = i === nextIndex;
          link.classList.toggle('w--current', selected);
          link.setAttribute('aria-selected', String(selected));
          link.setAttribute('tabindex', selected ? '0' : '-1');
        });

        panes.forEach((pane, i) => {
          const matchesKey = targetTabKey ? pane.getAttribute('data-w-tab') === targetTabKey : i === nextIndex;
          pane.classList.toggle('w--tab-active', matchesKey);
        });

        syncSharedShot?.(nextIndex);
        if (focusLink) links[nextIndex].focus();
      };

      const onMenuClick = (event: MouseEvent) => {
        const link = (event.target as Element | null)?.closest<HTMLElement>('.w-tab-link');
        if (!link || !menu.contains(link)) return;
        event.preventDefault();
        const idx = links.indexOf(link);
        if (idx !== -1) selectTab(idx);
      };

      const onMenuKeydown = (event: KeyboardEvent) => {
        const link = (event.target as Element | null)?.closest<HTMLElement>('.w-tab-link');
        if (!link || !menu.contains(link)) return;
        const idx = links.indexOf(link);
        if (idx === -1) return;

        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault();
          selectTab((idx + 1) % links.length, true);
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault();
          selectTab((idx - 1 + links.length) % links.length, true);
        } else if (event.key === 'Home') {
          event.preventDefault();
          selectTab(0, true);
        } else if (event.key === 'End') {
          event.preventDefault();
          selectTab(links.length - 1, true);
        }
      };

      menu.addEventListener('click', onMenuClick);
      menu.addEventListener('keydown', onMenuKeydown);
      selectTab(activeIndex);

      cleanups.push(() => {
        menu.removeEventListener('click', onMenuClick);
        menu.removeEventListener('keydown', onMenuKeydown);
        delete group.dataset.wfTabsReady;
      });
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, []);

  return null;
}
