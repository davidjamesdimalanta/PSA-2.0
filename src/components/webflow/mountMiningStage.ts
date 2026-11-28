/**
 * mountMiningStage — Lazy WebGL orchestrator for the 3-card Mining Lifecycle row.
 *
 * Replicates Webflow's exact desktop/mobile strategy:
 *   - Desktop (`rowWidth > 760`): mounts `createTerrainRevealField` into each
 *     stage's `.mine-panorama` host with the shared desktop camera, then fires
 *     `setScrollReveal(true)` in sync across all 3 cards once every card is
 *     both ready and scrolled fully into the viewport.
 *   - Compact / Mobile (`rowWidth <= 760`): mounts `createBrandPattern`
 *     (`radial-isometric`) into `.stage-pattern` and `createMineSiteField` into
 *     `.mine-panorama` with the compact framing camera.
 *
 * Kept in its own dynamically imported module so Three.js and the heavy mine
 * site geometry JSONs are code-split out of the initial page bundle.
 */

import {
  MINING_CAMERAS,
  MINING_COMPACT_PATTERN,
  MINING_TERRAIN_REVEAL_CONFIG,
} from '../../data/webflow/homeVisualPresets';
import { mineSitePresets, productionMinePresets } from '../../studio/mineSitePresets';
import mineSiteSource from '../../visuals/webgl/config/mineSiteConfig.json';
import { parseMineSiteConfig } from '../../visuals/webgl/config/validateMineSiteConfig';
import { createBrandPattern } from '../../visuals/patterns/brand/createBrandPattern';
import { createTerrainRevealField } from '../../visuals/patterns/createTerrainRevealField';
import { createMineSiteField } from '../../visuals/webgl/core/createMineSiteField';

export interface StageSlotRefs {
  stageIndex: 0 | 1 | 2;
  card: HTMLElement;
  panorama: HTMLDivElement;
  pattern: HTMLDivElement;
  onReadyChange: (ready: boolean) => void;
}

function buildMineConfig(stageIndex: 0 | 1 | 2, camera: typeof MINING_CAMERAS.desktopTerrain) {
  const source = parseMineSiteConfig(mineSiteSource);
  const preset =
    stageIndex === 2
      ? productionMinePresets(source)['hi-fi']
      : mineSitePresets(
          stageIndex === 1 ? { ...source, trafficCount: 0, showRoutes: false } : source
        ).full;

  return {
    ...preset,
    cameraAzimuth: camera.azimuth,
    cameraElevation: camera.elevation,
    cameraZoom: camera.zoom,
  };
}

