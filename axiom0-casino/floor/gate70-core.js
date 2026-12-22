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
  constructor({ rng = Math.random, mission = 0, carry = {} } = {}) {
    this.rng = rng; this.mi = mission; this.m = MISSIONS[mission];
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
