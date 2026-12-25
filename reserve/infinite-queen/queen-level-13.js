/**
 * Infinite Queen, challenge 13: FOUR BARS BEHIND. RESERVE: nothing on the site reads this until it is released. Darkness 13.
 * Place: Highland Avenue in the 18th and Vine district, from East 18th Street past East 19th to where the street runs out, then a dance hall
 * that isn't on any map.
 *
 * NEW RULE, THE ECHO. Something is walking where she walked. It does what she did, a few seconds late, on exactly the same ground. Stand still
 * and it catches up. Come back over her own steps and she meets it. What it can't do is look first: there are rotten boards on this street
 * that hold once and not twice, so she runs over one, and it follows her, and it goes through. The same goes for her if she forgets and steps
 * there again, so on the way back she has to jump. In the hall nothing hurts it until it has gone through the floor.
 *
 * The street is real. maps/streets/kc-18th-and-vine.json ((c) OpenStreetMap contributors, ODbL): Highland runs 270.6 m from East 18th Street
 * (39.091175, -94.562147) south to its end (39.088742, -94.562288), and East 19th crosses it at 152.7 m. The level is that street at full size,
 * with the opening for 19th where it really is. The buildings, the two alleys and the boards are made up.
 *
 * TRUE, and where it comes from (read 25 Dec 2026): Musicians Local 627, one of the country's African-American musicians' unions, was
 * established in 1917 (https://aahtkc.org/mutualmusiciansfoundation) and in 1929 bought a plain brick two-story building and the small house next
 * to it at 1823-25 Highland (https://libweb.umkc.edu/spec-col/local627/text/territorial/index.htm). Musicians still gather there after midnight on
 * Friday and Saturday nights and play into the morning. It became a National Historic Landmark in 1981
 * (https://en.wikipedia.org/wiki/Mutual_Musicians_Foundation). Kansas City's players had competitive jam sessions called cutting contests, which
 * went on until the last of them were ready for bed or breakfast (https://plainshumanities.unl.edu/encyclopedia/doc/egp.mus.025.html).
 * Malakor, the other Arrion and the hall at the end are made up. The real house isn't shown, and nobody who ever played there is named.
 *
 * No imports: queen-core.js hands it the parts it builds with (addLevel), so there is no circle.
 */
export const HIGHLAND = Object.freeze({ map: 'maps/streets/kc-18th-and-vine.json', way: 'Highland Avenue', from: [-94.562147, 39.091175], to: [-94.562288, 39.088742], length: 270.6, cross: 152.7, credit: '\u00a9 OpenStreetMap contributors' });
/** lag: seconds behind her. quick: how far behind once it's hurt. second: how much later the other one is. reach: how close it has to get.
 *  gone: seconds before it's back out of a hole on the street. open: the same in the hall, and all the time she has to hurt it. mend: a board. */
export const ECHO = Object.freeze({ lag: 4, quick: 3.2, second: 2.6, reach: 0.85, hurt: 24, gone: 9, open: 5.5, mend: 9, drop: 60, start: 3, near: 5 });

