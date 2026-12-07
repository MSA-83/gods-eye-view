# Archived OpenAQ adapters

Archived 2026-12-07. The lowercase client and server adapters were superseded by the current hourly air-quality pipeline. Repository search found no production imports of the lowercase server adapter; it was not registered by the active local provider plugin. The lowercase client adapter only had its own obsolete test.

The active client implementation is `src/layers/airQuality/openAq.js` and the active server proxy is `server/providers/openAq.js`, serving `/api/air-quality/openaq`.

The .txt snapshots are retained for provenance and are intentionally outside the src/ and server/ unit-test roots.
