// Live monitor for bluebackgaming.com — pages, game code, APIs, WebSocket hubs, security headers, response times.
// Run: node deploy/monitor.mjs [--deep]   (--deep also opens a real Arena WebSocket and waits for WELCOME)
// Writes a Markdown report to $GITHUB_STEP_SUMMARY (when set) and to monitor-report.md; exits 1 if anything failed.
import { writeFileSync, appendFileSync } from 'node:fs';

const BASE = process.env.MONITOR_BASE || 'https://bluebackgaming.com';
const DEEP = process.argv.includes('--deep');
const SLOW_MS = 4000;
const results = [];

async function timed(fn) { const t = performance.now(); try { const v = await fn(); return { ...v, ms: Math.round(performance.now() - t) }; } catch (e) { return { ok: false, why: String(e && e.message || e), ms: Math.round(performance.now() - t) }; } }
async function get(path, { expect = 200, contains = null, json = null, header = null, code = false, ua = 'BluebackMonitor/1.0' } = {}) {
  const r = await fetch(BASE + path, { redirect: 'follow', headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(15000) });
  const body = await r.text();
  if (r.status !== expect) return { ok: false, why: `HTTP ${r.status} (want ${expect})` };
  if (code && (body.length < 200 || /^\s*<!doctype|^\s*<html/i.test(body))) return { ok: false, why: 'missing (got an HTML page or empty file)' };
  if (contains && !body.includes(contains)) return { ok: false, why: `missing "${contains}"` };
  if (json) { let j; try { j = JSON.parse(body); } catch { return { ok: false, why: 'not JSON' }; } const bad = json(j); if (bad) return { ok: false, why: bad }; }
  if (header) { const [h, re] = header; const v = r.headers.get(h) || ''; if (!re.test(v)) return { ok: false, why: `header ${h} wrong: "${v.slice(0, 80)}"` }; }
  return { ok: true, why: `${body.length.toLocaleString()} bytes` };
}
async function check(group, name, fn) { const r = await timed(fn); if (r.ok && r.ms > SLOW_MS) r.slow = true; results.push({ group, name, ...r }); }

// Pages people land on
await check('Pages', 'Home', () => get('/', { contains: '<html', header: ['content-type', /^text\/html/] }));
await check('Pages', 'Casino floor', () => get('/casino-floor/', { contains: 'Truth Ave Relay', header: ['content-type', /^text\/html/] }));
await check('Pages', 'Truth Ave Relay', () => get('/truth-ave', { contains: 'truth-ave.js', header: ['content-security-policy', /script-src 'self'/] }));
await check('Pages', 'Killa City Arena', () => get('/killa-city', { contains: 'killa-city.js', header: ['content-security-policy', /script-src 'self'/] }));
await check('Pages', 'Style sheet', () => get('/doors.css', { header: ['content-type', /^text\/css/] }));
// Game code (a missing module = a black screen)
for (const f of ['three.module.js', 'postfx.js', 'truth-ave.js', 'truth-ave-core.js', 'truth-ave-audio.js', 'truth-ave-openings.js', 'truth-ave-radio.js', 'truth-ave-combat.js', 'truth-ave-armory.js', 'truth-ave-arsenal.js', 'truth-ave-tactical.js', 'truth-ave-police.js', 'truth-ave-vehicle.js', 'truth-ave-musclecar.js', 'truth-ave-carphysics.js', 'truth-ave-v8.js', 'truth-ave-humans.js', 'killa-city.js', 'killa-city.css', 'kc-world.js', 'floor.js'])
  await check('Game code', f, () => get('/casino-floor/' + f, { code: true }));
