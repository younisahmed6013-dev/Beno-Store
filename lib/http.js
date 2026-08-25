export class ApiError extends Error {
  constructor(status, message, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function setNoStore(res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

export function sendJson(res, status, payload) {
  setNoStore(res);
  return res.status(status).json(payload);
}

export function sendError(res, error) {
  if (error instanceof ApiError) {
    return sendJson(res, error.status, {
      ok: false,
      error: error.code,
      message: error.message
    });
  }

  console.error('Unhandled API error:', error);
  return sendJson(res, 500, {
    ok: false,
    error: 'INTERNAL_ERROR',
    message: 'حدث خطأ غير متوقع. يرجى المحاولة لاحقًا.'
  });
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  return sendJson(res, 405, {
    ok: false,
    error: 'METHOD_NOT_ALLOWED',
    message: 'طريقة الطلب غير مدعومة.'
  });
}

export function getRequestBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;

  try {
    return JSON.parse(req.body);
  } catch {
    throw new ApiError(400, 'تعذر قراءة بيانات الطلب.', 'INVALID_JSON');
  }
}

export function assertJsonRequest(req) {
  const contentType = String(req.headers?.['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    throw new ApiError(415, 'نوع بيانات الطلب يجب أن يكون JSON.', 'UNSUPPORTED_MEDIA_TYPE');
  }
}

function normalizeOrigin(value) {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function assertAllowedOrigin(req) {
  const origin = req.headers?.origin;
  // Requests without an Origin are typically server-to-server or command-line
  // requests. Browser form requests always include Origin and are checked below.
  if (!origin) return;

  const allowed = new Set();
  const configured = [process.env.SITE_URL, ...(process.env.ALLOWED_ORIGINS || '').split(',')];
  configured.filter(Boolean).forEach((value) => {
    const normalized = normalizeOrigin(value.trim());
    if (normalized) allowed.add(normalized);
  });

  const forwardedHost = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '').split(',')[0].trim();
  const localHost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(forwardedHost);
  const defaultProto = localHost ? 'http' : 'https';
  const forwardedProto = String(req.headers?.['x-forwarded-proto'] || defaultProto).split(',')[0].trim();
  if (forwardedHost) {
    const requestOrigin = normalizeOrigin(`${forwardedProto}://${forwardedHost}`);
    if (requestOrigin) allowed.add(requestOrigin);
  }

  if (!allowed.has(normalizeOrigin(origin))) {
    throw new ApiError(403, 'مصدر الطلب غير مسموح.', 'ORIGIN_NOT_ALLOWED');
  }
}

export function getBearerToken(req) {
  const authorization = req.headers?.authorization || '';
  const [scheme, token] = authorization.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

export function getClientIp(req) {
  return String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown')
    .split(',')[0]
    .trim()
    .slice(0, 80);
}

export function parsePositiveInteger(value, fallback, max = 100) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

export function handleOptions(req, res) {
  if (req.method !== 'OPTIONS') return false;
  setNoStore(res);
  res.status(204).end();
  return true;
}
