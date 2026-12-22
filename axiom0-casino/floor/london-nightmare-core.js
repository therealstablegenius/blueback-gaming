/**
 * Kansas City Werewolf in London — the Nine Nightmares (story + rules, no rendering, runs in Node tests).
 * London has folded: places from all over the city have slid onto the wolf's route. One nightmare waits on the way
 * to each of the nine stages. They are optional: the nine stages work exactly as before if you run past them.
 * What you win carries to the end: the Tuning Fork (4) cracks the anchors, the silver rub (5) hurts the Beast.
 * Positions are where the fold dropped each scene, on open ground near the route; `fact` lines are true.
 */
import { GNCInterceptGuidance } from './gnc-apn-guidance.js';
const TAU = Math.PI * 2, FOLD_ANGLE = 47 * Math.PI / 180;
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const NIGHTMARES = [
  { id: 1, kind: 'pub', lat: 51.5122, lon: -0.1228, r: 34, reward: 40, item: 'BRASS CLAWS',
    title: "THE SLAUGHTERED LAMB'S COUSIN", place: 'Soho, folded into Covent Garden',
    goal: 'Run for the door with the lamp lit. Three doors gets you out.',
    say: "A Soho pub, one street too far east. The barfly doesn't look up. The Empire never ended, mate. It just moved into the plumbing. Then your knuckles split like ballpark franks and the claws come through, brass. The regulars turn round. Their faces are smooth as wet clay. Somebody rings last orders.",
    win: "Out into the alley. Every corridor in that pub turned forty-seven degrees, and you still owe for the pint. The claws stay out.",
    lose: "Time, gentlemen, please. The pub folds shut and puts you back on the pavement.",
    fact: "Soho is widely believed to take its name from a hunting cry. The area was hunting ground before it was streets." },
  { id: 2, kind: 'dishes', lat: 51.5092, lon: -0.1262, r: 36, reward: 45,
    title: 'THE NEON MIND-EATER', place: 'Piccadilly Circus, folded over Trafalgar Square',
    goal: 'Hold E at each of the three dishes. Stay out of its gaze: it fills the Sanity bar.',
    say: "Every screen in Piccadilly Circus is showing one house: yours, on Troost Avenue, live, porch light on. Your late grandfather is on the line in the red phone box. Never trust a city that doesn't put mustard on its brisket, boy. Above the statue, something with too many eyes is broadcasting a headache to nine million people. The commuters assume it's an advert.",
    win: "Three dishes down and the screens go black. Your grandfather gets the last word. Good boy. Now mind the buses.",
    lose: "The headache wins this one. You wake up on the steps with a tourist taking your picture.",
    fact: "The statue everyone calls Eros is the Shaftesbury Memorial Fountain, unveiled in 1893, and the figure is usually identified as his brother, Anteros." },
  { id: 3, kind: 'tube', lat: 51.5018, lon: -0.1172, r: 40, reward: 50,
    title: 'THE BAKERLOO GULLET', place: 'A platform that closed and kept eating',
    goal: 'Press E to growl and see the live rails. Follow the hound. The crawler hears every growl.',
    say: "The tiles on this platform are breathing. A train pulls in with no driver, full of silent Victorians reading tomorrow's paper. A skeleton hound with three eyes and a red and gold collar trots off down the tunnel and looks back. Mind the gap. The gap minds you.",
    win: "Daylight, or London's version of it. The hound sits, scratches with a leg it hasn't got, and is gone. There is a good service on all other lines.",
    lose: "The tunnel swallows, and coughs you back up on the platform. We apologise for any inconvenience.",
    fact: "The Bakerloo line opened in 1906. Its name squashes together Baker Street and Waterloo, the two places it was built to join." },
  { id: 4, kind: 'museum', lat: 51.5103, lon: -0.1142, r: 34, reward: 55, item: 'BRONZE TUNING FORK OF UR',
    title: 'THE CURSED TAXIDERMY', place: 'The British Museum, folded into Somerset House',
    goal: 'The Fork hums higher as you get close. Hold E to open its case. Wrong cases have lions in them.',
    say: "The Great Court at midnight, and the glass is breaking from the inside. There's a plaque by the wolf idol. Stolen fair and square in 1884. Please do not feed. The same moon that's changing you is changing the exhibits. One of these cases is humming.",
    win: "The Bronze Tuning Fork of Ur. Four thousand years old and still in tune. You're the first visitor in history to leave here with something that wasn't yours, and get told off for it.",
    lose: "The lions put you back in the visitor queue.",
    fact: "The British Museum was founded in 1753 and opened to the public in 1759, free of charge. The Great Court got its glass roof in 2000." },
  { id: 5, kind: 'cart', lat: 51.5126, lon: -0.1155, r: 40, reward: 60, item: 'SILVER DRY RUB',
    title: 'THE MIDNIGHT BARBECUE STAND', place: 'Camden Lock, folded onto Aldwych',
    goal: 'Guard the cart. Swipe with E (or a bare-handed punch) when a wraith is close. Three waves.',
    say: "One neon cart, glowing in the rain. K C Smokes and Burnt Ends. The pitmaster looks a lot like a retired janitor from back home. He hands you a rib sandwich in foil. Eat up. You can't fight a four-dimensional demon on an empty stomach, and what they call barbecue here is a sausage in a car park. Now keep that fog off my fire. This rub needs ten minutes and some silver.",
    win: "He works the silver rub into your claws. That'll hold. Beast won't like it. And son, there's a fella from Peckham does a decent brisket. Don't tell him I said so.",
    lose: "The fire goes out. The pitmaster sighs and reaches for the matches. Again. From the top.",
    fact: "Camden Lock Market began in 1974 with a few craft stalls beside the Regent's Canal, which had carried goods across north London since 1820." },
  { id: 6, kind: 'gallery', lat: 51.5125, lon: -0.0984, r: 36, reward: 60,
    title: 'THE WHISPERING GALLERY', place: "St Paul's Churchyard, turned on its side",
    goal: 'Light the eight lamps in order, round the ring. Jump the shockwaves: a hit puts one lamp out.',
    say: "Three hundred years of whispered prayers, all coming back at once, all at full volume. Down is now sideways. A ring of dead bishops is chanting in a drowned language with a bit of rhyming slang thrown in. Would you Adam and Eve it. Run the ring, wolf. Don't stop to listen.",
    win: "The last lamp catches and the dome breathes out. For one second it's quiet enough to hear a single whisper from the far wall. It's yours. It says, go home.",
    lose: "The roar rolls you back to the churchyard steps.",
    fact: "A whisper against the wall of the Whispering Gallery at St Paul's can be heard on the far side of the dome. It's 257 steps up." },
  { id: 7, kind: 'forms', lat: 51.5088, lon: -0.0800, r: 34, reward: 65, item: 'MASTER LEDGER KEY',
    title: 'THE BUREAUCRACY OF THE DAMNED', place: 'The White Tower, Window Closed',
    goal: 'Go to the window that is lit and hold E for your stamp. Five stamps. Swipe the clockwork ravens.',
    say: "Take a ticket. Yours is number one thousand and sixty-six. Now serving, four. Lord Blackwood doesn't look up from the mahogany. Nothing personal, old chap. Howard sold your soul on, and it was bundled into a subprime mortgage back in 2008. Sign on the dotted line and do hold still.",
    win: "Stamped, countersigned, in triplicate. While Blackwood hunts for his pen, the Master Ledger Key goes in your pocket. He'll notice in six to eight weeks.",
    lose: "Wrong form. Back of the queue. Even the damned tut.",
    fact: "The Tower of London wasn't only a prison. For more than five hundred years, until the early 1800s, the Royal Mint made the kingdom's coins there." },
  { id: 8, kind: 'bridge', lat: 51.5096, lon: -0.0985, r: 999, reward: 75,
    title: 'THE MILLENNIUM BRIDGE GAUNTLET', place: 'North end, heading south',
    goal: 'SPRINT south. Dodge or jump the broken plates. Do not look back.',
    say: "Behind you London is going down the plughole, fog and phone boxes and all. Ahead, for a second, the south bank shows you the streetlights on Troost. Then the Thames stands up. It has a lot of eyes, and every one of them has picked you. Run.",
    win: "The bridge goes behind you like a dropped tray. On the south bank, a man with a flat white says, it always did wobble. The way to the Fold is open.",
    lose: "The river takes the bridge, the bridge takes you, and the tide puts you back on the north steps. Again.",
    fact: "The Millennium Bridge opened in June 2000 and closed two days later because it swayed under walkers. Engineers fitted dampers and it reopened in 2002." },
  { id: 9, kind: 'beast', lat: 51.5005, lon: -0.1275, r: 999, reward: 150,
    title: 'THE BEAST IN THE DINER', place: 'Inside the Fold',
    goal: 'Break the three anchors, then beat your own shadow. The Fork and the silver rub do the heavy work.',
    say: "A nineteen fifties diner, floating in dead stars and clock faces. In the back booth sits you, twelve feet tall, on a silver chain, and Howard is holding the other end. It speaks in your voice. Why go back to paying rent and shovelling snow, when we can howl at dead stars forever?",
    win: "Because they don't have burnt ends in outer space, man. And I left my good jacket at home. The chain goes slack. The Beast folds itself up small and climbs back in where it belongs. Now ring the bell.",
    lose: '',
    fact: "Big Ben cracked in 1859, a few months after it first rang. They turned the bell and fitted a lighter hammer, and it has struck with a slightly odd note ever since." },
];