// APIs
await check('APIs', '/health', () => get('/health', { json: (j) => (j.ok === true ? null : 'ok is not true') }));
await check('APIs', 'Howard opening picker', () => get('/truth-ave/opening?n=64', { json: (j) => (Number.isInteger(j.pick) && j.pick >= -1 && j.pick < 64 ? null : 'bad pick') }));
await check('APIs', 'Stage queue', () => get('/api/stage/queue', { json: (j) => (j && typeof j === 'object' ? null : 'not an object') }));
// WebSocket hubs: a plain GET must be refused with 426 (route alive + Durable Object reachable, no ghost player)
for (const hub of ['/world/ws', '/truth-ave/ws', '/arena/ws', '/drag/ws', '/tour/ws']) await check('Live hubs', hub, () => get(hub, { expect: 426 }));
if (DEEP) {
  await check('Live hubs', 'Arena handshake (WELCOME)', () => new Promise((resolve) => {
    const ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/arena/ws', { headers: { Origin: BASE } });
    let fin = false; const done = (r) => { if (fin) return; fin = true; clearTimeout(t); try { ws.close(); } catch { /* closed */ } resolve(r); };
    const t = setTimeout(() => done({ ok: false, why: 'no WELCOME in 8 s' }), 8000);
    ws.onmessage = (e) => { try { const m = JSON.parse(e.data); if (m.type === 'WELCOME') done({ ok: true, why: `wave ${m.wave}, ${m.players.length} runner(s), ${m.leaderboard.length} on leaderboard` }); else if (m.type === 'FULL') done({ ok: true, why: 'arena full (16)' }); } catch { /* ignore */ } };
    ws.onerror = () => done({ ok: false, why: 'WebSocket error' });
  }));
  // Books a seat on tomorrow's history tour the way the booking form does, then gives it back.
  await check('Live hubs', 'Tour reservation (book and cancel)', () => new Promise((resolve) => {
    const ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/tour/ws', { headers: { Origin: BASE } }), dep = Math.floor(Date.now() / 3600000) + 20;
    let fin = false, step = 'no welcome'; const done = (r) => { if (fin) return; fin = true; clearTimeout(t); try { ws.close(); } catch { /* closed */ } resolve(r); };
    const t = setTimeout(() => done({ ok: false, why: step + ' in 10 s' }), 10000);
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'welcome') { step = 'no reservation'; ws.send(JSON.stringify({ t: 'book', dep })); } else if (m.t === 'booked') { step = 'no cancellation'; ws.send(JSON.stringify({ t: 'cancel', dep, code: m.code })); } else if (m.t === 'canceled') done({ ok: m.ok, why: 'seat booked and returned' }); else if (m.t === 'nobook') done({ ok: m.why === 'full', why: 'not booked: ' + m.why }); };
    ws.onerror = (e) => done({ ok: false, why: 'WebSocket error ' + (e.message || '') }); ws.onclose = (e) => done({ ok: false, why: 'closed ' + e.code });
  }));
}

const failed = results.filter((r) => !r.ok), slow = results.filter((r) => r.ok && r.slow);
const stamp = new Date().toISOString();
let md = `## ${failed.length ? '🔴' : slow.length ? '🟡' : '🟢'} bluebackgaming.com — ${results.length - failed.length}/${results.length} checks passed\n\n${stamp}${DEEP ? ' · deep run' : ''}\n\n`;
if (failed.length) md += `### Failing\n${failed.map((r) => `- **${r.group} · ${r.name}** — ${r.why} (${r.ms} ms)`).join('\n')}\n\n`;
if (slow.length) md += `### Slow (> ${SLOW_MS / 1000} s)\n${slow.map((r) => `- ${r.group} · ${r.name} — ${r.ms} ms`).join('\n')}\n\n`;
md += '| Group | Check | Result | Time |\n|---|---|---|---|\n' + results.map((r) => `| ${r.group} | ${r.name} | ${r.ok ? (r.slow ? '🟡' : '✅') : '❌'} ${r.why} | ${r.ms} ms |`).join('\n') + '\n';
writeFileSync('monitor-report.md', md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
console.log(md);
process.exit(failed.length ? 1 : 0);
