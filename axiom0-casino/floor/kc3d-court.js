// KC3D COURTHOUSE ARCS — the law lab's case-arc structure, scaled to
// in-world quests in the courthouse district (Downtown · City Hall).
//
// You are not the lawyer and not the judge. You are the neighbour who
// shows up: you help a citizen of this city build their record — intake,
// evidence, testimony — and the outcome is COMPUTED from the record you
// built, the way the lab's arcs compute their verdicts. The panel is real:
// defendant, witnesses and jurors are drawn from the citizenry through
// the Citizen Link (kc3d-citizen-link.js), testimony is weighted by each
// witness's own credibility, and the outcome writes back — memories for
// everyone who served, standing in their home districts, and lines they
// will say about it later. The standalone Yard Court game reads the same
// link: one citizenry, one court, two doors into it.
//
// All cases, people and proceedings are fictional. This is a story system,
// not legal advice, not a court record, and not a credential.
import { ScenarioEngine } from './simkit-core.js';
import { jobReport } from './kc3d-report.js';

export const COURT_DISTRICT = 'city-hall';
export const COURT_DISCLAIMER = 'Fictional cases and proceedings in a game courthouse. Not legal advice, not a court record.';

const step = (id, kind, text, choices, answer, points = 10) => ({ id, kind, text, choices, answer, points });

