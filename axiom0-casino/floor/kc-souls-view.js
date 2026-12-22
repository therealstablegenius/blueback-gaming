/**
 * The 50,000 on the 3D map. Residents near you are drawn on their porches or out walking their block; click one to
 * open their soul: who they are, their story, the people tied to them, what they remember about you. Type to them
 * (live model through /api/street-talk when it is up, otherwise a scripted line that says it is scripted) and hear
 * them in their own voice. The Oracle panel is Howard's: find anyone among the 50,000, go to their block, bless them,
 * and speak as the Oracle. All of them are made-up characters; nothing leaves this browser but the words you type.
 */
import * as THREE from './three.module.js';
import { tileSW } from './kc-grid.js';
import { CitizenWorld, isFocal, focalIds, homeValue, clock, km } from './kc-mind.js';
import { POP, soul, story, ties, settle, households, whereNow, line, describe, find, blockOf, TILES, MemoryBook, ORACLE } from './kc-souls.js';

const KEY = 'kc-souls-v1', SKIN = [0x3b2417, 0x4d2f1f, 0x64402a, 0x7d5236, 0x9a6b48, 0xb98a63, 0xd3a681, 0xe6c0a0];
const TOP = [0x23395b, 0x8c2f39, 0xe9e5db, 0x2f5d50, 0xd9a441, 0x5b3a78, 0x1f6f8b, 0x3a3a3a, 0xb5522e, 0x6e8b3d];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const store = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: no memories kept */ } };
const MAX = 220, WKEY = 'kc-world-v1';
const loadW = () => { try { return JSON.parse(localStorage.getItem(WKEY) || 'null'); } catch { return null; } };
const storeW = (v) => { try { localStorage.setItem(WKEY, JSON.stringify(v)); } catch { /* private mode: the world resets on reload */ } };
const money = (n) => '$' + Math.round(n).toLocaleString();

