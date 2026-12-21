/**
 * Simulated ATC for the STRATUS SJ50 — real phraseology, simulated controllers.
 * Not a real frequency and not real air traffic control: it's a script that follows your flight.
 *
 *  Phases: clearance → taxi/CTAF → takeoff → departure (radar contact, climb) → center (cruise)
 *          → descent → approach (report the field) → visual approach, frequency change → CTAF final
 *          → landed / clear of the runway.
 *  You press PUSH-TO-TALK (T) for your own calls; ATC calls you when the flight reaches the next
 *  point. Your readbacks are spoken in a second voice. Altitude busts get an "altitude check".
 *  IFR cruise altitudes follow the hemispheric rule: eastbound odd thousands, westbound even.
 */
import { KT, FT } from './jet-core.js';
import { CALLSIGN } from './estates-data.js';

const SPOKEN = { N: 'November', H: 'Hotel', R: 'Romeo', 0: 'zero', 1: 'one', 2: 'two', 3: 'tree', 4: 'four', 5: 'fife', 6: 'six', 7: 'seven', 8: 'eight', 9: 'niner' };
export const spokenCall = (cs = CALLSIGN) => cs.split('').map((c) => SPOKEN[c] || c).join(' ');
const shortCall = (cs = CALLSIGN) => cs.slice(-3);
const thousands = (ft) => { const t = Math.round(ft / 1000); return t >= 10 ? `one ${SPOKEN[t - 10]} thousand` : `${SPOKEN[t] || t} thousand`; };
const digits = (s) => String(s).split('').map((c) => (c === '.' ? 'point' : SPOKEN[c] || c)).join(' ');
const FREQ = { ctaf: '122.900', clr: '121.650', dep: '119.000', ctr: '127.900', app: '120.600' };

export class ATC {
  /** plan: { from (estate), to (estate), dist (m), dir (+1 east / -1 west), rwyFrom, rwyTo } */
  constructor(plan, opts = {}) {
    this.plan = plan; this.cs = opts.callsign || CALLSIGN; this.say = opts.say || (() => {}); this.radio = opts.radio || 'Vision jet';
    this.phase = 'ground'; this.log = []; this.freq = FREQ.ctaf; this.facility = `${plan.from.estate} traffic`;
    // IFR hemispheric rule: eastbound odd thousands, westbound even
    const east = plan.dir > 0, d = plan.dist;
    this.cruiseFt = d > 200000 ? (east ? 17000 : 16000) : d > 80000 ? (east ? 13000 : 12000) : d > 30000 ? (east ? 9000 : 8000) : (east ? 5000 : 6000);
    // stay well under the airplane's ceiling, keeping the east-odd / west-even rule
    const cap = (opts.ceiling || 45000) * 0.7; while (this.cruiseFt > cap && this.cruiseFt > 4000) this.cruiseFt -= 2000;
    this.squawk = String(4000 + Math.floor(Math.random() * 3000)).replace(/[89]/g, '7');
    this.cleared = false; this.altCheckT = 0; this.lastLine = '';
  }
  /** Cruise altitude as height above our flat ground (m), given the field elevation. */
  cruiseM(msl0 = 0) { return this.cruiseFt / FT - msl0; }
  line(who, text) { const e = { who, text, t: Date.now() }; this.log.push(e); if (this.log.length > 40) this.log.shift(); this.lastLine = `${who === 'atc' ? this.facility.toUpperCase() : this.cs}: ${text}`; this.say(who, text); this.onLine?.(e); }
  atc(text) { this.line('atc', text); }
  me(text) { this.line('pilot', text); }
  tune(freqKey, facility) { this.freq = FREQ[freqKey]; this.facility = facility; }

