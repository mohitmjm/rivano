import { randomUUID } from 'node:crypto';

export function createRecords(adapter) {
  return {
    async one(bucket, key) {
      return (await adapter.read(bucket, key))[0];
    },
    all: bucket => adapter.read(bucket),
    async add(bucket, data, key = randomUUID()) {
      const row = { bucket, key, data, version: 0, created_at: new Date().toISOString() };
      return await adapter.insert(row) ? row : null;
    },
    async update(row, data) {
      return adapter.replace({ ...row, data });
    },
  };
}

export function hostedRecords() {
  async function query(table, search, method = 'GET', body, prefer) {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
    if (!SUPABASE_URL || !key) throw new Error('Supabase storage is unconfigured');
    const url = new URL('/rest/v1/' + table, SUPABASE_URL);
    if (url.protocol !== 'https:') throw new Error('Supabase requires HTTPS');
    url.search = new URLSearchParams(search);
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
    if (prefer) headers.Prefer = prefer;
    const response = await fetch(url, {
      method, headers, body: body && JSON.stringify(body), redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Storage HTTP ' + response.status);
    return response.status === 204 ? [] : response.json();
  }
  return createRecords({
    async read(bucket, key) {
      const filter = { bucket: 'eq.' + bucket, order: 'created_at.desc,key.asc' };
      if (key !== undefined) filter.key = 'eq.' + key;
      const rows = [];
      for (let offset = 0; ; offset += 500) {
        const page = await query('rivano_records', { ...filter, offset, limit: 500 });
        rows.push(...page);
        if (page.length < 500 || key !== undefined) return rows;
      }
    },
    async insert(row) {
      const rows = await query('rivano_records', { on_conflict: 'bucket,key' }, 'POST', row,
        'resolution=ignore-duplicates,return=representation');
      return rows.length === 1;
    },
    async replace(row) {
      const rows = await query('rivano_records', {
        bucket: 'eq.' + row.bucket, key: 'eq.' + row.key, version: 'eq.' + row.version,
      }, 'PATCH', { data: row.data, version: row.version + 1 }, 'return=representation');
      return rows.length === 1;
    },
  });
}
