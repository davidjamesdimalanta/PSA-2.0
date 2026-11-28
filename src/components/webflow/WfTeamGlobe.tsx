/**
 * WfTeamGlobe — Reuses our existing Three.js `createGlobalSupport` engine inside
 * `/about-us/our-team`'s `#psa-support-globe` container, hiding the sibling `.globe-fallback`
 * image once WebGL renders and restoring it cleanly on context loss.
 */

import { useEffect } from 'react';
import { GLOBAL_SUPPORT_CONFIG } from '../../data/webflow/homeVisualPresets';

export default function WfTeamGlobe() {
  useEffect(() => {
    const host = document.getElementById('psa-support-globe') as HTMLDivElement | null;
    if (!host) return;

    const fallback = host.parentElement?.querySelector<HTMLElement>('.globe-fallback') ?? null;
    const controller = new AbortController();
    let disposeGlobe: (() => void) | undefined;
    let canvas: HTMLCanvasElement | null = null;

    const showFallback = (visible: boolean) => {
      if (fallback) fallback.style.opacity = visible ? '' : '0';
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      showFallback(true);
    };

    import('../../visuals/global-support/createGlobalSupport')
      .then(({ createGlobalSupport }) =>
        createGlobalSupport(host, GLOBAL_SUPPORT_CONFIG, false, controller.signal),
      )
      .then((runtime) => {
        if (!runtime || controller.signal.aborted || !host.isConnected) {
          runtime?.dispose();
          return;
        }
        disposeGlobe = () => runtime.dispose();
        host.dataset.visualState = 'ready';
        canvas = host.querySelector('canvas');
        canvas?.addEventListener('webglcontextlost', handleContextLost);
        showFallback(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          host.dataset.visualState = 'failed';
          showFallback(true);
        }
      });

    return () => {
      controller.abort();
      canvas?.removeEventListener('webglcontextlost', handleContextLost);
      disposeGlobe?.();
      showFallback(true);
    };
  }, []);

  return null;
}
