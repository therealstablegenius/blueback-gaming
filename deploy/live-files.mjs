// Live file guard for bluebackgaming.com. A release published around GitHub can drop files the games need while the
// home page and APIs still answer. This samples the published game files and, with --restore, republishes main.
// Run: node deploy/live-files.mjs [--restore]   Exit 0 = whole, 1 = files missing. --restore needs `gh` signed in.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const BASE = process.env.MONITOR_BASE || 'https://bluebackgaming.com', ROOT = 'axiom0-casino/floor/';
const REPO = process.env.REPO || 'therealstablegenius/blueback-gaming', FLOW = 'deploy-casino.yml';
export const SAMPLE = 200, RESTORE_AT = 5, MAX_RESTORES = 2, WINDOW_H = 3;
// In the repo but never published: build sources, unused plates, retired pages, and documentation.
export const UNPUBLISHED = /(-src\.js|\.d\.ts|\.task|\.md$|river-plate-(barge|bow|helm|marina|party|patrol|peace)\.js|river-run\.(js|css|html))$/;

export function pick(files, n = SAMPLE, offset = Math.random()) {
  const list = files.filter((f) => !UNPUBLISHED.test(f)), step = Math.max(1, list.length / n), out = [];
  for (let i = offset * step; i < list.length; i += step) out.push(list[Math.floor(i)]);
  return out;
}
/** What to do about `missing` files. `runs` are recent deploy runs, newest first: {status, event, createdAt}. */
export function decide(missing, runs, now = Date.now()) {
  if (!missing) return 'ok';
  if (missing < RESTORE_AT) return 'report';
  if (runs.some((r) => r.status !== 'completed')) return 'deploying';
  const recent = runs.filter((r) => r.event === 'workflow_dispatch' && now - Date.parse(r.createdAt) < WINDOW_H * 3600e3);
  return recent.length >= MAX_RESTORES ? 'gave-up' : 'restore';
}
async function gone(file) {
  const url = `${BASE}/casino-floor/${file.split('/').map(encodeURIComponent).join('/')}?guard=${Date.now()}`;
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15000) }); if (r.status !== 404) return false; } catch { return false; } // only a plain "not found" counts; outages belong to monitor.mjs
    await new Promise((r) => setTimeout(r, 1500));
  }
  return true;
}
async function main() {
  const files = execFileSync('git', ['ls-tree', '-r', '-z', '--name-only', 'HEAD', ROOT], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(Boolean).map((f) => f.slice(ROOT.length));
  const todo = pick(files), total = todo.length, missing = [];
  if (!total) throw new Error('no files listed; run from the repository root');
  await Promise.all(Array.from({ length: 12 }, async () => { for (let f; (f = todo.pop());) if (await gone(f)) missing.push(f); }));
  let act = missing.length ? 'report' : 'ok';
  if (missing.length && process.argv.includes('--restore')) {
    const runs = JSON.parse(execFileSync('gh', ['run', 'list', '-R', REPO, '--workflow', FLOW, '-L', '20', '--json', 'status,event,createdAt'], { encoding: 'utf8' }));
    act = decide(missing.length, runs);
    if (act === 'restore') execFileSync('gh', ['workflow', 'run', FLOW, '-R', REPO, '--ref', 'main'], { stdio: 'inherit' });
  }
  const note = { ok: 'whole', report: 'not republished', deploying: 'a deploy is already running', restore: 'republishing main now', 'gave-up': `already republished ${MAX_RESTORES} times in ${WINDOW_H} hours; something keeps replacing the site` }[act];
  const md = missing.length ? `### Live files\n- **Live files: ${missing.length} of ${total} sampled are missing**: ${note}\n${missing.slice(0, 15).map((f) => `  - ${f}`).join('\n')}\n` : `Live files: all ${total} sampled are published.\n`;
  console.log(`${md}\naction=${act}`);
  if (process.env.GITHUB_ACTIONS) { appendFileSync('monitor-report.md', '\n' + md); appendFileSync(process.env.GITHUB_STEP_SUMMARY, md); }
  process.exit(missing.length ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
