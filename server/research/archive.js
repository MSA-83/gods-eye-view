import { createHash, randomUUID } from 'node:crypto';
import {
  appendFile,
  mkdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { createProvenanceEnvelope } from '../providers/common/osintEvidence.js';

export const ARCHIVE_SCHEMA_VERSION = 1;
export const MAX_CAPTURE_BYTES = 8 * 1024 * 1024;
const SOURCE_TYPES = new Set([
  'observation',
  'source-assertion',
  'context',
  'derived',
]);
const SECRET_KEY =
  /(?:api.?key|access.?token|auth(?:orization)?|bearer|client.?secret|cookie|credential|password|private.?key|refresh.?token|signed.?url|^token$|^secret$|^signature$|^sig$)/i;
const COORDINATE_KEY =
  /^(?:lat|lon|lng|latitude|longitude|coordinates?|geometry|position|bbox)$/i;

function validateOptionalManifestMetadata(row) {
  if (
    row.request != null &&
    (typeof row.request !== 'object' || Array.isArray(row.request))
  ) {
    throw new TypeError('invalid_manifest_metadata');
  }

  for (const key of [
    'sourceUrl',
    'sourceVersion',
    'sourceType',
    'license',
    'attribution',
    'recordId',
    'eventTime',
    'publishedAt',
  ]) {
    if (!Object.hasOwn(row, key)) continue;
    if (row[key] != null && typeof row[key] !== 'string') {
      throw new TypeError('invalid_manifest_metadata');
    }
  }

  if (
    Object.hasOwn(row, 'sourceType') &&
    row.sourceType != null &&
    !SOURCE_TYPES.has(row.sourceType)
  ) {
    throw new TypeError('invalid_manifest_metadata');
  }
  for (const key of ['eventTime', 'publishedAt']) {
    if (
      Object.hasOwn(row, key) &&
      row[key] != null &&
      !Number.isFinite(Date.parse(row[key]))
    ) {
      throw new TypeError('invalid_manifest_metadata');
    }
  }

  if (Object.hasOwn(row, 'sourceUrl') && row.sourceUrl != null) {
    try {
      createProvenanceEnvelope({
        sourceId: row.sourceId,
        sourceUrl: row.sourceUrl,
        retrievedAt: row.retrievedAt,
        sourceVersion: row.sourceVersion,
        sourceType: row.sourceType,
        license: row.license,
        attribution: row.attribution,
        recordId: row.recordId,
        eventTime: row.eventTime,
        publishedAt: row.publishedAt,
      });
    } catch {
      throw new TypeError('invalid_manifest_metadata');
    }
  }
}

export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value))
    return '[' + value.map(canonicalJson).join(',') + ']';
  return (
    '{' +
    Object.keys(value)
      .sort()
      .map((key) => JSON.stringify(key) + ':' + canonicalJson(value[key]))
      .join(',') +
    '}'
  );
}

export function isCapturePayloadHashValid(capture, expectedHash) {
  return (
    typeof expectedHash === 'string' &&
    capture?.payloadSha256 === expectedHash &&
    createHash('sha256')
      .update(canonicalJson(capture.payload))
      .digest('hex') === expectedHash
  );
}

