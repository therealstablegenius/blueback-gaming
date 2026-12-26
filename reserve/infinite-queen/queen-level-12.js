/**
 * Infinite Queen, challenge 12: PLEASE HOLD. RESERVE: nothing on the site reads this until it is released. Darkness 12.
 * Place: Oak Street in the Crossroads, East 16th Street to East 18th Street, then a switchboard room that isn't on any map.
 *
 * NEW RULE, THE LINE. The pay phones on Oak are ringing. When one rings she has a few seconds to get to it and pick up. Pick up in time and
 * the street loses her for a moment, and she gets some breath back. Let it ring out and the Operator puts the call through to something else,
 * and it comes out of that phone on four legs. Past 17th Street a second phone rings with it. Its receiver is already off the hook, its light
 * is red, and it has a voice she knows. That one she must not answer. In the switchboard room nothing hurts the Operator while he's plugged
 * in: she has to answer his board first, and that pulls his cord.
 *
 * The street is real. maps/streets/kc-crossroads.json ((c) OpenStreetMap contributors, ODbL): Oak runs 304.0 m from East 16th Street
 * (39.094368, -94.578834) to East 18th (39.091631, -94.578948), and East 17th meets it at 120.5 m. The level is those two blocks, at full size,
 * with the opening for 17th where it really is. The buildings and the pay phones are made up.
 *
 * TRUE, and where it comes from (read 25 Dec 2026): the first patent for an automatic telephone exchange was issued in 1891 to Almon Strowger,
 * an undertaker, who gave his home as Kansas City, Missouri. The commonly told story, and it is only that, is that an operator kept giving his calls to
 * another undertaker. https://en.wikipedia.org/wiki/Almon_Brown_Strowger, https://ethw.org/Electromechanical_Telephone-Switching,
 * https://www.technologyreview.com/2000/01/01/41433/no-operator-please/. The telephone building at Eleventh and Oak was finished in 1920 and
 * doubled in height, to 28 floors, in 1929. https://en.wikipedia.org/wiki/Oak_Tower, https://northeastnews.net/pages/?p=52638.
 * Malakor, the Operator, his switchboard and everybody on hold are made up. The Operator isn't anybody who ever worked for a telephone company.
 *
 * No imports: queen-core.js hands it the parts it builds with (addLevel), so there is no circle.
 */
export const OAK = Object.freeze({ map: 'maps/streets/kc-crossroads.json', way: 'Oak Street', from: [-94.578834, 39.094368], to: [-94.578948, 39.091631], length: 304, cross: 120.5, credit: '\u00a9 OpenStreetMap contributors' });
/** reach: how close she has to be to pick up. ring: seconds before it rings out. near, far: how far away the phone that rings can be. */
export const LINE = Object.freeze({ reach: 1.8, ring: 6.5, near: 7, far: 29.5, heal: 12, hush: 2.5, wrong: 24, unplug: 60, open: 6.5, pack: 3 });

