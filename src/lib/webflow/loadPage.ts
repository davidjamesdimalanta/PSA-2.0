/**
 * Typed static loader for self-hosted PSA 2.0 Webflow-parity page models.
 * Uses Vite's build-time `import.meta.glob` so Astro pre-renders all 41 pages
 * statically with zero runtime data-fetching overhead.
 */

import type { WebflowPageArchetype } from '../../layouts/WebflowPageLayout.astro';
import type { MineStageVariant } from '../../components/webflow/WfScrollingMineStage';

export interface WebflowPageFeatures {
  hasSubNav: boolean;
  hasLottie: boolean;
  hasTabs: boolean;
  hasStageshows: boolean;
  hasDiagramsOrMarquee: boolean;
  hasExpandingCards: boolean;
  hasTeamGlobe: boolean;
  hasCloudHero: boolean;
  hasResourceBrowser: boolean;
  hasWebinarAction: boolean;
  hasContactForm: boolean;
  mineStage: MineStageVariant | null;
}

export interface WebflowPageRecord {
  route: string;
  slugKey: string;
  title: string;
  description: string;
  bodyClass: string;
  archetype: WebflowPageArchetype;
  features: WebflowPageFeatures;
  subnavHtml: string;
  mainHtml: string;
}

const modules = import.meta.glob<WebflowPageRecord>('../../data/webflow/pages/*.json', {
  eager: true,
  import: 'default',
});

const ALL_PAGES: WebflowPageRecord[] = Object.values(modules);
const BY_ROUTE = new Map<string, WebflowPageRecord>(ALL_PAGES.map((page) => [page.route, page]));

export function getPageByRoute(route: string): WebflowPageRecord {
  const found = BY_ROUTE.get(route);
  if (!found) throw new Error(`Missing Webflow page data for route: ${route}`);
  return found;
}

export function getPagesByPrefix(prefix: string): WebflowPageRecord[] {
  return ALL_PAGES.filter((page) => page.route.startsWith(prefix)).sort((a, b) =>
    a.route.localeCompare(b.route),
  );
}
