/**
 * WfHeroLottie — Progressive-enhancement player for Product Hero Isometric Lottie frames.
 *
 * Preserves instant LCP by showing the static SVG/PNG poster first, then lazily imports
 * `lottie-web/build/player/lottie_svg` after first paint, fetches the self-hosted JSON
 * animation, cross-fades cleanly via `data-lottie-ready="true"`, and pauses automatically
 * when scrolled offscreen or when `prefers-reduced-motion: reduce` is active.
 */

import { useEffect } from 'react';
import type { AnimationItem } from 'lottie-web';

export default function WfHeroLottie() {
  useEffect(() => {
    const hosts = Array.from(document.querySelectorAll<HTMLElement>('[data-psa-lottie]')).filter(
      (el) => Boolean(el.getAttribute('data-psa-lottie')?.trim()),
    );
    if (!hosts.length) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    let cancelled = false;
    const animations: AnimationItem[] = [];
    const observers: IntersectionObserver[] = [];

    const mountAll = async () => {
      try {
        const mod = await import('lottie-web/build/player/lottie_svg');
        const lottie = mod.default ?? mod;
        if (cancelled || !lottie?.loadAnimation) return;

        for (const host of hosts) {
          const src = host.getAttribute('data-psa-lottie')?.trim();
          const stage = host.querySelector<HTMLElement>('.hero-lottie-stage') ?? host;
          if (!src || host.dataset.lottieBound) continue;
          host.dataset.lottieBound = 'true';

          try {
            const response = await fetch(src);
            if (!response.ok || cancelled) continue;
            const animationData = await response.json();
            if (cancelled) continue;

            const anim = lottie.loadAnimation({
              container: stage,
              renderer: 'svg',
              loop: true,
              autoplay: true,
              animationData,
              rendererSettings: {
                preserveAspectRatio: 'xMidYMid meet',
                progressiveLoad: true,
              },
            });

            const markReady = () => {
              if (!cancelled) host.setAttribute('data-lottie-ready', 'true');
            };
            anim.addEventListener('DOMLoaded', markReady);
            anim.addEventListener('data_ready', markReady);
            // Fallback in case DOMLoaded fired synchronously during loadAnimation.
            window.requestAnimationFrame(markReady);

            const io = new IntersectionObserver(
              ([entry]) => {
                if (reduced.matches) {
                  anim.pause();
                  return;
                }
                if (entry.isIntersecting) anim.play();
                else anim.pause();
              },
              { threshold: 0.05 },
            );
            io.observe(host);

            animations.push(anim);
            observers.push(io);
          } catch {
            // Keep the static SVG/PNG poster visible on any fetch or decode failure.
          }
        }
      } catch {
        // Poster remains visible if player import fails.
      }
    };

    const onMotionChange = () => {
      for (const anim of animations) {
        if (reduced.matches) anim.pause();
        else anim.play();
      }
    };
    reduced.addEventListener('change', onMotionChange);

    // Defer Lottie hydration until after initial paint so hero poster paints at full speed.
    const rafId = window.requestAnimationFrame(() => {
      void mountAll();
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      reduced.removeEventListener('change', onMotionChange);
      for (const io of observers) io.disconnect();
      for (const anim of animations) anim.destroy();
      for (const host of hosts) {
        delete host.dataset.lottieBound;
        host.removeAttribute('data-lottie-ready');
      }
    };
  }, []);

  return null;
}
