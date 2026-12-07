# Design tokens

## Compact token summary

- Palette: dark canvas #0a0a0f; cyan accent #00d4ff; primary text #e8eaed; secondary rgba(232,234,237,.5); muted rgba(232,234,237,.3).
- Surfaces: translucent glass rgba(14,16,22,.72); strong glass rgba(14,16,22,.8); subtle white borders and cyan focus rim.
- Typography: Inter UI; JetBrains Mono telemetry/labels; Noto Arabic/Hebrew and Material Symbols loaded in HTML.
- Radius: panel 16px; button 10px.
- Motion: 150ms fast and 300ms smooth cubic-bezier transitions.
- Layout: fullscreen globe canvas, translucent HUD/panels, 52px edge gutters and responsive panel rails.

### Exact root tokens

```css
  --bg-dark: #0a0a0f;
  --glass-bg: rgba(14, 16, 22, 0.72);
  --glass-bg-strong: rgba(14, 16, 22, 0.8);
  --glass-well: rgba(255, 255, 255, 0.05);
  --glass-well-hover: rgba(255, 255, 255, 0.09);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-border-hover: rgba(255, 255, 255, 0.18);
  --glass-border-focus: rgba(170, 232, 255, 0.55);
  --glass-focus-ring: 0 0 0 3px rgba(150, 225, 255, 0.14);
  --glass-divider: rgba(255, 255, 255, 0.08);
  --glass-blur: 22px;
  --glass-backdrop: blur(var(--glass-blur)) saturate(1.6);
  --glass-specular: inset 0 1px 0 rgba(255, 255, 255, 0.12);
  --glass-shadow: 0 10px 30px rgba(0, 0, 0, 0.42), 0 1px 3px rgba(0, 0, 0, 0.3);
  --glass-elevation: var(--glass-specular), var(--glass-shadow);
  --accent: #00d4ff;
  --scroll-thumb: rgba(0, 212, 255, 0.46);
  --scroll-track: rgba(255, 255, 255, 0.06);
  --accent-dim: rgba(0, 212, 255, 0.15);
  --accent-glow: rgba(0, 212, 255, 0.4);
  --smart-auto-color: #9defff;
  --smart-auto-border: rgba(0, 212, 255, 0.45);
  --smart-auto-bg: rgba(0, 212, 255, 0.06);
  --text-primary: #e8eaed;
  --text-secondary: rgba(232, 234, 237, 0.5);
  --text-dim: rgba(232, 234, 237, 0.3);
  --menu-bg: #12121c;
  --font-mono: 'JetBrains Mono', 'SF Mono', 'Fira Code', monospace;
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --panel-radius: 16px;
  --btn-radius: 10px;
  --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  --dock-label-color: rgba(206, 232, 239, 0.72);
  --dock-label-font-size: 0.58rem;
  --dock-label-font-weight: 500;
  --dock-label-letter-spacing: 0.13rem;
  --transition-smooth: 300ms cubic-bezier(0.4, 0, 0.2, 1);
  --panel-rail-clearance: 48px;
  --left-stack-x: calc(52px + var(--panel-rail-clearance));
  --right-rail-x: calc(52px + var(--panel-rail-clearance));
  --left-stack-top: 26vh;
  --left-stack-gap: 72px;
  --left-collapsed-width: 176px;
  --display-panel-expanded-width: 272px;
  --cockpit-radio-collapsed-width: 148px;
  --cockpit-radio-expanded-width: 320px;
  --radio-broadcast-opacity: 0.28;
  --radio-broadcast-opacity: 0.17;
```

## foundation.css

