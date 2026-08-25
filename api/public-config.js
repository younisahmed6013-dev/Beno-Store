import { handleOptions, methodNotAllowed, sendError, sendJson } from '../lib/http.js';
import { getSupabasePublicConfig } from '../lib/supabase.js';

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET', 'OPTIONS']);

  try {
    // A Supabase publishable key is intentionally designed for browser use.
    // The secret key and JWKS configuration are never returned here.
    const config = getSupabasePublicConfig();
    return sendJson(res, 200, {
      ok: true,
      supabaseUrl: config.url,
      supabasePublishableKey: config.publishableKey
    });
  } catch (error) {
    return sendError(res, error);
  }
}