export function isCaptureManifestRowValid(capture, row) {
  if (
    capture?.schemaVersion !== ARCHIVE_SCHEMA_VERSION ||
    capture.source?.id !== row?.sourceId ||
    capture.provenance?.retrievedAt !== row?.retrievedAt ||
    capture.payloadSha256 !== row?.payloadSha256 ||
    capture.payloadBytes !== row?.payloadBytes ||
    capture.recordCount !== row?.recordCount
  ) {
    return false;
  }
  if (
    row?.schemaVersion != null &&
    row.schemaVersion !== ARCHIVE_SCHEMA_VERSION
  ) {
    return false;
  }
  const optionalMatches =
    (!Object.hasOwn(row, 'sourceUrl') ||
      capture.source?.sourceUrl === row.sourceUrl) &&
    (!Object.hasOwn(row, 'sourceVersion') ||
      (capture.source?.sourceVersion || null) ===
        (row.sourceVersion || null)) &&
    (!Object.hasOwn(row, 'sourceType') ||
      capture.provenance?.sourceType === row.sourceType) &&
    (!Object.hasOwn(row, 'license') ||
      (capture.source?.license || null) === (row.license || null)) &&
    (!Object.hasOwn(row, 'attribution') ||
      (capture.source?.attribution || null) === (row.attribution || null)) &&
    (!Object.hasOwn(row, 'recordId') ||
      (capture.provenance?.recordId || null) === (row.recordId || null)) &&
    (!Object.hasOwn(row, 'eventTime') ||
      (capture.provenance?.eventTime || null) === (row.eventTime || null)) &&
    (!Object.hasOwn(row, 'publishedAt') ||
      (capture.provenance?.publishedAt || null) ===
        (row.publishedAt || null)) &&
    (!Object.hasOwn(row, 'request') ||
      canonicalJson(capture.request) === canonicalJson(row.request));
  if (row?.schemaVersion != null) {
    const requiredMetadata = [
      'sourceUrl',
      'sourceVersion',
      'sourceType',
      'license',
      'attribution',
      'recordId',
      'eventTime',
      'publishedAt',
      'request',
    ];
    return (
      requiredMetadata.every((key) => Object.hasOwn(row, key)) &&
      optionalMatches &&
      typeof row.sourceUrl === 'string' &&
      typeof row.sourceType === 'string' &&
      SOURCE_TYPES.has(row.sourceType) &&
      (row.request == null ||
        (typeof row.request === 'object' && !Array.isArray(row.request)))
    );
  }
  return optionalMatches;
}

function redactText(value) {
  return value
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]')
    .replace(/(https?:\/\/)[^/@\s]+@/gi, '$1')
    .replace(
      /(^|[?&])((?:api[_-]?key|access[_-]?token|token|secret|authorization|auth|password|signature|sig|credential|cookie)=)[^&#\s]+/gi,
      '$1$2[REDACTED]',
    );
}

export function redactSecrets(value, depth = 0) {
  if (depth > 12) return '[depth-limit]';
  if (Array.isArray(value)) {
    return value.slice(0, 10000).map((item) => redactSecrets(item, depth + 1));
  }
  if (typeof value === 'string') return redactText(value);
  if (!value || typeof value !== 'object') return value;
  const output = {};
  for (const [key, item] of Object.entries(value)) {
    if (SECRET_KEY.test(key)) continue;
    output[key] = redactSecrets(item, depth + 1);
  }
  return output;
}

export function createCapture(
  input,
  { now = () => new Date().toISOString() } = {},
) {
  if (
    input.request != null &&
    (typeof input.request !== 'object' || Array.isArray(input.request))
  )
    throw new TypeError('capture_request_must_be_an_object');
  const payload = redactSecrets(input.payload);
  const serialized = canonicalJson(payload);
  const payloadBytes = Buffer.byteLength(serialized);
  if (payloadBytes > MAX_CAPTURE_BYTES)
    throw new RangeError('capture_payload_too_large');
  const payloadSha256 = createHash('sha256').update(serialized).digest('hex');
  const provenance = createProvenanceEnvelope({
    sourceId: input.sourceId,
    sourceUrl: input.sourceUrl,
    retrievedAt: input.retrievedAt || now(),
    sourceVersion: input.sourceVersion,
    sourceType: input.sourceType || 'observation',
    license: input.license,
    attribution: input.attribution,
    recordId: input.recordId,
    eventTime: input.eventTime,
    publishedAt: input.publishedAt,
  });
  return Object.freeze({
    schemaVersion: ARCHIVE_SCHEMA_VERSION,
    source: {
      id: provenance.sourceId,
      title: input.title,
      publisher: input.publisher || null,
      sourceUrl: provenance.sourceUrl,
      sourceVersion: provenance.sourceVersion || null,
      license: provenance.license || null,
      attribution: provenance.attribution || null,
    },
    provenance,
    request: input.request == null ? null : redactSecrets(input.request),
    payload,
    payloadSha256,
    payloadBytes,
    recordCount: extractRecords(payload).length,
  });
}

