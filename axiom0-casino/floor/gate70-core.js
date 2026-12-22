/**
 * THE LAST EXIT · I-70 UNDEAD — rules, missions and story. Pure logic: no DOM, no network, no money. Play credits only.
 * Road space: s = metres along the road, d = metres right of the centre line (lanes at -5.25, -1.75, 1.75, 5.25).
 * Everything random comes from the injected rng so a run replays the same.
 * All characters and lines are original. Dracula is a public-domain character; the other names are invented.
 */
export const LANES = [-5.25, -1.75, 1.75, 5.25];
export const ROAD_HALF = 7.2;
export const TOP = 62, NITRO_BOOST = 24;
/** Looping stretches wrap by whole periods so the road (which repeats every PERIOD metres) never jumps. */
export const PERIOD = 1600;

/** Mission table. goal: kills | reach | escort | hold | boss. spawn rows: [kind, minGap s, maxGap s, maxAlive]. */
export const MISSIONS = [
  { id: 1, city: 'KANSAS CITY, MO', place: '27th Street', title: 'THE BLOCK IS HAUNTED', cue: 'Poe: the message in the bottle',
    goal: 'kills', n: 6, length: 3200, sky: 0x1a1030, fog: 0x2a1840, ground: 0x1a2616, limit: 150,
    spawn: [['thrall', 4.5, 7, 3], ['civilian', 3, 5, 4]],
    intro: [['HOWARD', "Twenty-seventh Street, eleven at night, and somebody has parked a hearse on my block. Nobody parks a hearse on my block. That is a rule. It is not written down but it is a rule."],
      ['ODESSA', "Baby, the CB says the dead are cruising. Run them off your street and mind the living, they've had a long day."]],
    lines: [[300, 'ODESSA', "Stakes on the spacebar, horn on Q. If you honk at a ghost it does not care, but the bats do."], [1400, 'HOWARD', "The funny part is the neighbors waved. This is how you know a block is old."], [2500, 'ODESSA', "Six down and the street gets its quiet back. Do not hit the man with the lawn chair."]],
    outro: "Six hearses and nobody called the police, which is how you know the police were already in the ditch. A postcard is stuck in your wiper. The stamp says Transylvania. The message says: EAST. SINCE YOU ASKED.",
    twist: "The postcard is in your own handwriting." },
  { id: 2, city: 'ST. LOUIS, MO', place: 'The Gateway Arch', title: 'THE DOOR THAT IS ONLY A DOOR', cue: 'Clark Ashton Smith: a doomed voyage',
    goal: 'escort', length: 3800, sky: 0x0e1a2e, fog: 0x1d2c44, ground: 0x182818, limit: 170,
    spawn: [['thrall', 4, 6.5, 3], ['wolf', 9, 14, 2], ['civilian', 3, 5, 4]], ally: { name: 'THE ARCH TOUR BUS', hp: 60 },
    intro: [['HOWARD', "They want me to walk a tour bus of forty retirees past the Arch before midnight. The Arch is a door. Everybody knows it is a door. It just does not open unless someone leaves it ajar."],
      ['ODESSA', "Keep the bus alive, baby. They have a bus driver named Gerald and Gerald has seen too much already."]],
    lines: [[500, 'GERALD', "Folks, to your left, a wolf. To your right, another wolf. The gift shop is closed."], [2000, 'HOWARD', "It is hard to be dramatic at forty-five miles an hour behind a bus."], [3300, 'ODESSA', "The Arch hums when it is nervous. Do not look up."]],
    outro: "The bus rolls under the Arch and every retiree applauds, because nobody told them. Something on the far side of the sky takes a very small step backward.",
    twist: "Gerald is not on the roster. Gerald was never on the roster." },
  { id: 3, city: 'INDIANAPOLIS, IN', place: 'Speedway', title: 'FIVE HUNDRED LAPS OF HELL', cue: 'Frank Belknap Long: the black, dead thing',
    goal: 'reach', length: 5200, sky: 0x201018, fog: 0x3a1c28, ground: 0x241a1a, limit: 160, laps: 3,
    spawn: [['hearse', 6, 9, 2], ['thrall', 3.5, 5.5, 4], ['bat', 11, 16, 1]],
    intro: [['HOWARD', "Three laps. The prize is a milk bottle and the right to keep your soul. I would have taken the milk."],
      ['ODESSA', "The black flag is a tire iron in a good suit. Floor it, Howard. And please don't drink the milk."]],
    lines: [[900, 'ODESSA', "Nitro on Shift. It runs out and then it is just you and your opinions."], [2800, 'HOWARD', "Lap two and the grandstand is cheering for the other guy."], [4400, 'ODESSA', "One more and they open the gate to the infield. Do not go in the infield."]],
    outro: "Third checker, and the grandstand is empty except for one man in a cape who claps exactly twice, which is two more claps than the situation calls for.",
    twist: "He gives you a program. Your name is already printed in the field." },
  { id: 4, city: 'COLUMBUS, OH', place: 'Corn country', title: 'THE BUCKEYE BLOOD DRIVE', cue: 'Laird Barron: noir with a cold indifferent thing under it',
    goal: 'kills', n: 10, length: 4400, sky: 0x10180e, fog: 0x1a2814, ground: 0x2c3a14, limit: 160,
    spawn: [['wolf', 3.5, 6, 4], ['thrall', 6, 9, 2], ['civilian', 3.5, 6, 3]],
    intro: [['HOWARD', "The corn is eight feet high and humming. I have seen a man stand in a field like that and he was not waiting for a ride."],
      ['ODESSA', "They bite on the left and run on the right. Stake the ones that run."]],
    lines: [[800, 'HOWARD', "Ohio is a very clean place to be afraid in."], [2400, 'ODESSA', "The wolves have a pack leader. His name is Dale. We are not discussing it."], [3800, 'HOWARD', "I am not cruel. But Dale is on the hood."]],
    outro: "Ten wolves down and the corn falls silent in a way that sounds like a very large breath being held.",
    twist: "Dale was the sheriff. Dale was always the sheriff." },
  { id: 5, city: 'WHEELING, WV', place: 'The suspension bridge', title: 'THE VOICE IN THE FOG', cue: 'William Hope Hodgson: the voice on the water',
    goal: 'reach', length: 3600, sky: 0x1c2228, fog: 0x4a5258, ground: 0x1f2a22, limit: 120, fogThick: true,
    spawn: [['thrall', 4, 6, 3], ['civilian', 4, 6, 3], ['bat', 10, 14, 1]],
    intro: [['HOWARD', "Fog like a wet sheet. I can hear the bridge. I can hear something on the bridge that has not figured out it is a bridge."],
      ['ODESSA', "In the fog you listen. The horn will light them for two seconds. Do not trust a voice that says it needs a ride."]],
    lines: [[600, 'VOICE', "Hello? I am on the rail. I am only on the rail. Could you slow down."], [1900, 'HOWARD', "Everything I know about the dead I learned from men who owed me money."], [3000, 'VOICE', "Please. I have been in this boat for a very long time."]],
    outro: "You cross with the horn still ringing. Behind you the voice thanks you politely, and keeps thanking you for a mile too long.",
    twist: "The voice was on the CB the whole time." },
  { id: 6, city: 'PITTSBURGH, PA', place: 'The tunnels', title: 'TUNNEL VISION', cue: 'Nick Cutter: the pressure of the deep',
    goal: 'reach', length: 4200, sky: 0x06070a, fog: 0x0a0c10, ground: 0x0e0e10, limit: 140, dark: true,
    spawn: [['bat', 6, 9, 2], ['thrall', 4, 6, 3], ['hearse', 11, 15, 1]],
    intro: [['HOWARD', "The tunnel is a mile of dark with a mile of people in it. One of them is breathing, and it is not me."],
      ['ODESSA', "Headlights are all you have, baby. Bats eat the dark, so keep your horn warm."]],
    lines: [[700, 'ODESSA', "If the lights go, you do not panic. You count to four and you steer by the lane lights."], [2300, 'HOWARD', "I am sure that wall was farther away a second ago."], [3600, 'ODESSA', "Almost out. Do not say it out loud."]],
    outro: "Daylight, if you can call it that. The sky is the colour of a bruise. Every car on the road has the exact same bumper sticker: I BRAKE FOR NOTHING.",
    twist: "Your engine has been running quieter for twelve miles. It is the only thing that is still on your side." },
  { id: 7, city: 'BREEZEWOOD, PA', place: 'The gas station that never ends', title: 'THE EXIT THAT KEEPS REPEATING', cue: 'Albert Sánchez Piñol: the nightly siege',
    goal: 'hold', seconds: 75, length: 2400, loop: true, sky: 0x1a0c14, fog: 0x2e1622, ground: 0x241818, limit: 130,
    spawn: [['thrall', 2.5, 4, 5], ['wolf', 5, 8, 3], ['bat', 9, 13, 1]],
    intro: [['HOWARD', "Eleven gas stations in a row and not one of them wants to sell me a coffee. The hot dogs are rolling and nobody is rolling them."],
      ['ODESSA', "You hold the lot until sunrise, baby, or what passes for it. Seventy-five seconds. They come in waves and they never knock."]],
    lines: [[0, 'ODESSA', "You are not trying to win. You are trying to still be here."], [30, 'HOWARD', "I now understand why the last owner left a note. The note says: leave."], [60, 'ODESSA', "Fifteen more. You can do fifteen more."]],
    outro: "Sunrise arrives sheepish, like it was held up in traffic. The pumps all read $6.66 and none of them are ashamed.",
    twist: "The cashier hands you a receipt for a different night. It is signed by you, a year from now." },
  { id: 8, city: 'GETTYSBURG, PA', place: 'The fields', title: 'THE QUIET REGIMENT', cue: 'Caitlín R. Kiernan: the grief that stays',
    goal: 'escort', length: 4000, sky: 0x141a22, fog: 0x2a323c, ground: 0x2a3220, limit: 150,
    spawn: [['thrall', 4, 6.5, 3], ['wolf', 7, 11, 2], ['civilian', 4, 6, 3]], ally: { name: 'THE REENACTORS\u2019 VAN', hp: 70 },
    intro: [['HOWARD', "Forty reenactors, one van, and the tour guide says they are on their lunch break. The field is not on a lunch break. The field is attending."],
      ['ODESSA', "Be gentle, Howard. Nobody out here is trying to win. They are trying to be remembered."]],
    lines: [[600, 'ODESSA', "That one is not a man. That one is what is left of a man's good manners."], [2200, 'HOWARD', "I wave. They wave. The war goes on in very slow motion."], [3500, 'ODESSA', "Past the stone wall and we are done. Mind the cannon."]],
    outro: "The van pulls clear and the field goes still, which is the saddest sound a field can make. The Count's postcard is stuck to your windshield and it smells like salt.",
    twist: "The postcard says: BALTIMORE. BRING A COAT. THE SEA IS COLD AND I AM PUNCTUAL." },
  { id: 9, city: 'BALTIMORE, MD', place: 'The harbor road', title: 'THE DEMETER STILL SAILS', cue: 'Fracassi, Langan and Poe: the tide that comes in wrong',
    goal: 'boss', length: 5200, sky: 0x0a1018, fog: 0x1a2a38, ground: 0x10181c, limit: 200, boss: { name: 'THE COUNT', hp: 44 },
    spawn: [['thrall', 4, 6, 3], ['hearse', 9, 13, 2], ['bat', 8, 12, 2], ['wolf', 8, 12, 2]],
    intro: [['HOWARD', "A ship with no crew sits in the harbor, and every light on it is on. That is the Demeter. I read about her once. The reviews were not good."],
      ['ODESSA', "He is opening the gate under the water, Howard. Every hearse in the country is on this road and every one of them is his. Stop the Count before the tide turns."]],
    lines: [[400, 'COUNT', "Mr. Howard. I will not insult you with a speech. I will only say that your punctuality is a credit to your people."], [2000, 'HOWARD', "I do not have people. I have a block."], [3600, 'COUNT', "Then I will take the block last."], [4600, 'ODESSA', "Stakes, Howard. Put every one of them where his heart would be."]],
    outro: "He goes down with the courtesy of a man leaving a long dinner. The gate under the harbor shuts like a book. The tide comes in right.",
    twist: "A porch light goes on in Kansas City. It was never off. It was only waiting for you." },
];

