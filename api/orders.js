import {
  assertAllowedOrigin,
  assertJsonRequest,
  getClientIp,
  getRequestBody,
  handleOptions,
  methodNotAllowed,
  sendError,
  sendJson
} from '../lib/http.js';
import { validatePublicOrder } from '../lib/orders.js';
import { enforcePublicOrderRateLimit } from '../lib/rate-limit.js';
import { getSupabaseAdmin } from '../lib/supabase.js';

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST', 'OPTIONS']);

  try {
    assertJsonRequest(req);
    assertAllowedOrigin(req);
    enforcePublicOrderRateLimit(req, res, getClientIp(req));

    const payload = validatePublicOrder(getRequestBody(req));

    // Quietly accept bot submissions without creating database records.
    if (payload.isSpam) {
      return sendJson(res, 201, { ok: true });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('orders')
      .insert(payload.order)
      .select('id, created_at')
      .single();

    if (error) {
      console.error('Supabase order insert failed:', error);
      throw error;
    }

    return sendJson(res, 201, {
      ok: true,
      order: data,
      message: 'تم استلام طلبك بنجاح.'
    });
  } catch (error) {
    return sendError(res, error);
  }
}
