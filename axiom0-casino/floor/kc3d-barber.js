// KC3D BARBERSHOP — the SimKit barber lab's shop day, running as a working
// shop on Troost Ave: "The Chair on Troost," Troost Ave at E 35th St.
//
// The lab loop is the game loop: a queue of citizens, a consultation you
// have to actually read (what he says vs. what he means), chair work with
// the lab's own workflow (consent, sanitation, wash, section, exact tools,
// all zones), grades that combine the read, the zones and the discipline,
// and a reputation that follows you. In-world wiring: every client in the
// chair is a citizen drawn from the neighbourhood through the Citizen
// Link, the day's grade moves your standing on this corridor, and every
// served citizen carries the memory — ask them on the street afterwards.
// Prices, rent and tips are fictional play money, labelled as such.
import { ShopDay, barberStart, barberAction, barberScore, CUTS, DAY_COSTS } from './simkit-barber.js';
import { jobReport } from './kc3d-report.js';
import { roll } from './kc-souls.js';

export const SHOP = Object.freeze({ name: 'The Chair on Troost', street: 'Troost Ave', cross: 'E 35th St', district: '35th-prospect' });
export const BARBER_DISCLAIMER = 'Fictional shop day. Prices, rent and tips are play money; grades describe simulated services only and certify no real barbering skill.';

const TOOL_FOR_HEIGHT = Object.freeze({ 0: 'detail', 3: 'g1', 6: 'g2', 13: 'g4', 1: 'trimmer' });
/**
 * The full-service plan for a cut: the lab's workflow, in order, with the
 * exact tool for every zone. Players can run their own plan instead —
 * the chair grades what actually happens.
 */
export function fullServicePlan(cut) {
  const plan = [['sanitize'], ['consent'], ['station', 'bowl'], ['wet'], ['shampoo'], ['rinse'], ['conditioner'], ['rinse'], ['station', 'chair'], ['section']];
  CUTS[cut].forEach((h, zone) => plan.push(['cut', { zone, tool: TOOL_FOR_HEIGHT[h] }]));
  plan.push(['finish']);
  return plan;
}
/** Execute a plan against a fresh chair state for `client`. */
export function performCut(client, plan) {
  const s = barberStart(client.texture, client.wants);
  const log = [];
  for (const [action, arg] of plan) log.push({ action, ...barberAction(s, action, arg) });
  return { state: s, log, zones: barberScore(s) };
}

export class KC3DBarbershop {
  constructor({ citizens, standing, bus } = {}) {
    if (!citizens) throw Error('Barbershop needs the Citizen Link');
    this.citizens = citizens; this.standing = standing || citizens.standing; this.bus = bus || citizens.bus;
    this.shift = null; this.seats = new Map(); // clientId -> citizenId in the chair
    this.decisions = [];
  }
  /**
   * Open a shift. The queue is the lab's; the faces are the city's — each
   * seat is a citizen of this corridor, drawn deterministically, and
   * registered through the link as this shop's client.
   */
  openShift({ day = 1, seed = 5 } = {}) {
    const rep = Math.max(0, Math.min(100, Math.round(50 + (this.standing ? this.standing.of(SHOP.district) : 0) / 2)));
    this.shift = new ShopDay({ day, seed, reputation: rep });
    this.decisions = [];
    const pool = this.citizens.idsInDistrict(SHOP.district);
    this.shift.queue.forEach((client, i) => {
      const citizenId = pool[Math.floor(roll(seed * 31 + day, 500 + i) * pool.length)];
      this.seats.set(client.id, citizenId);
      this.citizens.register('barbershop', citizenId, 'client');
    });
    return { shop: SHOP, queue: this.shift.queue.map((c) => ({ ...c, citizen: this.citizens.profile(this.seats.get(c.id)) })) };
  }
  get current() { return this.shift ? this.shift.current : null; }
  /** The consultation: state what you believe he wants, before any tool. */
  consult(believedCut) {
    const c = this.current; if (!c) return { ok: false, note: 'The queue is empty.' };
    const r = this.shift.consult(c.id, believedCut);
    this.decisions.push({ label: `consultation: ${c.name}`, ok: r.matched, note: r.note });
    return r;
  }
  /** Work the chair for the current client, then let the lab grade the day-so-far. */
  serveCurrent(plan, { minutes = 35 } = {}) {
    const c = this.current; if (!c) return { ok: false, note: 'The queue is empty.' };
    const { state, log } = performCut(c, plan);
    const r = this.shift.serve(state, { minutes });
    if (r.ok) {
      const citizenId = this.seats.get(c.id);
      this.citizens.recordOutcome(citizenId, {
        text: `Sat in the chair at ${SHOP.name} on ${SHOP.street} — grade ${r.grade} of 100.`,
        standingDelta: r.grade >= 85 ? 2 : r.grade >= 60 ? 1 : r.grade < 35 ? -2 : 0, source: 'barbershop',
      });
      this.decisions.push({ label: `service: ${c.name}`, ok: r.grade >= 60, note: `Grade ${r.grade}; zones ${r.zones}/5; ${r.finished ? 'finished' : 'unfinished — a walkout'}.` });
    }
    return { ...r, log };
  }
  skipCurrent() {
    const c = this.current; if (!c) return null;
    const r = this.shift.skip();
    this.decisions.push({ label: `turned away: ${c.name}`, ok: false, note: r.note });
    return r;
  }
  /** Close the shift: lab day record + standing on the corridor + report card. */
  closeShift() {
    if (!this.shift) return null;
    const day = this.shift.closeDay();
    const delta = Math.max(-8, Math.min(8, Math.round((day.avgGrade - 70) / 4) - day.walkouts));
    const entry = this.standing ? this.standing.apply({
      district: SHOP.district, delta, source: 'barbershop',
      reason: `Shift at ${SHOP.name}: average grade ${day.avgGrade}, ${day.walkouts} walkout${day.walkouts === 1 ? '' : 's'} (${day.band}).`,
    }) : null;
    this.lastClose = { day, standingEntry: entry };
    return this.lastClose;
  }
  reportCard() {
    const { day, standingEntry } = this.lastClose || this.closeShift();
    return jobReport({
      system: 'barbershop', title: `Shift at ${SHOP.name}`, district: SHOP.district,
      decisions: this.decisions,
      costs: [
        { label: 'Chair rent + laundry (play money)', amount: ((DAY_COSTS.chairRent + DAY_COSTS.laundry) / 100).toFixed(2), unit: 'play dollars' },
        { label: 'Walkouts', amount: day.walkouts, unit: 'clients' },
      ],
      standingEntry, result: day,
    });
  }
}
