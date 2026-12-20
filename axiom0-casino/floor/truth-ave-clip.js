/**
 * Truth Ave Relay — kill-cam / soul-sever clip export.
 * Records the last 20 s of the run at 30 Hz (runner pose, Howard, telemetry,
 * the core's chain hash), then replays the best 12 s — centred on your closest
 * escape from Howard — with a cinematic third-person camera and a telemetry
 * overlay, and records it to a vertical 9:16 video (MP4 where the browser can,
 * otherwise WebM) for Shorts / TikTok / Reels. Everything stays in the browser.
 */
import * as THREE from './three.module.js';
import { CITY } from './truth-ave-city.js';

const HZ = 30, KEEP_S = 20, CLIP_S = 12, W = 720, H = 1280;

export class ClipRecorder {
  constructor() { this.cap = HZ * KEEP_S; this.buf = new Array(this.cap); this.n = 0; this.acc = 0; }
  reset() { this.n = 0; this.acc = 0; }
  push(dt, s) { this.acc += dt; if (this.acc < 1 / HZ) return; this.acc = 0; this.buf[this.n % this.cap] = s; this.n++; }
  samples() { const c = Math.min(this.n, this.cap), out = []; for (let i = this.n - c; i < this.n; i++) out.push(this.buf[i % this.cap]); return out; }
  /** Pick the 12 s window: around the closest live brush with Howard, else the last 12 s. */
  window() {
    const all = this.samples(), want = HZ * CLIP_S;
    if (all.length <= want) return all;
    let best = -1, bd = Infinity;
    all.forEach((s, i) => { if (s.ha && s.hd < bd) { bd = s.hd; best = i; } });
    if (best < 0 || bd > 25) return all.slice(-want);
    const start = Math.max(0, Math.min(all.length - want, best - Math.floor(want * 0.6)));
    return all.slice(start, start + want);
  }
}

export function pickMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const m of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) if (MediaRecorder.isTypeSupported(m)) return m;
  return null;
}

/**
 * Plays the clip through the live renderer and records it. ctx: { renderer, scene, camera, runnerMesh,
 * howardMesh, animateHuman, title, onDone(blob|null, ext) }. Call step(dt) every frame while playing.
 */
export class ClipPlayer {
  constructor(samples, ctx) {
    this.s = samples; this.ctx = ctx; this.i = 0; this.t = 0; this.done = false;
    this.out = document.createElement('canvas'); this.out.width = W; this.out.height = H; this.g = this.out.getContext('2d');
    this.mime = pickMime();
    const r = ctx.renderer; this.prevSize = r.getSize(new THREE.Vector2()); this.prevRatio = r.getPixelRatio();
    r.setPixelRatio(1); r.setSize(W, H, false); ctx.camera.aspect = W / H; ctx.camera.fov = 62; ctx.camera.updateProjectionMatrix();
    ctx.runnerMesh.visible = true; ctx.scene.add(ctx.runnerMesh);
    this.chunks = [];
    if (this.mime && this.out.captureStream) {
      this.rec = new MediaRecorder(this.out.captureStream(HZ), { mimeType: this.mime, videoBitsPerSecond: 6_000_000 });
      this.rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
      this.rec.onstop = () => this.finish();
      this.rec.start(250);
    }
  }
  step(dt) {
    if (this.done) return;
    this.t += dt; const idx = Math.min(this.s.length - 1, Math.floor(this.t * HZ)), s = this.s[idx], c = this.ctx;
    const prev = this.s[Math.max(0, idx - 1)];
    c.runnerMesh.position.set(s.x, s.y - 1.75, s.z); c.runnerMesh.rotation.y = s.yaw + Math.PI;
    c.animateHuman(c.runnerMesh, dt, s.sp, Math.max(0, 1 - s.hd / 30), { lookBack: s.ha && s.hd < 25 });
    if (s.ha) { c.howardMesh.visible = true; c.howardMesh.position.set(s.hx, 0, s.hz); c.howardMesh.rotation.y = Math.atan2(s.x - s.hx, s.z - s.hz); c.animateHuman(c.howardMesh, dt, Math.hypot(s.hx - prev.hx, s.hz - prev.hz) * HZ, 1); }
    else c.howardMesh.visible = false;
    // Cinematic orbit behind the runner, pulling wide when Howard is close
    const k = this.t / (this.s.length / HZ), close = s.ha ? Math.max(0, 1 - s.hd / 20) : 0;
    const ang = s.yaw + Math.PI * (0.85 + 0.3 * Math.sin(k * Math.PI)), dist = 6 + close * 5;
    c.camera.position.set(s.x + Math.sin(ang) * dist, s.y + 1.2 + close * 2.5, s.z + Math.cos(ang) * dist);
    c.camera.lookAt(s.ha && close > 0.3 ? (s.x + s.hx) / 2 : s.x, s.y - 0.4, s.ha && close > 0.3 ? (s.z + s.hz) / 2 : s.z);
    c.renderer.render(c.scene, c.camera);
    // Compose 9:16 frame with telemetry overlay
    const g = this.g; g.drawImage(c.renderer.domElement, 0, 0, W, H);
    g.fillStyle = 'rgba(5,6,10,.72)'; g.fillRect(0, 0, W, 150); g.fillRect(0, H - 220, W, 220);
    g.fillStyle = '#f5b942'; g.font = '800 40px system-ui, sans-serif'; g.fillText(CITY.title, 28, 62);
    g.fillStyle = '#cbd5e1'; g.font = '600 26px system-ui, sans-serif'; g.fillText(c.title, 28, 110);
    g.font = '600 23px Consolas, monospace';
    g.fillStyle = s.ha && s.hd < 8 ? '#ff3b5c' : '#38e8ff';
    g.fillText(`HOWARD ${s.ha ? s.hd.toFixed(1) + ' m' : 'DORMANT'}  ·  ${s.sp.toFixed(1)} m/s  ·  TASK ${s.task}/9`, 28, H - 160);
    g.fillStyle = '#f4f6fb'; g.fillText(`${s.street.slice(0, 22)} · STAMINA ${Math.round(s.st)}% · TETHER ${Math.round(100 - s.tt)}%`, 28, H - 115);
    g.fillStyle = '#94a3b8'; g.font = '500 20px Consolas, monospace'; g.fillText(`CHAIN ${s.chain} · bluebackgaming.com/truth-ave`, 28, H - 70);
    if (this.t >= this.s.length / HZ) this.stop();
  }
  stop() { if (this.done) return; this.done = true; if (this.rec && this.rec.state !== 'inactive') this.rec.stop(); else this.finish(); }
  finish() {
    const c = this.ctx, r = c.renderer;
    r.setPixelRatio(this.prevRatio); r.setSize(this.prevSize.x, this.prevSize.y);
    c.camera.aspect = this.prevSize.x / this.prevSize.y; c.camera.fov = 75; c.camera.updateProjectionMatrix();
    c.scene.remove(c.runnerMesh);
    const ext = this.mime && this.mime.startsWith('video/mp4') ? 'mp4' : 'webm';
    c.onDone(this.chunks.length ? new Blob(this.chunks, { type: this.mime }) : null, ext);
  }
}