export function level({ Foot, B }) {
  const L = HIGHLAND.length, W = 13, C = HIGHLAND.cross, ALLEY = [[1, -78], [-1, -214]], DEEP = 17;
  /** On foot, with the echo behind her. stage.boards: [x, z, width, depth]. */
  class Echo extends Foot {
    constructor(stage, game) {
      super(stage, game); this.boards = stage.boards.map(([x, z, w, d]) => ({ x, z, w, d, state: 'whole', t: 0, on: false })); this.trail = []; this.now = 0; this.firm = { ...this.safe }; this.dropped = 0; this.woke = false;
      this.echoes = [this.echo(0)]; const b = this.other; if (b && game.hard) b.hp = b.max = b.max * 1.15;
    }
    echo(more) { return { x: this.p.x, y: 0, z: this.p.z, yaw: 0, v: 0, state: 'wait', since: this.now, more, seen: false, from: null, t: 0 }; }
    get other() { return this.foes.find((f) => f.other) || null; }
    get lag() { return this.other?.phase === 2 ? ECHO.quick : ECHO.lag; }
    /** The rotten board under somebody, if there is one. Whoever is in the air is not on it. */
    under(o) { return o.y < 0.25 && o.y > -0.4 ? this.boards.find((b) => Math.abs(o.x - b.x) < b.w / 2 && Math.abs(o.z - b.z) < b.d / 2) || null : null; }
    /** Where she was at that moment. */
    then(t) { let k = this.trail.length - 1; while (k > 0 && this.trail[k].t > t) k--; return this.trail[k]; }
    /** It loses her, and starts again from where she is now. */
    again(e) { e.from = e.seen ? { x: e.x, y: Math.max(0, e.y), z: e.z } : null; e.state = 'wait'; e.since = this.now; }
    fall() { this.safe = { ...this.safe, ...this.firm }; super.fall(); this.trail = []; for (const e of this.echoes || []) if (e.state !== 'down') this.again(e); }
    step(dt, i) {
      super.step(dt, i); if (this.over || this.game.play !== this) return; const p = this.p; this.now += dt;
      if (!this.woke) { if (Math.hypot(p.x - this.stage.start[0], p.z - this.stage.start[2]) < ECHO.start) return; this.woke = true; for (const e of this.echoes) e.since = this.now; }
      this.trail.push({ t: this.now, x: p.x, y: p.y, z: p.z, yaw: Math.hypot(p.vx, p.vz) > 0.4 ? Math.atan2(p.vx, p.vz) : this.trail.at(-1)?.yaw ?? Math.PI, v: Math.hypot(p.vx, p.vz) }); while (this.trail[0].t < this.now - 9) this.trail.shift();
      this.planks(dt); if (this.over || this.game.play !== this || !this.trail.length) return; for (const e of this.echoes) { this.follow(e, dt); if (this.game.play !== this) return; }
    }
    /** A board holds her once. If she goes through she's put back with room to stop, never on the edge of it. */
    planks(dt) {
      const p = this.p, at = p.ground ? this.under(p) : null; for (const b of this.boards) if (b.state === 'open' && (b.t -= dt) <= 0) { b.state = 'whole'; this.game.emit('mended', b); }
      for (const b of this.boards) { if (b !== at) { if (b.on) { b.on = false; b.state = 'cracked'; this.game.emit('creak', b); } continue; } if (b.state === 'whole') b.on = true; else { if (b.state === 'cracked') this.breaks(b); this.game.emit('through', b); this.p.roll = 0; this.fall(); return; } }
      if (p.ground && !this.boards.some((b) => Math.abs(p.x - b.x) < b.w / 2 + 3.5 && Math.abs(p.z - b.z) < b.d / 2 + 3.5)) this.firm = { x: p.x, y: p.y, z: p.z };
    }
    breaks(b) { b.state = 'open'; b.on = false; b.t = ECHO.mend; }
    follow(e, dt) {
      const p = this.p, f = e.more ? null : this.other, lag = this.lag + e.more; if (f && f.hp <= 0) return;
      if (e.state === 'down') { e.y = Math.max(-0.95, e.y - dt * 7); if ((e.t -= dt) <= 0) { this.again(e); if (f) { f.shield = true; f.cool = 1.5; } this.game.emit('climbs', e); } }
      else if (e.state === 'wait') { const k = Math.min(1, (this.now - e.since) / lag), to = this.then(e.since); if (e.from) { e.v = Math.hypot(to.x - e.from.x, to.z - e.from.z) / lag; e.x = e.from.x + (to.x - e.from.x) * k; e.z = e.from.z + (to.z - e.from.z) * k; e.y = e.from.y + (to.y - e.from.y) * k; e.yaw = Math.atan2(to.x - e.from.x, to.z - e.from.z); } if (k >= 1) { e.state = 'follow'; if (!e.seen) { e.seen = true; this.game.emit('echo', { second: !!e.more }); } } }
      if (e.state === 'follow') {
        const q = this.then(this.now - lag); Object.assign(e, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: q.v }); const b = this.under(e), d = Math.hypot(e.x - p.x, e.z - p.z);
        if (b && b.state !== 'whole' && !b.on) { if (b.state === 'cracked') this.breaks(b); b.t = ECHO.mend; e.state = 'down'; e.t = f ? ECHO.open : ECHO.gone; e.x = b.x; e.z = b.z; this.dropped++; this.game.emit('dropped', e); if (f) { f.shield = false; f.wind = 0; f.cool = 99; this.damage(f, ECHO.drop); this.game.emit('phase', { text: 'She\u2019s in the floor. Now.' }); } else if (!e.more && !this.stage.hall) this.game.hp = Math.min(100, this.game.hp + 12); }
        else if (d < ECHO.reach && Math.abs(e.y - p.y) < 1.3) { p.roll = 0; p.hurt = 0; this.game.emit('caught', e); this.again(e); this.hit(ECHO.hurt, 'echo'); if (this.game.play !== this) return; }
        else if (d < ECHO.near && p.vx * p.vx + p.vz * p.vz < 4) { if (!e.told) { e.told = true; this.game.emit('closing', e); } } else if (d > ECHO.near + 1.5) e.told = false;
      }
      if (f) Object.assign(f, { x: e.x, y: e.y, z: e.z, v: e.v });
    }
    /** Is any of them nearly on her? */
    get close() { return this.echoes.some((e) => e.state === 'follow' && Math.hypot(e.x - this.p.x, e.z - this.p.z) < ECHO.near); }
    goal() {
      const g = super.goal(), f = this.other, p = this.p; if (f && f.hp > 0) { if (!f.shield) return { ...g, text: 'She\u2019s stuck. Shoot her.' }; const b = this.boards.filter((q) => q.state === 'whole').sort((m, n) => Math.hypot(m.x - p.x, m.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z))[0]; if (this.boards.some((q) => q.state === 'cracked')) return { text: 'Keep moving. She\u2019s coming to that board.', at: null }; return { text: 'Run over a weak board. Once.', at: b ? { x: b.x, y: 0, z: b.z } : null }; }
      return this.close && !this.alive() ? { ...g, text: 'Don\u2019t stand still' } : g;
    }
    /** The other Arrion. It goes where she went. Half way down it gets quicker, and it brings another one. */
    boss(dt, f) { void dt; f.yaw = Math.atan2(this.p.x - f.x, this.p.z - f.z); if (f.phase === 1 && f.hp < f.max * 0.5) { f.phase = 2; const e = this.echo(ECHO.second); this.echoes.push(e); this.game.emit('second', {}); this.game.emit('phase', { text: 'She\u2019s quicker now. And there\u2019s another one behind her.' }); } }
  }

  /* the street: brick on both sides from 18th to the end, 19th open where it really is, and an alley on each side that goes nowhere */
  const street = [B(0, -1, 10 - (L + 34) / 2, W * 2 + 38, 1, L + 34, 'floor'), B(0, 0, 11, W * 2 + 4, 13, 2, 'brick', { slick: true })];
  const row = (s, z0, z1) => { const n = Math.max(1, Math.round((z0 - z1) / 19)), d = (z0 - z1) / n; for (let k = 0; k < n; k++) street.push(B(s * (W + 2), 0, z0 - (k + 0.5) * d, 4, 7 + ((k * 5 + (s > 0 ? 3 : 0)) % 4) * 1.4, d, 'brick', { slick: true, front: true })); };
  for (const s of [-1, 1]) for (const [a, b] of [[10, -C + 8], [-C - 8, -L]]) { const q = ALLEY.find(([e, z]) => e === s && z < a && z > b); if (q) { row(s, a, q[1] + 2.5); row(s, q[1] - 2.5, b); } else row(s, a, b); }
  for (const [e, z] of ALLEY) { for (const s of [-1, 1]) street.push(B(e * (W + 4 + (DEEP - 4) / 2), 0, z + s * 3, DEEP - 4, 8, 1, 'brick', { slick: true })); street.push(B(e * (W + DEEP + 0.5), 0, z, 1, 8, 7, 'brick', { slick: true })); }
  for (const e of [-1, 1]) { street.push(B(e * (W + 14), 0, -C, 2, 9, 16, 'gate', { slick: true })); for (const s of [-1, 1]) street.push(B(e * (W + 9), 0, -C + s * 8.5, 10, 9, 1, 'brick', { slick: true })); }
  for (const [x, z] of [[8.8, -34], [-8.8, -54], [8.8, -104], [-8.8, -126], [8.8, -182], [8.8, -222], [-8.8, -248]]) street.push(B(x, 0, z, 2, 1.3, 4.4, 'vent', { parked: true })); street.push(B(0, 0, -L - 3, W * 2, 7, 1.4, 'gate', { slick: true, door: 'items' }));
  const boards = [[0, -22, 9, 2.2], [0, -62, 7, 2.2], ...ALLEY.map(([e, z]) => [e * (W + 2.2), z, 2.4, 5]), [0, -112, 7, 2.2], [-19, -C, 2.4, 15.4], [0, -186, 7, 2.2], [0, -242, 7, 2.2]];
  /* the hall: a floor with eight bad places in it, and a bandstand in the middle to go round */
  const hall = [B(0, -1, 0, 42, 1, 42, 'floor'), B(0, 0, 0, 6, 1.1, 5, 'bar', { stand: true })]; for (const s of [-1, 1]) hall.push(B(s * 21.5, 0, 0, 1, 9, 44, 'gate', { slick: true, wall: true }), B(0, 0, s * 21.5, 44, 9, 1, 'gate', { slick: true, wall: true })); for (const [x, z] of [[-17, 17], [17, 17], [-17, -17], [17, -17]]) hall.push(B(x, 0, z, 1.2, 9, 1.2, 'deco', { slick: true, post: true }));
  const ring = Array.from({ length: 8 }, (_, k) => { const a = (k + 0.5) / 8 * Math.PI * 2; return [+(Math.sin(a) * 12).toFixed(2), +(Math.cos(a) * 12).toFixed(2), 3, 3]; });

  return {
    id: 13, darkness: 13, name: 'Four Bars Behind', place: 'Highland Avenue, south of Eighteenth', set: 'echo', street: HIGHLAND,
    intro: 'I didn\u2019t turn around. Granny raised me better than that. I just listened. I took a step. And a few seconds later, so did it. Same foot. Same weight. I know that walk. It\u2019s mine. So I went down Highland, where the musicians\u2019 union bought a house in nineteen twenty nine. Folks still play there after midnight, clear on into morning. In the old days two players would get up on the same tune and go at each other till one of them quit. They called that a cutting contest. And that\u2019s what this is. Malakor made himself another me, and she plays everything I play. But she only gets it after I\u2019ve played it.',
    outro: 'She went down through that floor in my jacket, holding on with my hands, and she said please in my voice. I didn\u2019t help her. I\u2019d like to tell you that was easy. I walked home real slow, and I listened the whole way, and there was nobody behind me. So I stopped, just to be sure. And up ahead, around the corner, where I hadn\u2019t been yet, somebody else stopped too.',
    stages: [
      { mode: 'foot', Play: Echo, set: 'echo', start: [0, 0, 5], floor: -8, seed: 13, solids: street, boards, foes: [['knife', 3, 0, -46, { sight: 17 }], ['gun', -4, 0, -96, { sight: 21 }], ['knife', 4, 0, -140, { sight: 17 }], ['gun', 2, 0, -198, { sight: 21 }], ['hound', -3, 0, -256, { sight: 16 }]],
        items: [[4, -38], [W + 14, -78], [-24, -C], [-W - 14, -214]].map(([x, z]) => ({ x, y: 0, z, r: 1.9, relic: true })), itemText: 'Take the tune back', secrets: [[24, 0, -C]], exit: [0, 0, -L - 8, 3], goalText: 'Get to the hall', path: [[0, 0, -10], [0, 0, -L - 8]] },
      { mode: 'foot', Play: Echo, set: 'echo', hall: true, start: [0, 0, 17], floor: -8, seed: 17, solids: hall, boards: ring, area: [-20, -20, 20, 20], foes: [['rook', 0, 0, 17, { awake: true, still: true, shield: true, other: true, cool: 7, name: 'The other Arrion', hp: 760, max: 760 }]], boss: true, bossText: 'Play something she can\u2019t follow', path: [] },
    ],
  };
}
