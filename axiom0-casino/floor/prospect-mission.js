/**
 * PROSPECT — a street job running inside the Truth Ave streets of Kansas City. Truth Ave picks it up from the save
 * when you roll out of the warehouse: a gold beam over each stop, the objective and the clock on screen, KCPD heat
 * when the job calls for it. Finish and the pay and rep go on your Prospect record; then it's back to the warehouse.
 */
import * as THREE from './three.module.js';
import { STREET_JOBS, CARS, pendingStreetJob, finishStreetJob } from './prospect-core.js';

/* Episode identification, derived from the prospect-core registry at runtime:
   the job id carries the episode number (ep029-...) and the registry name is
   already "EP 29 · THE SECOND GIVING"; the label is rebuilt from those two so
   every surface names an episode the same way. The job entries carry no
   darkness field — in prospect-core's EPISODE records darknessLevel equals
   the episode number for every episode (verified 1-29), so it derives here. */
const epInfo = (job) => { const m = /^ep(\d+)-/.exec(job.id); if (!m) return null; const n = +m[1]; const title = job.name.replace(/^EP \d+ · /, ''); return { n, title, label: `EP ${n} · ${title}`, darkness: n }; };

export class ProspectMission {
  /** o: { scene, atlas, save, persist(), toast(text), caption(text, ms), police() → PoliceSystem|null } */
  constructor(o) {
    this.o = o; this.m = pendingStreetJob(o.save); this.job = this.m && STREET_JOBS.find((j) => j.id === this.m.id); this.active = !!this.job; this.done = false;
    if (!this.active) return;
    if (!document.querySelector('link[data-prospect]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'prospect-mission.css'; l.dataset.prospect = '1'; document.head.append(l); }
    this.box = document.createElement('div'); this.box.className = 'pm-job'; document.body.append(this.box);
    this.ep = epInfo(this.job);
    this.named = this.ep ? `${this.ep.label} · DARKNESS ${this.ep.darkness}` : this.job.name;
    /* The episode card: number + title + darkness on screen before the run starts. */
    this.banner = document.createElement('div'); this.banner.className = 'pm-banner'; this.banner.hidden = true;
    const bh = document.createElement('b'); bh.textContent = this.ep ? this.ep.label : this.job.name;
    const bs = document.createElement('span'); bs.textContent = `${this.ep ? `DARKNESS ${this.ep.darkness} · ` : ''}${this.job.steps.length} STOPS · ${Math.round(this.job.time / 60)} MIN ON THE CLOCK`;
    this.banner.append(bh, bs); document.body.append(this.banner);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 160, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.position.y = 80; this.beam.visible = false; o.scene.add(this.beam);
    this.step = this.m.step || 0; this.left = this.job.time; this.heatStart = 0; this.started = false; this.paint();
  }
  get car() { return CARS.find((c) => c.id === this.m.car) || CARS[0]; }
  target() { const s = this.job.steps[this.step]; if (!s || s.type !== 'reach') return null; const p = this.o.atlas.latLonToMeters(s.lat, s.lon); return { x: p.x, z: p.z, label: s.label, say: s.say }; }
  /** Call every frame while the run is live. pos: { x, z } of the player (or the car). */
  update(dt, pos) {
    if (!this.active || this.done) return;
    if (!this.started) { this.started = true; this.o.caption(`PROSPECT · ${this.named}: ${this.job.brief}`, 7000); this.banner.hidden = false; setTimeout(() => { if (this.banner) { this.banner.remove(); this.banner = null; } }, 6500); }
    this.left -= dt; if (this.left <= 0) return this.finish(false, 'Out of time.');
    const s = this.job.steps[this.step], police = this.o.police();
    if (!s) return this.finish(true);
    if (s.type === 'reach') { const t = this.target(); this.beam.visible = true; this.beam.position.set(t.x, 80, t.z); const d = Math.hypot(t.x - pos.x, t.z - pos.z); this.dist = d; if (d < 22) { if (s.say) this.o.toast(s.say); this.next(); } }
    else if (s.type === 'heat') { this.beam.visible = false; if (police) police.crime(s.stars, 0, `PROSPECT · ${this.job.name}`); this.next(); }
    else if (s.type === 'lose') { this.beam.visible = false; if (!police || police.heat <= 0) { this.o.toast('Clean. They lost you.'); this.next(); } }
    if ((this.paintT = (this.paintT || 0) - dt) <= 0) { this.paintT = 0.25; this.paint(); }
  }
  next() { this.step++; this.m.step = this.step; this.o.persist(); if (this.step >= this.job.steps.length) this.finish(true); else this.paint(); }
  paint() {
    if (!this.box) return; const s = this.job.steps[this.step], police = this.o.police(), m = Math.max(0, Math.ceil(this.left));
    const what = !s ? 'DONE' : s.type === 'reach' ? `GET TO ${s.label.toUpperCase()}${this.dist ? ` · ${Math.round(this.dist)} m` : ''}` : s.type === 'heat' ? 'KCPD IS COMING' : `LOSE KCPD · ${police ? police.heat : 0}★`;
    this.box.textContent = `PROSPECT · ${this.job.name} · ${this.car.name.toUpperCase()}\n${what}\nSTOP ${Math.min(this.step + 1, this.job.steps.length)}/${this.job.steps.length} · ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}${this.ep ? ` · DARKNESS ${this.ep.darkness}` : ''}`;
    this.box.classList.toggle('late', this.left < 30);
  }
  finish(ok, why = '') {
    if (this.done) return; this.done = true; this.beam.visible = false;
    if (this.banner) { this.banner.remove(); this.banner = null; }
    const r = finishStreetJob(this.o.save, ok); this.o.persist();
    const end = document.createElement('div'); end.className = 'pm-end';
    const h = document.createElement('h2'); h.textContent = ok ? 'JOB DONE' : 'JOB BLOWN';
    const p = document.createElement('p'); p.textContent = ok ? `${this.named}: +${r.pay} AFK, +${r.rep} rep. You're ${r.rank.name}${r.promoted ? ' — PROMOTED' : ''}${r.rank.next ? ` · ${r.rank.toNext} rep to ${r.rank.next}` : ''}.` : `${this.named}: ${why} No pay.`;
    const a = document.createElement('a'); a.href = '/prospect'; a.textContent = 'Back to the warehouse ▸'; a.className = 'pm-back';
    const stay = document.createElement('button'); stay.type = 'button'; stay.textContent = 'Stay in the streets'; stay.addEventListener('click', () => end.remove());
    end.append(h, p, a, stay); document.body.append(end); this.box.remove(); this.box = null;
  }
}