const STAKES_MAX = 8, HORN_CD = 7, HOLY_CHARGES = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Gate70 {
  constructor({ rng = Math.random, mission = 0, carry = {}, def = null, set = MISSIONS } = {}) {
    this.rng = rng; this.mi = mission; this.m = def || set[mission];
    this.reset(carry);
  }
  reset(carry = {}) {
    const m = this.m;
    this.t = 0; this.id = 1; this.events = []; this.over = false; this.won = false; this.why = '';
    this.p = { s: 0, d: LANES[1], v: 18, hp: carry.hp ?? 100, nitro: 100, stakes: carry.stakes ?? 6, holy: HOLY_CHARGES, horn: 0, conscience: 3, blind: 0, spin: 0, inv: 0, firing: 0 };
    this.ents = []; this.pools = []; this.shots = [];
    this.kills = 0; this.innocents = 0; this.score = 0; this.holdT = 0; this.gate = 0; this.nextSpawn = {}; this.said = new Set(); this.lap = 1; this.pickT = 4;
    m.spawn.forEach((r, i) => { this.nextSpawn[i] = 1.5 + this.rng() * r[1]; });
    this.ally = m.ally ? this.add({ kind: 'ally', s: 22, d: LANES[2], v: 16, hp: m.ally.hp, name: m.ally.name }) : null;
    this.boss = m.boss ? this.add({ kind: 'boss', s: 140, d: LANES[1], v: 34, hp: m.boss.hp, phase: 1, name: m.boss.name, swap: 2 }) : null;
    this.emit('start');
  }
  emit(t, o = {}) { this.events.push({ t, ...o }); }
  add(e) { e.id = this.id++; e.vd = 0; e.stun = 0; e.age = 0; this.ents.push(e); return e; }
  /** input: { steer -1..1, gas 0..1, brake 0..1, nitro bool, stake bool (edge), horn bool (edge), holy bool (edge) } */
  update(dt, input = {}) {
    if (this.over) return this.drain();
    const p = this.p, m = this.m; this.t += dt; p.inv -= dt; p.horn -= dt; p.firing -= dt; p.blind = Math.max(0, p.blind - dt * 0.5);
    // --- driving
    const cap = (m.limit ? Math.min(TOP, m.limit / 2.4) : TOP) + (input.nitro && p.nitro > 0 ? NITRO_BOOST : 0);
    if (input.nitro && p.nitro > 0) p.nitro = Math.max(0, p.nitro - 35 * dt); else p.nitro = Math.min(100, p.nitro + 8 * dt);
    p.v += (input.gas || 0) * 14 * dt - (input.brake || 0) * 28 * dt - 1.6 * dt; if (p.v > cap) p.v -= Math.min(p.v - cap, 40 * dt);
    p.v = clamp(p.v, 8, TOP + NITRO_BOOST);
    if (p.spin > 0) { p.spin -= dt; p.v = Math.max(8, p.v - 16 * dt); }
    const steer = p.spin > 0 ? 0 : clamp(input.steer || 0, -1, 1);
    p.d = clamp(p.d + steer * (7 + p.v * 0.12) * dt, -ROAD_HALF + 1, ROAD_HALF - 1);
    p.s += p.v * dt;
    // --- weapons
    if (input.stake && p.stakes > 0 && p.firing <= 0) { p.stakes--; p.firing = 0.3; this.stake(); }
    if (input.horn && p.horn <= 0) { p.horn = HORN_CD; this.hornBlast(); }
    if (input.holy && p.holy > 0) { p.holy--; this.pools.push({ s: p.s - 8, d: p.d, life: 12 }); this.emit('holy'); }
    // --- entities
    for (const e of this.ents) this.think(e, dt);
    this.ents = this.ents.filter((e) => e.hp > 0 && e.s > p.s - 140 && e.s < p.s + 520);
    for (const q of this.pools) q.life -= dt; this.pools = this.pools.filter((q) => q.life > 0);
    this.spawn(dt); this.collide(); this.story(); this.rules(dt);
    return this.drain();
  }
  drain() { const e = this.events; this.events = []; return e; }
  say(key, who, text) { if (this.said.has(key)) return; this.said.add(key); this.emit('say', { who, text }); }
  story() {
    const m = this.m, at = m.goal === 'hold' ? this.holdT : this.p.s;
    (m.lines || []).forEach(([pos, who, text], i) => { if (at >= pos) this.say('l' + i, who, text); });
  }
  /** nearest living enemy ahead in the player's lane band */
  target(maxAhead = 80, band = 2.3) {
    const p = this.p; let best = null;
    for (const e of this.ents) { if (!['thrall', 'hearse', 'wolf', 'boss'].includes(e.kind)) continue; const ds = e.s - p.s; if (ds < 2 || ds > maxAhead || Math.abs(e.d - p.d) > band) continue; if (!best || ds < best.s - p.s) best = e; }
    return best;
  }
  stake() {
    const e = this.target(); this.emit('stake', { hit: !!e });
    if (!e) return;
    const dmg = 1; this.hurt(e, dmg, 'stake');
  }
  hornBlast() {
    this.emit('horn'); const p = this.p;
    for (const e of this.ents) {
      if (Math.abs(e.s - p.s) > 45) continue;
      if (e.kind === 'bat') { e.hp = 0; this.emit('kill', { kind: 'bat', s: e.s, d: e.d }); this.score += 10; }
      else if (e.kind === 'wolf') { e.flee = 4; }
      else if (['thrall', 'hearse', 'boss'].includes(e.kind)) e.stun = e.kind === 'boss' ? 0.8 : 2;
    }
    p.blind = 0;
  }
  hurt(e, n, how) {
    e.hp -= n; this.emit('hit', { kind: e.kind, how, s: e.s, d: e.d });
    if (e.hp <= 0) this.die(e);
    else if (e.kind === 'boss') this.bossPhase();
  }
  die(e) {
    this.emit('kill', { kind: e.kind, s: e.s, d: e.d });
    if (e.kind === 'ally') { this.fail('The ' + (this.m.ally.name.toLowerCase()) + ' is gone. Nobody was supposed to be left behind.'); return; }
    if (e.kind === 'civilian') return;
    if (e.kind === 'boss') { this.score += 500; this.win(); return; }
    this.kills++; this.score += e.kind === 'hearse' ? 40 : e.kind === 'wolf' ? 20 : 15;
    if (this.rng() < (e.kind === 'hearse' ? 0.6 : 0.2)) this.add({ kind: 'garlic', s: e.s, d: e.d, v: 0, hp: 1 });
  }
  bossPhase() {
    const b = this.boss; if (!b) return; const f = b.hp / this.m.boss.hp, ph = f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
    if (ph !== b.phase) { b.phase = ph; this.emit('phase', { n: ph }); this.say('ph' + ph, 'COUNT', ph === 2 ? 'Hearses, my dears. Bring the gentleman a friend.' : 'Enough. Let the harbor open.'); }
  }
  think(e, dt) {
    const p = this.p; e.age += dt; e.stun -= dt; if (e.flee) e.flee -= dt;
    if (e.kind === 'garlic' || e.kind === 'coffee') return;
    const rel = e.s - p.s;
    if (e.stun > 0) { e.v = Math.max(8, e.v - 20 * dt); e.s += e.v * dt; return; }
    for (const q of this.pools) if (Math.abs(e.s - q.s) < 4 && Math.abs(e.d - q.d) < 3 && ['thrall', 'hearse', 'wolf', 'boss'].includes(e.kind)) { this.hurt(e, e.kind === 'boss' ? 4 : 99, 'holy'); q.life = 0; this.emit('splash'); }
    if (e.kind === 'civilian') { e.s += e.v * dt; return; }
    if (e.kind === 'ally') { // keeps station ahead of the player so it can be protected, drifts if enemies nearby
      const want = p.s + 38; e.v = clamp(e.v + (want - e.s) * 0.2 * dt, 10, 60); e.s += e.v * dt;
      if (e.d !== LANES[2]) e.d += clamp(LANES[2] - e.d, -2 * dt, 2 * dt); return;
    }
    if (e.kind === 'thrall' || e.kind === 'hearse') {
      const sp = (e.kind === 'hearse' ? 0.96 : 0.82) * Math.max(24, p.v);
      e.v += (sp - e.v) * Math.min(1, dt); e.s += e.v * dt;
      const aim = this.ally && Math.abs(this.ally.s - e.s) < 45 && this.rng() < 0.5 ? this.ally : p, close = Math.abs(rel) < (e.kind === 'hearse' ? 70 : 50);
      if (close) e.d += clamp(aim.d - e.d, -4.5 * dt, 4.5 * dt);
      else if (this.rng() < dt * 0.6) e.d = LANES[Math.floor(this.rng() * 4)];
      e.d = clamp(e.d, -ROAD_HALF + 1, ROAD_HALF - 1); return;
    }
    if (e.kind === 'wolf') {
      const side = e.side || (e.side = e.d < p.d ? -1 : 1), v = e.flee > 0 ? p.v * 0.6 : p.v + 2.5;
      e.v += (v - e.v) * Math.min(1, dt * 2); e.s += e.v * dt;
      if (e.flee > 0) e.d += side * -3 * dt; else e.d += clamp(p.d + side * 2.2 - e.d, -5.5 * dt, 5.5 * dt);
      e.d = clamp(e.d, -ROAD_HALF, ROAD_HALF);
      if (!e.flee && Math.abs(rel) < 2.6 && Math.abs(e.d - p.d) < 2.8) { e.bite = (e.bite || 0) + dt; if (e.bite > 0.5) { e.bite = 0; this.damage(5, 'wolf'); } }
      return;
    }
    if (e.kind === 'bat') {
      e.s = p.s + 4 + Math.sin(e.age * 3) * 2; e.d = p.d + Math.sin(e.age * 2.3) * 2;
      p.blind = Math.min(1, p.blind + dt * 0.5); e.bite = (e.bite || 0) + dt; if (e.bite > 1) { e.bite = 0; this.damage(3, 'bat'); } return;
    }
    if (e.kind === 'boss') {
      const sp = 36 + e.phase * 4 + (p.v > 40 ? 2 : 0), tgtS = p.s + 50 + Math.sin(e.age * 0.4) * 24;
      e.v = clamp(e.v + (tgtS - e.s) * 0.4 * dt, 18, sp + 20); e.s += e.v * dt;
      e.swap -= dt; if (e.swap <= 0) { e.swap = 2.6 - e.phase * 0.4; e.d = LANES[Math.floor(this.rng() * 4)]; }
      this.gate += dt * (e.phase === 3 ? 1.9 : e.phase === 2 ? 1.1 : 0.6); this.bossFire = (this.bossFire || 0) + dt;
      if (this.bossFire > (e.phase === 1 ? 6 : e.phase === 2 ? 4.5 : 3.2)) { this.bossFire = 0; this.add({ kind: this.rng() < 0.5 ? 'bat' : 'thrall', s: e.s - 6, d: e.d, v: 40, hp: 1 }); this.emit('summon'); }
    }
  }
  damage(n, how) {
    const p = this.p; if (p.inv > 0) return; p.hp -= n; p.inv = how === 'wolf' || how === 'bat' ? 0.25 : 0.7; this.emit('hurt', { n, how });
    if (p.hp <= 0) { p.hp = 0; this.fail('The car gave up first. It was a good car.'); }
  }
  collide() {
    const p = this.p;
    for (const e of this.ents) {
      if (e.hp <= 0) continue; const ds = e.s - p.s, dd = Math.abs(e.d - p.d);
      if (e.kind === 'garlic') { if (Math.abs(ds) < 3 && dd < 2.4) { e.hp = 0; p.stakes = Math.min(STAKES_MAX, p.stakes + 3); this.emit('pickup', { what: 'stakes' }); } continue; }
      if (e.kind === 'coffee') { if (Math.abs(ds) < 3 && dd < 2.4) { e.hp = 0; p.hp = Math.min(100, p.hp + 20); this.emit('pickup', { what: 'hp' }); } continue; }
      if (['wolf', 'bat'].includes(e.kind)) continue;
      if (Math.abs(ds) < 4.4 && dd < 2.1) {
        const rv = p.v - e.v;
        if (e.kind === 'civilian') { if (p.inv <= 0) { this.innocents++; this.score -= 25; p.conscience--; this.damage(12, 'civilian'); p.spin = 0.6; p.v *= 0.6; this.emit('innocent'); e.hp = 0; this.say('inn' + this.innocents, 'ODESSA', p.conscience > 0 ? 'Baby, that was a person with a casserole.' : 'That is three.'); if (p.conscience <= 0) this.fail('Odessa pulled the plug. We do not run folks over. That is the whole game.'); } continue; }
        if (e.kind === 'ally') { if (p.inv <= 0) { e.hp -= 4; this.damage(4, 'ram'); p.v *= 0.7; } continue; }
        if (p.inv > 0) continue;
        if (e.kind === 'boss') { this.hurt(e, rv > 12 ? 3 : 1, 'ram'); this.damage(10, 'boss'); p.v *= 0.55; p.spin = 0.4; continue; }
        // thrall / hearse: ram them if you are faster
        if (rv > 7) { this.hurt(e, e.kind === 'hearse' ? 2 : 99, 'ram'); this.damage(e.kind === 'hearse' ? 12 : 6, 'ram'); p.v *= 0.82; }
        else { this.damage(9, 'ram'); p.v *= 0.7; e.s += 6; p.spin = 0.35; }
      }
      // enemies that threaten the ally
      if (this.ally && e !== this.ally && ['thrall', 'hearse', 'boss'].includes(e.kind) && Math.abs(e.s - this.ally.s) < 4.4 && Math.abs(e.d - this.ally.d) < 2.1 && e.stun <= 0) { this.ally.hp -= 6; e.hp -= 99; this.emit('hit', { kind: 'ally', s: this.ally.s, d: this.ally.d }); if (this.ally.hp <= 0) this.die(this.ally); }
    }
  }
  spawn(dt) {
    const p = this.p, m = this.m; this.pickT -= dt;
    if (this.pickT <= 0) { this.pickT = 8 + this.rng() * 6; this.add({ kind: this.rng() < 0.6 ? 'garlic' : 'coffee', s: p.s + 140 + this.rng() * 60, d: LANES[Math.floor(this.rng() * 4)], v: 0, hp: 1 }); }
    m.spawn.forEach((r, i) => {
      this.nextSpawn[i] -= dt; if (this.nextSpawn[i] > 0) return;
      this.nextSpawn[i] = r[1] + this.rng() * (r[2] - r[1]);
      const [kind, , , cap] = r; if (this.ents.filter((e) => e.kind === kind).length >= cap) return;
      const lane = LANES[Math.floor(this.rng() * 4)];
      if (kind === 'bat') this.add({ kind, s: p.s + 30, d: p.d, v: p.v, hp: 1 });
      else if (kind === 'wolf') this.add({ kind, s: p.s - 30 + this.rng() * 50, d: this.rng() < 0.5 ? -ROAD_HALF : ROAD_HALF, v: p.v + 3, hp: 1 });
      else if (kind === 'civilian') this.add({ kind, s: p.s + 180 + this.rng() * 60, d: lane, v: 14 + this.rng() * 10, hp: 1 });
      else this.add({ kind, s: p.s + 170 + this.rng() * 80, d: lane, v: Math.max(20, p.v * 0.7), hp: kind === 'hearse' ? 4 : 1 });
    });
  }
  rules(dt) {
    const p = this.p, m = this.m; if (this.over) return;
    if (m.goal === 'hold') { this.holdT += dt; if (m.loop && p.s > m.length - 400) this.wrap(); if (this.holdT >= m.seconds) this.win(); }
    else if (m.goal === 'kills') { if (this.kills >= m.n) this.win(); }
    else if (m.goal === 'reach' || m.goal === 'escort') { if (m.laps) { const per = m.length / m.laps; const lap = Math.min(m.laps, Math.floor(p.s / per) + 1); if (lap !== this.lap) { this.lap = lap; this.emit('lap', { n: lap }); } } if (p.s >= m.length) this.win(); }
    else if (m.goal === 'boss') { if (this.gate >= 100) this.fail('The tide turned wrong and the gate under the harbor opened a hand-width. That was enough.'); }
    if (m.goal === 'kills' && p.s > m.length * 1.5 && this.kills < m.n) this.fail('The block went by too fast. There are still hearses on it.');
    if (m.goal === 'kills' && p.s > m.length) this.wrap();
  }
  wrap() { const k = Math.floor(this.p.s / PERIOD); if (k > 0) this.shift(-k * PERIOD); }
  shift(by) { this.p.s += by; for (const e of this.ents) e.s += by; for (const q of this.pools) q.s += by; }
  win() { if (this.over) return; this.over = true; this.won = true; this.emit('win', { mission: this.m.id }); }
  fail(why) { if (this.over) return; this.over = true; this.won = false; this.why = why; this.emit('fail', { why }); }
  progress() { const m = this.m; if (m.goal === 'hold') return this.holdT / m.seconds; if (m.goal === 'kills') return this.kills / m.n; if (m.goal === 'boss') return this.boss ? 1 - this.boss.hp / m.boss.hp : 1; return clamp(this.p.s / m.length, 0, 1); }
}