function safeSourceId(value) {
  if (typeof value !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    throw new TypeError('invalid_source_id');
  }
  return value;
}

async function atomicWrite(filePath, content) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporary = filePath + '.' + randomUUID() + '.tmp';
  await writeFile(temporary, content, { flag: 'wx', mode: 0o600 });
  await rename(temporary, filePath);
}

function captureManifestRow(relativePath, capture) {
  return {
    path: relativePath,
    sourceId: capture.source.id,
    retrievedAt: capture.provenance.retrievedAt,
    payloadSha256: capture.payloadSha256,
    payloadBytes: capture.payloadBytes,
    recordCount: capture.recordCount,
    sourceUrl: capture.provenance.sourceUrl,
    sourceVersion: capture.provenance.sourceVersion || null,
    sourceType: capture.provenance.sourceType,
    license: capture.provenance.license || null,
    attribution: capture.provenance.attribution || null,
    recordId: capture.provenance.recordId || null,
    eventTime: capture.provenance.eventTime || null,
    publishedAt: capture.provenance.publishedAt || null,
    request: capture.request,
    schemaVersion: capture.schemaVersion,
  };
}

async function appendCaptureManifest(rootDir, relativePath, capture) {
  await appendFile(
    path.join(rootDir, 'manifest.jsonl'),
    JSON.stringify(captureManifestRow(relativePath, capture)) + '\n',
    { mode: 0o600 },
  );
}

