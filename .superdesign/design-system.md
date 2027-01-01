# Gods Eye View — Landing Page Design System

## 1. Product truth and positioning

Product: Gods Eye View (GEV), an open-source, browser-based geospatial intelligence and spatial exploration application. This design target is the landing page for the MSA-83 fork at https://github.com/MSA-83/gods-eye-view. Do not imply that this fork is the upstream official site or that it is affiliated with upstream maintainers. The upstream project and official brand site are references only.

Core positioning: a photorealistic 3D globe that brings public signals, infrastructure, events and assets into one spatial-temporal view. The experience is for analysts, researchers, developers, educators and technically curious users who want to inspect how public data describes the world.

Brand line from the upstream project: “The window through which we see our world.” Supporting narrative: “One globe. Many signals. Clear provenance.” Keep copy precise, technically literate and calm. Avoid hype, classified theatrics, generic AI claims and unsupported superlatives.

Primary jobs-to-be-done:
- Move from a global view to a specific aircraft, vessel, satellite, event, camera, place or infrastructure feature.
- Compare multiple public feeds in one spatial context.
- Inspect source attribution, freshness, uncertainty, estimates and fallback state.
- Replay selected temporal layers and reconstruct how an event or scene changed.
- Ask questions by voice, annotate a scene, and extend the system with new data sources or tools.
- Run locally, inspect the code, configure only the provider keys a user chooses, and extend the open-source project.

## 2. Grounded capabilities

Implemented or documented capabilities in the repository include:
- Cesium-based photorealistic 3D globe and map/terrain/imagery layers.
- Aviation and military ADS-B layers; aircraft selection, tracking and route history.
- Maritime AIS vessel layer (AISStream; provider key/availability requirements apply).
- Orbital objects from CelesTrak, including multiple satellite classes and pass information.
- Earthquakes (USGS), active fire detections (NASA FIRMS), fire perimeters (WFIGS/NIFC), weather forecasts and observed weather/radar/lightning/cyclone layers (NOAA, GFS, ECMWF and other documented feeds).
- Regional GNSS integrity indicators. An anomaly is not proof of jamming, spoofing or interference.
- Public camera locations/feeds, street-level imagery, public transit and selected infrastructure layers. Camera positions may be estimated; mapped ALPR camera data is location/tag metadata only, not plate data or video.
- Recent satellite imagery discovery, including Sentinel-2/Landsat STAC workflows where available.
- Voice interaction / natural-language analyst queries, timeline and replay, Director Mode annotations, cockpit/fleet visualizations, and an MCP server for agent access.
- Local-first browser client with a local Node service for provider brokering. Some feeds work without keys; other providers require optional user-supplied keys, quotas or account setup.

Do not present all feeds as continuously live. Some update on schedules, have regional coverage, are estimates, use fallback sources or can be stale/unavailable. Any displayed feed count must be explicitly illustrative or generated dynamically from a real endpoint; do not hardcode live counts or fabricated KPIs. If the design includes a sample feed-health panel, label it “Illustrative interface state” and show source, freshness and confidence/quality state rather than invented totals.

## 3. Trust, safety and governance constraints

- Model events, assets, infrastructure and systems. People are not a query type.
- Do not market named-person search, face recognition, individual tracking, private-data ingestion or covert surveillance.
- Make public-source attribution, data freshness, fallback state, estimates and uncertainty first-class interface concepts.
- Explicitly state that the application is exploratory visualization, not a navigation, emergency-response, medical, investment or other safety-critical operational system. Users must verify important information with authoritative sources.
- Respect per-source licenses and terms. Bundled datasets may have separate restrictions; do not imply that every layer is unrestricted or commercially reusable.
- Keep secrets out of the browser. Provider keys are brokered server-side where the app supports them.
- Baseline is local-first and binds to localhost by default. LAN exposure is an explicit opt-in with security implications. Cloudflare sharing is disabled for this launcher. Do not depict Cloudflare Tunnel, public remote access, an AWS-hosted production service, authentication, multi-tenant SaaS or a hosted GEV endpoint as currently available unless the prompt/source proves it. AWS/Cloudflare may appear only as clearly labelled optional deployment/integration patterns, never as a shipped default capability.
- The upstream hosted version is described as upcoming/waitlist, not generally available. Do not invent a public hosted demo URL.

## 4. Visual identity and design tokens

Primary style source: the GEV repository existing CSS foundation and the upstream official brand system. Preserve the existing dark-cyan intelligence-console identity, but evolve the composition and information architecture. Do not blend in unrelated visual styles.

Palette:
- Canvas: #020306 to #0A0A0F (near-black, not navy gradient).
- Elevated surface: #0E1016 at 72–80% opacity; use sparingly.
- Primary text: #F1F5F6 / #E8EAED.
- Secondary text: rgba(232,234,237,.68); muted metadata: rgba(232,234,237,.42).
- Brand cyan: #00F6FF (official brand) with repository accent #00D4FF. Use cyan for focus, links, selected states, orbital traces and key data emphasis, not as a blanket glow.
- Neutral borders: rgba(255,255,255,.10); dividers: rgba(255,255,255,.08).
- Data semantics: green = nominal/available; amber = degraded, estimated or stale; red = unavailable/critical event; cyan = selected/active; orange = fire data. These are semantic data colors, not decorative gradients.

