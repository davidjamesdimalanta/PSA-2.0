/**
 * WfCloudHero — Lazy Three.js particle-cloud hero portal for `/about-us/psa-cloud`.
 *
 * Mounts the exact `CloudHero` (`CloudCardField`) scene into `#psa-cloud-visual`
 * while keeping initial HTML paint instant and disposing GPU resources on unmount.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const CloudHero = lazy(() =>
  import('../../cloud-hero/CloudHero').then((m) => ({ default: m.CloudHero })),
);

export default function WfCloudHero() {
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const target = document.getElementById('psa-cloud-visual');
    if (target) setHost(target);
  }, []);

  if (!host) return null;

  return <Suspense fallback={null}>{createPortal(<CloudHero />, host)}</Suspense>;
}
