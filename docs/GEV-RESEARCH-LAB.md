# GEV Research Lab — AI/ML Research and Experimentation

**Status:** architecture proposal grounded in the existing local research archive and provider/evidence contracts. This document does not claim that a model-training service, registry, or automated inference pipeline is implemented.

## Product boundary

GEV Research Lab is the research and reproducibility workspace connected to the existing globe-first analyst experience. It supports public-source acquisition, retrospective analysis, dataset curation, hypothesis testing, feature engineering, model experimentation, evaluation, and analyst review.

It is an analytical and documentary system. It is not a tactical command-and-control system, an autonomous tasking engine, or a mechanism for operational targeting. AI/ML output is an inspectable research signal, never source evidence or an automatically promoted conclusion.

The existing Cesium globe, layer contracts, and analyst query engine remain the presentation foundation. Research Lab adds inspectable lineage and experiment records; it must not replace the globe or duplicate the current layer/data architecture.

## Existing implementation to reuse

- `server/research/archive.js` and `scripts/research-archive.mjs`: local-first, content-addressed capture archive, SHA-256 manifests, redaction, duplicate handling, feature export and dataset build.
- `docs/AI-ML-DATA-PIPELINE.md`: current capture/build commands, data semantics, Cloudflare sync boundary and verification procedure.
- `server/providers/common/osintEvidence.js`: shared provenance envelope and source-health classification, currently adopted by NOAA SWPC, UCDP GED, OpenAQ and Copernicus STAC server adapters.
- `src/data/analystEngine.js`: existing deterministic query/filter engine over layer data. It is not a model trainer or model registry.
- Existing provider/layer interfaces and Cesium globe: research outputs should be exposed as reviewable analytical overlays or records through these seams.

## Research lifecycle

1. **Research question:** state the question, scope, intended decision context, and what would falsify the hypothesis.
2. **Hypotheses:** register competing explanations, including a null/benign explanation. Do not encode one explanation as the expected answer.
3. **Source assessment:** record source identity, original publisher, licence, access conditions, independence/derivation, coverage and known bias.
4. **Capture:** explicitly retrieve permitted public data into the local archive. Preserve source URL, retrieval time, publication time, event time, version and content hash separately.
5. **Normalization:** validate source schema and timestamps. Keep original values and source-specific uncertainty; never invent missing observations.
6. **Dataset version:** freeze the selected records and feature definitions. Store manifest, checksums, inclusion/exclusion rules, label-set version and provenance references.
7. **Annotation/adjudication:** human-reviewed labels require an annotator, timestamp, guideline version, confidence, rationale and supporting evidence references. Disagreements remain visible.
8. **Feature engineering:** deterministic, versioned transforms with units, missingness semantics, leakage review and source lineage.
9. **Baseline and experiments:** establish simple statistical baselines before complex models. Record code commit, environment, seed, parameters, dataset hash, feature-set hash and split strategy.
10. **Evaluation:** use temporal and, where appropriate, geographic holdouts. Report class balance, calibration, precision/recall, false-positive rate, confusion matrix, uncertainty and error slices. Compare against baseline and alternative explanations.
11. **Model record:** publish a model card and reproducibility manifest with intended use, excluded use, training data, limitations, evaluation scope and artifact checksum.
12. **Analyst review:** display the result as a derived layer/record with confidence and lineage. Require human review before any claim is promoted into the evidence/claim ledger.

## Domain records and relationships

| Record              | Purpose                                         | Required lineage                                                                                 |
| ------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `research_project`  | Research workspace and scope                    | Owner, objective, scope, created time, status                                                    |
| `research_question` | Falsifiable question                            | Project ID, question text, scope and success criteria                                            |
| `hypothesis`        | One competing explanation                       | Question ID, statement, assumptions, falsification criteria                                      |
| `source_snapshot`   | Captured source response or file                | Source ID, URL, licence, source version, event/published/retrieved times, SHA-256                |
| `evidence_record`   | Normalized source observation/assertion/context | Snapshot ID, source record ID, provenance envelope, uncertainty and geometry/time precision      |
| `dataset_version`   | Immutable curated sample set                    | Snapshot/evidence IDs, manifest hash, selection rules, label-set and feature-set versions        |
| `label_set`         | Versioned annotation taxonomy and guidance      | Taxonomy version, definitions, adjudication policy                                               |
| `annotation`        | Human label or adjudication                     | Sample ID, label, annotator, time, guideline version, confidence, rationale, evidence references |
| `feature_set`       | Deterministic feature schema and transforms     | Source fields, transform version, units, missing-value policy, code commit                       |
| `experiment_run`    | Reproducible baseline/model experiment          | Dataset/feature hashes, code commit, environment, seed, parameters, split definition             |
| `model_version`     | Trained model artifact and card                 | Experiment ID, artifact SHA-256, model type/version, intended/excluded use                       |
| `evaluation_report` | Held-out evaluation                             | Model ID, split hash, metrics, uncertainty, error analysis, limitations                          |
| `inference_record`  | Derived output for a bounded input/time/area    | Model ID, input dataset/feature hash, output, uncertainty, timestamp, lineage                    |
| `analyst_review`    | Human interpretation of model output            | Inference ID, reviewer, decision, rationale, supporting/contradicting evidence                   |