/** The three opening cases. Witness steps are bound to drawn citizens at empanel time. */
export const CASES = Object.freeze([
  {
    id: 'fence-on-montgall', title: 'The Fence on Montgall',
    brief: 'A fence stands where it has stood for years. A new survey says the line runs eleven inches inside it. Your neighbour has no survey of her own — yet.',
    steps: [
      step('intake-1', 'intake', 'At intake she insists the fence settles it: "Eleven inches? It has been there since my mother planted roses along it."', ['Tell her the honest position: a long-standing fence is an argument, not a measurement — price a survey before pricing a fight.', 'Reassure her the fence settles the question and start the paperwork.'], 0),
      step('intake-2', 'intake', 'She asks what this will cost if it goes all the way.', ['Give her the arithmetic plainly: fees, survey, time off work — then let her choose the road.', 'Tell her not to worry about money where her land is concerned.'], 0),
      step('evidence-1', 'evidence', 'The other side offers to split a joint survey, but your response to their letter is due first.', ['Take the joint survey — a measured line ends more cases than an argued one.', 'Decline and file first; momentum matters more than measurement.'], 0),
      step('evidence-2', 'evidence', 'The joint survey lands: the fence is nine inches over, not eleven — and the roses sit on her side of the true line.', ['Put the survey in the record whole, roses and all, and let it say what it says.', 'File only the page with the nine inches and leave the roses out.'], 0),
      step('testimony-1', 'testimony', 'On the stand, the surveyor is asked whether nine inches is "within tolerance."', ['Let the record answer: have her walk the court through her method, tolerance first.', 'Object loudly and hope the objection is what the jury remembers.'], 0),
      step('testimony-2', 'testimony', 'Your neighbour wants to testify that the other family "always hated that fence."', ['Let her say it — the jury should know the whole story.', 'Keep her to what she knows: dates, plantings, the old line. Feelings are not exhibits.'], 1),
      step('close-1', 'close', 'Closing: the other side paints nine inches as nothing.', ['Close on the roses: eleven inches of a mother\'s garden, and ask the jury to feel it.', 'Close on the record: a line is a line because everyone agrees to measure it the same way.'], 1),
    ],
  },
  {
    id: 'lease-on-troost', title: 'The Lease on Troost',
    brief: 'A deposit kept whole, a landlord who says the flat was left "torn up," and a tenant whose phone holds dated photos of move-in and move-out day.',
    steps: [
      step('intake-1', 'intake', 'At intake the tenant wants to say the landlord "stole" the deposit in the filing.', ['Draft to the record: deposit withheld, itemisation requested and not provided. Let the documents accuse.', 'Use her word — stolen — so the court knows how it felt.'], 0),
      step('evidence-1', 'evidence', 'Her move-out photos are dated; her move-in photos are not, and the landlord knows it.', ['Build the foundation anyway: the leasing agent in two photos can date them by the office behind her.', 'Present all the photos as dated and hope nobody asks.'], 0),
      step('evidence-2', 'evidence', 'The landlord produces an invoice for "deep cleaning — $400" from a company with no address.', ['Skip it — invoices look official and juries like official.', 'Ask for the company\'s records and the cleaner\'s name; an invoice is a claim, not a receipt.'], 1),
      step('testimony-1', 'testimony', 'The leasing agent is on the stand, friendly but fuzzy on dates.', ['Walk her photo by photo; her own face in the frame is the timestamp you need.', 'Ask her to just agree the flat "looked fine" and move on.'], 0),
      step('testimony-2', 'testimony', 'The landlord testifies the tenant "partied every weekend."', ['Ask for one date, one complaint, one call. Specifics are where stories go to be weighed.', 'Answer in kind: testify the landlord never once fixed the heat.'], 0),
      step('close-1', 'close', 'Closing on a deposit case is arithmetic wearing a suit.', ['Close on the arithmetic: deposit, dates, photos, an invoice that cannot name its own cleaner.', 'Close on fairness in general and trust the jury\'s mood.'], 0),
    ],
  },
  {
    id: 'corner-store-contract', title: 'The Corner Store Contract',
    brief: 'A corner store on Prospect, a supplier who shorted three deliveries, and a contract whose delivery clause both sides signed and neither side read the same way.',
    steps: [
      step('intake-1', 'intake', 'The store owner kept every delivery slip in a shoebox, unsigned by the driver.', ['Tell him the shoebox is a record anyway: slips, dates, and his own shelf counts can corroborate each other.', 'Tell him unsigned slips are worthless and he should settle for whatever is offered.'], 0),
      step('evidence-1', 'evidence', 'Three slips show short counts; the supplier says shortages were "made up on the next truck."', ['Ask for the next trucks\' slips too, and lay all six side by side.', 'Take their word — chasing paper makes you look small.'], 0),
      step('evidence-2', 'evidence', 'The contract\'s delivery clause turns on the phrase "substantially complete."', ['Read it in the record with the slips: define substantial against the counts, not against the adjective.', 'Argue the phrase means whatever your side needs it to mean today.'], 0),
      step('testimony-1', 'testimony', 'A regular customer can testify the shelves stood empty those weekends.', ['Have her describe what the shortages "did to the neighbourhood."', 'Use her for exactly that — the empty shelves she saw, nothing wider.'], 1),
      step('testimony-2', 'testimony', 'The driver is called. He remembers the route, not the loads.', ['Ask about the route and the routine; a routine honestly described is where the slips get their weight.', 'Press him to admit the shorting until he gives you a quotable line.'], 0),
      step('close-1', 'close', 'The supplier\'s close calls it a misunderstanding among friends.', ['Close on the six slips: friends sign, friends count, and friends make it up on the next truck — in writing.', 'Close on loyalty: this store fed the block; the block should feed it back.'], 0),
    ],
  },
]);

export class Courthouse {
  constructor({ citizens, standing, bus } = {}) {
    if (!citizens) throw Error('Courthouse needs the Citizen Link');
    this.citizens = citizens; this.standing = standing || citizens.standing; this.bus = bus || citizens.bus;
    this.heard = []; // closed cases, in order
  }
  /** Open a case: empanel citizens, bind testimony weight to their credibility. */
  open(caseId, seed = 1) {
    const def = CASES.find((c) => c.id === caseId); if (!def) throw Error('Unknown case: ' + caseId);
    const panel = this.citizens.drawPanel(seed, { district: COURT_DISTRICT, witnesses: 2, jurors: 6 });
    for (const id of [panel.defendant, ...panel.witnesses, ...panel.jurors]) {
      // one registry for the whole city: the panel is registered here, so
      // these citizens can be met again — at the barbershop, at the yard.
    }
    this.citizens.register('courthouse', panel.defendant, 'defendant');
    panel.witnesses.forEach((id) => this.citizens.register('courthouse', id, 'witness'));
    panel.jurors.forEach((id) => this.citizens.register('courthouse', id, 'juror'));
    const steps = def.steps.map((s) => ({ ...s }));
    const engine = new ScenarioEngine(steps, this.bus);
    return new CaseHearing({ def, panel, engine, court: this });
  }
}

