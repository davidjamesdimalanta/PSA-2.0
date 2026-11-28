/**
 * WfSupportGlobe — Lazy-mounted interactive 3D Global Support Globe for
 * `#psa-support`.
 *
 * Displays the static fallback image immediately until WebGL initializes, then
 * hides the fallback cleanly and restores it if the WebGL context is lost.
 */

import { useEffect, useRef, useState } from 'react';
import { GLOBAL_SUPPORT_CONFIG } from '../../data/webflow/homeVisualPresets';

interface Props {
  fallbackImage: string;
}

export default function WfSupportGlobe({ fallbackImage }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const controller = new AbortController();
    let disposeGlobe: (() => void) | undefined;
    let canvas: HTMLCanvasElement | null = null;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setReady(false);
    };

    import('../../visuals/global-support/createGlobalSupport')
      .then(({ createGlobalSupport }) =>
        createGlobalSupport(host, GLOBAL_SUPPORT_CONFIG, false, controller.signal)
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
        setReady(true);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          host.dataset.visualState = 'failed';
          console.error('[PSA global support globe]', error);
        }
      });

    return () => {
      controller.abort();
      canvas?.removeEventListener('webglcontextlost', handleContextLost);
      disposeGlobe?.();
    };
  }, []);

  return (
    <div className="globe-slot">
      <img
        src={fallbackImage}
        alt=""
        width="1080"
        height="915"
        loading="lazy"
        decoding="async"
        className="globe-fallback"
        style={{ visibility: ready ? 'hidden' : 'visible' }}
      />
      <div
        id="psa-support-globe"
        ref={hostRef}
        aria-hidden="true"
        data-psa-visual="globe"
        className="globe-surface"
      />
    </div>
  );
}