/** London's nine, or another city's: same rules and rewards, that city's places and words (merged by id). */
export function cityNightmares(overrides) {
  if (!overrides) return NIGHTMARES;
  const by = new Map(overrides.map((o) => [o.id, o]));
  return NIGHTMARES.map((n) => ({ ...n, ...(by.get(n.id) || {}) }));
}

/** A raven's dive: fast, but it can only turn so hard, so a late sidestep beats it and running straight doesn't. */
export const RAVEN = Object.freeze({ speed: 12, turn: 22, dive: 2.6 });
export function flyRaven(f, p, dt, k = 1) {
  if (!f.gnc) { f.gnc = new GNCInterceptGuidance(4); f.t3 = new Float64Array(3); f.p3 = new Float64Array(3); f.v3 = new Float64Array(3); f.air = 0; }
  const g = f.gnc, sp = RAVEN.speed * k; f.t3[0] = p.x; f.t3[2] = p.z; f.p3[0] = f.x; f.p3[2] = f.z;
  if (f.air <= 0) { const d = hyp(f, p) || 1; g.reset(); f.v3[0] = (p.x - f.x) / d * sp; f.v3[2] = (p.z - f.z) / d * sp; f.air = RAVEN.dive; }
  g.updateTargetTrack(f.t3, dt); const a = g.computeCommand(f.p3, f.v3, RAVEN.turn);
  f.v3[0] += a[0] * dt; f.v3[2] += a[2] * dt; const v = Math.hypot(f.v3[0], f.v3[2]) || 1; f.v3[0] *= sp / v; f.v3[2] *= sp / v;
  f.x += f.v3[0] * dt; f.z += f.v3[2] * dt; f.air -= dt; return f.air <= 0; // true: the dive is spent
}

