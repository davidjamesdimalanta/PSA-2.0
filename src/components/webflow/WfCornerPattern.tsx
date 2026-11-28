/**
 * WfCornerPattern — Lazy-mounted WebGL corner isometric grid & blue-to-orange
 * radial glow for `#psa-pronto`.
 *
 * Uses dynamic `import()` inside a `client:visible` React island so Three.js
 * never enters the initial above-the-fold payload.
 */

import { useEffect, useRef } from 'react';
import { PRONTO_CORNER_PATTERN } from '../../data/webflow/homeVisualPresets';

export default function WfCornerPattern() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let disposePattern: (() => void) | undefined;

    import('../../visuals/patterns/brand/createBrandPattern')
      .then(({ createBrandPattern }) => {
        if (disposed || !host.isConnected) return;
        const runtime = createBrandPattern(host, PRONTO_CORNER_PATTERN, false);
        disposePattern = () => runtime.dispose();
        host.dataset.visualState = 'ready';
      })
      .catch((error) => {
        if (!disposed) {
          host.dataset.visualState = 'failed';
          console.error('[PSA corner pattern]', error);
        }
      });

    return () => {
      disposed = true;
      disposePattern?.();
    };
  }, []);

  return (
    <div
      id="psa-corner-field"
      ref={hostRef}
      aria-hidden="true"
      data-psa-visual="corner"
      className="visual-layer"
    />
  );
}
