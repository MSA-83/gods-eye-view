# Page dependency trees

## Marketing landing page (new target, not currently implemented)

- No marketing landing page or public homepage component exists in this repository.
- The root `index.html` is the interactive standalone GEV globe application, not a marketing page.
- The Superdesign draft `b068d9a2-f4ab-4b1b-a5fa-8246ac0690b2` is the marketing-page design target and is stored in the separate Superdesign project.
- This is therefore a new UI target in an existing codebase. Do not reproduce the interactive globe shell as if it were the marketing page.
- Ground truth for product capabilities and claims: `README.md` and `DATA_SOURCES.md`.
- Ground truth for brand tokens and application visual language: `src/ui/styles/foundation.css` and `index.html`.
- Canonical logo: `public/logo.svg`.

## Existing application root (reference only)

Entry: `index.html` → `src/main.js` → `src/standalone/application.js`.

The root page mounts the full-screen Cesium-based application with the following Vue views: scene-chrome, cockpit, display-controls, command-dock, layer-panels, context, welcome, provider-settings, intel-hud and stories. These are product UI components, not marketing-page components. Reuse their brand tokens and product vocabulary, but do not transplant the application HUD wholesale into the marketing page.
