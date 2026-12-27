import {isMunicipalHeld} from './kc-municipal-justice.js';
import {onDuty,KC_POPULATION} from './kc-living-core.js';
/**
 * Citizen Mind and the housing market for the 50,000.
 *
 * Any resident can sell their house (or end their lease) and move, with their household, to any block on the Kansas
 * City map. Money here is play money inside the game: it is never real, never paid out, and never redeemable.
 * Every sale and purchase is written to a ledger once by its transaction id, so no one can spend the same money twice.
 *
 * 100 focal citizens (every 500th resident) get a fuller mind:
 *  - they choose bus or walking for the commute by comparing walk time against wait, ride and how much they trust the line;
 *  - a wait past their patience makes them leave the stop, trust that line less, avoid it for two days and walk instead;
 *  - every two game hours they look back at setbacks they have not yet counted and leave five minutes earlier (up to 45);
 *  - promises you make them are kept or broken by what you actually do, and their trust in you moves with it;
 *  - after repeated late days on a long commute, an owner may sell and move closer to work on their own.
 * Every citizen keeps at most 32 events, and only the people in an event know about it. Everything saves and reloads.
 * These are rules a game runs, not minds: no one here is conscious or feels anything.
 */
import { GRID, tileAt, tileSW, onGrid } from './kc-grid.js';
import { POP, PER_TILE, TILES, soul, roll, whereNow, blockOf, birthTileFor, KC_TILES, STL_TILES } from './kc-souls.js';
import { fresh, live, ROUTINES } from './kc-home.js';

export const FOCAL = 500, MAX_EVENTS = 32, VERSION = 1;
export const isFocal = (id) => Number.isInteger(id) && id >= 0 && id < POP && id % FOCAL === 0;
export const focalIds = () => Array.from({ length: Math.ceil(POP / FOCAL) }, (_, i) => i * FOCAL);
const key = (c, r) => c + ',' + r, parse = (k) => k.split(',').map(Number);
/** Their original block, from their number. */
export const birthTile = (id) => birthTileFor(id);
/** About how far apart two map squares are, in km (a square is about 0.44 km tall and 0.43 km wide). */
export const km = (a, b) => { const [c1, r1] = parse(a), [c2, r2] = parse(b); return Math.hypot((c1 - c2) * 0.43, (r1 - r2) * 0.445); };
/** What a house on a map square sells for, in play dollars. Same square, same price, for everyone. */
export const homeValue = (k) => { const [c, r] = parse(k); return Math.round((52000 + roll(c * 977 + r * 131, 3) * 168000) / 500) * 500; };
export const owns = (s) => s.age > 26 && roll(s.id, 60) < 0.46;
/** What they start with in savings: play dollars, from their job and age. */
export const savings = (s) => Math.round((s.job === 'retired' ? 14000 : 3000) + roll(s.id, 61) * 9000 * Math.min(4, s.age / 20)) ;
const PLACES = { hill: tileAt(39.0835, -94.5755), bottoms: tileAt(39.1175, -94.5395), downtown: tileAt(39.0997, -94.5786), plaza: tileAt(39.0410, -94.5930) };
/** Where they work: a map square. Hospital jobs on Hospital Hill, warehouse jobs in the East Bottoms, the rest spread around town. */
export function workTile(s) {
  if(s.id>=KC_POPULATION)return STL_TILES[Math.floor(roll(s.id,62)*Math.min(STL_TILES.length,160))];
  if (/hospital|nurse|health/.test(s.job)) return key(PLACES.hill.c, PLACES.hill.r);
  if (/warehouse/.test(s.job)) return key(PLACES.bottoms.c, PLACES.bottoms.r);
  if (/clerk|mail|security/.test(s.job)) return key(PLACES.downtown.c, PLACES.downtown.r);
  return TILES[Math.floor(roll(s.id, 62) * Math.min(KC_TILES.length, 160))];
}
/** The bus line nearest their block. Lines are named for the main street they run on. */
const LINES = ['Prospect', 'Troost', 'Main', '31st Street', 'Linwood', 'Independence Ave', '39th Street', 'Indiana'];
export const lineOf = (k) => { const [c, r] = parse(k); return (c>800?['Grand','Kingshighway','Delmar','Jefferson','Broadway','Gravois','Natural Bridge','South Grand']:LINES)[Math.abs(c * 3 + Math.floor(r / 4)) % LINES.length]; };
/** How long the bus on a line actually takes to come on a given day, in minutes. Some days are bad. */
export const busWait = (line, day) => { const r = roll(LINES.indexOf(line) * 1013 + day, 70); return Math.round(r < 0.62 ? 4 + r * 10 : r < 0.86 ? 12 + (r - 0.62) * 50 : 26 + (r - 0.86) * 120); };

