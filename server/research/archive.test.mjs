import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  buildDataset,
  buildTrainingSamples,
  createCapture,
  extractRecords,
  isCapturePayloadHashValid,
  isCaptureManifestRowValid,
  persistCapture,
  redactSecrets,
  readManifest,
} from './archive.js';

const base = {
  sourceId: 'noaa-swpc',
  title: 'NOAA synthetic fixture',
  publisher: 'NOAA',
  sourceUrl: 'https://services.swpc.noaa.gov/products/',
  sourceType: 'context',
  license: 'Public domain',
  attribution: 'NOAA',
  retrievedAt: '2026-12-07T20:00:00.000Z',
};

test('capture redacts secret fields, canonicalizes payload and records a SHA-256', () => {
  const capture = createCapture({
    ...base,
    payload: {
      z: 2,
      api_key: 'do-not-store',
      nested: { access_token: 'secret', value: 1 },
      url: 'https://example.test/data?token=do-not-store',
      message: 'Authorization: Bearer do-not-store',
      a: 1,
    },
  });
  assert.equal(capture.payloadSha256.length, 64);
  assert.deepEqual(capture.payload, {
    a: 1,
    message: 'Authorization: Bearer [REDACTED]',
    nested: { value: 1 },
    url: 'https://example.test/data?token=[REDACTED]',
    z: 2,
  });
  assert.equal(capture.provenance.rawSha256, undefined);
  assert.equal(capture.payloadSha256.length, 64);
  assert.equal(
    capture.payloadBytes,
    Buffer.byteLength(
      '{"a":1,"message":"Authorization: Bearer [REDACTED]","nested":{"value":1},"url":"https://example.test/data?token=[REDACTED]","z":2}',
    ),
  );
});

test('capture redacts secret keys and truncates oversized arrays', () => {
  const capture = createCapture({
    ...base,
    payload: {
      token: 'do-not-store',
      secret: 'do-not-store',
      signature: 'do-not-store',
      sig: 'do-not-store',
      kept: 'visible',
    },
  });
  assert.deepEqual(capture.payload, { kept: 'visible' });
  const rows = Array.from({ length: 10001 }, () => 1);
  assert.equal(redactSecrets({ rows }).rows.length, 10000);
  assert.equal(createCapture({ ...base, payload: rows }).payload.length, 10000);
});

test('OpenAQ top-level readings become separate training records', () => {
  const payload = {
    readings: [
      { id: 'reading-1', observed_at: '2026-12-07T19:00:00Z', value: 12 },
      { id: 'reading-2', observed_at: '2026-12-07T20:00:00Z', value: 18 },
    ],
  };
  assert.equal(extractRecords(payload).length, 2);
  const capture = createCapture({ ...base, payload });
  assert.equal(buildTrainingSamples([capture]).length, 2);
});

test('capture rejects non-HTTPS provenance URLs and oversized payloads', () => {
  assert.throws(() =>
    createCapture({ ...base, sourceUrl: 'http://example.test', payload: {} }),
  );
  assert.throws(
    () =>
      createCapture({
        ...base,
        payload: { body: 'x'.repeat(8 * 1024 * 1024 + 1) },
      }),
    /capture_payload_too_large/,
  );
});

