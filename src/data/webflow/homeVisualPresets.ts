/**
 * PSA 2.0 Home WebGL Scene Presets
 *
 * Exact camera views, brand pattern configs, terrain-reveal settings, and
 * Global Support globe coordinates extracted 1:1 from Webflow's live
 * `psa-home-*` bundles so the native Astro/Three.js modules render identically.
 */

import type { GlobalSupportConfig } from '../../visuals/global-support/settings';
import type { BrandPatternConfig } from '../../visuals/patterns/brand/settings';
import type { PatternConfig } from '../../visuals/patterns/settings';
import type { TerrainRevealView } from '../../visuals/patterns/createTerrainRevealField';

/** Bottom-right blue-to-orange isometric corner field behind #psa-pronto. */
export const PRONTO_CORNER_PATTERN: BrandPatternConfig = {
  kind: 'brand-pattern',
  variant: 'radial-isometric-corner',
  surfaceColor: '#F8FAFC',
  primaryColor: '#0094F8',
  secondaryColor: '#F86400',
  accentColor: '#F86400',
  warmColor: '#F86400',
  density: 58,
  zoom: 1,
  speed: 0,
  intensity: 1,
  spread: 0,
  rotation: 0,
  offsetX: 0,
  offsetY: 0,
  pointSize: 2.6,
  grain: 0.035,
  grainScale: 1,
  radius: 1.35,
  softness: 0.94,
  driftSpeed: 0.35,
  gridColor: '#C7D0D6',
  gridOpacity: 0.6,
  gridSpacing: 32,
  gridWidth: 0.85,
  cursorRadius: 180,
  cursorStrength: 0,
  cursorColor: '#790000',
  textBlendMode: 'hard-light',
  textColor: '#BFFFFF',
  corner: 'bottom-right',
};

/** Compact/mobile (<= 760px) radial isometric wash behind each stage card. */
export const MINING_COMPACT_PATTERN: BrandPatternConfig = {
  kind: 'brand-pattern',
  variant: 'radial-isometric',
  surfaceColor: '#F8FAFC',
  primaryColor: '#40D4FF',
  secondaryColor: '#0054B8',
  accentColor: '#0054B8',
  warmColor: '#0054B8',
  density: 58,
  zoom: 1.18,
  speed: 0.4,
  intensity: 0.9,
  spread: 0,
  rotation: 0,
  offsetX: 28,
  offsetY: 0,
  pointSize: 2.6,
  grain: 0.13,
  grainScale: 1,
  radius: 1.18,
  softness: 0.94,
  driftSpeed: 0.6,
  gridColor: '#C7D0D6',
  gridOpacity: 0.24,
  gridSpacing: 34,
  gridWidth: 1,
  cursorRadius: 180,
  cursorStrength: 0.75,
  cursorColor: '#FFFFFF',
  textBlendMode: 'hard-light',
  textColor: '#BFFFFF',
};

/** Desktop (> 760px) terrain-reveal grid settings for the 3-card mine panorama. */
export const MINING_TERRAIN_REVEAL_CONFIG: PatternConfig = {
  kind: 'isometric-pattern',
  variant: 'terrain-reveal',
  surfaceColor: '#F8FAFC',
  lineColor: '#0094F8',
  accentColor: '#0054B8',
  density: 72,
  lineOpacity: 0.2,
  elevation: 1,
  radius: 4.7,
  speed: 1,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  reveal: 0,
};

/** Exact camera framing for desktop terrain-reveal and compact mobile mines. */
export const MINING_CAMERAS: {
  desktopTerrain: TerrainRevealView;
  compactRadial: TerrainRevealView;
} = {
  desktopTerrain: {
    azimuth: -59.19757812500001,
    elevation: 11.9571875,
    zoom: 2.5,
    target: [-19.16975229275911, 35.85559606604428, -23.23209664500339],
  },
  compactRadial: {
    azimuth: 45,
    elevation: 44,
    zoom: 1.05,
    target: [-4.364622708814439, -153, 1.3797559831137423],
  },
};

/** Live Webflow Global Support Globe config (29 markers, roll, scale=1.55). */
export const GLOBAL_SUPPORT_CONFIG: GlobalSupportConfig = {
  kind: 'global-support',
  version: 2,
  rotationSpeed: 0.035,
  longitude: -136.71538876048737,
  latitude: -133.06902234750044,
  dotSize: 4,
  markerSize: 1,
  arcOpacity: 0.65,
  showArcs: true,
  roll: 0.5951932562201344,
  scale: 1.55,
  locations: [
    { id: 'alaska', name: 'Alaska', latitude: 61, longitude: -147 },
    { id: 'northern-canada', name: 'Northern Canada', latitude: 65, longitude: -112 },
    { id: 'western-north-america', name: 'Western North America', latitude: 45, longitude: -116 },
    { id: 'gulf-region', name: 'Gulf of Mexico region', latitude: 23, longitude: -88 },
    { id: 'northern-south-america', name: 'Northern South America', latitude: 8, longitude: -66 },
    { id: 'andes', name: 'Andean South America', latitude: -27, longitude: -70 },
    { id: 'scandinavia', name: 'Scandinavia', latitude: 61, longitude: 15 },
    { id: 'central-asia', name: 'Central Asia', latitude: 56, longitude: 90 },
    { id: 'east-asia', name: 'East Asia', latitude: 43, longitude: 103 },
    { id: 'arabian-peninsula', name: 'Arabian Peninsula', latitude: 24, longitude: 46 },
    { id: 'west-africa-coast', name: 'Western Africa coast', latitude: 20, longitude: -16 },
    { id: 'west-africa-inland', name: 'Western Africa inland', latitude: 19, longitude: -7 },
    { id: 'sahel', name: 'Sahel', latitude: 17, longitude: 2 },
    { id: 'gulf-of-guinea', name: 'Gulf of Guinea', latitude: 7, longitude: -14 },
    { id: 'central-africa', name: 'Central Africa', latitude: 5, longitude: 8 },
    { id: 'congo-region', name: 'Congo region', latitude: -7, longitude: 16 },
    { id: 'east-africa', name: 'East Africa', latitude: -6, longitude: 29 },
    { id: 'southwest-africa', name: 'Southwestern Africa', latitude: -19, longitude: 19 },
    { id: 'southeast-africa', name: 'Southeastern Africa', latitude: -18, longitude: 30 },
    { id: 'southern-africa', name: 'Southern Africa', latitude: -29, longitude: 25 },
    { id: 'madagascar', name: 'Madagascar', latitude: -20, longitude: 47 },
    { id: 'western-australia', name: 'Western Australia', latitude: -28, longitude: 117 },
    { id: 'northeast-australia', name: 'Northeastern Australia', latitude: -19, longitude: 143 },
    { id: 'southeast-australia', name: 'Southeastern Australia', latitude: -32, longitude: 148 },
    { id: 'toronto', name: 'Toronto', latitude: 43.6532, longitude: -79.3832 },
    { id: 'asmara', name: 'Asmara, Eritrea', latitude: 15.3317304, longitude: 38.9300394 },
    { id: 'abidjan', name: 'Abidjan, Côte d’Ivoire', latitude: 5.3252258, longitude: -4.019603 },
    { id: 'conakry', name: 'Conakry, Guinea', latitude: 9.5090945, longitude: -13.7119312 },
    { id: 'nouakchott', name: 'Nouakchott, Mauritania', latitude: 18.0735299, longitude: -15.9582372 },
  ],
};
