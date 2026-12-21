/**
 * Truth Ave Relay — live runner grid client (AxiomNetClient).
 * Same-origin WebSocket /truth-ave/ws on the casino's Durable Object.
 * Streams your telemetry (~8 Hz), shows other runners as their chosen KC runner
 * (or as a Bound Sentinel), relays world events, and sends co-op soul rescues.
 * Offline solo fallback: if the socket is unavailable the run carries on alone.
 * Howard stays on each player's own device; AfroKoin never travels the wire.
 */
import * as THREE from './three.module.js';
import { CITY } from './truth-ave-city.js';
import { RUNNERS, buildRunner, buildSentinel, buildHoward, animateHuman, tickHoward } from './truth-ave-humans.js';
import { blackbodyRGB } from './truth-ave-core.js';

function nameTag(text, bound) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = '700 34px system-ui, sans-serif';
  const w = Math.ceil(g.measureText(text).width) + 28; c.width = w; c.height = 50;
  g.font = '700 34px system-ui, sans-serif';
  g.fillStyle = 'rgba(7,8,12,.78)'; g.fillRect(0, 0, w, 50);
  g.fillStyle = bound ? '#d8b4fe' : '#38e8ff'; g.textBaseline = 'middle'; g.fillText(text, 14, 27);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  s.scale.set(w / 110, 50 / 110, 1);
  return s;
}

export class AxiomNetClient {
  constructor(scene, cb = {}) {
    this.scene = scene; this.cb = cb; this.ws = null; this.id = null; this.wanted = false; this.retry = 1500;
    this.remote = new Map(); this.lastSent = 0; this.status = 'OFFLINE SOLO'; this.auctions = []; this.ledger = null;
  }
  get online() { return !!this.ws && this.ws.readyState === 1; }
  get count() { return this.remote.size + 1; }
  connect(profile) {
    this.profile = profile; this.wanted = true;
    if (this.ws && this.ws.readyState <= 1) { this.hello(); return; }
    let ws;
    try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/truth-ave/ws' + (CITY.id === 'kc' ? '' : '?city=' + CITY.id)); }
    catch { this.setStatus('OFFLINE SOLO'); return; }
    this.ws = ws;
    ws.onopen = () => { this.retry = 1500; this.setStatus('24/7 LIVE GRID'); this.hello(); };
    ws.onmessage = (e) => this.receive(e.data);
    ws.onclose = () => { this.clear(); this.setStatus('OFFLINE SOLO'); if (this.wanted) setTimeout(() => this.wanted && this.connect(this.profile), this.retry = Math.min(20000, this.retry * 2)); };
    ws.onerror = () => {};
  }
  disconnect() { this.wanted = false; try { this.ws?.close(); } catch { /* ignore */ } this.clear(); }
  setStatus(s) { this.status = s; this.cb.onStatus?.(s); }
  send(m) { if (this.online) try { this.ws.send(JSON.stringify(m)); } catch { /* ignore */ } }
  hello() { const p = this.profile; this.send({ t: 'hello', rid: p.rid, name: p.name, char: p.character, role: p.role || 'runner', b: !!p.bound, bt: p.boundAt || 0 }); }
  event(e, n = 0, by) { this.send(by ? { t: 'ev', e, n, by } : { t: 'ev', e, n }); }
  bid(id, side, amt) { this.send({ t: 'bid', id, side, amt }); }
  ransom() { this.send({ t: 'ransom' }); }
  /** Player chat (same city; filtered by the server). */
  chat(text) { this.send({ t: 'chat', text: String(text).slice(0, 140) }); }
  /** Other runners for the comms panel: name, position, voice on. */
  players() { const m = new Map(); for (const [id, p] of this.remote) m.set(id, { name: p.name, x: p.tx ?? p.x, z: p.tz ?? p.z, voice: !!p.voice, mesh: p.mesh }); return m; }
  /** Live Howard players on the grid. */
  howards() { return [...this.remote.values()].filter((p) => p.role === 'howard'); }
  rescue(id) { this.send({ t: 'rescue', id }); }
  clear() { for (const r of this.remote.values()) this.scene.remove(r.mesh); this.remote.clear(); this.cb.onCount?.(this.count); }