export async function persistCapture(rootDir, capture) {
  const sourceId = safeSourceId(capture?.source?.id);
  if (capture?.schemaVersion !== ARCHIVE_SCHEMA_VERSION)
    throw new TypeError('unsupported_archive_schema');
  const year = capture.provenance.retrievedAt.slice(0, 4);
  const month = capture.provenance.retrievedAt.slice(5, 7);
  const relativePath = path.posix.join(
    'archive',
    sourceId,
    year,
    month,
    capture.payloadSha256 + '.json',
  );
  const filePath = path.join(rootDir, ...relativePath.split('/'));
  await mkdir(rootDir, { recursive: true });
  let existing = false;
  try {
    await stat(filePath);
    existing = true;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (existing) {
    let stored;
    try {
      stored = JSON.parse(await readFile(filePath, 'utf8'));
    } catch {
      throw new Error('archive_capture_invalid');
    }
    if (!isCapturePayloadHashValid(stored, capture.payloadSha256))
      throw new Error('archive_payload_hash_mismatch');
    const payloadBytes = Buffer.byteLength(canonicalJson(stored.payload));
    const recordCount = extractRecords(stored.payload).length;
    if (
      stored.payloadBytes !== payloadBytes ||
      stored.recordCount !== recordCount
    ) {
      throw new Error('archive_capture_metadata_mismatch');
    }
    if (
      !isCaptureManifestRowValid(
        capture,
        captureManifestRow(relativePath, stored),
      )
    ) {
      throw new Error('archive_capture_metadata_mismatch');
    }
    const manifest = await readManifest(rootDir);
    if (manifest.some((row) => row.path === relativePath)) {
      return {
        path: relativePath,
        sha256: capture.payloadSha256,
        deduplicated: true,
      };
    }
    await appendCaptureManifest(rootDir, relativePath, stored);
    return {
      path: relativePath,
      sha256: capture.payloadSha256,
      deduplicated: true,
    };
  }
  await atomicWrite(filePath, JSON.stringify(capture, null, 2) + '\n');
  await appendCaptureManifest(rootDir, relativePath, capture);
  return {
    path: relativePath,
    sha256: capture.payloadSha256,
    deduplicated: false,
  };
}

export async function readManifest(rootDir) {
  let text;
  try {
    text = await readFile(path.join(rootDir, 'manifest.jsonl'), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const rows = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      throw new TypeError('invalid_manifest_json');
    }
    if (
      !row ||
      typeof row !== 'object' ||
      Array.isArray(row) ||
      typeof row.path !== 'string' ||
      !/^archive\/[a-z0-9]+(?:-[a-z0-9]+)*\/\d{4}\/(0[1-9]|1[0-2])\/[a-f0-9]{64}\.json$/.test(
        row.path,
      ) ||
      typeof row.sourceId !== 'string' ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.sourceId) ||
      !/^[a-f0-9]{64}$/.test(row.payloadSha256 || '') ||
      !Number.isSafeInteger(row.payloadBytes) ||
      row.payloadBytes < 0 ||
      !Number.isSafeInteger(row.recordCount) ||
      row.recordCount < 0 ||
      typeof row.retrievedAt !== 'string' ||
      !Number.isFinite(Date.parse(row.retrievedAt)) ||
      row.path.split('/')[1] !== row.sourceId ||
      row.path.split('/')[4] !== row.payloadSha256 + '.json'
    ) {
      throw new TypeError('invalid_manifest_entry');
    }
    if (row.schemaVersion != null) {
      if (
        row.schemaVersion !== ARCHIVE_SCHEMA_VERSION ||
        typeof row.sourceUrl !== 'string' ||
        (row.request != null &&
          (typeof row.request !== 'object' || Array.isArray(row.request)))
      )
        throw new TypeError('invalid_manifest_metadata');
      const requiredMetadata = [
        'sourceUrl',
        'sourceVersion',
        'sourceType',
        'license',
        'attribution',
        'recordId',
        'eventTime',
        'publishedAt',
        'request',
      ];
      if (!requiredMetadata.every((key) => Object.hasOwn(row, key))) {
        throw new TypeError('invalid_manifest_metadata');
      }
      try {
        createProvenanceEnvelope({
          sourceId: row.sourceId,
          sourceUrl: row.sourceUrl,
          retrievedAt: row.retrievedAt,
          sourceVersion: row.sourceVersion,
          sourceType: row.sourceType,
          license: row.license,
          attribution: row.attribution,
          recordId: row.recordId,
          eventTime: row.eventTime,
          publishedAt: row.publishedAt,
        });
      } catch {
        throw new TypeError('invalid_manifest_metadata');
      }
    } else {
      validateOptionalManifestMetadata(row);
    }
    rows.push(row);
  }
  return rows;
}

export function extractRecords(payload) {
  for (const key of [
    'events',
    'items',
    'observations',
    'records',
    'results',
    'readings',
  ]) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  if (payload?.sources && typeof payload.sources === 'object') {
    const rows = [];
    for (const [sourceKey, source] of Object.entries(payload.sources)) {
      const values = Array.isArray(source?.data)
        ? source.data
        : Array.isArray(source?.rows)
          ? source.rows
          : [];
      for (const value of values) {
        rows.push({
          sourceKey,
          ...value,
          provenance: value?.provenance ?? source.provenance ?? null,
        });
      }
    }
    if (rows.length) return rows;
  }
  return [payload];
}

function eventTimestamp(record, fallback) {
  const candidates = [
    record?.eventTime,
    record?.event_time,
    record?.observed_at,
    record?.observedAt,
    record?.time_tag,
    record?.time?.start,
    record?.time?.date,
    record?.datetime?.utc,
    record?.timestamp,
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const ms = Date.parse(candidate);
    if (Number.isFinite(ms)) return new Date(ms).toISOString();
  }
  return fallback || null;
}

function publicationTimestamp(record) {
  const candidates = [
    record?.publishedAt,
    record?.published_at,
    record?.issue_datetime,
    record?.issueDatetime,
    record?.provenance?.publishedAt,
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const ms = Date.parse(candidate);
    if (Number.isFinite(ms)) return new Date(ms).toISOString();
  }
  return null;
}

