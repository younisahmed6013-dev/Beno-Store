import { requireOrderManager } from '../../lib/admin-auth.js';
import {
  assertAllowedOrigin,
  assertJsonRequest,
  getRequestBody,
  handleOptions,
  methodNotAllowed,
  parsePositiveInteger,
  sendError,
  sendJson
} from '../../lib/http.js';
import { ORDER_STATUSES, sanitizeSearchTerm, validateOrderUpdate } from '../../lib/orders.js';
import { getSupabaseAdmin } from '../../lib/supabase.js';

const ORDER_FIELDS = 'id,name,phone,interest,location,message,status,internal_note,source,created_at,updated_at';

async function getStatusSummary(supabase) {
  const results = await Promise.all(
    ORDER_STATUSES.map(async (status) => {
      const { count, error } = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('status', status);
      if (error) throw error;
      return [status, count || 0];
    })
  );

  return Object.fromEntries(results);
}

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;

  try {
    const manager = await requireOrderManager(req);
    const supabase = getSupabaseAdmin();

    if (req.method === 'GET') {
      const page = parsePositiveInteger(req.query?.page, 1, 10000);
      const limit = parsePositiveInteger(req.query?.limit, 25, 100);
      const status = ORDER_STATUSES.includes(req.query?.status) ? req.query.status : null;
      const search = sanitizeSearchTerm(req.query?.q);
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      let query = supabase
        .from('orders')
        .select(ORDER_FIELDS, { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);

      if (status) query = query.eq('status', status);
      // The user value is whitelist-sanitized before it enters the PostgREST OR
      // grammar. Supabase sends parameters over its API; no raw SQL is built.
      if (search) query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`);

      const [{ data: orders, error, count }, summary] = await Promise.all([
        query,
        getStatusSummary(supabase)
      ]);

      if (error) throw error;

      return sendJson(res, 200, {
        ok: true,
        orders: orders || [],
        total: count || 0,
        page,
        limit,
        summary,
        manager: {
          email: manager.user.email,
          name: manager.profile?.display_name || manager.user.email,
          role: manager.role
        }
      });
    }

    if (req.method === 'PATCH') {
      assertJsonRequest(req);
      assertAllowedOrigin(req);
      const update = validateOrderUpdate(getRequestBody(req));
      const { data, error } = await supabase
        .from('orders')
        .update({
          status: update.status,
          internal_note: update.internal_note
        })
        .eq('id', update.id)
        .select(ORDER_FIELDS)
        .single();

      if (error) throw error;

      return sendJson(res, 200, {
        ok: true,
        order: data,
        message: 'تم حفظ تحديث الطلب.'
      });
    }

    return methodNotAllowed(res, ['GET', 'PATCH', 'OPTIONS']);
  } catch (error) {
    return sendError(res, error);
  }
}
