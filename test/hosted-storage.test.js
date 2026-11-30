import assert from 'node:assert/strict';
import test from 'node:test';
import { hostedRecords } from '../records.js';
import { createHostedStorageClient } from '../supabase-client.js';

const project = 'https://project.example.test';

test('private storage uses server credentials and versioned writes', async () => {
  const publicConfig = {
    NEXT_PUBLIC_SUPABASE_URL: project,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  };
  assert.equal(createHostedStorageClient(publicConfig), null);
  assert.throws(() => createHostedStorageClient({
    ...publicConfig, SUPABASE_SERVICE_ROLE_KEY: publicConfig.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  }), /server-only/);

  const row = { bucket: 'lead', key: 'example', version: 0, data: { status: 'New' } };
  const pending = [
    { method: 'GET', code: 200, data: [row] },
    { method: 'POST', code: 201, data: [row] },
    { method: 'PATCH', code: 200, data: [] },
  ];
  const requests = [];
  const client = createHostedStorageClient({ ...publicConfig, SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test' }, async (input, init) => {
    const url = new URL(input);
    assert.equal(url.origin + url.pathname, project + '/rest/v1/rivano_records');
    assert.equal(new Headers(init.headers).get('apikey'), 'sb_secret_test');
    assert.equal(init.redirect, 'error');
    const expected = pending.shift();
    assert.equal(init.method, expected.method);
    requests.push({ url, headers: new Headers(init.headers), body: init.body && JSON.parse(init.body) });
    return Response.json(expected.data, { status: expected.code });
  });
  const records = hostedRecords(client);
  assert.deepEqual(await records.one('lead', 'example'), row);
  assert.ok(await records.add('lead', { status: 'New' }, 'example'));
  assert.equal(await records.update(row, { status: 'Contacted' }), false);
  assert.equal(requests[0].url.searchParams.get('key'), 'eq.example');
  assert.equal(requests[1].url.searchParams.get('on_conflict'), 'bucket,key');
  assert.match(requests[1].headers.get('prefer'), /resolution=ignore-duplicates/);
  assert.equal(requests[2].url.searchParams.get('version'), 'eq.0');
  assert.deepEqual(requests[2].body, { data: { status: 'Contacted' }, version: 1 });
});

test('listing interest fetches timestamps and counts without private lead fields', async () => {
  const client = createHostedStorageClient({
    SUPABASE_URL: project, SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test',
  }, async (input, init) => {
    const query = new URL(input).searchParams;
    assert.equal(query.get('select'), 'created_at');
    assert.equal(query.get('bucket'), 'eq.lead');
    assert.equal(query.get('data->>property_id'), 'eq.owned-property');
    assert.equal(query.get('limit'), '12');
    assert.match(new Headers(init.headers).get('prefer'), /count=exact/);
    const kind = query.get('data->>kind');
    assert.ok(['eq.enquire', 'eq.visit'].includes(kind));
    const createdAt = kind === 'eq.enquire' ? '2026-11-29T08:00:00Z' : '2026-11-30T08:00:00Z';
    return Response.json([{ created_at: createdAt }], { headers: { 'content-range': '0-0/1' } });
  });

  assert.deepEqual(await hostedRecords(client).listingInterest('owned-property'), {
    enquiries: 1,
    visits: 1,
    recent: [
      { kind: 'visit', date: '2026-11-30T08:00:00Z' },
      { kind: 'enquire', date: '2026-11-29T08:00:00Z' },
    ],
  });
});