/** Stars for a won mission: hp left, innocents spared and speed. */
export function grade(g) { let s = 1; if (g.p.hp >= 50) s++; if (g.innocents === 0) s++; return s; }
export function runBriefing(i) { const m = MISSIONS[i]; return { city: m.city, title: m.title, place: m.place, cue: m.cue, intro: m.intro, outro: m.outro, twist: m.twist }; }

/* ===================== THE DRIVE BETWEEN STOPS =====================
 * A leg is the real road from one stop to the next. `miles`/`km` are approximate road distances; the game compresses the drive
 * to a couple of minutes. Highlights are well-known sights along the way, shown as roadside signs and captions, no enemies.
 * at = how far along the leg (0..1) the sight appears. */
export const US_LEGS = [
  { from: 'KANSAS CITY, MO', to: 'ST. LOUIS, MO', hwy: 'I-70 EAST', miles: 250, hl: [[0.06, 'Truman Sports Complex', 'Arrowhead and Kauffman, side by side, on the Kansas City stretch of I-70.'], [0.4, 'Columbia', 'The University of Missouri town, roughly the halfway mark.'], [0.55, 'Missouri River', 'The interstate crosses the river near Rocheport; the Katy Trail runs along it.'], [0.95, 'The Gateway Arch', 'At 630 feet it is the tallest man-made monument in the United States.']] },
  { from: 'ST. LOUIS, MO', to: 'INDIANAPOLIS, IN', hwy: 'I-70 EAST', miles: 240, hl: [[0.1, 'The Mississippi River', 'I-70 crosses into Illinois on the Stan Musial Veterans Memorial Bridge.'], [0.55, 'Effingham, IL', 'The 198-foot Cross at the Crossroads stands at the I-57 and I-70 junction.'], [0.8, 'Terre Haute, IN', 'The Wabash River town, a few miles over the Indiana line.']] },
  { from: 'INDIANAPOLIS, IN', to: 'COLUMBUS, OH', hwy: 'I-70 EAST', miles: 175, hl: [[0.2, 'Richmond, IN', 'Near the Ohio line, where the National Road ran before the interstate.'], [0.55, 'Dayton, OH', 'The Wright brothers\u2019 hometown, a short hop off the interstate.'], [0.8, 'Springfield, OH', 'The last big town before Columbus.']] },
  { from: 'COLUMBUS, OH', to: 'WHEELING, WV', hwy: 'I-70 EAST', miles: 125, hl: [[0.3, 'Zanesville, OH', 'Home of the Y-Bridge, a bridge shaped like the letter Y.'], [0.6, 'Cambridge, OH', 'Where I-70 meets I-77 in the hills of eastern Ohio.'], [0.95, 'Wheeling', 'The Wheeling Suspension Bridge, from 1849, once the longest in the world.']] },
  { from: 'WHEELING, WV', to: 'PITTSBURGH, PA', hwy: 'I-70 EAST TO I-79 NORTH', miles: 60, hl: [[0.2, 'The Wheeling Tunnel', 'I-70 goes under Wheeling Hill, then crosses the Ohio River.'], [0.5, 'Washington, PA', 'Where I-70 and I-79 meet, and you turn north.'], [0.9, 'Pittsburgh', 'The city of three rivers and more than four hundred bridges.']] },
  { from: 'PITTSBURGH, PA', to: 'BREEZEWOOD, PA', hwy: 'I-76 PENNSYLVANIA TURNPIKE EAST', miles: 100, hl: [[0.2, 'Allegheny Mountain tunnels', 'The Turnpike runs through several mountain tunnels in the Alleghenies.'], [0.6, 'Somerset County', 'Rolling ridgeline and the first of the long grades.'], [0.95, 'Breezewood', 'A famous one-mile stretch of gas stations and motels linking the Turnpike to I-70.']] },
  { from: 'BREEZEWOOD, PA', to: 'GETTYSBURG, PA', hwy: 'I-70 EAST, I-81 NORTH, US-30 (LINCOLN HIGHWAY)', miles: 70, hl: [[0.3, 'Hancock, MD', 'The narrowest point of Maryland, a mile or two wide.'], [0.65, 'Chambersburg, PA', 'A Cumberland Valley town on the Lincoln Highway.'], [0.95, 'Gettysburg', 'The 1863 battlefield, now a national park.']] },
  { from: 'GETTYSBURG, PA', to: 'BALTIMORE, MD', hwy: 'US-15 SOUTH, I-70 EAST, I-695', miles: 60, hl: [[0.4, 'Frederick, MD', 'A historic town where I-70 and US-15 meet.'], [0.75, 'The Baltimore Beltway', 'I-695 rings the city.'], [0.98, 'The Inner Harbor', 'Where the road ends and the water begins.']] },
];
export const EU_LEGS = [
  { from: 'LONDON', to: 'PARIS', hwy: 'M20, EUROTUNNEL, A26 / A1', km: 465, hl: [[0.2, 'The Eurotunnel', 'The Channel Tunnel between Folkestone and Calais, a car-carrying train under the sea.'], [0.7, 'Northern France', 'Flat fields, wind farms and war cemeteries beside the autoroute.'], [0.97, 'Paris', 'The Périphérique, the ring road that circles the city.']] },
  { from: 'PARIS', to: 'BRUSSELS', hwy: 'A1 / E15, THEN E19', km: 300, hl: [[0.2, 'Stade de France', 'Saint-Denis, right beside the A1 as you leave Paris.'], [0.55, 'Lille', 'The last big French city before the Belgian border.'], [0.95, 'Brussels', 'The Atomium, built for the 1958 World\u2019s Fair.']] },
  { from: 'BRUSSELS', to: 'AMSTERDAM', hwy: 'E19 NORTH', km: 210, hl: [[0.3, 'Antwerp', 'One of the biggest ports in Europe.'], [0.65, 'Breda', 'A Dutch garrison town near the border.'], [0.95, 'Amsterdam', 'Canals, bikes and the A10 ring road.']] },
  { from: 'AMSTERDAM', to: 'BERLIN', hwy: 'A1 / E30, THEN A2', km: 660, hl: [[0.25, 'Dutch\u2013German border', 'No border post any more, just a sign.'], [0.55, 'Hannover', 'Where the A2 autobahn carries on east.'], [0.95, 'Berlin', 'The Brandenburg Gate and the A100 city ring.']] },
  { from: 'BERLIN', to: 'PRAGUE', hwy: 'A13, A4 / E55', km: 350, hl: [[0.3, 'Dresden', 'The Elbe city rebuilt after the Second World War.'], [0.6, 'The Czech border', 'The road changes name to D8 near Ústí.'], [0.95, 'Prague', 'Castle on the hill, clocks in the square.']] },
  { from: 'PRAGUE', to: 'VIENNA', hwy: 'D1 / E50, D2 / E65, A5', km: 330, hl: [[0.4, 'Brno', 'The Czech Republic\u2019s second city.'], [0.7, 'The Austrian border', 'Vineyards and wind turbines on the Pannonian plain.'], [0.95, 'Vienna', 'The Ringstrasse and the Danube.']] },
  { from: 'VIENNA', to: 'BUDAPEST', hwy: 'A4 / M1 / E60', km: 245, hl: [[0.3, 'Neusiedler See', 'A lake that straddles the Austria\u2013Hungary border.'], [0.6, 'Győr', 'A Hungarian city between Vienna and Budapest.'], [0.95, 'Budapest', 'The Danube, the Chain Bridge and the thermal baths.']] },
  { from: 'BUDAPEST', to: 'BRAȘOV', hwy: 'M4 / M35 / E60 into Romania, then DN1', km: 790, hl: [[0.3, 'Debrecen', 'Eastern Hungary on the way to the border.'], [0.6, 'Cluj-Napoca', 'The Transylvanian capital.'], [0.9, 'The Carpathians', 'Forest and passes between Cluj and Brașov.'], [0.98, 'Bran Castle', 'Often called Dracula\u2019s Castle, near Brașov.']] },
];