```css
/* ═══════════════════════════════════════════════
   GOD'S EYE VIEW — Dark Sci-Fi UI
   Apple meets Blade Runner
   ═══════════════════════════════════════════════ */

:root {
  --bg-dark: #0a0a0f;
  /* The HUD's one glass: a neutral dark fill the globe shows through, blurred
     and saturated so oceans, cloud and city lights read softly behind it,
     with a lit top rim and a soft shadow so it holds over bright cloud and
     black space alike. Panels, the Timeline, the Omnibar dock and its
     results, and Hosted's pills all draw from these. */
  --glass-bg: rgba(14, 16, 22, 0.72);
  /* Denser glass for lists of small type over the globe (the Omnibar's
     results). */
  --glass-bg-strong: rgba(14, 16, 22, 0.8);
  /* A well set into the glass (a field, a round button): a faint lift, no
     second blur, as the glass under it already blurs. */
  --glass-well: rgba(255, 255, 255, 0.05);
  --glass-well-hover: rgba(255, 255, 255, 0.09);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-border-hover: rgba(255, 255, 255, 0.18);
  /* Focus lights the rim, not the fill. */
  --glass-border-focus: rgba(170, 232, 255, 0.55);
  --glass-focus-ring: 0 0 0 3px rgba(150, 225, 255, 0.14);
  --glass-divider: rgba(255, 255, 255, 0.08);
  --glass-blur: 22px;
  --glass-backdrop: blur(var(--glass-blur)) saturate(1.6);
  --glass-specular: inset 0 1px 0 rgba(255, 255, 255, 0.12);
  --glass-shadow: 0 10px 30px rgba(0, 0, 0, 0.42), 0 1px 3px rgba(0, 0, 0, 0.3);
  --glass-elevation: var(--glass-specular), var(--glass-shadow);
  --accent: #00d4ff;
  /* Every scrolling surface's scrollbar (the kit's .ui-scroll). */
  --scroll-thumb: rgba(0, 212, 255, 0.46);
  --scroll-track: rgba(255, 255, 255, 0.06);
  --accent-dim: rgba(0, 212, 255, 0.15);
  --accent-glow: rgba(0, 212, 255, 0.4);
  --smart-auto-color: #9defff;
  --smart-auto-border: rgba(0, 212, 255, 0.45);
  --smart-auto-bg: rgba(0, 212, 255, 0.06);
  --text-primary: #e8eaed;
  --text-secondary: rgba(232, 234, 237, 0.5);
  --text-dim: rgba(232, 234, 237, 0.3);
  /* Opaque surface for browser-painted menus, which cannot use --glass-bg. */
  --menu-bg: #12121c;
  --font-mono: 'JetBrains Mono', 'SF Mono', 'Fira Code', monospace;
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --panel-radius: 16px;
  --btn-radius: 10px;
  --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  /* Label type shared by the command dock and the side panel titles. */
  --dock-label-color: rgba(206, 232, 239, 0.72);
  --dock-label-font-size: 0.58rem;
  --dock-label-font-weight: 500;
  --dock-label-letter-spacing: 0.13rem;
  --transition-smooth: 300ms cubic-bezier(0.4, 0, 0.2, 1);
  /* The side stacks clear the 52px edge gutter that holds the vertical HUD
     readout, plus the floating panel rail (42px) and its 6px gap. */
  --panel-rail-clearance: 48px;
  --left-stack-x: calc(52px + var(--panel-rail-clearance));
  --right-rail-x: calc(52px + var(--panel-rail-clearance));
  --left-stack-top: 26vh;
  --left-stack-gap: 72px;
  --left-collapsed-width: 176px;
  --display-panel-expanded-width: 272px;
  --cockpit-radio-collapsed-width: 148px;
  --cockpit-radio-expanded-width: 320px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

/* Keyboard focus is an app-wide state and must survive selected/active button
   skins. Individual controls can choose an inset/outset offset, but no local
   `outline: none` rule may erase the ring. */
:where(
  button,
  a[href],
  input,
  select,
  textarea,
  summary,
  [tabindex],
  [role='button'],
  [role='checkbox'],
  [role='combobox'],
  [role='link'],
  [role='listbox'],
  [role='menuitem'],
  [role='menuitemcheckbox'],
  [role='menuitemradio'],
  [role='option'],
  [role='radio'],
  [role='searchbox'],
  [role='slider'],
  [role='spinbutton'],
  [role='switch'],
  [role='tab'],
  [role='textbox'],
  [role='treeitem']
):focus-visible {
  outline: 2px solid var(--text-primary) !important;
  outline-offset: 2px;
}

/* Native `<select>` popups are painted by the browser, not by this sheet: the
   closed control inherits its panel skin, but the option list falls back to the
   platform's light palette unless the control declares a scheme. Declare it on
   the controls rather than on :root so the app keeps its own hand-tuned
   scrollbar and input skins, and set the option colors explicitly because the
   popup surface is not themed on every platform. */
select {
  color-scheme: dark;
}

select option,
select optgroup {
  background-color: var(--menu-bg);
  color: var(--text-primary);
}

select option:disabled {
  color: var(--text-dim);
}

html,
body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg-dark);
  font-family: var(--font-sans);
  color: var(--text-primary);
  -webkit-font-smoothing: antialiased;
}

/* ── Cesium Container ─────────────────────────── */
#cesiumContainer {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
}

/* Unified world-overlay host: detection uses one host-owned blend surface
   beneath the shared text/card canvas; both share one frame path. The root
   holds ONLY the card canvas — it is a stacking context (z-index below), and
   a canvas that blends against the scene cannot live inside one. */
#world-overlay-root {
  position: absolute;
  inset: 0;
  z-index: 6;
  overflow: hidden;
  pointer-events: none;
}

#world-overlay-detection-surface,
#world-overlay-canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

/* Scope mask — the explicit circular viewport treatment (see
   src/scopeMask.js for the emergent-artifact history). z2 keeps it above
   the WebGL scene but under the z5 detection surface, preserving the old
   compositing order where detection's blend rode the masked scene. */
#scope-mask {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  /* z1 like the celestial ring; the ring is appended LATER so DOM order
     keeps it ABOVE the mask — matching the old stacking, where the DOM
     ring rode above the in-scene scope artifact. Detection (z5) and the
     overlay root (z6) stay above both. */
  z-index: 1;
  pointer-events: none;
}

/* The detection surface is host-owned but parented into #cesiumContainer
   (position:absolute, z-index:auto — NOT a stacking context) so its
   `mix-blend-mode: screen` composites against the WebGL scene. z5 keeps it
   under the z6 root that carries the shared card canvas; do not move this
   surface inside #world-overlay-root, which would isolate the blend. */
#world-overlay-detection-surface {
  z-index: 5;
}

/* Canvas cards retain their spatial renderer; this parallel focusable list
   exposes only the currently painted actionable targets to assistive tech. */
.world-overlay-accessibility {
  position: fixed;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* ── Source-backed cockpit weather ─────────────
   Low-resolution GPU cloud pass composited only inside the cockpit keyhole. */
#cockpit-cloud-effects {
  position: fixed;
  inset: 0;
  z-index: 7;
  display: none;
  width: 100vw;
  height: 100vh;
  opacity: 0;
  pointer-events: none;
  clip-path: circle(min(40vw, 52vh) at 50% 50%);
  filter: blur(0.7px) saturate(0.72) contrast(1.08);
  transform: translateZ(0);
  transition: opacity 900ms ease;
}

body.cockpit-mode #cockpit-cloud-effects.active {
  display: block;
  opacity: 0.86;
}

/* ── Full-globe celestial keyhole ring ─────── */
.celestial-ring-overlay {
  position: absolute;
  inset: 0;
  /* Above the z1 scope mask regardless of DOM order (the ring is built by
     StyleManager before the scope installs) — the ring always rode above
     the scope treatment. Detection (z5) and the overlay root (z6) stay on
     top of both. */
  z-index: 2;
  overflow: hidden;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 300ms ease,
    visibility 300ms ease;
}

.celestial-ring-overlay.visible {
  opacity: 1;
  visibility: visible;
}

.celestial-ring-overlay.disabled {
  display: none;
}

.celestial-ring-canvas {
  position: absolute;
  inset: 0;
  display: block;
  transform-origin: 50% 50%;
  will-change: transform, opacity;
}

.celestial-ring-outline {
  position: absolute;
  box-sizing: border-box;
  border: 0.8px solid rgba(151, 218, 232, 0.095);
  border-radius: 50%;
  will-change: width, height;
}

.celestial-marker {
  position: absolute;
  z-index: 2;
  transform: translate(-50%, -50%);
  font-family: 'Material Symbols Outlined';
  font-size: 20px;
  font-weight: 400;
  font-style: normal;
  line-height: 1;
  font-variation-settings:
    'FILL' 0,
    'wght' 400,
    'GRAD' 0,
    'opsz' 20;
  transition: opacity 120ms linear;
  user-select: none;
}

.celestial-sun {
  color: rgba(231, 194, 72, 0.92);
  text-shadow:
    0 0 7px rgba(231, 194, 72, 0.72),
    0 0 18px rgba(231, 194, 72, 0.3);
}

.celestial-moon {
  color: rgba(55, 211, 239, 0.84);
  text-shadow:
    0 0 7px rgba(55, 211, 239, 0.65),
    0 0 17px rgba(55, 211, 239, 0.25);
}

#celestial-toggle:disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

/* Hide Cesium default UI elements */
.cesium-viewer-toolbar,
.cesium-viewer-bottom,
.cesium-viewer-fullscreenContainer,
.cesium-viewer-geocoderContainer,
.cesium-viewer-selectionIndicatorContainer,
.cesium-viewer-infoBoxContainer {
  display: none !important;
}

/* Data-source attribution (Google Maps / 3D Tiles, etc.).
   Required by the Google Maps Platform Terms of Service — keep it visible.
   Styled to be unobtrusive but legible against the dark UI. */
#cesium-credits {
  position: fixed;
  /* Bottom-LEFT corner, mirrored from the GEV mic pill (right:36/bottom:36) so the two bottom
     corners are symmetric; sits below the coordinate HUD (.hud-bottom-left, bottom:180). Was
     dead-center at the bottom, tucked under the LOCATIONS/STYLE panels. Must stay visible (Google
     /Cesium attribution ToS). */
  bottom: 36px;
  left: 36px;
  z-index: 90;
  max-width: 90vw;
  /* Keep the Google logo + "Data attribution" link on ONE line — they were wrapping to a second
     row (looked like it was falling over). nowrap + a roomy max-width holds them inline. */
  white-space: nowrap;
  pointer-events: auto;
  font-family: var(--font-mono);
  font-size: 10px;
  color: rgba(232, 234, 237, 0.55);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9);
}
#cesium-credits .cesium-credit-logoContainer,
#cesium-credits .cesium-credit-textContainer,
#cesium-credits .cesium-credit-expand-link {
  display: inline-block;
  vertical-align: middle;
}
#cesium-credits a,
#cesium-credits .cesium-credit-expand-link {
  color: rgba(232, 234, 237, 0.7);
}

/* The application's unified attribution line (src/ui/creditsView.js), shared
   by every renderer (Cesium and WorldFX). Quiet, predictable single-line width
   with unmodified provider marks, ellipsized supplier tail + hover popover,
   and a bottom-left split "Map & Data Sources" drawer. */
#gev-credits {
  position: fixed;
  bottom: 36px;
  left: 36px;
  z-index: 90;
  display: inline-flex;
  align-items: center;
  max-width: 90vw;
  white-space: nowrap;
  pointer-events: none;
  font-family:
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
  font-size: 10px;
  font-weight: 400;
  line-height: 1.35;
  letter-spacing: 0.01em;
  color: rgba(235, 238, 242, 0.64);
  text-shadow:
    0 1px 2px rgba(0, 0, 0, 0.94),
    0 0 6px rgba(0, 0, 0, 0.72);
  background: transparent;
  border: 0;
  border-radius: 0;
  padding: 0;
}
#gev-credits .gev-credits-line {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  white-space: nowrap;
}
#gev-credits a,
#gev-credits .gev-credits-expand {
  pointer-events: auto;
  color: rgba(235, 238, 242, 0.72);
  text-decoration: none;
  border-bottom: 1px solid rgba(235, 238, 242, 0.28);
  transition:
    color 120ms ease,
    border-color 120ms ease;
}
#gev-credits a:hover,
#gev-credits .gev-credits-expand:hover,
#gev-credits .gev-credits-expand[aria-expanded='true'] {
  color: #ffffff;
  border-bottom-color: rgba(255, 255, 255, 0.7);
}
#gev-credits .gev-credit {
  flex-shrink: 0;
}
#gev-credits .gev-credit--pinned {
  color: rgba(235, 238, 242, 0.72);
}
/* On phones a long linked credit (Sentinel-2's) shrinks to an ellipsis; its
   title holds the full text. Logos and short marks keep their width. */
@media (max-width: 767px) {
  #gev-credits a.gev-credit:not(:has(.gev-credit-logo)) {
    flex-shrink: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
/* Provider logos (e.g. Google Maps) stay unmodified, full opacity, with 10px clear space. */
#gev-credits .gev-credit-logo {
  height: 16px;
  width: auto;
  opacity: 1;
  filter: none;
  vertical-align: -3px;
  margin-inline-end: 10px;
}
#gev-credits .gev-credits-suppliers {
  display: inline-block;
  min-width: 0;
  max-width: min(240px, calc(100vw - 220px));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: bottom;
  pointer-events: auto;
  cursor: default;
  transition: color 120ms ease;
}
#gev-credits .gev-credits-suppliers:hover,
#gev-credits .gev-credits-suppliers:focus-visible {
  color: rgba(255, 255, 255, 0.88);
  outline: none;
}
#gev-credits .gev-credits-sep {
  margin: 0 6px;
  opacity: 0.42;
  flex-shrink: 0;
}
#gev-credits .gev-credits-expand {
  flex-shrink: 0;
  padding: 0 0 0.5px;
  border-top: 0;
  border-right: 0;
  border-left: 0;
  background: none;
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
}
/* On touch devices only the Sources button is interactive so globe pans/pinches
   pass through the strip and stray taps never launch external tabs. Full links
   stay clickable inside the Sources sheet (.gev-credits-list a). */
@media (hover: none) {
  #gev-credits a,
  #gev-credits .gev-credits-suppliers {
    pointer-events: none;
  }
}
/* Hover / keyboard-focus popover showing the full unclipped active supplier list. */
#gev-credits .gev-credits-popover {
  position: absolute;
  bottom: calc(100% + 10px);
  inset-inline-start: 0;
  z-index: 210;
  width: max-content;
  max-width: min(440px, calc(100vw - 3rem));
  white-space: normal;
  padding: 7px 10px;
  border-radius: 6px;
  background: rgba(11, 14, 19, 0.94);
  border: 1px solid rgba(235, 238, 242, 0.14);
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
  text-shadow: none;
  pointer-events: none;
}
#gev-credits .gev-credits-popover-kicker {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(103, 212, 232, 0.85);
  margin-bottom: 3px;
}
#gev-credits .gev-credits-popover-text {
  font-size: 11px;
  line-height: 1.4;
  color: rgba(235, 238, 242, 0.88);
}
/* The "Map & Data Sources" drawer opens anchored bottom-left above the strip
   so it never dims or blocks the globe, above every panel and player. */
.gev-credits-panel {
  position: fixed;
  bottom: 44px;
  inset-inline-start: 1.5rem;
  z-index: 9000;
  display: flex;
  flex-direction: column;
  width: 440px;
  max-width: calc(100vw - 2rem);
  max-height: min(68dvh, 34rem);
  overflow: hidden;
  border: 1px solid rgba(235, 238, 242, 0.14);
  border-radius: 10px;
  background: rgba(11, 15, 21, 0.94);
  backdrop-filter: blur(16px);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.65);
  color: rgba(235, 238, 242, 0.88);
  font-family:
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
  font-size: 12px;
}
.gev-credits-panel[hidden] {
  display: none;
}
.gev-credits-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px 10px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
}
.gev-credits-title {
  font-size: 12.5px;
  font-weight: 600;
  color: #f3f6fa;
}
.gev-credits-close {
  border: 0;
  background: none;
  color: rgba(235, 238, 242, 0.58);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.gev-credits-close:hover {
  color: #ffffff;
}
.gev-credits-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 12px 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.gev-credits-section {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.gev-credits-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.gev-credits-section-label {
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(103, 212, 232, 0.88);
}
.gev-credits-section-label--muted {
  color: rgba(235, 238, 242, 0.52);
}
.gev-credits-count {
  font-family: var(--font-mono);
  font-size: 9px;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(235, 238, 242, 0.65);
}
.gev-credits-active-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.gev-credits-active-marks {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #f3f6fa;
}
.gev-credits-active-marks .gev-credit-logo {
  height: 16px;
  width: auto;
  opacity: 1;
  filter: none;
  vertical-align: middle;
}
.gev-credits-active-suppliers {
  font-size: 11px;
  line-height: 1.45;
  color: rgba(235, 238, 242, 0.72);
  overflow-wrap: anywhere;
}
.gev-credits-empty {
  margin: 0;
  font-size: 11px;
  color: rgba(235, 238, 242, 0.5);
}
.gev-credits-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 11px;
  line-height: 1.42;
  color: rgba(235, 238, 242, 0.68);
}
.gev-credits-list > li {
  overflow-wrap: anywhere;
}
.gev-credits-list a {
  color: rgba(235, 238, 242, 0.88);
  text-decoration: underline;
  text-decoration-color: rgba(235, 238, 242, 0.3);
}
.gev-credits-list a:hover {
  color: #ffffff;
  text-decoration-color: rgba(255, 255, 255, 0.7);
}
@media (max-width: 575px) {
  #gev-credits .gev-credits-suppliers {
    max-width: min(210px, calc(100vw - 196px));
  }
  .gev-credits-panel {
    inset: 0;
    width: 100%;
    max-width: none;
    max-height: 100dvh;
    border-radius: 0;
    border: 0;
  }
  .gev-credits-header {
    padding: max(12px, env(safe-area-inset-top)) 14px 10px 16px;
  }
  .gev-credits-close {
    min-width: 32px;
    min-height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .gev-credits-body {
    padding: 12px 16px max(18px, env(safe-area-inset-bottom));
  }
}

/* Cesium's stock attribution lightbox grows with every registered data source.
   Keep the title and close affordance fixed while the complete, unabridged
   credit list wraps and scrolls inside a compact panel. */
.cesium-credit-lightbox-overlay {
  z-index: 9000 !important;
}

.cesium-credit-lightbox {
  display: flex;
  flex-direction: column;
  width: 470px;
  max-width: calc(100vw - 2rem);
  max-height: min(70dvh, 36rem);
  overflow: hidden;
}

.cesium-credit-lightbox > ul {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 8px 20px 14px 40px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  font-size: 12px !important;
  line-height: 1.35;
  white-space: normal;
}

.cesium-credit-lightbox > ul > li {
  padding-bottom: 5px;
  overflow-wrap: anywhere;
}

@media (max-width: 575px) {
  .cesium-credit-lightbox {
    width: 100% !important;
    max-width: none !important;
    height: 100% !important;
    max-height: 100dvh !important;
    margin: 0 !important;
  }
}
/* Clean-view / recording: the credit line MUST stay visible. Google Maps
   Platform's terms require Google's attribution whenever its content is
   displayed, and these are exactly the modes used to record demos and launch
   videos, so hiding #cesium-credits here (as it was before) shipped
   non-compliant footage. The line keeps only what must be on the map
   (Google's, while its content is shown) and the "Data attribution" link
   that opens every other credit; it stays on screen, already styled small
   and unobtrusive above. The GEV chrome (panels/HUD) still fades via its own
   rules; only the required notice is exempt. (Note: Cesium re-applies inline
   styles on the credit elements each frame, so the on-screen credit content
   is owned by Cesium's update loop, not CSS overrides — we deliberately don't
   fight it here.) */

#gev-voice-control {
  position: fixed;
  right: 36px;
  bottom: 36px;
  /* Z ladder: panels ~100, voice pill 150, toast 200, clean-view-exit 300 */
  z-index: 150;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 214px;
  padding: 9px 14px;
  color: var(--text-primary);
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 999px;
  box-shadow: var(--glass-elevation);
  backdrop-filter: var(--glass-backdrop);
  -webkit-backdrop-filter: var(--glass-backdrop);
  font-family: var(--font-mono);
  pointer-events: auto;
}

#gev-voice-button {
  width: 72px;
  height: 34px;
  flex: 0 0 auto;
  color: var(--accent);
  background: rgba(0, 212, 255, 0.06);
  border: 1px solid rgba(0, 212, 255, 0.28);
  border-radius: var(--btn-radius);
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0;
  cursor: pointer;
}

#gev-voice-button:hover {
  color: #ffffff;
  border-color: var(--accent);
  box-shadow: 0 0 12px rgba(0, 212, 255, 0.22);
}

.gev-voice-readout {
  min-width: 0;
  line-height: 1.2;
  text-align: right;
}

#gev-voice-status {
  font-size: 10px;
  color: var(--accent);
}

#gev-voice-detail {
  max-width: 132px;
  margin-top: 2px;
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

#gev-voice-control[data-status='listening'] {
  border-color: rgba(92, 255, 198, 0.45);
}

#gev-voice-control[data-status='listening'] #gev-voice-status {
  color: #5cffc6;
}

#gev-voice-control[data-status='executing'] {
  border-color: rgba(255, 220, 120, 0.55);
}

#gev-voice-control[data-status='executing'] #gev-voice-status {
  color: #ffdc78;
}

#gev-voice-control[data-status='error'] {
  align-items: flex-start;
  width: min(440px, calc(100vw - 72px));
  border-color: rgba(255, 92, 110, 0.6);
  /* Multi-line error block reads as a panel, not a capsule */
  border-radius: var(--panel-radius);
}

#gev-voice-control[data-status='error'] #gev-voice-status {
  color: #ff5c6e;
}

#gev-voice-control[data-status='error'] .gev-voice-readout {
  flex: 1;
  text-align: left;
}

#gev-voice-control[data-status='error'] #gev-voice-detail {
  max-width: none;
  overflow: visible;
  color: #ffb4bd;
  line-height: 1.45;
  text-overflow: clip;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}

/* ── Title Bar ────────────────────────────────── */
#title-bar {
  position: fixed;
  top: 32px;
  inset-inline-start: 36px;
  z-index: 100;
  pointer-events: none;
  user-select: none;
}

#title-bar .title-glow {
  position: absolute;
  top: -20px;
  inset-inline-start: -20px;
  width: 200px;
  height: 80px;
  background: radial-gradient(ellipse, var(--accent-dim) 0%, transparent 70%);
  filter: blur(20px);
  opacity: 0.6;
}

#title-bar h1 {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-mono);
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 6px;
  color: var(--text-primary);
  text-shadow: 0 0 30px var(--accent-glow);
  position: relative;
}

#title-bar .title-logo {
  position: relative;
  display: block;
  width: 44px;
  height: auto;
  filter: drop-shadow(0 0 12px rgba(0, 246, 255, 0.5));
}

/* The logo is a button: back to live at the start view. */
#title-bar button.title-logo {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  pointer-events: auto;
}

#title-bar button.title-logo:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 4px;
  border-radius: 8px;
}

#title-bar .title-logo::before,
#title-bar .title-logo::after {
  --radio-broadcast-opacity: 0.28;
  content: '';
  position: absolute;
  z-index: 1;
  left: 50%;
  top: -9px;
  width: 13px;
  height: 7px;
  border: 1px solid var(--accent);
  border-bottom: 0;
  border-radius: 999px 999px 0 0;
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%);
  transform-origin: 50% 100%;
}

#title-bar .title-logo::after {
  --radio-broadcast-opacity: 0.17;
  top: -15px;
  width: 27px;
  height: 13px;
}

#title-bar.radio-broadcasting .title-logo::before,
#title-bar.radio-broadcasting .title-logo::after {
  opacity: var(--radio-broadcast-opacity);
  animation: title-radio-broadcast 1.8s ease-in-out infinite;
}

#title-bar.radio-broadcasting .title-logo::after {
  animation-delay: 0.28s;
}

@keyframes title-radio-broadcast {
  0%,
  100% {
    opacity: calc(var(--radio-broadcast-opacity) * 0.55);
    transform: translateX(-50%) scale(0.94);
  }
  50% {
    opacity: var(--radio-broadcast-opacity);
    transform: translateX(-50%) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  #title-bar.radio-broadcasting .title-logo::before,
  #title-bar.radio-broadcasting .title-logo::after {
    animation: none;
  }
}

.brand-logo {
  aspect-ratio: 775 / 520;
  overflow: visible;
  pointer-events: none;
}

.brand-logo > img,
.brand-logo > svg {
  display: block;
  width: 100%;
  height: 100%;
}

#title-bar .title-accent,
.loader-content .title-accent {
  color: var(--accent);
  font-weight: inherit;
}

#title-bar .subtitle {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 4px;
  color: rgba(232, 234, 237, 0.58);
  margin-top: 6px;
  text-transform: uppercase;
}

#title-bar .frame-rate-readout {
  margin-top: 6px;
  font-family: var(--font-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 1px;
  color: var(--accent);
}

/* ── Style Indicator ──────────────────────────── */
#style-indicator {
  position: fixed;
  top: 32px;
  inset-inline-end: 36px;
  z-index: 100;
  pointer-events: none;
  user-select: none;
  text-align: end;
}

#style-indicator .indicator-label {
  display: block;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 3px;
  color: var(--text-dim);
  text-transform: uppercase;
}

#style-indicator .indicator-value {
  display: block;
  font-family: var(--font-mono);
  font-size: 16px;
  font-weight: 500;
  letter-spacing: 5px;
  color: var(--accent);
  margin-top: 4px;
  text-shadow: 0 0 20px var(--accent-glow);
  transition: var(--transition-smooth);
}

```

