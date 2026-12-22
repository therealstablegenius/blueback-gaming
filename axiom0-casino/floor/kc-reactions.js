/**
 * NPC reactions: a live panel of how the residents near you are reacting, using real residents of the 50,000.
 * The eight states match the npc_vision.py panel: idle, bored, greeting, engaged, curious, wary, startled, farewell.
 *
 * What moves someone between states is only what the game already knows:
 *  - you open or close their page, walk up to them, or say something to them;
 *  - you share camera words with them. This module never reads the camera. It sees the words after you press Share
 *    (or tick automatic sharing), so nobody reacts to a camera you haven't shared with them.
 * It does not recognise people or objects. Reactions are not saved, sent anywhere, or used to change trust or memories.
 */
export const STATES = { idle: 'Nobody is with them', bored: 'On their own for a while', greeting: 'You came up to them', engaged: 'You are with them',
  curious: 'Something caught their attention', wary: 'You came close and they don\u2019t trust you yet', startled: 'Something you did surprised them', farewell: 'You left them' };
export const HOLD = { greeting: 3, curious: 3.5, wary: 3, startled: 1.8, farewell: 3 };
const RANK = { startled: 4, farewell: 3, greeting: 2, wary: 2, curious: 1 }, BORED = 25, CLOSE = 4, APART = 9, FORGET = 30, SHOW = 4;

/** The rules, with no page and no 3D, so they can be tested. Times are in seconds. */
export class Reactions {
  constructor(log = () => {}) { this.log = log; this.who = new Map(); this.open = null; this.t = 0; this.light = new Map(); }
  of(id) { let m = this.who.get(id); if (!m) this.who.set(id, m = { id, state: 'idle', was: null, since: this.t, why: STATES.idle, seen: this.t, close: false }); return m; }
  /** With them: their page is open or you are standing next to them. */
  withYou(m) { return m.id === this.open || m.close; }
  enter(m, state, why = STATES[state]) { if (m.state !== state) { m.was = m.state; this.log({ t: this.t, id: m.id, from: m.was, to: state, why }); } m.state = state; m.why = why; m.since = this.t; }
  /** A stronger reaction interrupts a weaker one; a weaker one is dropped. */
  react(id, state, why) { const m = this.of(id); m.seen = this.t; if (HOLD[m.state] && RANK[state] < RANK[m.state]) return false; this.enter(m, state, why); return true; }
  /** Words you shared from your camera, with the resident you shared them with. */
  camera(id, words) {
    const light = /^(dim|moderate|bright) light/.exec(words)?.[1] || null, before = this.light.get(id); this.light.set(id, light);
    if (/a lot of frame change/.test(words)) return this.react(id, 'startled');
    return this.react(id, 'curious', before && light && before !== light ? `Your camera went from ${before} to ${light} light` : 'You shared your camera\u2019s light and colour');
  }
  /** npc_vision.py on the player's computer named a state. The resting states are the game's own to decide. */
  script(id, state) { return HOLD[state] ? this.react(id, state, 'Your NPC Vision script reacted') : false; }
  spoke(id) { return this.react(id, 'curious', 'You said something to them'); }
  /** open: id or null. near: [{ id, d }] metres. walking: you are on foot. trust(id) → 0..1. */
  update(dt, { open = null, near = [], walking = false, trust = () => 0.5 } = {}) {
    this.t += dt;
    if (open !== this.open) { const last = this.open; this.open = open;
      if (last !== null && !this.of(last).close) this.react(last, 'farewell', 'You closed their page');
      if (open !== null) this.react(open, 'greeting', 'You opened their page'); }
    const dist = new Map(near.map((n) => [n.id, n.d]));
    for (const n of near) this.of(n.id).seen = this.t;
    if (open !== null) this.of(open).seen = this.t;
    for (const m of [...this.who.values()]) {
      const d = walking ? dist.get(m.id) ?? Infinity : Infinity;
      if (!m.close && d < CLOSE) { m.close = true; if (m.id !== open) this.react(m.id, trust(m.id) < 0.5 ? 'wary' : 'greeting', trust(m.id) < 0.5 ? STATES.wary : 'You walked up to them'); }
      else if (m.close && d > APART) { m.close = false; if (m.id !== open) this.react(m.id, 'farewell', 'You walked away'); }
      const held = this.t - m.since, rest = this.withYou(m) ? 'engaged' : 'idle';
      if (HOLD[m.state]) { if (held >= HOLD[m.state]) this.enter(m, rest); }
      else if (rest === 'engaged') { if (m.state !== 'engaged') this.enter(m, 'engaged'); }
      else if (m.state === 'engaged') this.enter(m, 'idle');
      else if (m.state === 'idle' && held >= BORED) this.enter(m, 'bored');
      if (this.t - m.seen > FORGET) { this.who.delete(m.id); this.light.delete(m.id); }
    }
    return this.shown(near);
  }
  /** Who gets a card: the open resident, anyone mid-reaction, then the nearest. */
  shown(near = []) {
    const ids = new Set(); if (this.open !== null) ids.add(this.open);
    for (const m of [...this.who.values()].filter((v) => HOLD[v.state]).sort((a, b) => b.since - a.since)) ids.add(m.id);
    for (const n of [...near].sort((a, b) => a.d - b.d)) ids.add(n.id);
    return [...ids].slice(0, SHOW).map((id) => this.of(id));
  }
}