Typography:
- Inter for all headings and body copy.
- JetBrains Mono for coordinates, timestamps, source IDs, status labels and compact telemetry.
- No serif, display, decorative or novelty fonts.

Geometry and surfaces:
- Editorial/technical grid, strong asymmetry, clear negative space, precise alignment and fine 1px rules.
- Panels may use restrained dark glass, subtle specular edge and controlled blur. Avoid the generic frosted-glass-card wall.
- Square or modest radii for marketing sections and CTAs; app-panel radius may follow the 16px repository token. Do not round every element into pills.
- Strong hierarchy: large typographic hero, small mono section indices, concise captions, carefully composed data tables and map overlays.
- No random neon-green, purple, pink, gold, gradients or new color families.

Motion:
- Slow, deliberate orbital rotation, low-amplitude telemetry pulses and a restrained scan sweep.
- Keep all motion subordinate to content; never use constant flashing or excessive parallax.
- Respect prefers-reduced-motion and retain a static, complete visual state.
- Use repository transition timing: 150ms fast and 300ms smooth; long orbital movement is ambient only.

## 5. Landing-page information architecture

1. Header: canonical GEV logo asset; concise navigation to Platform, Signal layers, Architecture, Data integrity and Source. Primary CTA: “Explore the source” linking to https://github.com/MSA-83/gods-eye-view. Secondary CTA: “Run locally” linking to the repository setup documentation. Do not use href="#" placeholders.
2. Hero: left editorial copy with the brand line and a concrete value proposition; right a large, visually convincing globe scene. The globe should feel like a real geospatial instrument: atmospheric limb, land/ocean texture, topographic/imagery cues, orbital arcs, geographic graticule, selected asset markers and restrained telemetry callouts. Do not use a generic Unsplash Earth photo, emoji globe or flat circular placeholder. The visual may be a crafted static illustration of the actual product experience, but must not claim to be a live session unless it is connected to live data.
3. Capability strip: open source, local-first, source-inspectable, extensible; avoid unverifiable metrics.
4. Signal-layer explorer: grouped capabilities for Aviation, Maritime, Orbital, Earth & environment, Public infrastructure, Imagery and RF/SDR. Pair examples with source names and access notes where useful. Do not overstate global coverage or continuous refresh.
5. Analyst workflow: query → inspect → compare → replay → annotate/share. Show how voice, timeline, selection and Director annotations fit together. Distinguish implemented capabilities from aspirational ideas.
6. Data integrity / provenance: a sophisticated source ledger or feed-health composition with source, last update/freshness, coverage, attribution, estimate/fallback and uncertainty labels. Sample values must be explicitly marked illustrative.
7. Architecture: local browser + local Node service + public feeds / optional BYO provider keys. Show remote/edge/cloud as an optional deployment pattern only, with explicit caveats; do not show Cloudflare sharing or AWS production hosting as live by default.
8. Responsible use: asset/event/infrastructure-centric, not person-centric; source licensing and uncertainty; not for safety-critical decisions.
9. Final CTA: inspect the MSA-83 repository, read setup instructions, contribute. Footer should distinguish this fork from the upstream project where necessary.

## 6. Composition and responsive behavior

- Desktop target: 1440px-wide editorial canvas, 12-column grid, wide margins, hero globe occupying roughly half the first viewport. Use a layered composition rather than a conventional SaaS hero with a giant centered card.
- Tablet: collapse navigation cleanly; maintain globe focal point and reduce overlay density without deleting important information.
- Mobile: single-column flow, compact navigation, readable typography, globe remains visible as a contained hero visual, telemetry labels collapse to a small number of legible callouts. No horizontal overflow.
- Ensure visible focus states, semantic link/button contrast, sensible touch targets and text alternatives for decorative map visuals.
- Use section anchors and real repository destinations. No dead buttons, fake login, pretend download, empty anchors or non-functional demo controls.

## 7. Copy and content rules

Preferred language: precise, confident, curious, evidence-first. Use verbs such as inspect, trace, compare, replay, annotate, query and extend.
Avoid: “AI-powered everything”, “military-grade”, “real-time everything”, “complete global coverage”, “100% accurate”, “all-seeing”, “track anyone”, “unlimited live data”, or any promise not established in source.
Avoid unsupported user counts, star counts, aircraft totals, satellite totals, uptime, latency, accuracy, security certifications and production-readiness claims.
Use “live”, “near-real-time”, “periodic”, “historical”, “estimated” and “illustrative” precisely.

## 8. Required output quality

Produce a complete, high-fidelity, sophisticated landing-page draft, not a wireframe or generic template. Include meaningful long-form information architecture, a distinct hero composition, nuanced typography, real data/source labels, visual hierarchy, polished responsive layouts, and non-trivial but restrained interaction states. Keep the existing GEV dark-cyan brand system. The canonical logo must be rendered from the supplied Brand Asset, not recreated with text, emoji, initials or an invented SVG. All links must point to real destinations. Never invent live data.