## first-run.css

```css
/* ── First-run mission launcher ───────────────────────────────────
   Compact and non-modal: one spotless Keyhole screen for open-source Core,
   unifying all accents and lines onto Core's glass tokens. */
#first-run-launcher {
  --fr-accent: var(--accent);
  --fr-line: var(--glass-border);
  position: fixed;
  z-index: 175;
  top: 50%;
  bottom: auto;
  left: 50%;
  width: min(43rem, calc(100vw - 2rem));
  min-width: 0;
  max-height: calc(100vh - 4rem);
  max-height: calc(100dvh - 4rem);
  display: flex;
  flex-direction: column;
  padding: 1.25rem 1.45rem 1.05rem;
  overflow: hidden;
  color: var(--text-primary);
  /* The same frosted glass as the side panels, so the card reads as part of
     the shell rather than a separate dialog. */
  background: var(--glass-bg);
  border: 1px solid var(--fr-line);
  border-radius: var(--panel-radius);
  box-shadow:
    0 12px 36px rgba(0, 0, 0, 0.56),
    0 1px 0 rgba(255, 255, 255, 0.06) inset;
  backdrop-filter: blur(24px) saturate(1.4);
  -webkit-backdrop-filter: blur(24px) saturate(1.4);
  opacity: 0;
  transform: translate(-50%, calc(-50% + 0.8rem)) scale(0.985);
  transition:
    opacity 220ms ease,
    transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
  /* Inert until revealed AND again while fading out, so a click during the
     dismiss animation cannot launch a second mission behind the fade. */
  pointer-events: none;
}

/* An AUTHOR `display` on this id beats the UA's `[hidden] { display: none }` in
   the cascade, so the flex above would otherwise leave the card in the
   accessibility tree from page parse until it is revealed — or, on a share
   link, until it is removed. Restore the attribute's meaning explicitly. */
#first-run-launcher[hidden] {
  display: none;
}

#first-run-launcher.visible {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
  pointer-events: auto;
}

/* Auto-reveal focuses the dialog container itself (`tabindex="-1"`) so the
   primary CTA never draws an unsolicited focus ring on first paint; suppress
   the global `[tabindex]:focus-visible` rule from foundation.css on the shell. */
#first-run-launcher:focus,
#first-run-launcher:focus-visible {
  outline: none !important;
}

/* Light click-through glass scrim behind the card so underlying side rails stay
   subdued while the globe remains interactive and the card stays non-modal. */
.first-run-backdrop {
  position: fixed;
  z-index: 174;
  inset: 0;
  background: rgba(3, 8, 14, 0.48);
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
  opacity: 0;
  transition: opacity 220ms ease;
  pointer-events: none;
}

.first-run-backdrop.visible {
  opacity: 1;
}

.first-run-scanline {
  position: absolute;
  inset: 0 0 auto;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(0, 212, 255, 0.82),
    transparent
  );
  box-shadow: 0 0 1rem var(--accent-glow);
  pointer-events: none;
}

.first-run-header,
.first-run-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  color: rgba(232, 234, 237, 0.68);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.08rem;
  text-transform: uppercase;
}

.first-run-kicker {
  color: var(--fr-accent);
  font-weight: 600;
}

#first-run-launcher h2 {
  margin-top: 0.45rem;
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: clamp(1.2rem, 2.1vw, 1.5rem);
  font-weight: 500;
  letter-spacing: -0.035rem;
  line-height: 1.2;
}

#first-run-description {
  max-width: 42rem;
  margin-top: 0.25rem;
  color: rgba(232, 234, 237, 0.82);
  font-size: 0.8rem;
  line-height: 1.45;
}

.first-run-choices {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.9rem;
  margin-top: 0.85rem;
  /* The one part of the card allowed to scroll when the viewport is too short.
     min-height:0 is what actually lets this flex child shrink below its content. */
  flex: 0 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-behavior: smooth;
}

/* ── Keyhole Hero ── */
.first-run-hero {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: rgba(5, 13, 20, 0.84);
  border: 1px solid rgba(0, 212, 255, 0.34);
  border-radius: var(--btn-radius);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    0 0 1.4rem rgba(0, 212, 255, 0.08);
}

/* Drawn preview, so the card needs no image assets. */
.first-run-preview {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.first-run-preview--god {
  height: 152px;
  background:
    radial-gradient(
      circle at 50% 45%,
      rgba(0, 212, 255, 0.14),
      transparent 58%
    ),
    repeating-linear-gradient(
      0deg,
      rgba(0, 212, 255, 0.045) 0 1px,
      transparent 1px 7px
    ),
    #050d14;
}

.first-run-preview--god i {
  display: grid;
  place-items: center;
  width: 5.2rem;
  height: 5.2rem;
  margin-bottom: 1.1rem;
  border: 1px solid rgba(0, 212, 255, 0.72);
  border-radius: 50%;
  box-shadow: 0 0 1.2rem rgba(0, 212, 255, 0.16);
}

.first-run-globe {
  width: 82%;
  height: 82%;
  color: rgba(0, 212, 255, 0.62);
}

.first-run-hero-caption {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 0.9rem;
  padding: 0.5rem 0.85rem;
  background: rgba(12, 12, 20, 0.72);
  border-top: 1px solid var(--fr-line);
}

.first-run-mode-title {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0;
}

.first-run-mode-title strong {
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.1rem;
  text-transform: uppercase;
}

.first-run-tag {
  padding: 0.1rem 0.42rem;
  color: var(--fr-accent);
  font-family: var(--font-mono);
  font-size: 0.52rem;
  font-weight: 600;
  letter-spacing: 0.09rem;
  text-transform: uppercase;
  background: var(--accent-dim);
  border: 1px solid rgba(0, 212, 255, 0.36);
  border-radius: 999px;
  white-space: nowrap;
}

.first-run-hero-meta {
  margin: 0;
  color: rgba(232, 234, 237, 0.76);
  font-family: var(--font-mono);
  font-size: 0.64rem;
  letter-spacing: 0.03rem;
}

/* The globe's meridians are full circles squeezed sideways; a squeeze that
   cycles reads as the globe turning. */
.first-run-meridians ellipse {
  transform: scaleX(var(--m));
  transform-box: fill-box;
  transform-origin: center;
  vector-effect: non-scaling-stroke;
}

.first-run-hero[data-first-run-mode='god'] .first-run-meridians ellipse {
  animation: first-run-globe-turn 6s linear infinite;
}

.first-run-hero[data-first-run-mode='god']
  .first-run-meridians
  ellipse:nth-child(2) {
  animation-delay: -1.5s;
}

.first-run-hero[data-first-run-mode='god']
  .first-run-meridians
  ellipse:nth-child(3) {
  animation-delay: -3s;
}

.first-run-hero[data-first-run-mode='god']
  .first-run-meridians
  ellipse:nth-child(4) {
  animation-delay: -4.5s;
}

/* One meridian's width over half a turn: |cos| sampled. */
@keyframes first-run-globe-turn {
  0% {
    transform: scaleX(1);
  }
  12.5% {
    transform: scaleX(0.92);
  }
  25% {
    transform: scaleX(0.71);
  }
  37.5% {
    transform: scaleX(0.38);
  }
  50% {
    transform: scaleX(0);
  }
  62.5% {
    transform: scaleX(0.38);
  }
  75% {
    transform: scaleX(0.71);
  }
  87.5% {
    transform: scaleX(0.92);
  }
  100% {
    transform: scaleX(1);
  }
}

/* HUD callouts over the Keyhole hero: brackets, an orbit, and two target
   blips whose leader lines draw out to a label stub, taking turns. */
.first-run-callouts {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: rgba(0, 212, 255, 0.72);
  pointer-events: none;
}

.first-run-brackets {
  opacity: 0.5;
}

.first-run-orbit {
  opacity: 0.36;
  stroke-dasharray: 2 5;
  transform-box: fill-box;
  transform-origin: center;
}

.first-run-blip {
  fill: currentColor;
  stroke: none;
}

.first-run-ping {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
}

.first-run-leader {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
}

.first-run-label {
  opacity: 0;
  stroke-width: 1.5;
}

.first-run-callout {
  opacity: 0;
}

.first-run-hero[data-first-run-mode='god'] .first-run-orbit {
  animation: first-run-orbit-turn 24s linear infinite;
}

.first-run-hero[data-first-run-mode='god'] .first-run-callout {
  animation: first-run-callout-show 6s ease-in-out infinite;
}

.first-run-hero[data-first-run-mode='god']
  .first-run-callout
  .first-run-leader {
  animation: first-run-leader-draw 6s ease-out infinite;
}

.first-run-hero[data-first-run-mode='god'] .first-run-callout .first-run-label {
  animation: first-run-label-show 6s ease-out infinite;
}

.first-run-hero[data-first-run-mode='god'] .first-run-callout .first-run-ping {
  animation: first-run-ping 6s ease-out infinite;
}

.first-run-hero[data-first-run-mode='god'] .first-run-callout--b,
.first-run-hero[data-first-run-mode='god'] .first-run-callout--b * {
  animation-delay: -3s;
}

@keyframes first-run-orbit-turn {
  to {
    transform: rotate(360deg);
  }
}

@keyframes first-run-callout-show {
  0%,
  45%,
  100% {
    opacity: 0;
  }
  5%,
  40% {
    opacity: 1;
  }
}

@keyframes first-run-leader-draw {
  0%,
  5% {
    stroke-dashoffset: 1;
  }
  18%,
  100% {
    stroke-dashoffset: 0;
  }
}

@keyframes first-run-label-show {
  0%,
  18% {
    opacity: 0;
  }
  24%,
  100% {
    opacity: 1;
  }
}

@keyframes first-run-ping {
  0%,
  5% {
    opacity: 0.9;
    transform: scale(1);
  }
  25%,
  100% {
    opacity: 0;
    transform: scale(4);
  }
}

/* A mini timeline under the globe: the playhead sweeps the track and the
   played part lights up behind it. */
.first-run-time-track,
.first-run-time-ticks {
  opacity: 0.35;
}

.first-run-time-played {
  stroke-width: 1.5;
  transform: scaleX(0.4);
  transform-box: fill-box;
  transform-origin: left center;
}

.first-run-time-head {
  transform: translateX(54.4px);
}

.first-run-time-head path {
  fill: currentColor;
  stroke: none;
}

.first-run-hero[data-first-run-mode='god'] .first-run-time-played {
  animation: first-run-time-played 8s linear infinite;
}

.first-run-hero[data-first-run-mode='god'] .first-run-time-head {
  animation: first-run-time-head 8s linear infinite;
}

@keyframes first-run-time-played {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@keyframes first-run-time-head {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(136px);
  }
}

/* ── 3-Column Tips Row ── */
.first-run-tips {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.first-run-tip {
  display: grid;
  grid-template-columns: 2.375rem minmax(0, 1fr);
  align-items: start;
  gap: 0.62rem;
  padding: 0.7rem 0.72rem;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid var(--fr-line);
  border-radius: var(--btn-radius);
}

.first-run-tip-copy {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
  min-width: 0;
}

.first-run-tip strong {
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.04rem;
}

.first-run-tip small {
  color: rgba(232, 234, 237, 0.76);
  font-size: 0.68rem;
  line-height: 1.42;
}

.first-run-tip-art {
  position: relative;
  display: grid;
  place-items: center;
  width: 2.375rem;
  height: 2.375rem;
  overflow: hidden;
  color: var(--fr-accent);
  background: rgba(5, 13, 20, 0.85);
  border: 1px solid rgba(0, 212, 255, 0.22);
  border-radius: 7px;
}

.first-run-tip-art .material-symbols-outlined {
  font-size: 1.2rem;
}

/* Search: a caret blinks after the glass. */
.first-run-tip-caret {
  position: absolute;
  left: calc(50% + 0.62rem);
  width: 1px;
  height: 0.75rem;
  background: currentColor;
  animation: first-run-caret 1s steps(1) infinite;
}

/* Layers: an amber live pulse dot glows beside the stack. */
.first-run-tip-dot {
  position: absolute;
  left: calc(50% + 0.48rem);
  top: calc(50% - 0.56rem);
  width: 0.4rem;
  height: 0.4rem;
  background: #ffb547;
  border-radius: 50%;
  box-shadow: 0 0 6px rgba(255, 181, 71, 0.85);
  animation: first-run-dot 2.4s ease-in-out infinite;
}

/* Inspect: a ring ripples out from the target. */
.first-run-tip-ring {
  position: absolute;
  width: 1.1rem;
  height: 1.1rem;
  border: 1px solid currentColor;
  border-radius: 50%;
  animation: first-run-ring 1.8s ease-out infinite;
}

@keyframes first-run-caret {
  50% {
    opacity: 0;
  }
}

@keyframes first-run-dot {
  0%,
  40% {
    opacity: 0.5;
    transform: scale(0.85);
  }
  50%,
  90% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes first-run-ring {
  from {
    opacity: 0.9;
    transform: scale(0.6);
  }
  to {
    opacity: 0;
    transform: scale(2.3);
  }
}

/* ── Header Dismiss & Footer ── */
.first-run-dismiss {
  position: relative;
  padding: 0;
  padding-inline-start: 0.75rem;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
}

/* A 44px touch target drawn outside the layout, so the header row keeps the
   height of its one line of text; a 44px button box would nearly treble it. */
.first-run-dismiss::before {
  content: '';
  position: absolute;
  top: 50%;
  right: 0;
  left: 0;
  height: 44px;
  transform: translateY(-50%);
}

.first-run-dismiss:hover,
.first-run-dismiss:focus-visible {
  color: var(--fr-accent);
}

.first-run-dismiss-touch {
  display: none;
}

/* No hover and a coarse pointer: a phone or tablet, where ESC means nothing. */
@media (hover: none) and (pointer: coarse) {
  .first-run-dismiss-key {
    display: none;
  }
  .first-run-dismiss-touch {
    display: inline;
  }
}

.first-run-footer {
  margin-top: 0.85rem;
  padding-top: 0.7rem;
  border-top: 1px solid var(--fr-line);
  font-size: 0.72rem;
  letter-spacing: 0.055rem;
}

/* Leaves `display` and `align-items` to `.ui-checkbox` (kitStyles.test.mjs). */
.first-run-suppress {
  gap: 0.5rem;
  color: rgba(232, 234, 237, 0.78);
  text-transform: none;
  font-size: 0.68rem;
  letter-spacing: 0.02rem;
  cursor: pointer;
}

.first-run-suppress:hover {
  color: var(--text-primary);
}

.first-run-suppress input {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  flex: none;
  width: 14px;
  height: 14px;
  margin: 0;
  border: 1px solid rgba(232, 234, 237, 0.35);
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.04);
  cursor: pointer;
  transition:
    background var(--transition-fast),
    border-color var(--transition-fast);
}

.first-run-suppress input:hover {
  border-color: rgba(0, 212, 255, 0.7);
}

.first-run-suppress input:checked {
  background: var(--accent);
  border-color: var(--accent);
}

.first-run-suppress input:checked::after {
  content: '';
  position: absolute;
  left: 4px;
  top: 1px;
  width: 4px;
  height: 8px;
  border-right: 1.8px solid #02101a;
  border-bottom: 1.8px solid #02101a;
  transform: rotate(45deg);
}

#first-run-launcher .first-run-suppress input:focus-visible {
  outline: 2px solid var(--accent) !important;
  outline-offset: 2px;
}

/* The status line sits in the footer row so it never changes the card's height. */
.first-run-note {
  flex: 1;
  min-width: 0;
  min-height: 0;
  margin: 0;
  display: -webkit-box;
  overflow: hidden;
  color: rgba(232, 234, 237, 0.72);
  font-family: var(--font-mono);
  font-size: 0.6rem;
  line-height: 1.35;
  text-align: center;
  text-transform: none;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

#first-run-launcher[data-state='loading'] .first-run-note {
  color: var(--fr-accent);
}

/* ── Primary CTA ── */
.first-run-enter {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.56rem 1.05rem;
  color: #02101a;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.11rem;
  text-transform: uppercase;
  background: var(--fr-accent);
  border: 1px solid var(--fr-accent);
  border-radius: var(--btn-radius);
  box-shadow: 0 0 1.4rem rgba(0, 212, 255, 0.28);
  cursor: pointer;
  white-space: nowrap;
  transition:
    background var(--transition-fast),
    box-shadow var(--transition-fast),
    filter var(--transition-fast);
}

.first-run-enter .material-symbols-outlined {
  font-size: 1rem;
}

.first-run-enter:hover {
  filter: brightness(1.08);
  box-shadow: 0 0 1.8rem var(--accent-glow);
}

/* Override foundation.css's global white `:focus-visible` ring with cyan. */
#first-run-launcher .first-run-enter:focus-visible {
  outline: 2px solid var(--accent) !important;
  outline-offset: 3px;
  box-shadow:
    0 0 0 1px #02101a,
    0 0 1.4rem var(--accent-glow);
}

/* aria-disabled, not :disabled — the JS keeps the button focusable while a
   choice runs so the keyboard is never dumped out of the launcher mid-flight. */
.first-run-enter[aria-disabled='true'] {
  cursor: wait;
  opacity: 0.48;
  pointer-events: none;
}

/* Every surface that claims the screen hides the launcher. This list is the CSS
   half of the ESC arbitration: src/firstRunExperience.js watches these same
   classes and makes the launcher step aside, so a hidden card is never left
   holding a keyboard handler. Keep the two lists in step —
   EXCLUSIVE_SURFACE_CLASSES pins them together. */
body.ui-clean-view #first-run-launcher,
body.recording-mode #first-run-launcher,
body.cockpit-mode #first-run-launcher,
body.scene-playback-mode #first-run-launcher {
  display: none;
}

body.ui-clean-view .first-run-backdrop,
body.recording-mode .first-run-backdrop,
body.cockpit-mode .first-run-backdrop,
body.scene-playback-mode .first-run-backdrop {
  display: none;
}

/* A soft edge on the list, so content cut by the fold reads as "more below"
   rather than a rendering seam. Gated on `data-scrollable`, set only when
   the list actually overflows. */
.first-run-choices[data-scrollable='true'] {
  -webkit-mask-image: linear-gradient(
    to bottom,
    #000 calc(100% - 1.4rem),
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    #000 calc(100% - 1.4rem),
    transparent 100%
  );
}

@supports (animation-timeline: scroll(self block)) {
  .first-run-choices[data-scrollable='true'] {
    animation: first-run-scroll-fade linear both;
    animation-timeline: scroll(self block);
    animation-range: contain 80% contain 100%;
  }
}

@keyframes first-run-scroll-fade {
  to {
    -webkit-mask-image: linear-gradient(to bottom, #000 100%, transparent 100%);
    mask-image: linear-gradient(to bottom, #000 100%, transparent 100%);
  }
}

/* ── Phone Layout (<= 620px) ── */
@media (max-width: 620px) {
  #first-run-launcher {
    top: auto;
    bottom: calc(5.8rem + env(safe-area-inset-bottom, 0px));
    width: calc(100vw - 1.5rem);
    min-width: 0;
    /* Sits above the dock, so it may only use the height above it. */
    max-height: calc(100vh - 6.55rem - env(safe-area-inset-bottom, 0px));
    max-height: calc(100dvh - 6.55rem - env(safe-area-inset-bottom, 0px));
    padding: 0.95rem 1rem 0.9rem;
    transform: translate(-50%, 0.8rem) scale(0.985);
  }

  #first-run-launcher.visible {
    transform: translate(-50%, 0) scale(1);
  }

  #first-run-launcher h2 {
    margin-top: 0.4rem;
    font-size: 1.18rem;
  }

  #first-run-description {
    margin-top: 0.2rem;
    font-size: 0.74rem;
  }

  .first-run-choices {
    gap: 0.65rem;
    margin-top: 0.65rem;
  }

  /* Keep the Keyhole hero visible on phones, scaled cleanly to 98px. */
  .first-run-preview--god {
    height: 98px;
  }

  .first-run-preview--god i {
    width: 3.4rem;
    height: 3.4rem;
    margin-bottom: 0.7rem;
  }

  .first-run-hero-caption {
    padding: 0.34rem 0.65rem;
    gap: 0.2rem 0.55rem;
  }

  .first-run-hero-meta {
    font-size: 0.56rem;
    line-height: 1.3;
  }

  /* 1-column list where each tip pairs its icon box + copy side-by-side. */
  .first-run-tips {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.42rem;
  }

  .first-run-tip {
    display: grid;
    grid-template-columns: 2.6rem minmax(0, 1fr);
    align-items: center;
    gap: 0.62rem;
    padding: 0.44rem 0.6rem;
  }

  .first-run-tip-art {
    width: 2.6rem;
    height: 2.35rem;
  }

  .first-run-tip-caret {
    left: calc(50% + 0.65rem);
    height: 0.72rem;
  }

  .first-run-tip-dot {
    left: calc(50% + 0.62rem);
    top: calc(50% - 0.5rem);
  }

  .first-run-footer {
    flex-wrap: wrap;
    gap: 0.52rem;
    margin-top: 0.58rem;
    padding-top: 0.52rem;
  }

  .first-run-enter {
    flex: 1 0 100%;
    justify-content: center;
  }

  .first-run-footer .first-run-note:not(:empty) {
    flex: 1 0 100%;
    order: -1;
  }
}

/* Short viewports — landscape phones, small laptop windows. */
@media (max-height: 620px) {
  #first-run-launcher {
    padding: 0.75rem 0.95rem;
  }

  .first-run-preview--god {
    height: 96px;
  }

  .first-run-preview--god i {
    width: 3.3rem;
    height: 3.3rem;
    margin-bottom: 0.7rem;
  }

  #first-run-launcher h2 {
    margin-top: 0.3rem;
    font-size: 1.1rem;
  }

  #first-run-description {
    margin-top: 0.18rem;
    font-size: 0.72rem;
    line-height: 1.4;
  }

  .first-run-choices {
    margin-top: 0.55rem;
    gap: 0.6rem;
  }

  .first-run-footer {
    margin-top: 0.55rem;
    padding-top: 0.5rem;
  }

  body.mobile-shell #first-run-launcher {
    bottom: calc(5.8rem + env(safe-area-inset-bottom, 0px));
    max-height: calc(100vh - 6.55rem - env(safe-area-inset-bottom, 0px));
    max-height: calc(100dvh - 6.55rem - env(safe-area-inset-bottom, 0px));
  }
}

/* Reduced motion: stop every animation and transition, leaving callouts
   cleanly drawn. Selectors match the animation rules above in specificity. */
@media (prefers-reduced-motion: reduce) {
  #first-run-launcher,
  .first-run-backdrop,
  .first-run-suppress input,
  .first-run-enter {
    transition: none;
  }

  .first-run-choices {
    scroll-behavior: auto;
  }

  .first-run-hero[data-first-run-mode='god'] .first-run-meridians ellipse,
  .first-run-hero[data-first-run-mode='god'] .first-run-orbit,
  .first-run-hero[data-first-run-mode='god'] .first-run-callout,
  .first-run-hero[data-first-run-mode='god'] .first-run-callout *,
  .first-run-hero[data-first-run-mode='god']
    .first-run-callout
    :is(.first-run-leader, .first-run-label, .first-run-ping),
  .first-run-hero[data-first-run-mode='god'] .first-run-time-played,
  .first-run-hero[data-first-run-mode='god'] .first-run-time-head,
  .first-run-tip-caret,
  .first-run-tip-dot,
  .first-run-tip-ring {
    animation: none;
  }

  .first-run-hero[data-first-run-mode='god']
    .first-run-callout
    .first-run-ping {
    opacity: 0;
  }

  .first-run-hero[data-first-run-mode='god'] .first-run-callout,
  .first-run-hero[data-first-run-mode='god'] .first-run-label {
    opacity: 1;
  }

  .first-run-hero[data-first-run-mode='god'] .first-run-leader {
    stroke-dashoffset: 0;
  }
}

[dir='rtl'] .first-run-enter .material-symbols-outlined {
  transform: scaleX(-1);
}

/* The Stories announcement waits behind onboarding without consuming its
   unseen state: from startup while the card is pending, through its reveal,
   until it is removed (not shown this session, or dismissed). `.launcher-shown`
   is a page-root class (src/ui/rail/rootClass.js). */
body:is(.launcher-shown *, #first-run-launcher) #gev-stories #hPop,
body.first-run-opening-stories #gev-stories #hPop {
  visibility: hidden;
  pointer-events: none;
}

```