export class SoulsView {
  /** ground(x,z) → height or null; say(text); goTo(lat, lon, label) loads a place on the map. */
  constructor(scene, city, { ground, say, goTo, low = false, enter = null }) {
    Object.assign(this, { scene, city, ground, say, goTo, enter }); this.max = low ? 90 : MAX; this.book = new MemoryBook(load, store);
    this.world = new CitizenWorld(loadW, storeW, new Date().getHours() * 60 + new Date().getMinutes()); this.hour = this.world.hour; this.day = this.world.day; this.saved = 0; this.focal = -1; this.t = 0; this.age = 9; this.near = []; this.where = []; this.sel = null; this.chat = []; this.tab = 'person'; this.oracle = false; this.seek = null;
    const body = new THREE.CapsuleGeometry(0.24, 0.95, 3, 8); body.translate(0, 0.85, 0); const head = new THREE.SphereGeometry(0.15, 10, 8); head.translate(0, 1.68, 0);
    const im = (g, m) => { const k = new THREE.InstancedMesh(g, m, this.max); k.count = 0; k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return k; };
    this.bodies = im(body, new THREE.MeshStandardMaterial({ roughness: 0.7 })); this.heads = im(head, new THREE.MeshStandardMaterial({ roughness: 0.6 }));
    for (let i = 0; i < this.max; i++) { this.bodies.setColorAt(i, new THREE.Color(0xffffff)); this.heads.setColorAt(i, new THREE.Color(0xffffff)); }
    this.halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd77a })); this.halo.rotation.x = Math.PI / 2; this.halo.visible = false;
    this.arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.55, 3, 8).translate(0, 0.33, 0), new THREE.MeshStandardMaterial({ roughness: 0.7 })); this.arm.visible = false; this.doing = null; this.aloud = false; // one raised arm, for whoever is waving back
    this.group = new THREE.Group(); this.group.add(this.bodies, this.heads, this.halo, this.arm); scene.add(this.group); this.panel();
  }
  /** Residents of the map squares that are loaded, worked out once per square. */
  people(x, z, reach) {
    const out = [];
    for (const t of this.city.near(x, z, reach)) { if (!t.souls) { t.souls = settle(t, this.world.residents(t.c + ',' + t.r)); t.houses = households(t.souls); } for (const p of t.souls) out.push({ ...p, house: t.houses.get(p.id) }); }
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
    if (!me) return; this.me = me; this.t += dt; this.world.advance(dt); this.hour = this.world.hour; this.day = this.world.day; this.age += dt; if (this.t - this.saved > 15) { this.saved = this.t; this.world.save(); }
    if (this.age > 1.2) {
      this.age = 0; const list = [];
      for (const p of this.people(me.x, me.z, 180)) { const s = soul(p.id), now = whereNow(s, this.hour); if (now !== 'home' && now !== 'out on the block') continue; const q = this.spot(p, s, now), d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 170) list.push({ p, s, now, d }); }
      list.sort((a, b) => a.d - b.d); this.near = list.slice(0, this.max); this.placed = this.countPlaced();
      if (this.seek !== null) { const f = this.people(me.x, me.z, 600).find((q) => q.id === this.seek); if (f) { this.say(`${soul(f.id).name} lives on the ${f.home.block}. Look for the gold halo.`); this.sel = f.id; this.focus = f; this.seek = null; this.render(); } }
    }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), c = new THREE.Color();
    let n = 0; this.where = []; this.halo.visible = this.arm.visible = false; if (this.doing && this.t > this.doing.until) this.doing = null; const A = this.doing, k = A ? Math.min(1, (this.t - A.from) * 5, (A.until - this.t) * 4) : 0;
    for (const e of this.near) {
      const q = this.spot(e.p, e.s, e.now), g = this.ground(q.x, q.z); if (g === null) continue;
      // NPC Vision can turn a head (gaze)
      const yaw = Math.atan2(me.x - q.x, me.z - q.z), mine = A?.id === e.s.id; Q.setFromAxisAngle(Y, yaw + (this.gaze?.get(e.s.id) || 0)); S.setScalar(e.s.look.height); if (mine && A.kind === 'duck') S.y *= 1 - 0.38 * k; if (mine && A.kind === 'lean') Q.multiply(new THREE.Quaternion().setFromAxisAngle(V.set(1, 0, 0), 0.24 * k)); M.compose(V.set(q.x, g, q.z), Q, S);
      if (mine && A.kind === 'wave') { const a = this.arm, h = e.s.look.height; a.visible = true; a.material.color.setHex(SKIN[e.s.look.skin]); a.position.set(q.x + Math.cos(yaw) * 0.24 * h, g + 1.3 * h, q.z - Math.sin(yaw) * 0.24 * h); a.rotation.set(0, yaw, -0.3 - Math.sin(this.t * 9) * 0.35, 'YXZ'); a.scale.setScalar(h * k); }
      this.bodies.setMatrixAt(n, M); this.heads.setMatrixAt(n, M);
      if (this.paint?.[n] !== e.s.id) { this.bodies.setColorAt(n, c.setHex(TOP[e.s.look.top])); this.heads.setColorAt(n, c.setHex(SKIN[e.s.look.skin])); (this.paint ||= [])[n] = e.s.id; this.bodies.instanceColor.needsUpdate = this.heads.instanceColor.needsUpdate = true; }
      if (e.s.id === this.sel) { this.halo.visible = true; this.halo.position.set(q.x, g + 1.95 * e.s.look.height + 0.18 + Math.sin(this.t * 3) * 0.05, q.z); }
      this.where[n++] = e.s.id;
    }
    this.bodies.count = this.heads.count = n; for (const k of [this.bodies, this.heads]) { k.instanceMatrix.needsUpdate = true; k.computeBoundingSphere(); }
    if (this.open && this.t - (this.drawn || 0) > 2 && !this.el.contains(document.activeElement)) this.render();
  }
  countPlaced() { let n = 0; for (const e of this.city.live.values()) if (e.tile?.souls) n += e.tile.souls.length; return n; }
  /** Somebody answers you with their body: wave, duck or lean, for a few seconds. */
  act(id, kind, s) { this.doing = { id, kind, from: this.t, until: this.t + s }; }
  /** Click: was it one of the 50,000? */
  pick(ray) { const h = ray.intersectObjects([this.bodies, this.heads], false)[0]; if (!h || this.where[h.instanceId] === undefined) return false; this.select(this.where[h.instanceId]); return true; }
  select(id) { if (this.sel !== id) this.chat = []; this.sel = id; this.tab = 'person'; if (!this.book.of(id).length) this.book.add(id, `We met on day ${this.day}.`, this.day); if (this.world.visited(id) === 'kept') this.chat.push({ from: 'them', text: 'You came back like you said. That means something.', scripted: true }); this.toggle(true); }
  /** The map square you're standing on. */
  here() { if (!this.me) return null; const t = this.city.tileOf(this.me.x, this.me.z); return t.c + ',' + t.r; }
  /** Sell up and move the selected household to where you are standing. */
  moveHere(id) {
    const to = this.here(), h = this.homeOf(id); if (!to) return; const r = this.world.move(id, to, h?.house || [id], 'the Oracle showed them a new block');
    if (!r.ok) { this.say(`${soul(id).name} can't move: ${r.why}.`); return; }
    for (const e of this.city.live.values()) if (e.tile) { delete e.tile.souls; delete e.tile.houses; } this.age = 9;
    this.say(`${soul(id).name} ${r.sell ? 'sold the house for ' + money(r.sell) : 'gave up the lease'} and moved here${r.people.length > 1 ? ' with ' + (r.people.length - 1) + ' more' : ''}: ${r.buy ? 'bought for ' + money(r.price) : 'renting'}. Play money only.`);
  }
  homeOf(id) { for (const e of this.city.live.values()) for (const p of e.tile?.souls || []) if (p.id === id) return { home: p.home, house: e.tile.houses.get(id) }; return null; }
  /** Load the block where someone lives. */
  visit(id) {
    const k = this.world.tileOf(id); if (!k) return; const [c, r] = k.split(',').map(Number), sw = tileSW(c, r), s = soul(id);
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
      else if (k === 'move' && s) this.moveHere(s.id);
      else if (k === 'inside' && s && this.enter) { this.toggle(false); this.enter(s.id); return; }
      else if (k === 'promise' && s) { const r = this.world.promise(s.id, 30); this.say(r.ok ? `You promised ${s.name} you'd come back within 30 game minutes (by ${clock(r.due)}).` : r.why); }
      else if (k === 'ask' && s) { const t = this.world.explain(s.id, v) || line(s, v, this.oracle, this.book.of(s.id)); this.chat.push({ from: 'you', text: { why: 'Why are you doing that?', plans: 'What are your plans?', memories: 'What happened lately?', promise: 'About my promise…', house: 'How about your house?', court: 'Ever been to court?' }[v] || v }, { from: 'them', text: t, scripted: true }); }
      else if (k === 'next') { this.focal = (this.focal + 1) % 100; this.select(focalIds()[this.focal]); }
      this.render();
    });
    el.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, q = f.q.value.trim(); if (!q) return; f.q.value = '';
      if (f.dataset.kind === 'find') { this.found = find(q); this.render(); return; }
      const s = soul(this.sel); if (!s) return; this.chat.push({ from: 'you', text: q }); this.render(); const mem = [...this.book.of(s.id), ...this.world.eventsOf(s.id).slice(-3)], h = this.homeOf(s.id);
      let text = null; try {
        const r = await fetch('/api/street-talk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ city: 'kc', scene: 'soul', utterance: q, history: this.chat.filter((m) => !m.local).slice(-5, -1).map(({ from, text }) => ({ from, text })), // local: about the camera, so it stays here
          persona: { who: s.name, lang: 'en-US', age: s.age, job: s.job, temperament: describe(s), values: s.values, from: s.from, moment: s.moment, dream: s.dream, block: h?.home.block || '', oracle: s.oracle.stance, asOracle: this.oracle, memories: mem.filter((m) => m.kind !== 'camera').slice(-3).map((m) => m.text) } }) });
        const j = await r.json(); if (j.ok && j.text) text = j.text;
      } catch { /* offline: scripted line below */ }
      this.chat.push(text ? { from: 'them', text } : { from: 'them', text: this.world.explain(s.id, q) && /why|plan|remember|happen|promise|move|sell|house|home/i.test(q) ? this.world.explain(s.id, q) : line(s, q, this.oracle, mem), scripted: true });
      this.book.add(s.id, (this.oracle ? 'The Oracle said: ' : 'You said: ') + q.slice(0, 100), this.day); this.render(); if (this.aloud) { this.aloud = false; this.voice(s, this.chat.at(-1).text); }
    });
  }
  homeHtml(s, h) {
    const w = this.world, here = this.here(), own = w.ownsHome(s.id), q = here && here !== w.tileOf(s.id) ? w.quote(s.id, here) : null, ask = ['why', 'plans', 'memories', 'promise', 'house', 'court'];
    return `<h3>Home</h3><p>${own ? 'Owns their house, worth about ' + money(homeValue(w.tileOf(s.id))) : 'Rents'} · ${money(w.balance(s.id))} saved · trusts you ${Math.round((w.trust[s.id] ?? 0.5) * 100)}%</p>
      ${q ? `<button class="main" data-do="move">${own ? 'Sell and move' : 'Move'} here</button> <small>${own ? 'sells for ' + money(q.sell) + ', ' : ''}${q.buy ? 'buys here for ' + money(q.price) : 'rents here (' + money(q.deposit) + ' deposit)'}</small>` : '<p class="note">To move them, search any address or fly anywhere on the map, then open them again.</p>'}
      <p class="note">Play money inside the game. Never real, never paid out.</p>
      <div class="people">${ask.map((a) => `<button data-do="ask:${a}">${a[0].toUpperCase() + a.slice(1)}?</button>`).join('')}<button data-do="promise">Promise to come back</button>${this.enter ? '<button data-do="inside">Go inside their home</button>' : ''}</div>`;
  }
  mindHtml(s) {
    const m = this.world.minds[s.id], p = this.world.plan(s.id), pr = this.world.promises[s.id];
    return `<h3>Mind <small>(one of the 100)</small></h3><p><b>${esc(m.action)}</b>: ${esc(m.reason)}.<br>Goal: ${esc(m.goal)}. ${p.mode === 'none' ? '' : `Leaves ${clock(p.leave)} for a ${clock(p.start)} start${m.buffer ? ` (${m.buffer} min early)` : ''}.`}<br>Trusts the ${esc(p.line)} bus ${Math.round(p.rel * 100)}%.${pr && !pr.done ? ` Waiting on your promise until ${clock(pr.due)}.` : ''}</p>`;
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
        <button data-do="next">Meet the next of the 100 deeper minds</button>
        <h3>Who moved lately</h3><ul>${this.world.log.slice(-6).reverse().map((m) => `<li><button data-do="who:${m.id}">${esc(m.name)}</button> <small>day ${m.day} · ${m.bought ? 'bought' : 'rents'}${m.people > 1 ? ' · household of ' + m.people : ''} · ${Math.round(km(m.from, m.to) * 10) / 10} km</small></li>`).join('') || '<li>No one yet.</li>'}</ul>
        <p class="note">Each soul feels its own way about you: devoted, grateful, curious, skeptical, or too busy to say.</p>`;
    } else if (s) {
      const now = whereNow(s, this.hour), tie = ties(s.id, h?.house || []), mem = this.book.of(s.id);
      body = `<div class="who"><b>${esc(s.name)}</b> <small>#${s.id} · ${s.age} · ${esc(describe(s))}</small><br><small>${esc(now)}${h ? ' · ' + esc(h.home.block) : ''}</small>
        <p>${esc(story(s, h?.home))}</p>
        <div class="chat">${this.chat.slice(-4).map((m) => `<p class="${m.from}">${esc(m.text)}${m.scripted ? ' <small>(scripted)</small>' : ''}</p>`).join('')}</div>
        <form><input name="q" maxlength="200" placeholder="${this.oracle ? 'Speak as the Oracle' : 'Say something to ' + esc(s.name.split(' ')[0])}" aria-label="Message"><button>Send</button></form>
        <button data-do="hear">Hear them</button> <button data-do="bless">Bless</button></div>
        ${this.homeHtml(s, h)}${isFocal(s.id) ? this.mindHtml(s) : ''}
        <h3>Their people</h3><div class="people">${tie.map((t) => `<button data-do="who:${t.id}" title="${esc(t.kind)}">${esc(soul(t.id).name.split(' ')[0])} <small>${esc(t.kind)}</small></button>`).join('')}</div>
        <h3>What they remember about you</h3><ul>${mem.slice(-5).map((m) => `<li>${esc(m.text)}</li>`).join('') || '<li>Nothing yet.</li>'}</ul>`;
    } else body = `<p>Click anyone on a porch or walking their block to meet them. Or open <b>The Oracle</b> to find anyone among the ${POP.toLocaleString()}.</p>`;
    this.el.innerHTML = `<div class="dh"><b>The 50,000</b><span>Day ${this.day} · ${clock}</span><button data-do="close" aria-label="Close">×</button></div>${tabs}${body}
      <p class="note">Made-up people with lasting stories. Homes are shown by block, never a house number. Your memories with them stay in this browser.</p>`;
  }
}
export { blockOf };
