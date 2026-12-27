/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Contract: Auditable V/A/D appraisal events + deterministic replay hashing.
 * Zero network calls; does not mutate script_book or register routes.
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function canonicalize(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(canonicalize);
  const out = {};
  for (const key of Object.keys(value).sort()) {
    const v = value[key];
    if (v !== undefined) out[key] = canonicalize(v);
  }
  return out;
}

export function validateAppraisalEvent(event) {
  const errors = [];
  if (!event || typeof event !== 'object') {
    return { ok: false, errors: ['Event must be an object'] };
  }
  if (typeof event.eventId !== 'string' || event.eventId.trim() === '') {
    errors.push('Missing eventId');
  }
  if (typeof event.appraiserId !== 'string' || event.appraiserId.trim() === '') {
    errors.push('Missing appraiserId (whoever tags the event is the engine)');
  }
  if (typeof event.tick !== 'number' || !Number.isInteger(event.tick) || event.tick < 0) {
    errors.push('Missing or invalid integer tick');
  }

  for (const axis of ['dp', 'da', 'dd']) {
    const val = event[axis];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < -1 || val > 1) {
      errors.push(`${axis} must be a finite number in [-1, 1]`);
    }
  }

  const conf = event.confidence ?? 1.0;
  if (typeof conf !== 'number' || !Number.isFinite(conf) || conf < 0 || conf > 1) {
    errors.push('confidence must be in [0, 1]');
  }

  const scarA = event.scarA ?? 0.0;
  if (typeof scarA !== 'number' || !Number.isFinite(scarA) || scarA < 0 || scarA > 0.6) {
    errors.push('scarA must be in [0, 0.6]');
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    normalized: {
      eventId: event.eventId.trim(),
      appraiserId: event.appraiserId.trim(),
      tick: event.tick,
      dp: clamp(event.dp, -1, 1),
      da: clamp(event.da, -1, 1),
      dd: clamp(event.dd, -1, 1),
      confidence: clamp(conf, 0, 1),
      scarA: clamp(scarA, 0, 0.6),
      sourceRef: event.sourceRef ?? null,
    },
  };
}

export async function sha256Hex(payload) {
  const canonicalJson = JSON.stringify(canonicalize(payload));
  if (typeof globalThis.crypto?.subtle !== 'undefined') {
    const bytes = new TextEncoder().encode(canonicalJson);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const { createHash } = await import('node:crypto');
  return createHash('sha256').update(canonicalJson, 'utf8').digest('hex');
}
