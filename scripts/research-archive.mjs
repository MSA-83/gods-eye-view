#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  buildDataset,
  createCapture,
  isCapturePayloadHashValid,
  isCaptureManifestRowValid,
  persistCapture,
  readManifest,
} from '../server/research/archive.js';

const SOURCES = Object.freeze({
  'noaa-swpc': {
    path: '/api/space-weather',
    title: 'NOAA Space Weather Prediction Center observations',
    publisher: 'NOAA Space Weather Prediction Center',
    sourceUrl: 'https://services.swpc.noaa.gov/products/',
    sourceType: 'context',
    license: 'U.S. Government work; verify product-specific notices',
    attribution: 'NOAA Space Weather Prediction Center',
  },
  'ucdp-ged': {
    path: '/api/conflict-events/ucdp',
    title: 'UCDP Georeferenced Event Dataset',
    publisher: 'Uppsala Conflict Data Program, Uppsala University',
    sourceUrl: 'https://ucdp.uu.se/downloads/',
    sourceType: 'observation',
    sourceVersion: 'GED 26.1',
    license: 'CC BY 4.0',
    attribution: 'Uppsala Conflict Data Program, Uppsala University',
  },
  'copernicus-dataspace-stac': {
    path: '/api/copernicus/stac',
    title: 'Copernicus Data Space STAC metadata',
    publisher: 'Copernicus Data Space Ecosystem',
    sourceUrl: 'https://stac.dataspace.copernicus.eu/v1',
    sourceType: 'context',
    license: 'Collection-specific Copernicus terms; verify per collection',
    attribution: 'Copernicus Data Space Ecosystem',
  },
  openaq: {
    path: '/api/air-quality/openaq',
    title: 'OpenAQ air-quality observations',
    publisher: 'OpenAQ and contributing data providers',
    sourceUrl: 'https://api.openaq.org/v3/',
    sourceType: 'observation',
    license:
      'OpenAQ terms and underlying provider licences; verify per observation',
    attribution: 'OpenAQ and contributing data providers',
  },
});

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = {};
  for (let index = 0; index < rest.length; index += 1) {
    const key = rest[index];
    if (!key.startsWith('--')) {
      if (!options._) options._ = [];
      options._.push(key);
      continue;
    }
    const name = key.slice(2);
    const value = rest[index + 1];
    if (!value || value.startsWith('--'))
      throw new Error('missing_value_for_' + name);
    options[name] = value;
    index += 1;
  }
  return { command, options };
}

function archiveRoot() {
  return path.resolve(process.env.GEV_RESEARCH_ARCHIVE_DIR || '.gev-research');
}

function localBaseUrl() {
  const base = new URL(
    process.env.GEV_RESEARCH_BASE_URL || 'http://127.0.0.1:4173',
  );
  if (
    !['http:', 'https:'].includes(base.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
  ) {
    throw new Error(
      'GEV_RESEARCH_BASE_URL must point to a loopback GEV server',
    );
  }
  return base;
}

function safeQuery(value) {
  if (!value) return '';
  const params = new URLSearchParams(value);
  for (const key of params.keys()) {
    if (
      /(?:key|token|secret|auth|password|credential|signature|cookie)/i.test(
        key,
      )
    ) {
      throw new Error('secret_query_parameter_not_allowed');
    }
  }
  return params.toString();
}

async function captureSource(options) {
  const source = SOURCES[options.source];
  if (!source) throw new Error('unsupported_source_id');
  const base = localBaseUrl();
  const url = new URL(source.path, base);
  url.search = safeQuery(options.query);
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json', Origin: base.origin },
    signal: AbortSignal.timeout(25_000),
    redirect: 'error',
  });
  const body = await response.text();
  if (Buffer.byteLength(body) > 8 * 1024 * 1024)
    throw new Error('capture_response_too_large');
  if (!response.ok)
    throw new Error(
      'provider_http_' + response.status + ': ' + body.slice(0, 300),
    );
  let payload;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new Error('provider_returned_invalid_json');
  }
  const retrievedAt = new Date().toISOString();
  const capture = createCapture({
    ...source,
    sourceId: options.source,
    retrievedAt,
    request: {
      path: source.path,
      query: url.searchParams.toString(),
      httpStatus: response.status,
    },
    payload,
  });
  const stored = await persistCapture(archiveRoot(), capture);
  return {
    sourceId: options.source,
    ...stored,
    recordCount: capture.recordCount,
    payloadBytes: capture.payloadBytes,
  };
}