## CSS entry and import order

```css
/* Preserve component and responsive rule order in one stylesheet entry. */
@import './src/ui/styles/foundation.css';
@import './src/ui/styles/action-button.css';
@import './src/ui/styles/close-button.css';
@import './src/ui/styles/search-field.css';
@import './src/ui/styles/checkbox.css';
@import './src/ui/styles/switch.css';
@import './src/ui/styles/form-field.css';
@import './src/ui/styles/status-badge.css';
@import './src/ui/styles/chip.css';
@import './src/ui/styles/empty-state.css';
@import './src/ui/styles/slider.css';
@import './src/ui/styles/controls.css';
@import './src/ui/styles/status.css';
@import './src/ui/styles/cockpit.css';
@import './src/ui/styles/cockpitBridge.css';
@import './src/ui/styles/cockpitSubject.css';
@import './src/ui/styles/cockpitRadar.css';
@import './src/ui/styles/cockpitOrbital.css';
@import './src/ui/styles/cockpitOrbitalFocus.css';
@import './src/ui/styles/overlays.css';
@import './src/ui/styles/layers.css';
@import './src/ui/styles/radio.css';
@import './src/ui/styles/cctv.css';
@import './src/ui/styles/quebecCctvOverlay.css';
@import './src/ui/styles/live.css';
@import './src/ui/styles/station.css';
@import './src/ui/styles/street-level.css';
@import './src/ui/styles/scenes.css';
@import './src/ui/styles/bhote-koshi.css';
@import './src/ui/styles/recent-imagery.css';
@import './src/ui/styles/recording.css';
@import './src/ui/styles/embed.css';
@import './src/ui/styles/responsive.css';
@import './src/ui/styles/command-dock.css';
@import './src/ui/styles/command-dock-compact.css';
@import './src/ui/styles/command-dock-trays.css';
@import './src/ui/styles/command-dock-sliding.css';
@import './src/ui/styles/voice-cost.css';
@import './src/ui/styles/voice-card.css';
@import './src/ui/styles/first-run.css';
@import './src/ui/styles/provider-settings.css';
@import './src/ui/styles/locale-picker.css';
@import './src/ui/styles/weather.css';
@import './src/ui/styles/news.css';
@import './src/ui/styles/world-timeline.css';
@import './src/ui/styles/panel-surfaces.css';
@import './src/ui/styles/segmented-control.css';
@import './src/ui/styles/library.css';
@import './src/ui/styles/kit.css';
@import './src/ui/styles/cjk.css';
@import './src/ui/styles/rtl.css';
@import './src/ui/styles/mobile-shell.css';
@import './src/ui/styles/annotations.css';
@import './src/ui/styles/rail-edge.css';
@import './src/ui/styles/rail-split.css';
@import './src/ui/styles/left-tools.css';
@import './src/ui/styles/entity-card.css';
@import './src/ui/styles/context-dock.css';
@import './src/ui/styles/spot-conditions.css';
@import './src/ui/styles/panel-edge.css';
@import './src/ui/styles/visual-panel.css';
@import './src/ui/styles/layer-section-index.css';
@import './src/ui/styles/layer-finder.css';
@import './src/ui/styles/cockpit-panels.css';
@import './src/ui/styles/ai-chat.css';
@import './src/ui/styles/scope-off-shadows.css';
@import './src/ui/styles/stories-entry.css';
@import './src/ui/styles/omnibar-dock.css';
@import './src/ui/styles/guide.css';
@import './src/ui/styles/sonar.css';
@import './src/ui/styles/hud-styles.css';

```