export class CitizenWorld {
  /** load() → saved JSON or null; store(json) keeps it. Both default to nothing, for tests. */
  constructor(load = () => null, store = () => {}, startMinute = 9 * 60) {
    this.store = store; let d = null; try { d = load(); } catch { d = null; }
    const ok = d && d.v === VERSION;
    this.minute = ok && d.minute >= 0 ? d.minute : startMinute;
    this.moves = ok ? d.moves || {} : {};        // id → { tile, from, day, owned }
    this.cash = ok ? d.cash || {} : {};          // id → play dollars, once it has changed from their savings
    this.applied = new Set(ok ? d.applied || [] : []);
    this.ledger = ok ? d.ledger || [] : [];      // last 200 transactions
    this.events = ok ? d.events || {} : {};      // id → [{ n, day, kind, text, who, used }]
    this.minds = ok ? d.minds || {} : {};        // focal id → mind
    this.trust = ok ? d.trust || {} : {};        // id → 0..1, their trust in you
    this.promises = ok ? d.promises || {} : {};  // id → { due, day, text, made }
    this.homes = ok ? d.homes || {} : {};
    this.cases = ok ? d.cases || [] : [];       // the last 50 small-claims cases        // id → home state, for focal citizens and homes you have visited
    this.n = ok ? d.n || 0 : 0; this.lastReflect = ok ? d.lastReflect ?? this.minute : this.minute; this.log = ok ? d.log || [] : [];
    for (const id of focalIds()) { this.minds[id] ||= this.newMind(id); this.home(id); }
  }
  get day() { return Math.floor(this.minute / 1440) + 1; }
  get hour() { return (this.minute % 1440) / 60; }
  toJSON() { return { v: VERSION, minute: this.minute, moves: this.moves, cash: this.cash, applied: [...this.applied].slice(-2000), ledger: this.ledger, events: this.events, minds: this.minds, trust: this.trust, promises: this.promises, homes: this.homes, cases: this.cases, n: this.n, lastReflect: this.lastReflect, log: this.log }; }
  save() { try { this.store(this.toJSON()); } catch { /* storage full or blocked: keep playing */ } }

  // ——— where people live ———
  tileOf(id) { return this.moves[id]?.tile || birthTile(id); }
  /** Residents who live on a map square now: the ones born there who haven't left, plus everyone who moved in. */
  residents(k) {
    const out = [], range = blockOf(...parse(k));
    if (range) for (let id = range[0]; id < range[1]; id++) if (!this.moves[id] || this.moves[id].tile === k) out.push(id);
    for (const [id, m] of Object.entries(this.moves)) if (m.tile === k && birthTile(+id) !== k) out.push(+id);
    return out;
  }
  ownsHome(id) { const m = this.moves[id]; return m ? m.owned : owns(soul(id)); }
  balance(id) { return this.cash[id] ?? savings(soul(id)); }

  // ——— money: once per transaction id ———
  /** Move play dollars. Refused if this transaction already happened or the payer can't cover it. */
  pay(tx, from, to, amount, what) {
    if (this.applied.has(tx)) return { ok: false, why: 'already done' };
    if (!(amount >= 0) || !Number.isFinite(amount)) return { ok: false, why: 'bad amount' };
    if (from !== null && this.balance(from) < amount) return { ok: false, why: 'not enough saved' };
    if (from !== null) this.cash[from] = this.balance(from) - amount; if (to !== null) this.cash[to] = this.balance(to) + amount;
    this.applied.add(tx); this.ledger.push({ tx, from, to, amount, what, day: this.day }); if (this.ledger.length > 200) this.ledger.shift();
    return { ok: true };
  }

