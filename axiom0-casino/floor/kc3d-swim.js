// KC3D REC CENTRE SWIM — the SimKit swim lab's season, as an activity at
// the rec centre on Swope Pkwy: "The Rec on Swope," in the Blue Hills
// district — the same water the city's own stories remember ("taught half
// the block to swim at the Swope Park pool").
//
// The lab loop is the session loop: plan the session (set + drill focus),
// work the five-point safety checklist against the deck as you find it —
// the guard chair starts empty and the cover check cannot be honestly
// ticked until you have called the office and the guard is on the deck —
// then swim the set. A missed critical check ends the session on the
// deck, and the record says what the lab says: that is a success of the
// checklist, not a failure of a swimmer. Progression is earned by
// consistency across the season. Swimmers are citizens drawn through the
// Citizen Link; sessions move your standing in the district.
// Yardage and levels describe the animation only; they are not fitness
// measurement, coaching, or water-safety instruction. Real swimming
// requires qualified supervision.
import { SwimSeason, SAFETY_CHECKS, SWIM_SETS, SWIM_DRILLS } from './simkit-swim.js';
import { jobReport } from './kc3d-report.js';
import { roll } from './kc-souls.js';

export const REC = Object.freeze({ name: 'The Rec on Swope', street: 'Swope Pkwy', cross: 'E 63rd St', district: 'blue-hills' });
export const SWIM_DISCLAIMER = 'Fictional season record for a visualization exercise. Yardage, pace and levels describe the animation only; they are not fitness measurement, coaching, or water-safety instruction. Real swimming requires qualified supervision.';

export class KC3DRecSwim {
  constructor({ citizens, standing, bus } = {}) {
    if (!citizens) throw Error('Rec swim needs the Citizen Link');
    this.citizens = citizens; this.standing = standing || citizens.standing; this.bus = bus || citizens.bus;
    this.season = new SwimSeason({ weeks: 8 });
    this.decisions = []; this.swimmerIds = [];
    this.session = null; // {plan, checks:{}, coverCalled:false}
  }
  /** Draw the session's swimmers from the district, through the link. */
  drawSwimmers(seed = 3, count = 3) {
    const pool = this.citizens.idsInDistrict(REC.district);
    this.swimmerIds = Array.from({ length: count }, (_, i) => pool[Math.floor(roll(seed, 700 + i) * pool.length)]);
    this.swimmerIds.forEach((id) => this.citizens.register('rec-swim', id, 'swimmer'));
    return this.swimmerIds.map((id) => this.citizens.profile(id));
  }
  /** Plan a session: the lab validates set and drill. The deck starts as found. */
  planSession(opts = {}) {
    const plan = this.season.plan(opts);
    this.session = { plan, checks: {}, coverCalled: false };
    return { plan, deck: 'The guard chair is empty. The office radio is on the wall by the door.' };
  }
  /** Call the office: the guard comes out and takes the chair. Cover can now be honestly confirmed. */
  callCover() {
    if (!this.session) return { ok: false, note: 'No session planned.' };
    this.session.coverCalled = true;
    return { ok: true, note: 'The office sends the guard out. Chair occupied; cover can be confirmed.' };
  }
  /** Work one checklist point. Cover refuses to tick before the guard is on deck. */
  check(id) {
    if (!this.session) return { ok: false, note: 'No session planned.' };
    const c = SAFETY_CHECKS.find((x) => x.id === id); if (!c) return { ok: false, note: 'Unknown check.' };
    if (id === 'cover' && !this.session.coverCalled) return { ok: false, note: 'The chair is still empty. Call the office first — the check is the honesty, not the tick.' };
    this.session.checks[id] = true;
    return { ok: true, note: `Checked: ${c.label}` };
  }
  /**
   * Run the planned session with the checks as worked. The lab judges:
   * a missed critical ends it on the deck (checklist save); otherwise the
   * set swims and quality is read from observation + deck discipline.
   */
  runSession(observation = 0.7) {
    if (!this.session) return { ok: false, note: 'No session planned.' };
    const { plan, checks } = this.session;
    const rec = this.season.runSession(plan, checks, observation);
    const deckEnd = rec.ended === 'deck';
    this.decisions.push({
      label: `session week ${plan.week}: ${plan.set}/${plan.drill}`,
      ok: !deckEnd,
      note: rec.lesson,
    });
    const delta = deckEnd ? 2 : rec.quality >= 0.8 ? 3 : 1;
    const entry = this.standing ? this.standing.apply({
      district: REC.district, delta, source: 'rec-swim',
      reason: deckEnd ? `Session at ${REC.name} ended on the deck by the checklist — ${rec.reason}` : `Session completed at ${REC.name}: ${rec.yards} virtual yards, quality ${rec.quality}.`,
    }) : null;
    for (const id of this.swimmerIds) this.citizens.recordOutcome(id, {
      text: deckEnd ? `Was at ${REC.name} when the checklist ended the session on the deck — the water keeps.` : `Swam a session at ${REC.name} (${rec.yards} virtual yards).`,
      standingDelta: 0, source: 'rec-swim',
    });
    this.session = null;
    return { ...rec, standingEntry: entry };
  }
  seasonReport() { return this.season.report(); }
  reportCard() {
    const report = this.seasonReport();
    return jobReport({
      system: 'rec-swim', title: `Season at ${REC.name}`, district: REC.district,
      decisions: this.decisions,
      costs: [
        { label: 'Sessions ended on deck', amount: report.endedOnDeck, unit: 'sessions' },
        { label: 'Virtual yards (animation only)', amount: report.totalVirtualYards, unit: 'yards' },
      ],
      standingEntry: null, result: report,
    });
  }
}
export { SAFETY_CHECKS, SWIM_SETS, SWIM_DRILLS };
