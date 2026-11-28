/**
 * WfMiningLifecycle — `#psa-mining` interactive 3-stage panorama accordion row.
 *
 * Matches Webflow's desktop & touch behavior 1:1:
 *   - Desktop (`> 760px`): hovering, focusing, or tapping a card expands it
 *     over 600ms (cubic ease-out) while shrinking sibling cards to fit their
 *     headings, keeping `--mine-panorama-left` locked each frame so the 3D
 *     terrain stays spatially anchored across all 3 windows.
 *   - Expanding reveals `.stage-description` and morphs `.stage-action` into
 *     the solid PSA Blue pill (`Exploration ->`).
 *   - WebGL mine visuals load lazily via dynamic `import('./mountMiningStage')`
 *     only when this `client:visible` island enters the scroll pre-load zone.
 */

import { useEffect, useRef, useState } from 'react';
import { MINING_LIFECYCLE_CONTENT } from '../../data/webflow/homeContent';

function ExpandIcon24() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={{ display: 'block' }}>
      <path strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" stroke="currentColor" d="M5 13V19H11M13 5H19V11" />
    </svg>
  );
}

function ArrowRight24() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 26 26" width="26" height="26" aria-hidden="true" style={{ display: 'block' }}>
      <path strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" stroke="currentColor" d="M13.3061 19.6934L19.9998 12.9997L13.3061 6.30601M19.9998 12.9997H6" />
    </svg>
  );
}