  // ——— memory: bounded, private to the people in it ———
  remember(id, kind, text, who = [id], extra = {}) {
    const ev = { n: ++this.n, day: this.day, minute: this.minute, kind, text: String(text).slice(0, 180), who: [...new Set([id, ...who])], used: false, ...extra };
    for (const p of ev.who) { if (!(p >= 0 && p < POP)) continue; const list = (this.events[p] ||= []); list.push(ev); if (list.length > MAX_EVENTS) list.splice(0, list.length - MAX_EVENTS); }
    const ids = Object.keys(this.events); if (ids.length > 600) for (const k of ids.filter((k) => !isFocal(+k)).slice(0, ids.length - 600)) delete this.events[k];
    return ev;
  }
  eventsOf(id) { return this.events[id] || []; }
  /** Remove every camera memory from this world. */
  forgetCamera() { for (const [k, list] of Object.entries(this.events)) { this.events[k] = list.filter((e) => e.kind !== 'camera'); if (!this.events[k].length) delete this.events[k]; } this.save(); }
  knows(id, ev) { return ev.who.includes(id); }

  // ——— selling and moving ———
  /** What a move would cost them, before they decide. */
  quote(id, to) {
    const from = this.tileOf(id), sell = this.ownsHome(id) ? Math.round(homeValue(from) * 0.94) : 0, price = homeValue(to), funds = this.balance(id) + sell;
    return { from, to, sell, price, buy: funds >= price, deposit: 1800, funds };
  }
  /**
   * Sell (or leave the lease) and move a household to another map square. household: everyone under their roof.
   * Buys outright if the money covers it, otherwise rents. Returns what happened, or why it couldn't.
   */
  move(id, to, household = [id], reason = 'wanted a change') {
    const s = soul(id); if (!s) return { ok: false, why: 'no such person' };
    const [c, r] = parse(String(to)); if (!onGrid(c, r)) return { ok: false, why: 'that is off the map' };
    to = key(c, r); const from = this.tileOf(id); if (to === from) return { ok: false, why: 'they already live there' };
    const q = this.quote(id, to), tag = `${id}:${this.day}:${this.minute}:${to}`, people = [...new Set([id, ...household])].filter((p) => this.tileOf(p) === from);
    if (q.sell) this.pay('sell:' + tag, null, id, q.sell, `sold their house (${s.name})`);
    const done = q.buy ? this.pay('buy:' + tag, id, null, q.price, `bought a house (${s.name})`) : this.pay('rent:' + tag, id, null, q.deposit, `rent deposit (${s.name})`);
    if (!done.ok) return { ok: false, why: q.buy ? done.why : `can't cover the ${q.deposit} deposit` };
    for (const p of people) this.moves[p] = { tile: to, from, day: this.day, owned: q.buy };
    const [fc, fr] = parse(from), sw = tileSW(c, r), there = `${(sw.lat + GRID.dLat / 2).toFixed(3)}, ${(sw.lon + GRID.dLon / 2).toFixed(3)}`;
    const text = `${q.sell ? `Sold the house for $${q.sell.toLocaleString()}` : 'Gave up the lease'} and moved ${Math.round(km(from, to) * 10) / 10} km to a ${q.buy ? 'house we bought' : 'rental'} near ${there}. Why: ${reason}.`;
    this.remember(id, 'move', text, people, { from: [fc, fr], to: [c, r] });
    this.log.push({ id, name: s.name, from, to, day: this.day, bought: q.buy, people: people.length }); if (this.log.length > 30) this.log.shift();
    this.save(); return { ok: true, ...q, people, text };
  }

  // ——— home life ———
  /** Their home, tracked from now on. Up to 400 homes besides the 100 focal ones. */
  home(id) {
    if (!this.homes[id]) { this.homes[id] = fresh(id); const ids = Object.keys(this.homes).filter((k) => !isFocal(+k)); if (ids.length > 400) for (const k of ids.slice(0, ids.length - 400)) if (+k !== id) delete this.homes[k]; }
    return this.homes[id];
  }
  /** You suggest a routine. If they're out, it waits for them to get home. */
  suggest(id, r) {
    if (!ROUTINES[r]) return { ok: false, why: 'not something people do at home' }; const h = this.home(id), now = whereNow(soul(id), this.hour, this.day), there = now === 'home' || now === 'asleep';
    if (h.queue.length >= 3) return { ok: false, why: 'they already have three things you asked' }; h.queue.push(r); this.save();
    return { ok: true, now: there, text: there ? `${soul(id).name} will get to it next.` : `${soul(id).name} is ${now}. It'll wait until they're home.` };
  }
  liveHomes(step) {
    const h = this.hour; for (const [id, home] of Object.entries(this.homes)) live(+id, home, step, h, this.balance(+id), (line, r) => { if (isFocal(+id) && r !== 'sleep' && r !== 'relax') this.remember(+id, 'home', line); });
  }