Relationships are explicit: project → question → hypotheses; source snapshot → evidence record → dataset version; dataset version + feature set → experiment run → model version → evaluation report → inference record → analyst review. No model output may point directly to a source URL as if it were source evidence; it must point through the exact captured and normalized records used as input.

## Minimum reproducibility manifest

Each dataset and experiment must be reconstructable from a versioned manifest containing at least:

- stable ID and schema version;
- creation timestamp and repository commit;
- source IDs, original URLs, licences, source versions and capture hashes;
- selected evidence/sample IDs and explicit exclusions;
- event, publication and retrieval time semantics;
- label taxonomy and adjudication version, including unlabelled/disputed states;
- feature definitions, units, transform code version and missingness policy;
- train/validation/test assignment and split rationale;
- random seed, runtime/library versions and experiment parameters;
- model artifact checksum and evaluation-report checksum, where applicable.

A hash proves that the stored artifact has not changed relative to that hash. It does not prove that the upstream publisher was truthful or that the sample is ground truth.

## Dataset and model quality gates

- Do not train a supervised model while labels are null, unadjudicated or derived from the same model output being evaluated.
- Do not use random row splits for time-dependent event data where future information can leak into training. Use chronological splits and a documented embargo; add geographic holdouts when spatial generalization is claimed.
- Keep source families and syndicated copies grouped to prevent near-duplicate leakage across splits.
- Compare against a transparent baseline and a null/benign explanation.
- Report false positives and false negatives in the units that matter to the research question; do not report accuracy alone for imbalanced data.
- Preserve missingness, coverage gaps, location precision and temporal precision. A missing feed is not a negative event.
- Track model drift and source/schema drift separately. A source outage must not silently look like a model anomaly.
- Require analyst review before a model-derived result enters a claim ledger as an inference or conclusion.

## First vertical slice: GNSS integrity and anomaly research

**Purpose:** retrospective, evidence-linked analysis of GNSS quality anomalies and competing explanations. This is a research workflow, not live operational detection or a jamming/spoofing attribution system.

1. Start from the existing GNSS integrity observations and their exact source lineage.
2. Capture relevant contextual public data (for example NOAA SWPC space-weather products) as separate context records.
3. Preserve observation time, publication time and retrieval time independently; record geographic precision and receiver/device context where lawful and available.
4. Build a versioned sample set with labels initially `unlabelled`; define a reviewed taxonomy only after inspecting actual coverage and ground-truth availability.
5. Compare benign explanations (receiver/environmental effects, multipath, obstruction, constellation geometry, data gaps, hardware/software changes) with interference hypotheses.
6. Establish statistical baselines and false-positive rates before attempting supervised ML.
7. Treat correlation with space weather as contextual association only. NOAA SWPC correlation alone cannot establish GNSS jamming or spoofing.
8. Display outputs on the existing globe as retrospective analytical overlays with confidence, coverage caveats and direct links to source evidence.

The first milestone is dataset readiness and reproducible baseline evaluation, not a trained classifier. The verified local `gev-osint-v1` snapshot contains 44 `noaa-swpc` samples; all labels are null/unlabelled, all splits are unassigned, all records have publication and retrieval times, and no record has a row-level event time. The source envelope’s product-level latest timestamp is deliberately not copied to every alert row. This dataset is not training-ready; see `docs/AI-ML-DATA-PIPELINE.md` for the verified readiness snapshot.

## Deployment and cost policy

- Local-first archive and deterministic tests are the default.
- Existing Cloudflare Worker/D1 sync remains optional, small-payload and explicitly invoked. It is not required for local dataset work.
- Do not introduce paid GPU training, managed ML endpoints, object storage, queues, scheduled jobs or new cloud services as part of this design without a separately verified zero-cost entitlement and explicit approval.
- Do not start Brainbase/third-party agent runs while their zero-cost entitlement is unverified. A configured orchestration or zero credit limit is not proof that execution is free.
- Do not expose credentials in client code, logs, manifests, datasets or model artifacts.

## Acceptance criteria for the first Research Lab milestone

1. A research question and competing hypotheses can be stored with stable IDs.
2. Captured records resolve to source snapshots with hashes, licences and distinct time fields.
3. Dataset versions are immutable and include selection rules and full evidence lineage.
4. Labels can remain unlabelled or disputed; human adjudication is attributable and versioned.
5. Feature and experiment manifests are deterministic and reproducible from the repository commit and dataset hash.
6. Evaluation includes temporal leakage checks, baseline comparison, uncertainty and false-positive analysis.
7. Analyst UI can inspect inference → model → experiment → dataset → evidence without losing source lineage.
8. Existing globe, layers and analyst engine remain functional; no tactical tasking or autonomous promotion is introduced.

## Current implementation status

Implemented: local content-addressed archive, capture CLI, redaction, append-only manifest with validated lineage metadata, row-scoped provenance, record-stable fallback IDs, payload-hash verification, immutable dataset names, dataset selection/split lineage and feature export. The archive digest identifies canonical redacted JSON, not upstream raw HTTP bytes.

Still not implemented: persistent research project/question/hypothesis registry, annotation UI, central dataset version registry, feature-set registry, leakage-resistant temporal/spatial/source-family split policies, UCDP snapshot importer, experiment runner, model artifact registry, model cards UI, inference lineage UI and analyst review workflow.