export class CaseHearing {
  constructor({ def, panel, engine, court }) {
    this.def = def; this.panel = panel; this.engine = engine; this.court = court;
    this.decisions = [];
    this.maxRecord = def.steps.reduce((a, s) => a + s.points, 0)
      + panel.witnesses.reduce((a, id) => a + Math.round(10 * court.citizens.credibility(id)), 0);
    this.record = 0; this.closed = false;
  }
  get current() { return this.engine.steps[this.engine.index]; }
  focus(i) { return this.engine.focus(i); }
  /**
   * Answer the current step. A held step builds the record by its points;
   * testimony steps add the witness's credibility — the court weighs the
   * word by the citizen carrying it.
   */
  answer(choice) {
    const s = this.current; if (!s || this.closed) return { ok: false, note: 'The hearing is closed.' };
    const held = this.engine.submit(choice);
    let gained = 0;
    if (held) {
      gained = s.points;
      if (s.kind === 'testimony') {
        const w = this.panel.witnesses[this.decisions.filter((d) => d.kind === 'testimony').length % this.panel.witnesses.length];
        gained += Math.round(10 * this.court.citizens.credibility(w));
      }
      this.record += gained;
    }
    this.decisions.push({ kind: s.kind, label: s.id, ok: held, note: held ? `Record +${gained}.` : 'The record does not get this one.' });
    if (this.engine.index < this.engine.steps.length - 1) this.engine.focus(this.engine.index + 1);
    return { ok: held, gained, record: this.record };
  }
  /** Run a full set of answers (tests, scripted hearings). */
  run(choices) { const out = []; for (const c of choices) out.push(this.answer(c)); return out; }
  /**
   * Close the case: the outcome is computed from the record, then written
   * back to every citizen who served and to the standing journal.
   */
  close() {
    if (this.closed) return this.outcome;
    this.closed = true;
    const ratio = this.maxRecord ? this.record / this.maxRecord : 0;
    const band = ratio >= 0.72 ? 'for-the-citizen' : ratio >= 0.45 ? 'settled' : 'against';
    const defName = this.court.citizens.profile(this.panel.defendant).name;
    const outcomeText = band === 'for-the-citizen' ? `The record held. The court found for ${defName} in "${this.def.title}."`
      : band === 'settled' ? `"${this.def.title}" settled on the record as built — neither side got all of it.`
      : `"${this.def.title}" went against ${defName}. The record was not built to hold it.`;
    const writes = [];
    writes.push(this.court.citizens.recordOutcome(this.panel.defendant, {
      text: `Was the defendant in the court case "${this.def.title}" — ${band === 'against' ? 'it went against them' : band === 'settled' ? 'it settled' : 'the record held for them'}.`,
      standingDelta: band === 'for-the-citizen' ? 6 : band === 'settled' ? 2 : -4, source: 'courthouse',
    }));
    for (const id of this.panel.witnesses) writes.push(this.court.citizens.recordOutcome(id, {
      text: `Stood as a witness in the court case "${this.def.title}."`, standingDelta: 2, source: 'courthouse',
    }));
    for (const id of this.panel.jurors) writes.push(this.court.citizens.recordOutcome(id, {
      text: `Sat on the jury for the court case "${this.def.title}."`, standingDelta: 1, source: 'courthouse',
    }));
    this.outcome = { caseId: this.def.id, title: this.def.title, band, ratio: Math.round(ratio * 100) / 100, record: this.record, maxRecord: this.maxRecord, outcomeText, writes };
    this.court.heard.push(this.outcome);
    return this.outcome;
  }
  /** The end-of-case report card (kc3d-report). */
  reportCard() {
    const o = this.closed ? this.outcome : this.close();
    return jobReport({
      system: 'courthouse', title: this.def.title, district: COURT_DISTRICT,
      decisions: this.decisions.map((d) => ({ label: `${d.kind}: ${d.label}`, ok: d.ok, note: d.note })),
      costs: [{ label: 'Record left unbuilt', amount: o.maxRecord - o.record, unit: 'points' }],
      standingEntry: o.writes[0].standingEntry,
      result: { band: o.band, ratio: o.ratio },
    });
  }
}
