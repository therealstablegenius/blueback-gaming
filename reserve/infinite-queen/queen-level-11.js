/**
 * Infinite Queen, challenge 11: PORCH LIGHT. RESERVE: nothing on the site reads this until it is released. Darkness 11.
 * Place: The Paseo, East 12th Street to East 14th Street, then the yard in front of the building she grew up in, which is made up.
 *
 * NEW RULE, THE DARK. Every light on the block is out, and what's in the dark bites. One bullet lights a street lamp, and the lamp burns
 * for a few seconds. She can go two seconds without one, and she heals while she stands in it. Nothing standing in the dark can be aimed at, so a lamp is also how she finds them.
 * Further down some of the lamps are broken for good. The Lamplighter does the job backwards: any lamp he gets close to goes out, he can
 * only be hurt while he's standing in the light, and when she's in the dark he comes for her.
 *
 * The street is real. maps/streets/kc-18th-and-vine.json ((c) OpenStreetMap contributors, ODbL): the southbound side of The Paseo runs
 * 305.1 m from East 12th Street (39.099297, -94.564073) to East 14th (39.096576, -94.564482). East 13th Street crosses it in two pieces, at
 * 133.5 m and 159.3 m. The level is those two blocks, at full size, with the opening for 13th where it really is. The houses are made up.
 *
 * TRUE, and where it comes from (read 24 Dec 2026): The Paseo from 9th Street to 18th was finished in 1899, with a sunken garden, a terrace
 * wall and an old Spanish cannon at 12th. https://kclibrary.org/node/25893 (also https://www.kcur.org/community/2017-05-23/the-history-behind-the-paseo-one-of-kansas-citys-first-boulevards).
 * Electric Park opened at 46th and The Paseo in 1907, was said to have 100,000 light bulbs, and much of it burned in 1925.
 * https://en.wikipedia.org/wiki/Electric_Park,_Kansas_City, https://theclio.com/entry/200472. Malakor, the Lamplighter and the dark are made up.
 *
 * No imports: queen-core.js hands it the parts it builds with (addLevel), so there is no circle.
 */
export const PASEO = Object.freeze({ map: 'maps/streets/kc-18th-and-vine.json', way: 'The Paseo', from: [-94.564073, 39.099297], to: [-94.564482, 39.096576], length: 305.1, cross: Object.freeze([133.5, 159.3]), credit: '\u00a9 OpenStreetMap contributors' });
/** reach: how far a lamp throws. brave: seconds she can go without one. every: seconds between bites after that. */
export const DARK = Object.freeze({ reach: 8, brave: 2, every: 0.8, hurt: 9, near: 4, high: 4.3 });

