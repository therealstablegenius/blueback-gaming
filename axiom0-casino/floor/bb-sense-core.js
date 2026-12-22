/**
 * What characters can know about the player, as plain rules: no camera, no page, no 3D, so all of it can be tested.
 *  Body    joints over time → you arrived, left, waved, leaned in, ducked, put your hands up, stood, sat back down
 *  Room    brightness over time → your room went dark, or came back
 *  Things  object names over time → a cup, a dog. Only after several looks agree
 *  Notes   what they remember, kept on this device: which day, what was with you, who told whom. Words only
 * Nothing here knows who anybody is. A second person on the same device gets the same notes.
 */
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), sure = (p, k = 0.5) => !!p && p.v >= k;
export const J = { nose: 0, earL: 7, earR: 8, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16 };

export class Body {
  /** on(event, detail): arrive return leave wave handsup handsdown leanin leanout upright duck rise stand sit */
  constructor(on = () => {}) { this.on = on; this.reset(); }
  reset() { this.here = false; this.since = 0; this.gone = null; this.base = null; this.warm = []; this.pose = 'upright'; this.want = null; this.hands = false; this.handsT = null; this.trail = []; this.waved = -9; this.x = 0; this.lean = 0; this.drop = 0; this.left = null; this.leftStanding = false; this.last = null; }
  /** t seconds; joints or null; aspect = width / height. */
  feed(t, joints, aspect = 4 / 3) {
    const n = joints?.[J.nose], a = joints?.[J.shL], b = joints?.[J.shR], seen = sure(n) && sure(a) && sure(b);
    if (!seen) return this.missing(t);
    this.gone = null; const p = (i) => ({ x: joints[i].x * aspect, y: joints[i].y, v: joints[i].v }), nose = p(J.nose), S = Math.hypot(p(J.shL).x - p(J.shR).x, p(J.shL).y - p(J.shR).y), E = Math.hypot(p(J.earL).x - p(J.earR).x, p(J.earL).y - p(J.earR).y);
    this.x = Math.max(-1, Math.min(1, 1 - 2 * n.x)); // the picture isn't mirrored; + is the player's right
    if (!this.here) { this.first ??= t; if (t - this.first < 0.4) return; this.here = true; this.since = t; this.first = null; const away = this.left === null ? null : t - this.left; this.on(away === null ? 'arrive' : 'return', { away, stood: this.leftStanding }); this.pose = 'upright'; this.want = null; this.warm = []; this.base = null; }
    this.arms(t, p, nose, this.base || { S }); // a wave hello comes in the first second, before the rest is measured
    if (!this.base) { this.warm.push({ y: nose.y, S, E }); if (t - this.since < 1.2 || this.warm.length < 5) return; const med = (k) => this.warm.map((w) => w[k]).sort((q, r) => q - r)[this.warm.length >> 1]; this.base = { y: med('y'), S: Math.max(0.04, med('S')), E: Math.max(0.02, med('E')) }; }
    const B = this.base, size = Math.max(E / B.E, S / B.S); this.lean = size - 1; this.drop = (nose.y - B.y) / B.S;
    // turning your head only narrows the ears, so leaning back needs both measures to shrink
    const now = size > 1.28 ? 'leanin' : this.drop > 0.5 ? 'duck' : this.drop < -0.6 ? 'stand' : size < 0.76 ? 'leanout' : Math.abs(this.lean) < 0.2 && Math.abs(this.drop) < 0.32 ? 'upright' : this.pose;
    if (now === this.pose) this.want = null; else if (this.want?.p !== now) this.want = { p: now, t }; else if (t - this.want.t >= 0.3) { const was = this.pose; this.pose = now; this.want = null; this.on(now === 'upright' ? (was === 'duck' ? 'rise' : was === 'stand' ? 'sit' : 'upright') : now, { was }); }
    if (this.pose === 'upright' && !this.want) { const k = 0.01; B.y += (nose.y - B.y) * k; B.S += (S - B.S) * k; B.E += (E - B.E) * k; } // people settle in their chair
    this.last = { drop: this.drop, t };
  }
  arms(t, p, nose, B) {
    const W = [J.wrL, J.wrR].map(p), up = W.filter((w) => sure(w) && w.y < nose.y).length === 2;
    if (up !== this.hands) { this.handsT ??= t; if (t - this.handsT > 0.35) { this.hands = up; this.handsT = null; this.trail = []; this.on(up ? 'handsup' : 'handsdown', {}); } } else this.handsT = null;
    if (up || this.hands) return;
    const raised = [[J.wrL, J.elL], [J.wrR, J.elR]].map(([w, e]) => [p(w), p(e)]).filter(([w, e]) => sure(w) && w.y < e.y && w.y < nose.y + B.S * 0.75).sort((q, r) => q[0].y - r[0].y)[0];
    if (!raised) { this.trail = []; return; } this.trail.push({ t, x: raised[0].x }); while (t - this.trail[0].t > 2.2) this.trail.shift();
    let turns = 0, edge = this.trail[0].x, dir = 0; for (const { x } of this.trail) { if (dir >= 0 && x < edge - B.S * 0.12) { if (dir) turns++; dir = -1; edge = x; } else if (dir <= 0 && x > edge + B.S * 0.12) { if (dir) turns++; dir = 1; edge = x; } else edge = dir > 0 ? Math.max(edge, x) : dir < 0 ? Math.min(edge, x) : edge; }
    if (turns >= 3 && t - this.waved > 3) { this.waved = t; this.trail = []; this.on('wave', {}); }
  }
  missing(t) {
    this.first = null; if (!this.here) return; this.gone ??= t; const out = t - this.gone;
    if (out > 0.25 && this.pose !== 'duck' && this.last && this.last.drop > 0.22 && t - this.last.t < 1) { this.pose = 'duck'; this.on('duck', { hidden: true }); } // ducked right out of the picture
    if (out > (this.pose === 'duck' ? 4 : 1.6)) { this.leftStanding = this.pose === 'stand' || (this.last?.drop ?? 0) < -0.3; this.here = false; this.left = this.gone; this.hands = false; this.trail = []; this.pose = 'upright'; this.on('leave', { after: this.gone - this.since }); }
  }
}

