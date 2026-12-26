/**
 * Infinite Queen, challenge 10: THE LAST DRIVE. RESERVE: nothing on the site reads this until it is released. Darkness 10.
 * Place: Genessee Street in the West Bottoms, West 12th Street to West 14th, then a pen that isn't on any map.
 *
 * NEW RULE, THE DRIVE. A herd that has been dead for years is driven down the street, wall to wall. The bricks shake for three seconds
 * first. Get up off the street: a loading dock, a crate, the roof of a cab. From half way down, some of the docks are rotten and hold her for only a moment.
 * The herd doesn't care whose side anybody is on. In the pen she needs that: when the Drover whistles, bullets can't touch him, and the only
 * thing that can is his own herd. Stand in the road, let him come for her, and step out of it.
 *
 * The street is real. maps/streets/kc-west-bottoms.json ((c) OpenStreetMap contributors, ODbL): Genessee runs 206.7 m from West 12th Street
 * (39.099816, -94.604695) to West 14th (39.097956, -94.604808), and no street crosses it on the way. The level is that block, at full size.
 *
 * TRUE, and where it comes from (read 24 Dec 2026): the Kansas City Stockyards were founded in 1871 and closed in 1991. At their peak only
 * Chicago's were bigger. The flood of 1951 drowned thousands of animals there and the yards never recovered. The Live Stock Exchange at 1600
 * Genessee opened in 1911. https://en.wikipedia.org/wiki/Kansas_City_Stockyards, https://theclio.com/entry/202779,
 * https://theclio.com/entry/24270. Everything about Malakor, the Drover and the herd is made up.
 *
 * No imports: queen-core.js hands it the parts it builds with (addLevel), so there is no circle.
 */
export const STREET = Object.freeze({ map: 'maps/streets/kc-west-bottoms.json', way: 'Genessee Street', from: [-94.604695, 39.099816], to: [-94.604808, 39.097956], length: 206.7, credit: '\u00a9 OpenStreetMap contributors' });
export const HERD = Object.freeze({ warn: 3, speed: 21, length: 34, hurt: 38, clear: 1.2 });

