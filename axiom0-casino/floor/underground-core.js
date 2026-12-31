/**
 * THE UNDERGROUND: Howard's cave city under the Burning Spear cigar bar, 18th & Vine, Kansas City.
 * Pure game rules (no DOM): the world clock, agents with schedules, memories and gossip, the Mayor and the 12-seat Council,
 * the cave code, the jail and the prison with a monitoring console, and the Ledger Run (caving) rules.
 * Fiction. Every name is invented. The municipal shape follows a mayor plus a 12-member council (6 districts, 2 seats each);
 * code section numbers are deliberately absent: Howard supplies the real ordinance text. Play credits only.
 */
export const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ------------------------------------------------------------------ places and depth */
export const PLACES = {
  bar: 'BURNING SPEAR · CIGAR BAR', cellar: 'THE CELLAR', concourse: 'THE CONCOURSE', market: 'NIGHT MARKET', echo: 'THE ECHO ROOM', dairy: 'THE DAIRY COUNTER', mc: 'THE MC CLUBHOUSE',
  hall: 'CITY HALL · COUNCIL CHAMBER', court: 'THE COURTROOM', jail: 'THE JAIL', prison: 'THE PRISON', manor: 'THE MANOR', apex: 'THE AFRO APEX',
};
export const LEVELS = [
  { n: 0, name: 'BURNING SPEAR · CIGAR BAR', ft: 0, role: 'The door. 18th & Vine, between the MC clubhouse and the dairy counter.' },
  { n: 1, name: 'THE CELLAR', ft: 14, role: 'Humidor, wine racks and the trapdoor that is not on any plan.' },
  { n: 2, name: 'THE CONCOURSE', ft: 42, role: 'The plaza: night market, the Echo Room, the dairy counter, the MC.' },
  { n: 3, name: 'CITY HALL', ft: 78, role: 'The Mayor\u2019s office, the 12-seat Council chamber and the Courtroom.' },
  { n: 4, name: 'THE JAIL', ft: 112, role: 'Booking, holding cells and the platform-referral wing.' },
  { n: 5, name: 'THE PRISON', ft: 150, role: 'Sentenced residents, 40 cells, one control room.' },
  { n: 6, name: 'THE ICE ROOMS', ft: 215, role: 'Frozen chambers. The cold storage and the long way down.' },
  { n: 7, name: 'THE FALLS', ft: 295, role: 'An underground river and three waterfalls.' },
  { n: 8, name: 'THE LEDGER VAULT', ft: 385, role: 'Every name Howard ever wrote.' },
  { n: 9, name: 'THE MUD CRAWL', ft: 470, role: 'The old drainage that nobody mapped.' },
];
export const MANOR = [
  'M1 · THE FOYER AND THE GRAND STAIR', 'M2 · THE LIBRARY OF THE AFROSPHERE', 'M3 · THE LONG DINING HALL', 'M4 · THE MUSIC ROOM AND STUDIO', 'M5 · THE CIGAR LOUNGE AND HUMIDOR',
  'M6 · THE SPA AND THE PLUNGE POOL', 'M7 · THE GALLERY', 'M8 · THE OBSERVATORY CAVERN', 'M9 · THE SECURITY ROOM AND LEDGER ANNEX', 'M10 · THE MASTER SUITE',
];
export const APEX = { name: 'THE AFRO APEX', depth: '6 FEET BELOW 6 FEET', note: 'The room where ordinary people cannot sleep. Howard is there frequently.' };

/* ------------------------------------------------------------------ the people (all invented) */
const C = (id, name, district, focus, temper, aff) => ({ id, name, role: 'COUNCIL', district, focus, temper, aff, home: 'concourse' });
export const COUNCIL = [
  C('c1', 'Imani Okafor-Reyes', 1, ['commerce', 'arts'], 'bold', 30), C('c2', 'Desmond Vail', 1, ['safety', 'budget'], 'stern', 0),
  C('c3', 'Luc\u00eda Marchetti', 2, ['arts', 'fairness'], 'warm', 20), C('c4', 'Elijah Crowe', 2, ['budget', 'commerce'], 'dry', -10),
  C('c5', 'Nadia Haddad', 3, ['health', 'fairness'], 'warm', 10), C('c6', 'Silas Mbeki-Rowe', 3, ['fairness', 'safety'], 'stern', -15),
  C('c7', 'Priya Venkataraman', 4, ['commerce', 'health'], 'bold', 25), C('c8', 'Calvin Strand', 4, ['safety', 'budget'], 'stern', 5),
  C('c9', 'Marguerite Doucet', 5, ['arts', 'health'], 'warm', 15), C('c10', 'Jamal Whitfield', 5, ['fairness', 'commerce'], 'bold', 0),
  C('c11', 'Greta Lindqvist', 6, ['budget', 'fairness'], 'dry', -20), C('c12', 'Rafael Ortega-Bell', 6, ['health', 'safety'], 'warm', 10),
];
const S = (id, name, role, home, sched, aff = 10) => ({ id, name, role, home, sched, aff });
const DAY = [[8, 17]], EVE = [[17, 26]];
export const STAFF = [
  S('mayor', 'HOWARD', 'MAYOR', 'manor', [[0, 5, 'apex'], [5, 9, 'manor'], [9, 14, 'hall'], [14, 18, 'concourse'], [18, 22, 'bar'], [22, 24, 'apex']], 100),
  S('marshal', 'Teodora Vance', 'CITY MARSHAL', 'concourse', [[0, 8, 'jail'], [8, 16, 'concourse'], [16, 24, 'jail']]),
  S('warden', 'Anselm Kroll', 'WARDEN', 'prison', [[0, 24, 'prison']], 0),
  S('jailer', 'Pru Daley', 'JAILER', 'jail', [[0, 24, 'jail']]),
  S('clerk', 'Quill', 'CAVE CLERK', 'hall', [[0, 24, 'hall']], 20),
  S('bartender', 'Cass', 'BARTENDER', 'bar', [[0, 3, 'bar'], [11, 24, 'bar']]),
  S('roller', 'Old Mateo', 'CIGAR ROLLER', 'cellar', [[10, 20, 'cellar'], [20, 24, 'bar']]),
  S('dj', 'Vesper', 'DJ', 'echo', [[0, 4, 'echo'], [20, 24, 'echo']]),
  S('dairy', 'Mrs. Lindahl', 'DAIRY COUNTER', 'dairy', [[6, 19, 'dairy']]),
  S('mc', 'Boone', 'MC PRESIDENT', 'mc', [[0, 24, 'mc']]),
  S('bouncer', 'Kofi', 'DOORMAN', 'bar', [[18, 24, 'bar'], [0, 4, 'bar']]),
  S('medic', 'Dr. Aziza Noor', 'CAVE MEDIC', 'concourse', [[8, 24, 'concourse']]),
  S('bailiff', 'Gideon Marsh', 'BAILIFF', 'court', [[8, 18, 'court'], [18, 24, 'jail']]),
  S('reporter', 'Ines Calloway', 'COURT REPORTER', 'court', [[8, 18, 'court']]),
  S('courtclerk', 'Percival Oyelaran', 'COURT CLERK', 'court', [[7, 18, 'court']], 15),
  S('prosecutor', 'Hannah Vo', 'PROSECUTOR', 'court', [[8, 18, 'court'], [18, 22, 'hall']], 0),
  S('defender', 'Malik Throckmorton', 'PUBLIC DEFENDER', 'court', [[8, 18, 'court'], [18, 22, 'jail']], 10),
  S('interpreter', 'Soledad Park', 'INTERPRETER', 'court', [[8, 16, 'court']]),
  S('chaplain', 'Brother Ambrose', 'CHAPLAIN', 'prison', [[6, 22, 'prison']], 20),
  S('probation', 'Wendell Achebe', 'PROBATION OFFICER', 'court', [[8, 17, 'court'], [17, 20, 'concourse']]),
];
const PATRONS = ['Reggie', 'June', 'Tavion', 'Odessa', 'Bishop', 'Marlowe', 'Dre', 'Cleo'].map((n, i) => S('p' + i, n, 'PATRON', i % 2 ? 'market' : 'bar', [[0, 24, ['bar', 'echo', 'market', 'dairy', 'bar'][i % 5]]], 0));
export const NIGHTLIFE = [
  { id: 'bar', name: 'Burning Spear', what: 'A cigar bar with a long walnut counter, a humidor wall, low amber light and a jazz piano nobody admits to hiring.' },
  { id: 'dairy', name: 'The Dairy Counter', what: 'Soft-serve, malts and cheese curds until the last customer leaves.' },
  { id: 'mc', name: 'The MC clubhouse', what: 'Next door. Engines, checkers, the occasional fish fry.' },
  { id: 'echo', name: 'The Echo Room', what: 'Live music in a cavern that does the reverb for free.' },
  { id: 'market', name: 'The Night Market', what: 'Food carts, records, books and a barber who works by lantern.' },
];

