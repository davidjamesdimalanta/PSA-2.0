/**
 * WfStageshowHydrator — Single-root portal hydrator for PSA interactive product stageshows.
 *
 * Scans the page for `[data-wf-stageshow]` mount markers rendered inside `.showcase-product-shot`
 * or standalone slots, lazily imports the required stageshow component (`ProductFeatureStageshow`,
 * `ExplorationShowcase`, or `ExplorationStageshow`), and renders all instances via React portals
 * under one shared React root instead of Webflow's per-slot Shadow DOM federation bundles.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Scene as ExplorationScene } from '../../stageshow/ExplorationStageshow';

const ProductFeatureStageshow = lazy(() =>
  import('../../stageshow/ProductFeatureStageshow').then((m) => ({ default: m.ProductFeatureStageshow })),
);
const ExplorationShowcase = lazy(() =>
  import('../../stageshow/ExplorationShowcase').then((m) => ({ default: m.ExplorationShowcase })),
);
const ExplorationStageshow = lazy(() =>
  import('../../stageshow/ExplorationStageshow').then((m) => ({ default: m.ExplorationStageshow })),
);

interface MountSlot {
  id: string;
  kind: 'feature' | 'exploration-showcase' | 'exploration-stageshow';
  scene: string;
  container: HTMLElement;
}

export default function WfStageshowHydrator() {
  const [slots, setSlots] = useState<MountSlot[]>([]);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-wf-stageshow]'));
    const discovered: MountSlot[] = nodes.map((container, idx) => {
      const kindAttr = container.getAttribute('data-wf-stageshow') || 'feature';
      const kind =
        kindAttr === 'exploration-showcase' || kindAttr === 'exploration-stageshow' ? kindAttr : 'feature';
      const scene = container.getAttribute('data-wf-scene') || '';
      return {
        id: `wf-stage-${idx}-${kind}-${scene}`,
        kind,
        scene,
        container,
      };
    });
    setSlots(discovered);
  }, []);

  if (!slots.length) return null;

  return (
    <Suspense fallback={null}>
      {slots.map((slot) => {
        const content =
          slot.kind === 'exploration-showcase' ? (
            <ExplorationShowcase />
          ) : slot.kind === 'exploration-stageshow' ? (
            <ExplorationStageshow scene={(slot.scene || 'expenditure') as ExplorationScene} />
          ) : (
            <ProductFeatureStageshow scene={slot.scene} />
          );
        return createPortal(content, slot.container, slot.id);
      })}
    </Suspense>
  );
}
