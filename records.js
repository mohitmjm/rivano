import { randomUUID } from 'node:crypto';

export function createRecords(adapter) {
  return {
    async one(bucket, key) {
      return (await adapter.read(bucket, key))[0];
    },
    all: (bucket, scope) => adapter.read(bucket, undefined, scope),
    count: (bucket, scope) => adapter.count(bucket, scope),
    async listingInterest(propertyId) {
      const [enquiries, visits] = await Promise.all(
        ['enquire', 'visit'].map(kind => adapter.interest(propertyId, kind)),
      );
      const recent = [enquiries, visits].flatMap(({ dates }, index) =>
        dates.map(date => ({ date, kind: index === 0 ? 'enquire' : 'visit' })))
        .sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 12);
      return { enquiries: enquiries.total, visits: visits.total, recent };
    },
    async add(bucket, data, key = randomUUID()) {
      const row = { bucket, key, data, version: 0, created_at: new Date().toISOString() };
      return await adapter.insert(row) ? row : null;
    },
    async update(row, data) {
      return adapter.replace({ ...row, data });
    },
  };
}

export function hostedRecords(client) {
  const table = () => client.from('rivano_records');

  async function result(query) {
    const { data, error, status } = await query;
    if (error) throw new Error('Supabase storage request failed (HTTP ' + status + ')');
    return data;
  }

  return createRecords({
    async read(bucket, key, scope) {
      if (key !== undefined) {
        return result(table().select().eq('bucket', bucket).eq('key', key).limit(1));
      }
      const rows = [];
      for (let offset = 0; ; offset += 500) {
        let pageQuery = table().select().eq('bucket', bucket);
        if (scope) pageQuery = pageQuery.eq('data->>' + scope.field, scope.value);
        const page = await result(pageQuery.order('created_at', { ascending: false }).order('key').range(offset, offset + 499));
        rows.push(...page);
        if (page.length < 500) return rows;
      }
    },
    async count(bucket, scope) {
      const { count, error, status } = await table().select('key', { count: 'exact', head: true })
        .eq('bucket', bucket).eq('data->>' + scope.field, scope.value);
      if (error) throw new Error('Supabase storage count failed (HTTP ' + status + ')');
      return count;
    },
    async interest(propertyId, kind) {
      const { data, count, error, status } = await table().select('created_at', { count: 'exact' })
        .eq('bucket', 'lead').eq('data->>property_id', propertyId).eq('data->>kind', kind)
        .order('created_at', { ascending: false }).order('key').limit(12);
      if (error) throw new Error('Supabase listing interest request failed (HTTP ' + status + ')');
      return { dates: data.map(row => row.created_at), total: count };
    },
    async insert(row) {
      const rows = await result(table().upsert(row, {
        onConflict: 'bucket,key', ignoreDuplicates: true,
      }).select());
      return rows.length === 1;
    },
    async replace(row) {
      const rows = await result(table().update({ data: row.data, version: row.version + 1 })
        .eq('bucket', row.bucket).eq('key', row.key).eq('version', row.version).select());
      return rows.length === 1;
    },
  });
}
