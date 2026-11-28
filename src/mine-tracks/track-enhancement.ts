export const trackEnhancement = `
.mine-track[data-mine-renderer] {
  --mine-view-height: calc(100svh - var(--mine-nav-inset, 0px));
}
.mine-track[data-mine-renderer] :is(.mine-step, #requirements, .mine-step-content[id]) {
  scroll-margin-top: var(--mine-nav-inset, 0px);
}
@media (prefers-reduced-motion: no-preference) {
  .mine-track[data-mine-renderer] .mine-canvas-stage {
    position: sticky;
    top: var(--mine-nav-inset, 0px);
    height: var(--mine-view-height);
    margin-bottom: calc(-1 * var(--mine-view-height));
    visibility: hidden;
    pointer-events: none;
  }
  .mine-track[data-mine-ready] {
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    height: calc(var(--mine-view-height) + var(--mine-opening-runway, 0px) + var(--mine-live-travel, var(--mine-travel)));
  }
  .mine-track[data-mine-ready] > :is(.mine-canvas-stage, .mine-step) {
    grid-area: 1 / 1;
    align-self: start;
    position: sticky;
    top: var(--mine-nav-inset, 0px);
    height: var(--mine-view-height);
  }
  .mine-track[data-mine-ready] > .mine-canvas-stage { visibility: visible; margin-bottom: 0; }
  /* Pin from the first scroll while clipping overlap with the preceding header. */
  .mine-track[data-mine-ready]:not([data-mine-viewport-opening]) > :is(.mine-canvas-stage, [data-mine-opening-backdrop]) {
    transform: translate3d(0, calc(-1 * var(--mine-opening-pin, 0px)), 0);
    clip-path: inset(var(--mine-opening-pin, 0px) 0 0);
  }
  .mine-track[data-mine-ready][data-mine-intro] > [data-mine-opening-backdrop] { position: sticky; top: var(--mine-nav-inset, 0px); height: var(--mine-view-height); }
  .mine-track[data-mine-ready] :is(.mine-step-image-desktop, .mine-step-image-mobile, .mine-opening-art-desktop, .mine-opening-art-mobile) { display: none; }
  .mine-track[data-mine-ready] > .mine-step { z-index: 1; visibility: hidden; pointer-events: none; }
  .mine-track[data-mine-ready] > .mine-step[data-mine-current],
  .mine-track[data-mine-ready]:is([data-mine-active="0"], [data-mine-active="1"]) > [data-mine-step="1"] { visibility: visible; }
  .mine-track[data-mine-ready] > [data-mine-step="0"] { position: relative; top: 0; height: auto; aspect-ratio: auto; display: flex; flex-direction: column; }
  .mine-track[data-mine-ready] > [data-mine-step="0"]:not([data-mine-opening-viewport]) {
    min-height: max(0px, calc(var(--mine-view-height) - var(--mine-opening-offset, 0px) - 2px));
  }
  .mine-track[data-mine-renderer][data-mine-viewport-opening] {
    --mine-view-height: max(0px, calc(100dvh - var(--mine-nav-inset, 0px)));
  }
  .mine-track[data-mine-ready][data-mine-viewport-opening] > :is([data-mine-annotations], .mine-step:not([data-mine-step="0"])) {
    margin-top: var(--mine-opening-runway);
    width: 100%;
  }
  .mine-track[data-mine-ready][data-mine-viewport-opening] > [data-mine-canvas-stage] { overflow: clip; }
  .mine-track[data-mine-ready][data-mine-viewport-opening] > [data-mine-step="0"] > [data-mine-opening-scene] { display: none; }
  .mine-track[data-mine-viewport-opening] [data-mine-hero-art]::before {
    opacity: var(--mine-opening-glow-opacity, 1);
  }
  .mine-track[data-mine-ready][data-mine-viewport-opening]:not([data-mine-live-stage]) > :is([data-mine-canvas-stage], [data-mine-annotations]) {
    visibility: hidden;
  }
  .mine-track[data-mine-ready][data-mine-viewport-opening] > [data-mine-step="0"] { visibility: visible; }
  .mine-track[data-mine-ready] > [data-mine-step="0"] > [data-mine-hero] { flex: 1 0 auto; min-height: 0; }
  .mine-track[data-mine-ready] > [data-mine-step="0"] > [data-mine-marquee] { flex: 0 0 auto; }
  .mine-track[data-mine-ready] :is([data-mine-hero], [data-mine-marquee]) { pointer-events: auto; }
  @media (min-width: 992px) and (min-height: 600px) {
    .mine-track[data-mine-ready] > [data-mine-step="0"] {
      height: auto;
      visibility: visible;
      pointer-events: auto;
    }
  }
  .mine-track[data-mine-ready] .mine-step-content {
    box-sizing: border-box;
    width: min(1200px, 100% - 32px);
    height: 100%;
    margin-inline: auto;
    padding: 0 0 32px;
    display: grid;
    grid-template: minmax(0, 1fr) auto auto / repeat(12, minmax(0, 1fr));
    column-gap: 24px;
  }
  .mine-track[data-mine-ready] [data-mine-step="1"] .mine-step-content {
    display: block;
    padding-top: 72px;
  }
  .mine-track[data-mine-ready] [data-mine-step="1"] .mine-step-content > * { max-width: 600px; }
  .mine-track[data-mine-ready] :is(.mine-step-card, .mine-step-nav) {
    grid-column: 1 / span 5;
    max-width: none;
    pointer-events: auto;
  }
  .mine-track[data-mine-ready] .mine-step-card {
    grid-row: 2;
    max-height: calc(var(--mine-view-height) - 110px);
    overflow: auto;
  }
  .mine-track[data-mine-ready] .mine-step-nav {
    --mine-step-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M5 2.5 11 8 5 13.5' fill='none' stroke='%23edf1f4' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    grid-row: 3;
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 16px;
  }
  .mine-track[data-mine-ready] .mine-step-nav > a {
    box-sizing: border-box;
    flex: none;
    position: relative;
    display: block;
    padding: 0;
    border: 0;
    background: none;
    font-size: 0;
    text-decoration: none;
    width: 16px;
    height: 32px;
  }
  .mine-track[data-mine-ready] .mine-step-nav > a[aria-current="step"] { width: 40px; }
  .mine-track[data-mine-ready] .mine-step-nav > a::before {
    content: "";
    position: absolute;
    inset: 0;
    margin: auto;
    width: 100%;
    height: 4px;
    border-radius: 2px;
    background: #b4c4cf;
  }
  .mine-track[data-mine-ready] .mine-step-nav > a[aria-current="step"]::before { background: #40d4ff; }
  .mine-track[data-mine-ready] .mine-step-nav > a:is([aria-label="Previous step"], [aria-label="Next step"]),
  .mine-track[data-mine-ready] [data-mine-step="2"] .mine-step-nav:not([data-mine-live-nav])::before,
  .mine-track[data-mine-ready] [data-mine-step="7"] .mine-step-nav:not([data-mine-live-nav])::after {
    flex: none;
    width: 40px;
    height: 40px;
    background: #303d47;
  }
  .mine-track[data-mine-ready] .mine-step-nav > a:is([aria-label="Previous step"], [aria-label="Next step"])::before {
    width: 16px;
    height: 16px;
    border-radius: 0;
    background: center / 16px no-repeat var(--mine-step-chevron);
  }
  .mine-track[data-mine-ready] .mine-step-nav > a[aria-label="Previous step"] { margin-inline-end: auto; }
  .mine-track[data-mine-ready] .mine-step-nav > a[aria-label="Previous step"]::before { transform: scaleX(-1); }
  .mine-track[data-mine-ready] .mine-step-nav > a[aria-label="Next step"] { margin-inline-start: auto; }
  .mine-track[data-mine-ready] [data-mine-step="2"] .mine-step-nav:not([data-mine-live-nav])::before,
  .mine-track[data-mine-ready] [data-mine-step="7"] .mine-step-nav:not([data-mine-live-nav])::after {
    content: "";
    background: #303d47 center / 16px no-repeat var(--mine-step-chevron);
    opacity: .45;
  }
  .mine-track[data-mine-ready] [data-mine-step="2"] .mine-step-nav:not([data-mine-live-nav])::before {
    margin-inline-end: auto;
    transform: scaleX(-1);
  }
  .mine-track[data-mine-ready] [data-mine-step="7"] .mine-step-nav:not([data-mine-live-nav])::after {
    margin-inline-start: auto;
  }
  .mine-track[data-mine-ready][data-mine-live-route] :is(.mine-step-nav:not([data-mine-live-nav]), .mine-entry-link) {
    display: none;
  }
  .mine-track[data-mine-ready] [data-mine-live-nav] {
    flex-wrap: wrap;
    align-content: center;
  }
  .mine-track[data-mine-ready] [data-mine-live-nav] > a:focus-visible {
    outline: 2px solid #0094f8;
    outline-offset: 2px;
  }
  .mine-track[data-mine-ready] [data-mine-live-card] {
    padding: 16px;
    border: 1px solid #40d4ff;
    background: #303d47;
    color: #edf1f4;
  }
  .mine-track[data-mine-ready] [data-mine-live-card] h3 { margin: 0; }
  .mine-track[data-mine-ready] [data-mine-live-card] :is(p, dl) { margin: 12px 0 0; }
  .mine-track[data-mine-ready] [data-mine-live-card] dd { margin: 0 0 8px; }
  .mine-track[data-mine-ready][data-mine-live-route]:not([data-mine-active="1"]) [data-mine-step="1"] .mine-step-content > :is(h2, p) {
    background: #303d47;
    color: #edf1f4;
    padding: 8px 12px;
  }
  @media (max-width: 767px) {
    .mine-track[data-mine-ready] .mine-step-content {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      column-gap: 12px;
      padding-bottom: 16px;
    }
    .mine-track[data-mine-ready] :is(.mine-step-card, .mine-step-nav) { grid-column: 1 / -1; }
  }
}

@media (prefers-reduced-motion: no-preference) {
  .mine-track[data-mine-native-layout][data-mine-ready] {
    display: block;
    height: auto;
  }
  .mine-track[data-mine-native-layout][data-mine-ready][data-mine-viewport-opening] > :is(.mine-canvas-stage, [data-mine-annotations]) {
    margin: 0 0 calc(-1 * var(--mine-view-height));
  }
  .mine-track[data-mine-native-layout][data-mine-ready] > .mine-step {
    position: relative;
    top: auto;
    width: 100%;
    height: auto;
    margin: 0;
    visibility: visible;
    pointer-events: none;
  }
  .mine-track[data-mine-native-layout][data-mine-ready] > .mine-step:not([data-mine-step="0"]) {
    /* The positioned track contains the rails. These boxes only set scroll distance. */
    position: static;
    margin-top: 0;
    min-height: var(--mine-view-height);
    aspect-ratio: auto;
  }
  .mine-track[data-mine-native-layout][data-mine-ready] > .mine-step:not([data-mine-step="0"], :last-child) {
    min-height: clamp(720px, var(--mine-view-height), 1100px);
  }
  .mine-track[data-mine-native-layout][data-mine-ready] [data-mine-panel-rail] {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    display: none;
  }
  .mine-track[data-mine-native-layout][data-mine-ready] > [data-mine-current] > [data-mine-panel-rail] {
    display: block;
  }
  .mine-track[data-mine-native-layout][data-mine-ready] [data-mine-panel-rail] > .mine-step-content {
    position: sticky;
    top: var(--mine-nav-inset, 0px);
    height: var(--mine-view-height);
    pointer-events: none;
  }
  .mine-track[data-mine-native-layout][data-mine-ready] [data-mine-panel-rail] > .mine-step-content > :not(.mine-step-nav) {
    opacity: var(--mine-chapter-opacity, 0);
    translate: 0 var(--mine-chapter-rise, 0px);
  }
  .mine-track[data-mine-native-layout][data-mine-ready]:not([data-mine-chapter-content-visible]) [data-mine-panel-rail] > .mine-step-content > :not(.mine-step-nav) { visibility: hidden; }
  .mine-track[data-mine-native-layout][data-mine-ready] [data-mine-panel-rail] a { pointer-events: auto; }
  .mine-track[data-mine-native-layout][data-mine-ready] > [data-mine-annotations] {
    opacity: var(--mine-annotation-opacity, 0);
  }
}
`