export default function WfMiningLifecycle() {
  const rowRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([null, null, null]);
  const panoramaRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const patternRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const [readyFlags, setReadyFlags] = useState<[boolean, boolean, boolean]>([false, false, false]);

  // 1. Interactive desktop flex-basis accordion + anchored panorama alignment.
  useEffect(() => {
    const row = rowRef.current;
    const cards = cardRefs.current.filter((el): el is HTMLElement => el !== null);
    if (!row || cards.length !== 3) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeIndex: number | null = null;
    let tweenRaf = 0;
    let alignRaf = 0;
    let minWidths: number[] = [230, 230, 230];
    let disposed = false;

    const syncMeasuredOffsets = () => {
      alignRaf = 0;
      const rowLeft = row.getBoundingClientRect().left;
      const offsets = cards.map((card) => card.getBoundingClientRect().left - rowLeft);
      cards.forEach((card, idx) => {
        card.style.setProperty('--mine-panorama-left', `${-offsets[idx] - 1}px`);
      });
    };

    const applyLayout = (immediate = false) => {
      const compact = row.dataset.compact === 'true';
      row.dataset.expanded = String(activeIndex !== null);

      const style = getComputedStyle(row);
      const gap = parseFloat(style.columnGap) || 0;
      const padLeft = parseFloat(style.paddingLeft) || 0;
      const padRight = parseFloat(style.paddingRight) || 0;
      const available = Math.max(0, row.clientWidth - padLeft - padRight - gap * (cards.length - 1));

      const targets = cards.map((_, idx) =>
        activeIndex === null
          ? available / cards.length
          : idx === activeIndex
            ? 0
            : Math.min(minWidths[idx] || 230, available * 0.27)
      );
      if (activeIndex !== null) {
        targets[activeIndex] = Math.max(
          0,
          available - targets.reduce((sum, width) => sum + width, 0)
        );
      }

      cancelAnimationFrame(tweenRaf);
      tweenRaf = 0;

      cards.forEach((card, idx) => {
        card.dataset.expanded = String(idx === activeIndex);
        card.style.flexGrow = '0';
        card.style.flexShrink = compact ? '1' : '0';
      });

      const paintWidths = (widths: number[]) => {
        cards.forEach((card, idx) => {
          card.style.flexBasis = compact ? 'auto' : `${widths[idx]}px`;
        });
        if (!compact) {
          let cursor = padLeft;
          cards.forEach((card, idx) => {
            card.style.setProperty('--mine-panorama-left', `${-cursor - 1}px`);
            cursor += widths[idx] + gap;
          });
        }
      };

      if (compact || immediate || reducedMotion.matches) {
        paintWidths(targets);
      } else {
        const starts = cards.map((card) => card.getBoundingClientRect().width);
        const startSum = starts.reduce((sum, width) => sum + width, 0);
        if (startSum > 0) {
          starts.forEach((width, idx) => {
            starts[idx] = (width * available) / startSum;
          });
        }

        let startedAt: number | undefined;
        const step = (now: number) => {
          if (startedAt === undefined) startedAt = now;
          const progress = Math.min(1, (now - startedAt) / 600);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = targets.map((target, idx) => starts[idx] + (target - starts[idx]) * eased);
          current[current.length - 1] =
            available - current.slice(0, -1).reduce((sum, width) => sum + width, 0);
          paintWidths(current);
          tweenRaf = progress < 1 ? requestAnimationFrame(step) : 0;
        };
        tweenRaf = requestAnimationFrame(step);
      }

      if (!alignRaf) alignRaf = requestAnimationFrame(syncMeasuredOffsets);
    };

    const measureRow = () => {
      const width = row.clientWidth;
      row.dataset.compact = String(width <= 760);
      minWidths = cards.map((card) => {
        const title = card.querySelector('h3');
        return title ? Math.ceil(title.getBoundingClientRect().width) + 48 : 230;
      });
      row.style.setProperty('--mine-panorama-width', `${width}px`);
      applyLayout(true);
    };

    const setActive = (next: number | null) => {
      activeIndex = next;
      applyLayout(false);
    };

    const cleanups: Array<() => void> = [];
    cards.forEach((card, idx) => {
      let touchPending = false;
      const onEnter = (event: PointerEvent) => {
        if (event.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches) {
          setActive(idx);
        }
      };
      const onDown = (event: PointerEvent) => {
        if (event.pointerType === 'touch') touchPending = activeIndex !== idx;
      };
      const onClick = (event: MouseEvent) => {
        if (touchPending) {
          event.preventDefault();
          touchPending = false;
          setActive(idx);
        }
      };
      card.addEventListener('pointerenter', onEnter);
      card.addEventListener('pointerdown', onDown, { passive: true });
      card.addEventListener('click', onClick);
      cleanups.push(() => {
        card.removeEventListener('pointerenter', onEnter);
        card.removeEventListener('pointerdown', onDown);
        card.removeEventListener('click', onClick);
      });
    });

    const onLeave = () => setActive(null);
    const onFocusIn = (event: FocusEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('[data-psa-stage]');
      if (card) setActive(cards.indexOf(card));
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!row.contains(event.relatedTarget as Node | null)) setActive(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setActive(null);
      }
    };
    const onMotionChange = () => applyLayout(true);

    row.addEventListener('pointerleave', onLeave);
    row.addEventListener('focusin', onFocusIn);
    row.addEventListener('focusout', onFocusOut);
    row.addEventListener('keydown', onKeyDown);
    reducedMotion.addEventListener('change', onMotionChange);

    const ro = new ResizeObserver(measureRow);
    ro.observe(row);
    measureRow();
    document.fonts?.ready.then(() => {
      if (!disposed) measureRow();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(tweenRaf);
      cancelAnimationFrame(alignRaf);
      ro.disconnect();
      cleanups.forEach((fn) => fn());
      row.removeEventListener('pointerleave', onLeave);
      row.removeEventListener('focusin', onFocusIn);
      row.removeEventListener('focusout', onFocusOut);
      row.removeEventListener('keydown', onKeyDown);
      reducedMotion.removeEventListener('change', onMotionChange);
    };
  }, []);

  // 2. Dynamically load and mount the 3D mine WebGL scenes once hydrated.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const slots = MINING_LIFECYCLE_CONTENT.stages.flatMap((stage) => {
      const card = cardRefs.current[stage.index];
      const panorama = panoramaRefs.current[stage.index];
      const pattern = patternRefs.current[stage.index];
      if (!card || !panorama || !pattern) return [];
      return [
        {
          stageIndex: stage.index,
          card,
          panorama,
          pattern,
          onReadyChange: (isReady: boolean) => {
            setReadyFlags((prev) => {
              if (prev[stage.index] === isReady) return prev;
              const next: [boolean, boolean, boolean] = [...prev];
              next[stage.index] = isReady;
              return next;
            });
          },
        },
      ];
    });

    if (slots.length !== 3) return;

    let cancelled = false;
    let disposeVisuals: (() => void) | undefined;

    import('./mountMiningStage')
      .then(({ mountMiningRowVisuals }) => {
        if (cancelled) return;
        disposeVisuals = mountMiningRowVisuals(row, slots);
      })
      .catch((error) => console.error('[PSA mining visuals]', error));

    return () => {
      cancelled = true;
      disposeVisuals?.();
    };
  }, []);

  return (
    <section id="psa-mining" className="visual-section">
      <div className="visual-rail">
        <div className="stage-heading-row">
          <h2 className="split-title">{MINING_LIFECYCLE_CONTENT.title}</h2>
          <div className="split-column">
            <p className="visual-body">{MINING_LIFECYCLE_CONTENT.body}</p>
          </div>
        </div>

        <div
          id="psa-stage-row"
          ref={rowRef}
          data-psa-mining-row="true"
          data-compact="false"
          data-expanded="false"
          className="stage-grid"
        >
          {MINING_LIFECYCLE_CONTENT.stages.map((stage) => (
            <article
              key={stage.index}
              ref={(node) => {
                cardRefs.current[stage.index] = node;
              }}
              data-psa-stage={stage.index}
              data-expanded="false"
              className="stage-card pattern-section"
            >
              <img
                src={stage.fallbackImage}
                alt=""
                width="1168"
                height="740"
                loading="lazy"
                decoding="async"
                className="stage-fallback"
                style={{ visibility: readyFlags[stage.index] ? 'hidden' : 'visible' }}
              />

              <div
                id={`psa-stage-pattern-${stage.index}`}
                ref={(node) => {
                  patternRefs.current[stage.index] = node;
                }}
                aria-hidden="true"
                data-psa-visual="mining"
                className="stage-pattern"
                hidden
              />

              <div
                id={`psa-mine-${stage.index}`}
                ref={(node) => {
                  panoramaRefs.current[stage.index] = node;
                }}
                aria-hidden="true"
                data-stage-index={stage.index}
                data-psa-visual="mine"
                className="mine-panorama"
              />

              <div aria-hidden="true" className="stage-wash" />

              <h3 className="stage-title">
                {stage.titleLines.map((line, lineIdx) => (
                  <span key={line}>
                    {lineIdx > 0 && <br />}
                    {line}
                  </span>
                ))}
              </h3>

              <p className="stage-description">{stage.description}</p>

              <a aria-label={stage.ariaLabel} href={stage.href} className="stage-action">
                <span className="stage-action-text">{stage.actionText}</span>
                <span aria-hidden="true" className="stage-expand-icon">
                  <ExpandIcon24 />
                </span>
                <span aria-hidden="true" className="stage-arrow-icon">
                  <ArrowRight24 />
                </span>
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