  /** What the push-to-talk button will say right now (for the button label). */
  nextCall(jet) {
    if (this.phase === 'ground' && !this.cleared) return 'Request IFR clearance';
    if (this.phase === 'ground') return 'Announce taxi';
    if (this.phase === 'taxi') return 'Announce departure';
    if (this.phase === 'approach' && !this.fieldInSight) return 'Report field in sight';
    if (this.phase === 'ctaf') return 'Announce final';
    return 'Say again';
  }
  /** Pilot pushes the button. */
  ptt(jet) {
    const P = this.plan, cs = spokenCall(this.cs), sc = shortCall(this.cs);
    if (this.phase === 'ground' && !this.cleared) {
      this.tune('clr', `${P.from.approach} Clearance`);
      this.me(`${P.from.approach} Clearance, ${cs}, ${P.from.estate.toLowerCase()} private strip, IFR to ${P.to.estate.toLowerCase()}, ${P.to.city}, ready to copy.`);
      setTimeout(() => {
        this.atc(`${cs}, cleared to the ${P.to.estate.toLowerCase()} strip via direct. Climb and maintain tree thousand, expect ${thousands(this.cruiseFt)} one zero minutes after departure. Departure frequency ${digits(FREQ.dep)}, squawk ${digits(this.squawk)}.`);
        setTimeout(() => { this.me(`Cleared direct ${P.to.estate.toLowerCase()}, tree thousand, expect ${thousands(this.cruiseFt)}, ${digits(FREQ.dep)}, squawk ${digits(this.squawk)}, ${cs}.`); this.cleared = true; setTimeout(() => this.atc(`${cs}, readback correct. Release time now, report airborne on departure.`), 2600); }, 5200);
      }, 2600);
      return;
    }
    if (this.phase === 'ground') { this.tune('ctaf', `${P.from.estate} traffic`); this.phase = 'taxi'; this.me(`${P.from.estate} traffic, ${this.radio} ${sc}, taxiing to runway ${P.rwyFrom.ident}, ${P.from.estate}.`); return; }
    if (this.phase === 'taxi') { this.me(`${P.from.estate} traffic, ${this.radio} ${sc}, departing runway ${P.rwyFrom.ident}, ${P.dir > 0 ? 'eastbound' : 'westbound'}, ${P.from.estate}.`); this.phase = 'rolling'; return; }
    if (this.phase === 'approach' && !this.fieldInSight) {
      this.fieldInSight = true; this.me(`${cs}, field in sight.`);
      setTimeout(() => this.atc(`${cs}, cleared visual approach runway ${P.rwyTo.ident} at the ${P.to.estate.toLowerCase()} strip. Radar service terminated, squawk VFR, change to advisory frequency approved. Good day.`), 2000);
      setTimeout(() => { this.me(`Cleared visual ${P.rwyTo.ident}, squawk VFR, good day, ${cs}.`); this.tune('ctaf', `${P.to.estate} traffic`); this.phase = 'ctaf'; }, 7200);
      return;
    }
    if (this.phase === 'ctaf') { this.me(`${P.to.estate} traffic, ${this.radio} ${sc}, final runway ${P.rwyTo.ident}, full stop, ${P.to.estate}.`); this.phase = 'final'; return; }
    this.atc(`${cs}, ${this.facility.toLowerCase()}, go ahead.`);
  }