const mk = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
/**
 * The panel. info(id) → { name, trust, doing }; source() → what Reactions.update needs; cameraOn() → boolean.
 * Returns { rules, toggle, update, camera, spoke, open }.
 */
export function reactionPanel({ info, source, cameraOn = () => false, seen = () => false, onOpen = () => {}, onToggle = () => {} }) {
  const lines = [], rules = new Reactions((r) => { lines.unshift({ ...r, name: info(r.id).name }); lines.length = Math.min(lines.length, 30); fresh = true; });
  let fresh = true, age = 1, words = '', key = ''; const cards = new Map();
  const el = mk('section'); el.id = 'reacts'; el.hidden = true; el.setAttribute('aria-label', 'NPC reactions');
  const head = mk('div', 'dh'), x = mk('button', '', '\u00d7'); x.setAttribute('aria-label', 'Close NPC reactions'); head.append(mk('b', '', 'NPC reactions'), x);
  const cam = mk('p', 'note'), list = mk('div'), empty = mk('p', 'note', 'No residents are outside near here. Walk or fly to a block, or open someone from People.'), more = mk('details'), log = mk('ol');
  more.append(mk('summary', '', 'State changes'), log);
  el.append(head, cam, list, empty, more, mk('p', 'note', 'Made-up people following game rules. Reactions aren\u2019t saved.')); document.body.append(el);
  const card = (id) => { let c = cards.get(id); if (c) return c; const p = info(id); c = { root: mk('article'), state: mk('strong'), time: mk('span', 'time'), why: mk('p'), bar: mk('i'), trust: mk('small'), cells: {} };
    const top = mk('div', 'top'), name = mk('button', 'name', p.name), hold = mk('div', 'hold'), states = mk('ul'); name.title = 'Open ' + p.name; name.onclick = () => onOpen(id);
    for (const s in STATES) states.append(c.cells[s] = mk('li', '', s)); hold.append(c.bar); top.append(name, c.time); c.root.append(top, c.state, c.why, hold, states, c.trust); cards.set(id, c); return c; };
  function draw(shown) {
    const k = shown.map((m) => m.id).join(); if (k !== key) { key = k; for (const id of [...cards.keys()]) if (!shown.some((m) => m.id === id)) cards.delete(id);
      const had = document.activeElement; list.replaceChildren(...shown.map((m) => card(m.id).root)); if (had && had !== document.activeElement && list.contains(had)) had.focus({ preventScroll: true }); }
    empty.hidden = shown.length > 0; cam.textContent = seen() ? 'They can see you. They notice waving, leaning, ducking and what\u2019s with you.' : !cameraOn() ? 'Camera off. Residents react to you in the game only.' : words ? `Camera on. Last shared: ${words}.` : 'Camera on. Nothing shared yet, so nobody is reacting to it.';
    for (const m of shown) { const c = card(m.id), p = info(m.id), s = Math.floor(rules.t - m.since); c.root.className = m.state; c.state.textContent = m.state; c.why.textContent = m.why + '.';
      c.time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; c.bar.style.transform = `scaleX(${HOLD[m.state] ? Math.max(0, 1 - (rules.t - m.since) / HOLD[m.state]) : 0})`;
      c.trust.textContent = `Trusts you ${Math.round(p.trust * 100)}% \u00b7 ${p.doing}`;
      for (const n in c.cells) { c.cells[n].className = n === m.state ? 'is' : n === m.was ? 'was' : ''; if (n === m.state) c.cells[n].setAttribute('aria-current', 'true'); else c.cells[n].removeAttribute('aria-current'); } }
    if (fresh) { fresh = false; log.replaceChildren(...(lines.length ? lines.map((r) => mk('li', '', `${r.name}: ${r.from} \u2192 ${r.to}. ${r.why}.`)) : [mk('li', '', 'None yet.')])); }
  }
  const api = { rules, el, open: false,
    toggle(on = !api.open) { api.open = on; el.hidden = !on; age = 1; onToggle(on); },
    update(dt) { const shown = rules.update(dt, source()); age += dt; if (api.open && age >= 0.1) { age = 0; draw(shown); } },
    camera(id, w) { words = w; rules.camera(id, w); }, spoke(id) { rules.spoke(id); }, script(id, s) { rules.script(id, s); } };
  x.onclick = () => { api.toggle(false); document.getElementById('react-btn')?.focus(); }; return api;
}
