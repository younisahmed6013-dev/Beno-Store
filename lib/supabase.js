import { createAdminClient, resolveEnv } from '@supabase/server/core';
import WebSocket from 'ws';
import { ApiError } from './http.js';

function readEnvironment(name) {
  const value = process.env[name]?.trim();
  const isPlaceholder = !value
    || /^(?:YOUR_|PASTE_|REPLACE_)/i.test(value)
    || /^sb_(?:publishable|secret)_YOUR_/i.test(value)
    || /:\/\/YOUR_/i.test(value);

  if (isPlaceholder) {
    throw new ApiError(
      503,
      `إعداد ${name} غير مكتمل. أضف القيمة في متغيرات البيئة الخاصة بـ Vercel أو ملف .env المحلي.`,
      'SUPABASE_NOT_CONFIGURED'
    );
  }
  return value;
}

function isLoopbackHost(hostname) {
  return hostname === 'localhost'
    || hostname.endsWith('.localhost')
    || hostname === '[::1]'
    || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname);
}

export function getSupabasePublicConfig() {
  return {
    url: readEnvironment('SUPABASE_URL'),
    publishableKey: readEnvironment('SUPABASE_PUBLISHABLE_KEY')
  };
}

export function assertSupabaseAuthConfiguration() {
  readEnvironment('SUPABASE_URL');
  const jwksUrl = readEnvironment('SUPABASE_JWKS_URL');

  try {
    const parsed = new URL(jwksUrl);
    const allowLocalHttp = parsed.protocol === 'http:' && isLoopbackHost(parsed.hostname);
    if (parsed.protocol !== 'https:' && !allowLocalHttp) throw new Error('Invalid JWKS protocol');
    return jwksUrl;
  } catch {
    throw new ApiError(
      503,
      'إعداد SUPABASE_JWKS_URL غير صالح. استخدم رابط HTTPS الخاص بمفاتيح المشروع.',
      'SUPABASE_NOT_CONFIGURED'
    );
  }
}

export function getSupabaseAdmin() {
  // @supabase/server resolves SUPABASE_URL + SUPABASE_SECRET_KEY and creates
  // a stateless service client. The secret key is never returned to a browser.
  try {
    // Validate our local placeholders before @supabase/server resolves its env.
    readEnvironment('SUPABASE_URL');
    readEnvironment('SUPABASE_SECRET_KEY');
    const { error } = resolveEnv();
    if (error) throw error;
    return createAdminClient({
      // supabase-js initializes a Realtime client even though this project uses
      // only REST queries. Node 20 has no global WebSocket, so inject `ws` to
      // keep Vercel/local Node functions compatible without changing globals.
      supabaseOptions: {
        realtime: { transport: WebSocket }
      }
    });
  } catch {
    throw new ApiError(
      503,
      'إعداد Supabase السري غير مكتمل. تأكد من SUPABASE_SECRET_KEY و SUPABASE_URL.',
      'SUPABASE_NOT_CONFIGURED'
    );
  }
}

export function getAllowedAdminEmails() {
  return new Set(
    (process.env.ADMIN_ALLOWED_EMAILS || '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  );
}