export const CITY_GPS = {
  us: [[39.0997, -94.5786], [38.627, -90.1994], [39.7684, -86.1581], [39.9612, -82.9988], [40.064, -80.7209], [40.4406, -79.9959], [39.9976, -78.2392], [39.8309, -77.2311], [39.2904, -76.6122]],
  uk: [[51.5074, -0.1278], [51.2802, 1.0789], [50.8225, -0.1372], [50.9097, -1.4044], [51.3811, -2.359], [51.4545, -2.5879], [51.752, -1.2577], [52.4862, -1.8904], [52.4068, -1.5197]],
  eu: [[51.5074, -0.1278], [48.8566, 2.3522], [50.8503, 4.3517], [52.3676, 4.9041], [52.52, 13.405], [50.0755, 14.4378], [48.2082, 16.3738], [47.4979, 19.0402], [45.6427, 25.5887]],
};
/** A leg as a playable stretch: no monsters, a little traffic, the highlights as radio lines. */
export function legMission(leg, label = 'ROAD', from = null, to = null) {
  const dist = leg.miles ? leg.miles + ' mi' : leg.km + ' km';
  return { id: 'L', city: leg.from + ' \u2192 ' + leg.to, place: leg.hwy, title: leg.hwy + ' \u00b7 ' + dist, cue: 'the drive', goal: 'reach', length: 2800, leg: true,
    sky: 0x14213a, fog: 0x2b3f63, ground: 0x1d2f1a, limit: 160, spawn: [['civilian', 3, 5, 5]], intro: [], lines: leg.hl.map(([at, name, note]) => [Math.round(at * 2600), label, name.toUpperCase() + ' \u2014 ' + note]),
    highlights: leg.hl.map(([at, name]) => ({ s: Math.round(at * 2600), name })), from, to, roadKm: leg.km || Math.round(leg.miles * 1.609), outro: '', twist: '' };
}

