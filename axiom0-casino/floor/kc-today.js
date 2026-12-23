/**
 * TODAY IN KANSAS CITY — one job a day, taken from what the city is really dealing with (src/kc-today.ts, /api/kc-today).
 * Snow on the ground? Dig out five walks. Rain? Clear the drains. Quiet day? The job comes off a local headline, with a link to it.
 * You do it by getting there and standing still. The city is real. The job is the game's.
 */
const KEY = 'bb-kc-job-v1';
let got = null;
export const kcDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(d);
export async function fetchToday() {
  if (got && Date.now() - got.t < 5 * 60000 && Date.now() - Date.parse(got.d.at) < 60 * 60000) return got.d;
  try {
    const r = await fetch('/api/kc-today'); if (!r.ok) throw Error(r.status);
    const d = await r.json(), at = Date.parse(d?.at);
    if (!d?.weather?.ground || !d?.job || !(at <= Date.now() && Date.now() - at < 60 * 60000)) throw Error('Unavailable city reading');
    got = { t: Date.now(), d }; return d;
  } catch { return got && Date.now() - Date.parse(got.d.at) < 60 * 60000 ? got.d : null; }
}
/** Five spots, the same ones all day from the same place, near enough to walk. */
export function pickSpots(all, from, day, n = 5) {
  let s = 0; for (const c of day) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const far = (p) => Math.hypot(p.x - from.x, p.z - from.z), near = all.filter((p) => far(p) > 18 && far(p) < 260).sort((a, b) => far(a) - far(b)), out = [];
  for (let i = s % 3; i < near.length && out.length < n; i++) if (out.every((o) => Math.hypot(o.x - near[i].x, o.z - near[i].z) > 26)) out.push(near[i]);
  return out;
}
export class DayJob {
  /** o: { scene, job (from /api/kc-today), spots [{x,z}], toast(text), done(job), store } */
  constructor(THREE, { scene, job, spots, toast, done, store = null }) {
    try { store ||= globalThis.localStorage; } catch { /* private window */ }
    this.o = { scene, toast, done, store }; this.job = job; this.day = kcDay(); this.n = 0; this.hold = 0; this.t = 0; this.at = null;
    this.finished = this.read() === this.day; this.g = new THREE.Group(); this.g.name = 'kc-today';
    const snow = job.id === 'snow', gold = (opacity) => new THREE.MeshBasicMaterial({ color: 0xffc66b, transparent: true, opacity, depthWrite: false });
    const pile = new THREE.MeshStandardMaterial({ color: snow ? 0xe6ecf5 : job.id === 'ice' ? 0xb8d0dc : 0x8a6a44, roughness: 0.95 });
    this.spots = this.finished ? [] : spots.map((p) => {
      const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 40).rotateX(Math.PI / 2), gold(0.85)), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 26, 8, 1, true).translate(0, 13, 0), gold(0.28)), heap = new THREE.Group();
      for (let i = 0; i < (snow ? 7 : 3); i++) {
        const b = new THREE.Mesh(snow ? new THREE.SphereGeometry(0.5, 12, 8) : new THREE.BoxGeometry(0.42, 0.34, 0.42), pile), r = 0.3 + i * 0.1;
        b.position.set(Math.sin(i * 2.4) * r, snow ? 0.08 : i === 2 ? 0.51 : 0.17, Math.cos(i * 2.4) * r); if (snow) b.scale.set(1.2, 0.55, 1); heap.add(b);
      }
      ring.position.y = 0.12; g.add(ring, beam, heap); g.position.set(p.x, p.y || 0, p.z); this.g.add(g);
      return { ...p, g, ring, heap, done: false };
    });
    scene.add(this.g);
  }
  read() { try { return this.o.store?.getItem(KEY); } catch { return null; } }
  get label() { return this.finished ? `${this.job.title}: done today` : this.spots.length ? `${this.job.title} ${this.n}/${this.spots.length}` : ''; }
  update(dt, p) {
    if (this.finished || !this.spots.length) return;
    this.t += dt; for (const q of this.spots) if (!q.done) q.ring.scale.setScalar(1 + Math.sin(this.t * 2.6) * 0.06);
    const s = this.spots.find((q) => !q.done && Math.hypot(q.x - p.x, q.z - p.z) < 2.6);
    if (s !== this.at) { if (this.at) this.at.heap.scale.setScalar(1); this.at = s || null; this.hold = 0; if (s) this.o.toast?.(`${this.job.act}: stand here a moment.`); }
    if (!s) return;
    this.hold += dt; s.heap.scale.setScalar(Math.max(0.02, 1 - this.hold / 2.6)); if (this.hold < 2.6) return;
    s.done = true; s.g.visible = false; this.at = null; this.hold = 0; this.n++;
    if (this.n < this.spots.length) { this.o.toast?.(`${this.n} of ${this.spots.length} ${this.job.unit}.`); return; }
    this.finished = true; try { this.o.store?.setItem(KEY, this.day); } catch { /* private window */ } this.o.done?.(this.job);
  }
}
/** A shared, read-only view of verified-source reports. A game job is a fictional activity, not a real city assignment. */
export function todayCard(d, { showJob = true, now = Date.now() } = {}) {
  const el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; };
  const box = el('section', '', 'kc-today');
  const at = Date.parse(d?.at);
  if (!d || !(at <= now && now - at < 60 * 60000)) {
    box.append(el('strong', 'Kansas City reports unavailable'), el('p', 'No recent city reading is available. Try again later.'));
    return box;
  }
  const w = d.weather, g = w.ground;
  const when = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  box.append(el('strong', 'Kansas City reports'), el('p', `Last checked ${when.format(at)}${now - at >= 5 * 60000 ? ' · cached' : ''}`));
  if (w.ok) box.append(el('p', [`${w.tempF}°F${w.feels !== null && Math.abs(w.feels - w.tempF) > 3 ? `, feels like ${w.feels}°` : ''}`, w.words, w.gust ? `gusts ${w.gust} mph` : '', { snow: `estimated ${g.inches} in. on the ground`, slush: `estimated ${g.inches} in. of slush`, ice: 'estimated ice on the ground', wet: 'estimated wet streets', dry: 'estimated dry streets' }[g.kind], w.source].filter(Boolean).join(' · ')));
  else box.append(el('p', 'Current weather report unavailable.'));
  for (const a of (d.alerts || []).slice(0, 2)) box.append(el('p', a.event, 'warn'));
  if (showJob) {
    const j = el('p'), a = linked(d.job.source, d.job.url);
    j.append(el('b', `Today's fictional game job: ${d.job.title}. `), d.job.why + ' ');
    if (a) j.append(a);
    box.append(j);
  }
  const news = el('ul'), seen = new Set();
  for (const n of d.news || []) {
    const published = Date.parse(n.at);
    if (!(published <= at && now - published < 3 * 864e5) || seen.has(n.url)) continue;
    const a = linked(n.title, n.url);
    if (!a) continue;
    const li = el('li');
    li.append(a, document.createTextNode(` · ${n.source} · ${when.format(published)}`)); news.append(li); seen.add(n.url);
    if (seen.size >= 3) break;
  }
  box.append(el('strong', 'Recent local headlines'));
  if (seen.size) box.append(news);
  else box.append(el('p', 'No recent matching headlines were available.'));
  if (d.missing?.length) box.append(el('p', `Unavailable sources: ${d.missing.join(', ')}`));
  return box;
  function linked(name, url) {
    try { if (new URL(url).protocol !== 'https:') return null; } catch { return null; }
    const a = el('a', name); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
  }
}