export class NightmareRun {
  /** toMeters(lat, lon) → {x, z}; fold = {x, southZ} (southZ is the Fold's mouth, north is -z). */
  constructor(toMeters, fold, rng = Math.random, overrides = null) {
    this.rng = rng; this.fold = fold;
    this.scenes = cityNightmares(overrides).map((n) => {
      const p = toMeters(n.lat, n.lon);
      if (n.kind === 'bridge') return { ...n, x: p.x, z: p.z - 134, cz: p.z };
      if (n.kind === 'beast') return { ...n, x: fold.x, z: fold.southZ - 4 };
      return { ...n, x: p.x, z: p.z };
    });
    this.reset();
  }
  /** The fold tightens with every nightmare you survive (0 to 1): the creatures get up to 15% quicker. */
  get fold01() { return Math.min(1, this.done.size / 8); }
  reset() { this.last = null; this.at = null; this.debt = 0; this.pressed = false; this.vel = { x: 0, z: 0 }; this.done = new Set(); this.items = new Set(); this.active = null; this.cool = 0; this.iframes = 0; this.swipeCd = 0; this.held = 0; }
  get whole() { return this.done.has(9); }
  /** The nightmare the map should point at: the one on the way to the current stage. */
  next(stage) { const s = this.scenes[Math.min(8, stage)]; return s && s.kind !== 'beast' && !this.done.has(s.id) ? s : null; }
  /** True while the wave inside the Fold should wait for the duel (75 seconds at most). */
  get holdsWave() { return !!this.active && this.active.s.kind === 'beast' && this.held < 75; }

