// The Oracle at the board: Howard Rice, chess master of the universe.
//  · FlowMomentumEngine — streaks, 1/2/4/8x multipliers, flow meter, overdrive, XP and ranks
//  · OracleCommentaryEngine — Howard's table talk (playful trash talk, never cruel)
//  · OracleProsodyEngine — reads the game's story and speaks whole paragraphs in four
//    moods (SYMPHONIC_FLOW, TRAGIC_OVERREACH, DESPERATE_IMPROVISATION, SERENE_DOMINANCE),
//    sentence by sentence, ducking the music while he talks
//  · OracleTypographyHUD — the subtitles, word by word
//  · HowardMemory — what Howard remembers about you, kept only in this browser
// XP and ranks are practice bragging rights: nothing to buy, win or redeem.

export const RANKS = [
  { name: 'NEOPHYTE OF THE GRID', xp: 0 },
  { name: '18TH & VINE TACTICIAN', xp: 1500 },
  { name: 'BRONZE ARCHITECT', xp: 5000 },
  { name: 'CYBER-GRIOT MASTER', xp: 15000 },
  { name: 'SOVEREIGN ORACLE', xp: 40000 },
];
export function rankFor(xp) { let r = RANKS[0]; for (const k of RANKS) if (xp >= k.xp) r = k; const i = RANKS.indexOf(r); return { ...r, index: i, next: RANKS[i + 1] || null }; }

/** Move quality from the engine's eyes: centipawns lost versus the best move. */
export function grade(loss, isBest) {
  if (isBest || loss <= 10) return 'brilliant';
  if (loss <= 30) return 'good';
  if (loss <= 80) return 'inaccuracy';
  if (loss <= 200) return 'mistake';
  return 'blunder';
}
const GRADE_XP = { brilliant: 60, good: 30, inaccuracy: 8, mistake: 0, blunder: 0 };

export class FlowMomentumEngine {
  constructor(store = null) {
    this.store = store; this.streak = 0; this.flow = 0; this.overdrive = 0; this.xp = 0; this.best = 0; this.listeners = [];
    try { const s = JSON.parse(store?.getItem('bb-chess-flow') || '{}'); this.xp = +s.xp || 0; this.best = +s.best || 0; } catch { /* fresh */ }
  }
  get multiplier() { return this.streak >= 10 ? 8 : this.streak >= 6 ? 4 : this.streak >= 3 ? 2 : 1; }
  get rank() { return rankFor(this.xp); }
  on(fn) { this.listeners.push(fn); }
  emit(e) { this.listeners.forEach((f) => f(e)); }
  /** Feed one of the player's moves. Returns {gained, rankUp, overdrive}. */
  record(quality, { capture = false, check = false, mate = false } = {}) {
    const before = this.rank.index;
    if (quality === 'brilliant' || quality === 'good') { this.streak++; this.flow = Math.min(1, this.flow + (quality === 'brilliant' ? .2 : .12)); }
    else if (quality === 'inaccuracy') { this.streak = Math.max(0, this.streak - 1); this.flow = Math.max(0, this.flow - .1); }
    else { this.streak = 0; this.flow = Math.max(0, this.flow - .45); this.overdrive = 0; }
    let gained = (GRADE_XP[quality] + (capture ? 10 : 0) + (check ? 10 : 0) + (mate ? 300 : 0)) * this.multiplier;
    let started = false;
    if (this.flow >= 1 && !this.overdrive) { this.overdrive = 8; started = true; }   // eight moves of overdrive
    if (this.overdrive) { gained *= 2; if (!started) this.overdrive--; if (!this.overdrive) this.flow = .6; }
    this.xp += gained; this.best = Math.max(this.best, this.streak); this.save();
    const res = { gained, quality, streak: this.streak, multiplier: this.multiplier, flow: this.flow, overdrive: started, rankUp: this.rank.index > before ? this.rank : null };
    this.emit(res); return res;
  }
  bonus(xp) { const before = this.rank.index; this.xp += xp; this.save(); const r = { gained: xp, rankUp: this.rank.index > before ? this.rank : null }; this.emit(r); return r; }
  decay(dt) { if (!this.overdrive) this.flow = Math.max(0, this.flow - dt * .004); }
  reset() { this.streak = 0; this.flow = 0; this.overdrive = 0; }
  save() { try { this.store?.setItem('bb-chess-flow', JSON.stringify({ xp: this.xp, best: this.best })); } catch { /* storage off */ } }
}

