import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { createRequestHandler } from './app.js';
import { localRecords } from './local-storage.js';
import { createRecords } from './records.js';

const assets = new Map([
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/chat.js', ['chat.js', 'text/javascript; charset=utf-8']],
  ['/language.js', ['language.js', 'text/javascript; charset=utf-8']],
  ['/site.js', ['site.js', 'text/javascript; charset=utf-8']],
  ['/intro.js', ['intro.js', 'text/javascript; charset=utf-8']],
  ['/experience.js', ['experience.js', 'text/javascript; charset=utf-8']],
  ['/images/rivano-logo-full.webp', ['images/rivano-logo-full.webp', 'image/webp']],
  ...['inter-latin-wght-normal', 'source-serif-4-latin-wght-normal', 'source-serif-4-latin-wght-italic',
    'noto-sans-devanagari-devanagari-wght-normal'].map(name => ['/fonts/' + name + '.woff2', ['fonts/' + name + '.woff2', 'font/woff2']]),
  ['/images/rivano-logo.webp', ['images/rivano-logo.webp', 'image/webp']],
  ['/images/rivano-icon.png', ['images/rivano-icon.png', 'image/png']],
  ...['hero', 'villa', 'apartment', 'plot'].map(name => ['/images/' + name + '.jpg', ['images/' + name + '.jpg', 'image/jpeg']]),
]);

async function serveAsset(pathname, request, response) {
  if (request.method !== 'GET' || !assets.has(pathname)) return false;
  const [file, type] = assets.get(pathname);
  const stream = createReadStream(new URL('./public/' + file, import.meta.url));
  stream.once('open', () => response.setHeader('Content-Type', type));
  await pipeline(stream, response);
  return true;
}

const port = Number(process.env.PORT || 3000);
createServer(createRequestHandler(localRecords(createRecords), serveAsset))
  .listen(port, process.env.HOST || '127.0.0.1', () => console.log('Rivano listening on port ' + port));