function safeFeatures(record, depth = 0) {
  if (depth > 8) return null;
  if (Array.isArray(record))
    return record.slice(0, 100).map((item) => safeFeatures(item, depth + 1));
  if (!record || typeof record !== 'object') {
    if (typeof record === 'string') return record.slice(0, 5000);
    return record;
  }
  const output = {};
  for (const [key, value] of Object.entries(record)) {
    if (
      SECRET_KEY.test(key) ||
      COORDINATE_KEY.test(key) ||
      key === 'provenance'
    )
      continue;
    output[key] = safeFeatures(value, depth + 1);
  }
  return output;
}

function sampleRecordId(record) {
  const explicit =
    record?.id ??
    record?.recordId ??
    record?.relid ??
    record?.event_id ??
    record?.stationId;
  if (explicit != null && String(explicit).trim()) return String(explicit);
  const stableRecord = { ...record };
  delete stableRecord.provenance;
  return (
    'sha256:' +
    createHash('sha256').update(canonicalJson(stableRecord)).digest('hex')
  );
}

function recordProvenance(record, capture, recordId) {
  const inherited = record?.provenance || capture.provenance;
  return createProvenanceEnvelope({
    sourceId: inherited.sourceId || capture.provenance.sourceId,
    sourceUrl: inherited.sourceUrl || capture.provenance.sourceUrl,
    retrievedAt: inherited.retrievedAt || capture.provenance.retrievedAt,
    sourceVersion: inherited.sourceVersion || capture.provenance.sourceVersion,
    sourceType: inherited.sourceType || capture.provenance.sourceType,
    license: inherited.license || capture.provenance.license,
    attribution: inherited.attribution || capture.provenance.attribution,
    recordId,
    // Never inherit a product-level aggregate timestamp as a row event time.
    eventTime: eventTimestamp(record, null),
    publishedAt: publicationTimestamp(record),
  });
}

export function buildTrainingSamples(captures) {
  const samples = [];
  for (const capture of captures) {
    const records = extractRecords(capture.payload);
    records.forEach((record, index) => {
      const recordId = sampleRecordId(record);
      const eventTime = eventTimestamp(record, null);
      const provenance = recordProvenance(record, capture, recordId);
      const fingerprintRecord = { ...record };
      delete fingerprintRecord.provenance;
      const fingerprint = createHash('sha256')
        .update(
          capture.source.id +
            '\0' +
            recordId +
            '\0' +
            canonicalJson(fingerprintRecord),
        )
        .digest('hex');
      samples.push({
        sample_id: fingerprint,
        schema_version: 1,
        source_id: capture.source.id,
        source_record_id: recordId,
        event_time: eventTime,
        published_at: publicationTimestamp(record),
        retrieved_at: capture.provenance.retrievedAt,
        features: safeFeatures(record),
        label: null,
        label_status: 'unlabelled',
        split: 'unassigned',
        provenance,
      });
    });
  }
  const unique = new Map();
  for (const sample of samples) {
    const previous = unique.get(sample.sample_id);
    if (!previous || sample.retrieved_at > previous.retrieved_at) {
      unique.set(sample.sample_id, sample);
    }
  }
  const deduplicated = [...unique.values()].sort(
    (a, b) =>
      (a.event_time || a.retrieved_at).localeCompare(
        b.event_time || b.retrieved_at,
      ) ||
      a.source_id.localeCompare(b.source_id) ||
      a.sample_id.localeCompare(b.sample_id),
  );
  const dated = deduplicated
    .filter((sample) => sample.event_time)
    .sort(
      (a, b) =>
        a.event_time.localeCompare(b.event_time) ||
        a.sample_id.localeCompare(b.sample_id),
    );
  if (dated.length >= 20) {
    const trainEnd = Math.floor(dated.length * 0.7);
    const validationEnd = Math.floor(dated.length * 0.85);
    dated.forEach((sample, index) => {
      sample.split =
        index < trainEnd
          ? 'train'
          : index < validationEnd
            ? 'validation'
            : 'test';
    });
  }
  return deduplicated;
}