/** Dark and light with a gap between them, so a flicker doesn't flip the street. luma 0–255. */
export class Room {
  constructor(on = () => {}) { this.on = on; this.dark = false; this.t = null; }
  feed(t, luma) { const flip = this.dark ? luma > 62 : luma < 38; if (!flip) { this.t = null; return; } this.t ??= t; if (t - this.t >= 1.2) { this.dark = !this.dark; this.t = null; this.on(this.dark ? 'dark' : 'light', {}); } }
}

export const NAMES = Object.freeze({ cup: 'a cup', bottle: 'a bottle', 'wine glass': 'a wine glass', dog: 'a dog', cat: 'a cat', bird: 'a bird', book: 'a book', 'cell phone': 'a phone', laptop: 'a laptop', 'teddy bear': 'a teddy bear', backpack: 'a backpack', handbag: 'a bag', umbrella: 'an umbrella', banana: 'a banana', apple: 'an apple', orange: 'an orange', sandwich: 'a sandwich', pizza: 'pizza', donut: 'a donut', cake: 'cake', bowl: 'a bowl', 'potted plant': 'a plant', bicycle: 'a bicycle', skateboard: 'a skateboard', 'baseball bat': 'a bat', 'sports ball': 'a ball' });
/** Three of the last five looks have to agree. The cat-or-dog question goes to the surer answer. */
export class Things {
  constructor(on = () => {}) { this.on = on; this.looks = []; this.now = new Set(); }
  feed(objects) {
    const best = new Map(); for (const o of objects) if (NAMES[o.name] && o.score >= 0.5) best.set(o.name, Math.max(o.score, best.get(o.name) || 0)); if (best.has('dog') && best.has('cat')) best.delete(best.get('dog') >= best.get('cat') ? 'cat' : 'dog');
    this.looks.push(new Set(best.keys())); if (this.looks.length > 5) this.looks.shift(); const n = (k) => this.looks.filter((l) => l.has(k)).length;
    for (const k of best.keys()) if (!this.now.has(k) && n(k) >= 3) { this.now.add(k); this.on('thing', { name: k, text: NAMES[k] }); }
    for (const k of [...this.now]) if (!n(k)) { this.now.delete(k); this.on('thinggone', { name: k, text: NAMES[k] }); }
  }
}