  _mesh(r) {
    const mesh = r.role === 'howard' ? buildHoward() : r.b ? buildSentinel(RUNNERS[r.char] || RUNNERS.marcus) : buildRunner(r.char in RUNNERS ? r.char : 'marcus');
    const tag = nameTag((r.role === 'howard' ? 'HOWARD · ' : r.b ? 'BOUND · ' : '') + r.name, r.b || r.role === 'howard'); tag.position.y = r.role === 'howard' ? 2.6 : 2.25; mesh.add(tag);
    mesh.position.set(r.x, Math.max(0, r.y - 1.75), r.z);
    this.scene.add(mesh); return mesh;
  }
  add(r) {
    if (this.remote.has(r.id) || r.id === this.id) return;
    this.remote.set(r.id, { ...r, tx: r.x, ty: r.y, tz: r.z, tyaw: r.yaw, mesh: this._mesh(r) });
    this.cb.onCount?.(this.count);
  }
  rebuild(p) { const at = p.mesh.position.clone(); this.scene.remove(p.mesh); p.mesh = this._mesh(p); p.mesh.position.copy(at); }
  receive(raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    // comms (chat, pins, voice) go to the comms panel (bb-chat.js)
    if (['chat', 'chat-denied', 'ping', 'voice', 'ptt', 'rtc'].includes(m.t)) { const p = this.remote.get(m.id || m.from); this.cb.onComms?.(m, p ? p.mesh : null); return; }
    if (m.t === 'leave') this.cb.onComms?.(m, null);
    if (m.t === 'welcome') { this.id = m.id; this.clear(); m.runners.forEach((r) => this.add(r)); this.auctions = m.auctions || []; this.cb.onAuctions?.(this.auctions); }
    else if (m.t === 'ledger') { this.ledger = m; this.cb.onLedger?.(m); }
    else if (m.t === 'auctions') { this.auctions = m.list || []; this.cb.onAuctions?.(this.auctions); }
    else if (m.t === 'auction-closed') this.cb.onEvent?.(m.outcome === 'freed' ? `Soul-Auction: ${m.name} was bought free.` : m.outcome === 'kept' ? `Soul-Auction: ${m.name} stays bound${m.crew ? ' — Sentinel for ' + m.crew : ''}.` : `Soul-Auction for ${m.name} closed.`);
    else if (m.t === 'refund') this.cb.onRefund?.(m.amount, m.note);
    else if (m.t === 'bid-ok') this.cb.onBid?.(true, m);
    else if (m.t === 'bid-denied') this.cb.onBid?.(false, m);
    else if (m.t === 'freed') this.cb.onFreed?.(m.how);
    else if (m.t === 'soul-taken') this.cb.onSoulTaken?.(m.name);
    else if (m.t === 'howard-denied') this.cb.onHowardDenied?.();
    else if (m.t === 'join') { this.add(m.r); this.cb.onEvent?.(`${m.r.name} joined the KCMO grid.`); }
    else if (m.t === 'leave') { const p = this.remote.get(m.id); if (p) { this.scene.remove(p.mesh); this.remote.delete(m.id); this.cb.onCount?.(this.count); } }
    else if (m.t === 'pos') { const p = this.remote.get(m.id); if (p) { Object.assign(p, { tx: m.x, ty: m.y, tz: m.z, tyaw: m.yaw, s: m.s, k: m.k }); if (p.b !== m.b) { p.b = m.b; this.rebuild(p); } } }
    else if (m.t === 'name') { const p = this.remote.get(m.id); if (p) { p.name = m.name; p.char = m.char; p.b = m.b; p.role = m.role; this.rebuild(p); } }
    else if (m.t === 'ev') {
      const p = this.remote.get(m.id); const who = m.name || 'A runner';
      if (p && (m.e === 'claimed' || m.e === 'sentinel') && !p.b) { p.b = true; this.rebuild(p); }
      if (p && m.e === 'free' && p.b) { p.b = false; this.rebuild(p); }
      const text = { task: `${who} hashed Task ${m.n}.`, awake: `Howard woke up for ${who}.`, claimed: `Howard claimed ${who}'s soul.`, escaped: `${who} escaped through Truth Ave.`, free: `${who} escaped with their soul.`, sentinel: `${who} is patrolling as a Bound Sentinel.`, jammed: `${who} jammed Howard.` }[m.e];
      if (text) this.cb.onEvent?.(text);
    }
    else if (m.t === 'rescued') {
      const p = this.remote.get(m.id); if (p) { p.b = false; this.rebuild(p); }
      if (m.id === this.id) this.cb.onRescued?.(m.byName);
      if (m.by === this.id) this.cb.onRescuer?.(m.name);
      this.cb.onEvent?.(`${m.byName} broke ${m.name}'s hash-chain. Soul rescued.`);
    }
    else if (m.t === 'rescue-denied') this.cb.onEvent?.(m.reason === 'out-of-range' ? 'Get within 6 m of the Bound Sentinel to rescue them.' : 'That runner is not bound.');
    else if (m.t === 'full') this.cb.onEvent?.('The live grid is full right now; you are running solo.');
  }
  /** Nearest bound remote runner within range (for co-op rescue). */
  nearestBound(x, z, range = 6) {
    let best = null, d0 = range;
    for (const p of this.remote.values()) { if (!p.b || p.role === 'howard') continue; const d = Math.hypot(p.tx - x, p.tz - z); if (d < d0) { d0 = d; best = p; } }
    return best;
  }
  update(t, dt, me) {
    if (this.online && t - this.lastSent > 0.12) {
      this.send({ t: 'pos', x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), yaw: +(((me.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)).toFixed(3), s: +Math.min(60, me.s).toFixed(2), k: me.k, b: !!me.b });
      this.lastSent = t;
    }
    const k = Math.min(1, dt * 8);
    for (const p of this.remote.values()) {
      const g = p.mesh.position;
      g.x += (p.tx - g.x) * k; g.z += (p.tz - g.z) * k; g.y += (Math.max(0, p.ty - 1.75) - g.y) * k;
      let dy = p.tyaw + Math.PI - p.mesh.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.mesh.rotation.y += dy * k;
      animateHuman(p.mesh, dt, p.b ? 2 : (p.s || 0), p.role === 'howard' ? 1 : 0.3);
      if (p.role === 'howard') tickHoward(p.mesh, t, blackbodyRGB(11500), 0.8);
    }
  }
}