export async function buildDataset(
  rootDir,
  name,
  { now = () => new Date().toISOString() } = {},
) {
  const datasetName = String(name || '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{1,63}$/.test(datasetName))
    throw new TypeError('invalid_dataset_name');
  const manifest = await readManifest(rootDir);
  const captures = [];
  for (const row of manifest) {
    const filePath = path.join(rootDir, ...row.path.split('/'));
    let capture;
    try {
      capture = JSON.parse(await readFile(filePath, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') throw new Error('archive_capture_missing');
      throw error;
    }
    if (!isCaptureManifestRowValid(capture, row))
      throw new Error('archive_manifest_capture_mismatch');
    if (!isCapturePayloadHashValid(capture, row.payloadSha256))
      throw new Error('archive_payload_hash_mismatch');
    captures.push(capture);
  }
  const samples = buildTrainingSamples(captures);
  const jsonl =
    samples.map((sample) => JSON.stringify(sample)).join('\n') +
    (samples.length ? '\n' : '');
  const datasetSha256 = createHash('sha256').update(jsonl).digest('hex');
  const counts = Object.fromEntries(
    ['train', 'validation', 'test', 'unassigned'].map((split) => [
      split,
      samples.filter((sample) => sample.split === split).length,
    ]),
  );
  const outputDir = path.join(rootDir, 'datasets', datasetName);
  const datasetsDir = path.dirname(outputDir);
  await mkdir(datasetsDir, { recursive: true });
  const datasetManifest = {
    schemaVersion: 1,
    name: datasetName,
    createdAt: now(),
    datasetSha256,
    sampleCount: samples.length,
    splitCounts: counts,
    labelStatus: 'unlabelled',
    coordinatePolicy:
      'exact coordinates and geometry excluded from feature rows; retained only in access-controlled raw archive',
    selection: {
      policy:
        'all validated captures in the archive manifest; record extraction via known provider collections',
      excluded: 'secret-bearing fields and exact coordinate/geometry features',
    },
    splitPolicy: {
      method: 'chronological',
      proportions: { train: 0.7, validation: 0.15, test: 0.15 },
      minimumDatedSamples: 20,
      note: 'No embargo, spatial holdout, source-family grouping or syndicated-record grouping is applied.',
    },
    featureSchemaVersion: 1,
    labelTaxonomyVersion: null,
    repositoryCommit: process.env.GEV_RESEARCH_GIT_COMMIT || null,
    sourceCaptures: manifest.map((row) => ({
      sourceId: row.sourceId,
      payloadSha256: row.payloadSha256,
      retrievedAt: row.retrievedAt,
      sourceUrl: row.sourceUrl || null,
      sourceVersion: row.sourceVersion || null,
      sourceType: row.sourceType || null,
      license: row.license || null,
      attribution: row.attribution || null,
      eventTime: row.eventTime || null,
      publishedAt: row.publishedAt || null,
      request: row.request || null,
    })),
  };
  const stagingDir = path.join(
    datasetsDir,
    `.${datasetName}-${randomUUID()}.tmp`,
  );
  try {
    await mkdir(stagingDir, { recursive: false });
    await atomicWrite(path.join(stagingDir, 'samples.jsonl'), jsonl);
    await atomicWrite(
      path.join(stagingDir, 'manifest.json'),
      JSON.stringify(datasetManifest, null, 2) + '\n',
    );
    try {
      await stat(outputDir);
      throw Object.assign(new Error('dataset_already_exists'), {
        code: 'EEXIST',
      });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    // Publish the complete immutable dataset with one directory rename.
    await rename(stagingDir, outputDir);
  } catch (error) {
    await rm(stagingDir, { recursive: true, force: true });
    if (error.code === 'EEXIST' || error.code === 'ENOTEMPTY') {
      throw Object.assign(new Error('dataset_already_exists'), {
        code: 'EEXIST',
      });
    }
    throw error;
  }
  return { outputDir, ...datasetManifest };
}
