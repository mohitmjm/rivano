import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { DatabaseSync } from 'node:sqlite';
import { categories, listings } from './listings.js';
import { home, browse, detail, sell, contact, confirmation, layout } from './views.js';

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
const assets = new Map([
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ...['hero', 'villa', 'apartment', 'plot'].map(name => ['/images/' + name + '.jpg', ['images/' + name + '.jpg', 'image/jpeg']]),
]);

function send(response, content, status = 200) {
  response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(content);
}

async function fields(request) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 16384) return null;
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

async function handle(request, response) {
  const { pathname, searchParams } = new URL(request.url, 'http://localhost');
  if (request.method === 'POST' && ['/sell', '/contact', '/enquire'].includes(pathname)) {
    const form = await fields(request);
    if (!form) return send(response, confirmation('The submission was too large.', '/'), 413);
    const get = name => (form.get(name) || '').trim();
    const name = get('name');
    const email = get('email');
    const phone = get('phone');
    const property = pathname === '/enquire' ? listings.find(item => item.id === get('property')) : null;
    if (pathname === '/enquire' && !property) return send(response, confirmation('Listing not found.', '/buy'), 404);
    const selling = pathname === '/sell';
    const back = property ? '/property/' + property.id : pathname;
    const values = selling ? ['title', 'location', 'category', 'price'].map(get) : [];
    const message = get('message');
    const incomplete = selling && (values.some(value => !value || value.length > 160) ||
      !categories.includes(values[2]) || !/^[1-9][0-9]{0,11}$/.test(values[3]));
    if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !/^\+?[\d\s()-]{7,22}$/.test(phone) || phone.replace(/\D/g, '').length < 7 ||
        message.length > 2000 || incomplete || (!message && !selling)) {
      const error = 'Check the required fields and enter valid contact details.';
      const draft = Object.fromEntries(form);
      return send(response, selling ? sell(error, draft) : property ? detail(property, error, draft) : contact(error, draft), 422);
    }
    const storedMessage = selling ? JSON.stringify({ title: values[0], location: values[1], category: values[2], price: Number(values[3]), notes: message }) : message;
    save.run(pathname.slice(1), name, email, phone, property?.id ?? null, storedMessage);
    response.writeHead(303, { Location: '/thanks?kind=' + pathname.slice(1) }).end();
    return;
  }

  if (request.method !== 'GET') return send(response, confirmation('Method not allowed.', '/'), 405);
  if (assets.has(pathname)) {
    const [file, type] = assets.get(pathname);
    const stream = createReadStream(new URL(file, import.meta.url));
    stream.once('open', () => response.setHeader('Content-Type', type));
    await pipeline(stream, response);
    return;
  }
  if (pathname === '/') return send(response, home());
  if (pathname === '/buy') return send(response, browse(searchParams));
  if (pathname === '/sell') return send(response, sell());
  if (pathname === '/contact') return send(response, contact());
  if (pathname === '/thanks') {
    const message = searchParams.get('kind') === 'sell' ? 'Your property submission was received.' : 'Your enquiry was received.';
    return send(response, confirmation(message, '/buy'));
  }
  if (pathname.startsWith('/property/')) {
    const property = listings.find(item => pathname === '/property/' + item.id);
    if (property) return send(response, detail(property));
  }
  send(response, layout('Page not found', '<section class="wrap page"><h1>Page not found</h1><a href="/buy">Browse properties</a></section>'), 404);
}

const port = Number(process.env.PORT || 3000);
createServer((request, response) => {
  handle(request, response).catch(error => {
    console.error(error.code || error.name);
    if (!response.headersSent && !response.destroyed) send(response, confirmation('Something went wrong. Please try again.', '/'), 500);
    else response.destroy();
  });
}).listen(port, process.env.HOST || '127.0.0.1', () => console.log('Rivano listening on port ' + port));