export function level({ Foot, B }) {
  const L = OAK.length, W = 13, C = OAK.cross;
  /** On foot, with the phones. stage.phones: [x, z]. stage.calls: { first, every, wrong(z): does a second one ring here }. */
  class Line extends Foot {
    constructor(stage, game) { super(stage, game); this.phones = stage.phones.map(([x, z]) => ({ x, y: 0, z, on: false, bad: false, t: 0 })); this.wait = stage.calls.first; this.bell = 0; this.answered = 0; this.missedCalls = 0; const b = this.operator; if (b && game.hard) b.hp = b.max = b.max * 1.15; }
    get operator() { return this.foes.find((f) => f.operator) || null; }
    /** The phone to answer, and the one not to. */
    get ringing() { return this.phones.find((q) => q.on && !q.bad) || null; }
    get lying() { return this.phones.find((q) => q.on && q.bad) || null; }
    off(o) { return Math.hypot(o.x - this.p.x, o.z - this.p.z); }
    /** One she can get to rings: near, and on the way if there is one on the way. Sometimes another one rings as well, somewhere she doesn't have to pass. */
    call() {
      const p = this.p, all = this.phones.map((q) => ({ q, d: this.off(q) })).filter((o) => o.d > LINE.near && o.d < LINE.far && o.q !== this.last), on = this.stage.yard ? all : all.filter((o) => o.q.z < p.z), pick = (on.length ? on : all).sort((a, b) => a.d - b.d); if (!pick.length) { this.wait = 1; return; }
      const good = pick[this.stage.yard ? Math.floor(this.rnd() * Math.min(3, pick.length)) : 0].q; Object.assign(good, { on: true, bad: false, t: LINE.ring }); this.last = good; this.bell = 0; this.game.emit('phone', good);
      if (this.stage.calls.wrong(p.z)) { const bad = this.phones.filter((q) => { if (q === good || this.off(q) < 5 || this.off(q) > 34) return false; /* not on the straight way to the real one */ const x = good.x - p.x, z = good.z - p.z, u = Math.max(0, Math.min(1, ((q.x - p.x) * x + (q.z - p.z) * z) / (x * x + z * z))); return Math.hypot(q.x - p.x - x * u, q.z - p.z - z * u) > 5; }).sort((a, b) => this.off(a) - this.off(b))[0]; if (bad) { Object.assign(bad, { on: true, bad: true, t: LINE.ring + 1.5 }); this.game.emit('liar', bad); } }
    }
    hangUp(wait) { for (const q of this.phones) { q.on = false; q.bad = false; } this.wait = wait; }
    step(dt, i) {
      super.step(dt, i); if (this.over || this.game.play !== this) return; const good = this.ringing, bad = this.lying, every = this.operator?.shield ? 1.6 : this.stage.calls.every;
      if (!good && !bad) { if ((this.wait -= dt) <= 0) this.call(); return; }
      if ((this.bell -= dt) <= 0) { this.bell = 1.1; if (good) this.game.emit('bell', { x: good.x, z: good.z, d: this.off(good) }); }
      if (bad) { bad.t -= dt; if (this.off(bad) < LINE.reach) { bad.on = bad.bad = false; this.game.emit('wrongline', bad); this.p.roll = 0; this.p.hurt = 0; this.hit(LINE.wrong, 'wrongline'); if (this.game.play !== this) return; } else if (bad.t <= 0) { bad.on = bad.bad = false; if (!good) this.wait = every; } }
      if (!good) return; good.t -= dt;
      if (this.off(good) < LINE.reach) { this.answered++; this.hangUp(every); this.game.hp = Math.min(100, this.game.hp + LINE.heal); for (const f of this.foes) f.cool = Math.max(f.cool, LINE.hush); this.game.emit('pickup', good); const b = this.operator; if (b?.shield && b.hp > 0) { b.shield = false; b.open = LINE.open; this.game.emit('phase', { text: 'That was his line. He\u2019s unplugged. Now.' }); this.damage(b, LINE.unplug); } return; }
      if (good.t <= 0) { this.missedCalls++; this.hangUp(every); this.game.emit('rangout', good); if (this.foes.filter((f) => f.kind === 'hound' && f.hp > 0).length < LINE.pack) this.spawn('hound', good.x, 0, good.z, { awake: true, wire: true }); }
    }
    goal() { const g = super.goal(), q = this.ringing; if (q) return { text: this.lying ? 'Answer the green one. The red one lies.' : 'Answer the phone', n: `${Math.max(1, Math.ceil(q.t))}`, at: q }; if (this.operator?.shield) return { ...g, text: 'Wait for his phone to ring.' }; return g; }
    /** The Operator. Half way down he plugs himself into the board, and after that nothing gets to him until she answers. */
    boss(dt, f) {
      if (f.phase === 1 && f.hp < f.max * 0.6) { f.phase = 2; f.shield = true; this.hangUp(1.6); this.game.emit('patched', {}); this.game.emit('phase', { text: 'He\u2019s plugged himself in. Answer his phone and pull the cord.' }); }
      if (f.phase === 2 && !f.shield && (f.open -= dt) <= 0) { f.shield = true; this.game.emit('patched', {}); this.game.emit('phase', { text: 'He\u2019s back on the line. Listen for the ring.' }); }
    }
  }

  /* the street: brick on both sides from 16th down to 18th, with 17th open where it really goes through */
  const street = [B(0, -1, 10 - (L + 34) / 2, W * 2 + 30, 1, L + 34, 'floor'), B(0, 0, 11, W * 2 + 4, 13, 2, 'brick', { slick: true })];
  const row = (z0, z1) => { const n = Math.round((z0 - z1) / 23), d = (z0 - z1) / n; for (let k = 0; k < n; k++) for (const s of [-1, 1]) street.push(B(s * (W + 2), 0, z0 - (k + 0.5) * d, 4, 9 + ((k * 7 + (s > 0 ? 4 : 0)) % 6), d, 'brick', { slick: true, front: true })); };
  row(10, -C + 8); row(-C - 8, -L); for (const e of [-1, 1]) { street.push(B(e * (W + 14), 0, -C, 2, 9, 16, 'gate', { slick: true })); for (const s of [-1, 1]) street.push(B(e * (W + 9), 0, -C + s * 8.5, 10, 10, 1, 'brick', { slick: true })); }
  for (const [x, z] of [[8.8, -28], [-8.8, -62], [8.8, -97], [-8.8, -150], [8.8, -187], [-8.8, -224], [8.8, -262]]) street.push(B(x, 0, z, 2, 1.3, 4.4, 'vent', { parked: true })); for (const [x, z] of [[-3, -82], [3.4, -168], [-2.6, -242]]) street.push(B(x, 0, z, 2.6, 1.2, 1.4, 'vent', { crate: true }));
  street.push(B(0, 0, -L - 3, W * 2, 7, 1.4, 'gate', { slick: true, door: 'items' }));
  const phones = []; for (let z = -16, k = 0; z > -L + 4; z -= 17, k++) if (Math.abs(z + C) > 9) phones.push([k % 2 ? 11.2 : -11.2, z]);
  /* the room: a board on every wall, a phone every few steps, and four desks to get behind */
  const room = [B(0, -1, 0, 46, 1, 46, 'floor')]; for (const s of [-1, 1]) room.push(B(s * 23.5, 0, 0, 1, 10, 48, 'gate', { slick: true, board: true }), B(0, 0, s * 23.5, 48, 10, 1, 'gate', { slick: true, board: true })); for (const [x, z] of [[-6, 6], [6, 6], [-6, -6], [6, -6]]) room.push(B(x, 0, z, 3.4, 1.2, 1.6, 'bar', { desk: true }));

  return {
    id: 12, darkness: 12, name: 'Please Hold', place: 'Oak Street, Sixteenth to Eighteenth', set: 'wire', street: OAK,
    intro: 'That plate wasn\u2019t for me. It was for whoever was on the phone. The line in my kitchen got cut off years ago, and it was ringing. I picked it up, and it was my granny. She said, baby, don\u2019t let him in. Then a man\u2019s voice said, one moment, please. The first patent on a phone that didn\u2019t need an operator went to an undertaker right here in this town, in eighteen ninety one. The way folks tell it, the operator kept sending his calls to somebody else. So I followed the wire down Oak Street. Every phone on it is ringing. Malakor\u2019s got himself an Operator, and he\u2019s got everybody we ever lost on hold.',
    outro: 'I pulled every cord out of that board, one at a time, and I let each of them say what they called to say. Mostly it was goodnight. Granny went last. She didn\u2019t say goodnight. She said, baby, who\u2019s that standing behind you?',
    stages: [
      { mode: 'foot', Play: Line, set: 'wire', start: [0, 0, 4], floor: -8, seed: 12, solids: street, phones, calls: { first: 3, every: 6, wrong: (z) => z < -C }, foes: [['gun', 3, 0, -58, { sight: 22 }], ['knife', -3, 0, -94, { sight: 18 }], ['gun', 19, 0, -C, { still: true, sight: 24 }], ['knife', 2, 0, -178, { sight: 18 }], ['gun', -3, 0, -214, { sight: 22 }], ['knife', 3, 0, -272, { sight: 18 }]],
        items: [[4.4, -46], [-4.6, -110], [4.6, -196], [-4.4, -284]].map(([x, z]) => ({ x, y: 0, z, r: 1.8, relic: true })), itemText: 'Pull the loose cords', secrets: [[-20, 0, -C]], exit: [0, 0, -L - 8, 3], goalText: 'Follow the wire', path: [[0, 0, -10], [0, 0, -L - 8]] },
      { mode: 'foot', Play: Line, set: 'wire', yard: true, start: [0, 0, 18], floor: -8, seed: 15, solids: room, area: [-19, -19, 19, 19], phones: [[-19, 0], [19, 0], [-13, 15], [13, 15], [-13, -15], [13, -15], [0, -19]], calls: { first: 5, every: 7, wrong: () => true }, foes: [['rook', 0, 0, -11, { awake: true, operator: true, name: 'The Operator', hp: 820, max: 820 }]], boss: true, bossText: 'Take him off the line', path: [] },
    ],
  };
}
