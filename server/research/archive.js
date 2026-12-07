import { createHash, randomUUID } from 'node:crypto';
import {
  appendFile,
  mkdir,
  readFile,
  rename,
  stat,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { createProvenanceEnvelope } from '../providers/common/osintEvidence.js';

export const ARCHIVE_SCHEMA_VERSION = 1;
export const MAX_CAPTURE_BYTES = 8 * 1024 * 1024;
const SECRET_KEY =
  /(?:api.?key|access.?token|auth(?:orization)?|bearer|client.?secret|cookie|credential|password|private.?key|refresh.?token|signed.?url)/i;
const COORDINATE_KEY =
  /^(?:lat|lon|lng|latitude|longitude|coordinates?|geometry|position|bbox)$/i;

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

function redactText(value) {
  return value
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]')
    .replace(/(https?:\/\/)[^/@\s]+@/gi, '$1')
    .replace(
      /([?&](?:api[_-]?key|access[_-]?token|token|secret|authorization|auth|password|signature|sig|credential|cookie)=)[^&#\s]+/gi,
      '$1[REDACTED]',
    );
}

export function redactSecrets(value, depth = 0) {
  if (depth > 12) return '[depth-limit]';
  if (Array.isArray(value))
    return value.slice(0, 10000).map((item) => redactSecrets(item, depth + 1));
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
  const payload = redactSecrets(input.payload);
  const serialized = canonicalJson(payload);
  const payloadBytes = Buffer.byteLength(serialized);
  if (payloadBytes > MAX_CAPTURE_BYTES)
    throw new RangeError('capture_payload_too_large');
  const rawSha256 = createHash('sha256').update(serialized).digest('hex');
  const provenance = createProvenanceEnvelope({
    sourceId: input.sourceId,
    sourceUrl: input.sourceUrl,
    retrievedAt: input.retrievedAt || now(),
    sourceVersion: input.sourceVersion,
    sourceType: input.sourceType || 'observation',
    license: input.license,
    attribution: input.attribution,
    rawSha256,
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
    request: input.request || null,
    payload,
    payloadSha256: rawSha256,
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
  try {
    await stat(filePath);
    return {
      path: relativePath,
      sha256: capture.payloadSha256,
      deduplicated: true,
    };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await atomicWrite(filePath, JSON.stringify(capture, null, 2) + '\n');
  const manifestPath = path.join(rootDir, 'manifest.jsonl');
  await mkdir(rootDir, { recursive: true });
  await appendFile(
    manifestPath,
    JSON.stringify({
      path: relativePath,
      sourceId,
      retrievedAt: capture.provenance.retrievedAt,
      payloadSha256: capture.payloadSha256,
      payloadBytes: capture.payloadBytes,
      recordCount: capture.recordCount,
    }) + '\n',
    { mode: 0o600 },
  );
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
    const row = JSON.parse(line);
    if (
      typeof row.path !== 'string' ||
      !row.path.startsWith('archive/') ||
      row.path.split('/').includes('..')
    ) {
      throw new TypeError('invalid_manifest_path');
    }
    rows.push(row);
  }
  return rows;
}

export function extractRecords(payload) {
  for (const key of ['events', 'items', 'observations', 'records', 'results']) {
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

export function buildTrainingSamples(captures) {
  const samples = [];
  for (const capture of captures) {
    const records = extractRecords(capture.payload);
    records.forEach((record, index) => {
      const recordId = String(
        record?.id ??
          record?.recordId ??
          record?.relid ??
          record?.event_id ??
          record?.stationId ??
          index,
      );
      const eventTime = eventTimestamp(
        record,
        record?.provenance ? null : capture.provenance.eventTime,
      );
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
        provenance: record?.provenance || capture.provenance,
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
    const capture = JSON.parse(await readFile(filePath, 'utf8'));
    if (capture.payloadSha256 !== row.payloadSha256)
      throw new Error('archive_manifest_hash_mismatch');
    const actual = createHash('sha256')
      .update(canonicalJson(capture.payload))
      .digest('hex');
    if (actual !== capture.payloadSha256)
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
  await mkdir(outputDir, { recursive: true });
  await atomicWrite(path.join(outputDir, 'samples.jsonl'), jsonl);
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
    sourceCaptures: manifest.map(
      ({ sourceId, payloadSha256, retrievedAt }) => ({
        sourceId,
        payloadSha256,
        retrievedAt,
      }),
    ),
  };
  await atomicWrite(
    path.join(outputDir, 'manifest.json'),
    JSON.stringify(datasetManifest, null, 2) + '\n',
  );
  return { outputDir, ...datasetManifest };
}
