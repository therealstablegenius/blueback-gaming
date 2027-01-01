// Read-only: compares the code files of this build with what bluebackgaming.com is serving. Changes nothing.
import { createHash } from 'node:crypto'; import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { dirname, join, posix } from 'node:path';
const BASE = 'https://bluebackgaming.com/', D = 'dist-casino', all = new Set(readdirSync(D, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(D.length + 1)));
const code = [...all].filter((f) => /\.(m?js|html|css|json|webmanifest)$/.test(f)), sha = (b) => createHash('sha256').update(b).digest('hex'), R = { same: 0, differ: [], notLive: [], error: [], onlyLive: [] }, refs = new Map();
const get = async (f, method = 'GET') => { for (let k = 0; k < 3; k++) { try { const r = await fetch(BASE + f.split('/').map(encodeURIComponent).join('/') + '?cmp=' + Date.now(), { method, redirect: 'follow', signal: AbortSignal.timeout(20000) }); if (r.status < 500) return r; } catch {} await new Promise((s) => setTimeout(s, 1500)); } return null; };
const each = (list, n, fn) => Promise.all(Array.from({ length: n }, async () => { for (let f; (f = list.pop());) await fn(f); }));
await each([...code], 6, async (f) => {
  const r = await get(f); if (!r) return R.error.push(f); if (r.status === 404) return R.notLive.push(f); if (!r.ok) return R.error.push(f + ' ' + r.status);
  const live = Buffer.from(await r.arrayBuffer()), t = live.toString();
  for (const m of t.matchAll(/["'`(]((?:\.{1,2}\/|\/)[\w./-]+\.(?:m?js|html|css|json|glb|mp3|webp|jpg|png|wasm))/g)) { const p = posix.normalize(m[1][0] === '/' ? m[1].slice(1) : posix.join(posix.dirname(f), m[1])); if (!p.startsWith('..') && !all.has(p)) refs.set(p, f); }
  if (sha(live) === sha(readFileSync(join(D, f)))) return R.same++;
  R.differ.push(f); const o = join('live-files', f); mkdirSync(dirname(o), { recursive: true }); writeFileSync(o, live); const b = join('build-files', f); mkdirSync(dirname(b), { recursive: true }); writeFileSync(b, readFileSync(join(D, f)));
});
await each([...refs.keys()], 6, async (p) => { const r = await get(p, 'HEAD'); if (r?.ok && !/text\/html/.test(p.endsWith('.html') ? '' : r.headers.get('content-type') || '')) R.onlyLive.push(p + '  <- ' + refs.get(p)); });
const b = await get('build.json'); if (b?.ok) { const j = JSON.parse(await b.text()); console.log('LIVE BUILD', j.commit, j.builtAt); }
console.log(JSON.stringify(R, null, 1)); mkdirSync('live-files', { recursive: true }); writeFileSync('live-files/_report.json', JSON.stringify(R, null, 1));
