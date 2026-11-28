/**
 * WfScrollingMineStage — Progressive-enhancement 3D MineSite walkthrough host.
 *
 * Portals the exact stage-specific WebGL walkthrough (`ScrollingMineSite`, `DevelopmentMineSite`,
 * or `ProductionMineSite`) into `[data-wf-mine-mount]` inside the server-rendered native chapter
 * track, and keeps Exploration's `--mine-poster-top` opening crop aligned across viewport resizes.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const ScrollingMineSite = lazy(() =>
  import('../../mine-tracks/ScrollingMineSite').then((m) => ({ default: m.ScrollingMineSite })),
);
const DevelopmentMineSite = lazy(() =>
  import('../../mine-tracks/development/DevelopmentMineSite').then((m) => ({
    default: m.DevelopmentMineSite,
  })),
);
const ProductionMineSite = lazy(() =>
  import('../../mine-tracks/production/ProductionMineSite').then((m) => ({
    default: m.ProductionMineSite,
  })),
);

export type MineStageVariant = 'exploration' | 'development' | 'production';

interface Props {
  stage: MineStageVariant;
}

export default function WfScrollingMineStage({ stage }: Props) {
  const [mountEl, setMountEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const target = document.querySelector<HTMLElement>('[data-wf-mine-mount]');
    setMountEl(target);

    // Match Studio's Exploration 105% poster crop placement before & alongside WebGL startup.
    if (stage !== 'exploration') return;
    const surrounds = Array.from(document.querySelectorAll<HTMLElement>('[data-mine-surround]'));
    const cleanups: Array<() => void> = [];
    const phone = window.matchMedia('(max-width: 479px)');

    for (const surround of surrounds) {
      const opening = surround.querySelector<HTMLElement>(
        ':scope > [data-mine-track] > .mine-opening-layout.w-variant-0797fb62-32b2-9467-6da8-4ad5f3e1c472',
      );
      const hero = opening?.querySelector<HTMLElement>(':scope > [data-mine-hero]');
      const copy = hero?.querySelector<HTMLElement>('.hero-layout');
      if (!opening || !hero || !copy) continue;

      const measure = () => {
        const artHeight = (hero.clientWidth * 1.05 * 9) / 16;
        const copyEdge = phone.matches ? copy.offsetHeight - artHeight * 0.38 : -Infinity;
        opening.style.setProperty('--mine-poster-top', `${Math.max(copyEdge, hero.clientHeight - artHeight * 0.73)}px`);
      };

      const observer = new ResizeObserver(measure);
      observer.observe(hero);
      observer.observe(copy);
      phone.addEventListener('change', measure);
      measure();

      cleanups.push(() => {
        observer.disconnect();
        phone.removeEventListener('change', measure);
      });
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [stage]);

  if (!mountEl) return null;

  const scene =
    stage === 'exploration' ? (
      <ScrollingMineSite />
    ) : stage === 'development' ? (
      <DevelopmentMineSite />
    ) : (
      <ProductionMineSite />
    );

  return <Suspense fallback={null}>{createPortal(scene, mountEl)}</Suspense>;
}