/* ---------------- Howard's memory of you (this browser only) ---------------- */
export class HowardMemory {
  constructor(store = null) {
    this.store = store; this.m = { games: 0, wins: 0, losses: 0, draws: 0, firstMoves: {}, last: null, bestMoment: '', met: 0 };
    try { Object.assign(this.m, JSON.parse(store?.getItem('bb-howard-memory') || '{}')); } catch { /* fresh */ }
  }
  save() { try { this.store?.setItem('bb-howard-memory', JSON.stringify(this.m)); } catch { /* ignore */ } }
  meet() { this.m.met++; this.save(); }
  result(r, opening, firstMove) {
    this.m.games++; if (r === 'win') this.m.wins++; else if (r === 'loss') this.m.losses++; else this.m.draws++;
    if (firstMove) this.m.firstMoves[firstMove] = (this.m.firstMoves[firstMove] || 0) + 1;
    this.m.last = { r, opening: opening || '', at: Date.now() }; this.save();
  }
  moment(text) { this.m.bestMoment = String(text).slice(0, 80); this.save(); }
  favourite() { return Object.entries(this.m.firstMoves).sort((a, b) => b[1] - a[1])[0]?.[0] || ''; }
  forget() { this.m = { games: 0, wins: 0, losses: 0, draws: 0, firstMoves: {}, last: null, bestMoment: '', met: 0 }; this.save(); }
  greeting() {
    const m = this.m;
    if (!m.games) return m.met > 1 ? 'Back at my board. Sit down — this time we finish a game.' : 'Welcome to my board. I am Howard. Gold moves first, and gold is you.';
    const rec = `${m.wins} for you, ${m.losses} for me${m.draws ? `, ${m.draws} shared` : ''}`;
    const fav = this.favourite();
    if (m.last?.r === 'win') return `You beat me last time${m.last.opening ? ` out of the ${m.last.opening}` : ''}. I have not slept. ${rec}. Let's go.`;
    if (m.last?.r === 'loss') return `Back for more? I remember that last one. ${rec}.${fav ? ` Let me guess — ${fav} again?` : ''}`;
    return `We split the point last time. ${rec}. Somebody has to win tonight.`;
  }
}

