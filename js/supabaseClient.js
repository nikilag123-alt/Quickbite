import { SUPABASE_URL, ANON_KEY } from './config.js';

// The public key identifies the project; RLS, not the key, authorizes access.
let clientPromise;
export function getClient() {
  if (!clientPromise) clientPromise = (async () => {
    if (SUPABASE_URL.includes('YOUR_') || ANON_KEY.includes('YOUR_')) {
      throw new Error('Setup needed: enter your Supabase project URL and public anon key in js/config.js.');
    }
    if (ANON_KEY.startsWith('sb_secret_')) throw new Error('Use a public anon key, not a secret key.');
    if (ANON_KEY.split('.').length === 3) {
      const payload = JSON.parse(atob(ANON_KEY.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (payload.role !== 'anon') throw new Error('Only the public anon key is allowed.');
    }
    // Supabase client needs the project root, never the REST endpoint suffix.
    const projectUrl = SUPABASE_URL.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
    let parsedUrl;
    try { parsedUrl = new URL(projectUrl); } catch { throw new Error('Invalid Supabase URL. Use https://YOUR_PROJECT_REF.supabase.co'); }
    if (!['https:', 'http:'].includes(parsedUrl.protocol) || parsedUrl.pathname !== '/') {
      throw new Error('Use the Supabase project root URL only; do not add /rest/v1 or /auth/v1.');
    }
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.95.3/+esm');
    return createClient(projectUrl, ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  })();
  return clientPromise;
}