async function syncCapture(options) {
  const hash = options._?.[0];
  if (!hash || !/^[a-f0-9]{64}$/.test(hash))
    throw new Error('sync_requires_payload_sha256');
  const token = String(process.env.GEV_RESEARCH_API_TOKEN || '').trim();
  if (!token) throw new Error('GEV_RESEARCH_API_TOKEN_not_configured');
  const api = new URL(
    process.env.GEV_RESEARCH_API_URL ||
      'https://gev-research-api.sentinel-x-gateway.workers.dev',
  );
  if (api.protocol !== 'https:')
    throw new Error('GEV_RESEARCH_API_URL_must_use_https');
  const root = archiveRoot();
  const manifest = await readManifest(root);
  const row = manifest.find((entry) => entry.payloadSha256 === hash);
  if (!row) throw new Error('capture_not_found');
  const capture = JSON.parse(
    await readFile(path.join(root, ...row.path.split('/')), 'utf8'),
  );
  if (!isCapturePayloadHashValid(capture, row.payloadSha256))
    throw new Error('capture_hash_mismatch');
  if (!isCaptureManifestRowValid(capture, row))
    throw new Error('capture_manifest_metadata_mismatch');
  const content = JSON.stringify(capture);
  if (Buffer.byteLength(content) > 52 * 1024)
    throw new Error(
      'capture_too_large_for_d1_inline_evidence; local_archive_preserved',
    );
  const payload = {
    source: {
      source_type: 'api',
      canonical_url: capture.source.sourceUrl,
      title: capture.source.title,
      publisher: capture.source.publisher,
      metadata: {
        schema_version: capture.schemaVersion,
        payload_sha256: capture.payloadSha256,
        retrieved_at: capture.provenance.retrievedAt,
        record_count: capture.recordCount,
        request: capture.request,
      },
    },
    evidence: {
      evidence_type: 'dataset',
      content_text: content,
      content_type: 'application/json',
      provenance: capture.provenance,
    },
  };
  const response = await fetch(new URL('/v1/ingest', api), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20_000),
  });
  const result = await response.json().catch(() => ({}));
  if (response.status === 401)
    throw new Error('cloudflare_token_rejected_or_not_rotated');
  if (!response.ok || result.ok !== true)
    throw new Error(
      'cloudflare_ingest_failed_http_' +
        response.status +
        ':' +
        (result.error || 'unknown'),
    );
  return {
    synced: true,
    sourceId: capture.source.id,
    evidenceId: result.evidence_id,
    payloadSha256: capture.payloadSha256,
    createdAt: result.created_at,
  };
}

async function main() {
  const { command, options } = parseArgs(process.argv.slice(2));
  if (command === 'capture') {
    const result = await captureSource(options);
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (command === 'build') {
    const name = options.name || options._?.[0];
    const result = await buildDataset(archiveRoot(), name);
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (command === 'sync') {
    const result = await syncCapture(options);
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(
    [
      'GEV research archive',
      '',
      '  npm run research:archive -- capture --source noaa-swpc',
      '  npm run research:archive -- capture --source ucdp-ged --query "startDate=2025-11-01&endDate=2025-11-30"',
      '  npm run research:archive -- build --name gev-osint-v1',
      '  npm run research:archive -- sync <payload-sha256>',
      '',
      'Sources: ' + Object.keys(SOURCES).join(', '),
      'Local archive: ' + archiveRoot(),
      'Remote sync requires GEV_RESEARCH_API_TOKEN and a rotated Cloudflare secret.',
    ].join('\n'),
  );
}

const invoked = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : '';
if (import.meta.url === invoked) {
  main().catch((error) => {
    console.error('[research-archive]', error.message);
    process.exitCode = 1;
  });
}
