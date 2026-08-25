import { ApiError } from './http.js';

export const ORDER_STATUSES = ['new', 'contacted', 'in_progress', 'completed', 'cancelled'];
const ORDER_STATUS_SET = new Set(ORDER_STATUSES);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function asText(value, maxLength = 255) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLength);
}

export function normalizePhone(value) {
  return asText(value, 32).replace(/[^0-9+()\-\s]/g, '').replace(/\s+/g, ' ').trim();
}

export function validatePublicOrder(payload) {
  // Honeypot: bots often fill a field that genuine visitors never see.
  if (asText(payload.website, 200)) {
    return { isSpam: true };
  }

  const name = asText(payload.name, 100);
  const phone = normalizePhone(payload.phone);
  const interest = asText(payload.interest, 140) || 'استشارة عامة';
  const location = asText(payload.location, 140) || null;
  const message = asText(payload.message, 1000) || null;

  if (name.length < 2) {
    throw new ApiError(400, 'يرجى إدخال اسم صالح.', 'INVALID_NAME');
  }

  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6 || digits.length > 20) {
    throw new ApiError(400, 'يرجى إدخال رقم تواصل صالح.', 'INVALID_PHONE');
  }

  return {
    isSpam: false,
    order: {
      name,
      phone,
      interest,
      location,
      message,
      source: 'website',
      status: 'new'
    }
  };
}

export function validateOrderUpdate(payload) {
  const id = asText(payload.id, 64);
  const status = asText(payload.status, 30);
  const internalNote = asText(payload.internal_note, 2000) || null;

  if (!UUID_PATTERN.test(id)) {
    throw new ApiError(400, 'معرّف الطلب غير صالح.', 'INVALID_ORDER_ID');
  }
  if (!ORDER_STATUS_SET.has(status)) {
    throw new ApiError(400, 'حالة الطلب غير صالحة.', 'INVALID_ORDER_STATUS');
  }

  return { id, status, internal_note: internalNote };
}

export function sanitizeSearchTerm(value) {
  // The term is passed through Supabase's query builder, not raw SQL. We still
  // whitelist human name/phone characters so it cannot change PostgREST's OR
  // filter grammar (commas, parentheses, dots, wildcards, operators, etc.).
  return asText(value, 80)
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