  // ——— promises ———
  /** You promise to come back to them within `mins` game minutes. Once a day each. */
  promise(id, mins = 30) {
    if (!(id >= 0 && id < POP)) return { ok: false, why: 'no such person' };
    const p = this.promises[id]; if (p && p.day === this.day) return { ok: false, why: 'one promise a day' };
    this.promises[id] = { made: this.minute, due: this.minute + mins, day: this.day, text: `come back within ${mins} minutes` };
    this.remember(id, 'promise', `You promised to ${this.promises[id].text}.`); this.save(); return { ok: true, due: this.promises[id].due };
  }
  /** You came to see them: keeps a promise if one is open and on time. */
  visited(id) {
    const p = this.promises[id]; if (!p || p.done) return null;
    if (this.minute <= p.due && this.minute > p.made) { p.done = 'kept'; this.trust[id] = Math.min(1, (this.trust[id] ?? 0.5) + 0.15); this.remember(id, 'promise-kept', 'You came back when you said you would.'); this.save(); return 'kept'; }
    return null;
  }

  // ——— the 100 focal minds ———
  newMind(id) { const s = soul(id); return { patience: 8 + Math.round(s.temperament.grit / 4), belief: {}, buffer: 0, avoid: null, action: 'home', reason: 'starting the day', goal: 'get to work on time', doneDay: 0, adapt: 0 }; }
  /** When they would leave for work today, and how they plan to go. */
  plan(id) {
    const s = soul(id), m = this.minds[id], home = this.tileOf(id), work = workTile(s), d = km(home, work), line = lineOf(home), rel = m.belief[line] ?? 0.75;
    const walk = Math.round(6 + d * 12), ride = Math.round(6 + d * 3), bus = 10 + ride + Math.round((1 - rel) * 30), avoid = m.avoid && m.avoid.line === line && m.avoid.until > this.minute;
    const dayStart=(this.day-1)*1440;let start=null;if(!isMunicipalHeld(id,this.minute))for(let h=0;h<1440;h+=30){if(onDuty(id,dayStart+h)&&!onDuty(id,dayStart+h-1)){start=h;break;}}const mode=start===null?'none':avoid||walk<=bus?'walk':'bus', travel=mode==='walk'?walk:bus;start??=0;
    return { mode, line, walk, ride, bus, rel, start, leave: start - travel - m.buffer, km: d, why: mode === 'none' ? 'no shift starts today' : avoid ? `staying off the ${line} bus after a bad wait` : mode === 'walk' ? `walking (${walk} min) beats the ${line} bus (${bus} min with waiting)` : `the ${line} bus (${bus} min) beats walking (${walk} min)` };
  }
  /** One morning commute, played out: wait at the stop, give up or board, arrive on time or late. */
  commute(id) {
    const m = this.minds[id], p = this.plan(id), s = soul(id), today = this.day; m.doneDay = today; if (p.mode === 'none') return null;
    m.action = p.mode === 'walk' ? 'walking to work' : `waiting for the ${p.line} bus`; m.reason = p.why;
    let arrive = p.leave;
    if (p.mode === 'bus') {
      const wait = busWait(p.line, today);
      if (wait > m.patience) {
        m.belief[p.line] = Math.max(0.05, p.rel - 0.15); m.avoid = { line: p.line, until: this.minute + 2 * 1440 };
        arrive += m.patience + Math.max(0, p.walk - 5); m.action = 'walking to work'; m.reason = `gave up after ${m.patience} minutes waiting for the ${p.line} bus and walked`;
        this.remember(id, 'setback', `Waited ${m.patience} minutes for the ${p.line} bus, gave up, and walked.`);
      } else { m.belief[p.line] = Math.min(1, p.rel + 0.05); arrive += wait + p.ride; m.action = `riding the ${p.line} bus`; }
    } else arrive += p.walk;
    const late = Math.round(arrive - p.start);
    if (late > 2) this.remember(id, 'setback', `Got to work ${late} minutes late${p.mode === 'bus' ? ' after the bus' : ''}.`);
    else m.goal = 'get to work on time';
    if (late > 2) m.goal = 'stop being late';
    this.considerMoving(id, p);
    return { ...p, late };
  }
  /** Every two game hours: count new setbacks, once each, and leave earlier because of them. */
  reflect(id) {
    const m = this.minds[id], fresh = this.eventsOf(id).filter((e) => e.kind === 'setback' && !e.used); if (!fresh.length) return false;
    for (const e of fresh) e.used = true; if (m.buffer >= 45) return false;
    m.buffer = Math.min(45, m.buffer + 5); m.adapt++; this.remember(id, 'decision', `Decided to leave ${m.buffer} minutes early from now on after ${fresh.length} setback${fresh.length > 1 ? 's' : ''}.`); return true;
  }
  /** After many late days on a long commute, an owner who can afford it sells and moves near work. */
  considerMoving(id, p) {
    const recent = this.eventsOf(id).filter((e) => e.kind === 'setback' && this.day - e.day < 10).length; if (recent < 6 || p.km < 4 || !this.ownsHome(id)) return;
    const s = soul(id), [wc, wr] = parse(workTile(s)), choices = [];
    for (let dc = -2; dc <= 2; dc++) for (let dr = -2; dr <= 2; dr++) { const k = key(wc + dc, wr + dr); if (onGrid(wc + dc, wr + dr) && k !== this.tileOf(id)) choices.push(k); }
    const to = choices.sort((a, b) => homeValue(a) - homeValue(b))[Math.floor(roll(id + this.day, 71) * 3)];
    const r = this.move(id, to, [id], 'tired of being late to work, so we moved closer'); if (r.ok) { this.minds[id].goal = 'settle in near work'; this.minds[id].buffer = 0; }
  }