/* ---------------- what they remember ---------------- */
const DAY = 86400000, start = (ms) => new Date(ms).setHours(0, 0, 0, 0), days = (a, b) => Math.round((start(b) - start(a)) / DAY);
export const whenWas = (then, now) => { const d = days(then, now); return d <= 0 ? 'earlier today' : d === 1 ? 'yesterday' : d < 7 ? new Date(then).toLocaleDateString('en-US', { weekday: 'long' }) : 'on ' + new Date(then).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); };
export const listed = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
export const NOTES_KEY = 'bb-seen-v1', DID = { wave: 'waved', handsup: 'put your hands up', duck: 'ducked', dark: 'let the room go dark' };
export class Notes {
  /** load() → saved object or null; save(object|null). While `keep` is false nothing is written. */
  constructor({ load = () => null, save = () => {}, clock = () => Date.now(), keep = true } = {}) { Object.assign(this, { save, clock, keep }); this.d = this.tidy(load()); this.visit = null; }
  tidy(d) { const now = this.clock(), ok = (v) => v && Number.isFinite(v.t) && v.t <= now + DAY && now - v.t < 90 * DAY, words = (l) => (Array.isArray(l) ? l.filter((w) => typeof w === 'string').map((w) => w.slice(0, 40)).slice(0, 6) : []); return { visits: (Array.isArray(d?.visits) ? d.visits : []).filter(ok).map((v) => ({ t: v.t, end: Number.isFinite(v.end) ? v.end : v.t, things: words(v.things).filter((k) => NAMES[k]), did: words(v.did).filter((k) => DID[k]) })).slice(-12), told: (Array.isArray(d?.told) ? d.told : []).filter(ok).map((g) => ({ t: g.t, by: String(g.by || '').slice(0, 40), what: String(g.what || '').slice(0, 80), where: String(g.where || '').slice(0, 40), hops: Math.min(9, g.hops | 0) })).slice(-10) }; }
  write() { if (this.keep) this.save(this.d); }
  /** Call when somebody first comes into view. Under half an hour since the last look counts as the same visit. */
  begin() { const now = this.clock(), last = this.d.visits.at(-1); if (last && now - last.end < 30 * 60000) this.visit = last; else this.d.visits.push(this.visit = { t: now, end: now, things: [], did: [] }); this.d.visits = this.d.visits.slice(-12); this.touch(); }
  touch() { if (this.visit) { this.visit.end = this.clock(); this.write(); } }
  add(list, k) { if (!this.visit || this.visit[list].includes(k) || this.visit[list].length >= 6) return; this.visit[list].push(k); this.touch(); }
  thing(name) { this.add('things', name); } did(k) { if (DID[k]) this.add('did', k); }
  get before() { return this.d.visits.filter((v) => v !== this.visit).at(-1) || null; }
  /** "You were here Tuesday. You had a dog." Null the first time. */
  recall() { const v = this.before; if (!v) return null; const w = whenWas(v.t, this.clock()); return `You were here ${w}.` + (v.things.length ? ` You had ${listed(v.things.slice(0, 2).map((k) => NAMES[k]))}.` : v.did.length ? ` You ${DID[v.did[0]]}.` : ''); }
  /** One character tells the others. The same news travels further each time it is told. */
  tell(by, what, where) { const g = this.d.told.find((q) => q.what === what && q.where === where); if (g) { if (g.by !== by) { g.by = by; g.hops++; } g.t = this.clock(); } else this.d.told.push({ t: this.clock(), by, what, where, hops: 0 }); this.d.told = this.d.told.slice(-10); this.write(); }
  /** What somebody somewhere else has heard: newest first, never from the place you are standing. */
  heard(here, k = 0) { const l = this.d.told.filter((g) => g.where !== here && this.clock() - g.t < 7 * DAY).reverse(); return l.length ? l[k % l.length] : null; }
  forget() { this.d = { visits: [], told: [] }; this.visit = null; this.save(null); }
}
export const gossipLine = (g) => (!g ? null : g.hops > 1 ? `Everybody\u2019s saying it now: you ${g.what}. It started in ${g.where}.` : `${g.by} in ${g.where} says you ${g.what}.`);

