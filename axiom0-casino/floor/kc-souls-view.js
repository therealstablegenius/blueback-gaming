/**
 * The 50,000 on the 3D map. Residents near you are drawn on their porches or out walking their block; click one to
 * open their soul: who they are, their story, the people tied to them, what they remember about you. Type to them
 * (live model through /api/street-talk when it is up, otherwise a scripted line that says it is scripted) and hear
 * them in their own voice. The Oracle panel is Howard's: find anyone among the 50,000, go to their block, bless them,
 * and speak as the Oracle. All of them are made-up characters; nothing leaves this browser but the words you type.
 */
import * as THREE from './three.module.js';
import { tileSW } from './kc-grid.js';
import { POP, soul, story, ties, settle, households, whereNow, line, describe, find, blockOf, TILES, MemoryBook, ORACLE } from './kc-souls.js';

const KEY = 'kc-souls-v1', SKIN = [0x3b2417, 0x4d2f1f, 0x64402a, 0x7d5236, 0x9a6b48, 0xb98a63, 0xd3a681, 0xe6c0a0];
const TOP = [0x23395b, 0x8c2f39, 0xe9e5db, 0x2f5d50, 0xd9a441, 0x5b3a78, 0x1f6f8b, 0x3a3a3a, 0xb5522e, 0x6e8b3d];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const store = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: no memories kept */ } };
const MAX = 220;

