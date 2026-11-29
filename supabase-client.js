import { createClient } from '@supabase/supabase-js';

export function createHostedStorageClient(configuration = process.env, fetcher = globalThis.fetch) {
  const url = configuration.SUPABASE_URL || configuration.NEXT_PUBLIC_SUPABASE_URL;
  const key = configuration.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  const endpoint = new URL(url);
  if (endpoint.protocol !== 'https:' || endpoint.origin !== endpoint.href.replace(/\/$/, '')) {
    throw new Error('Supabase storage requires an HTTPS project origin');
  }
  if (key.startsWith('sb_publishable_') || key === configuration.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('Supabase private storage requires a server-only key');
  }

  return createClient(endpoint.origin, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => fetcher(input, {
        ...init,
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      }),
    },
  });
}