/* ------------------------------------------------------------------ the world: clock, agents, memories, gossip */
export class World {
  constructor(seed = 1) {
    this.seed = seed; this.rng = mulberry(seed); this.min = 20 * 60; this.day = 1; this.log = []; this.policy = { curfew: false, maxHoldDays: 30, bailRate: 1, nightlifeHours: 'late', funding: { jail: 1, prison: 1, hall: 1, arts: 1 } };
    this.agents = {}; for (const a of [...COUNCIL, ...STAFF, ...PATRONS]) this.agents[a.id] = { ...a, mem: [], rel: {}, mood: 0, place: a.home };
    this.agents.mayor.aff = 100; this.council = new Council(this); this.justice = new Justice(this); this.court = new Court(this); this.rooms = new ExecutionRooms(this); this.seedMemories(); this.court.seed(); this.place();
  }
  get hour() { return Math.floor(this.min / 60) % 24; }
  get clock() { const h = this.hour, m = Math.floor(this.min % 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
  placeOf(a) { if (!a.sched) return a.home; const h = this.hour; for (const [s, e, p] of a.sched) if ((h >= s && h < e) || (e > 24 && h < e - 24)) return p; return a.home; }
  place() { for (const a of Object.values(this.agents)) a.place = this.placeOf(a); }
  here(place) { return Object.values(this.agents).filter((a) => a.place === place); }
  note(text) { this.log.push({ day: this.day, clock: this.clock, text }); if (this.log.length > 200) this.log.shift(); }
  remember(id, mem) { const a = this.agents[id]; if (!a) return; a.mem.push({ day: this.day, w: 1, ...mem }); if (a.mem.length > 40) { a.mem.sort((x, y) => y.w - x.w); a.mem.length = 40; } }
  witness(place, mem, exceptId) { for (const a of this.here(place)) if (a.id !== exceptId) this.remember(a.id, { ...mem, w: (mem.w ?? 1) * 0.9 }); }
  seedMemories() {
    this.remember('bartender', { type: 'bar', text: 'The first night Howard poured a drink here, he left the tip under the humidor and told me the floor goes further down than anyone thinks.', about: 'mayor' });
    this.remember('marshal', { type: 'law', text: 'The cave code was written on a napkin and later typed. I enforce the typed one.', about: 'law' });
    this.remember('clerk', { type: 'record', text: 'Every vote, every order and every release goes into the minutes. I do not forget a signature.', about: 'record' });
    this.remember('mc', { type: 'neighbor', text: 'We shared a wall with the cigar bar long before there was a cellar under it. Nobody asked and nobody told.', about: 'bar' });
    this.remember('dairy', { type: 'neighbor', text: 'Howard bought a malt for every kid in the room the night the cave opened.', about: 'mayor' });
    this.remember('c2', { type: 'law', text: 'I voted no on the curfew once and was right. I like to be on the record.', about: 'curfew' }); this.remember('c5', { type: 'health', text: 'The medic asked for more lamps in the Mud Crawl. I want that on the next agenda.', about: 'safety' });
  }
  tick(mins) {
    for (let i = 0; i < mins; i++) { this.min++; if (this.min >= 24 * 60) { this.min = 0; this.day++; this.decay(); } if (this.min % 60 === 0) { this.place(); this.gossip(); } }
    this.justice.tick(mins);
  }
  decay() { for (const a of Object.values(this.agents)) { for (const m of a.mem) m.w *= 0.97; a.mem = a.mem.filter((m) => m.w > 0.1); a.mood *= 0.8; } }
  gossip() {
    const by = {}; for (const a of Object.values(this.agents)) (by[a.place] ||= []).push(a);
    for (const grp of Object.values(by)) { if (grp.length < 2) continue; const a = grp[Math.floor(this.rng() * grp.length)], b = grp[Math.floor(this.rng() * grp.length)]; if (a === b || !a.mem.length) continue;
      const m = [...a.mem].sort((x, y) => y.w - x.w)[0]; if (!b.mem.some((x) => x.text === m.text)) b.mem.push({ ...m, w: m.w * 0.6, heardFrom: a.name }); }
  }
  /** Best memory about a topic (keyword overlap, then weight). */
  recall(id, topic = '') {
    const a = this.agents[id]; if (!a || !a.mem.length) return null; const words = String(topic).toLowerCase().split(/\W+/).filter((w) => w.length > 2);
    let best = null, bs = -1; for (const m of a.mem) { const t = (m.text + ' ' + (m.about || '') + ' ' + (m.type || '')).toLowerCase(); const hit = words.filter((w) => t.includes(w)).length; const sc = hit * 2 + m.w; if (sc > bs) { bs = sc; best = m; } } return best;
  }
  /** What an agent says. Scripted from role, mood and memory; pass an `llm` function to let a real model answer instead. */
  talk(id, text, llm = null) {
    const a = this.agents[id]; if (!a) return ''; const t = String(text).toLowerCase(), m = this.recall(id, text);
    this.remember(id, { type: 'talk', text: 'Someone asked me: "' + String(text).slice(0, 80) + '"', about: 'visitor', w: 0.5 });
    if (llm) { try { const r = llm({ agent: a, text, memory: m, clock: this.clock }); if (r) return r; } catch { /* fall through to scripted */ } }
    const open = a.mood < -0.3 ? 'Not now. ' : a.mood > 0.4 ? 'Good to see you. ' : '';
    if (/ledger|vault/.test(t)) return open + (a.id === 'mayor' ? 'Every name in it, I wrote. It is safe because it is deep, and it is deep because I made it so.' : 'The Ledger Vault is below the Mud Crawl. I know where it is. I do not go there.');
    if (/vote|ordinance|council/.test(t)) return open + (a.role === 'COUNCIL' ? 'I vote my district and my conscience, in that order. ' + (m ? 'Last thing on my mind: ' + m.text : '') : 'Ask the Clerk. It is all in the minutes.');
    if (/jail|prison|arrest|cell/.test(t)) return open + (a.id === 'marshal' ? 'I book them fairly and I do not shout. The cells are clean and the clock is public.' : 'That is a floor I walk past quickly.');
    if (/work|job|day/.test(t)) return open + 'I am the ' + a.role.toLowerCase() + '. ' + (m ? 'Today I keep thinking: ' + m.text : 'Same as every day, and I like it.');
    if (m) return open + m.text + (m.heardFrom ? ' (I heard that from ' + m.heardFrom + '.)' : '');
    return open + 'Welcome to ' + (PLACES[a.place] || 'the city') + '.';
  }
}

/* ------------------------------------------------------------------ the Mayor and the Council */
export const TAGS = ['safety', 'commerce', 'arts', 'fairness', 'health', 'budget'];
export const BILL_KINDS = {
  curfew: { title: 'Concourse curfew (midnight)', tags: ['safety'], against: ['arts', 'commerce'], apply: (w) => { w.policy.curfew = true; } },
  lamps: { title: 'Lamps and safety rope in the Mud Crawl', tags: ['health', 'safety'], against: ['budget'], apply: (w) => { w.policy.lamps = true; } },
  nightlife: { title: 'Keep the Echo Room open until four', tags: ['arts', 'commerce'], against: ['safety'], apply: (w) => { w.policy.nightlifeHours = 'late'; } },
  bail: { title: 'Fair bail schedule for platform referrals', tags: ['fairness'], against: ['safety'], apply: (w) => { w.policy.bailRate = 0.5; } },
  jailfund: { title: 'Fund the jail medic and a second welfare check each shift', tags: ['health', 'fairness'], against: ['budget'], apply: (w) => { w.policy.funding.jail = 2; w.policy.welfare = 2; } },
  holdcap: { title: 'Cap pretrial holds at 14 days', tags: ['fairness'], against: ['safety'], apply: (w) => { w.policy.maxHoldDays = 14; } },
};
export class Council {
  constructor(world) { this.w = world; this.seats = COUNCIL.length; this.majority = 7; this.overrideVotes = 9; this.minutes = []; this.bills = []; }
  members() { return COUNCIL.map((c) => this.w.agents[c.id]); }
  propose(kind) { const k = BILL_KINDS[kind]; if (!k) return null; const b = { id: this.bills.length + 1, kind, title: k.title, tags: k.tags, against: k.against, status: 'introduced', votes: null, day: this.w.day }; this.bills.push(b); this.minutes.push(`Day ${this.w.day}: introduced, ${b.title}.`); return b; }
  vote(bill) {
    const votes = this.members().map((m) => { const f = COUNCIL.find((c) => c.id === m.id).focus; let s = 0; for (const t of bill.tags) s += f.includes(t) ? 1.2 : 0; for (const t of bill.against) s -= f.includes(t) ? 1.1 : 0;
      s += m.aff / 70 + m.mood * 0.6 + (this.w.rng() - 0.5) * 0.6; const mem = this.w.recall(m.id, bill.kind + ' ' + bill.tags.join(' ')); if (mem && mem.about === bill.kind) s += 0.4; return { id: m.id, name: m.name, v: s > 0.25 ? 'YES' : s < -0.25 ? 'NO' : 'ABSTAIN' }; });
    const yes = votes.filter((x) => x.v === 'YES').length, no = votes.filter((x) => x.v === 'NO').length; bill.votes = votes; bill.yes = yes; bill.no = no; bill.status = yes > no && yes >= this.majority ? 'passed' : 'failed';
    this.minutes.push(`Day ${this.w.day}: ${bill.title}. Yes ${yes}, No ${no}, Abstain ${12 - yes - no}. ${bill.status.toUpperCase()}.`);
    for (const v of votes) this.w.remember(v.id, { type: 'law', text: `I voted ${v.v} on "${bill.title}".`, about: bill.kind, w: 0.8 }); this.w.remember('clerk', { type: 'record', text: `Recorded the vote on "${bill.title}": ${yes} to ${no}.`, about: bill.kind }); return bill;
  }
  /** Mayor signs or vetoes a passed bill. A veto can be overridden at `overrideVotes` of 12. */
  mayor(bill, action) {
    if (bill.status !== 'passed') return bill;
    if (action === 'sign') { bill.status = 'law'; BILL_KINDS[bill.kind].apply(this.w); this.minutes.push(`Day ${this.w.day}: the Mayor signed "${bill.title}". It is law.`); }
    else { bill.status = 'vetoed'; this.minutes.push(`Day ${this.w.day}: the Mayor vetoed "${bill.title}".`); for (const m of this.members()) if (bill.votes.find((v) => v.id === m.id)?.v === 'YES') { m.aff -= 4; this.w.remember(m.id, { type: 'law', text: `The Mayor vetoed a bill I voted for: "${bill.title}".`, about: bill.kind }); } }
    return bill;
  }
  override(bill) { if (bill.status !== 'vetoed') return bill; if (bill.yes >= this.overrideVotes) { bill.status = 'law'; BILL_KINDS[bill.kind].apply(this.w); this.minutes.push(`Day ${this.w.day}: the Council overrode the veto of "${bill.title}" with ${bill.yes} votes.`); } else this.minutes.push(`Day ${this.w.day}: the override of "${bill.title}" failed with ${bill.yes} of ${this.overrideVotes} needed.`); return bill; }
  /** Executive rule: the Mayor acts alone. It is instant, and the Council remembers. */
  executive(kind) { const k = BILL_KINDS[kind]; if (!k) return null; k.apply(this.w); this.minutes.push(`Day ${this.w.day}: EXECUTIVE ORDER by the Mayor: ${k.title}.`); for (const m of this.members()) { const f = COUNCIL.find((c) => c.id === m.id).focus; const pro = k.tags.some((t) => f.includes(t)); m.aff += pro ? 2 : -3; this.w.remember(m.id, { type: 'law', text: `The Mayor ordered "${k.title}" without a vote.`, about: kind, w: 1 }); } return k; }
}

/* ------------------------------------------------------------------ the cave code, the jail, the prison, and the monitor */
export const OFFENCES = [
  { id: 'harass', name: 'Platform referral: harassment ban', tier: 'platform', days: [1, 5] }, { id: 'spam', name: 'Platform referral: spam ring', tier: 'platform', days: [1, 3] },
  { id: 'dox', name: 'Platform referral: doxxing', tier: 'platform', days: [3, 10] }, { id: 'impersonate', name: 'Platform referral: impersonation', tier: 'platform', days: [2, 7] },
  { id: 'trespass', name: 'Trespass below the line', tier: 'misdemeanor', days: [1, 14] }, { id: 'theft', name: 'Theft of city records', tier: 'felony', days: [30, 180] },
  { id: 'assault', name: 'Assault', tier: 'felony', days: [30, 365] }, { id: 'fraud', name: 'Fraud against the Concourse', tier: 'felony', days: [30, 240] },
  { id: 'arson', name: 'Arson in a cavern', tier: 'felony', days: [90, 720] }, { id: 'disturb', name: 'Disturbing the peace', tier: 'misdemeanor', days: [1, 5] },
];
/**
 * A Council session that runs by itself: the chair opens, the clerk reads the bill, members debate in their own voice
 * (their district focus decides the side, their temper decides how they say it), the roll is called and the vote is the
 * real Council vote. Signing or vetoing stays with the Mayor. Returns { bill, lines: [{ who, text, role }] }.
 */
export function councilSession(w, kind = null) {
  const open = Object.keys(BILL_KINDS).filter((k) => !w.council.bills.some((b) => b.kind === k && ['law', 'passed'].includes(b.status)));
  kind = kind || open[Math.floor(w.rng() * open.length)] || Object.keys(BILL_KINDS)[0]; const bill = w.council.propose(kind); const k = BILL_KINDS[kind], lines = [];
  const say = (who, text, role = 'COUNCIL') => lines.push({ who, text, role });
  say('COUNCIL CHAIR', `The Council will come to order. Day ${w.day}. Madam Clerk, the item.`, 'CHAIR');
  say('CITY CLERK', `Item ${bill.id}: ${k.title}. Speaks to ${k.tags.join(' and ')}.`, 'CLERK');
  const members = w.council.members().map((m) => ({ m, c: COUNCIL.find((x) => x.id === m.id) })), side = ({ c }) => k.tags.filter((t) => c.focus.includes(t)).length - k.against.filter((t) => c.focus.includes(t)).length;
  const speakers = [...members].sort((a, b) => Math.abs(side(b)) - Math.abs(side(a)) || a.c.district - b.c.district).slice(0, 4 + Math.floor(w.rng() * 2));
  const PRO = { bold: (t) => `District ${t.d} wants this, and so do I. ${t.why}. Let's stop talking and pass it.`, stern: (t) => `I have read every line. ${t.why}. It is sound, and I will vote for it.`, warm: (t) => `I hear from neighbors about this every week. ${t.why}. I'm a yes, with my whole heart.`, dry: (t) => `Against my better instincts, the numbers work. ${t.why}. Yes.` };
  const CON = { bold: (t) => `Not in District ${t.d}. ${t.why}. Vote it down.`, stern: (t) => `This goes too far. ${t.why}. I will be voting no.`, warm: (t) => `I want to get there, I do. But ${t.why.toLowerCase()}. Not like this.`, dry: (t) => `Somebody has to say it. ${t.why}. No.` };
  const WHY = { safety: 'People need to feel safe walking home', commerce: 'It keeps the doors open and the registers ringing', arts: 'It keeps the music and the rooms alive', fairness: 'It treats people fairly, and that matters most', health: 'It keeps people well', budget: 'We can pay for it without borrowing' };
  const AGAINST = { safety: 'It leaves people less safe', commerce: 'It costs the businesses that carry this city', arts: 'It shuts down the rooms and the music', fairness: 'It is not fair to the people it lands on', health: 'It puts people at risk', budget: 'We cannot afford it' };
  for (const sp of speakers) { const v = side(sp), t = { d: sp.c.district }; t.why = v >= 0 ? WHY[k.tags.find((x) => sp.c.focus.includes(x)) || k.tags[0]] : AGAINST[k.against.find((x) => sp.c.focus.includes(x)) || k.against[0] || 'budget']; say(sp.m.name, (v >= 0 ? PRO : CON)[sp.c.temper](t)); }
  say('COUNCIL CHAIR', 'Hearing no further debate, the clerk will call the roll.', 'CHAIR');
  w.council.vote(bill);
  say('CITY CLERK', bill.votes.map((v) => `${v.name.split(' ').slice(-1)[0]}, ${v.v.toLowerCase()}`).join('. ') + '.', 'CLERK');
  say('COUNCIL CHAIR', `The vote is ${bill.yes} yes, ${bill.no} no. The item ${bill.status === 'passed' ? 'passes and goes to the Mayor' : 'fails'}. We are adjourned.`, 'CHAIR');
  for (const sp of speakers) w.remember(sp.m.id, { type: 'law', text: `I spoke ${side(sp) >= 0 ? 'for' : 'against'} "${k.title}" in session.`, about: kind, w: 0.6 });
  return { bill, lines };
}

export class Justice {
  constructor(world) { this.w = world; this.people = []; this.alerts = []; this.cellsJail = 24; this.cellsPrison = 40; this.n = 0; this.seed(); }
  seed() { const rows = [['Anton Fell', 'harass'], ['Kiki Brandt', 'spam'], ['Bo Whitaker', 'dox'], ['Sade Moreau', 'impersonate'], ['Lionel Pace', 'trespass'], ['Marcus Teague', 'theft'], ['Dana Quill', 'fraud'], ['Terrence Holloway', 'assault'], ['Wren Castillo', 'arson'], ['Hal Dunmore', 'disturb']];
    rows.forEach(([n, o], i) => { const p = this.arrest(n, o, 'marshal'); this.sentence(p.id, Math.max(...OFFENCES.find((x) => x.id === o).days.slice(0, 1)) + (i % 3)); }); }
  free(f) { const used = new Set(this.people.filter((p) => p.facility === f && p.status === 'held').map((p) => p.cell)); const max = f === 'jail' ? this.cellsJail : this.cellsPrison; for (let c = 1; c <= max; c++) if (!used.has(c)) return c; return 0; }
  arrest(name, offenceId, by = 'marshal') {
    const off = typeof offenceId === 'object' && offenceId ? offenceId : OFFENCES.find((o) => o.id === offenceId) || OFFENCES[0]; /* or a charge from the big docket: { id, name, tier, days } */ const cell = this.free('jail'); if (!cell) return null;
    const p = { id: 'J' + (++this.n), name, offence: off, facility: 'jail', cell, status: 'held', bookedDay: this.w.day, minutesHeld: 0, daysLeft: off.days[0], checks: [{ day: this.w.day, clock: this.w.clock, by: 'booking', ok: true }], health: 100, conduct: 0, notes: [], lastCheckMin: this.w.min + this.w.day * 1440, cam: 'JAIL-' + String.fromCharCode(64 + Math.ceil(cell / 6)) };
    this.people.push(p); this.w.note(`${name} booked into the jail, cell ${cell}: ${off.name}.`); this.w.witness('jail', { type: 'law', text: `${name} was booked today for ${off.name}.`, about: 'jail', w: 0.7 }); return p;
  }
  /** Sentence in days. Over the pretrial cap (or a felony tier) moves the person to the prison. */
  sentence(id, days) {
    const p = this.people.find((x) => x.id === id && x.status === 'held'); if (!p) return null; p.daysLeft = days; p.sentenced = days;
    if (days > this.w.policy.maxHoldDays || p.offence.tier === 'felony') { const c = this.free('prison'); if (c) { p.facility = 'prison'; p.cell = c; p.cam = 'PRISON-' + String.fromCharCode(64 + Math.ceil(c / 8)); this.w.note(`${p.name} sentenced to ${days} days and moved to the prison, cell ${c}.`); } }
    this.w.remember('clerk', { type: 'record', text: `Entered the sentence for ${p.name}: ${days} days.`, about: 'jail' }); return p;
  }
  welfareCheck(id, by = 'jailer') { const p = this.people.find((x) => x.id === id); if (!p || p.status !== 'held') return null; p.checks.push({ day: this.w.day, clock: this.w.clock, by, ok: p.health > 40 }); p.lastCheckMin = this.w.min + this.w.day * 1440; this.alerts = this.alerts.filter((a) => a.id !== id || a.kind !== 'overdue'); return p; }
  incident(id, text) { const p = this.people.find((x) => x.id === id); if (!p) return; p.notes.push({ day: this.w.day, text }); p.conduct -= 1; this.alerts.push({ id, kind: 'incident', text: `${p.name}: ${text}`, day: this.w.day }); }
  release(id, reason = 'time served') { const p = this.people.find((x) => x.id === id && x.status === 'held'); if (!p) return null; p.status = 'released'; p.releasedDay = this.w.day; this.w.note(`${p.name} released (${reason}).`); this.w.remember('clerk', { type: 'record', text: `Recorded the release of ${p.name}: ${reason}.`, about: 'jail' }); return p; }
  tick(mins) {
    const now = this.w.min + this.w.day * 1440, interval = (this.w.policy.welfare || 1) === 2 ? 240 : 480;
    for (const p of this.people) { if (p.status !== 'held') continue; p.minutesHeld += mins; while (p.minutesHeld >= 1440) { p.minutesHeld -= 1440; p.daysLeft--; p.conduct += 0.1; }
      if (p.daysLeft <= 0) this.release(p.id); else if (now - p.lastCheckMin > interval && !this.alerts.some((a) => a.id === p.id && a.kind === 'overdue')) this.alerts.push({ id: p.id, kind: 'overdue', text: `${p.name} (${p.facility} cell ${p.cell}): welfare check overdue.`, day: this.w.day }); }
    this.alerts = this.alerts.slice(-30);
  }
  /** The monitoring console: rosters, occupancy, camera feeds and open alerts. */
  monitor() {
    const held = this.people.filter((p) => p.status === 'held'), row = (p) => ({ id: p.id, name: p.name, cell: p.cell, offence: p.offence.name, tier: p.offence.tier, daysLeft: p.daysLeft, health: p.health, cam: p.cam, lastCheck: p.checks[p.checks.length - 1], conduct: p.conduct });
    const cams = {}; for (const p of held) (cams[p.cam] ||= []).push(p.cell);
    return { jail: held.filter((p) => p.facility === 'jail').map(row), prison: held.filter((p) => p.facility === 'prison').map(row), alerts: this.alerts.slice(), cams, capacity: { jail: [held.filter((p) => p.facility === 'jail').length, this.cellsJail], prison: [held.filter((p) => p.facility === 'prison').length, this.cellsPrison] } };
  }
}

/* ------------------------------------------------------------------ the roster and the Court */
/** Everyone held, with why and how long. */
export function roster(world) {
  const J = world.justice, now = world.day;
  const rows = J.people.filter((p) => p.status === 'held').map((p) => ({ id: p.id, name: p.name, facility: p.facility.toUpperCase(), cell: p.cell, why: p.offence.name, tier: p.offence.tier, bookedDay: p.bookedDay, sentenceDays: p.sentenced ?? null, term: p.term || null, daysLeft: Math.max(0, Math.ceil(p.daysLeft)), releaseDay: now + Math.ceil(Math.max(0, p.daysLeft)), status: p.sentenced == null ? 'AWAITING TRIAL' : 'SERVING' }));
  rows.sort((a, b) => (a.facility === b.facility ? a.cell - b.cell : a.facility < b.facility ? 1 : -1));
  const text = rows.map((r) => `${r.facility} cell ${r.cell} · ${r.name} · ${r.why} · ${r.status} · ${r.sentenceDays == null ? 'no sentence yet' : r.sentenceDays + ' day sentence'} · ${r.daysLeft} day(s) left (out day ${r.releaseDay})`).join('\n');
  return { rows, text, jail: rows.filter((r) => r.facility === 'JAIL').length, prison: rows.filter((r) => r.facility === 'PRISON').length };
}
export const COURT_STAFF = ['bailiff', 'reporter', 'courtclerk', 'prosecutor', 'defender', 'interpreter', 'probation'];
/**
 * The Court of the Underground. HOWARD is the judge, the jury's last word and the one who carries the sentence out.
 * Agents work the room: the bailiff keeps order, the clerk keeps the docket, the reporter keeps the transcript, the prosecutor and the public
 * defender argue, a jury of twelve residents decides, and the Mayor-Judge may follow, overrule, reduce or dismiss.
 * "Executioner" means enforcement: the sentence is carried out (jail, prison, fine, banishment to the surface, probation). There is no death penalty.
 */
export const SENTENCES = { execute: { label: 'EXECUTION (game)' }, dismiss: { label: 'DISMISSED' }, fine: { label: 'FINE (credits)' }, probation: { label: 'PROBATION' }, jail: { label: 'JAIL TIME' }, prison: { label: 'PRISON TIME' }, banish: { label: 'BANISHED TO THE SURFACE' }, time: { label: 'TIME SERVED' } };
export class Court {
  constructor(world) { this.w = world; this.docket = []; this.cases = []; this.transcript = []; this.n = 0; this.jurors = Object.values(world.agents).filter((a) => a.role === 'PATRON' || (a.role === 'COUNCIL' && false)).map((a) => a.id); }
  seed() { const held = this.w.justice.people.filter((p) => p.status === 'held' && p.sentenced == null).slice(0, 0); void held; for (const p of this.w.justice.people.filter((x) => x.status === 'held').slice(0, 3)) this.file(p.id); }
  say(who, text) { this.transcript.push({ day: this.w.day, clock: this.w.clock, who, text }); if (this.transcript.length > 400) this.transcript.shift(); }
  /** The clerk puts a held person on the docket. */
  file(personId) { const p = this.w.justice.people.find((x) => x.id === personId); if (!p || this.docket.some((c) => c.pid === personId && c.stage !== 'closed')) return null; const c = { id: 'C' + (++this.n), pid: personId, name: p.name, charge: p.offence.name, stage: 'docketed', plea: null, jury: [], verdict: null, sentence: null, day: this.w.day };
    this.docket.push(c); this.say('COURT CLERK', `Case ${c.id}, the City of the Underground against ${p.name}: ${p.offence.name}.`); this.w.remember('courtclerk', { type: 'record', text: `Docketed ${c.id}: ${p.name}, ${p.offence.name}.`, about: 'court' }); return c; }
  arraign(c, plea) { c.plea = plea || (this.w.rng() < 0.4 ? 'guilty' : 'not guilty'); c.stage = 'arraigned'; this.say('BAILIFF', 'All rise. The Honorable Mayor, Howard, presiding.'); this.say('JUDGE HOWARD', `How does the defendant plead? \u2014 ${c.name} pleads ${c.plea}.`); return c; }
  /** Twelve residents are drawn at random, none connected to the case. */
  empanel(c) { const pool = this.jurors.filter((id) => !this.w.justice.people.some((p) => p.name === this.w.agents[id].name)); const j = []; const bag = [...pool]; while (j.length < 12 && bag.length) j.push(bag.splice(Math.floor(this.w.rng() * bag.length), 1)[0]); let k = 0; while (j.length < 12) j.push('juror' + (++k)); c.jury = j; c.stage = 'jury seated'; this.say('BAILIFF', 'The jury is seated. Twelve residents of the Underground.'); return c; }
  strength(c) { const off = this.w.justice.people.find((p) => p.id === c.pid)?.offence; const base = off ? ({ platform: 0.55, misdemeanor: 0.5, felony: 0.62 }[off.tier] || 0.5) : 0.5; return clamp(base + (c.plea === 'guilty' ? 0.4 : 0) + (this.w.rng() - 0.5) * 0.3, 0.05, 0.98); }
  trial(c) {
    if (c.stage === 'docketed') this.arraign(c); if (c.stage === 'arraigned') this.empanel(c); const p = this.strength(c);
    this.say('PROSECUTOR', `The City will show that ${c.name} committed: ${c.charge}.`); this.say('PUBLIC DEFENDER', `The defense asks you to hold the City to its proof.`); this.say('COURT REPORTER', 'Transcript entered.');
    const votes = c.jury.map((id) => (this.w.rng() < p ? 'GUILTY' : 'NOT GUILTY')); const guilty = votes.filter((v) => v === 'GUILTY').length; c.votes = { guilty, notGuilty: 12 - guilty }; c.verdict = guilty >= 10 ? 'GUILTY' : guilty <= 2 ? 'NOT GUILTY' : 'HUNG'; c.stage = 'verdict';
    this.say('JURY FOREPERSON', `We find the defendant ${c.verdict === 'HUNG' ? 'undecided: the jury is hung ' + guilty + ' to ' + (12 - guilty) : c.verdict.toLowerCase() + ' (' + guilty + ' to ' + (12 - guilty) + ')'}.`); this.w.remember('courtclerk', { type: 'record', text: `Verdict in ${c.id}: ${c.verdict}.`, about: 'court' }); return c; }
  /** The judge's call. Howard may follow the jury, overrule it, or declare a mistrial. Returns the case. */
  rule(c, o = {}) {
    if (c.stage !== 'verdict') return c; const jury = c.verdict, ruling = o.overrule ? (jury === 'GUILTY' ? 'NOT GUILTY' : 'GUILTY') : jury; c.judgeOverrode = !!o.overrule; c.finalVerdict = ruling;
    if (ruling === 'HUNG') { c.stage = 'mistrial'; this.say('JUDGE HOWARD', 'Mistrial. We will try this again.'); return c; }
    if (ruling === 'NOT GUILTY') { c.sentence = { kind: 'dismiss' }; return this.carryOut(c); }
    const kind = o.sentence || 'jail', days = o.days ?? (kind === 'prison' ? 90 : kind === 'jail' ? 7 : kind === 'probation' ? 30 : 0); c.sentence = { kind, days, fine: o.fine || 0, method: o.method }; c.stage = 'sentenced'; this.say('JUDGE HOWARD', `${c.name}, the sentence of this court is ${SENTENCES[kind].label}${days ? ', ' + days + ' days' : ''}${o.fine ? ', ' + o.fine + ' credits' : ''}. So ordered.`); return this.carryOut(c); }
  /** The sentence is carried out: moved, fined, released, banished or put on probation. */
  carryOut(c) {
    const J = this.w.justice, p = J.people.find((x) => x.id === c.pid); const s = c.sentence; c.stage = 'closed'; c.closedDay = this.w.day; if (!p) return c;
    if (s.kind === 'dismiss') { J.release(p.id, 'case dismissed'); this.say('BAILIFF', `${p.name} is free to go.`); }
    else if (s.kind === 'execute') { this.w.rooms.schedule(c, s.method || 'guillotine'); }
    else if (s.kind === 'time') J.release(p.id, 'time served');
    else if (s.kind === 'fine') { J.release(p.id, `fined ${s.fine} credits`); }
    else if (s.kind === 'probation') { J.release(p.id, `probation ${s.days} days`); p.probationDays = s.days; this.w.remember('probation', { type: 'record', text: `${p.name} is on probation for ${s.days} days.`, about: 'court' }); }
    else if (s.kind === 'banish') { J.release(p.id, 'banished to the surface'); this.w.note(`${p.name} was escorted up the service lift and banished.`); }
    else { J.sentence(p.id, s.days); if (s.kind === 'prison' && p.facility !== 'prison') { const cell = J.free('prison'); if (cell) { p.facility = 'prison'; p.cell = cell; p.cam = 'PRISON-' + String.fromCharCode(64 + Math.ceil(cell / 8)); } } else if (s.kind === 'jail' && p.facility === 'prison') { const cell = J.free('jail'); if (cell) { p.facility = 'jail'; p.cell = cell; p.cam = 'JAIL-' + String.fromCharCode(64 + Math.ceil(cell / 6)); } } }
    this.say('COURT CLERK', `${c.id} closed: ${SENTENCES[s.kind].label}.`); this.w.remember('courtclerk', { type: 'record', text: `${c.id} closed: ${SENTENCES[s.kind].label} for ${c.name}.`, about: 'court' }); this.cases.push(c); this.docket = this.docket.filter((x) => x.id !== c.id); return c;
  }
  /** One call: the whole day in court for a case. */
  hear(personId, o = {}) { let c = this.docket.find((x) => x.pid === personId) || this.file(personId); if (!c) return null; this.trial(c); return this.rule(c, o); }
  bench() { return { open: this.w.hour >= 8 && this.w.hour < 18, staff: COURT_STAFF.map((id) => ({ id, name: this.w.agents[id].name, role: this.w.agents[id].role, here: this.w.agents[id].place === 'court' })), docket: this.docket.map((c) => ({ id: c.id, name: c.name, charge: c.charge, stage: c.stage })), decided: this.cases.length }; }
}

/* ------------------------------------------------------------------ the Execution Rooms (fiction; stylised, no gore; the condemned is a mannequin on screen) */
export const DISPATCH = {
  guillotine: { name: 'THE GUILLOTINE ROOM', blurb: 'Oak frame, iron counterweight, a blade that falls on gravity alone. The old way.', gravity: 24, ceremony: 'blade' },
  trapdoor: { name: 'THE GALLOWS HALL', blurb: 'A plank floor, a lever, and a drop the crowd can hear.', ceremony: 'drop' },
  ice: { name: 'THE ICE CHAMBER', blurb: 'Sealed frost room on level six. Quiet, slow, and cold enough to fog the glass.', ceremony: 'cold' },
  falls: { name: 'THE PLUNGE', blurb: 'A ledge over the Falls on level seven. The river carries the sentence away.', ceremony: 'plunge' },
  bull: { name: 'THE TOWER ROOM · BRAZEN BULL', blurb: 'A bronze bull with a side hatch, a fire bed and a curl of smoke from its nostrils. The hatch closes; the hour is called off screen.', ceremony: 'bull' },
  pit: { name: 'THE LEDGER PIT', blurb: 'A shaft below the vault; the name is struck from the ledger and the floor opens.', ceremony: 'pit' },
};
export class ExecutionRooms {
  constructor(world) { this.w = world; this.queue = []; this.done = []; this.stays = 0; }
  /** Only a closed GUILTY case with a capital sentence may be scheduled, and only by the judge (Howard). Gives a last appeal window. */
  schedule(c, method = 'guillotine') {
    if (!DISPATCH[method]) return null; const p = this.w.justice.people.find((x) => x.id === c.pid); if (!p || p.status !== 'held') return null;
    const order = { id: 'X' + (this.queue.length + this.done.length + 1), caseId: c.id, pid: c.pid, name: c.name, method, room: DISPATCH[method].name, day: this.w.day, appeal: true, stage: 'scheduled' };
    p.status = 'condemned'; this.queue.push(order); this.w.court.say('JUDGE HOWARD', `${c.name}: the sentence is execution by ${DISPATCH[method].name}. The Chaplain will attend. The last appeal stands until the Warden calls the hour.`); this.w.remember('chaplain', { type: 'record', text: `I will sit with ${c.name} before the hour.`, about: 'jail' }); this.w.remember('warden', { type: 'record', text: `${c.name} is on the schedule for ${DISPATCH[method].name}.`, about: 'prison' }); return order;
  }
  /** The last appeal: the Mayor-Judge may grant clemency (back to prison, life term) or let it stand. */
  appeal(order, clemency) { if (!order || order.stage !== 'scheduled') return order; order.appeal = false; if (clemency) { order.stage = 'commuted'; const p = this.w.justice.people.find((x) => x.id === order.pid); if (p) { p.status = 'held'; p.facility = 'prison'; p.daysLeft = 3650; p.sentenced = 3650; } this.queue = this.queue.filter((o) => o !== order); this.done.push(order); this.w.court.say('JUDGE HOWARD', `Clemency for ${order.name}. The sentence is commuted to the prison.`); } return order; }
  /** The Warden calls the hour: witnesses are present, the dispatch is carried out, the record is closed. */
  carryOut(order) {
    if (!order || order.stage !== 'scheduled') return null; const p = this.w.justice.people.find((x) => x.id === order.pid); order.stage = 'carried out'; order.doneDay = this.w.day; order.doneAt = this.w.clock;
    if (p) { p.status = 'executed'; p.executedDay = this.w.day; }
    const room = DISPATCH[order.method]; this.w.witness('prison', { type: 'law', text: `I stood witness in ${room.name} for ${order.name}.`, about: 'jail', w: 1.2 }); this.w.court.say('WARDEN', `The hour is called. ${order.name} has been dispatched in ${room.name}.`); this.w.court.say('COURT CLERK', `Order ${order.id} carried out and entered in the minutes.`);
    this.w.note(`${order.name}: sentence carried out (${room.name}).`); this.queue = this.queue.filter((o) => o !== order); this.done.push(order); return order;
  }
  board() { return { rooms: Object.entries(DISPATCH).map(([id, r]) => ({ id, name: r.name, blurb: r.blurb })), queue: this.queue.slice(), done: this.done.slice() }; }
}


/* ------------------------------------------------------------------ dungeon traps (pure; the 3D page reads their state to move the meshes) */
export class PendulumTrap {
  constructor(o = {}) { this.maxAngle = o.maxAngle ?? Math.PI / 3; this.speed = o.speed ?? 2.5; this.damage = o.damage ?? 35; this.reach = o.reach ?? 1.6; this.cooldown = 0; this.angle = 0; }
  /** Blade lateral position at its low point. */
  get bladeX() { return Math.sin(this.angle) * this.reach; }
  update(dt, t, player, onHit) {
    this.angle = Math.sin(t * this.speed) * this.maxAngle; if (this.cooldown > 0) { this.cooldown -= dt; return; }
    // the blade sweeps at head and chest height: a crouch or a crawl passes under it
    if (player.pose === 'stand' && Math.abs(player.x - this.bladeX) < 0.45 && Math.abs(Math.cos(this.angle)) > 0.2) { this.cooldown = 1; onHit(this.damage, Math.cos(this.angle) >= 0 ? 1 : -1); }
  }
}
export class SpikeTrap {
  constructor(o = {}) { this.s0 = o.s0 ?? 10; this.s1 = o.s1 ?? 16; this.x0 = o.x0 ?? -0.6; this.x1 = o.x1 ?? 0.6; this.state = 'IDLE'; this.timer = 0; this.rise = 0; this.damage = o.damage ?? 50; }
  inZone(pl) { return pl.s >= this.s0 && pl.s <= this.s1 && pl.x >= this.x0 && pl.x <= this.x1; }
  update(dt, pl, onDamage, onTelegraph) {
    if (this.state === 'IDLE') { if (this.inZone(pl)) { this.state = 'ARMED'; this.timer = 0.4; if (onTelegraph) onTelegraph(); } }
    else if (this.state === 'ARMED') { this.timer -= dt; if (this.timer <= 0) { this.state = 'TRIGGERED'; this.timer = 1.5; this.rise = 1.2; if (this.inZone(pl)) onDamage(this.damage); } }
    else if (this.state === 'TRIGGERED') { this.timer -= dt; if (this.timer <= 0) this.state = 'RETRACTING'; }
    else if (this.state === 'RETRACTING') { this.rise += (0 - this.rise) * Math.min(1, dt * 5); if (this.rise < 0.02) { this.rise = 0; this.state = 'IDLE'; } }
  }
}
export class PitTrap {
  constructor(o = {}) { this.s0 = o.s0 ?? 12; this.s1 = o.s1 ?? 16; this.halfW = o.halfW ?? 1; this.damage = o.damage ?? 40; this.resetDelay = o.resetDelay ?? 4; this.triggered = false; this.timer = 0; this.fell = false; }
  inZone(pl) { return pl.s >= this.s0 && pl.s <= this.s1 && Math.abs(pl.x) <= this.halfW; }
  /** Hidden until the player searches with the red lamp (or the wolf sense); the flaps drop under whoever steps on it, then reset. */
  update(dt, pl, onFall) {
    if (!this.triggered && this.inZone(pl)) { this.triggered = true; this.timer = this.resetDelay; this.fell = true; onFall(this.damage); }
    else if (this.triggered) { this.timer -= dt; if (this.timer <= 0) this.triggered = false; }
  }
}
export class NetSnareTrap {
  constructor(o = {}) { this.s0 = o.s0 ?? 12; this.s1 = o.s1 ?? 15; this.halfW = o.halfW ?? 0.9; this.triggered = false; this.progress = 0; this.done = false; this.alarm = o.alarm ?? 3; }
  inZone(pl) { return pl.s >= this.s0 && pl.s <= this.s1 && Math.abs(pl.x) <= this.halfW; }
  /** The sapling snaps upright and hoists the player in the net; 4 claw slashes (0.25 each) cut the tether. Raises an alarm for the Marshal's patrol. */
  update(dt, pl, onCaught) { if (!this.triggered && !this.done && this.inZone(pl)) { this.triggered = true; this.progress = 0; onCaught(this.alarm); } }
  slash(amount = 0.25) { if (!this.triggered) return false; this.progress += amount; if (this.progress >= 1) { this.triggered = false; this.done = true; return true; } return false; }
}
export class LaserGrid {
  constructor(o = {}) { this.s0 = o.s0 ?? 12; this.s1 = o.s1 ?? 15; this.base = [0.45, 1.15, 1.85]; this.speed = o.speed ?? 2; this.amp = o.amp ?? 0.25; this.time = 0; this.active = true; this.empT = 0; this.alarm = 0; this.trips = 0; }
  beamY(i) { return this.base[i] + Math.sin(this.time * this.speed + i * 1.4) * this.amp; }
  top(pose) { return pose === 'crawl' ? 0.5 : pose === 'crouch' ? 1.1 : 1.8; }
  emp(duration = 5) { this.active = false; this.empT = duration; }
  /** A beam trips the grid if it sits below the top of the player's body. The grid sounds an alarm (no damage); a cloak or an EMP walks you through. */
  update(dt, pl, cloaked, onTrip) {
    this.time += dt; if (!this.active) { this.empT -= dt; if (this.empT <= 0) this.active = true; } if (this.alarm > 0) this.alarm -= dt;
    if (!this.active || cloaked || this.alarm > 0 || pl.s < this.s0 || pl.s > this.s1) return;
    const t = this.top(pl.pose); for (let i = 0; i < 3; i++) if (this.beamY(i) <= t) { this.alarm = 4; this.trips++; onTrip(3); return; }
  }
}
export class GadgetBelt {
  constructor() { this.gadgets = [{ id: 'emp', name: 'EMP Pulse', cooldown: 8, timer: 0 }, { id: 'cloak', name: 'Cloaking Coat', cooldown: 10, timer: 0, duration: 4.5 }, { id: 'lure', name: 'Sonic Lure', cooldown: 6, timer: 0 }, { id: 'grapple', name: 'Grapple Watch', cooldown: 5, timer: 0 }]; this.selected = 0; this.cloakT = 0; }
  get cloaked() { return this.cloakT > 0; }
  get(id) { return this.gadgets.find((g) => g.id === id); }
  ready(id) { return this.get(id).timer <= 0; }
  select(i) { this.selected = ((i % 4) + 4) % 4; }
  activate(id = this.gadgets[this.selected].id) { const g = this.get(id); if (!g || g.timer > 0) return false; g.timer = g.cooldown; if (id === 'cloak') this.cloakT = g.duration; return true; }
  update(dt) { for (const g of this.gadgets) if (g.timer > 0) g.timer = Math.max(0, g.timer - dt); if (this.cloakT > 0) this.cloakT -= dt; }
}
export class IceSheetTrap {
  constructor(o = {}) { this.s0 = o.s0 ?? 10; this.s1 = o.s1 ?? 15; this.status = 'intact'; this.stress = 0; this.threshold = o.threshold ?? 1.6; this.refreeze = 0; this.refreezeDelay = o.refreezeDelay ?? 6; }
  get stressRatio() { return Math.min(1, this.stress / this.threshold); }
  onSheet(pl) { return pl.grounded !== false && pl.s >= this.s0 && pl.s <= this.s1; }
  /** Weight starts the cracking; stay past the grace window and the sheet gives way, dropping the player into the water. It refreezes later. */
  update(dt, pl, onFall) {
    const on = this.onSheet(pl);
    if (this.status === 'intact' && on) this.status = 'cracking';
    if (this.status === 'cracking') { this.stress += dt; if (this.stress >= this.threshold) { this.status = 'broken'; this.refreeze = this.refreezeDelay; if (on) { this.dropped = true; onFall(); } } }
    else if (this.status === 'broken') { if (on && !this.dropped) { this.dropped = true; onFall(); } this.refreeze -= dt; if (this.refreeze <= 0) { this.status = 'intact'; this.stress = 0; this.dropped = false; } }
  }
}
export class StalactiteHazard {
  constructor(o = {}) { this.s = o.s ?? 10; this.x = o.x ?? 0; this.radius = o.radius ?? 6; this.state = 'idle'; this.timer = 0; this.v = 0; this.y = 1; this.damage = o.damage ?? 30; this.fallTime = 0; }
  /** Tremor (0.85 s warning ring) when the player is within 6 m, then it falls with gravity, shatters on the floor, and regrows after 5 s. */
  update(dt, pl, onHit) {
    const dist = Math.hypot(pl.s - this.s, pl.x - this.x);
    if (this.state === 'idle' && dist < this.radius) { this.state = 'shaking'; this.timer = 0.85; }
    else if (this.state === 'shaking') { this.timer -= dt; if (this.timer <= 0) { this.state = 'falling'; this.v = 0; this.y = 1; } }
    else if (this.state === 'falling') { this.v += 24 * dt; this.y -= (this.v * dt) / 3.4; if (this.y <= 0) { this.state = 'shattered'; this.timer = 5; if (Math.abs(pl.s - this.s) < 1.2 && Math.abs(pl.x - this.x) < 0.7) onHit(this.damage); } }
    else if (this.state === 'shattered') { this.timer -= dt; if (this.timer <= 0) { this.state = 'idle'; this.y = 1; } }
  }
}
export class BatSwarm {
  constructor(o = {}) { this.s = o.s ?? 15; this.radius = o.radius ?? 5.5; this.mode = 'roosting'; this.timer = 0; this.duration = o.duration ?? 3.5; this.disoriented = false; this.shake = 0; }
  startle() { if (this.mode === 'roosting') { this.mode = 'swarming'; this.timer = this.duration; this.disoriented = true; return true; } return false; }
  /** Walking close wakes the roost; a crouch, a red lamp or a cloak passes quietly. A loud gadget (Sonic Lure) or a howl wakes it anywhere. Swarming inverts steering and shakes the view. */
  update(dt, pl, quiet) {
    if (this.mode === 'roosting' && !quiet && Math.abs(pl.s - this.s) < this.radius) this.startle();
    if (this.mode === 'swarming') { this.timer -= dt; this.shake = Math.min(1, this.timer / 1) * 0.18; if (this.timer <= 0) { this.mode = 'scattering'; this.disoriented = false; this.shake = 0; this.timer = 3; } }
    else if (this.mode === 'scattering') { this.timer -= dt; if (this.timer <= 0) this.mode = 'gone'; }
  }
}
/** Cave eels in the sump: patrol a figure-eight, shock within 1.6 m (stun 1.1 s, knocks 18 oxygen out of you), 3 s between discharges. */
export class CaveEel {
  constructor(o = {}) { this.cs = o.s ?? 20; this.cx = o.x ?? 0; this.phase = o.phase ?? 0; this.t = 0; this.cool = 0; this.s = this.cs; this.x = this.cx; }
  update(dt, pl, onShock) { this.t += dt; if (this.cool > 0) this.cool -= dt; const a = this.t * 1.4 + this.phase; this.s = this.cs + Math.cos(a) * 1.8; this.x = this.cx + Math.sin(a) * 1.2; if (this.cool <= 0 && Math.hypot(pl.s - this.s, pl.x - this.x) < 1.6) { this.cool = 3; onShock(); } }
}
export class RestraintTrap {
  constructor(maxTension = 100) { this.isCaptured = false; this.tension = 0; this.maxTension = maxTension; this.escapeProgress = 0; }
  capturePlayer() { this.isCaptured = true; this.tension = 0; this.escapeProgress = 0; }
  applyStruggleInput(strength = 12) { if (!this.isCaptured) return; this.escapeProgress += strength; }
  update(dt, onTickDamage, onBreakFree) {
    if (!this.isCaptured) return; this.tension += dt * 15; this.escapeProgress = Math.max(0, this.escapeProgress - dt * 10);
    if (this.tension >= this.maxTension) { this.tension = 0; onTickDamage(20); }
    if (this.escapeProgress >= 100) { this.isCaptured = false; this.escapeProgress = 0; onBreakFree(); }
  }
}

/* ------------------------------------------------------------------ THE LEDGER RUN: caving rules */
export const SEG = {
  walk: { L: 40, label: 'OPEN PASSAGE' }, crawl: { L: 30, label: 'THE CRAWL (hold Z)' }, squeeze: { L: 14, label: 'THE SQUEEZE (hold Z)' }, mud: { L: 34, label: 'MUD' }, wade: { L: 36, label: 'COLD WATER' },
  drip: { L: 40, label: 'DRIPPING GALLERY' }, stalag: { L: 42, label: 'STALACTITES (crouch with C)' }, bats: { L: 40, label: 'BAT ROOST (red light: R)' }, spiders: { L: 36, label: 'SPIDER CAVE' },
  fleas: { L: 36, label: 'SAND FLEAS' }, shaft: { L: 0, label: 'THE SHAFT (K kick rope, J drill rope)' }, ice: { L: 40, label: 'ICE ROOM' }, falls: { L: 32, label: 'THE FALLS' }, vault: { L: 26, label: 'THE LEDGER VAULT' }, lift: { L: 18, label: 'SERVICE LIFT TUNNEL' }, pendulum: { L: 36, label: 'THE SWINGING BLADE (crouch under it: C)' }, spikes: { L: 34, label: 'PRESSURE PLATES (step aside: A/D)' }, pitfall: { L: 34, label: 'THE COVERED PIT (red lamp reveals it; step aside)' }, netsnare: { L: 32, label: 'THE NET SNARE (step aside; slash free with SPACE x4)' }, lasers: { L: 30, label: 'THE LASER GRID (crawl the gap, EMP: X, cloak: V)' }, thinice: { L: 36, label: 'THIN ICE (sprint across: SHIFT)' }, rockfall: { L: 38, label: 'FALLING STALACTITES (watch the dust ring; dash aside)' }, sump: { L: 40, label: 'THE FLOODED SUMP (hold your breath: swim through before the air runs out)' }, snare: { L: 24, label: 'THE MARSHAL\u2019S SNARE (mash SPACE to break free)' },
};
export function buildCave(seed = 1) {
  const r = mulberry(seed), pick = (a) => a[Math.floor(r() * a.length)], out = [];
  const pool = ['sump', 'rockfall', 'thinice', 'netsnare', 'pitfall', 'pendulum', 'spikes', 'walk', 'drip', 'stalag', 'wade', 'bats', 'spiders', 'fleas', 'mud', 'crawl', 'squeeze', 'ice', 'falls'];
  out.push({ kind: 'walk' }); out.push({ kind: 'drip' }); let last = '';
  for (let d = 0; d < 3; d++) { for (let i = 0; i < 3; i++) { let k = pick(pool); while (k === last) k = pick(pool); out.push({ kind: k }); last = k; } out.push({ kind: 'shaft', depth: 18 + Math.floor(r() * 16) }); }
  out.push({ kind: 'ice' }); out.push({ kind: 'falls' }); out.push({ kind: 'mud' }); out.push({ kind: 'crawl' }); out.push({ kind: 'lasers' }); out.push({ kind: 'snare' }); out.push({ kind: 'vault' }); out.push({ kind: 'lift' }); out.push({ kind: 'shaft', depth: 22, up: true }); out.push({ kind: 'walk', exit: true });
  return out.map((s, i) => ({ ...SEG[s.kind], ...s, i, L: s.kind === 'shaft' ? 0 : SEG[s.kind].L + Math.floor(r() * 8) }));
}
export class Expedition {
  constructor({ seed = 1, rng = null } = {}) {
    this.rng = rng || mulberry(seed + 77); this.cave = buildCave(seed); this.i = 0; this.s = 0; this.x = 0; this.depth = 0; this.pose = 'stand'; this.lamp = 'white'; this.t = 0;
    this.hp = 100; this.stamina = 100; this.battery = 100; this.sick = 0; this.cold = 0; this.noise = 0; this.items = { medkit: 2, battery: 1, repel: 1 }; this.repel = 0; this.ledger = false; this.over = false; this.won = false; this.why = ''; this.rope = null; this.ropeY = 0; this.stun = 0; this.events = []; this.steal = 0; this.caught = false; this.bites = 0; this.pend = new PendulumTrap(); this.spk = new SpikeTrap({ s0: 12, s1: 18 }); this.snareT = new RestraintTrap(); this.snared = false; this.pit = new PitTrap({ s0: 12, s1: 17 }); this.bat = null; this.net = new NetSnareTrap({ s0: 12, s1: 16 }); this.grid = new LaserGrid({ s0: 12, s1: 16 }); this.oxygen = 100; this.belt = new GadgetBelt(); this.sheet = new IceSheetTrap({ s0: 10, s1: 15 }); this.lureT = 0; this.wedged = 0;
  }
  get seg() { return this.cave[this.i]; }
  emit(type, text) { this.events.push({ type, text, t: this.t }); }
  end(won, why) { if (this.over) return; this.over = true; this.won = won; this.why = why; this.emit(won ? 'win' : 'fail', why); }
  /** Spy gadgets (cooldowns, not consumables): emp, cloak, lure, grapple. */
  gadget(id) {
    if (this.over || !this.belt.activate(id)) return false;
    if (id === 'emp') this.grid.emp(5); else if (id === 'lure') { this.noise = Math.max(0, this.noise - 3); this.lureT = 8; if (this.bat) this.bat.startle(); }
    else if (id === 'grapple') { this.s = Math.min(this.seg.L, this.s + 6); this.stamina = clamp(this.stamina - 10, 0, 100); }
    this.emit('gadget', id); return true;
  }
  use(item) { if (this.over || !this.items[item]) return false; if (item === 'medkit') { this.sick = clamp(this.sick - 40, 0, 100); this.hp = clamp(this.hp + 15, 0, 100); } else if (item === 'battery') this.battery = clamp(this.battery + 60, 0, 100); else this.repel = 90; this.items[item]--; this.emit('item', item); return true; }
  bite(src, amount) { const prot = this.repel > 0 ? 0.3 : 1; if (this.rng() < prot) { this.sick = clamp(this.sick + amount, 0, 100); this.bites++; this.emit('bite', src); } }
  /** input: { fwd:-1..1, side:-1..1, pose:'stand'|'crouch'|'crawl', lamp:'white'|'red'|'off', sprint, act, rope:'kick'|'drill'|null } */
  update(dt, input = {}) {
    if (this.over) return; this.t += dt; this.events.length = 0; const seg = this.seg, k = seg.kind; this.pose = input.pose || 'stand'; if (this.seg.kind === 'crawl' || this.seg.kind === 'squeeze') this.pose = 'crawl'; this.forcedCrawl = this.pose === 'crawl' && (input.pose || 'stand') !== 'crawl'; this.lamp = input.lamp || 'white'; if (this.bat && this.bat.disoriented) input = { ...input, side: -(input.side || 0) }; if (this.repel > 0) this.repel -= dt; if (this.lureT > 0) this.lureT -= dt; this.belt.update(dt); if (this.stun > 0) { this.stun -= dt; return; }
    // battery: lamp and cold
    const drain = (this.lamp === 'white' ? 0.06 : this.lamp === 'red' ? 0.025 : 0.004) * (k === 'ice' ? 2.2 : 1) * (this.cold > 60 ? 1.4 : 1); this.battery = clamp(this.battery - drain * dt * 10 / 10, 0, 100);
    this.noise = Math.max(0, this.noise - dt * 0.4);
    if (this.battery <= 0) { this.dark = (this.dark || 0) + dt; if (this.dark > 45) return this.end(false, 'The lamp died and nobody came. You are stuck 6 feet below 6 feet.'); } else this.dark = 0;
    // sickness / cold effects
    if (this.sick >= 100) return this.end(false, 'The fever took your legs. You are stuck 6 feet below 6 feet.');
    if (this.hp <= 0) return this.end(false, 'The cave won. You are stuck 6 feet below 6 feet.');
    const feverSlow = this.sick > 60 ? 0.7 : this.sick > 30 ? 0.9 : 1, coldSlow = this.cold > 70 ? 0.75 : 1;
    if (k === 'shaft') return this.shaft(dt, seg, input);
    this.underwater = k === 'sump' && this.s >= 8 && this.s <= 30;
    if (k === 'sump') { if (!this.eels) this.eels = [new CaveEel({ s: 20, x: 0.3, phase: 0 }), new CaveEel({ s: 26, x: -0.4, phase: Math.PI })]; if (this.eelStun > 0) this.eelStun -= dt; if (this.underwater) for (const el of this.eels) el.update(dt, { s: this.s, x: this.x }, () => { this.oxygen = clamp(this.oxygen - 10, 0, 100); this.eelStun = 1; this.emit('shock', 'An eel discharges. Your arms lock up.'); }); } else { this.eels = null; this.eelStun = 0; }
    if (this.underwater) { this.oxygen = clamp(this.oxygen - 14 * dt, 0, 100); this.battery = clamp(this.battery - dt * 0.4, 0, 100); this.cold = clamp(this.cold + dt * 2, 0, 100); if (this.oxygen <= 0) { this.hp -= 20 * dt; if (this.rng() < dt) this.emit('drown', 'Your lungs burn.'); } } else this.oxygen = clamp(this.oxygen + 30 * dt, 0, 100);
    let speed = 2.6 * feverSlow * coldSlow, regen = 6;
    if (this.pose === 'crouch') speed = 1.7 * feverSlow; if (this.pose === 'crawl') speed = 0.9 * feverSlow; if (input.sprint && this.pose === 'stand' && this.stamina > 5) { speed *= 1.7; regen = -10; this.noise += dt * 0.6; }
    if (this.lamp === 'off') speed *= 0.6; else if (this.lamp === 'red') speed *= 0.85;
    const tight = k === 'crawl' || k === 'squeeze'; if (tight) speed = Math.min(speed, 0.9 * feverSlow);
    if (k === 'mud') { speed *= 0.5; regen = -4; } if (k === 'ice') { speed *= 0.9; this.cold = clamp(this.cold + dt * 3, 0, 100); } else if (k === 'wade') { speed *= 0.7; this.cold = clamp(this.cold + dt * 1.6, 0, 100); } else if (k === 'falls') { this.cold = clamp(this.cold + dt * 1, 0, 100); this.noise += dt * 1.2; } else this.cold = clamp(this.cold - dt * 1.2, 0, 100);
    if (k === 'squeeze') { regen = -9; if (this.stamina <= 0) { this.wedged = 3; } } if (this.wedged > 0) { this.wedged -= dt; speed = 0; regen = 8; }
    this.stamina = clamp(this.stamina + regen * dt * (input.fwd ? 0.6 : 1), 0, 100); if (this.stamina <= 0) speed *= 0.4;
    let push = 0; if (this.underwater) { const swimming = input.sprint && this.stamina > 5; speed = (this.eelStun > 0 ? 0.8 : swimming ? 8 : 4.2) * feverSlow; if (swimming) this.stamina = clamp(this.stamina - 10 * dt, 0, 100); if (this.s >= 12 && this.s <= 18 && !(this.eelStun > 0)) push = 4; }
    const v = (input.fwd || 0) * speed - push; this.s = clamp(this.s + v * dt, 0, seg.L); this.x = clamp(this.x + (input.side || 0) * speed * 0.6 * dt, -1.5, 1.5);
    if (Math.abs(v) > 0.05) this.noise += dt * 0.15;
    // traps
    if (k === 'pendulum') this.pend.update(dt, this.t, { x: this.x, pose: this.pose }, (d, dir) => { this.hp -= d; this.x = clamp(this.x + dir * 0.8, -1.5, 1.5); this.stun = 0.7; this.emit('blade', 'The blade clips you.'); });
    if (k === 'spikes') this.spk.update(dt, { s: this.s, x: this.x }, (d) => { this.hp -= d; this.stun = 1; this.emit('spikes', 'Spikes punch up through the floor.'); }, () => this.emit('click', 'Click.'));
    else if (this.spk.state !== 'IDLE') { this.spk.state = 'IDLE'; this.spk.rise = 0; }
    if (k === 'pitfall') { this.pitSeen = this.lamp === 'red' || this.pitSeen; this.pit.update(dt, { s: this.s, x: this.x }, (d) => { this.hp -= d; this.stamina = clamp(this.stamina - 25, 0, 100); this.stun = 1.5; this.emit('pit', 'The cover gives way. You drop into the stakes and climb out.'); }); } else this.pitSeen = false;
    if (k === 'rockfall') { if (!this.rocks) this.rocks = [0, 1, 2].map((n) => new StalactiteHazard({ s: 10 + n * 10, x: (this.rng() - 0.5) * 2.4 })); for (const r of this.rocks) r.update(dt, { s: this.s, x: this.x }, (d) => { this.hp -= d; this.stun = 1; this.emit('rock', 'A stalactite lands on you.'); }); } else this.rocks = null;
    if (k === 'thinice') { this.cold = clamp(this.cold + dt * 1.2, 0, 100); this.sheet.update(dt, { s: this.s, grounded: true }, () => { this.cold = clamp(this.cold + 45, 0, 100); this.stamina = clamp(this.stamina - 15, 0, 100); this.hp -= 5; this.stun = 0.8; this.emit('ice', 'The ice gives way. Freezing water.'); }); }
    else if (this.sheet.status !== 'intact') { this.sheet.status = 'intact'; this.sheet.stress = 0; this.sheet.dropped = false; }
    if (k === 'lasers') this.grid.update(dt, { s: this.s, pose: this.pose }, this.belt.cloaked, (a) => { this.noise += a; this.emit('alarm', 'The grid shrieks. Somewhere a door opens.'); }); else this.grid.time += dt;
    if (k === 'netsnare') {
      if (this.net.triggered) { if (input.slash) { if (this.net.slash(0.25 * input.slash)) this.emit('free', 'You cut the tether and drop.'); } this.noise += dt * 0.5; return; }
      this.net.update(dt, { s: this.s, x: this.x }, (a) => { this.noise += a; this.emit('hoist', 'The sapling snaps up and hoists you in the net.'); }); if (this.net.triggered) return;
    } else if (this.net.triggered) { this.net.triggered = false; }
    if (k === 'snare') { if (!this.snared && this.s > 10 && !this.snareT.isCaptured && !this.snareDone) { this.snareT.capturePlayer(); this.snared = true; this.emit('snare', 'The iron snare snaps shut.'); } }
    if (this.snareT.isCaptured) { if (input.struggle) this.snareT.applyStruggleInput(input.struggle); this.snareT.update(dt, (d) => { this.hp -= d; this.emit('tension', 'The cage squeezes.'); }, () => { this.snareDone = true; this.emit('free', 'You break free.'); }); return; }
    // hazards
    if (k === 'stalag' && this.pose === 'stand' && Math.abs(v) > 0.05 && this.rng() < dt * 0.35) { this.hp -= 9; this.stun = 0.8; this.emit('bonk', 'You hit your head on a stalactite.'); }
    if (k === 'drip' && input.sprint && this.rng() < dt * 0.3) { this.hp -= 6; this.stun = 0.6; this.emit('slip', 'You slipped on wet flowstone.'); }
    if (k === 'bats') { if (!this.bat) this.bat = new BatSwarm({ s: 15 }); const before = this.bat.mode; this.bat.update(dt, { s: this.s }, this.pose !== 'stand' || this.lamp === 'red' || this.belt.cloaked); if (before === 'roosting' && this.bat.mode === 'swarming') { this.emit('bats', 'The bats boil off the ceiling and swirl round your head.'); this.noise += 0.5; } } else this.bat = null;
    if (k === 'spiders' && (this.pose === 'crawl' || this.rng() < 0.4) && Math.abs(v) > 0.05 && this.rng() < dt * 0.25) this.bite('spider', 16);
    if (k === 'fleas' && this.rng() < dt * (Math.abs(v) > 1.8 ? 0.05 : 0.35)) this.bite('sand flea', 6);
    if (k === 'mud' && this.rng() < dt * 0.05) this.bite('mud fly', 4);
    if (this.sick > 0) this.sick = clamp(this.sick + dt * (this.sick > 30 ? 0.35 : 0.1), 0, 100);
    if (k === 'vault') this.vault(dt, input);
    if (this.s >= seg.L && v > 0 && k !== 'vault') this.next(); else if (k === 'vault' && this.ledger && this.s >= seg.L - 0.5) this.next();
    if (this.battery <= 0 && this.lamp !== 'off' && this.rng() < dt * 0.02) this.emit('dark', 'The headlamp is dead. Use a spare (B) or feel your way.');
  }
  next() { if (this.i >= this.cave.length - 1) return this.end(true, 'You came up through the service lift with the ledger. Howard is waiting at the top, smiling, because he planned it.'); this.i++; this.s = 0; this.x = 0; this.emit('segment', this.seg.label); }
  shaft(dt, seg, input) {
    const up = !!seg.up, d = seg.depth;
    if (!this.rope) { if (input.rope === 'kick' || input.rope === 'drill') { if (input.rope === 'drill' && this.battery < 8) { this.emit('nobattery', 'The drill will not spin. The battery is too low. Kick rope instead (K).'); return; } this.rope = input.rope; this.ropeY = 0; this.emit('rope', this.rope); } return; }
    let sp = this.rope === 'drill' ? 4.6 : 1.5; if (up) sp *= 0.7; if (this.rope === 'drill') { this.battery = clamp(this.battery - dt * (up ? 1.9 : 1.2) * 5.6 / 4.6, 0, 100); if (this.battery <= 0) { this.rope = 'kick'; this.emit('nobattery', 'The drill battery died on the rope. Kick the rest by hand.'); } }
    else { this.stamina = clamp(this.stamina - dt * (up ? 7 : 4.2), 0, 100); if (this.stamina <= 0) { sp *= 0.25; this.hp -= dt * 1.5; if (this.battery <= 0 && this.hp < 10) return this.end(false, 'No battery, no strength, nothing left on the rope. You are stuck 6 feet below 6 feet.'); } }
    this.ropeY += sp * dt * (1 / 1); if (!up) this.depth += sp * dt; this.noise += dt * 0.1; if (this.ropeY >= d) { this.rope = null; this.next(); }
  }
  vault(dt, input) {
    const stealing = input.act && !this.ledger && this.s > 16; this.steal = stealing ? this.steal + dt : Math.max(0, this.steal - dt);
    if (this.steal >= 2.2 && !this.ledger) { this.ledger = true; this.emit('ledger', 'You have the ledger.'); }
    // the Marshal's patrol: loud and bright gets you booked
    if (this.s > 12 && !this.ledger && this.lureT <= 0 && !this.belt.cloaked && (this.noise > 3 || (this.lamp === 'white' && this.noise > 1.8)) && this.rng() < dt * 0.4) { this.caught = true; this.end(false, 'The City Marshal found you in the vault. You were booked for theft of city records.'); }
  }
}