test('archive writes immutable content once and deduplicates repeat captures', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-archive-'));
  try {
    const capture = createCapture({
      ...base,
      payload: { events: [{ id: 1 }] },
    });
    const first = await persistCapture(root, capture);
    const second = await persistCapture(root, capture);
    assert.equal(first.deduplicated, false);
    assert.equal(second.deduplicated, true);
    assert.equal((await readManifest(root)).length, 1);
    const stored = JSON.parse(
      await readFile(path.join(root, first.path), 'utf8'),
    );
    assert.equal(stored.payloadSha256, capture.payloadSha256);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('retry repairs a capture left behind before its manifest append', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-orphan-capture-'));
  try {
    const capture = createCapture({
      ...base,
      payload: { events: [{ id: 'orphan' }] },
    });
    const relativePath = path.join(
      'archive',
      'noaa-swpc',
      '2026',
      '12',
      `${capture.payloadSha256}.json`,
    );
    const filePath = path.join(root, relativePath);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, JSON.stringify(capture, null, 2) + '\n');

    const result = await persistCapture(root, capture);

    assert.equal(result.deduplicated, true);
    assert.equal((await readManifest(root)).length, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('retry rejects orphaned captures with corrupted payload metadata', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-orphan-metadata-'));
  try {
    const capture = createCapture({
      ...base,
      payload: { events: [{ id: 'orphan' }] },
    });
    const relativePath = path.posix.join(
      'archive',
      'noaa-swpc',
      '2026',
      '12',
      `${capture.payloadSha256}.json`,
    );
    const filePath = path.join(root, ...relativePath.split('/'));
    await mkdir(path.dirname(filePath), { recursive: true });
    for (const field of ['payloadBytes', 'recordCount']) {
      await writeFile(
        filePath,
        JSON.stringify(
          {
            ...capture,
            [field]: capture[field] + 1,
          },
          null,
          2,
        ) + '\n',
      );

      await assert.rejects(
        persistCapture(root, capture),
        /archive_capture_metadata_mismatch/,
      );
    }
    await writeFile(
      filePath,
      JSON.stringify(
        {
          ...capture,
          source: {
            ...capture.source,
            sourceUrl: 'https://tampered.example/data',
          },
        },
        null,
        2,
      ) + '\n',
    );
    await assert.rejects(
      persistCapture(root, capture),
      /archive_capture_metadata_mismatch/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('capture payload hashes detect modified archive content', () => {
  const capture = createCapture({ ...base, payload: { events: [{ id: 1 }] } });
  assert.equal(isCapturePayloadHashValid(capture, capture.payloadSha256), true);
  assert.equal(
    isCapturePayloadHashValid(
      { ...capture, payload: { events: [{ id: 2 }] } },
      capture.payloadSha256,
    ),
    false,
  );
});

test('capture manifest metadata and canonical payload hash must match', () => {
  const capture = createCapture({
    ...base,
    payload: { readings: [{ id: 1, value: 12 }] },
  });
  const row = {
    path: 'archive/noaa-swpc/2026/12/' + capture.payloadSha256 + '.json',
    sourceId: capture.source.id,
    sourceUrl: capture.source.sourceUrl,
    sourceVersion: capture.source.sourceVersion,
    sourceType: capture.provenance.sourceType,
    license: capture.source.license,
    attribution: capture.source.attribution,
    retrievedAt: capture.provenance.retrievedAt,
    recordId: capture.provenance.recordId,
    eventTime: capture.provenance.eventTime,
    publishedAt: capture.provenance.publishedAt,
    payloadSha256: capture.payloadSha256,
    payloadBytes: capture.payloadBytes,
    recordCount: capture.recordCount,
    request: capture.request,
    schemaVersion: capture.schemaVersion,
  };
  assert.equal(isCaptureManifestRowValid(capture, row), true);
  assert.equal(
    isCaptureManifestRowValid(capture, {
      path: row.path,
      sourceId: row.sourceId,
      retrievedAt: row.retrievedAt,
      payloadSha256: row.payloadSha256,
      payloadBytes: row.payloadBytes,
      recordCount: row.recordCount,
      sourceUrl: 'https://different.example/data',
    }),
    false,
  );
  assert.equal(
    isCaptureManifestRowValid(capture, {
      path: row.path,
      sourceId: row.sourceId,
      retrievedAt: row.retrievedAt,
      payloadSha256: row.payloadSha256,
      payloadBytes: row.payloadBytes,
      recordCount: row.recordCount,
    }),
    true,
  );
  assert.equal(
    isCaptureManifestRowValid(capture, {
      ...row,
      recordCount: row.recordCount + 1,
    }),
    false,
  );
  for (const missingField of [
    'license',
    'sourceVersion',
    'attribution',
    'recordId',
    'eventTime',
    'publishedAt',
    'request',
  ]) {
    const incomplete = { ...row };
    delete incomplete[missingField];
    assert.equal(
      isCaptureManifestRowValid(capture, incomplete),
      true,
      `optional versioned metadata may omit ${missingField}`,
    );
  }
  assert.equal(
    isCaptureManifestRowValid(
      capture,
      (() => {
        const incomplete = { ...row };
        delete incomplete.sourceType;
        return incomplete;
      })(),
    ),
    false,
  );
  assert.equal(
    isCapturePayloadHashValid(
      { ...capture, payload: { readings: [{ id: 1, value: 99 }] } },
      row.payloadSha256,
    ),
    false,
  );
});

test('training samples exclude exact geometry and remain explicitly unlabelled', () => {
  const capture = createCapture({
    ...base,
    payload: {
      events: [
        {
          id: 7,
          eventTime: '2025-11-17T00:00:00Z',
          latitude: 12.5,
          longitude: 23.5,
          geometry: { type: 'Point' },
          fatalities: { best: 6 },
          region: 'Africa',
        },
      ],
    },
  });
  const [sample] = buildTrainingSamples([capture]);
  assert.equal(sample.source_record_id, '7');
  assert.equal(sample.label, null);
  assert.equal(sample.label_status, 'unlabelled');
  assert.equal(sample.split, 'unassigned');
  assert.equal('latitude' in sample.features, false);
  assert.equal('longitude' in sample.features, false);
  assert.equal('geometry' in sample.features, false);
  assert.deepEqual(sample.features.fatalities, { best: 6 });
});

test('nested provider rows preserve product provenance and separate event from issue time', () => {
  const payload = {
    sources: {
      planetary_k_index: {
        data: [
          {
            id: 'kp-1',
            time_tag: '2026-12-07T19:00:00Z',
            issue_datetime: '2026-12-07T19:05:00Z',
            latitude: 52.1,
            value: 3,
          },
        ],
        provenance: {
          sourceUrl:
            'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json',
          eventTime: '2026-12-07T20:00:00Z',
          retrievedAt: '2026-12-07T20:01:00Z',
        },
      },
    },
  };
  const first = createCapture({
    ...base,
    retrievedAt: '2026-12-07T20:02:00Z',
    payload,
  });
  const second = createCapture({
    ...base,
    retrievedAt: '2026-12-07T20:03:00Z',
    payload,
  });
  const samples = buildTrainingSamples([first, second]);
  assert.equal(samples.length, 1);
  assert.equal(samples[0].event_time, '2026-12-07T19:00:00.000Z');
  assert.equal(samples[0].published_at, '2026-12-07T19:05:00.000Z');
  assert.equal(
    samples[0].provenance.sourceUrl,
    'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json',
  );
  assert.equal('provenance' in samples[0].features, false);
  assert.equal('latitude' in samples[0].features, false);
});

test('repeated captures of the same source record produce one ML sample', () => {
  const first = createCapture({
    ...base,
    retrievedAt: '2026-12-07T20:00:00.000Z',
    payload: {
      events: [{ id: 8, eventTime: '2025-11-18T00:00:00Z', value: 42 }],
    },
  });
  const second = createCapture({
    ...base,
    retrievedAt: '2026-12-07T21:00:00.000Z',
    payload: {
      events: [{ id: 8, eventTime: '2025-11-18T00:00:00Z', value: 42 }],
    },
  });
  const samples = buildTrainingSamples([first, second]);
  assert.equal(samples.length, 1);
  assert.equal(samples[0].retrieved_at, second.provenance.retrievedAt);
});

test('dataset build verifies archive hashes and emits a reproducible manifest', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-dataset-'));
  try {
    for (let index = 0; index < 24; index += 1) {
      const day = String(index + 1).padStart(2, '0');
      const capture = createCapture({
        ...base,
        retrievedAt: '2026-12-07T20:00:00.000Z',
        payload: {
          events: [
            {
              id: index + 1,
              eventTime: `2025-01-${day}T00:00:00Z`,
              magnitude: index,
            },
          ],
        },
      });
      await persistCapture(root, capture);
    }
    const dataset = await buildDataset(root, 'test-dataset', {
      now: () => '2026-12-07T21:00:00.000Z',
    });
    assert.equal(dataset.sampleCount, 24);
    assert.equal(dataset.splitCounts.train, 16);
    assert.equal(dataset.splitCounts.validation, 4);
    assert.equal(dataset.splitCounts.test, 4);
    assert.equal(dataset.labelStatus, 'unlabelled');
    const lines = (
      await readFile(path.join(dataset.outputDir, 'samples.jsonl'), 'utf8')
    )
      .trim()
      .split('\n');
    assert.equal(lines.length, 24);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('dataset builds from legacy manifest rows without schema metadata', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-legacy-manifest-'));
  try {
    const capture = createCapture({
      ...base,
      payload: { events: [{ id: 'legacy-row' }] },
    });
    const { path: relativePath } = await persistCapture(root, capture);
    const legacyRow = {
      path: relativePath,
      sourceId: capture.source.id,
      retrievedAt: capture.provenance.retrievedAt,
      payloadSha256: capture.payloadSha256,
      payloadBytes: capture.payloadBytes,
      recordCount: capture.recordCount,
      sourceUrl: capture.source.sourceUrl,
      sourceVersion: capture.source.sourceVersion,
      sourceType: capture.provenance.sourceType,
      license: capture.source.license,
      attribution: capture.source.attribution,
      recordId: capture.provenance.recordId,
      eventTime: capture.provenance.eventTime,
      publishedAt: capture.provenance.publishedAt,
      request: capture.request,
    };
    await writeFile(
      path.join(root, 'manifest.jsonl'),
      JSON.stringify(legacyRow) + '\n',
    );

    const dataset = await buildDataset(root, 'legacy-dataset');

    assert.equal(dataset.sampleCount, 1);

    await writeFile(
      path.join(root, 'manifest.jsonl'),
      JSON.stringify({
        ...legacyRow,
        sourceUrl: 'https://old.example/data',
        sourceType: 'derived',
        eventTime: '2026-12-07T18:00:00.000Z',
      }) + '\n',
    );
    await assert.doesNotReject(readManifest(root));
    await assert.rejects(
      buildDataset(root, 'legacy-mismatch'),
      /archive_manifest_capture_mismatch/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('legacy manifest metadata validates without sourceUrl and metadata-free rows remain valid', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-legacy-validation-'));
  try {
    const manifestRow = {
      path: 'archive/noaa-swpc/2026/12/' + 'a'.repeat(64) + '.json',
      sourceId: 'noaa-swpc',
      retrievedAt: '2026-12-07T20:00:00.000Z',
      payloadSha256: 'a'.repeat(64),
      payloadBytes: 2,
      recordCount: 1,
    };
    await writeFile(
      path.join(root, 'manifest.jsonl'),
      JSON.stringify(manifestRow) + '\n',
    );
    await assert.doesNotReject(readManifest(root));

    await writeFile(
      path.join(root, 'manifest.jsonl'),
      JSON.stringify({ ...manifestRow, recordId: '   ' }) + '\n',
    );
    await assert.rejects(readManifest(root), /invalid_manifest_metadata/);

    await writeFile(
      path.join(root, 'manifest.jsonl'),
      JSON.stringify({
        ...manifestRow,
        sourceVersion: 'v'.repeat(513),
      }) + '\n',
    );
    await assert.rejects(readManifest(root), /invalid_manifest_metadata/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('schema-v1 manifest rows allow absent optional metadata', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-v1-optional-'));
  try {
    const row = {
      path: 'archive/noaa-swpc/2026/12/' + 'a'.repeat(64) + '.json',
      sourceId: 'noaa-swpc',
      retrievedAt: '2026-12-07T20:00:00.000Z',
      payloadSha256: 'a'.repeat(64),
      payloadBytes: 2,
      recordCount: 1,
      schemaVersion: 1,
      sourceUrl: 'https://example.test/data',
      sourceType: 'context',
    };
    await writeFile(
      path.join(root, 'manifest.jsonl'),
      JSON.stringify(row) + '\n',
    );
    const [readRow] = await readManifest(root);
    for (const key of [
      'sourceVersion',
      'license',
      'attribution',
      'recordId',
      'eventTime',
      'publishedAt',
      'request',
    ]) {
      assert.equal(readRow[key], null);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('capture forwards record-level provenance and redacts request metadata', () => {
  const capture = createCapture({
    ...base,
    recordId: 'alert-17',
    eventTime: '2026-12-07T18:00:00Z',
    publishedAt: '2026-12-07T18:05:00Z',
    request: { path: '/feed', query: 'token=hidden', api_key: 'hidden' },
    payload: { events: [{ id: 'alert-17' }] },
  });
  assert.equal(capture.provenance.recordId, 'alert-17');
  assert.equal(capture.provenance.eventTime, '2026-12-07T18:00:00.000Z');
  assert.equal(capture.provenance.publishedAt, '2026-12-07T18:05:00.000Z');
  assert.deepEqual(capture.request, {
    path: '/feed',
    query: 'token=[REDACTED]',
  });
  assert.equal(capture.provenance.rawSha256, undefined);
});

test('row provenance never inherits an aggregate product event timestamp', () => {
  const capture = createCapture({
    ...base,
    eventTime: '2026-12-07T20:00:00Z',
    payload: {
      sources: {
        product: {
          data: [{ id: 'row-1', value: 1 }],
          provenance: {
            sourceUrl: 'https://services.swpc.noaa.gov/products/product.json',
            eventTime: '2026-12-07T19:59:00Z',
            retrievedAt: '2026-12-07T20:01:00Z',
          },
        },
      },
    },
  });
  const [sample] = buildTrainingSamples([capture]);
  assert.equal(sample.event_time, null);
  assert.equal(sample.provenance.eventTime, null);
  assert.equal(sample.provenance.recordId, 'row-1');
  assert.equal(
    sample.provenance.sourceUrl,
    'https://services.swpc.noaa.gov/products/product.json',
  );
});

test('fallback record identity is content-derived and independent of row order', () => {
  const first = createCapture({
    ...base,
    payload: { events: [{ value: 'a' }, { value: 'b' }] },
  });
  const second = createCapture({
    ...base,
    payload: { events: [{ value: 'b' }, { value: 'a' }] },
  });
  const ids = (capture) =>
    buildTrainingSamples([capture])
      .map((sample) => sample.source_record_id)
      .sort();
  assert.deepEqual(ids(first), ids(second));
  assert.ok(ids(first).every((id) => id.startsWith('sha256:')));
});

test('manifest validation rejects malformed entries and missing capture files', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-invalid-manifest-'));
  try {
    await import('node:fs/promises').then(({ writeFile }) =>
      writeFile(
        path.join(root, 'manifest.jsonl'),
        '{"path":"archive/../escape"}\n',
      ),
    );
    await assert.rejects(readManifest(root), /invalid_manifest_entry/);
    await import('node:fs/promises').then(({ writeFile }) =>
      writeFile(
        path.join(root, 'manifest.jsonl'),
        JSON.stringify({
          path: 'archive/noaa-swpc/2026/12/' + 'a'.repeat(64) + '.json',
          sourceId: 'noaa-swpc',
          retrievedAt: '2026-12-07T20:00:00.000Z',
          payloadSha256: 'a'.repeat(64),
          payloadBytes: 2,
          recordCount: 1,
          schemaVersion: 1,
          sourceUrl: 'http://unsafe.example',
          sourceType: 'context',
        }) + '\n',
      ),
    );
    await assert.rejects(readManifest(root), /invalid_manifest_metadata/);
    await import('node:fs/promises').then(({ writeFile }) =>
      writeFile(
        path.join(root, 'manifest.jsonl'),
        JSON.stringify({
          path: 'archive/noaa-swpc/2026/12/' + 'a'.repeat(64) + '.json',
          sourceId: 'noaa-swpc',
          retrievedAt: '2026-12-07T20:00:00.000Z',
          payloadSha256: 'a'.repeat(64),
          payloadBytes: 2,
          recordCount: 1,
          schemaVersion: 1,
          sourceUrl: 'https://example.test/data',
          sourceType: 'context',
        }) + '\n',
      ),
    );
    await assert.doesNotReject(readManifest(root));
    await import('node:fs/promises').then(({ writeFile }) =>
      writeFile(
        path.join(root, 'manifest.jsonl'),
        JSON.stringify({
          path: 'archive/noaa-swpc/2026/12/' + 'a'.repeat(64) + '.json',
          sourceId: 'noaa-swpc',
          retrievedAt: '2026-12-07T20:00:00.000Z',
          payloadSha256: 'a'.repeat(64),
          payloadBytes: 2,
          recordCount: 1,
          sourceUrl: 'http://unsafe.example',
        }) + '\n',
      ),
    );
    await assert.rejects(readManifest(root), /invalid_manifest_metadata/);
    await import('node:fs/promises').then(({ writeFile }) =>
      writeFile(
        path.join(root, 'manifest.jsonl'),
        JSON.stringify({
          path: 'archive/noaa-swpc/2026/12/' + 'a'.repeat(64) + '.json',
          sourceId: 'noaa-swpc',
          retrievedAt: '2026-12-07T20:00:00.000Z',
          payloadSha256: 'a'.repeat(64),
          payloadBytes: 2,
          recordCount: 1,
        }) + '\n',
      ),
    );
    await assert.rejects(
      buildDataset(root, 'missing-data'),
      /archive_capture_missing/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('dataset version names cannot overwrite an existing dataset', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'gev-immutable-dataset-'));
  try {
    const capture = createCapture({
      ...base,
      payload: { events: [{ id: 'one' }] },
    });
    await persistCapture(root, capture);
    const first = await buildDataset(root, 'immutable-v1');
    const original = await readFile(
      path.join(first.outputDir, 'samples.jsonl'),
      'utf8',
    );
    await assert.rejects(buildDataset(root, 'immutable-v1'), (error) => {
      assert.equal(error.code, 'EEXIST');
      assert.equal(error.message, 'dataset_already_exists');
      return true;
    });
    assert.equal(
      await readFile(path.join(first.outputDir, 'samples.jsonl'), 'utf8'),
      original,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
