/**
 * Blueback "GLASS 3000" avionics for the STRATUS SJ50 — drawn on canvases that become cockpit
 * screen textures (and, in the chase view, a HUD overlay). Adapted from Howard's G3000 notes:
 *  PFD: synthetic-vision attitude with pitch ladder, flight-path marker, magenta flight director,
 *       airspeed tape with the red stall band, altitude tape, VSI, heading, radar altimeter (AGL),
 *       and the annunciator for STALL / TAWS PULL UP / SINK RATE / CAPS.
 *  MFD: moving map (rivers, I-70, cities, every estate with its private airspace ring), the route,
 *       COM radio with the active frequency and the last ATC call, engine N1, flaps, gear, AP modes.
 *  Aural alerts are synthesized (stall horn, "whoop whoop"), no audio files.
 */
import * as THREE from './three.module.js';
import { KT, FT } from './jet-core.js';
import { ESTATES, CITIES, MISSOURI_RIVER, MISSISSIPPI, I70, geo, AIRSPACE_NM, runwayOf } from './estates-data.js';

const NM = 1852;
export class GlassAvionics {
  constructor() {
    this.pfd = mk(1024, 768); this.mfd = mk(1024, 768);
    this.pfdTex = tex(this.pfd); this.mfdTex = tex(this.mfd);
    this.ac = null; this.lastAlert = 0; this.warning = null; this.vsi = 0; this.mapRange = 20; // NM
    this.com = { freq: '122.900', name: 'CTAF', last: '' };
    this.mapPts = { mo: MISSOURI_RIVER.map(([a, b]) => geo(a, b)), mi: MISSISSIPPI.map(([a, b]) => geo(a, b)), i70: I70.map(([a, b]) => geo(a, b)), cities: CITIES.map((c) => ({ ...c, ...geo(c.lon, c.lat) })) };
  }
  unlockAudio() { if (!this.ac) try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ } else if (this.ac.state === 'suspended') this.ac.resume(); }
  aural(type, now) {
    if (!this.ac || now - this.lastAlert < 1.6) return; this.lastAlert = now;
    const o = this.ac.createOscillator(), g = this.ac.createGain(), t = this.ac.currentTime; o.connect(g); g.connect(this.ac.destination);
    if (type === 'STALL') { o.type = 'sawtooth'; o.frequency.setValueAtTime(880, t); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); o.start(t); o.stop(t + 0.55); }
    else { o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(980, t + 0.25); g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.start(t); o.stop(t + 0.35); }
  }

  /** Recompute alerts and redraw both screens. fd = { hdg, alt, spd, label } or null. */
  update(jet, ctx) {
    const { dt, t, fd, dest, route, ap, atc } = ctx;
    const kt = jet.ias * KT, alt = jet.msl * FT, agl = Math.max(0, jet.agl * FT);
    this.vsi += ((jet.vel.y * 196.85) - this.vsi) * Math.min(1, dt * 4);
    const vs0 = jet.ac.vapp * KT / 1.3, stallKt = Math.round(vs0 * [1.18, 1.09, 1][jet.flaps]);
    const tti = jet.vel.y < -0.5 ? jet.agl / -jet.vel.y : 999;
    let w = null;
    if (jet.caps) w = { level: 'CAPS', text: 'CAPS DEPLOYED — DESCENT UNDER CANOPY' };
    else if (jet.crashed) w = { level: 'WARNING', text: 'CRASH' };
    else if (!jet.onGround && (jet.stall || (kt < stallKt + 3 && agl > 50))) { w = { level: 'WARNING', text: 'STALL — LOWER NOSE / ADD THRUST' }; this.aural('STALL', t); }
    else if (!jet.onGround && !(ap && ap.mode === 'land') && ((agl < 500 && this.vsi < -1500) || (tti < 8 && agl < 900 && !jet.gear))) { w = { level: 'WARNING', text: 'TERRAIN — PULL UP' }; this.aural('PULL_UP', t); }
    else if (!jet.onGround && agl < 300 && !jet.gear) w = { level: 'CAUTION', text: 'TOO LOW — GEAR' };
    else if (!jet.onGround && agl < 1000 && this.vsi < -1200) w = { level: 'CAUTION', text: 'SINK RATE' };
    else if (kt > jet.ac.vcruise * KT * 1.08 + 10) w = { level: 'CAUTION', text: 'OVERSPEED' };
    this.warning = w;
    if (atc) this.com = { freq: atc.freq, name: atc.facility, last: atc.lastLine || '' };
    this.drawPFD(jet, { kt, alt, agl, stallKt, fd, t, ap, dest });
    this.drawMFD(jet, { dest, route, ap, t });
    this.pfdTex.needsUpdate = true; this.mfdTex.needsUpdate = true;
  }

  drawPFD(jet, s) {
    const g = this.pfd.getContext('2d'), w = 1024, h = 768, cx = w / 2, cy = h / 2 - 10;
    const pitchDeg = jet.pitch * 57.2958, rollDeg = jet.roll * 57.2958, ppd = 9;
    g.save(); g.clearRect(0, 0, w, h);
    // synthetic vision sky / ground
    g.save(); g.translate(cx, cy); g.rotate(-jet.roll);
    const hy = pitchDeg * ppd;
    let gr = g.createLinearGradient(0, -h, 0, hy); gr.addColorStop(0, '#0b3d91'); gr.addColorStop(1, '#4a95e8'); g.fillStyle = gr; g.fillRect(-w, -h * 1.5, w * 2, h * 1.5 + hy);
    gr = g.createLinearGradient(0, hy, 0, h); gr.addColorStop(0, '#7a5530'); gr.addColorStop(1, '#2b1a0e'); g.fillStyle = gr; g.fillRect(-w, hy, w * 2, h * 1.5);
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-w, hy); g.lineTo(w, hy); g.stroke();
    g.font = 'bold 18px monospace'; g.fillStyle = '#fff'; g.lineWidth = 2;
    for (let d = -30; d <= 30; d += 5) { if (!d) continue; const y = hy - d * ppd; if (Math.abs(y) > 230) continue; const half = d % 10 ? 30 : 64; g.beginPath(); g.moveTo(-half, y); g.lineTo(half, y); g.stroke(); if (!(d % 10)) { g.textAlign = 'right'; g.fillText(Math.abs(d), -half - 8, y + 6); g.textAlign = 'left'; g.fillText(Math.abs(d), half + 8, y + 6); } }
    g.restore();
    // bank arc + pointer
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 230, -Math.PI / 2 - 1.05, -Math.PI / 2 + 1.05); g.stroke();
    for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const r = (a - 90) * Math.PI / 180, l = a % 30 ? 10 : 20; g.beginPath(); g.moveTo(cx + Math.cos(r) * 230, cy + Math.sin(r) * 230); g.lineTo(cx + Math.cos(r) * (230 - l), cy + Math.sin(r) * (230 - l)); g.stroke(); }
    g.save(); g.translate(cx, cy); g.rotate(-jet.roll); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -226); g.lineTo(-11, -206); g.lineTo(11, -206); g.closePath(); g.fill(); g.restore();
    // flight-path marker (where the jet is actually going)
    const gamma = Math.asin(Math.max(-1, Math.min(1, jet.vel.y / Math.max(1, jet.ias)))) * 57.2958, drift = jet.ias > 10 ? wrap(jet.track - jet.heading) * 57.2958 : 0;
    const fx = cx + drift * ppd, fy = cy - (gamma - pitchDeg) * ppd;
    g.strokeStyle = '#00ff9d'; g.lineWidth = 3; g.beginPath(); g.arc(fx, fy, 11, 0, Math.PI * 2); g.moveTo(fx - 26, fy); g.lineTo(fx - 11, fy); g.moveTo(fx + 11, fy); g.lineTo(fx + 26, fy); g.moveTo(fx, fy - 11); g.lineTo(fx, fy - 22); g.stroke();
    // aircraft symbol
    g.strokeStyle = '#ffdd00'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 110, cy); g.lineTo(cx - 40, cy); g.lineTo(cx, cy + 18); g.lineTo(cx + 40, cy); g.lineTo(cx + 110, cy); g.stroke();
    // magenta flight director
    if (s.fd && !jet.onGround) {
      const cmdPitch = Math.max(-12, Math.min(14, pitchDeg + (s.fd.gamma !== undefined ? (s.fd.gamma * 57.2958 - gamma) : 0)));
      const yy = cy - (cmdPitch - pitchDeg) * ppd, bank = Math.max(-25, Math.min(25, wrap(s.fd.hdg - jet.heading) * 57.2958 * 1.6));
      g.save(); g.translate(cx, yy); g.rotate((bank - rollDeg) * Math.PI / 180); g.strokeStyle = '#ff2bd6'; g.lineWidth = 5; g.beginPath(); g.moveTo(-90, 26); g.lineTo(0, 0); g.lineTo(90, 26); g.stroke(); g.restore();
    }
    // tapes
    this.tape(g, 40, cy - 200, 120, 400, s.kt, 10, 4.4, true, s.stallKt, s.fd && s.fd.spd ? s.fd.spd * KT : null);
    this.tape(g, w - 180, cy - 200, 130, 400, s.alt, 100, 0.42, false, 0, s.fd && s.fd.alt !== undefined ? (s.fd.alt + jet.msl0) * FT : null);
    // VSI
    g.fillStyle = 'rgba(8,12,20,.75)'; g.fillRect(w - 44, cy - 150, 36, 300);
    const vy = Math.max(-140, Math.min(140, -this.vsi / 2000 * 140)); g.fillStyle = '#00ff9d'; g.fillRect(w - 40, cy + Math.min(0, vy), 28, Math.abs(vy) || 2);
    g.font = 'bold 15px monospace'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(Math.round(this.vsi / 10) * 10, w - 26, cy + 170);
    // heading
    const hd = ((jet.heading * 57.2958) % 360 + 360) % 360;
    g.fillStyle = 'rgba(8,12,20,.85)'; g.fillRect(cx - 230, h - 110, 460, 46);
    g.save(); g.beginPath(); g.rect(cx - 230, h - 110, 460, 46); g.clip(); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.font = 'bold 17px monospace';
    for (let d = Math.floor(hd / 5) * 5 - 45; d <= hd + 45; d += 5) { const x = cx + (d - hd) * 5; g.beginPath(); g.moveTo(x, h - 110); g.lineTo(x, h - 110 + (d % 10 ? 8 : 15)); g.stroke(); if (!(d % 30)) { const v = ((d % 360) + 360) % 360; g.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[v] || String(v / 10), x, h - 74); } }
    if (s.fd) { const bx = cx + wrap(s.fd.hdg - jet.heading) * 57.2958 * 5; g.fillStyle = '#ff2bd6'; g.fillRect(bx - 7, h - 110, 14, 10); }
    g.restore();
    g.fillStyle = '#05080f'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.fillRect(cx - 40, h - 150, 80, 34); g.strokeRect(cx - 40, h - 150, 80, 34); g.fillStyle = '#fff'; g.font = 'bold 22px monospace'; g.fillText(String(Math.round(hd) % 360).padStart(3, '0') + '°', cx, h - 125);
    // radar altimeter
    if (s.agl < 2500) { g.fillStyle = s.agl < 200 ? '#7a1212' : 'rgba(8,12,20,.88)'; g.fillRect(cx + 120, cy + 120, 120, 34); g.fillStyle = '#00e5ff'; g.font = 'bold 18px monospace'; g.fillText(`RA ${Math.round(s.agl)}`, cx + 180, cy + 144); }
    // top strip: AP modes + next waypoint
    g.fillStyle = 'rgba(8,12,20,.9)'; g.fillRect(0, 0, w, 40); g.font = 'bold 18px monospace'; g.textAlign = 'left';
    const modes = s.ap ? (s.ap.mode === 'land' ? 'AP  AUTOLAND  GS  LOC  A/THR' : s.ap.mode === 'nav' ? 'AP  NAV  ALT  A/THR' : 'AP  HDG  ALT  A/THR') : 'AP OFF';
    g.fillStyle = s.ap ? '#00ff9d' : '#ffffff'; g.fillText(modes, 16, 27);
    if (s.dest) { const d = Math.hypot(s.dest.x - jet.pos.x, s.dest.z - jet.pos.z) / NM; g.textAlign = 'right'; g.fillStyle = '#ff2bd6'; g.fillText(`${s.dest.estate}  ${d.toFixed(1)} NM`, w - 16, 27); }
    // annunciator
    if (this.warning) {
      const blink = Math.floor(s.t * 5) % 2 === 0, lv = this.warning.level;
      g.fillStyle = lv === 'WARNING' ? (blink ? '#d90429' : '#59000f') : lv === 'CAPS' ? '#0077b6' : '#d97706';
      g.fillRect(cx - 250, 56, 500, 46); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(cx - 250, 56, 500, 46);
      g.fillStyle = '#fff'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillText(this.warning.text, cx, 87);
    }
    g.restore();
  }
  tape(g, x, y, w, h, val, step, px, isSpd, stall, bug) {
    const mid = y + h / 2;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(8,12,20,.72)'; g.fillRect(x, y, w, h);
    if (isSpd && stall) { const top = mid - (stall - val) * px; g.fillStyle = '#e63946'; g.fillRect(x + w - 12, top, 12, h * 3); }
    if (bug !== null && bug !== undefined) { g.fillStyle = '#ff2bd6'; const by = mid - (bug - val) * px; g.fillRect(isSpd ? x + w - 22 : x, by - 6, 10, 12); }
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.font = 'bold 18px monospace'; g.textAlign = isSpd ? 'right' : 'left';
    const lo = Math.floor((val - h / 2 / px) / step) * step, hi = Math.ceil((val + h / 2 / px) / step) * step;
    for (let v = lo; v <= hi; v += step) { if (v < 0) continue; const ty = mid - (v - val) * px; g.beginPath(); if (isSpd) { g.moveTo(x + w - 18, ty); g.lineTo(x + w, ty); if (!(v % (step * 2))) g.fillText(v, x + w - 24, ty + 6); } else { g.moveTo(x, ty); g.lineTo(x + 16, ty); if (!(v % (step * 5))) g.fillText(v, x + 22, ty + 6); } g.stroke(); }
    g.restore();
    g.fillStyle = '#05080f'; g.strokeStyle = '#00ff88'; g.lineWidth = 2; g.fillRect(x - 4, mid - 22, w + 8, 44); g.strokeRect(x - 4, mid - 22, w + 8, 44);
    g.fillStyle = '#00ff88'; g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.fillText(Math.round(val), x + w / 2, mid + 9);
    g.fillStyle = '#9fb4d8'; g.font = 'bold 14px monospace'; g.fillText(isSpd ? 'KT' : 'FT', x + w / 2, y - 6);
  }

  drawMFD(jet, s) {
    const g = this.mfd.getContext('2d'), w = 1024, h = 768, cx = w / 2, cy = h / 2 + 40;
    const scale = (h * 0.42) / (this.mapRange * NM), hdg = jet.heading;
    const P = (x, z) => { const dx = x - jet.pos.x, dz = z - jet.pos.z, r = -hdg; return [cx + (dx * Math.cos(r) - dz * Math.sin(r)) * scale, cy + (dx * Math.sin(r) + dz * Math.cos(r)) * scale]; };
    g.fillStyle = '#05080f'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 50, w, h - 160); g.clip();
    const line = (pts, color, width) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); pts.forEach((p, i) => { const [a, b] = P(p.x, p.z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); };
    line(this.mapPts.mo, '#2b6c9e', 4); line(this.mapPts.mi, '#2b6c9e', 6); line(this.mapPts.i70, '#6b7280', 3);
    g.font = 'bold 16px monospace'; g.textAlign = 'center';
    for (const c of this.mapPts.cities) { const [a, b] = P(c.x, c.z); g.fillStyle = '#facc15'; g.beginPath(); g.arc(a, b, 6, 0, 7); g.fill(); g.fillText(c.name, a, b - 12); }
    // private airspace rings + strips
    for (const e of ESTATES) {
      const [a, b] = P(e.x, e.z), r = AIRSPACE_NM * NM * scale, rw = runwayOf(e);
      g.setLineDash([10, 8]); g.strokeStyle = e.accent; g.lineWidth = 2; g.beginPath(); g.arc(a, b, r, 0, 7); g.stroke(); g.setLineDash([]);
      const [r1x, r1y] = P(rw.x + Math.sin(rw.heading) * 600, rw.z - Math.cos(rw.heading) * 600), [r2x, r2y] = P(rw.x - Math.sin(rw.heading) * 600, rw.z + Math.cos(rw.heading) * 600);
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(r1x, r1y); g.lineTo(r2x, r2y); g.stroke();
      g.fillStyle = e.accent; g.font = 'bold 15px monospace'; g.fillText(e.estate, a, b + 26);
    }
    if (s.dest) { const [a, b] = P(s.dest.x, s.dest.z); g.strokeStyle = '#ff2bd6'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(a, b); g.stroke(); }
    g.restore();
    // ownship
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 18); g.lineTo(cx - 12, cy + 12); g.lineTo(cx, cy + 6); g.lineTo(cx + 12, cy + 12); g.closePath(); g.fill();
    // compass rose arc
    g.strokeStyle = '#9fb4d8'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, h * 0.42, Math.PI, 0); g.stroke();
    g.font = 'bold 16px monospace'; g.fillStyle = '#9fb4d8';
    for (let d = 0; d < 360; d += 30) { const a = (d * Math.PI / 180) - hdg - Math.PI / 2; if (Math.sin(a) > 0.05) continue; g.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d] || d / 10, cx + Math.cos(a) * (h * 0.42 + 18), cy + Math.sin(a) * (h * 0.42 + 18) + 6); }
    g.fillText(`${this.mapRange} NM`, cx + h * 0.42 - 30, cy - 10);
    // header: COM
    g.fillStyle = 'rgba(8,12,20,.95)'; g.fillRect(0, 0, w, 50); g.textAlign = 'left'; g.font = 'bold 20px monospace';
    g.fillStyle = '#00ff9d'; g.fillText(`COM1 ${this.com.freq}`, 16, 33); g.fillStyle = '#fff'; g.fillText(this.com.name.toUpperCase(), 230, 33);
    g.textAlign = 'right'; g.fillStyle = '#facc15'; g.fillText('SIMULATED ATC', w - 16, 33);
    // footer: engine/config + last ATC line
    g.fillStyle = 'rgba(8,12,20,.95)'; g.fillRect(0, h - 110, w, 110);
    g.textAlign = 'left'; g.font = 'bold 20px monospace';
    g.fillStyle = '#00ff88'; g.fillText(`N1 ${Math.round(jet.n1 * 100)}%`, 16, h - 76);
    g.fillStyle = '#fff'; g.fillText(`FLAPS ${['UP', '50%', '100%'][jet.flaps]}`, 170, h - 76); g.fillText(`GEAR ${jet.gear ? 'DN' : 'UP'}`, 360, h - 76);
    g.fillStyle = jet.brakes ? '#facc15' : '#64748b'; g.fillText('BRAKE', 510, h - 76);
    g.fillStyle = '#ff2bd6'; g.fillText(s.ap ? `AP ${s.ap.mode.toUpperCase()}` : '', 640, h - 76);
    g.fillStyle = '#e2e8f0'; g.font = '17px monospace'; wrapText(g, this.com.last, 16, h - 46, w - 32, 22, 2);
  }
}

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; return t; }
function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function wrapText(g, text, x, y, maxW, lh, maxLines) {
  const words = String(text || '').split(' '); let line = '', n = 0;
  for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y + n * lh); line = wd; if (++n >= maxLines) return; } else line = t; }
  if (line) g.fillText(line, x, y + n * lh);
}
