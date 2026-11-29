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
const save = database.prepare('INSERT INTO requests (kind, name, email, phone, property_id, message) VALUES (?, ?, ?, ?, ?, ?)');

export function saveLocalRequest({ kind, name, email, phone, property_id, message }) {
  save.run(kind, name, email, phone, property_id, message);
}