/* ===================== EUROPE ===================== */
export const EU_MISSIONS = [
  { id: 1, city: 'LONDON', place: 'The Embankment', title: 'THE FOG HAS A DOORMAN', cue: 'Poe: the message in the bottle', goal: 'kills', n: 6, length: 3200, sky: 0x1a1830, fog: 0x2e2c44, ground: 0x1a2418, limit: 150, props: 'lamp',
    spawn: [['thrall', 4.5, 7, 3], ['civilian', 3, 5, 4]],
    intro: [['HOWARD', "London, which drives on the wrong side and is very sure it is the right one. The fog has a doorman and the doorman has a hearse."], ['ODESSA', "I have it on the CB, baby. Mind the cabbies, they have seen worse than you."]],
    lines: [[300, 'ODESSA', "Stakes on the spacebar. In England it is called a wooden peg, and they apologise first."], [1500, 'HOWARD', "Every bus in London is on a mission. I have never felt so seen."], [2600, 'ODESSA', "Six and the river goes quiet. Do not run over the man with the umbrella."]],
    outro: "Six hearses and a very polite tow truck. The Thames takes a long breath. A postcard on your wiper has a Paris postmark and a handwriting you know.",
    twist: "It is addressed to you, and it is dated tomorrow." },
  { id: 2, city: 'PARIS', place: 'The Périphérique', title: 'THE CATACOMBS WORK NIGHTS', cue: 'Clark Ashton Smith: a doomed procession', goal: 'escort', length: 3800, sky: 0x201830, fog: 0x3a2c50, ground: 0x1c241c, limit: 170, props: 'lamp',
    spawn: [['thrall', 4, 6.5, 3], ['wolf', 9, 14, 2], ['civilian', 3, 5, 4]], ally: { name: 'THE WEDDING CORTEGE', hp: 60 },
    intro: [['HOWARD', "A wedding party of forty is circling the ring road and the bride would like to arrive alive. Underneath us, six million skulls are listening."], ['ODESSA', "Keep the white bus whole, baby. The groom is somebody's nephew."]],
    lines: [[600, 'ODESSA', "Paris drives like a negotiation. You have to want it more than the other car."], [2100, 'HOWARD', "The wolf is wearing a tiny scarf. This is a city."], [3300, 'ODESSA', "Almost at the church. Do not look at the bell tower."]],
    outro: "The cortege rolls into the church and the bride throws her bouquet at a hearse. It lands. The hearse stops, embarrassed.",
    twist: "The bouquet was black. The ribbon is a train ticket to Brussels." },
  { id: 3, city: 'BRUSSELS', place: 'The ring road', title: 'THE ATOMIUM IS NOT HUMMING', cue: 'Frank Belknap Long: the black dead thing', goal: 'reach', length: 5200, sky: 0x201018, fog: 0x3a1c28, ground: 0x241a1a, limit: 160, laps: 3, props: 'pylon',
    spawn: [['hearse', 6, 9, 2], ['thrall', 3.5, 5.5, 4], ['bat', 11, 16, 1]],
    intro: [['HOWARD', "Three laps of a ring road in a city that invented the waffle and the committee. Both are chasing me."], ['ODESSA', "The metal balls on the horizon are not decoration. Stay on the road, baby."]],
    lines: [[900, 'ODESSA', "Nitro on Shift. It runs out and then it is just you and your decisions."], [2800, 'HOWARD', "Lap two. There is a chocolate shop open at midnight and I am being very strong."], [4400, 'ODESSA', "Last lap. The balls are humming now. I told you."]],
    outro: "The third lap closes and the Atomium goes dark all at once, like somebody caught it at a bad moment.",
    twist: "Your lap times are printed on a waffle. Your name is already spelled right." },
  { id: 4, city: 'AMSTERDAM', place: 'The ring and the canals', title: 'THE BIKE LANE OF THE DAMNED', cue: 'Laird Barron: noir over cold water', goal: 'kills', n: 10, length: 4400, sky: 0x10181e, fog: 0x1c2c36, ground: 0x1e2c1a, limit: 160, props: 'tree',
    spawn: [['wolf', 3.5, 6, 4], ['thrall', 6, 9, 2], ['civilian', 2.5, 4, 5]],
    intro: [['HOWARD', "Eight hundred thousand bicycles and the dead have learned to ride. Nothing frightens a Dutchman. This is why I trust him."], ['ODESSA', "Plenty of cyclists out there, baby. Every one of them gets home tonight."]],
    lines: [[800, 'HOWARD', "I have been passed by a man carrying a refrigerator on a bicycle. I have never been so humbled."], [2400, 'ODESSA', "The wolves are the ones in the wrong lane. You will know."], [3800, 'HOWARD', "Ten. Nobody ran over a tulip. I am a gentleman."]],
    outro: "Ten wolves in the canal and the cyclists applaud with their bells. One bell rings a half-second late.",
    twist: "It is the bell of a bicycle nobody has ridden since 1944." },
  { id: 5, city: 'BERLIN', place: 'The Autobahn', title: 'THE VOICE ON THE AUTOBAHN', cue: 'William Hope Hodgson: the voice in the night', goal: 'reach', length: 3600, sky: 0x1c2228, fog: 0x4a5258, ground: 0x1f2a22, limit: 220, fogThick: true, props: 'lamp',
    spawn: [['thrall', 4, 6, 3], ['civilian', 4, 6, 3], ['bat', 10, 14, 1]],
    intro: [['HOWARD', "No speed limit and fog. Germany is trusting me with a lot. I would like it to know I will use it all."], ['ODESSA', "Listen, baby. The horn lights them. Something on this road keeps asking for a ride."]],
    lines: [[600, 'VOICE', "Hello? The lane is long. I have been standing a long time. Would you be so kind?"], [1900, 'HOWARD', "Everything I know about ghosts I learned from men who said they would pay me Friday."], [3000, 'VOICE', "Please. I was a passenger. I do not think I was ever a driver."]],
    outro: "You come out of the fog like a coin out of a sleeve. The voice thanks you politely, and keeps thanking you for a mile too long.",
    twist: "It is on the CB. It has been on the CB since London." },
  { id: 6, city: 'PRAGUE', place: 'The tunnel complex', title: 'TUNNEL OF A THOUSAND CLOCKS', cue: 'Nick Cutter: pressure and dark', goal: 'reach', length: 4200, sky: 0x06070a, fog: 0x0a0c10, ground: 0x0e0e10, limit: 140, dark: true,
    spawn: [['bat', 6, 9, 2], ['thrall', 4, 6, 3], ['hearse', 11, 15, 1]],
    intro: [['HOWARD', "A mile of tunnel and every clock in Prague is ticking in it. I can hear them. I did not know a clock could sound like a held breath."], ['ODESSA', "Headlights are all you have, baby. Bats eat the dark. Keep your horn warm."]],
    lines: [[700, 'ODESSA', "If the lights go, count to four and steer by the lane lights."], [2300, 'HOWARD', "I am almost sure that wall was farther away a second ago."], [3600, 'ODESSA', "Almost out. Do not say it out loud."]],
    outro: "Daylight, or what is left. The castle sits over the river with all its windows lit like a ship about to leave.",
    twist: "The engine has been running quieter for twelve miles. It is the only thing still on your side." },
  { id: 7, city: 'VIENNA', place: 'The Ringstrasse', title: 'THE BALL THAT NEVER ENDS', cue: 'Albert Sánchez Piñol: the nightly siege', goal: 'hold', seconds: 75, length: 2400, loop: true, sky: 0x1a0c14, fog: 0x2e1622, ground: 0x241818, limit: 130, props: 'lamp',
    spawn: [['thrall', 2.5, 4, 5], ['wolf', 5, 8, 3], ['bat', 9, 13, 1]],
    intro: [['HOWARD', "There is a waltz coming out of every building on the Ring. Nobody is dancing it. The waltz is dancing us."], ['ODESSA', "You hold the Ring till dawn, baby. Seventy-five seconds. They do not knock, they cut in."]],
    lines: [[0, 'ODESSA', "You are not trying to win. You are trying to still be here."], [30, 'HOWARD', "The cafe on the corner says it has been open since 1783 and I do not doubt it."], [60, 'ODESSA', "Fifteen more. Hold the floor."]],
    outro: "Dawn arrives in white gloves. The waltz stops in the middle of a bar and you can hear a dozen people exhale.",
    twist: "A dance card on your dashboard has a last name written in your hand: yours, forty years from now." },
  { id: 8, city: 'BUDAPEST', place: 'The Danube embankment', title: 'THE QUIET BATHS', cue: 'Caitlín R. Kiernan: the grief that stays', goal: 'escort', length: 4000, sky: 0x141a22, fog: 0x2a323c, ground: 0x2a3220, limit: 150, props: 'lamp',
    spawn: [['thrall', 4, 6.5, 3], ['wolf', 7, 11, 2], ['civilian', 4, 6, 3]], ally: { name: 'THE BATHHOUSE BUS', hp: 70 },
    intro: [['HOWARD', "Forty people who came to sit in warm water and talk about chess. The river does not care. The river is attending."], ['ODESSA', "Be gentle with the ones who are only trying to be remembered, Howard."]],
    lines: [[600, 'ODESSA', "That one is not a man. That is what is left of a man's good manners."], [2200, 'HOWARD', "The Danube is the color of coffee and I am the only one in a hurry."], [3500, 'ODESSA', "Past the old bridge and we are done. Mind the lions."]],
    outro: "The bus pulls clear and the river goes still, which is the saddest sound a river can make. The postcard on the windshield smells of pine and cold iron.",
    twist: "It says: BRASOV. BRING A COAT. THE MOUNTAINS ARE COLD AND I AM PUNCTUAL." },
  { id: 9, city: 'BRAȘOV, ROMANIA', place: 'The road to Bran', title: 'THE GATE IS IN THE CARPATHIANS', cue: 'Fracassi, Langan and Poe: the tide comes in wrong', goal: 'boss', length: 5200, sky: 0x0a1018, fog: 0x1a2a38, ground: 0x10181c, limit: 200, boss: { name: 'THE COUNT', hp: 44 }, props: 'tree',
    spawn: [['thrall', 4, 6, 3], ['hearse', 9, 13, 2], ['bat', 8, 12, 2], ['wolf', 8, 12, 2]],
    intro: [['HOWARD', "A castle on a rock, lit like a birthday cake in a bad dream. The gate to hell opens under the courtyard and every hearse in Europe is on this road."], ['ODESSA', "Stop the Count before the moon clears the ridge, Howard. Put a stake where his heart would be and come home."]],
    lines: [[400, 'COUNT', "Mr. Howard. You have driven a very long way to be early."], [2000, 'HOWARD', "I do not have people. I have a block."], [3600, 'COUNT', "Then I will take the block last."], [4600, 'ODESSA', "Stakes, Howard. Every one of them."]],
    outro: "He goes down with the courtesy of a man leaving a long dinner. The gate shuts like a book. The moon clears the ridge and finds nothing at all to complain about.",
    twist: "A porch light goes on in Kansas City. It was never off. It was only waiting for you." },
];

