// SPECTATOR TRUTH — a student's plane on the pattern, seen from
// the ground. [BUILD-COMPLETED — Ziggy, 2026-12-28, under Howard's
// order of 2026-12-28 14:30 CST (refinement 6) as amended 14:31
// CST ("build it too").]
//
// WHAT THE LIVING WORLD GENUINELY HAS TODAY (checked, not assumed):
//   - A real shared channel exists in shipped code: the Truth Ave /
//     Estates net layer (truth-ave-net.js, estates.js) opens a
//     WebSocket to /truth-ave/ws?city=sky, says hello with
//     {name, char, role}, and exchanges pos messages
//     {x, y, z, yaw, s, k} whose remotes are rendered as meshes and
//     interpolated. Estates players genuinely see each other.
//   - KC-3D itself carries NO net client today (no presence import
//     in kc-3d.js) — the school cannot borrow a connection the host
//     does not have; it must open the same channel itself, which
//     this module does, speaking exactly that protocol with
//     k: 'trainer' on its pos messages.
//   - EVIDENCE LIMIT: a handshake probe from the build seat
//     (wss://bluebackgaming.com/truth-ave/ws?city=sky, Estates'
//     hello shape) errored without a welcome — the channel is
//     proven in shipped code, not re-proven live from here. The
//     module therefore treats the socket as best-effort: offline,
//     the LOCAL side below still works in full.
//
// THE LOCAL SIDE (complete, no dependency): while a lesson flies,
// the school aircraft is a world object on the pattern at its home
// field — a trainer mesh the host places in the map scene, driven
// by the lesson jet's own state mapped onto the field anchor, so
// anyone standing at the hangar watches the pattern being flown.
// Personal aircraft get the identical treatment (Howard, 2026-12-28
// 14:32 CST): same mechanism, same honesty condition.

import * as THREE from './three.module.js';

export const SKY_CHANNEL_URL = (loc = null) => {
  const l = loc || (typeof location !== 'undefined' ? location : null);
  if (!l) return null;
  return (l.protocol === 'https:' ? 'wss://' : 'ws://') + l.host + '/truth-ave/ws?city=sky';
};

function trainerMesh(name) {
  const g = new THREE.Group(); g.name = name;
  const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const fus = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 8.5), mat(0xe8e4da)); fus.position.y = 1.6; fus.rotation.y = Math.PI / 2; g.add(fus);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 0.35, 1.8), mat(0xc9a227)); wing.position.y = 2.9; wing.rotation.y = Math.PI / 2; g.add(wing);
  return g;
}

/** One aircraft in the world: local (driven by a lesson) or remote
 *  (driven by the sky channel), interpolated toward its target. */
export class SpectatorPlane {
  constructor(scene, { name = 'school trainer', color = null } = {}) {
    this.mesh = trainerMesh(name);
    if (color) this.mesh.children[1].material = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
    this.target = null; this.name = name;
    scene.add(this.mesh);
    this.mesh.visible = false;
  }
  /** Place from a world state {x, y, z, headingDeg}. */
  setTarget(st) {
    this.target = st;
    if (!this.mesh.visible && st) { this.mesh.position.set(st.x, st.y, st.z); this.mesh.visible = true; }
  }
  update(dt) {
    if (!this.target) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const k = Math.min(1, dt * 5);
    this.mesh.position.x += (this.target.x - this.mesh.position.x) * k;
    this.mesh.position.y += (this.target.y - this.mesh.position.y) * k;
    this.mesh.position.z += (this.target.z - this.mesh.position.z) * k;
    if (this.target.headingDeg !== undefined) this.mesh.rotation.y = -this.target.headingDeg * Math.PI / 180;
  }
  remove(scene) { scene.remove(this.mesh); }
}

/** The sky-channel client — Estates' own protocol, trainer kind.
 *  Injectable socket for tests; best-effort by design. */
export class SkyChannel {
  constructor({ url = null, name = 'Flight School', WebSocketImpl = null } = {}) {
    this.url = url || SKY_CHANNEL_URL();
    this.name = name;
    this.WS = WebSocketImpl || (typeof WebSocket !== 'undefined' ? WebSocket : null);
    this.ws = null; this.id = null; this.status = 'offline';
    this.remotes = new Map(); // id -> last pos state
    this.onRemote = null; this.onLeave = null;
  }
  connect() {
    if (!this.WS || !this.url) { this.status = 'unavailable'; return false; }
    try {
      this.ws = new this.WS(this.url);
      this.ws.onopen = () => { this.status = 'open'; this.ws.send(JSON.stringify({ t: 'hello', rid: '', name: this.name, char: 'marcus', role: 'runner', b: false, deeds: [] })); };
      this.ws.onmessage = (ev) => this._receive(ev.data);
      this.ws.onclose = () => { this.status = 'closed'; this.remotes.clear(); };
      this.ws.onerror = () => { this.status = 'error'; };
      return true;
    } catch { this.status = 'error'; return false; }
  }
  _receive(data) {
    let m; try { m = JSON.parse(String(data)); } catch { return; }
    if (m.t === 'welcome') { this.id = m.id; for (const r of m.runners || []) if (r.k === 'trainer') { this.remotes.set(r.id, r); this.onRemote && this.onRemote(r); } }
    else if (m.t === 'pos' && m.k === 'trainer') { this.remotes.set(m.id, m); this.onRemote && this.onRemote(m); }
    else if (m.t === 'leave') { this.remotes.delete(m.id); this.onLeave && this.onLeave(m.id); }
  }
  /** Broadcast this student's pattern state (throttled by caller). */
  sendPos(st) {
    if (!this.ws || this.status !== 'open') return false;
    try { this.ws.send(JSON.stringify({ t: 'pos', x: st.x, y: st.y, z: st.z, yaw: st.headingDeg || 0, s: 0, k: 'trainer' })); return true; }
    catch { return false; }
  }
  close() { try { this.ws && this.ws.close(); } catch { /* already gone */ } }
}

/** The host-facing bundle: the local lesson plane + any remote
 *  school planes the channel reports, all in the map scene. */
export class FlightSpectator {
  constructor(scene, { channel = null } = {}) {
    this.scene = scene;
    this.local = new SpectatorPlane(scene, { name: 'lesson aircraft (local)' });
    this.remotePlanes = new Map();
    this.channel = channel;
    if (this.channel) {
      this.channel.onRemote = (r) => {
        if (!this.remotePlanes.has(r.id)) this.remotePlanes.set(r.id, new SpectatorPlane(this.scene, { name: 'lesson aircraft (remote)' }));
        this.remotePlanes.get(r.id).setTarget({ x: r.x, y: r.y, z: r.z, headingDeg: r.yaw });
      };
      this.channel.onLeave = (id) => { const p = this.remotePlanes.get(id); if (p) { p.remove(this.scene); this.remotePlanes.delete(id); } };
    }
  }
  /** Drive the local plane from the lesson jet, mapped onto the
   *  field: origin = the field anchor in world metres, base = the
   *  host elevation base. JetCore's frame is (x east, z south)
   *  around its own field origin; the school pattern flies the
   *  same shape over the home hangar's ground. */
  followLesson(jetState, origin, base) {
    if (!jetState) { this.local.setTarget(null); this.local.mesh.visible = false; return; }
    const st = { x: origin.x + jetState.x, y: base + jetState.y, z: origin.z + jetState.z, headingDeg: jetState.headingDeg };
    this.local.setTarget(st);
    if (this.channel) this.channel.sendPos(st);
  }
  update(dt) { this.local.update(dt); for (const p of this.remotePlanes.values()) p.update(dt); }
}
