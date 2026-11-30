import { mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

const dataDirectory = new URL('./data/', import.meta.url);
await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
const database = new DatabaseSync(new URL('rivano.sqlite', dataDirectory).pathname);
database.exec(`
  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    property_id TEXT,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);
export function localRecords(createRecords) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS rivano_records (
      bucket TEXT NOT NULL, key TEXT NOT NULL, data TEXT NOT NULL,
      version INTEGER NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (bucket, key)
    );
    INSERT OR IGNORE INTO rivano_records (bucket, key, data, version, created_at)
      SELECT 'lead', 'legacy-' || id, json_object(
        'kind', kind, 'name', name, 'email', email, 'phone', phone,
        'property_id', property_id, 'message', message, 'status', 'New'
      ), 0, created_at FROM requests;
  `);
  const all = database.prepare('SELECT * FROM rivano_records WHERE bucket = ? ORDER BY created_at DESC, key');
  const one = database.prepare('SELECT * FROM rivano_records WHERE bucket = ? AND key = ?');
  const scoped = database.prepare('SELECT * FROM rivano_records WHERE bucket = ? AND json_extract(data, ?) = ? ORDER BY created_at DESC, key');
  const count = database.prepare('SELECT count(*) AS total FROM rivano_records WHERE bucket = ? AND json_extract(data, ?) = ?');
  const interestFilter = "FROM rivano_records WHERE bucket = 'lead' AND json_extract(data, '$.property_id') = ? AND json_extract(data, '$.kind') = ?";
  const interestDates = database.prepare('SELECT created_at ' + interestFilter + ' ORDER BY created_at DESC, key LIMIT 12');
  const interestCount = database.prepare('SELECT count(*) AS total ' + interestFilter);
  const insert = database.prepare('INSERT OR IGNORE INTO rivano_records VALUES (?, ?, ?, ?, ?)');
  const replace = database.prepare('UPDATE rivano_records SET data = ?, version = version + 1 WHERE bucket = ? AND key = ? AND version = ?');
  return createRecords({
    read(bucket, key, scope) {
      const rows = scope ? scoped.all(bucket, '$.' + scope.field, scope.value) :
        key === undefined ? all.all(bucket) : one.all(bucket, key);
      return rows
        .map(row => ({ ...row, data: JSON.parse(row.data) }));
    },
    count(bucket, scope) {
      return count.get(bucket, '$.' + scope.field, scope.value).total;
    },
    interest(propertyId, kind) {
      return {
        dates: interestDates.all(propertyId, kind).map(row => row.created_at),
        total: interestCount.get(propertyId, kind).total,
      };
    },
    insert(row) {
      return insert.run(row.bucket, row.key, JSON.stringify(row.data), row.version, row.created_at).changes === 1;
    },
    replace(row) {
      return replace.run(JSON.stringify(row.data), row.bucket, row.key, row.version).changes === 1;
    },
  });
}