  /** Called every frame with the jet and distance to the destination strip (m). */
  update(dt, jet, distTo) {
    const P = this.plan, cs = spokenCall(this.cs), altFt = jet.msl * FT, agl = jet.agl * FT;
    if ((this.phase === 'rolling' || this.phase === 'taxi' || this.phase === 'ground') && !jet.onGround && agl > 400) {
      this.phase = 'departure'; this.tune('dep', `${P.from.approach} Departure`);
      this.me(`${P.from.approach} Departure, ${cs}, passing ${Math.round(altFt / 100) * 100} for tree thousand.`);
      setTimeout(() => this.atc(`${cs}, ${P.from.approach} Departure, radar contact. Climb and maintain ${thousands(this.cruiseFt)}, proceed direct the ${P.to.estate.toLowerCase()} strip.`), 2600);
      setTimeout(() => this.me(`Up to ${thousands(this.cruiseFt)}, direct ${P.to.estate.toLowerCase()}, ${cs}.`), 7600);
      this.target = this.cruiseFt; return;
    }
    if (this.phase === 'departure' && altFt > this.cruiseFt - 1500 && distTo > 20000) {
      this.phase = 'center'; this.atc(`${cs}, contact ${P.from.center} on ${digits(FREQ.ctr)}.`);
      setTimeout(() => { this.me(`${digits(FREQ.ctr)}, ${cs}.`); this.tune('ctr', P.from.center); }, 3200);
      setTimeout(() => { this.me(`${P.from.center}, ${cs}, ${altFt > this.cruiseFt - 200 ? 'level' : 'climbing'} ${thousands(this.cruiseFt)}.`); }, 6500);
      setTimeout(() => this.atc(`${cs}, ${P.from.center}, roger. Altimeter tree zero zero one.`), 9200);
      return;
    }
    const descentPoint = (this.cruiseFt - 3000) / FT / 0.06 + 9000; // ~3.4° path + a 9 km final
    if ((this.phase === 'center' || this.phase === 'departure') && distTo < descentPoint) {
      this.phase = 'descent'; this.target = 3000;
      this.atc(`${cs}, descend at pilot's discretion, maintain tree thousand. Contact ${P.to.approach} ${digits(FREQ.app)}.`);
      setTimeout(() => { this.me(`Pilot's discretion tree thousand, ${digits(FREQ.app)}, ${cs}.`); this.tune('app', P.to.approach); }, 4800);
      setTimeout(() => this.me(`${P.to.approach}, ${cs}, descending to tree thousand, information on request.`), 8600);
      setTimeout(() => this.atc(`${cs}, ${P.to.approach}, the ${P.to.estate.toLowerCase()} strip is ${clock(jet, P.rwyTo)} o'clock, ${Math.max(1, Math.round(distTo / 1852))} miles. Report it in sight.`), 11500);
      setTimeout(() => { if (this.phase === 'descent') this.phase = 'approach'; }, 11600);
      return;
    }
    if (this.phase === 'final' && jet.onGround && jet.gs < 15) { this.phase = 'landed'; this.me(`${P.to.estate} traffic, ${this.radio} ${shortCall(this.cs)}, clear of runway ${P.rwyTo.ident}, ${P.to.estate}.`); this.onLanded?.(); return; }
    if ((this.phase === 'ctaf' || this.phase === 'approach') && jet.onGround && jet.gs < 15 && distTo < 3000) { this.phase = 'final'; }
    // altitude check while under radar control
    this.altCheckT -= dt;
    if ((this.phase === 'center') && this.target && Math.abs(altFt - this.target) > 400 && altFt > this.target - 1500 && this.altCheckT <= 0) {
      this.altCheckT = 40; this.atc(`${cs}, altitude check. Maintain ${thousands(this.target)}.`);
    }
  }
}
function clock(jet, rw) { const b = Math.atan2(rw.x - jet.pos.x, -(rw.z - jet.pos.z)) - jet.heading; const h = Math.round(((b * 6 / Math.PI) % 12 + 12) % 12) || 12; return ['one', 'two', 'tree', 'four', 'fife', 'six', 'seven', 'eight', 'niner', 'ten', 'eleven', 'twelve'][h - 1]; }

/** Two voices on the radio: ATC lower and quicker, the pilot a little higher. Captions always show. */
export function radioVoices(enabled = () => true) {
  const synth = window.speechSynthesis; let voices = [];
  const load = () => { try { voices = synth.getVoices().filter((v) => /^en/i.test(v.lang)); } catch { voices = []; } };
  if (synth) { load(); synth.onvoiceschanged = load; }
  return (who, text) => {
    if (!synth || !enabled()) return;
    const u = new SpeechSynthesisUtterance(text.replace(/\bIFR\b/g, 'I F R').replace(/\bVFR\b/g, 'V F R').replace(/\bCTAF\b/g, 'C-TAF'));
    const atc = who === 'atc'; u.rate = atc ? 1.18 : 1.08; u.pitch = atc ? 0.85 : 1.08; u.volume = 0.95;
    if (voices.length) u.voice = voices[atc ? 0 : Math.min(voices.length - 1, 1)];
    synth.speak(u);
  };
}
