import { verifyCredentials } from '@supabase/server/core';
import { ApiError, getBearerToken } from './http.js';
import {
  assertSupabaseAuthConfiguration,
  getAllowedAdminEmails,
  getSupabaseAdmin
} from './supabase.js';

const MANAGER_ROLES = new Set(['admin', 'staff']);

export async function requireOrderManager(req) {
  const token = getBearerToken(req);
  if (!token) {
    throw new ApiError(401, 'يرجى تسجيل الدخول أولًا.', 'UNAUTHENTICATED');
  }

  // @supabase/server validates the signed-in user's JWT against the configured
  // JWKS before any database access happens. This avoids trusting decoded JWT
  // payloads without cryptographic verification.
  assertSupabaseAuthConfiguration();
  const { data: auth, error: authError } = await verifyCredentials(
    { token, apikey: null },
    { auth: 'user' }
  );

  if (authError || !auth?.userClaims) {
    throw new ApiError(401, 'جلسة الدخول غير صالحة أو انتهت.', 'INVALID_SESSION');
  }

  const user = auth.userClaims;
  const supabase = getSupabaseAdmin();
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, display_name')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    throw new ApiError(500, 'تعذر التحقق من صلاحيات الإدارة.', 'PROFILE_LOOKUP_FAILED');
  }

  const allowedByEmail = getAllowedAdminEmails().has((user.email || '').toLowerCase());
  const role = profile?.role || 'viewer';

  if (!allowedByEmail && !MANAGER_ROLES.has(role)) {
    throw new ApiError(403, 'هذا الحساب لا يملك صلاحية إدارة الطلبات.', 'FORBIDDEN');
  }

  return {
    user,
    profile,
    role: allowedByEmail && !MANAGER_ROLES.has(role) ? 'admin' : role
  };
}