  start(s) {
    const a = this.active = { s, t: 0, nodes: [], foes: [], step: 0, meter: 0, hold: 0, prompt: '', count: '' };
    const ringAt = (n, r, kind, off = 0) => { for (let i = 0; i < n; i++) { const q = off + i / n * TAU; a.nodes.push({ x: s.x + Math.cos(q) * r, z: s.z + Math.sin(q) * r, kind, lit: false, done: false }); } };
    const foe = (kind, r, q, speed) => a.foes.push({ kind, x: s.x + Math.cos(q) * r, z: s.z + Math.sin(q) * r, hx: 0, hz: 0, speed, alive: true, wait: 0 });
    if (s.kind === 'pub') { ringAt(3, 11, 'door'); this.pickDoor(a); for (let i = 0; i < 5; i++) foe('regular', 17, i / 5 * TAU + 0.4, 2.8); }
    if (s.kind === 'dishes') { ringAt(3, 14, 'dish', 0.5); a.gaze = 0; }
    if (s.kind === 'tube') {
      for (let i = 0; i < 5; i++) a.nodes.push({ x: s.x + (i % 2 ? 9 : -9), z: s.z + 12 - i * 6, kind: 'hound', lit: i === 0, done: false });
      a.rails = [];
      for (let k = 0; k < 400 && a.rails.length < 16; k++) {
        const p = { x: s.x + (this.rng() - 0.5) * 24, z: s.z + (this.rng() - 0.5) * 28 };
        if (hyp(p, s) > 3.5 && a.nodes.every((n) => hyp(n, p) > 3.2) && a.rails.every((o) => hyp(o, p) > 3.6)) a.rails.push(p);
      }
      a.echo = 0; foe('crawler', 18, 2, 4.2);
    }
    if (s.kind === 'museum') { ringAt(6, 12, 'case'); a.real = Math.floor(this.rng() * 6); a.hum = 0; }
    if (s.kind === 'cart') { a.hp = 6; a.wave = 0; }
    if (s.kind === 'gallery') { ringAt(8, 13, 'lamp', -Math.PI / 2); a.nodes[0].lit = true; a.shock = -1; a.shockT = 2; }
    if (s.kind === 'forms') { ringAt(3, 10, 'window', Math.PI / 6); this.pickWindow(a, -1); for (let i = 0; i < 3; i++) foe('raven', 15, i / 3 * TAU, 7); a.foes.forEach((f, i) => { f.wait = 3 + i * 1.6; }); }
    if (s.kind === 'bridge') { a.chaser = s.z - 34; for (let i = 0; i < 9; i++) a.nodes.push({ x: s.x + (this.rng() < 0.5 ? -1.5 : 1.5), z: s.z + 26 + i * 26, kind: 'gap', lit: true, done: false }); }
    if (s.kind === 'beast') {
      [[2.8, 9], [-2.8, 16], [2.8, 23]].forEach(([dx, dz]) => a.nodes.push({ x: this.fold.x + dx, z: this.fold.southZ - dz, kind: 'anchor', lit: true, done: false }));
      a.foes.push({ kind: 'beast', x: this.fold.x, z: this.fold.southZ - 31, speed: 5, alive: true, wait: 0, hp: this.items.has('SILVER DRY RUB') ? 3 : 6 }); this.held = 0;
    }
  }
  pickDoor(a) { const was = a.nodes.findIndex((n) => n.lit); let k; do k = Math.floor(this.rng() * 3); while (k === was); a.nodes.forEach((n, i) => { n.lit = i === k; }); a.lamp = 0; }
  pickWindow(a, was) { let k; do k = Math.floor(this.rng() * 3); while (k === was); a.nodes.forEach((n, i) => { n.lit = i === k; }); }