/* ---------------- Howard, who works in every store ---------------- */
const once = (o, k, lines) => { const i = (o[k] = (o[k] ?? -1) + 1); return lines[i % lines.length]; };
export class HowardSees {
  constructor(notes) { this.notes = notes; this.n = {}; this.met = 0; this.away = 0; this.shop = null; this.seen = []; }
  /** An event from Body, Room or Things → what he says, or null. */
  line(e, d = {}) {
    const n = this.n, L = (...l) => once(n, e, l);
    if (e === 'arrive') return this.notes.recall() || 'There you are. I can see you now.';
    if (e === 'return') { this.away++; const s = Math.round(d.away || 0), long = s >= 90 ? `${Math.round(s / 60)} minutes` : `${s} seconds`; return d.stood ? L('You sat back down.', `You sat back down. ${long}. I counted.`, 'Back in the chair. Good. I kept your place.') : L('You came back.', `${long}. I counted.`, 'You keep coming back. I don\u2019t have to do anything.'); }
    if (e === 'wave') return L('I see you. I\u2019m waving too.', 'You waved before. I waved back then too.', 'Again? All right.');
    if (e === 'handsup') return L('Whoa. Whoa. Take the register. It\u2019s forty-one cents.', 'Hands down, please. You\u2019re scaring the only employee.');
    if (e === 'handsdown') return L('Thank you. Let\u2019s both forget that. I won\u2019t.');
    if (e === 'leanin') return L('Closer. That\u2019s it. I\u2019ll come closer too.', 'You lean, I lean. Who started it?');
    if (e === 'duck') return L('You went down. I can wait.', 'You\u2019re under the counter now. So was I.');
    if (e === 'stand') return L('Going somewhere?', 'You stood up. I felt the room change.');
    if (e === 'dark') return L('Your lights went out. So I turned off mine.', 'Dark where you are. Dark in here. That\u2019s fair.');
    if (e === 'light') return L('There. Now we can both see.');
    if (e === 'thing') return L(`You brought ${d.text}.`, `That\u2019s ${d.text}. I\u2019ll tell the others. I am the others.`, `${d.text[0].toUpperCase() + d.text.slice(1)}. Noted.`);
    return null;
  }
  /** You walked up to him in a store he has not served you in. He was the last one too. */
  counter(unit) { if (unit === this.shop) return null; const first = this.shop === null; this.shop = unit; this.met++; if (first) return null; const v = this.notes.visit, thing = v?.things.at(-1); return once(this.n, 'counter', [thing ? `Me again. You still have ${NAMES[thing]}?` : 'Me again. You didn\u2019t expect somebody else.', this.away ? `You got up ${this.away === 1 ? 'once' : this.away + ' times'} since we started. I mentioned it next door.` : 'You haven\u2019t looked away once. I noticed that two stores ago.', v?.did.length ? `You ${DID[v.did.at(-1)]}. I told myself about it.` : `That\u2019s ${this.met} of me now.`]); }
  /** You said something out loud. He answers from what is true in this visit; nothing is sent to a language model. */
  answer(text) {
    const q = ' ' + String(text).toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ') + ' ', v = this.notes.visit, has = (r) => r.test(q);
    if (has(/ (what|can) .*\b(see|look)|what (am i|do i have)|(see|watch|looking at) me /)) return v ? (v.things.length ? `You. And ${listed(v.things.slice(-2).map((k) => NAMES[k]))}. No name. I don\u2019t get names.` : 'A head and two shoulders. No name. I don\u2019t get names.') : 'Nothing yet. Your camera\u2019s off. I only hear you.';
    if (has(/ remember | before | last time | know me /)) return this.notes.recall() || 'This is the first time. I\u2019ll have it for the next one.';
    if (has(/ forget /)) return 'Press \u201cForget me\u201d on your side. I\u2019ll do it. I won\u2019t even know I did.';
    if (has(/ (hi|hello|hey|good (morning|evening|afternoon)) /)) return once(this.n, 'hi', ['Hello. Louder than I expected.', 'You said that already. Hello.']);
    if (has(/ who are you | your name /)) return 'Howard. It\u2019s on the tag. It\u2019s on all of the tags.';
    if (has(/ (alone|anybody|anyone|somebody|someone|everybody|how many|other people) /)) return 'It\u2019s one of me. People keep asking how many.';
    if (has(/ (leave|exit|way out|go home|get out|stop) /)) return 'The Leave button works. It always did. I like that you asked me first.';
    if (has(/ (help|where|find|looking for) /)) return 'Nine receipts, nine kinds of store. Whatever you came for is in one of them.';
    if (has(/ (scared|afraid|creepy|weird|scary) /)) return 'That\u2019s only attention. You\u2019re not used to getting it from a store.';
    if (has(/ (thank|thanks) /)) return 'Thank you for shopping.'; if (has(/ (bye|goodbye|see you|later) /)) return 'See you at the next counter.';
    if (has(/ howard /)) return 'Yes. That one\u2019s me too.';
    const w = q.trim().split(' ').filter((s) => s.length > 4).at(-1); return w ? once(this.n, 'echo', [`\u201c${w[0].toUpperCase() + w.slice(1)}.\u201d Somebody said that to me a few stores back. It was you.`, `Say \u201c${w}\u201d again and watch it stop meaning anything.`]) : 'I heard you. Say more.';
  }
}