/* ===================== BRITAIN: London and its orbit ===================== */
export const UK_LEGS = [
  { from: 'LONDON', to: 'CANTERBURY', hwy: 'M25 (DARTFORD CROSSING), M2 / A2', miles: 62, hl: [[0.12, 'Greenwich', 'The Prime Meridian and the Cutty Sark sit on the south bank, just inside the orbit.'], [0.3, 'Dartford Crossing', 'The QEII Bridge carries the M25 over the Thames, the biggest cable-stayed crossing of its kind in the UK.'], [0.65, 'Medway', 'The M2 crosses the Medway near Rochester, with its castle above the river.'], [0.97, 'Canterbury', 'The cathedral city, about an hour from London by fast train.']] },
  { from: 'CANTERBURY', to: 'BRIGHTON', hwy: 'M2, M25, M23 / A23', miles: 95, hl: [[0.25, 'The Weald', 'Hop gardens and oast houses on the Kent side of the M25.'], [0.5, 'Croydon', 'One of the biggest of the outer boroughs, about ten miles south of central London.'], [0.75, 'Gatwick Airport', 'The M23 runs right past it.'], [0.97, 'Brighton & Hove', 'Piers, pebbles and the Royal Pavilion.']] },
  { from: 'BRIGHTON', to: 'SOUTHAMPTON', hwy: 'A27 / M27', miles: 65, hl: [[0.25, 'Worthing', 'A South Downs seaside town along the A27.'], [0.5, 'Chichester', 'A cathedral city on the flat Sussex coastal plain.'], [0.75, 'Portsmouth', 'Home of the Royal Navy, with HMS Victory in the historic dockyard.'], [0.97, 'Southampton', 'The port the great liners sailed from, with an ocean terminal.']] },
  { from: 'SOUTHAMPTON', to: 'BATH', hwy: 'M27, A36', miles: 60, hl: [[0.25, 'The New Forest', 'Ancient common land with free-roaming ponies, just west of Southampton.'], [0.55, 'Salisbury', 'The spire of its cathedral is the tallest in Britain at 123 metres.'], [0.97, 'Bath', 'Roman baths and Georgian crescents in honey-coloured stone.']] },
  { from: 'BATH', to: 'BRISTOL', hwy: 'A4 (BATH ROAD)', miles: 13, hl: [[0.3, 'Keynsham', 'A small town on the River Avon, halfway between the two.'], [0.7, 'Brunel\u2019s Temple Meads', 'The 1840 railway terminus designed by Isambard Kingdom Brunel.'], [0.97, 'Clifton Suspension Bridge', 'Brunel\u2019s bridge over the Avon Gorge, opened in 1864.']] },
  { from: 'BRISTOL', to: 'OXFORD', hwy: 'M32, M4, A34', miles: 80, hl: [[0.2, 'The Severn Bridge', 'The M4 gives a view of the Severn estuary and its two crossings.'], [0.45, 'Swindon', 'The Great Western Railway\u2019s old works town.'], [0.7, 'Reading', 'A big commercial and rail hub on the M4, about 38 miles west of London.'], [0.97, 'Oxford', 'Dreaming spires and the River Cherwell.']] },
  { from: 'OXFORD', to: 'BIRMINGHAM', hwy: 'A34, M40', miles: 65, hl: [[0.25, 'Bicester', 'A market town on the A34, close to the M40 junction.'], [0.55, 'Warwick', 'Warwick Castle stands above the Avon, a short hop from the M40.'], [0.97, 'Birmingham', 'The canal city, with more canals than Venice and Spaghetti Junction at the middle of it.']] },
  { from: 'BIRMINGHAM', to: 'COVENTRY', hwy: 'A45 / M6', miles: 20, hl: [[0.35, 'Birmingham Airport', 'Sits beside the A45, between the two cities.'], [0.7, 'Meriden', 'The village generally taken as the geographical centre of England.'], [0.97, 'Coventry', 'The medieval city rebuilt after the Blitz, with the ruined old cathedral beside the new one.']] },
];
export const UK_MISSIONS = [
  { id: 1, city: 'LONDON', place: 'The M25 and the orbit', title: 'THE RING ROAD HAS SEEN YOUR FACE', cue: 'Poe: the tell-tale clock', goal: 'kills', n: 6, length: 3200, sky: 0x1a1830, fog: 0x2e2c44, ground: 0x1a2418, limit: 150, props: 'lamp',
    spawn: [['thrall', 4.5, 7, 3], ['civilian', 3, 5, 4]],
    intro: [['HOWARD', "London. Greenwich on the left, Croydon on the right, the whole orbit going round the M25 like water round a drain. Dracula keeps a hearse in every borough."], ['ODESSA', "Mind the black cabs, baby. They have seen worse than you."]],
    lines: [[300, 'ODESSA', "Stakes on the spacebar. Over here they call it a wooden peg, and they apologise first."], [1500, 'HOWARD', "Every bus in London is on a mission. I have never felt so seen."], [2600, 'ODESSA', "Six and the ring goes quiet. Do not stake the man with the umbrella."]],
    outro: "Six hearses and a very polite tow truck. The ring road takes a long breath. A rail ticket on your wiper says Canterbury, one way.",
    twist: "It is stamped with the time you will arrive, and the time is wrong by exactly one hour." },
  { id: 2, city: 'CANTERBURY', place: 'The pilgrims\u2019 road', title: 'THE LAST PILGRIM COACH', cue: 'Clark Ashton Smith: a doomed procession', goal: 'escort', length: 3800, sky: 0x201830, fog: 0x3a2c50, ground: 0x1c241c, limit: 160, props: 'tree',
    spawn: [['thrall', 4, 6.5, 3], ['wolf', 9, 14, 2], ['civilian', 3, 5, 4]], ally: { name: 'THE PILGRIM COACH', hp: 60 },
    intro: [['HOWARD', "Forty pilgrims on a coach tour of the cathedral, and all they wanted was a gift shop. Keep that coach whole. Somebody's aunt is on it."], ['ODESSA', "Cobbles ahead, baby. The wolves came for the tour guide."]],
    lines: [[600, 'ODESSA', "It is a very old road, and it remembers everyone who died on it."], [2100, 'HOWARD', "The wolf is wearing a tiny anorak. This is Kent."], [3300, 'ODESSA', "Cathedral is in sight. Do not look at the west window."]],
    outro: "The coach rolls into the car park and the tour guide counts heads twice. One more than she started with.",
    twist: "The extra pilgrim buys you a postcard. It is addressed from the sea, and it says Brighton." },
  { id: 3, city: 'BRIGHTON & HOVE', place: 'The seafront', title: 'THREE LAPS OF A DEAD PIER', cue: 'Frank Belknap Long: the black dead thing', goal: 'reach', length: 5200, sky: 0x201018, fog: 0x3a1c28, ground: 0x241a1a, limit: 150, laps: 3, props: 'lamp',
    spawn: [['hearse', 6, 9, 2], ['thrall', 3.5, 5.5, 4], ['bat', 11, 16, 1]],
    intro: [['HOWARD', "Three laps of the seafront. The pier's lights are on and nobody is home. Brighton is the one place where a vampire would blend in perfectly and it is making me nervous."], ['ODESSA', "Nitro on Shift, baby. Stay off the shingle."]],
    lines: [[900, 'ODESSA', "Every light on that pier is blinking in time with something."], [2800, 'HOWARD', "Lap two. A seagull is looking at me like it owns the freehold."], [4400, 'ODESSA', "Last lap. The tide is coming in the wrong way, Howard."]],
    outro: "The third lap closes and every bulb on the pier goes out together, as if somebody caught it at a bad moment.",
    twist: "Your lap times are written in chip fat on the rail. Your name is spelled right." },
  { id: 4, city: 'SOUTHAMPTON', place: 'The docks', title: 'THE LINER THAT NEVER SAILED', cue: 'Hodgson and Poe: ships and the voice in the night', goal: 'kills', n: 10, length: 4400, sky: 0x10181e, fog: 0x1c2c36, ground: 0x1e2c1a, limit: 160, props: 'pylon',
    spawn: [['wolf', 3.5, 6, 4], ['thrall', 6, 9, 2], ['civilian', 2.5, 4, 5]],
    intro: [['HOWARD', "Container cranes like gallows, and a ghost liner tied up at berth forty with every light on. A port is where you meet whoever did not make it home."], ['ODESSA', "Ten of them, baby. Watch the dockers. They only look like thralls."]],
    lines: [[800, 'HOWARD', "I have been waved at by a crane operator and I am not certain what he meant."], [2400, 'ODESSA', "The wolves came in on the tide. You will know them."], [3800, 'HOWARD', "Ten. Not one of them was a longshoreman. I am a gentleman."]],
    outro: "Ten in the water and the foghorn answers, one note flat.",
    twist: "It is a ship's horn that has not sounded since 1912." },
  { id: 5, city: 'BATH', place: 'The crescents', title: 'THE WATERS ARE ONLY WARM', cue: 'William Hope Hodgson: the voice in the night', goal: 'reach', length: 3600, sky: 0x1c2228, fog: 0x4a5258, ground: 0x1f2a22, limit: 120, fogThick: true, props: 'lamp',
    spawn: [['thrall', 4, 6, 3], ['civilian', 4, 6, 3], ['bat', 10, 14, 1]],
    intro: [['HOWARD', "Georgian honey-stone in a pea-souper. Two thousand years of people lying in warm water and not asking where the heat comes from."], ['ODESSA', "Listen, baby. The horn lights them. Something in the steam is asking for a lift."]],
    lines: [[600, 'VOICE', "Hello? The water is warm and the night is long. Would you be so kind?"], [1900, 'HOWARD', "Everything I know about ghosts, I learned from men who owed me Friday."], [3000, 'VOICE', "Please. I came for my health. I do not think I was ever a guest."]],
    outro: "You come out of the steam like a coin out of a sleeve. The voice thanks you politely, and keeps thanking you for a mile too long.",
    twist: "It is on the CB. It has been on the CB since London." },
  { id: 6, city: 'BRISTOL', place: 'The Avon Gorge', title: 'BRUNEL\u2019S LONGEST NIGHT', cue: 'Nick Cutter: pressure and dark', goal: 'reach', length: 4200, sky: 0x06070a, fog: 0x0a0c10, ground: 0x0e0e10, limit: 140, dark: true,
    spawn: [['bat', 6, 9, 2], ['thrall', 4, 6, 3], ['hearse', 11, 15, 1]],
    intro: [['HOWARD', "A mile of tunnel under the old railway works and something is knocking in the brickwork. I do not like how patient it sounds."], ['ODESSA', "Headlights are all you have, baby. Bats eat the dark. Keep your horn warm."]],
    lines: [[700, 'ODESSA', "If the lights go, count to four and steer by the lane lights."], [2300, 'HOWARD', "I am almost sure that wall was farther away a second ago."], [3600, 'ODESSA', "Almost out. Do not say it out loud."]],
    outro: "Daylight, or what is left. The suspension bridge hangs over the gorge with every lamp lit like a ship about to leave.",
    twist: "The engine has been running quieter for twelve miles. It is the only thing still on your side." },
  { id: 7, city: 'OXFORD', place: 'The ring road', title: 'THE COLLEGE THAT NEVER CLOSES', cue: 'Albert S\u00e1nchez Pi\u00f1ol: the nightly siege', goal: 'hold', seconds: 75, length: 2400, loop: true, sky: 0x1a0c14, fog: 0x2e1622, ground: 0x241818, limit: 130, props: 'lamp',
    spawn: [['thrall', 2.5, 4, 5], ['wolf', 5, 8, 3], ['bat', 9, 13, 1]],
    intro: [['HOWARD', "Every college bell in Oxford is ringing and nobody is ringing them. The dreaming spires have woken up and they have opinions."], ['ODESSA', "You hold the ring road till dawn, baby. Seventy-five seconds. They do not knock, they enrol."]],
    lines: [[0, 'ODESSA', "You are not trying to win. You are trying to still be here."], [30, 'HOWARD', "The pub on the corner says it has been open since 1242 and I do not doubt it."], [60, 'ODESSA', "Fifteen more. Hold the floor."]],
    outro: "Dawn arrives in a mortarboard. The bells stop in the middle of a peal and you can hear a dozen people exhale.",
    twist: "A matriculation card on your dashboard has a last name written in your hand: yours, forty years from now." },
  { id: 8, city: 'BIRMINGHAM', place: 'Spaghetti Junction', title: 'THE JUNCTION THAT FORGOT ITSELF', cue: 'Caitl\u00edn R. Kiernan: the grief that stays', goal: 'escort', length: 4000, sky: 0x141a22, fog: 0x2a323c, ground: 0x2a3220, limit: 150, props: 'pylon',
    spawn: [['thrall', 4, 6.5, 3], ['wolf', 7, 11, 2], ['civilian', 4, 6, 3]], ally: { name: 'THE NIGHT BUS', hp: 70 },
    intro: [['HOWARD', "Eighteen routes in one interchange and the canal running underneath all of it. Forty people on a night bus who only wanted to be home."], ['ODESSA', "Be gentle with the ones who are only trying to be remembered, Howard."]],
    lines: [[600, 'ODESSA', "That one is not a man. That is what is left of a man's good manners."], [2200, 'HOWARD', "The canal is the color of tea and I am the only one in a hurry."], [3500, 'ODESSA', "Past the last slip road and we are done. Mind the lions."]],
    outro: "The bus pulls clear and the canal goes still, which is the saddest sound a canal can make. The postcard on the windshield smells of coal smoke and cold iron.",
    twist: "It says: COVENTRY. BRING A COAT. THE RUINS ARE COLD AND I AM PUNCTUAL." },
  { id: 9, city: 'COVENTRY', place: 'The old cathedral', title: 'THE GATE IS IN THE BLITZ', cue: 'Fracassi, Langan and Poe: the tide comes in wrong', goal: 'boss', length: 5200, sky: 0x0a1018, fog: 0x1a2a38, ground: 0x10181c, limit: 200, boss: { name: 'THE COUNT', hp: 44 }, props: 'cross',
    spawn: [['thrall', 4, 6, 3], ['hearse', 9, 13, 2], ['bat', 8, 12, 2], ['wolf', 8, 12, 2]],
    intro: [['HOWARD', "A cathedral with no roof, lit like a birthday cake in a bad dream. The gate to hell opens under the nave and every hearse in England is on this ring road."], ['ODESSA', "Stop the Count before the moon clears the tower, Howard. Put a stake where his heart would be and come home."]],
    lines: [[400, 'COUNT', "Mr. Howard. You have driven a very long way to be early."], [2000, 'HOWARD', "I do not have people. I have a block."], [3600, 'COUNT', "Then I will take the block last."], [4600, 'ODESSA', "Stakes, Howard. Every one of them."]],
    outro: "He goes down with the courtesy of a man leaving a long dinner. The gate shuts like a book. The moon clears the tower and finds nothing at all to complain about.",
    twist: "A porch light goes on in Kansas City. It was never off. It was only waiting for you." },
];
export const ROUTES = { us: { name: 'AMERICA · I-70', missions: MISSIONS, legs: US_LEGS, unit: 'mi' }, eu: { name: 'EUROPE · THE OLD ROAD', missions: EU_MISSIONS, legs: EU_LEGS, unit: 'km' }, uk: { name: 'BRITAIN · LONDON AND ITS ORBIT', missions: UK_MISSIONS, legs: UK_LEGS, unit: 'mi' } };
