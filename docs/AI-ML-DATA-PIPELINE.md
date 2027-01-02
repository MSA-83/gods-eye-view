# GEV research archive and AI/ML datasets

**Status:** content-addressed local archive and dataset builder implemented with evidence-lineage v2 checks; Cloudflare sync is optional and requires a rotated server token.

Product architecture, domain records, governance gates and the first GNSS research vertical slice are specified in [`GEV-RESEARCH-LAB.md`](./GEV-RESEARCH-LAB.md). That document distinguishes implemented archive capabilities from proposed registry, annotation, experiment and model-management features.

## Data flow

```text
GEV read-only provider routes
  ├── NOAA SWPC
  ├── UCDP GED
  ├── Copernicus STAC metadata
  └── OpenAQ
       │ explicit analyst-triggered capture
       ▼
.gev-research/archive/<source>/<year>/<month>/<sha256>.json
       │ append-only manifest.jsonl
       ├── optional small-capture sync -> gev-research-api -> EU D1
       ▼
npm run research:archive -- build --name <dataset>
       ▼
.gev-research/datasets/<name>/
  ├── samples.jsonl
  └── manifest.json
```

The archive is local-first. Captures are never silently committed to Git. The `.gev-research/` directory is gitignored. Files are created with owner-only permissions where supported. A capture is deduplicated by the SHA-256 of canonicalized, redacted JSON.

## Capture

Start GEV locally, then use an explicit capture command:

```bash
npm run research:archive -- capture --source noaa-swpc
npm run research:archive -- capture --source ucdp-ged --query "startDate=2025-11-01&endDate=2025-11-30"
npm run research:archive -- capture --source copernicus-dataspace-stac --query "bbox=5,50,6,53&datetime=2025-01-01T00:00:00Z/2025-01-31T23:59:59Z"
npm run research:archive -- capture --source openaq --query "view=5,50,6,53,5.5,51.5&parameter=PM2.5"
```

The base URL defaults to `http://127.0.0.1:4173`. It must be loopback; the CLI does not fetch arbitrary remote URLs. Query parameter names associated with credentials are rejected. Provider keys remain server-side in GEV. An unavailable provider returns an error and does not create an archive record.

Supported source IDs: `noaa-swpc`, `ucdp-ged`, `copernicus-dataspace-stac`, `openaq`. Query parameters must match the corresponding provider's current API contract. Capture does not bypass provider authentication, quotas, licence terms or rate limits.

## Dataset build

```bash
npm run research:archive -- build --name gev-osint-v1
```

The builder:

- validates each append-only manifest entry and verifies capture metadata plus the canonical redacted-payload SHA-256;
- extracts records from known provider response collections;
- creates stable sample IDs from source, record identity and record content; records without provider IDs use a content-derived fallback, not array position;
- excludes exact coordinates and geometry from ML feature rows;
- keeps row-scoped source provenance with each sample, including upstream product URL, source version/type, licence, attribution, retrieval time and row record ID; aggregate product timestamps are never promoted to row event times;
- keeps event time, publication/issue time and retrieval time in separate fields;
- leaves labels explicitly null and `label_status=unlabelled`;
- assigns chronological 70/15/15 train/validation/test splits only when at least 20 samples have usable event times; otherwise records remain `unassigned`;
- writes a SHA-256 dataset manifest with source request/URL/version/licence lineage, selection policy, feature-schema version, split policy and optional repository commit.
- refuses to reuse an existing dataset name; dataset names are immutable version identifiers.

No source event type, anomaly score, claim status or analyst inference is automatically converted into a ground-truth ML label. Human-reviewed labels require their own provenance and review status before supervised training.

## Cloudflare D1 sync

Remote sync is intentionally optional. It sends a single capture to the existing isolated EU Worker/D1 using the existing authenticated `POST /v1/ingest` route:

```bash
GEV_RESEARCH_API_URL=https://gev-research-api.sentinel-x-gateway.workers.dev
GEV_RESEARCH_API_TOKEN=<rotated-token>
npm run research:archive -- sync <payload-sha256>
```

