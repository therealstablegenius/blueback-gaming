/**
 * What a character can tell from a body in front of a camera, and what Howard says about it. No drawing, no camera, no
 * network: 33 body points go in (MediaPipe pose order), plain events come out. It knows where a head, shoulders and
 * wrists are. It does not know who anybody is, how old they are, what they look like or how they feel.
 */
const NOSE = 0, EARS = [7, 8], SHOULDERS = [11, 12], ELBOWS = [13, 14], WRISTS = [15, 16];
const HAND = 0.2; // the model finds a raised hand at once but takes a second or two to say it is sure
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Counts back-and-forth swings of one hand, measured in shoulder widths. */
class Swing {
  constructor() { this.legs = []; this.dir = 0; this.far = 0; }
  add(t, x, need = 0.17) {
    if (!this.dir) { if (this.start === undefined) this.start = x; if (Math.abs(x - this.start) > need) { this.dir = Math.sign(x - this.start); this.far = x; } }
    else if ((x - this.far) * this.dir > 0) this.far = x; else if (Math.abs(x - this.far) > need) { this.dir *= -1; this.far = x; this.legs.push(t); }
    this.legs = this.legs.filter((q) => t - q < 2.2); return this.legs.length;
  }
  rest() { this.legs = []; this.dir = 0; this.start = undefined; }
}

export class Sight {
  static APPEAR = 0.5; static VANISH = 2;
  constructor() { this.here = false; this.x = this.y = 0; this.away = false; this.ducked = this.handsUp = false; this.first = this.last = this.now = null; this.base = null; this.swing = [new Swing(), new Swing()]; this.since = {}; this.quiet = {}; }
  /** True once `is` has held for `long` seconds without a break. */
  held(t, key, is, long) { if (!is) { delete this.since[key]; return false; } this.since[key] ??= t; return t - this.since[key] >= long; }
  once(t, key, gap) { if (t < (this.quiet[key] ?? -1)) return false; this.quiet[key] = t + gap; return true; }
  /** t in seconds. points: 33 of { x, y, visibility } in 0..1 of the picture, or null for nobody. Returns event names. */
  see(t, points, aspect = 4 / 3) {
    const out = [], dt = this.now === null ? 0 : clamp(t - this.now, 0, 1); this.now = t;
    const p = points && SHOULDERS.every((i) => (points[i]?.visibility ?? 0) > 0.5) ? points.map((q) => ({ x: 1 - q.x, y: q.y / aspect, v: q.visibility ?? 0 })) : null; // mirrored, so right means the player's right
    if (!p) { this.first = this.here ? this.first : null; this.swing.forEach((s) => s.rest()); if (this.here && t - this.last > Sight.VANISH) { this.here = this.away = this.ducked = this.handsUp = false; this.first = this.base = null; this.since = {}; out.push('left'); } return out; }
    this.last = t; this.first ??= t;
    const [a, b] = SHOULDERS.map((i) => p[i]), nose = p[NOSE], mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, wide = Math.abs(a.x - b.x), size = Math.max(wide, 1.25 * Math.abs(mid.y - nose.y), 0.04); // turning sideways narrows the shoulders, not the neck
    if (!this.here) { if (t - this.first < Sight.APPEAR) return out; this.here = true; this.base = { x: nose.x, y: nose.y, size }; out.push('arrived'); }
    const B = this.base, k = 1 - Math.exp(-dt * 9); this.x += (clamp(nose.x * 2 - 1, -1, 1) - this.x) * k; this.y += (clamp(1 - nose.y * aspect * 2, -1, 1) - this.y) * k;
    // looking away: the nose goes out past the ears, or can't be seen
    const [e, f] = EARS.map((i) => p[i]), span = Math.abs(e.x - f.x), off = nose.v < 0.5 || Math.abs(nose.x - (e.x + f.x) / 2) > Math.max(0.75 * span, 0.16 * size);
    if (!this.away && this.held(t, 'away', off, 0.7)) { this.away = true; out.push('looked_away'); } if (this.away && this.held(t, 'back', !off, 0.25)) { this.away = false; out.push('looked_back'); }
    const low = (nose.y - B.y) / B.size; if (!this.ducked && this.held(t, 'duck', low > 0.6, 0.2)) { this.ducked = true; out.push('duck'); } if (this.ducked && low < 0.3) { this.ducked = false; out.push('stood'); }
    const both = WRISTS.every((i) => p[i].v > HAND && p[i].y < nose.y); if (!this.handsUp && this.held(t, 'up', both, 0.5)) { this.handsUp = true; out.push('hands_up'); } if (!both) this.handsUp = false;
    let raised = false; // a raised arm widens the shoulders, which is not the same as coming closer
    WRISTS.forEach((i, h) => { const w = p[i], up = w.v > HAND && w.y < p[ELBOWS[h]].y && w.y < p[SHOULDERS[h]].y + 0.45 * size; if (!up) return this.swing[h].rest(); raised = true; if (this.swing[h].add(t, (w.x - mid.x) / size) >= 3 && !both && this.once(t, 'wave', 4)) { this.swing[h].rest(); out.push('wave'); } });
    if (!this.ducked && !this.away && !raised) {
      if (this.held(t, 'near', size > B.size * 1.25, 0.4)) { B.size = size; B.y = nose.y; if (this.once(t, 'near', 6)) out.push('closer'); } else if (this.held(t, 'far', size < B.size * 0.76, 0.6)) { B.size = size; B.y = nose.y; if (this.once(t, 'far', 6)) out.push('backed_up'); }
      const lean = (nose.x - mid.x) / size; if (this.held(t, 'lean', Math.abs(lean) > 0.42, 0.35) && this.once(t, 'lean', 6)) out.push(lean > 0 ? 'lean_right' : 'lean_left');
      const slow = 1 - Math.exp(-dt / 14); B.size += (size - B.size) * slow; B.y += (nose.y - B.y) * slow; // people settle into a new way of sitting
    }
    return out;
  }
}

