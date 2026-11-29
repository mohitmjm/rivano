import { createRequestHandler } from '../app.js';

async function saveHostedRequest(submission) {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw Object.assign(new Error('Hosted storage is not configured'), { code: 'MISSING_STORAGE_CONFIG' });
  }

  const endpoint = new URL('/rest/v1/requests', SUPABASE_URL);
  if (endpoint.protocol !== 'https:') throw new Error('Hosted storage requires HTTPS');
  const headers = {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    'Content-Type': 'application/json',
    Prefer: 'return=minimal',
  };
  if (SUPABASE_SERVICE_ROLE_KEY.startsWith('eyJ')) {
    headers.Authorization = 'Bearer ' + SUPABASE_SERVICE_ROLE_KEY;
  }
  const response = await fetch(endpoint, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers,
    body: JSON.stringify(submission),
  });
  if (!response.ok) throw Object.assign(new Error('Hosted storage rejected the submission'), { code: 'STORAGE_HTTP_' + response.status });
}

const handle = createRequestHandler(saveHostedRequest);

export default function rivano(request, response) {
  const url = new URL(request.url, 'http://localhost');
  const route = url.searchParams.get('__rivano_path');
  if (url.pathname === '/api/rivano' && route &&
      /^\/(?:(?:buy|sell|contact|enquire|thanks)|property\/[a-z0-9-]+)?$/.test(route)) {
    url.pathname = route;
    url.searchParams.delete('__rivano_path');
    request.url = url.pathname + url.search;
  }
  return handle(request, response);
}
