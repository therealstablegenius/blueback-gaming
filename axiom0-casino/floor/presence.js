/**
 * PRESENCE — other visitors in the Oracle world.
 * A same-origin WebSocket (/world/ws) shares only a chosen display name, a colour,
 * where you stand, emotes and short chat lines. Walkers appear as figures with a
 * name tag; visitors watching from orbit appear as small glowing drones overhead.
 * Tap anyone to mute or unmute them on your own screen.
 */
import * as THREE from './three.module.js';
import { decoLabel } from './kc-world.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#ffcf6e', '#4ef2d2', '#ff8a5c', '#c4a8ff', '#83baff', '#9fe8bb', '#ff9dc4', '#f5e37a'];
const NAME_RE = /^[\p{L}\p{N} ._'-]{2,20}$/u;

function bubbleSprite(text, color) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const font = '500 30px system-ui,sans-serif'; g.font = font;
  const words = text.split(' '), lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > 420) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  const w = Math.min(460, Math.max(...lines.map((l) => g.measureText(l).width)) + 40), h = lines.length * 38 + 26;
  c.width = w; c.height = h + 14; g.font = font;
  g.fillStyle = 'rgba(8,8,12,.88)'; g.strokeStyle = color; g.lineWidth = 3;
  g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 16); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(w / 2 - 10, h - 2); g.lineTo(w / 2, h + 12); g.lineTo(w / 2 + 10, h - 2); g.fill();
  g.fillStyle = '#fff6e0'; g.textBaseline = 'top'; lines.forEach((l, i) => g.fillText(l, 20, 14 + i * 38));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  s.scale.set(c.width * .0055, c.height * .0055, 1); s.center.set(.5, 0);
  return s;
}

function avatar(color, name) {
  const g = new THREE.Group();
  const col = new THREE.Color(color);
  const body = new THREE.Group(); g.add(body);
  const suit = new THREE.MeshStandardMaterial({ color: 0x15151c, roughness: .5, metalness: .2 });
  const glow = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.8), toneMapped: false });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.22, .55, 4, 12), suit); torso.position.y = 1.15; body.add(torso);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(.23, .025, 6, 24), glow); trim.rotation.x = Math.PI / 2; trim.position.y = 1.0; body.add(trim);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 18, 14), new THREE.MeshStandardMaterial({ color: 0x2a2a33, roughness: .35, metalness: .4 })); head.position.y = 1.68; body.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(.2, .045, .05), glow); visor.position.set(0, 1.7, .13); body.add(visor);
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .5, 4, 8), suit); legs.position.y = .45; legs.scale.x = 1.4; body.add(legs);
  const arms = [];
  for (const s of [-1, 1]) { const pivot = new THREE.Group(); pivot.position.set(s * .3, 1.4, 0); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.06, .45, 4, 8), suit); arm.position.y = -.28; pivot.add(arm); body.add(pivot); arms.push(pivot); }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.22, .018, 6, 32), glow); halo.rotation.x = Math.PI / 2; halo.position.y = 1.98; body.add(halo);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.45, .52, 32), glow); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
  // Drone form for visitors watching from orbit.
  const drone = new THREE.Group(); drone.visible = false; g.add(drone);
  drone.add(new THREE.Mesh(new THREE.SphereGeometry(.45, 16, 12), glow));
  const droneRing = new THREE.Mesh(new THREE.TorusGeometry(.8, .05, 6, 32), glow); droneRing.rotation.x = Math.PI / 2; drone.add(droneRing);
  const tag = decoLabel(name, { size: 44, scale: .32, color }); tag.position.y = 2.35; g.add(tag);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 2.2, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.1; g.add(hit);
  return { g, body, arms, tag, drone, hit, ring };
}

