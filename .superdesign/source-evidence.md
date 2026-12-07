# GEV Landing Page — Source Evidence Brief

Snapshot date: 2026-12-07. This is a compact, traceable content brief derived from the repository documentation. The repository and its DATA_SOURCES.md file remain authoritative for implementation, licensing and attribution details. Do not treat this summary as a substitute for provider terms.

## Product identity and runtime

- God's Eye View is an open-source, browser-based spatial intelligence and geospatial exploration application built around a photorealistic 3D globe. Evidence: README.md lines 1-55; package.json description and Cesium dependency.
- It runs locally with Node.js 24 or 26 and can be started with npm ci / npm run dev. Evidence: README.md lines 121-210 and package.json engines/scripts.
- The project exposes a local MCP server and has voice, scene query, timeline, annotations and data-layer workflows. Evidence: README.md lines 377-437, 532-562; package.json mcp script.
- The MSA-83 repository is the requested fork/source destination: https://github.com/MSA-83/gods-eye-view. Do not describe it as the upstream official site.

## Signal groups and documented source examples

| Capability | Documented source examples | Content constraints |
|---|---|---|
| Aviation | OpenSky Network; adsb.lol fallback; military ADS-B | Feeds may be unavailable or fallback; do not imply fixed global counts |
| GNSS integrity | adsb.lol aircraft-reported integrity facts; GPSJAM aggregation where configured | Regional indicators only; anomalies do not confirm jamming or spoofing |
| Maritime | AISStream.io | Provider availability and key requirements vary |
| Orbital | CelesTrak OMM/SATCAT; SGP4 propagation | Satellite element data and computed positions are not a live telemetry feed |
| Earthquakes | USGS | Feed cadence and event completeness vary |
| Fires | NASA FIRMS active-fire detections; WFIGS/NIFC perimeters | Detection and perimeter products are different datasets; terms/attribution apply |
| Weather | NOAA GFS; ECMWF IFS; NOAA nowCOAST radar, satellite and lightning; NHC/CPHC and JTWC advisories | Forecasts, observed imagery and advisory products are distinct; update cadence varies |
| Public infrastructure | OpenStreetMap; municipal and transport-agency camera feeds; GTFS-Realtime; public ports and infrastructure datasets | Coverage is regional; camera poses may be estimates; attribution and local terms apply |
| Street-level imagery | Mapillary, KartaView, Panoramax and provider-specific sources | Per-image licensing and attribution must be respected |
| Recent imagery | Copernicus Sentinel-2 STAC and USGS Landsat STAC discovery | Availability, processing and licensing depend on source and product |
| RF / SDR | User-connected Software Defined Radio hardware and local receiver input | User hardware and local configuration required; do not imply a built-in global RF sensor network |

Evidence: README.md lines 438-495; DATA_SOURCES.md lines 14-220, 315-419 and 420-525. Weather-specific source notes: DATA_SOURCES.md lines 634-790.

## Trust, safety and licensing

- The app distinguishes source availability, stale data and fallback behavior; these should be visible in the interface rather than hidden behind a generic “live” badge. Evidence: README.md lines 377-437 and source-specific notes in DATA_SOURCES.md.
- Mapped ALPR cameras are locations/tags only, not plate data or video. Evidence: README.md layer description around lines 438-495 and DATA_SOURCES.md ALPR section around lines 461-487.
- The project is asset-, event-, infrastructure- and system-centric. It does not build named-person search, face recognition or individual tracking. Evidence: README.md lines 693-716.
- The app is an exploratory visualization, not a navigation or safety-critical operational system. Data may be delayed, incomplete, modeled, inferred or wrong. Verify important facts with authoritative sources. Evidence: README.md lines 693-716.
- The application code is MIT licensed, but bundled/live data sources retain their own licenses, terms and attribution requirements. Evidence: README.md lines 693-716; DATA_SOURCES.md lines 1-220 and 420-525.
- Some datasets have non-commercial or opt-in restrictions. Do not claim that all content is commercially reusable or universally redistributable. Evidence: DATA_SOURCES.md lines 420-525.

## Deployment truth

- The baseline is local-first. The local server binds to localhost by default; LAN exposure is an explicit opt-in with security implications. Evidence: README.md lines 680-692.
- Cloudflare sharing remains disabled for this launcher. Do not depict Cloudflare Tunnel or public remote access as a current default capability. Evidence: README.md lines 680-692 and SECURITY.md.
- AWS/Cloudflare infrastructure can be described only as optional deployment patterns if separately configured and verified. Do not present them as a shipped default, hosted GEV product or production certification.

## External brand reference

- Official upstream site: https://godseyeview.ai/ (scraped 2026-12-07 for brand and product-positioning context).
- Official brand palette observed there: near-black background, cyan #00F6FF, white text; Inter and JetBrains Mono; restrained square-corner technical layout.
- Upstream project repository: https://github.com/bilawalsidhu/gods-eye-view. It is a reference for upstream product facts, not the target fork link.
- Target fork/source CTA: https://github.com/MSA-83/gods-eye-view.