  /** Run the world forward. One game minute per call minute; cheap: only the 100 focal minds do anything. */
  advance(mins) {
    const end = this.minute + Math.max(0, mins);
    while (this.minute < end) {
      const step = Math.min(end - this.minute, 30); this.minute += step; const h = this.minute % 1440;
      for (const id of focalIds()) { const m = this.minds[id]; if (m.doneDay === this.day) continue; const p = this.plan(id); if (p.mode !== 'none' && h >= p.leave) this.commute(id); }
      this.liveHomes(step);
      if (this.minute - this.lastReflect >= 120) { this.lastReflect = this.minute; for (const id of focalIds()) this.reflect(id); }
      for (const [id, p] of Object.entries(this.promises)) if (!p.done && this.minute > p.due) { p.done = 'broken'; this.trust[id] = Math.max(0, (this.trust[id] ?? 0.5) - 0.2); this.remember(+id, 'promise-broken', `You said you'd ${p.text}, and you didn't.`); }
    }
    return this;
  }

  /** Rule-based answers grounded in what is recorded. No model involved. */
  explain(id, topic = '') {
    const s = soul(id); if (!s) return ''; const q = String(topic).toLowerCase(), ev = this.eventsOf(id), m = this.minds[id], pr = this.promises[id], t = this.trust[id] ?? 0.5;
    const mv = ev.filter((e) => e.kind === 'move').at(-1);
    const ct = ev.filter((e) => e.kind === 'court' || e.kind === 'jury').at(-1); if (/court|case|jury|sue|judge|trial/.test(q)) return ct ? ct.text : "I've never been to court. Never want to.";
    if (/move|sell|house|home|live/.test(q)) return mv ? mv.text : this.ownsHome(id) ? `I own my place. It would sell for about $${Math.round(homeValue(this.tileOf(id)) * 0.94).toLocaleString()} (play money).` : `I rent. I've got $${this.balance(id).toLocaleString()} saved, play money.`;
    if (/promise/.test(q)) return pr ? `You promised to ${pr.text}. ${pr.done === 'kept' ? 'And you did.' : pr.done === 'broken' ? "You didn't." : 'Still waiting.'} I trust you ${t > 0.66 ? 'a lot' : t < 0.34 ? 'not much' : 'some'}.` : 'You haven\'t promised me anything.';
    if (/remember|memor|happen/.test(q)) return ev.length ? ev.slice(-3).map((e) => `Day ${e.day}: ${e.text}`).join(' ') : 'Nothing much has happened to me yet.';
    if (m && /plan|tomorrow|leave/.test(q)) { const p = this.plan(id); return p.mode === 'none' ? "No shift starts today." : `I leave at ${clock(p.leave)} to start at ${clock(p.start)}, ${m.buffer ? `${m.buffer} minutes early because of what's gone wrong, ` : ''}${p.why}.`; }
    if (m && /why/.test(q)) return `${m.action[0].toUpperCase() + m.action.slice(1)}, because ${m.reason}.`;
    return mv ? mv.text : ev.length ? `Day ${ev.at(-1).day}: ${ev.at(-1).text}` : '';
  }
}
export const clock = (min) => { const h = Math.floor(((min % 1440) + 1440) % 1440 / 60), mm = Math.floor(((min % 60) + 60) % 60); return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