export function level({ Foot, B, clear }) {
  const L = PASEO.length, W = 13, [C0, C1] = PASEO.cross;
  /** On foot, in the dark. stage.lamps: [x, z, { on: lit when she gets there, dead: never lights }]. stage.burn: seconds, or a function of z. */
  class Dark extends Foot {
    constructor(stage, game) { super(stage, game); this.lamps = stage.lamps.map(([x, z, more = {}]) => ({ x, y: DARK.high, z, hp: 10, got: false, on: !!more.on, t: more.on ? more.on : 0, dead: !!more.dead, lamp: true })); this.dread = 0; this.lit = 0; const b = this.lighter; if (b && game.hard) b.hp = b.max = b.max * 1.25; }
    get lighter() { return this.foes.find((f) => f.lighter) || null; }
    /** Is this spot in the light? */
    bright(o) { return this.lamps.some((l) => l.on && Math.hypot(l.x - o.x, l.z - o.z) < DARK.reach); }
    burn(l) { const b = this.stage.burn; return typeof b === 'function' ? b(l.z) : this.lighter?.phase === 2 ? b * 0.75 : b; }
    /** Nothing in the dark can be aimed at unless it's right on top of her. A lamp that's out can be. */
    target(yaw, pitch = 0) {
      const p = this.p, all = this.foes; this.foes = all.filter((f) => this.bright(f) || Math.hypot(f.x - p.x, f.z - p.z) < DARK.near); let best = super.target(yaw, pitch); this.foes = all; const eye = { x: p.x, y: p.y + 1.45, z: p.z };
      for (const l of this.lamps) { if (l.dead || (l.on && l.t > 2.5)) continue; const dx = l.x - eye.x, dy = l.y - eye.y, dz = l.z - eye.z, d = Math.hypot(dx, dy, dz); if (d > 44) continue; let a = Math.atan2(-dx, -dz) - yaw; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a > 0.42 || Math.abs(Math.asin(dy / d) - pitch) > 0.75 || !clear(eye, l, this.solids)) continue; const score = a * 30 + d + 6; if (!best || score < best.score) best = { i: l, x: l.x, y: l.y, z: l.z, d, score }; } return best;
    }
    goal() { const g = super.goal(); if (this.dread > 0.7) return { ...g, text: 'Get in the light', n: '' }; if (!this.lit) return { text: 'Shoot the next lamp', at: this.lamps.find((l) => !l.on && !l.dead) }; return g; }
    step(dt, i) {
      super.step(dt, i); if (this.over || this.game.play !== this) return; const p = this.p;
      for (const l of this.lamps) { if (l.got) { l.got = false; l.hp = 10; l.on = true; l.t = this.burn(l); this.lit++; } if (l.on && (l.t -= dt) <= 0) { l.on = false; this.game.emit('lampout', l); } }
      if (this.bright(p)) { this.dread = Math.max(0, this.dread - dt * 4); this.told = false; if (this.game.hp < 100) this.game.hp = Math.min(100, this.game.hp + dt * 5); /* she gets her breath back in the light */ return; }
      this.dread += dt; if (this.dread > 0.9 && !this.told) { this.told = true; this.game.emit('dark', {}); } if (this.dread > DARK.brave) { this.dread = DARK.brave - DARK.every; p.roll = 0; p.hurt = 0; this.hit(DARK.hurt, 'dark'); }
    }
    /** The Lamplighter. Lamps near him go out. Half way down he puts out every one of them, and after that he comes at her whenever she's in the dark. */
    boss(dt, f) {
      for (const l of this.lamps) if (l.on && l.t > 1.6 && Math.hypot(l.x - f.x, l.z - f.z) < 5) { l.t = 1.6; this.game.emit('snuff', l); }
      if (f.phase === 1 && f.hp < f.max * 0.5) { f.phase = 2; for (const l of this.lamps) if (l.on) { l.on = false; l.t = 0; } this.game.emit('blackout', {}); this.game.emit('phase', { text: 'He put them all out. Don\u2019t let him find you in the dark.' }); }
      const hunt = f.phase === 2 && !this.bright(this.p); f.still = hunt; if (!hunt) return; const dx = this.p.x - f.x, dz = this.p.z - f.z, d = Math.hypot(dx, dz) || 1; if (d < 1.7) { if ((f.grab = (f.grab || 0) - dt) <= 0) { f.grab = 1.2; this.hit(12, 'grab'); } return; }
      const v = 4.6, x = f.x + dx / d * v * dt, z = f.z + dz / d * v * dt; if (!this.solids.some((b) => !b.gone && b.y1 > f.y + 0.5 && x + 0.7 > b.x0 && x - 0.7 < b.x1 && z + 0.7 > b.z0 && z - 0.7 < b.z1)) { f.x = x; f.z = z; f.v = v; }
    }
  }

  /* the street: porches on the west side, the parkway wall on the east, and a dark opening where 13th goes through */
  const street = [B(0, -1, 10 - (L + 34) / 2, W * 2 + 30, 1, L + 34, 'floor'), B(0, 0, 11, W * 2 + 4, 12, 2, 'gate', { slick: true, car: true })], houses = [];
  const row = (z0, z1) => { const n = Math.round((z0 - z1) / 14), d = (z0 - z1) / n; for (let k = 0; k < n; k++) { const z = z0 - (k + 0.5) * d; houses.push(z); street.push(B(W + 3, 0, z, 6, 7 + (k * 5) % 3 * 1.4, d, 'brick', { slick: true, house: true }), B(W - 1.2, 0, z, 2.4, 0.5, 5, 'deco', { porch: true })); } street.push(B(-W - 0.5, 0, (z0 + z1) / 2, 1, 9, z0 - z1, 'gate', { slick: true, car: true, park: true })); };
  row(10, -C0); row(-C1, -L); for (const e of [-1, 1]) { street.push(B(e * (W + 14), 0, -(C0 + C1) / 2, 2, 9, C1 - C0, 'brick', { slick: true })); for (const z of [-C0 + 0.5, -C1 - 0.5]) street.push(B(e * (W + 7), 0, z, 13, 8, 1, 'brick', { slick: true })); }
  for (const [x, z] of [[8.6, -31], [-8.4, -72], [8.4, -108], [-8.2, -186], [8.6, -224], [-8.4, -262]]) street.push(B(x, 0, z, 2, 1.3, 4.4, 'vent', { car: true, parked: true })); street.push(B(0, 0, -L - 3, W * 2 + 2, 7, 1.4, 'gate', { slick: true, door: 'items' }));
  const lamps = []; for (let k = 0, z = -4; z > -L + 6; z -= k > 8 ? 17.5 : 19, k++) lamps.push([k % 2 ? 3.4 : -3.4, z, k ? { dead: [7, 11, 15].includes(k) } : { on: 14 }]);
  const yard = [B(0, -1, 0, 46, 1, 46, 'floor')]; for (const s of [-1, 1]) yard.push(B(s * 23.5, 0, 0, 1, 9, 48, 'brick', { slick: true }), B(0, 0, s * 23.5, 48, 9, 1, 'brick', { slick: true })); for (const [x, z] of [[-3.5, 4], [4, -4], [-15, -1], [15, 2]]) yard.push(B(x, 0, z, 2.2, 1.2, 2.2, 'deco'));

  return {
    id: 11, darkness: 11, name: 'Porch Light', place: 'The Paseo, Twelfth to Fourteenth', set: 'paseo', street: PASEO, houses,
    intro: 'That tag had my address on it, so I went home to meet him. The Paseo. They finished this stretch in eighteen ninety nine, sunken garden, old Spanish cannon and all. Way down the other end, a park used to brag on a hundred thousand light bulbs, till it burned in twenty five. Tonight there isn\u2019t one. Malakor sent a Lamplighter, and he does the job backwards. Every porch he puts out, somebody inside forgets how to wake up. He\u2019s four doors from mine.',
    outro: 'I put every bulb back myself, door to door, and I heard them wake up behind me, one house at a time. Mine was the last porch. The light came on before I touched it. The door was open. And there was one plate on the table, still hot, and it wasn\u2019t set for me.',
    stages: [
      { mode: 'foot', Play: Dark, set: 'paseo', start: [0, 0, 4], floor: -8, seed: 11, solids: street, lamps, burn: (z) => (z > -C0 ? 11 : 8.5), foes: [['gun', 3, 0, -64, { sight: 22 }], ['knife', -3, 0, -100, { sight: 18 }], ['gun', 18, 0, -(C0 + C1) / 2, { still: true, sight: 24 }], ['knife', 2, 0, -196, { sight: 18 }], ['gun', -4, 0, -238, { sight: 22 }], ['hound', 3, 0, -276, { sight: 16 }]],
        items: [[9.2, -50], [-9.4, -118], [-9.4, -200], [-9, -270]].map(([x, z]) => ({ x, y: 0, z, r: 1.8, relic: true })), itemText: 'Find the porch bulbs', secrets: [[-20, 0, -(C0 + C1) / 2]], exit: [0, 0, -L - 8, 3], goalText: 'Get to my porch', path: [[0, 0, -10], [0, 0, -L - 8]] },
      { mode: 'foot', Play: Dark, set: 'paseo', start: [0, 0, 17], floor: -8, seed: 14, solids: yard, area: [-20, -20, 20, 20], yard: true, burn: 11, lamps: [[0, 13, { on: 9 }], [-11, 8], [11, 8], [-11, -7], [11, -7], [0, -14], [0, 0.5]], foes: [['rook', 0, 0, -12, { awake: true, lighter: true, name: 'The Lamplighter', hp: 860, max: 860 }]], boss: true, bossText: 'Light him up, then bring him down', path: [] },
    ],
  };
}
