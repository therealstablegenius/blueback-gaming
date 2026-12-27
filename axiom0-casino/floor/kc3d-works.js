// KC3D CITY WORKS YARD — the SimKit dump lab's working week, running as
// city-services missions out of the West Bottoms yard.
//
// The lab loop is the mission loop: plan the load (the distribution is
// graded before the truck rolls), choose the route across the game's real
// streets (the route sets your arrival hour, and sites keep windows), run
// the job under the site's own rules, and watch the truck wear across the
// week until inspection finds what the miles wrote. The crew are citizens
// drawn through the Citizen Link; a completed job moves your standing in
// the district you served, and the crew remember the week. Loads, rates,
// wear and site rules are classroom abstractions; earnings are fictional
// play money, labelled as such. No real payload, capacity or maintenance
// guidance is given or implied.
import { DumpWeek, planLoad, SITES, MATERIALS } from './simkit-dump.js';
import { jobReport } from './kc3d-report.js';
import { roll } from './kc-souls.js';

export const YARD = Object.freeze({ name: 'City Works Yard', street: 'W 9th St', district: 'west-bottoms' });
export const WORKS_DISCLAIMER = 'Fictional working week. Loads, rates, wear and site rules are classroom abstractions; earnings are play money. No real payload, capacity, or maintenance guidance is given or implied.';

/** Each fictional site sits in a real district of the game's map. */
export const SITE_DISTRICTS = Object.freeze({ 'north-yard': 'northeast', 'river-pad': 'river-market', 'depot': 'city-hall' });
/**
 * Routes from the yard to each site, over the game's real streets. The
 * route is a decision: the short way is not always the fast way, and the
 * arrival hour it produces is what the site window judges.
 */
export const ROUTES = Object.freeze({
  'north-yard': [
    { id: 'independence-direct', label: 'Independence Ave direct', streets: ['W 9th St', 'Independence Ave'], hours: 0.7 },
    { id: 'paseo-climb', label: 'The Paseo north, then east', streets: ['The Paseo', 'Independence Ave'], hours: 1.1 },
  ],
  'river-pad': [
    { id: 'grand-north', label: 'Grand Blvd straight to the river', streets: ['Grand Blvd'], hours: 0.5 },
    { id: 'main-market', label: 'Main St through the Market', streets: ['Main St', 'E 5th St'], hours: 0.9 },
  ],
  'depot': [
    { id: 'main-direct', label: 'Main St direct', streets: ['Main St'], hours: 0.4 },
    { id: 'broadway-loop', label: 'Broadway loop (avoids the hill queue)', streets: ['Broadway', 'E 12th St'], hours: 0.8 },
  ],
});

export class KC3DWorksYard {
  constructor({ citizens, standing, bus } = {}) {
    if (!citizens) throw Error('Works yard needs the Citizen Link');
    this.citizens = citizens; this.standing = standing || citizens.standing; this.bus = bus || citizens.bus;
    this.week = new DumpWeek({ days: 5 });
    this.decisions = []; this.crewIds = [];
  }
  /** Muster a two-citizen crew from the yard's district, through the link. */
  musterCrew(seed = 7) {
    const pool = this.citizens.idsInDistrict(YARD.district);
    this.crewIds = [0, 1].map((i) => pool[Math.floor(roll(seed, 600 + i) * pool.length)]);
    this.crewIds.forEach((id, i) => this.citizens.register('works-yard', id, i === 0 ? 'driver' : 'spotter'));
    return this.crewIds.map((id) => this.citizens.profile(id));
  }
  /** Grade a load plan without rolling (the lab's planLoad, verbatim rules). */
  plan(materialId, units) { return planLoad(materialId, units); }
  /**
   * Run one job: route choice sets the arrival hour; the lab week judges
   * plan, window, site rules and defects; the outcome writes back to the
   * crew and to standing in the district served.
   */
  runJob({ siteId, materialId, units, routeId, departHour = 7, arriveHour: drivenHour, failedNote } = {}) {
    const routes = ROUTES[siteId]; if (!routes) return { ok: false, note: 'Unknown fictional site.' };
    const route = routes.find((r) => r.id === routeId) || routes[0];
    const arriveHour = Number.isFinite(drivenHour) ? Math.round(drivenHour * 10) / 10 : Math.round((departHour + route.hours) * 10) / 10;
    const r = this.week.run({ siteId, materialId, units, arriveHour, spotter: this.crewIds.length >= 2 });
    if (!r.ok) return r;
    // A driven shift (the dump sim) can fail on the ground in ways the
    // plan never sees — the load came back, the load never left the bed.
    // When it reports one, the yard's record follows the ground truth:
    // the week's own entry is amended, the pay comes back, and standing
    // is charged as a failure, exactly as a planned failure would be.
    if (failedNote && r.result === 'completed') {
      const rec = this.week.runs.at(-1);
      if (rec && rec.site === siteId && rec.result === 'completed') {
        this.week.earnings -= rec.pay; rec.pay = 0; rec.result = 'failed';
        rec.problems = [...(rec.problems || []), String(failedNote)];
      }
      r.result = 'failed'; r.problems = [...(r.problems || []), String(failedNote)];
    }
    const district = SITE_DISTRICTS[siteId];
    const held = r.result === 'completed';
    this.decisions.push({
      label: `job: ${siteId} via ${route.id}`,
      ok: held,
      note: r.result === 'hold' ? r.reason : held ? `Delivered inside the window; load centre ${r.plan.centre}, balance ${r.plan.balance}.` : r.problems.join(' '),
    });
    let entry = null;
    if (r.result !== 'hold' && this.standing) {
      entry = this.standing.apply({
        district, source: 'works-yard',
        delta: held ? 4 : -3,
        reason: held ? `Works job completed at ${siteId} — load centred at ${r.plan.centre}, inside the site window.` : `Works job failed at ${siteId}: ${r.problems[0] || 'the job did not complete.'}`,
      });
    }
    for (const id of this.crewIds) this.citizens.recordOutcome(id, {
      text: `Worked a city works run to ${siteId} — ${r.result}.`, standingDelta: 0, source: 'works-yard',
    });
    return { ...r, route, arriveHour, district, standingEntry: entry };
  }
  /** A maintenance day: the lab's rule — chosen systems restored, defects cleared. */
  maintainDay(systems) {
    const rec = this.week.maintain(systems);
    this.decisions.push({ label: 'maintenance day', ok: true, note: `Systems restored: ${systems.join(', ') || 'none chosen'}.` });
    return rec;
  }
  inspect() { return this.week.inspect(); }
  /** Close the week: lab record + report card. */
  closeWeek() {
    const report = this.week.report();
    return { report };
  }
  reportCard() {
    const { report } = this.closeWeek();
    return jobReport({
      system: 'works-yard', title: `Works week out of the ${YARD.name}`, district: YARD.district,
      decisions: this.decisions,
      costs: [
        { label: 'Holds (defect days)', amount: report.holds, unit: 'days' },
        { label: 'Failed jobs', amount: report.failed, unit: 'jobs' },
        { label: 'Earnings (play money)', amount: (report.earningsCents / 100).toFixed(2), unit: 'play dollars' },
      ],
      standingEntry: null, result: report,
    });
  }
}
export { SITES, MATERIALS };
