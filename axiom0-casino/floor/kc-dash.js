/**
 * Kansas City Dash on the real 3D map: twelve made-up citizens (kc-society.js) living on real blocks around where you
 * start, working at Howard's businesses, ordering when they're hungry. Take an order, walk or fly to the shop, then to
 * their door. Talk to them (typed replies come from /api/street-talk when the live model is up, otherwise a scripted
 * line that says it is scripted), hire them to drive, and watch the block's side hustles open. Progress is saved in this
 * browser only. Credits are play credits: no money, no AfroKoin, nothing leaves this page.
 */
import * as THREE from './three.module.js';
import { nearestOnStreets, area } from './kc-grid.js';
import { Society, HIRE_COST, SHOPS } from './kc-society.js';

const KEY = 'kc-dash-v1', SKIN = [0x3b2417, 0x5a3825, 0x7d5236, 0x9a6b48, 0xc39470, 0xe0b892], SHIRT = [0x23395b, 0x8c2f39, 0x2f5d50, 0xd9a441, 0x5b3a78, 0x1f6f8b];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const store = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: play without saving */ } };
const clock = (h) => { const H = Math.floor(h), M = Math.floor((h - H) * 60); return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}`; };

/** The neighbourhood around (x, z) on the loaded map: front walks of real houses, storefronts, and a corner to meet at. */
export function buildWorld(tiles, x, z, reach = 480) {
  const streets = tiles.flatMap((t) => t.streets), local = streets.filter((s) => s.cls >= 2 && s.cls <= 3);
  const front = (px, pz) => { const n = nearestOnStreets(local, px, pz); if (!n || n.d > 70 || n.d < 1) return null; const o = n.street.width / 2 + 3.2, k = o / n.d; return { x: n.x + (px - n.x) * k, z: n.z + (pz - n.z) * k, ax: n.dx, az: n.dz, street: n.street.name }; };
  const homes = [], seen = new Set(), shops = [], used = new Set();
  for (const t of tiles) for (const a of t.addresses) {
    if (Math.hypot(a.x - x, a.z - z) > reach) continue; const num = parseInt(a.num); if (!(num > 0)) continue;
    const b = t.buildings.find((v) => v.kind <= 2 && v.pts.some((p) => Math.hypot(p.x - a.x, p.z - a.z) < 14)); if (!b) continue;
    const block = Math.floor(num / 100) * 100 + ' block of ' + a.street; if (seen.has(block)) continue; const f = front(a.x, a.z); if (!f) continue;
    seen.add(block); homes.push({ ...f, block, d: Math.hypot(a.x - x, a.z - z) });
  }
  for (const t of tiles) for (const b of t.buildings) {
    if (b.kind !== 3 || b.made) continue; const A = Math.abs(area(b.pts)); if (A < 140) continue;
    const cx = b.pts.reduce((s, p) => s + p.x, 0) / b.pts.length, cz = b.pts.reduce((s, p) => s + p.z, 0) / b.pts.length, d = Math.hypot(cx - x, cz - z); if (d > reach * 1.3) continue;
    const f = front(cx, cz); if (!f || used.has(f.street + Math.round(f.x / 60) + Math.round(f.z / 60))) continue; used.add(f.street + Math.round(f.x / 60) + Math.round(f.z / 60));
    shops.push({ ...f, roof: b.h || 6, cx, cz, d });
  }
  homes.sort((a, b) => a.d - b.d); shops.sort((a, b) => a.d - b.d);
  let best = null; for (const t of tiles) for (const c of t.corners || []) { const d = Math.hypot(c.x - x, c.z - z); if (c.arms.length > 2 && (!best || d < best.d)) best = { d, x: c.x + 6, z: c.z + 6, ax: 1, az: 0, label: 'the corner of ' + [...new Set(c.arms.map((q) => q.name))].slice(0, 2).join(' & ') }; }
  if (homes.length < 6 || shops.length < 3 || !best) return null;
  return { homes: homes.slice(0, 12).map(({ d, ...h }) => h), shops: shops.slice(0, SHOPS.length).map(({ d, ...s }) => s), commons: best };
}

export class Dash {
  constructor(scene, city, { ground, say }) {
    Object.assign(this, { scene, city, ground, say }); const save = load();
    this.society = save?.world ? new Society(save.world, save) : null; this.open = false; this.sel = null; this.chat = []; this.t = 0;
    const body = new THREE.CapsuleGeometry(0.24, 0.95, 3, 8); body.translate(0, 0.85, 0); const head = new THREE.SphereGeometry(0.15, 10, 8); head.translate(0, 1.68, 0);
    this.bodies = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ roughness: 0.7 }), 12); this.heads = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ roughness: 0.6 }), 12);
    this.marks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: 0xf5b942 }), 12);
    for (let i = 0; i < 12; i++) { this.bodies.setColorAt(i, new THREE.Color(SHIRT[i % SHIRT.length])); this.heads.setColorAt(i, new THREE.Color(SKIN[(i * 5) % SKIN.length])); }
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 90, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide })); this.beacon.visible = false;
    this.signs = new THREE.Group(); scene.add(this.bodies, this.heads, this.marks, this.beacon, this.signs); this.where = [];
    this.panel(); if (this.society) this.dress();
  }
  /** Bright signs over each shop: Howard's businesses, lit up in every city. */
  dress() {
    this.signs.clear();
    for (const s of this.society.shops) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = 'rgba(10,12,20,.85)'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#f5b942'; g.lineWidth = 6; g.strokeRect(4, 4, 504, 88);
      g.fillStyle = '#ffd77a'; g.shadowColor = '#ffb030'; g.shadowBlur = 14; g.font = '700 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.name, 256, 50, 480);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false })); sp.scale.set(14, 2.6, 1); sp.userData.at = s; this.signs.add(sp);
    }
  }
  start(x, z) {
    const tiles = this.city.near(x, z, 520), world = buildWorld(tiles, x, z);
    if (!world) return this.say('Not enough homes and storefronts have loaded here yet. Try a neighborhood with shops, or wait a moment.');
    this.society = new Society(world, null, Math.round(Math.abs(x * 7 + z * 13)) + 1); this.society.log('day', 'Day 1. Twelve neighbors, seven of Howard\u2019s businesses, and you with a phone.'); this.dress(); this.save(); this.render();
  }
  save() { if (this.society) store(this.society.save()); }
  panel() {
    const el = this.el = document.createElement('section'); el.id = 'dash'; el.hidden = true; el.setAttribute('aria-label', 'Kansas City Dash'); document.body.append(el);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b) return; const [k, v] = b.dataset.do.split(':'), S = this.society;
      if (k === 'close') this.toggle(false); else if (k === 'start') this.start(this.me?.x ?? 0, this.me?.z ?? 0); else if (k === 'take' && S) S.accept(+v); else if (k === 'drop' && S) S.drop();
      else if (k === 'who' && S) { this.sel = +v; this.chat = []; } else if (k === 'talk' && S) { this.chat.push({ from: 'them', text: S.talk(S.citizens[this.sel]), scripted: true }); }
      else if (k === 'hire' && S) { if (!S.hire(S.citizens[this.sel])) this.say(S.credits < HIRE_COST ? `Hiring costs ${HIRE_COST} credits.` : 'They need to trust you more first. Talk, or bring them an order.'); }
      else if (k === 'reset' && confirm('Start a new Dash neighborhood here? This clears your saved one.')) { this.society = null; this.signs.clear(); store(null); }
      this.save(); this.render(); });
    el.addEventListener('submit', async (e) => { e.preventDefault(); const S = this.society, c = S?.citizens[this.sel], q = e.target.q.value.trim(); if (!c || !q) return; e.target.q.value = ''; this.chat.push({ from: 'you', text: q }); this.render();
      let text = null; try { const r = await fetch('/api/street-talk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ city: 'kc', scene: 'dash', persona: { who: c.name, lang: 'en-US', trait: c.trait, work: [S.shops[c.job1].name, c.fleet ? 'driving for the player' : S.shops[c.job2].name], tired: Math.round(c.tired), hungry: Math.round(c.hunger) }, utterance: q, history: this.chat.slice(-5, -1) }) }); const d = await r.json(); if (d.ok) text = d.text; } catch { /* offline */ }
      this.chat.push(text ? { from: 'them', text } : { from: 'them', text: S.talk(c), scripted: true }); c.trust = Math.min(100, c.trust + 2); this.save(); this.render(); });
  }
  toggle(on = !this.open) { this.open = on; this.el.hidden = !on; document.getElementById('dash-btn')?.setAttribute('aria-pressed', on); if (on) this.render(); }
  render() {
    const S = this.society; this.dirty = false;
    if (!S) { this.el.innerHTML = `<div class="dh"><b>Kansas City Dash</b><button data-do="close" aria-label="Close">×</button></div><p>Run deliveries for Howard\u2019s businesses on the real streets around you. Twelve made-up neighbors live on the blocks nearby, work two jobs, and order when they\u2019re hungry.</p><p class="note">Go somewhere with shops (try 18th &amp; Vine or Westport), then start. Progress saves in this browser. Credits are for play only.</p><button class="main" data-do="start">Start my Dash neighborhood here</button>`; return; }
    const run = S.run, shop = (i) => S.shops[i].name, c = this.sel !== null ? S.citizens[this.sel] : null, bar = (k, v) => `<span class="bar"><i>${k}</i><s><b data-v="${Math.round(v)}"></b></s></span>`;
    const fleet = S.citizens.filter((q) => q.fleet), dist = this.dist != null ? ` · ${Math.round(this.dist)} m` : '';
    this.el.innerHTML = `<div class="dh"><b>Dash</b><span>Day ${S.day} · ${clock(S.hour)}</span><span class="cr">${S.credits} credits</span><button data-do="close" aria-label="Close">×</button></div>
      ${run ? `<div class="run"><b>${run.stage === 'pickup' ? 'Pick up' : 'Drop off'}</b> ${esc(run.item)} ${run.stage === 'pickup' ? 'at ' + esc(shop(run.from)) : 'for ' + esc(S.citizens[run.who].name) + ', ' + esc(run.to.label)}${dist}<br><small>Walk or fly to the gold light. ${this.far ? 'In Fly mode, come down low to hand it over.' : ''}</small><button data-do="drop">Drop this run</button></div>` : ''}
      ${c ? `<div class="who"><b>${esc(c.name)}</b> <small>${esc(c.trait)} · ${esc(c.home.block)}</small><br><small>${esc(shop(c.job1))} by day, ${c.fleet ? 'drives for you' : esc(shop(c.job2)) + ' at night'}${c.hustle ? ' · runs a ' + esc(c.hustle) : ''}</small>
        <div class="bars">${bar('Hunger', c.hunger)}${bar('Tired', c.tired)}${bar('Company', c.social)}${bar('Ambition', c.ambition)}${bar('Trust', c.trust)}</div>
        <div class="chat">${this.chat.slice(-4).map((m) => `<p class="${m.from}">${esc(m.text)}${m.scripted ? ' <small>(scripted)</small>' : ''}</p>`).join('')}</div>
        <form><input name="q" maxlength="200" placeholder="Say something to ${esc(c.name.split(' ')[0])}" aria-label="Message"><button>Send</button></form>
        <button data-do="talk">Check in</button> <button data-do="hire" ${c.fleet ? 'disabled' : ''}>${c.fleet ? 'Driving for you' : `Hire to drive (${HIRE_COST})`}</button></div>` : ''}
      <h3>Orders</h3>${S.orders.filter((o) => o.stage === 'open').map((o) => `<div class="o"><b>${esc(o.item)}</b> for ${esc(S.citizens[o.who].name)}<br><small>${esc(shop(o.from))} → ${esc(o.to.label)} · pays ${o.pay}</small><button data-do="take:${o.id}" ${run ? 'disabled' : ''}>Take it</button></div>`).join('') || '<p class="note">No orders right now. Neighbors order when they get hungry.</p>'}
      <h3>Neighbors</h3><div class="people">${S.citizens.map((q) => `<button data-do="who:${q.id}" aria-pressed="${q.id === this.sel}">${esc(q.name.split(' ')[0])}${q.order ? ' •' : ''}</button>`).join('')}</div>
      ${fleet.length ? `<p class="note">Fleet: ${fleet.map((q) => esc(q.name.split(' ')[0])).join(', ')} · earns you credits on the evening shift.</p>` : ''}
      <h3>Around the block</h3><ul>${S.feed.slice(0, 6).map((f) => `<li>${esc(f.text)}</li>`).join('')}</ul>
      <p class="note">Everyone and everything in Dash is made up. Homes are shown by block. Saved in this browser. <button data-do="reset">New neighborhood</button></p>`;
    for (const b of this.el.querySelectorAll('.bar b')) b.style.width = b.dataset.v + '%'; // the page's security policy blocks inline style attributes
  }
  /** Click: was it a citizen? */
  pick(ray) { if (!this.society) return false; const h = ray.intersectObjects([this.bodies, this.heads], false)[0]; if (!h || !this.where[h.instanceId]) return false; this.sel = this.where[h.instanceId]; this.chat = []; this.toggle(true); return true; }
  /** me: {x, z, low} where you are; low is false while flying high. */
  update(dt, me) {
    const S = this.society; this.me = me; if (!S) { this.bodies.count = this.heads.count = this.marks.count = 0; return; }
    S.tick(dt); this.t += dt; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    let n = 0, m = 0; this.where = [];
    for (const c of S.citizens) { const p = S.where(c); if (!p) continue; const g = this.ground(p.x, p.z); if (g === null) continue;
      Q.setFromAxisAngle(V.set(0, 1, 0), Math.atan2((me?.x ?? 0) - p.x, (me?.z ?? 0) - p.z)); M.compose(V.set(p.x, g, p.z), Q, one); this.bodies.setMatrixAt(n, M); this.heads.setMatrixAt(n, M); this.where[n] = c.id; n++;
      if (c.order || c.id === this.sel) { M.makeRotationY(this.t * 2).setPosition(p.x, g + 2.35 + Math.sin(this.t * 3) * 0.08, p.z); this.marks.setMatrixAt(m++, M); } }
    this.bodies.count = this.heads.count = n; this.marks.count = m; for (const k of [this.bodies, this.heads, this.marks]) { k.instanceMatrix.needsUpdate = true; k.computeBoundingSphere(); }
    for (const sp of this.signs.children) { const s = sp.userData.at, g = this.ground(s.cx, s.cz); sp.visible = g !== null; if (g !== null) sp.position.set(s.cx, g + s.roof + 3.4, s.cz); }
    const run = S.run, t = run && (run.stage === 'pickup' ? S.shops[run.from] : run.to); this.beacon.visible = !!t;
    if (t) { const g = this.ground(t.x, t.z) ?? 0; this.beacon.position.set(t.x, g + 45, t.z); this.dist = me ? Math.hypot(t.x - me.x, t.z - me.z) : null; this.far = me && !me.low && this.dist < 40; }
    if (me?.low && run) { const r = S.arrive(me.x, me.z); if (r?.picked) this.say(`Picked up ${r.picked.item}. Now take it to ${S.citizens[r.picked.who].name}.`); if (r?.delivered) this.say(`Delivered. +${r.delivered.pay} credits.`); if (r) this.save(); }
    if ((this.open && (S.changed || this.t - (this.drawn || 0) > 1)) && !this.el.contains(document.activeElement)) { S.changed = false; this.drawn = this.t; this.render(); }
    if (this.t - (this.saved || 0) > 10) { this.saved = this.t; this.save(); }
  }
}