export class Presence {
  constructor(scene, { onChange, say } = {}) {
    this.scene = scene; this.peers = new Map(); this.ws = null; this.id = null; this.onChange = onChange || (() => {}); this.say = say || (() => {});
    this.muted = new Set(); this.wanted = false; this.retry = 1000; this.lastSent = 0; this.last = '';
    try {
      this.name = localStorage.getItem('bb-world-name') || 'Guest ' + Math.random().toString(16).slice(2, 6).toUpperCase();
      this.color = localStorage.getItem('bb-world-color') || COLORS[Math.floor(Math.random() * COLORS.length)];
    } catch { this.name = 'Guest'; this.color = COLORS[0]; }
  }
  setName(name) {
    const n = String(name || '').trim(); if (!NAME_RE.test(n)) return false;
    this.name = n; try { localStorage.setItem('bb-world-name', n); } catch { /* ignore */ }
    this.send({ t: 'hello', name: this.name, color: this.color }); return true;
  }
  connect() {
    this.wanted = true; if (this.ws && this.ws.readyState <= 1) return;
    let ws; try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/world/ws'); } catch { return; }
    this.ws = ws;
    ws.onopen = () => { this.retry = 1000; this.send({ t: 'hello', name: this.name, color: this.color }); this.onChange(); this.onChess?.({ t: 'chess-open' }); };
    ws.onmessage = (e) => this.receive(e.data);
    ws.onclose = () => { this.clear(); this.onChange(); if (this.wanted) setTimeout(() => this.connect(), this.retry = Math.min(20000, this.retry * 2)); };
    ws.onerror = () => {};
  }
  disconnect() { this.wanted = false; if (this.ws) try { this.ws.close(); } catch { /* ignore */ } this.clear(); }
  get online() { return this.ws && this.ws.readyState === 1; }
  get count() { return this.peers.size + (this.online ? 1 : 0); }
  send(m) { if (this.online) try { this.ws.send(JSON.stringify(m)); } catch { /* ignore */ } }
  clear() { for (const p of this.peers.values()) this.scene.remove(p.av.g); this.peers.clear(); }
  add(p) {
    if (this.peers.has(p.id)) return;
    const av = avatar(p.color, p.name); this.scene.add(av.g);
    av.hit.userData = { kind: 'peer', id: p.id };
    const peer = { ...p, av, tx: p.x, ty: p.y, tz: p.z, tyaw: p.yaw, emote: null, emoteT: 0, bubble: null, bubbleT: 0 };
    av.g.position.set(p.x, 0, p.z); this.peers.set(p.id, peer);
  }
  receive(raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (typeof m.t === 'string' && m.t.startsWith('chess-')) { this.onChess?.(m); return; }
    if (m.t === 'welcome') { this.id = m.id; this.clear(); m.peers.forEach((p) => this.add(p)); this.onChange(); }
    else if (m.t === 'join') { this.add(m.p); this.onChange(); this.say(`${m.p.name} entered the world.`); }
    else if (m.t === 'leave') { const p = this.peers.get(m.id); if (p) { this.scene.remove(p.av.g); this.peers.delete(m.id); this.onChange(); } }
    else if (m.t === 'pos') { const p = this.peers.get(m.id); if (p) { p.tx = m.x; p.ty = m.y; p.tz = m.z; p.tyaw = m.yaw; p.m = m.m; } }
    else if (m.t === 'name') { const p = this.peers.get(m.id); if (p) { p.name = m.name; p.color = m.color; const was = p.av.g.position.clone(); this.scene.remove(p.av.g); p.av = avatar(m.color, m.name); p.av.hit.userData = { kind: 'peer', id: p.id }; p.av.g.position.copy(was); this.scene.add(p.av.g); } }
    else if (m.t === 'emote') { const p = this.peers.get(m.id); if (p) { p.emote = m.e; p.emoteT = 0; } }
    else if (m.t === 'chat') { const p = this.peers.get(m.id); if (p && !this.muted.has(m.id)) this.bubble(p, m.text); }
    else if (m.t === 'full') this.say('The world is full right now. You can still explore; others will appear when there is room.');
  }
  bubble(p, text) {
    if (p.bubble) p.av.g.remove(p.bubble);
    p.bubble = bubbleSprite(text, p.color); p.bubble.position.y = 2.65; p.av.g.add(p.bubble); p.bubbleT = 8;
  }
  selfBubble(text) { this.say(`You: ${text}`); }
  emote(e) { this.send({ t: 'emote', e }); }
  chat(text) { const t = String(text || '').trim().slice(0, 140); if (!t) return false; this.send({ t: 'chat', text: t }); return true; }
  toggleMute(id) {
    const p = this.peers.get(id); if (!p) return null;
    if (this.muted.has(id)) { this.muted.delete(id); p.av.tag.material.opacity = 1; return `${p.name} unmuted.`; }
    this.muted.add(id); if (p.bubble) { p.av.g.remove(p.bubble); p.bubble = null; } p.av.tag.material.opacity = .4; return `${p.name} muted on your screen.`;
  }
  hits() { return [...this.peers.values()].map((p) => p.av.hit); }
  nearest(pos, max = 3) { let best = null, d0 = max; for (const p of this.peers.values()) { const d = Math.hypot(p.tx - pos.x, p.tz - pos.z); if (d < d0 && p.m === 'walk') { d0 = d; best = p; } } return best; }
  // Called every frame.
  update(t, dt, me) {
    if (this.online && t - this.lastSent > .12) {
      const s = `${me.x.toFixed(2)},${me.y.toFixed(2)},${me.z.toFixed(2)},${me.yaw.toFixed(2)},${me.m}`;
      if (s !== this.last || t - this.lastSent > 2) { this.send({ t: 'pos', x: me.x, y: me.y, z: me.z, yaw: me.yaw, m: me.m }); this.last = s; this.lastSent = t; }
    }
    const k = Math.min(1, dt * 8);
    for (const p of this.peers.values()) {
      const { g, body, arms, drone, ring } = p.av;
      const flying = p.m === 'orbit';
      body.visible = !flying; ring.visible = !flying; drone.visible = flying;
      const gx = g.position.x + (p.tx - g.position.x) * k, gz = g.position.z + (p.tz - g.position.z) * k;
      const gy = flying ? g.position.y + (p.ty - g.position.y) * k : Math.max(0, p.ty - 1.7);
      g.position.set(gx, flying ? gy : g.position.y + (gy - g.position.y) * k, gz);
      let dy = p.tyaw - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rotation.y += dy * k;
      if (drone.visible && !reducedMotion) drone.rotation.y += dt * 1.5;
      // Emotes.
      arms[0].rotation.set(0, 0, 0); arms[1].rotation.set(0, 0, 0); body.position.y = 0; body.rotation.y = 0;
      if (p.emote) {
        p.emoteT += dt; const e = p.emoteT, w = Math.sin(e * 10);
        if (p.emote === 'wave') arms[1].rotation.z = 2.6 + w * .35;
        else if (p.emote === 'cheer') { arms[0].rotation.z = -2.7; arms[1].rotation.z = 2.7; body.position.y = Math.abs(Math.sin(e * 6)) * .35; }
        else if (p.emote === 'clap') { arms[0].rotation.set(-1.3, 0, -.5 - Math.abs(w) * .3); arms[1].rotation.set(-1.3, 0, .5 + Math.abs(w) * .3); }
        else if (p.emote === 'dance') { body.rotation.y = Math.sin(e * 4) * .8; body.position.y = Math.abs(Math.sin(e * 8)) * .12; arms[0].rotation.z = -1.2 + w * .5; arms[1].rotation.z = 1.2 - w * .5; }
        else if (p.emote === 'bow') { body.rotation.x = Math.min(.6, e * 2) * (e < 1.6 ? 1 : 0); }
        if (e > 3) p.emote = null;
      } else body.rotation.x = 0;
      if (p.bubble) { p.bubbleT -= dt; if (p.bubbleT <= 0) { g.remove(p.bubble); p.bubble = null; } }
    }
  }
}