export class SoulsView {
  /** ground(x,z) → height or null; say(text); goTo(lat, lon, label) loads a place on the map. */
  constructor(scene, city, { ground, say, goTo, low = false }) {
    Object.assign(this, { scene, city, ground, say, goTo }); this.max = low ? 90 : MAX; this.book = new MemoryBook(load, store);
    this.hour = new Date().getHours() + new Date().getMinutes() / 60; this.day = 1; this.t = 0; this.age = 9; this.near = []; this.where = []; this.sel = null; this.chat = []; this.tab = 'person'; this.oracle = false; this.seek = null;
    const body = new THREE.CapsuleGeometry(0.24, 0.95, 3, 8); body.translate(0, 0.85, 0); const head = new THREE.SphereGeometry(0.15, 10, 8); head.translate(0, 1.68, 0);
    const im = (g, m) => { const k = new THREE.InstancedMesh(g, m, this.max); k.count = 0; k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return k; };
    this.bodies = im(body, new THREE.MeshStandardMaterial({ roughness: 0.7 })); this.heads = im(head, new THREE.MeshStandardMaterial({ roughness: 0.6 }));
    for (let i = 0; i < this.max; i++) { this.bodies.setColorAt(i, new THREE.Color(0xffffff)); this.heads.setColorAt(i, new THREE.Color(0xffffff)); }
    this.halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd77a })); this.halo.rotation.x = Math.PI / 2; this.halo.visible = false;
    this.group = new THREE.Group(); this.group.add(this.bodies, this.heads, this.halo); scene.add(this.group); this.panel();
  }
  /** Residents of the map squares that are loaded, worked out once per square. */
  people(x, z, reach) {
    const out = [];
    for (const t of this.city.near(x, z, reach)) { if (!t.souls) { t.souls = settle(t); t.houses = households(t.souls); } for (const p of t.souls) out.push({ ...p, house: t.houses.get(p.id) }); }
    return out;
  }
  /** Where someone stands right now, if they're outside: the porch, or a stroll along their block. */
  spot(p, s, now) {
    const h = p.house || [p.id], k = h.indexOf(p.id), n = h.length, side = (k - (n - 1) / 2) * 1.1;
    if (now === 'home') return { x: p.home.x + p.home.ax * side, z: p.home.z + p.home.az * side };
    const along = Math.sin(this.t / (18 + (s.id % 9)) + s.id) * (14 + (s.id % 17));
    return { x: p.home.x + p.home.ax * (along + side) - p.home.az * 0.6, z: p.home.z + p.home.az * (along + side) + p.home.ax * 0.6 };
  }
  /** me: { x, z, low }; dt in seconds. One game hour passes every real minute. */
  update(dt, me) {
    if (!me) return; this.t += dt; this.hour += dt / 60; if (this.hour >= 24) { this.hour -= 24; this.day++; } this.age += dt;
    if (this.age > 1.2) {
      this.age = 0; const list = [];
      for (const p of this.people(me.x, me.z, 180)) { const s = soul(p.id), now = whereNow(s, this.hour); if (now !== 'home' && now !== 'out on the block') continue; const q = this.spot(p, s, now), d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 170) list.push({ p, s, now, d }); }
      list.sort((a, b) => a.d - b.d); this.near = list.slice(0, this.max); this.placed = this.countPlaced();
      if (this.seek !== null) { const f = this.people(me.x, me.z, 600).find((q) => q.id === this.seek); if (f) { this.say(`${soul(f.id).name} lives on the ${f.home.block}. Look for the gold halo.`); this.sel = f.id; this.focus = f; this.seek = null; this.render(); } }
    }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), c = new THREE.Color();
    let n = 0; this.where = []; this.halo.visible = false;
    for (const e of this.near) {
      const q = this.spot(e.p, e.s, e.now), g = this.ground(q.x, q.z); if (g === null) continue;
      Q.setFromAxisAngle(Y, Math.atan2(me.x - q.x, me.z - q.z)); M.compose(V.set(q.x, g, q.z), Q, S.setScalar(e.s.look.height)); this.bodies.setMatrixAt(n, M); this.heads.setMatrixAt(n, M);
      if (this.paint?.[n] !== e.s.id) { this.bodies.setColorAt(n, c.setHex(TOP[e.s.look.top])); this.heads.setColorAt(n, c.setHex(SKIN[e.s.look.skin])); (this.paint ||= [])[n] = e.s.id; this.bodies.instanceColor.needsUpdate = this.heads.instanceColor.needsUpdate = true; }
      if (e.s.id === this.sel) { this.halo.visible = true; this.halo.position.set(q.x, g + 1.95 * e.s.look.height + 0.18 + Math.sin(this.t * 3) * 0.05, q.z); }
      this.where[n++] = e.s.id;
    }
    this.bodies.count = this.heads.count = n; for (const k of [this.bodies, this.heads]) { k.instanceMatrix.needsUpdate = true; k.computeBoundingSphere(); }
    if (this.open && this.t - (this.drawn || 0) > 2 && !this.el.contains(document.activeElement)) this.render();
  }
  countPlaced() { let n = 0; for (const e of this.city.live.values()) if (e.tile?.souls) n += e.tile.souls.length; return n; }
  /** Click: was it one of the 50,000? */
  pick(ray) { const h = ray.intersectObjects([this.bodies, this.heads], false)[0]; if (!h || this.where[h.instanceId] === undefined) return false; this.select(this.where[h.instanceId]); return true; }
  select(id) { if (this.sel !== id) this.chat = []; this.sel = id; this.tab = 'person'; if (!this.book.of(id).length) this.book.add(id, `We met on day ${this.day}.`, this.day); this.toggle(true); }
  homeOf(id) { for (const e of this.city.live.values()) for (const p of e.tile?.souls || []) if (p.id === id) return { home: p.home, house: e.tile.houses.get(id) }; return null; }
  /** Load the block where someone lives. */
  visit(id) {
    const k = TILES[Math.floor(id / 160)]; if (!k) return; const [c, r] = k.split(',').map(Number), sw = tileSW(c, r), s = soul(id);
    this.seek = id; this.say(`Going to ${s.name}…`); this.goTo(sw.lat + 0.002, sw.lon + 0.0025, s.name + '\u2019s neighbourhood');
  }
  voice(s, text) {
    if (!('speechSynthesis' in window)) return this.say('This browser has no speech voice.');
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
    if (vs.length) u.voice = vs[s.voice.pick % vs.length]; u.pitch = s.voice.pitch; u.rate = s.voice.rate; speechSynthesis.speak(u);
  }
  panel() {
    const el = this.el = document.createElement('section'); el.id = 'souls'; el.hidden = true; el.setAttribute('aria-label', 'The 50,000'); document.body.append(el);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]'); if (!b) return; const [k, v] = b.dataset.do.split(':'), s = this.sel !== null ? soul(this.sel) : null;
      if (k === 'close') this.toggle(false); else if (k === 'tab') this.tab = v; else if (k === 'who') this.select(+v);
      else if (k === 'hear' && s) { const last = [...this.chat].reverse().find((m) => m.from === 'them'); this.voice(s, last ? last.text : line(s, 'hello', this.oracle, this.book.of(s.id))); }
      else if (k === 'visit') this.visit(+v);
      else if (k === 'bless' && s) { const n = this.book.bless(s.id, this.day); this.chat.push({ from: 'them', text: s.oracle.stance === 'skeptic' ? `...Huh. I felt that. Don't tell anybody.` : `I felt that, Howard. Thank you.`, scripted: true }); this.say(`You blessed ${s.name}${n > 1 ? ' again (' + n + ')' : ''}.`); }
      else if (k === 'oracle') this.oracle = !this.oracle;
      this.render();
    });
    el.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, q = f.q.value.trim(); if (!q) return; f.q.value = '';
      if (f.dataset.kind === 'find') { this.found = find(q); this.render(); return; }
      const s = soul(this.sel); if (!s) return; this.chat.push({ from: 'you', text: q }); this.render(); const mem = this.book.of(s.id), h = this.homeOf(s.id);
      let text = null; try {
        const r = await fetch('/api/street-talk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ city: 'kc', scene: 'soul', utterance: q, history: this.chat.slice(-5, -1),
          persona: { who: s.name, lang: 'en-US', age: s.age, job: s.job, temperament: describe(s), values: s.values, from: s.from, moment: s.moment, dream: s.dream, block: h?.home.block || '', oracle: s.oracle.stance, asOracle: this.oracle, memories: mem.slice(-3).map((m) => m.text) } }) });
        const j = await r.json(); if (j.ok && j.text) text = j.text;
      } catch { /* offline: scripted line below */ }
      this.chat.push(text ? { from: 'them', text } : { from: 'them', text: line(s, q, this.oracle, mem), scripted: true });
      this.book.add(s.id, (this.oracle ? 'The Oracle said: ' : 'You said: ') + q.slice(0, 100), this.day); this.render();
    });
  }
  toggle(on = !this.open) { this.open = on; this.el.hidden = !on; document.getElementById('souls-btn')?.setAttribute('aria-pressed', on); if (on) this.render(); }
  render() {
    this.drawn = this.t; const s = this.sel !== null ? soul(this.sel) : null, h = s && this.homeOf(s.id), H = Math.floor(this.hour), clock = `${H % 12 || 12}:${String(Math.floor((this.hour - H) * 60)).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}`;
    const tabs = `<div class="tabs"><button data-do="tab:person" aria-pressed="${this.tab === 'person'}">Person</button><button data-do="tab:oracle" aria-pressed="${this.tab === 'oracle'}">The Oracle</button></div>`;
    let body = '';
    if (this.tab === 'oracle') {
      body = `<p>You are <b>${ORACLE}</b>. You made this city and its ${POP.toLocaleString()} people. ${(this.placed || 0).toLocaleString()} of them live on the blocks loaded around you.</p>
        <button class="main" data-do="oracle" aria-pressed="${this.oracle}">${this.oracle ? 'Speaking as the Oracle' : 'Speak as the Oracle'}</button>
        <form data-kind="find"><input name="q" maxlength="40" placeholder="Find anyone: a name or a number 0–49999" aria-label="Find a resident"><button>Find</button></form>
        ${(this.found || []).map((f) => `<div class="o"><b>${esc(f.name)}</b> <small>#${f.id} · ${f.age} · ${esc(f.job)}</small><br><button data-do="who:${f.id}">Open their soul</button> <button data-do="visit:${f.id}">Go to their block</button></div>`).join('') || (this.found ? '<p class="note">No one by that name.</p>' : '')}
        <p class="note">Each soul feels its own way about you: devoted, grateful, curious, skeptical, or too busy to say.</p>`;
    } else if (s) {
      const now = whereNow(s, this.hour), tie = ties(s.id, h?.house || []), mem = this.book.of(s.id);
      body = `<div class="who"><b>${esc(s.name)}</b> <small>#${s.id} · ${s.age} · ${esc(describe(s))}</small><br><small>${esc(now)}${h ? ' · ' + esc(h.home.block) : ''}</small>
        <p>${esc(story(s, h?.home))}</p>
        <div class="chat">${this.chat.slice(-4).map((m) => `<p class="${m.from}">${esc(m.text)}${m.scripted ? ' <small>(scripted)</small>' : ''}</p>`).join('')}</div>
        <form><input name="q" maxlength="200" placeholder="${this.oracle ? 'Speak as the Oracle' : 'Say something to ' + esc(s.name.split(' ')[0])}" aria-label="Message"><button>Send</button></form>
        <button data-do="hear">Hear them</button> <button data-do="bless">Bless</button></div>
        <h3>Their people</h3><div class="people">${tie.map((t) => `<button data-do="who:${t.id}" title="${esc(t.kind)}">${esc(soul(t.id).name.split(' ')[0])} <small>${esc(t.kind)}</small></button>`).join('')}</div>
        <h3>What they remember about you</h3><ul>${mem.slice(-5).map((m) => `<li>${esc(m.text)}</li>`).join('') || '<li>Nothing yet.</li>'}</ul>`;
    } else body = `<p>Click anyone on a porch or walking their block to meet them. Or open <b>The Oracle</b> to find anyone among the ${POP.toLocaleString()}.</p>`;
    this.el.innerHTML = `<div class="dh"><b>The 50,000</b><span>Day ${this.day} · ${clock}</span><button data-do="close" aria-label="Close">×</button></div>${tabs}${body}
      <p class="note">Made-up people with lasting stories. Homes are shown by block, never a house number. Your memories with them stay in this browser.</p>`;
  }
}
export { blockOf };