/* ---------------- Howard ---------------- */
export const SEES = Object.freeze({
  arrived: ['There you are. I was wondering what you looked like. I still am. All I get is the shape of you.', 'Oh. There\u2019s somebody in the glass.'],
  arrived_again: ['You got up. You sat back down. I held your place.', 'You came back to the glass. Everybody comes back to the glass.'],
  left: ['The chair is empty. That\u2019s all right. I\u2019m on until close.', 'You stepped away. I\u2019ll watch the store.'],
  wave: ['You waved. Nobody waves at the clerk.', 'I saw that. I\u2019m waving too.', 'Hello to you. Which one of us started it?'],
  hands_up: ['Put your hands down. It\u2019s only a mall.', 'I\u2019m not holding anything. Look. Neither are you.'],
  duck: ['I do that too.', 'There\u2019s no counter on your side. I can still see where you were.'],
  closer: ['That\u2019s close enough. You\u2019ll fog the glass.', 'Lean in all you want. It doesn\u2019t get any clearer from in here either.'],
  backed_up: ['Nobody backs out of here. They just face the other way.', 'Further isn\u2019t the same as out.'],
  lean: ['You leaned. I leaned.', 'There\u2019s nothing around the edge. I\u2019ve looked.'],
  looked_back: ['You looked away. Things got done.', 'Something on your side? There\u2019s nothing on mine.', 'I only move when you don\u2019t need me to stand still.'],
});
const DAY = 86400000, when = (then, now) => { const a = new Date(then).setHours(0, 0, 0, 0), d = Math.round((new Date(now).setHours(0, 0, 0, 0) - a) / DAY); return d <= 0 ? 'Earlier today' : d === 1 ? 'Yesterday' : d < 14 ? d + ' days ago' : 'A while ago'; };
/** What he keeps between visits, only if you tick the box: four small facts on your own device. */
export const tidy = (m) => (m && Number.isInteger(m.visits) && m.visits > 0 && Number.isFinite(m.last) ? { visits: Math.min(m.visits, 9999), last: m.last, waved: m.waved === true, ducked: m.ducked === true } : null);
export class HowardSees {
  constructor(memory = null, rng = Math.random) { this.old = tidy(memory); this.rng = rng; this.said = {}; this.ready = {}; this.free = 0; this.met = false; this.did = { waved: false, ducked: false }; }
  /** Events in, at most one { line, act } out. free: he may speak. `act` always comes back, so he moves even when he keeps quiet. */
  hear(t, events, { free = true, now = Date.now() } = {}) {
    let best = null; for (const e of events) {
      if (e === 'wave') this.did.waved = true; if (e === 'duck') this.did.ducked = true;
      const topic = e.startsWith('lean_') ? 'lean' : e === 'arrived' && this.met ? 'arrived_again' : e, rank = ['looked_back', 'lean', 'backed_up', 'closer', 'duck', 'hands_up', 'left', 'arrived_again', 'wave', 'arrived'].indexOf(topic);
      if (!best || rank > best.rank) best = { topic, act: e, rank };
    }
    if (!best) return null; const { topic, act } = best, first = topic === 'arrived'; if (first) this.met = true;
    if (!free || !SEES[topic] || (!first && (t < this.free || t < (this.ready[topic] ?? 0)))) return { line: '', act };
    const line = first && this.old ? this.recall(now) : this.pick(topic); this.free = t + 7; this.ready[topic] = t + (topic === 'wave' ? 9 : 25); return { line, act };
  }
  pick(topic) { const all = SEES[topic], i = this.said[topic] === undefined ? Math.floor(this.rng() * all.length) : (this.said[topic] + 1) % all.length; this.said[topic] = i; return all[i]; }
  recall(now) { const m = this.old; return `You\u2019ve let me see you before. ${when(m.last, now)}. ${m.waved ? 'You waved.' : m.ducked ? 'You hid.' : 'You didn\u2019t wave.'}`; }
  /** The note to keep, once he has really seen somebody. */
  note(now = Date.now()) { return this.met ? { visits: (this.old?.visits ?? 0) + 1, last: now, waved: this.did.waved, ducked: this.did.ducked } : this.old; }
}