  /** Same rules on every device: always 60 steps a second, whatever the screen does. Between frames the player moves in a straight line. */
  advance(dt, p) {
    const STEP = 1 / 60, ev = []; this.pressed = this.pressed || !!p.swipe; this.debt = Math.min(0.1, (this.debt || 0) + dt);
    const from = this.at || p, n = Math.floor(this.debt / STEP + 1e-6); this.debt = Math.max(0, this.debt - n * STEP); if (!n) return ev;
    const far = Math.hypot(p.x - from.x, p.z - from.z) > 6; // a teleport, not a run
    for (let i = 1; i <= n; i++) {
      const k = far ? 1 : i / n; ev.push(...this.update(STEP, { ...p, x: from.x + (p.x - from.x) * k, z: from.z + (p.z - from.z) * k, swipe: this.pressed })); this.pressed = false;
      if (ev.some((e) => e.t === 'warp')) break;
    }
    this.at = { x: p.x, z: p.z }; return ev;
  }

  /** p: {x, z, feet, interact, swipe (edge), stage (0-8), onFoot, inFold}. Returns events for the game to play. */
  update(dt, p) {
    const ev = [];
    if (this.last && dt > 0) { const vx = (p.x - this.last.x) / dt, vz = (p.z - this.last.z) / dt; if (Math.hypot(vx, vz) < 40) { this.vel.x += (vx - this.vel.x) * 0.2; this.vel.z += (vz - this.vel.z) * 0.2; } }
    this.last = { x: p.x, z: p.z };
    this.cool -= dt; this.iframes -= dt; this.swipeCd -= dt;
    if (!this.active) {
      if (!p.onFoot || this.cool > 0) return ev;
      const s = this.scenes.find((c) => !this.done.has(c.id) && (c.kind === 'beast' ? p.inFold : !p.inFold && c.id - 1 <= p.stage && hyp(c, p) < 7));
      if (!s) return ev;
      this.start(s); ev.push({ t: 'start', s });
    }
    const a = this.active, s = a.s;
    a.t += dt; a.prompt = '';
    const hurt = (n, from) => { if (this.iframes > 0) return false; this.iframes = 1.1; ev.push({ t: 'hurt', n, x: from.x, z: from.z }); return true; };
    const lose = () => { this.active = null; this.cool = 4; ev.push({ t: 'lose', s }); };
    const win = () => { this.active = null; this.cool = 2; this.done.add(s.id); if (s.item) this.items.add(s.item); ev.push({ t: 'win', s }); };
    if (s.kind === 'beast' ? !p.inFold : (!p.onFoot || p.inFold || hyp(s, p) > s.r)) { this.active = null; this.cool = 2; ev.push({ t: 'leave', s }); return ev; }
    // Hunters lead you (Howard's Hyper-GNC prototype: 35% intercept, 65% straight pursuit). Regulars and wraiths just walk.
    const chase = (f, to, sp = f.speed * (1 + 0.15 * this.fold01)) => {
      const d = hyp(f, to) || 1, lead = to === p && (f.kind === 'lion' || f.kind === 'beast') ? 0.35 * Math.min(1, d / sp) : 0;
      const tx = to.x + this.vel.x * lead, tz = to.z + this.vel.z * lead, q = Math.hypot(tx - f.x, tz - f.z) || 1, m = Math.min(q, sp * dt); f.x += (tx - f.x) / q * m; f.z += (tz - f.z) / q * m; return d;
    };
    const bounce = (f, r) => { const d = hyp(f, p) || 1; f.x = p.x + (f.x - p.x) / d * r; f.z = p.z + (f.z - p.z) / d * r; };
    const swipe = p.swipe && this.swipeCd <= 0; if (swipe) { this.swipeCd = 0.4; }
    const cut = (reach) => { if (!swipe) return []; const got = a.foes.filter((f) => f.alive && hyp(f, p) < reach * (p.reach || 1)); ev.push({ t: 'swipe', hit: got.length > 0 }); return got; };
    const holdAt = (n, need, label) => { // hold E beside a node
      if (hyp(n, p) > 2.8) return false; a.prompt = `HOLD [E] — ${label}`; a.holding = true;
      if (a.on !== n) { a.on = n; a.hold = 0; } if (p.interact) a.hold += dt / need;
      if (a.hold < 1) return false; a.hold = 0; a.on = null; return true;
    };
    a.holding = false;

    if (s.kind === 'pub') {
      a.count = `DOORS ${a.step}/3`; a.lamp += dt; if (a.lamp > 7) { this.pickDoor(a); ev.push({ t: 'tone', f: 300 }); }
      for (const f of a.foes) if (chase(f, p) < 1.4 && hurt(8, f)) bounce(f, 7);
      const n = a.nodes.find((d) => hyp(d, p) < 1.9);
      if (n && n.lit) {
        if (++a.step >= 3) win();
        else { a.nodes.forEach((d) => { const x = d.x - s.x, z = d.z - s.z, c = Math.cos(FOLD_ANGLE), q = Math.sin(FOLD_ANGLE); d.x = s.x + x * c - z * q; d.z = s.z + x * q + z * c; }); this.pickDoor(a); a.foes.forEach((f) => { f.speed += 0.6; }); ev.push({ t: 'good' }, { t: 'fold' }); }
      } else if (n) hurt(5, n);
    } else if (s.kind === 'dishes') {
      a.gaze = (a.gaze + dt * 0.7) % TAU;
      const q = Math.atan2(p.z - s.z, p.x - s.x), off = Math.abs(Math.atan2(Math.sin(q - a.gaze), Math.cos(q - a.gaze))), seen = off < 0.3 && hyp(s, p) > 3;
      a.meter += dt * (seen ? 0.22 : 1 / 80); a.seen = seen; a.count = `DISHES ${a.step}/3`;
      for (const n of a.nodes) if (!n.done && holdAt(n, 1.2, 'SMASH THE DISH')) { n.done = true; a.step++; ev.push({ t: 'good' }); }
      if (a.step >= 3) win(); else if (a.meter >= 1) { ev.push({ t: 'hurt', n: 12, x: s.x, z: s.z }); lose(); }
    } else if (s.kind === 'tube') {
      a.echo = Math.max(0, a.echo - dt); a.count = `HOUND ${a.step}/5`; a.prompt = a.echo > 0 ? '' : 'PRESS [E] — GROWL';
      const c = a.foes[0];
      if (swipe && a.echo <= 0.4) { a.echo = 1.8; c.go = { x: p.x, z: p.z }; ev.push({ t: 'growl' }); }
      if (c.go && chase(c, c.go) < 0.4) c.go = null;
      if (hyp(c, p) < 1.7 && hurt(14, c)) { bounce(c, 12); c.go = null; }
      for (const r of a.rails) if (hyp(r, p) < 1.3 && p.feet < 0.35 && hurt(10, r)) ev.push({ t: 'zap' });
      const n = a.nodes[a.step]; if (hyp(n, p) < 2.4) { n.lit = false; n.done = true; if (++a.step >= 5) win(); else { a.nodes[a.step].lit = true; ev.push({ t: 'good' }); } }
    } else if (s.kind === 'museum') {
      const real = a.nodes[a.real]; a.hum -= dt; a.count = `CASES OPENED ${a.step}`;
      if (a.hum <= 0) { a.hum = 0.45; ev.push({ t: 'tone', f: 220 + 700 * Math.max(0, 1 - hyp(real, p) / 26) }); }
      for (const f of a.foes) if (chase(f, p) < 1.7 && hurt(10, f)) bounce(f, 8);
      for (const f of cut(3.4)) bounce(f, 10);
      for (const n of a.nodes) if (!n.done && holdAt(n, 0.8, 'OPEN THE CASE')) {
        n.done = true; a.step++;
        if (n === real) { win(); break; }
        a.foes.push({ kind: 'lion', x: s.x + (n.x - s.x) * 1.5, z: s.z + (n.z - s.z) * 1.5, speed: 4.2, alive: true, wait: 0 }); ev.push({ t: 'bad' });
      }
    } else if (s.kind === 'cart') {
      if (!a.foes.some((f) => f.alive)) {
        if (a.wave >= 3) { win(); return ev; }
        a.wave++; const n = 3 + a.wave; a.foes = [];
        for (let i = 0; i < n; i++) { const q = this.rng() * TAU, r = 20 + this.rng() * 8; a.foes.push({ kind: 'wraith', x: s.x + Math.cos(q) * r, z: s.z + Math.sin(q) * r, speed: 2.2 + a.wave * 0.4, alive: true, wait: 0 }); }
        ev.push({ t: 'bad' });
      }
      a.count = `WAVE ${a.wave}/3 · CART ${a.hp}/6`; a.meter = 1 - a.hp / 6;
      for (const f of cut(3.8)) { f.alive = false; ev.push({ t: 'good' }); }
      for (const f of a.foes) if (f.alive && chase(f, s) < 1.8) { f.alive = false; a.hp--; ev.push({ t: 'bad' }); }
      if (a.foes.some((f) => f.alive && hyp(f, p) < 4)) a.prompt = 'SWIPE [E]';
      if (a.hp <= 0) lose();
    } else if (s.kind === 'gallery') {
      a.count = `LAMPS ${a.step}/8`; a.shockT -= dt; if (a.shockT <= 0) { a.shock = 0; a.shockT = 3.4; ev.push({ t: 'boom' }); }
      if (a.shock >= 0) {
        const was = a.shock; a.shock += 9 * dt; const d = hyp(s, p);
        if (d >= was && d < a.shock && p.feet < 0.35 && hurt(6, s) && a.step > 0) { a.nodes[a.step].lit = false; a.step--; a.nodes[a.step].done = false; a.nodes[a.step].lit = true; ev.push({ t: 'bad' }); }
        if (a.shock > 22) a.shock = -1;
      }
      const n = a.nodes[a.step]; if (hyp(n, p) < 2.4) { n.lit = false; n.done = true; if (++a.step >= 8) win(); else { a.nodes[a.step].lit = true; ev.push({ t: 'good' }); } }
    } else if (s.kind === 'forms') {
      a.count = `STAMPS ${a.step}/5`;
      for (const f of cut(3.6)) { f.wait = 6; f.air = 0; bounce(f, 14); }
      for (const f of a.foes) { f.wait -= dt; if (f.wait > 0) continue; const spent = flyRaven(f, p, dt, 1 + 0.15 * this.fold01), hit = hyp(f, p) < 1.3; if (hit) hurt(5, f); if (hit || spent) { f.air = 0; f.wait = hit ? 4 : 2.5; bounce(f, 14); } }
      a.nodes.forEach((n, i) => { if (this.active === a && holdAt(n, 0.9, n.lit ? 'GET YOUR STAMP' : 'THIS WINDOW IS CLOSED')) {
        if (n.lit) { if (++a.step >= 5) win(); else { this.pickWindow(a, i); ev.push({ t: 'stamp' }); } } else { a.step = Math.max(0, a.step - 1); ev.push({ t: 'bad' }); } } });
    } else if (s.kind === 'bridge') {
      const end = s.cz + 130; a.count = `${Math.max(0, Math.round(end - p.z))} m TO THE SOUTH BANK`; a.meter = Math.max(0, Math.min(1, 1 - (p.z - a.chaser) / 45));
      if (a.t > 2) a.chaser += 9 * dt;
      for (const n of a.nodes) if (Math.abs(n.z - p.z) < 1.3 && Math.abs(n.x - p.x) < 1.4 && p.feet < 0.35) hurt(8, n);
      if (p.z >= end) win(); else if (a.chaser > p.z - 1.5 || Math.abs(p.x - s.x) > 16 || p.z < s.z - 20) { ev.push({ t: 'hurt', n: 15, x: s.x, z: a.chaser }); ev.push({ t: 'warp', x: s.x, z: s.z - 9 }); lose(); }
    } else if (s.kind === 'beast') {
      this.held += dt; const b = a.foes[0], fork = this.items.has('BRONZE TUNING FORK OF UR'), left = a.nodes.filter((n) => !n.done).length;
      a.count = left ? `ANCHORS ${3 - left}/3` : `THE BEAST ${b.hp}`;
      for (const n of a.nodes) if (!n.done && (fork ? hyp(n, p) < 2.6 : holdAt(n, 1.6, 'BREAK THE ANCHOR'))) { n.done = true; ev.push({ t: 'anchor' }); }
      b.wait -= dt; if (b.wait <= 0) { if (chase(b, p) < 2.2) { hurt(9, b); b.wait = 1.6; } } else chase(b, { x: this.fold.x, z: this.fold.southZ - 31 }, 6);
      if (!left) { if (hyp(b, p) < 4.6) a.prompt = 'SWIPE [E]'; for (const f of cut(4.6)) { f.hp--; f.wait = 1; ev.push({ t: 'good' }); if (f.hp <= 0) { win(); break; } } }
    }
    if (!a.holding) a.hold = 0;
    return ev;
  }
}

