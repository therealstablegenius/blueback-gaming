// THE YARD COURT — evidence and trial as ACTION sims (Grade 1), replacing
// the evidence decks (court-evidence.js) and the courthouse scenario decks
// (kc3d-court.js) as the primary experience. No questions are asked of the
// player anywhere in this file. Evidence is handled — grabbed, inspected,
// sealed, shelved — against the clock, and custody breaks are things your
// hands did. A trial is worked — witnesses called in an order you choose,
// exhibits presented inside their windows, objections thrown inside
// theirs — and the verdict is still computed from the record you built.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fnv = (h, str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let x = seed >>> 0 || 1; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); };

// ---------------------------------------------------------------------------
// EVIDENCE HANDLING — the intake table at the courthouse basement.
// Items ride the belt in. Each belongs to a case bay. Some arrive with a
// broken seal: those get inspected and quarantined, never shelved. The
// workflow is physical: grab → inspect (a real hold, it takes the time it
// takes) → seal → shelve. Skip the inspection on a flagged item and the
// custody chain breaks where you broke it.
// ---------------------------------------------------------------------------
export const BAYS = Object.freeze(['fence', 'lease', 'corner']);
const ITEM_KINDS = ['photo envelope', 'signed page', 'sample jar', 'tool', 'ledger', 'phone'];
export class EvidenceSim {
  constructor({ seed = 7, total = 14 } = {}) {
    this.r = rng(seed); this.t = 0; this.hash = 2166136261;
    this.belt = []; this.held = null; this.spawned = 0; this.total = total; this.nextAt = 0;
    this.shelved = 0; this.quarantined = 0; this.breaks = 0; this.done = false;
    this.log = [];
  }
  spawn() {
    const bay = BAYS[Math.floor(this.r() * 3)];
    const flagged = this.r() < 0.3;
    const item = { id: ++this.spawned, kind: ITEM_KINDS[Math.floor(this.r() * ITEM_KINDS.length)], bay, flagged, inspected: 0, sealed: false, state: 'belt' };
    this.belt.push(item); return item;
  }
  step(dt) {
    this.t += dt;
    if (this.spawned < this.total && this.t >= this.nextAt) { this.spawn(); this.nextAt = this.t + 1.6 + this.r() * 1.6; }
    if (this.held && this.held.state === 'inspecting') { this.held.inspected += dt; if (this.held.inspected >= 1.2) { this.held.state = 'inspected'; this.log.push({ item: this.held.id, action: 'inspected', flagged: this.held.flagged }); } }
    if (this.spawned >= this.total && !this.belt.length && !this.held) this.done = true;
    this.hash = fnv(this.hash, `${this.t.toFixed(2)},${this.shelved},${this.breaks},${this.belt.length}`);
    return this;
  }
  grab(id) {
    if (this.held) return { ok: false, note: 'Your hands are full.' };
    const i = this.belt.findIndex(b => b.id === id);
    if (i < 0) return { ok: false, note: 'Not on the belt.' };
    this.held = this.belt.splice(i, 1)[0]; this.held.state = 'held';
    return { ok: true, item: this.held };
  }
  inspect() { if (!this.held) return { ok: false }; if (this.held.state === 'held') this.held.state = 'inspecting'; return { ok: true }; }
  seal() {
    const it = this.held; if (!it) return { ok: false };
    if (it.state !== 'inspected') { this.breaks++; this.log.push({ item: it.id, action: 'sealed-uninspected' }); return { ok: false, note: 'Sealed uninspected — custody break. It still seals; the record remembers.', brk: true }; }
    it.sealed = true; it.state = 'sealed'; return { ok: true };
  }
  shelve(bay) {
    const it = this.held; if (!it) return { ok: false };
    if (it.flagged) { this.breaks++; this.log.push({ item: it.id, action: 'shelved-flagged' }); this.held = null; return { ok: false, note: 'A flagged item went on a shelf — custody break.', brk: true }; }
    if (!it.sealed) { this.breaks++; this.log.push({ item: it.id, action: 'shelved-unsealed' }); this.held = null; return { ok: false, note: 'Unsealed on the shelf — custody break.', brk: true }; }
    if (bay !== it.bay) { this.breaks++; this.log.push({ item: it.id, action: 'wrong-bay' }); this.held = null; return { ok: false, note: `Wrong bay — that was a ${it.bay} item. Custody break.`, brk: true }; }
    this.shelved++; this.held = null; this.log.push({ item: it.id, action: 'shelved', bay });
    return { ok: true };
  }
  quarantine() {
    const it = this.held; if (!it) return { ok: false };
    if (!it.flagged) { this.log.push({ item: it.id, action: 'quarantined-clean' }); this.held = null; return { ok: false, note: 'That item was clean — quarantining it costs the case a piece of evidence.' }; }
    if (it.state !== 'inspected') { this.breaks++; this.log.push({ item: it.id, action: 'quarantined-uninspected' }); this.held = null; return { ok: false, note: 'Quarantined uninspected — you have to look before you judge. Custody break.', brk: true }; }
    this.quarantined++; this.held = null; this.log.push({ item: it.id, action: 'quarantined' });
    return { ok: true };
  }
  score() { return Math.max(0, Math.round(100 * (this.shelved + this.quarantined) / Math.max(1, this.total) - this.breaks * 12 - Math.max(0, this.t - 90) * 0.2)); }
  reportCard() {
    return { decisions: [
      { label: 'chain of custody intact', ok: this.breaks === 0, note: `${this.breaks} break(s) — each one a thing your hands did.` },
      { label: 'evidence housed', ok: this.shelved + this.quarantined >= this.total, note: `${this.shelved} shelved, ${this.quarantined} quarantined, of ${this.total}.` },
    ], score: this.done ? this.score() : null, state: { t: +this.t.toFixed(1), done: this.done, hash: this.hash, log: this.log } };
  }
}