Set secrets only in the server's private environment or ignored `.env`; never use `VITE_*`, browser storage, source code, fixtures, GitHub Actions logs or command-line arguments. The CLI refuses non-HTTPS API URLs. The Worker accepts at most 64 KiB per request; the client caps inline evidence at 52 KiB to leave room for JSON envelope overhead. Larger captures remain safely in the local archive and are not truncated or partially synced. R2/object-storage upload is a separate future extension.

**Credential hygiene:** the previous Worker bearer token was exposed in conversation history and must be considered compromised. Do not configure that value. Rotate the Worker secret before enabling remote sync, then put the replacement in the private local environment. The Worker health endpoint is public; an unauthenticated 401 from ingest is expected.

## Verified dataset readiness snapshot — 2026-12-08

The local `gev-osint-v1` dataset currently contains 44 samples from `noaa-swpc`. All 44 have `label=null`, `label_status=unlabelled`, and `split=unassigned`. All 44 have `published_at` and `retrieved_at`; none has a record-level `event_time`. The dataset manifest therefore correctly assigns no train/validation/test samples. The SWPC source envelope contains a product-level latest timestamp, but that aggregate timestamp is not copied onto every alert row as if it were the event time of each record. No model has been trained from this dataset.

This is a provenance-preserving but not training-ready dataset. To advance it, identify a defensible record-level event-time field or retain the unknown state, then define and independently adjudicate labels with supporting evidence. Do not manufacture event times or infer labels from the same contextual feed.

## Data semantics and limitations

- Raw capture is a redacted provider response, not necessarily the byte-for-byte upstream HTTP body. `payloadSha256` hashes canonicalized, redacted JSON stored in the archive. It proves archive-payload identity, not upstream byte identity, provider authenticity or transport integrity. The legacy `provenance.rawSha256` field is intentionally not populated.
- Event time, publication time and retrieval time remain distinct. Missing event time is unknown; product-level aggregate timestamps are not row-level event times.
- Missing observations are not negative observations.
- A source assertion is not a verified conclusion. Contradictions and alternative explanations must remain represented.
- The ML dataset is a feature export, not a trained model, validated classifier or proof of predictive performance.
- Current build exports exact coordinates only in the restricted local raw archive; model features omit exact coordinates and geometry by default.
- Source licences differ. Review provider and underlying dataset terms before redistribution, external training, commercial use or sharing a derived dataset.
- Local archive storage is not encrypted by this application. Protect the Android device, use OS-level device encryption and back up the archive only to an approved private destination.

## Verification

Run the deterministic archive tests:

```bash
node --test server/research/archive.test.mjs
npm run doctor -- --json
npm run research:archive
```

The archive tests use synthetic fixtures and verify manifest shape, row-level timestamp isolation, stable fallback identity, hash checks and immutable dataset names. A live provider capture is a separate operational run and must be recorded with its resulting capture hash and provider response status.

## Evidence-lineage v2 contract

Each capture manifest row binds the relative content-addressed path to `sourceId`, `retrievedAt`, `payloadSha256`, byte and record counts, source URL/version/type, licence, attribution, optional record/event/publication timestamps, and the redacted request descriptor. `readManifest` rejects malformed JSON, unsafe paths, mismatched source/path identity, invalid digests, invalid counts and invalid retrieval timestamps. Dataset construction also checks capture schema, source identity, retrieval time, byte count, record count and payload digest against the manifest before feature extraction. Missing capture files are fatal.

The dataset manifest includes source capture lineage and explicit selection/split policy. `createdAt` is build metadata and therefore varies between builds; `datasetSha256` is the deterministic hash of the exact `samples.jsonl` bytes. A dataset name can be created once only. To produce a new version, use a new name (for example `gev-osint-v2`).

The current chronological split remains a minimal baseline, not a leakage-safe research split: it has no embargo, geographic holdout, source-family grouping or cross-source syndicated-record grouping. This dataset remains unlabelled and is not approved for supervised model training.