/**
 * The werewolf itself — from Howard's KC Lycan prototypes (Dec 2026), numbers from the Unified Master: rage starts at 25, fills
 * slowly, a claw hit is worth 14, shifting needs 30, the wolf burns 6.5 a second, a howl costs 25 and reaches 16 m.
 */
export const LYCAN = Object.freeze({ start: 25, need: 30, fill: 2.2, burn: 6.5, hit: 14, stage: 20, howlCost: 25, howlR: 16, howlPush: 12, howlDmg: 45, howlHeal: 15, killHeal: 12, reach: 5.2, damage: 65, speed: 1.3, jump: 1.35, soak: 0.5, fov: 12 });
export class LycanForm {
  constructor() { this.reset(); }
  reset() { this.rage = LYCAN.start; this.on = false; this.howlCd = 0; }
  gain(n) { this.rage = Math.min(100, this.rage + n); }
  /** F. Returns 'wolf', 'human' or 'low' (not enough rage). */
  toggle() { if (this.on) { this.on = false; return 'human'; } if (this.rage < LYCAN.need) return 'low'; this.on = true; return 'wolf'; }
  /** G in wolf form. True when the howl goes out. */
  howl() { if (!this.on || this.rage < LYCAN.howlCost || this.howlCd > 0) return false; this.rage -= LYCAN.howlCost; this.howlCd = 1; return true; }
  /** Returns true on the frame the rage runs out and the wolf turns back. */
  update(dt) {
    this.howlCd -= dt;
    if (!this.on) { this.gain(LYCAN.fill * dt); return false; }
    this.rage -= LYCAN.burn * dt; if (this.rage > 0) return false;
    this.rage = 0; this.on = false; return true;
  }
}

/**
 * The rising moon (London only). It is drawn from the stage you are on, so it adds nothing new to the run's state or
 * its seals. It clears the rooftops at Stage 1, is full when Stage 5 opens (`full`, the 0-based stage index), and keeps
 * climbing to `top` degrees by the bell. At full moon the wolf comes out: same LycanForm, same Unified Master numbers.
 */
export const MOON = Object.freeze({ full: 4, low: 14, high: 52, top: 70, az: 118 });
/** stage: 0-8 (9 when the run is done); progress: 0-1 through that stage's task. Returns { rise (0-1, full at 1), el, az } in degrees. */
export function moonAt(stage, progress = 0) {
  const s = Math.max(0, Math.min(9, (stage | 0) + Math.max(0, Math.min(1, +progress || 0))));
  const rise = Math.min(1, s / MOON.full), after = Math.max(0, s - MOON.full) / (9 - MOON.full);
  return { rise, full: rise >= 1, el: MOON.low + (MOON.high - MOON.low) * rise + (MOON.top - MOON.high) * after, az: MOON.az };
}
