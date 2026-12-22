/**
 * Kansas City's half of being seen. The nearest resident (or the one whose page is open) reacts, tells somebody they're
 * tied to, and that person brings it up when you get to them. Your dark room turns the street to night. In a shop it is
 * Howard, as always. The camera, the choice and the sign are in bb-sense.js.
 *
 * What the camera noticed is never put in a resident's saved memories or in what is sent to the street-talk model.
 */
import { createSense } from './bb-sense.js';
import { HowardSees } from './bb-sense-core.js';
import { createVoices } from './voices.js';
import { soul, ties } from './kc-souls.js';

const NIGHT = 3, REACT = { wave: ['greeting', 'You waved'], arrive: ['greeting', 'They can see you'], return: ['greeting', 'You came back'], handsup: ['startled', 'You put your hands up'], leanin: ['curious', 'You leaned in'], duck: ['startled', 'You ducked'], dark: ['wary', 'Your room went dark'], leave: ['farewell', 'You got up and left'] };
const WHAT = { wave: 'waved at everybody', handsup: 'put your hands up in the street', dark: 'sat there in the dark' };
const pick = (a, id) => a[id % a.length];
export function kcSees({ souls, reacts, Inside, Dock, say, getTime, setTime, mode }) {
  const voices = createVoices(), S = { drop: 0, before: null, told: new Map(), due: [], t: 0 };
  /** Whoever can see you: the open page, else the closest person within 25 m. */
  const nearest = () => { if (souls.open && souls.sel !== null) return souls.sel; if (mode() === 'orbit' || mode() === 'fly') return null; let best = null, bd = 25; for (const e of souls.near.slice(0, 12)) { const q = souls.spot(e.p, e.s, e.now), d = Math.hypot(q.x - souls.me.x, q.z - souls.me.z); if (d < bd) { bd = d; best = e.s.id; } } return best; };
  const shop = () => Inside.active && Inside.active.building.kind !== 'home';
  const howardSays = (t) => { if (!t) return; Inside.active.says('HOWARD: ' + t); voices.say('HOWARD', t, { urgent: true }); };
  function speak(id, t) { const s = soul(id); say(`${s.name}: \u201c${t}\u201d`); if (souls.open && souls.sel === id) { souls.chat.push({ from: 'them', text: t, scripted: true, local: true }); souls.render(); } if (voices.on) souls.voice(s, t); }
  const LINES = { wave: ['Hey. I see you.', 'There you go. Hey.', 'I\u2019m waving, I\u2019m waving.'], return: ['You came back.', 'I thought you left.', 'You sat back down. Good.'], handsup: ['Whoa. Nobody\u2019s robbing nobody.', 'Put your hands down, you\u2019re making me nervous.'], leanin: ['You can hear me better now?', 'Closer. All right.'], duck: ['Where\u2019d you go?', 'What are we hiding from?'], dark: ['It got dark all of a sudden.', 'Who turned off the street?'], light: ['There\u2019s the light.'] };
  const sense = createSense({ who: 'They', hearNote: 'To answer, a resident\u2019s page sends your words to our server, where an AI model on Cloudflare replies. In a shop, Howard\u2019s answers are written into the game and nothing is sent.', lampAt: innerWidth > 1200 ? { left: 'calc(50% + 60px)', bottom: 'auto', top: '12px' } : { left: '12px', bottom: 'auto', top: 'calc(130px + env(safe-area-inset-top))' },
    onTalk: (on) => { if (on) { voices.stop(); globalThis.speechSynthesis?.cancel(); } }, onOpen: (on) => { if (on) voices.unlock(); },
    onHeard: (text) => {
      if (!text) return Inside.active ? Inside.active.says('That didn\u2019t come through. Hold the button while you talk.') : say('That didn\u2019t come through. Hold the button while you talk.');
      if (shop()) return howardSays(him.answer(text)); if (Inside.active || Dock.active) return Inside.active?.says('Talk to them from their page, outside.');
      const id = nearest(); if (id === null) return say('Nobody is close enough to hear you. Walk up to someone, or open them from People.');
      if (!souls.open || souls.sel !== id || souls.tab !== 'person') souls.select(id); const f = souls.el.querySelector('form:not([data-kind="find"])'); if (!f) return; f.q.value = text; souls.aloud = true; f.requestSubmit(); },
    onEvent: (e, d) => {
      if (e === 'off') { light(); return; } if (e === 'dark') { if (S.before === null) { S.before = getTime(); setTime(NIGHT); } } if (e === 'light') light();
      if (shop()) { const t = him.line(e, d); if (e === 'handsup') Inside.active.does('duck'); if (e === 'wave') Inside.active.does('wave'); const what = e === 'thing' ? `came in with ${d.text}` : WHAT[e]; if (what) sense.notes.tell('Howard', what, 'Kansas City'); return howardSays(t); }
      const id = nearest(); if (id === null || Dock.active) return; if (Inside.active) { if (LINES[e]) Inside.active.says(`${Inside.active.building.resident?.name || 'Somebody'} looks up.`); return; }
      if (e === 'thing') reacts.rules.react(id, 'curious', `They noticed ${d.text}`); else if (REACT[e]) reacts.rules.react(id, ...REACT[e]); if (e === 'wave') souls.act(id, 'wave', 2.4); if (e === 'handsup') souls.act(id, 'duck', 2); if (e === 'leanin') souls.act(id, 'lean', 2.5);
      if (e === 'leave') return say(`${soul(id).name} is watching the spot where you were.`);
      const t = e === 'arrive' ? sense.notes.recall() || 'Oh. There you are.' : e === 'thing' ? pick([`Is that ${d.text}?`, `I see you brought ${d.text}.`], id) : LINES[e] && pick(LINES[e], id); if (t) speak(id, t);
      const what = e === 'thing' ? `came in with ${d.text}` : WHAT[e]; if (what) witness(id, what);
    } });
  const him = new HowardSees(sense.notes);
  function light() { if (S.before !== null) { if (getTime() === NIGHT) setTime(S.before); S.before = null; } } // if you changed the time yourself, yours stays
  /** They saw it. A few seconds later, so does somebody they know. */
  function witness(id, what) { sense.notes.tell(soul(id).name, what, 'Kansas City'); const near = new Set(souls.near.map((e) => e.s.id)), all = (ties(id) || []).filter((q) => q.kind !== 'rival'), to = all.find((q) => near.has(q.id) && !S.told.has(q.id)) || all.find((q) => !S.told.has(q.id)); if (to) S.due.push({ at: S.t + 8, from: id, to: to.id, kind: to.kind, what }); }
  return { sense, him, S, nearest,
    /** Every frame outdoors. Returns how far to lower the walking camera. */
    update(dt, still) {
      S.t += dt; S.drop += ((sense.on && !still && sense.body.pose === 'duck' ? 0.8 : 0) - S.drop) * Math.min(1, dt * 7);
      while (S.due[0] && S.due[0].at <= S.t) { const q = S.due.shift(); S.told.set(q.to, { by: q.from, what: q.what, said: false }); sense.notes.tell(soul(q.to).name, q.what, 'Kansas City'); say(`${soul(q.from).name} told ${soul(q.to).name} (${q.kind}): you ${q.what}.`); }
      const id = S.told.size && !S.due.some((q) => S.t > q.at - 2) ? nearest() : null, g = id !== null && S.told.get(id); if (g && !g.said) { g.said = true; reacts.rules.react(id, 'curious', 'They heard about you'); speak(id, `${soul(g.by).name} told me about you. Said you ${g.what}.`); }
      return S.drop; },
    /** Every frame in a shop or home: what the room needs to know about you. */
    body: () => ({ drop: sense.on && sense.body.pose === 'duck' ? 0.75 : 0, lean: sense.here && sense.body.pose === 'leanin' ? 1 : 0, x: sense.here ? sense.body.x : 0, dark: sense.on && sense.room.dark }) };
}