export function mountMiningRowVisuals(row: HTMLElement, slots: StageSlotRefs[]): () => void {
  let disposed = false;
  let compact = row.clientWidth <= 760;
  let generation = 0;
  let activeCleanup: (() => void) | null = null;

  const mountDesktopTerrain = async (gen: number) => {
    const cleanups: Array<() => void> = [];
    const states = new Map<
      number,
      { runtime: ReturnType<typeof createTerrainRevealField>; ready: boolean; visible: boolean }
    >();

    const syncReveal = () => {
      const shouldReveal =
        states.size === slots.length &&
        Array.from(states.values()).every((entry) => entry.ready && entry.visible);
      for (const entry of states.values()) entry.runtime.setScrollReveal(shouldReveal);
    };

    const readyPromises = slots.map(async (slot) => {
      const development = slot.stageIndex === 2 ? 'production' : slot.stageIndex === 1;
      const camera = MINING_CAMERAS.desktopTerrain;
      const config = buildMineConfig(slot.stageIndex, camera);

      slot.pattern.hidden = true;
      slot.card.dataset.mineStudy = 'terrain';
      slot.panorama.dataset.visualState = 'loading';

      const runtime = createTerrainRevealField(
        slot.panorama,
        MINING_TERRAIN_REVEAL_CONFIG,
        'pointer',
        false,
        { mine: { config, development }, view: camera, cover: true, trigger: 'scroll' }
      );

      const entry = { runtime, ready: false, visible: false };
      states.set(slot.stageIndex, entry);

      // Observe when each card occupies the full available viewport fraction.
      let io: IntersectionObserver | null = null;
      let lastRatio = -1;
      const attachObserver = () => {
        const rect = slot.card.getBoundingClientRect();
        const doc = document.documentElement;
        const targetRatio =
          Math.min(1, doc.clientWidth / Math.max(1, rect.width)) *
          Math.min(1, doc.clientHeight / Math.max(1, rect.height));
        if (Math.abs(targetRatio - lastRatio) < 1e-4) return;
        lastRatio = targetRatio;
        io?.disconnect();
        io = new IntersectionObserver(
          ([observed]) => {
            entry.visible = observed.isIntersecting && observed.intersectionRatio >= targetRatio - 0.001;
            syncReveal();
          },
          { threshold: [0, Math.max(0, targetRatio - 0.001)] }
        );
        io.observe(slot.card);
      };

      const cardResize = new ResizeObserver(attachObserver);
      cardResize.observe(slot.card);
      window.addEventListener('resize', attachObserver);
      attachObserver();

      cleanups.push(() => {
        io?.disconnect();
        cardResize.disconnect();
        window.removeEventListener('resize', attachObserver);
        runtime.dispose();
        delete slot.card.dataset.mineStudy;
      });

      await runtime.ready;
      if (disposed || gen !== generation) return;
      entry.ready = true;
      slot.panorama.dataset.visualState = 'ready';
      slot.onReadyChange(true);
      syncReveal();
    });

    activeCleanup = () => cleanups.forEach((fn) => fn());
    await Promise.allSettled(readyPromises);
    if (disposed || gen !== generation) {
      cleanups.forEach((fn) => fn());
    }
  };

  const mountCompactRadial = async (gen: number) => {
    const cleanups: Array<() => void> = [];

    const readyPromises = slots.map(async (slot) => {
      const development = slot.stageIndex === 2 ? 'production' : slot.stageIndex === 1;
      const camera = MINING_CAMERAS.compactRadial;
      const config = buildMineConfig(slot.stageIndex, camera);

      slot.pattern.hidden = false;
      delete slot.card.dataset.mineStudy;
      slot.panorama.dataset.visualState = 'loading';

      const patternRuntime = createBrandPattern(slot.pattern, MINING_COMPACT_PATTERN, false);
      const mineRuntime = createMineSiteField(
        slot.panorama,
        config,
        true,
        true,
        { target: camera.target },
        development,
        undefined,
        true
      );
      mineRuntime.setViewportCover(null);
      mineRuntime.setCameraInteraction(false);

      cleanups.push(() => {
        patternRuntime.dispose();
        mineRuntime.dispose();
      });

      const ok = await mineRuntime.prepareInitialBuild(() => !disposed && gen === generation);
      if (!ok || disposed || gen !== generation) return;
      slot.panorama.dataset.visualState = 'ready';
      slot.onReadyChange(true);
    });

    activeCleanup = () => cleanups.forEach((fn) => fn());
    await Promise.allSettled(readyPromises);
    if (disposed || gen !== generation) {
      cleanups.forEach((fn) => fn());
    }
  };

  const rebuild = () => {
    const gen = ++generation;
    activeCleanup?.();
    activeCleanup = null;
    slots.forEach((slot) => slot.onReadyChange(false));
    const mount = compact ? mountCompactRadial(gen) : mountDesktopTerrain(gen);
    mount.catch((error) => console.error('[PSA mining row]', error));
  };

  const rowResize = new ResizeObserver(() => {
    const nextCompact = row.clientWidth <= 760;
    if (nextCompact !== compact) {
      compact = nextCompact;
      rebuild();
    }
  });
  rowResize.observe(row);
  rebuild();

  return () => {
    disposed = true;
    generation++;
    rowResize.disconnect();
    activeCleanup?.();
    activeCleanup = null;
  };
}
