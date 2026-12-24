// When the shared server object can't answer: a plain 503 that says why, never Cloudflare's crash page.
// Reasons are named from Cloudflare's own wording. Its text is passed on only when it's one of those; anything else stays in the log.
export function whyDown(e: any): {reason: string, detail?: string} {
  const m = String(e?.message || e || ''), known = (reason: string) => ({reason, detail: m.replace(/[^\x20-\x7e]/g, '').slice(0, 200)});
  if (/free[ -]?tier|free plan|daily .*limit|exceeded allowed/i.test(m)) return known('daily-limit');
  if (e?.overloaded || /overloaded|too much load|too many requests/i.test(m)) return known('overloaded');
  if (/SQLITE_FULL|database or disk is full/i.test(m)) return known('storage-full');
  if (/code was updated|connection lost|internal error|storage caused object to be reset/i.test(m)) return known('restarting');
  if (/^(Missing SaaS|Unconfigured tenant|Invalid tenant|Invalid Oracle)/i.test(m)) return {reason: 'configuration'};
  return {reason: 'unknown', detail: String(e?.name || 'Error').slice(0, 40)};
}
/** Seconds until the next 00:00 UTC, when Cloudflare's daily limits start over. */
export const untilReset = (now = Date.now()) => Math.ceil((864e5 - now % 864e5) / 1000);
export function outage(e: any, now = Date.now()): Response {
  const why = whyDown(e); console.error('MACHINE unavailable', why.reason, e);
  return new Response(JSON.stringify({ok: false, error: 'game server unavailable', ...why}), {status: 503, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Retry-After': String(why.reason === 'daily-limit' ? untilReset(now) : 30)}});
}
