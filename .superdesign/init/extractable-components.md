# Extractable shared components

## Landing-page target assessment

No landing-page-specific header, navigation, hero, feature-grid, provenance panel or footer components exist in the repository. The existing Superdesign project currently has zero registered reusable components. The app-shell views below are coupled to the live globe application and its Pinia stores; they are not appropriate marketing-page components. Do not extract them into this landing-page design merely to satisfy a component count.

## Existing application shell (reference only)

- `SceneChromeView` — `src/ui/views/SceneChromeView.vue`; application chrome, loading state, omnibar and timeline. Store-driven, coupled to the globe runtime.
- `WelcomeView` — `src/ui/views/WelcomeView.vue`; first-run launcher, not a marketing hero.
- `APPLICATION_VIEWS` — `src/ui/views/index.js`; Vue view registry for the interactive application shell.

## Basic UI primitives (skip extraction)

The project-owned primitives in `src/ui/kit/` are small application controls (buttons, chips, badges, panels, dialogs, icons and list cards). Keep them in the source application. They are not reusable marketing-page components for the Superdesign draft.
