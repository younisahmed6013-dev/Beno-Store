import { ApiError } from './http.js';

// Best-effort in-memory limiter. It protects warm Vercel instances from bursts.
// For globally shared limiting across serverless instances, pair this with
// Upstash Redis or Vercel Firewall before accepting high-volume traffic.
const buckets = new Map();

function numberFromEnv(name, fallback, min, max) {
  const value = Number.parseInt(process.env[name] || '', 10);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(value, min), max);
}

export function enforcePublicOrderRateLimit(req, res, key) {
  const limit = numberFromEnv('PUBLIC_ORDER_RATE_LIMIT', 5, 1, 50);
  const windowMs = numberFromEnv('PUBLIC_ORDER_RATE_WINDOW_MS', 10 * 60 * 1000, 60_000, 3_600_000);
  const now = Date.now();
  const bucketKey = `orders:${key}`;
  const previous = (buckets.get(bucketKey) || []).filter((timestamp) => now - timestamp < windowMs);

  if (previous.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((windowMs - (now - previous[0])) / 1000));
    res.setHeader('Retry-After', String(retryAfter));
    res.setHeader('RateLimit-Limit', String(limit));
    res.setHeader('RateLimit-Remaining', '0');
    throw new ApiError(429, 'تم إرسال عدد كبير من الطلبات. يرجى المحاولة لاحقًا.', 'RATE_LIMITED');
  }

  previous.push(now);
  buckets.set(bucketKey, previous);
  res.setHeader('RateLimit-Limit', String(limit));
  res.setHeader('RateLimit-Remaining', String(Math.max(0, limit - previous.length)));

  // Lightweight pruning keeps the warm function's memory bounded.
  if (buckets.size > 2_000) {
    for (const [storedKey, timestamps] of buckets.entries()) {
      if (!timestamps.some((timestamp) => now - timestamp < windowMs)) buckets.delete(storedKey);
    }
  }
}
