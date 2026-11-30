import { createRequestHandler } from '../app.js';
import { hostedRecords } from '../records.js';
import { createHostedStorageClient } from '../supabase-client.js';

let client;
try {
  client = createHostedStorageClient();
} catch (error) {
  console.error('Supabase storage configuration rejected:', error.message);
}
const handle = createRequestHandler(client ? hostedRecords(client) : null, undefined, true);

export default function rivano(request, response) {
  const url = new URL(request.url, 'http://localhost');
  const route = url.searchParams.get('__rivano_path');
  if (url.pathname === '/api/rivano' && route &&
      (route === '/sitemap.xml' || route === '/robots.txt' || /^\/(?:[a-z-]+(?:\/[a-z0-9-]+)?|media\/[a-z0-9-]+\/[A-Za-z0-9_-]+|asset\/[A-Za-z0-9_-]+)?$/.test(route))) {
    url.pathname = route;
    url.searchParams.delete('__rivano_path');
    request.url = url.pathname + url.search;
  }
  return handle(request, response);
}
