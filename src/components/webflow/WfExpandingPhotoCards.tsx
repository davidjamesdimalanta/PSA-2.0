/**
 * WfExpandingPhotoCards — Single-active-card photo expansion controller for `/about-us/our-team`.
 *
 * Preserves 1:1 Webflow interaction parity on `[data-expanding-cards="photo"]`:
 * - Mouse hover expands a card on fine-pointer devices; leaving restores pinned/keyboard card.
 * - Click pins/unpins a card; keyboard focus expands; Escape clears all active cards.
 * - ResizeObserver computes `--experience-grid-left`, `--experience-middle-left`, and
 *   `--experience-description-height` so shared background artwork aligns across cards.
 */

import { useEffect } from 'react';

export default function WfExpandingPhotoCards() {
  useEffect(() => {
    const mouseHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-expanding-cards="photo"]'));
    const cleanups: Array<() => void> = [];

    rows.forEach((row, rowIndex) => {
      if (row.dataset.expansionReady) return;
      const cards = Array.from(row.querySelectorAll<HTMLElement>('[data-experience-card]'));
      const controls = cards.map((card) => card.querySelector<HTMLElement>('[data-experience-control]'));
      const descriptions = cards.map((card) => card.querySelector<HTMLElement>('[data-experience-description]'));
      if (!cards.length || controls.some((c) => !c) || descriptions.some((d) => !d)) return;

      let active: number | null = null;
      let keyboard: number | null = null;
      let pinned: number | null = null;
      let hoverDismissed = false;

      const show = (index: number | null) => {
        active = index;
        cards.forEach((card, cardIndex) => {
          const expanded = cardIndex === active;
          card.dataset.expanded = String(expanded);
          controls[cardIndex]!.setAttribute('aria-expanded', String(expanded));
          descriptions[cardIndex]!.setAttribute('aria-hidden', String(!expanded));
        });
      };

      const elementCleanups: Array<() => void> = [];
      cards.forEach((card, index) => {
        card.removeAttribute('tabindex');
        const control = controls[index]!;
        const description = descriptions[index]!;
        description.id ||= `experience-${rowIndex + 1}-description-${index + 1}`;
        control.setAttribute('aria-controls', description.id);

        if (control.tagName !== 'BUTTON') {
          control.setAttribute('role', 'button');
          control.tabIndex = 0;
          const onKey = (event: KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            control.click();
          };
          control.addEventListener('keydown', onKey);
          elementCleanups.push(() => control.removeEventListener('keydown', onKey));
        }

        const onPointerEnter = (event: PointerEvent) => {
          if (event.pointerType === 'mouse' && mouseHover.matches && !hoverDismissed) show(index);
        };
        const onFocus = () => {
          if (!control.matches(':focus-visible')) return;
          keyboard = index;
          show(index);
        };
        const onClick = (event: MouseEvent) => {
          event.preventDefault();
          pinned = pinned === index ? null : index;
          show(pinned);
        };

        card.addEventListener('pointerenter', onPointerEnter);
        control.addEventListener('focus', onFocus);
        control.addEventListener('click', onClick);
        elementCleanups.push(() => {
          card.removeEventListener('pointerenter', onPointerEnter);
          control.removeEventListener('focus', onFocus);
          control.removeEventListener('click', onClick);
        });
      });

      const onPointerLeave = () => {
        hoverDismissed = false;
        show(keyboard ?? pinned);
      };
      const onFocusOut = (event: FocusEvent) => {
        if (event.relatedTarget instanceof Node && row.contains(event.relatedTarget)) return;
        keyboard = null;
        show(pinned);
      };
      const onEscape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || active === null || !row.isConnected) return;
        hoverDismissed = true;
        keyboard = null;
        pinned = null;
        show(null);
      };

      row.addEventListener('pointerleave', onPointerLeave);
      row.addEventListener('focusout', onFocusOut);
      document.addEventListener('keydown', onEscape);

      const measuredWidths = new Map<Element, number>();
      const syncLayers = () => {
        if (measuredWidths.size < cards.length + 1) return;
        const width = measuredWidths.get(row) ?? 0;
        const sumCards = cards.reduce((sum, card) => sum + (measuredWidths.get(card) ?? 0), 0);
        const gap = cards.length > 1 ? Math.max(0, width - sumCards) / (cards.length - 1) : 0;
        let offset = 0;
        for (const card of cards) {
          card.style.setProperty('--experience-grid-left', `${(width - 1440) / 2 - offset}px`);
          card.style.setProperty('--experience-middle-left', `${width / 2 - offset - 336}px`);
          offset += (measuredWidths.get(card) ?? 0) + gap;
        }
      };

      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.target.hasAttribute('data-experience-description')) {
            const card = entry.target.closest<HTMLElement>('[data-experience-card]');
            card?.style.setProperty('--experience-description-height', `${entry.contentRect.height}px`);
          } else {
            measuredWidths.set(entry.target, entry.contentRect.width);
          }
        }
        syncLayers();
      });

      for (const el of [row, ...cards, ...(descriptions as HTMLElement[])]) observer.observe(el);
      show(null);
      row.dataset.expansionReady = 'true';

      cleanups.push(() => {
        observer.disconnect();
        row.removeEventListener('pointerleave', onPointerLeave);
        row.removeEventListener('focusout', onFocusOut);
        document.removeEventListener('keydown', onEscape);
        for (const fn of elementCleanups) fn();
        delete row.dataset.expansionReady;
      });
    });

    return () => {
      for (const fn of cleanups) fn();
    };
  }, []);

  return null;
}