// ---------------------------------------------------------------------------
// TRIAL ACTIONS — the courtroom as timing and order. Testimony runs on a
// clock. Your moves: CALL the next witness from the bench (order is
// strategy — a witness lands harder after the evidence they corroborate),
// PRESENT an exhibit inside its window (while the testimony it supports
// is live), OBJECT inside the flash window when an improper question is
// asked. The record is computed from what landed; the verdict follows the
// record, as it does in kc3d-court.js.
// ---------------------------------------------------------------------------
export const TRIAL = Object.freeze({
  witnesses: Object.freeze([
    Object.freeze({ id: 'neighbor', name: 'The Neighbor', base: 0.55, after: null }),
    Object.freeze({ id: 'officer', name: 'The Officer', base: 0.5, after: 'photo' }),
    Object.freeze({ id: 'clerk', name: 'The Records Clerk', base: 0.6, after: 'ledger' }),
  ]),
  exhibits: Object.freeze([
    Object.freeze({ id: 'photo', name: 'The Photograph', supports: 'officer' }),
    Object.freeze({ id: 'ledger', name: 'The Ledger Page', supports: 'clerk' }),
  ]),
});
export class TrialSim {
  constructor({ seed = 3 } = {}) {
    this.r = rng(seed); this.t = 0; this.hash = 2166136261;
    this.record = 0; this.called = []; this.presented = new Set();
    this.current = null; this.phaseT = 0; this.objection = null; this.objectionsWon = 0; this.objectionsMissed = 0;
    this.phase = 'call'; this.verdict = null; this.log = [];
  }
  call(witnessId) {
    if (this.phase !== 'call') return { ok: false, note: 'Testimony is running.' };
    const w = TRIAL.witnesses.find(x => x.id === witnessId);
    if (!w || this.called.includes(witnessId)) return { ok: false, note: 'Not on the bench.' };
    const boost = w.after && this.presented.has(w.after) ? 0.25 : 0;
    this.current = { ...w, strength: w.base + boost, boosted: boost > 0 };
    this.called.push(witnessId); this.phase = 'testimony'; this.phaseT = 0;
    this.log.push({ action: 'call', witness: witnessId, boosted: boost > 0 });
    return { ok: true, witness: this.current };
  }
  present(exhibitId) {
    const ex = TRIAL.exhibits.find(x => x.id === exhibitId);
    if (!ex || this.presented.has(exhibitId)) return { ok: false, note: 'Not available.' };
    this.presented.add(exhibitId);
    const inWindow = this.phase === 'testimony' && this.current?.id === ex.supports;
    const gain = inWindow ? 0.3 : 0.12;
    this.record += gain;
    this.log.push({ action: 'present', exhibit: exhibitId, inWindow, gain });
    return { ok: true, inWindow, gain };
  }
  object() {
    if (!this.objection) return { ok: false, note: 'Nothing to object to — the judge notes the eagerness.' };
    const age = this.t - this.objection.at;
    if (age <= 1.2) { this.objectionsWon++; this.record += 0.18; this.log.push({ action: 'object', won: true, age: +age.toFixed(2) }); this.objection = null; return { ok: true, won: true }; }
    return { ok: false, note: 'Too late — it is in the record.' };
  }
  step(dt) {
    this.t += dt;
    if (this.phase === 'testimony') {
      this.phaseT += dt;
      // improper questions arrive on their own schedule while testimony runs
      if (!this.objection && this.r() < dt * 0.14) this.objection = { at: this.t };
      if (this.phaseT >= 9) {
        this.record += this.current.strength * 0.5;
        this.log.push({ action: 'testimony-done', witness: this.current.id, gained: +(this.current.strength * 0.5).toFixed(2) });
        this.current = null; this.phase = this.called.length >= TRIAL.witnesses.length ? 'verdict' : 'call';
        if (this.phase === 'verdict') this.verdict = this.record >= 1.55 ? 'for-the-citizen' : this.record >= 1.05 ? 'settled' : 'against';
      }
    }
    if (this.objection && this.t - this.objection.at > 1.2) { this.objectionsMissed++; this.record -= 0.08; this.objection = null; this.log.push({ action: 'object', won: false }); }
    this.hash = fnv(this.hash, `${this.t.toFixed(2)},${this.record.toFixed(3)},${this.phase}`);
    return this;
  }
  reportCard() {
    return { decisions: [
      { label: 'witness order', ok: this.log.some(l => l.action === 'call' && l.boosted), note: 'A witness called after their exhibit lands harder — the log shows whether yours did.' },
      { label: 'exhibits in their windows', ok: this.log.filter(l => l.action === 'present').every(l => l.inWindow), note: this.log.filter(l => l.action === 'present').map(l => `${l.exhibit}${l.inWindow ? ' (in window)' : ' (early)'}`).join(' · ') || 'None presented.' },
      { label: 'objections', ok: this.objectionsMissed === 0, note: `${this.objectionsWon} sustained, ${this.objectionsMissed} missed.` },
      { label: 'verdict', ok: this.verdict === 'for-the-citizen', note: this.verdict ? `${this.verdict} — record ${this.record.toFixed(2)}.` : 'The trial is still running.' },
    ], record: +this.record.toFixed(2), verdict: this.verdict, state: { hash: this.hash, log: this.log } };
  }
}