export function level({ Foot, B }) {
  const L = STREET.length, W = 13;
  /** On foot, with the herd. stage.drive: { every, first, from, to (z, she runs toward -z), half (how wide), pen (the Drover's) }. */
  class Drive extends Foot {
    constructor(stage, game) { super(stage, game); this.herd = { left: stage.drive.first, warned: false, front: null, pass: 0, hit: -1 }; }
    /** Seconds until the front of the herd reaches z, or null when nothing is coming. */
    until(z) { const h = this.herd, d = this.stage.drive; if (h.front !== null) return h.front - HERD.length < z ? Math.max(0, (h.front - z) / HERD.speed) : null; return h.warned ? h.left + (d.from - z) / HERD.speed : null; }
    /** Is this spot under the herd right now? */
    under(o) { const h = this.herd, d = this.stage.drive; return h.front !== null && Math.abs(o.x) < d.half && o.z > h.front && o.z < h.front + HERD.length && o.y < HERD.clear; }
    step(dt, i) {
      const h = this.herd, d = this.stage.drive; if (!this.over) {
        if (h.front === null) { h.left -= dt; if (!h.warned && h.left <= HERD.warn) { h.warned = true; this.game.emit('herd', { warn: true }); if (this.drover && this.drover.shield) this.game.emit('whistle', {}); } if (h.left <= 0) { h.front = d.from; h.pass++; this.game.emit('herd', { pass: h.pass }); } }
        else { h.front -= HERD.speed * dt; if (h.front + HERD.length < d.to) { h.front = null; h.warned = false; h.left = d.every; } }
        if (h.warned && (h.shake = (h.shake || 0) - dt) <= 0) { h.shake = 0.45; this.game.emit('rumble', {}); }
      }
      super.step(dt, i); if (this.over || this.game.play !== this) return;
      if (this.under(this.p) && h.hit !== h.pass) { h.hit = h.pass; this.p.roll = 0; this.p.hurt = 0; this.hit(HERD.hurt, 'herd'); this.p.vy = 5; this.p.ground = false; }
      for (const f of this.foes) if (f.hp > 0 && this.under(f) && f.trod !== h.pass) { f.trod = h.pass; if (f === this.drover) { if (f.shield) { f.shield = false; f.open = 6.5; this.game.emit('phase', { text: 'His own herd went over him. Now, while he is down.' }); } this.damage(f, 70); } else this.damage(f, 999); }
    }
    get drover() { return this.foes.find((f) => f.drover) || null; }
    goal() { const g = super.goal(), t = this.until(this.p.z); if (t !== null && t < 5 && Math.abs(this.p.x) < this.stage.drive.half && this.p.y < HERD.clear) { const bait = this.drover?.shield; return { ...g, text: bait ? 'Let him come. Then get out of the road.' : 'Get up off the street', n: `${Math.ceil(t)}` }; } if (this.drover?.shield) return { ...g, text: 'Bullets can\u2019t touch him. Bait him into the road.' }; return g; }
    /** The Drover: half way down he whistles, and after that only the herd opens him up. While it's coming he walks straight at her. */
    boss(dt, f) {
      if (f.phase === 1 && f.hp < f.max * 0.55) { f.phase = 2; f.shield = true; this.herd.left = Math.min(this.herd.left, 6); this.game.emit('phase', { text: 'He whistled for them. Bullets can\u2019t touch him now. Put him in the road.' }); }
      if (f.phase === 2 && !f.shield && (f.open -= dt) <= 0) { f.shield = true; this.game.emit('phase', { text: 'He is up again. Do it again.' }); }
      const coming = f.shield && (this.herd.warned || this.herd.front !== null); f.still = coming; if (!coming) return;
      const dx = this.p.x - f.x, dz = this.p.z - f.z, d = Math.hypot(dx, dz) || 1; if (d < 1.7) { if ((f.grab = (f.grab || 0) - dt) <= 0) { f.grab = 1.1; this.hit(10, 'grab'); } return; }
      const v = 4.3, x = f.x + dx / d * v * dt, z = f.z + dz / d * v * dt; if (!this.solids.some((b) => !b.gone && b.y1 > f.y + 0.5 && x + 0.7 > b.x0 && x - 0.7 < b.x1 && z + 0.7 > b.z0 && z - 0.7 < b.z1)) { f.x = x; f.z = z; f.v = v; }
    }
  }

  /* the street: brick from wall to wall, docks and crates to climb, alternating sides, never more than a few seconds apart */
  const wall = (side, z, d, h) => B(side * (W + 1), 0, z, 2, h, d, 'brick', { slick: true }), dock = (side, z, more = {}) => B(side * 9.6, 0, z, 5.4, 1.5, 7, more.crumble ? 'bale' : 'bar', more);
  const street = [B(0, -1, 10 - (L + 30) / 2, W * 2, 1, L + 30, 'floor'), B(0, 0, 11, W * 2 + 4, 13, 2, 'brick', { slick: true })];
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) street.push(wall(s, -2 - k * 25, 25, 11 + ((k * 5 + (s > 0 ? 3 : 0)) % 7)));
  street.push(dock(1, -14), dock(-1, -34), dock(1, -54), dock(-1, -74), dock(1, -94), B(-1, 0, -106, 2.6, 1.6, 6, 'vent'), dock(-1, -116, { crumble: 2.4 }), dock(1, -132), dock(-1, -148, { crumble: 2.4 }), dock(1, -164, { crumble: 2.4 }), dock(-1, -176), dock(1, -190));
  street.push(B(10.6, 1.5, -54, 2, 1.5, 2, 'vent'), B(0, 0, -L - 3, W * 2, 7, 1.4, 'gate', { slick: true, door: 'items' }));
  const pens = [B(0, -1, 0, 44, 1, 44, 'floor')]; for (const s of [-1, 1]) { pens.push(B(s * 22.5, 0, 0, 1, 9, 46, 'brick', { slick: true })); pens.push(B(s * 13.7, 0, s * 22.5, 16.6, 9, 1, 'brick', { slick: true }), B(-s * 13.7, 0, s * 22.5, 16.6, 9, 1, 'brick', { slick: true })); for (const z of [-15, 0, 15]) pens.push(B(s * 15, 0, z, 2.4, 1.2, 2.4, 'bale')); }
  for (const s of [-1, 1]) pens.push(B(0, 0, s * 22.8, 11, 9, 0.6, 'gate', { slick: true }));

  return {
    id: 10, darkness: 10, name: 'The Last Drive', place: 'Genessee Street, the West Bottoms', set: 'stock', street: STREET,
    intro: 'The stockyards. For a hundred and twenty years this was the last walk a whole lot of cattle ever took, and only Chicago had a bigger one. The river came up in fifty one and drowned them in the pens. They shut the gates for good in ninety one. So tell me why I can hear hooves. Malakor lost his Herald, so he went and got a Drover. And it isn\u2019t only cattle he\u2019s driving. There are ear tags in the road, and the tags have addresses on them. I know every one of those porches.',
    outro: 'I read them all out loud, every tag, name and street, and one by one they turned around and went home. The last tag was still warm. It hasn\u2019t been used yet. It has my address on it.',
    stages: [
      { mode: 'foot', Play: Drive, set: 'stock', start: [0, 0, 4], floor: -8, seed: 10, solids: street, drive: { first: 7, every: 6.5, from: 8, to: -L - 4, half: W }, foes: [['gun', 9.6, 1.5, -54, { still: true, sight: 24 }], ['knife', -2, 0, -80, { sight: 16 }], ['gun', 9.6, 1.5, -132, { still: true, sight: 22 }], ['knife', 3, 0, -156, { sight: 15 }]],
        items: [[-3, -24], [4, -64], [-4, -122], [2, -182]].map(([x, z]) => ({ x, y: 0, z, r: 1.7, relic: true })), itemText: 'Pick up the ear tags', secrets: [[10.6, 3, -54]], exit: [0, 0, -L - 8, 3], goalText: 'Through the gate', path: [[0, 0, -10], [0, 0, -L - 8]] },
      { mode: 'foot', Play: Drive, set: 'stock', start: [-11, 0, 14], floor: -8, seed: 12, solids: pens, area: [-19, -19, 19, 19], drive: { first: 12, every: 5, from: 22, to: -22, half: 5.4, pen: true }, foes: [['rook', 11, 0, -9, { awake: true, drover: true, name: 'The Drover' }]], boss: true, bossText: 'Bring the Drover down', path: [] },
    ],
  };
}