/* ---------------- table talk ---------------- */
const pick = (arr, seed = Math.random()) => arr[Math.floor(seed * arr.length) % arr.length];
export const LINES = {
  brilliant: ['Now that is a move. Who taught you that?', 'Okay. Okay. I see you.', 'Clean. That is grandmaster ink.', 'The grid just lit up for that one.'],
  good: ['Solid.', 'Respectable. Keep going.', 'Sound move. The city approves.', 'Mm-hm.'],
  inaccuracy: ['Hmm. There was more on the table.', 'Not bad, not your best.', 'You left a little gravy on that plate.'],
  mistake: ['Ooh. I am going to remember that.', 'You sure about that one?', 'Thank you kindly.'],
  blunder: ['Say goodnight to that piece.', 'That is a gift, and I accept gifts.', 'Oh, baby. No.', 'I would take that back if this were the practice room. It is the practice room. Still — no.'],
  capture: ['That is mine now.', 'Into the crate it goes.', 'Collected.'],
  check: ['Check. Mind your king.', 'Knock knock.', 'Check — the house is calling.'],
  mated: ['Checkmate. Shake my hand.', 'That is the record. Run it back?', 'Mate. The Oracle has spoken.'],
  mating: ['You got me. Checkmate. Respect.', 'Mate. I will be telling people about this.', 'Well played. My crown is yours tonight.'],
  thinking: ['Let me see…', 'Hmm, hmm, hmm.', 'Give me a second.', 'Interesting.'],
  overdrive: ['FLOW STATE. The whole skyline is yours.', 'Overdrive! Do not stop now.'],
  streak: ['Three clean in a row — double points.', 'Six! Quadruple.', 'Ten straight. Eight times. I am sweating.'],
  premove: ['Premoves, huh? Confident.'],
  draw: ['A draw. We both live to play again.'],
};
export class OracleCommentaryEngine {
  constructor(seed = Math.random) { this.rnd = seed; this.lastAt = -1e9; this.last = ''; }
  line(kind, now = Date.now(), force = false) {
    if (!force && now - this.lastAt < 2500) return null;
    const list = LINES[kind]; if (!list) return null;
    let l = pick(list, this.rnd()); if (l === this.last && list.length > 1) l = list[(list.indexOf(l) + 1) % list.length];
    this.last = l; this.lastAt = now; return l;
  }
}

/* ---------------- prosody: the story so far, in Howard's voice ---------------- */
export const ARCHETYPES = {
  SYMPHONIC_FLOW: { rate: 1.02, pitch: 1.05, pause: 260, colour: '#9fe8d8' },
  TRAGIC_OVERREACH: { rate: .9, pitch: .85, pause: 520, colour: '#ff9a8a' },
  DESPERATE_IMPROVISATION: { rate: 1.12, pitch: .98, pause: 180, colour: '#ffcf6e' },
  SERENE_DOMINANCE: { rate: .86, pitch: .8, pause: 600, colour: '#c8b6ff' },
};
/**
 * Decides the mood from the evaluation history (centipawns, from the player's side)
 * and the last moves' grades.
 */
export function narrative(evals, grades) {
  const now = evals.at(-1) ?? 0, before = evals.at(-4) ?? 0, peak = Math.max(0, ...evals.slice(-12));
  const last = grades.at(-1);
  if ((last === 'blunder' || last === 'mistake') && peak > 150 && now < peak - 200) return 'TRAGIC_OVERREACH';
  if (now < -250) return 'DESPERATE_IMPROVISATION';
  if (now > 120 && now >= before) return 'SYMPHONIC_FLOW';
  if (now < -120 && before < -120) return 'SERENE_DOMINANCE';
  return now >= 0 ? 'SYMPHONIC_FLOW' : 'SERENE_DOMINANCE';
}
const PARAGRAPHS = {
  SYMPHONIC_FLOW: [
    'Listen to that. Every piece you own is singing in the same key. {opening}You are not pushing wood any more — you are conducting. Keep the tempo and I will have to find something special.',
    'This is the good part. Your pieces breathe, your king sleeps, and every square I want, you already own. Do not get greedy. Flow is not speed. Flow is knowing.',
  ],
  TRAGIC_OVERREACH: [
    'You had me. You had me on the ropes. And then you reached — one square too far — and the whole bridge came down. That is chess, baby. The board forgives nothing.',
    'Remember this feeling. You were winning, so you stopped looking. The position did not change its mind. You did. Breathe. It is not over until the king lies down.',
  ],
  DESPERATE_IMPROVISATION: [
    'Down material, out of time, out of friends. Good. This is where players are made. Make it messy. Make me calculate. Every check is a question I have to answer.',
    'Nobody writes songs about the easy wins. Throw your pieces at my king. Find the swindle. The Oracle has lost from better positions than this.',
  ],
  SERENE_DOMINANCE: [
    'Quiet now. My pieces are where they should be and yours are asking each other for directions. I am not in a hurry. The pressure does the work.',
    'Feel that? That is the squeeze. No fireworks, no tricks. Just one better square after another until there is nowhere left to stand.',
  ],
};
export class OracleProsodyEngine {
  constructor({ onDuck = () => {}, hud = null, enabled = () => true } = {}) {
    this.onDuck = onDuck; this.hud = hud; this.enabled = enabled; this.speaking = false; this.queue = []; this.voice = null;
    const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null; this.synth = synth;
    const choose = () => { const vs = synth ? synth.getVoices() : []; this.voice = vs.find((v) => /en[-_]US/i.test(v.lang) && /male|daniel|alex|aaron|fred|guy|david|james/i.test(v.name)) || vs.find((v) => /^en/i.test(v.lang)) || null; };
    if (synth) { choose(); synth.addEventListener?.('voiceschanged', choose); }
  }
  paragraph(archetype, { opening = '' } = {}) {
    const p = pick(PARAGRAPHS[archetype] || PARAGRAPHS.SYMPHONIC_FLOW);
    return p.replace('{opening}', opening ? `Out of the ${opening}, ` : '');
  }
  /** Speaks text sentence by sentence in the given archetype; subtitles always show. */
  speak(text, archetype = 'SYMPHONIC_FLOW', { interrupt = false } = {}) {
    const a = ARCHETYPES[archetype] || ARCHETYPES.SYMPHONIC_FLOW;
    const sentences = String(text).match(/[^.!?—]+[.!?—]*\s*/g)?.map((s) => s.trim()).filter(Boolean) || [];
    if (interrupt) this.stop();
    for (const s of sentences) this.queue.push({ s, a, archetype });
    if (!this.speaking) this.next();
  }
  stop() { this.queue = []; try { this.synth?.cancel(); } catch { /* ignore */ } this.speaking = false; this.onDuck(false); this.hud?.clear(); }
  next() {
    const item = this.queue.shift();
    if (!item) { this.speaking = false; this.onDuck(false); setTimeout(() => { if (!this.speaking) this.hud?.clear(); }, 1800); return; }
    this.speaking = true; this.onDuck(true);
    this.hud?.show(item.s, item.a.colour, item.archetype);
    const done = () => setTimeout(() => this.next(), item.a.pause);
    if (!this.synth || !this.enabled() || typeof SpeechSynthesisUtterance === 'undefined') { setTimeout(done, 400 + item.s.length * 55); return; }
    const u = new SpeechSynthesisUtterance(item.s);
    u.rate = item.a.rate; u.pitch = item.a.pitch; if (this.voice) u.voice = this.voice;
    u.onboundary = (e) => { if (e.name === 'word' || e.charIndex >= 0) this.hud?.progress(e.charIndex); };
    u.onend = done; u.onerror = done;
    try { this.synth.speak(u); } catch { done(); }
  }
}

/** Subtitles: one sentence at a time, words light up as Howard says them. */
export class OracleTypographyHUD {
  constructor(el) { this.el = el; this.words = []; }
  show(sentence, colour, archetype) {
    if (!this.el) return;
    this.el.hidden = false; this.el.style.setProperty('--ink', colour); this.el.dataset.mood = archetype;
    const who = Object.assign(document.createElement('b'), { textContent: 'HOWARD' });
    this.words = []; let at = 0;
    const line = document.createElement('span');
    for (const w of sentence.split(/(\s+)/)) { const span = document.createElement('span'); span.textContent = w; span.dataset.at = String(at); at += w.length; line.append(span); if (w.trim()) this.words.push(span); }
    this.el.replaceChildren(who, line);
    this.words.forEach((s, i) => { s.style.animationDelay = `${i * 70}ms`; });
  }
  progress(charIndex) { for (const s of this.words) s.classList.toggle('said', +s.dataset.at <= charIndex); }
  clear() { if (this.el) { this.el.hidden = true; this.el.replaceChildren(); } }
}
