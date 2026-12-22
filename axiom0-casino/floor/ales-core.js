/**
 * ALES CIRCLE — the story and the rules, no drawing. From Howard Rice's script. Each vehicle has one rule that ordinary
 * vehicles don't. The verse the townsfolk speak and the name Carcosa are from Robert W. Chambers, The King in Yellow (1895).
 * Yaw 0 looks down −z; positive yaw turns left, the same as walk-kit.
 */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
export const turnTo = (a, b) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
export const facing = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
export const CHAPTERS = Object.freeze(['Arrival', 'The Circle', 'The horse', 'The last ferry', 'Vehicles that remember', 'The open sky', 'The play', 'All of them at once']);
export const checkpoint = (v) => (Number.isInteger(v) && v > 0 && v < CHAPTERS.length ? v : 0);

/** Trucks, cars and the bicycle: speed along the way you point. */
export class Wheels {
  constructor(o = {}) { Object.assign(this, { x: 0, z: 0, yaw: 0, v: 0, top: 24, pull: 7, grip: 0.9, half: 7, slide: false }, o); }
  step(dt, go, steer) {
    this.v += (go > 0 ? this.pull * (1 - this.v / this.top) * 1.6 : go < 0 ? -this.pull * 2.2 : -this.pull * 0.22) * dt; this.v = clamp(this.v, 0, this.top);
    this.yaw += steer * this.grip * dt * Math.min(1, this.v / 5); this.x += -Math.sin(this.yaw) * this.v * dt; this.z += -Math.cos(this.yaw) * this.v * dt; return this;
  }
  /** A road that runs along z: it nudges you straight and won't let you wander off. */
  keep(dt, half = this.half, pull = 0.9) { if (Math.abs(this.x) > half) { this.x = clamp(this.x, -half, half); this.v *= 1 - dt * 1.5; } this.yaw += (0 - this.yaw) * Math.min(1, dt * pull); this.yaw = clamp(this.yaw, -0.6, 0.6); return this; }
}

/** The horse: it walks only toward places you have already seen, and never toward the road. */
export const PLACES = Object.freeze([{ id: 'marker', name: 'the leaning mile marker', x: -74, z: -36 }, { id: 'steeple', name: 'the drowned steeple', x: -96, z: -150 }, { id: 'landing', name: 'the ferry landing', x: 26, z: -204 }]);
export class Horse {
  constructor() { this.x = -7; this.z = -17; this.yaw = 0.8; this.v = 0; this.seen = new Set(); this.been = new Set(); this.balk = 0; this.shadow = true; this.goal = null; }
  see(id) { if (PLACES.some((p) => p.id === id)) this.seen.add(id); }
  /** look: where the rider is looking. Returns 'walks' | 'refuses' | 'waits', plus 'shadow' and 'arrived' once each. */
  step(dt, look, go) {
    let best = null, off = 0.55; for (const p of PLACES) if (this.seen.has(p.id) && !this.been.has(p.id)) { const d = Math.abs(turnTo(look, facing(this.x, this.z, p.x, p.z))); if (d < off) { off = d; best = p; } }
    const out = { state: go ? (best ? 'walks' : 'refuses') : 'waits', shadow: false, arrived: null }; this.goal = go ? best : null;
    if (go && !best) { this.balk += dt; if (this.shadow && this.balk > 3) { this.shadow = false; out.shadow = true; } } else this.balk = 0;
    this.v += ((this.goal ? 5.2 : 0) - this.v) * Math.min(1, dt * 1.6); if (this.goal) this.yaw += clamp(turnTo(this.yaw, facing(this.x, this.z, best.x, best.z)), -1.1 * dt, 1.1 * dt);
    this.x -= Math.sin(this.yaw) * this.v * dt; this.z -= Math.cos(this.yaw) * this.v * dt;
    if (best && go && Math.hypot(best.x - this.x, best.z - this.z) < 7) { this.been.add(best.id); this.v = 0; out.arrived = best.id; } return out;
  }
}

/** June's ferry. On the surface the river gives the distance back. Underneath, steering is inverted and the dock is there only while you look away from it. */
export class Ferry {
  constructor() { this.x = 0; this.z = 0; this.yaw = 0; this.v = 2.5; this.under = false; this.dock = { x: 14, z: -190 }; this.hid = 0; }
  flip() { this.under = !this.under; }
  /** The dock exists when it is well outside what you can see. */
  exists(look) { return this.under && Math.abs(turnTo(look, facing(this.x, this.z, this.dock.x, this.dock.z))) > 1.75; }
  get away() { return Math.hypot(this.dock.x - this.x, this.dock.z - this.z); }
  step(dt, go, steer, look) {
    this.v += ((go > 0 ? 7.5 : go < 0 ? 1.2 : 3.6) - this.v) * Math.min(1, dt * 0.8); this.yaw += (this.under ? -steer : steer) * 0.62 * dt;
    const px = this.x, pz = this.z; this.x -= Math.sin(this.yaw) * this.v * dt; this.z -= Math.cos(this.yaw) * this.v * dt;
    if (!this.under && this.z < -46) { this.z = pz; this.x = px; } // you are moving; the bank is not coming
    this.x = clamp(this.x, -34, 34); this.z = clamp(this.z, -222, 8); const near = this.away < 11, there = this.exists(look); this.hid = near && there ? this.hid + dt : 0;
    return { docked: this.hid > 0.5, watched: near && !there && this.under, held: !this.under && this.z < -44 };
  }
}

/** The highway that loops. Only two things on it are wrong, and you have to hit them. */
export const LOOP = 460;
export const SIGNS = Object.freeze([
  { id: 'gas', z: -90, side: 1, lines: ['LAST GAS', 'BEFORE ALES CIRCLE'] }, { id: 'exit', z: -170, side: -1, lines: ['EXIT 1', 'ENTRANCE 1'] },
  { id: 'carcosa', z: -262, side: 1, wrong: true, lines: ['LAKEFRONT LOTS', 'TWO SUNS DAILY', 'CARCOSA'] }, { id: 'ale', z: -345, side: -1, lines: ['AUTUMN ALE', 'YOU HAVE HAD SOME'] },
]);
export const REST = Object.freeze({ id: 'mirror', z: -405, side: 1, wrong: true });
export class Loop {
  constructor() { this.laps = 0; this.hit = new Set(); this.on = [...SIGNS]; this.down = 0; }
  get open() { return this.hit.size >= 2; }
  /** Call after moving the truck. Wraps the road; returns what was struck, if anything. */
  step(truck, pz) {
    let struck = null; for (const s of this.on) if (pz > s.z && truck.z <= s.z && Math.abs(truck.x - s.side * 8.6) < 3.3 && !this.hit.has(s.id)) struck = s;
    if (struck?.wrong) { this.hit.add(struck.id); if (struck.id === 'carcosa') this.on.push(REST); } if (struck) truck.v *= 0.35;
    if (truck.z <= -LOOP) { truck.z += LOOP; this.laps++; } return struck;
  }
}

/** The helicopter, up into a cloud that is the open mouth of the sky. */
export const MOUTH = Object.freeze({ x: -30, y: 190, z: -430, r: 30 });
export class Copter {
  constructor() { this.x = 0; this.y = 0; this.z = 0; this.yaw = 0; this.v = 0; this.vy = 0; }
  step(dt, go, steer, lift) {
    this.vy += (lift * 13 - this.vy) * Math.min(1, dt * 1.3); this.y = clamp(this.y + this.vy * dt, 0, 260); const up = Math.min(1, this.y / 4);
    this.v += ((go > 0 ? 34 : go < 0 ? -8 : 0) * up - this.v) * Math.min(1, dt * 0.7); this.yaw += steer * 0.8 * dt * up; this.x = clamp(this.x - Math.sin(this.yaw) * this.v * dt, -400, 400); this.z = clamp(this.z - Math.cos(this.yaw) * this.v * dt, -640, 160);
    return Math.hypot(this.x - MOUTH.x, this.y - MOUTH.y, this.z - MOUTH.z) < MOUTH.r;
  }
}

/** The convoy: five vehicles, five roads, one middle. You have one of them at a time; the rest keep doing what you left them doing. */
export const CONVOY = Object.freeze([
  { id: 'bicycle', name: 'Bicycle', d: 120, top: 8, trouble: '', say: 'It goes through solid mist and makes no sound.' },
  { id: 'horse', name: 'Horse', d: 105, top: 7, trouble: 'The stones can\u2019t see it', say: 'It only walks where the stones can see it.' },
  { id: 'truck', name: 'Truck', d: 190, top: 14, trouble: 'The cameras can see the Sign', say: 'If the cameras record the Sign, the engine becomes a mouth.' },
  { id: 'boat', name: 'Boat', d: 160, top: 10, trouble: 'The river is leaving the highway', say: 'It has to stay on the river that is also the highway.' },
  { id: 'helicopter', name: 'Helicopter', d: 230, top: 18, trouble: 'Below the clouds. The sky is noticing', say: 'It has to stay above the cloud layer.' },
]);
export const RING = 11;
export class Convoy {
  constructor(rng = Math.random) { this.rng = rng; this.t = 0; this.sel = 0; this.blur = 0; this.done = false; this.v = CONVOY.map((c, i) => ({ ...c, speed: 1.8, bad: 0, next: c.trouble ? 9 + i * 5 : Infinity, rounds: 0 })); }
  pick(i) { if (this.v[i]) this.sel = i; }
  mind() { const q = this.v[this.sel]; if (!q.bad) return false; q.bad = 0; q.next = this.t + 15 + this.rng() * 9; if (q.speed < 1) q.speed = 1; return true; }
  get ready() { return this.v.every((q) => Math.abs(q.d) <= RING); }
  /** go: 1 faster, −1 slower, for the one you have. Returns a list of things that happened. */
  step(dt, go) {
    if (this.done) return []; const out = []; this.t += dt;
    this.v.forEach((q, i) => {
      if (i === this.sel && go) q.speed = clamp(q.speed + go * dt * q.top * 0.45, 0, q.top);
      if (!q.bad && this.t > q.next) { q.bad = 0.001; out.push({ trouble: q }); } if (q.bad) { q.bad += dt; if (q.bad > 7) q.speed = q.id === 'truck' ? Math.min(q.top, q.speed + dt * 5) : Math.max(0, q.speed - dt * 0.9); }
      q.d -= q.speed * dt; if (q.d < -RING) { q.d += 80; q.rounds++; out.push({ through: q }); }
    });
    const stopped = this.v.filter((q) => q.speed < 0.35).length; this.blur = clamp(this.blur + (stopped ? stopped * dt / 10 : -dt / 14), 0, 1); if (this.blur >= 1) out.push({ merged: true }); return out;
  }
  cut() { if (!this.ready) return false; return (this.done = true); }
}

/* ---------------- the words ---------------- */
const E = (t) => ['Elena', t], A = (t) => ['The Ale-Keeper', t], J = (t) => ['June', t], T = (t) => ['Toby', t], M = (t) => ['Marcus', t], N = (t) => ['', t];
export const SCRIPT = Object.freeze({
  memo: [E('Marcus said the stones were singing again. He said the ale tasted like iron and October. Then the memo cuts off in the middle of a word.'), E('I\u2019m ten minutes out. If this is another one of his\u2014')],
  bike: [N('A bicycle, lying in the middle of the road. No rider. The frame is bent as if something large stepped on it, and then stepped carefully off again.'), N('The chain is still turning, very slowly, by itself.')],
  bikeTake: [E('This is his.'), N('You put it in the back, next to the cameras. The truck gets quieter with it inside.')], bikeLeave: [N('You leave it where it is.')], bikeAgain: [N('The bicycle is lying in the middle of the road. The chain is still turning.'), E('No. I just passed you.')],
  dawn: [N('Dawn that never quite arrives. The truck won\u2019t start. The bicycle has straightened itself out in the night.')],
  keeper: [A('He ordered the usual. Drank half. Said the rest was for the ones who come when the tide forgets which way it is supposed to run.'), A('You want the other half?')],
  keeperBrother: [E('I want my brother.'), A('Then you\u2019ll have to finish what he started. Or the Circle will finish it for you. Same difference, most nights.')], keeperTaste: [E('What\u2019s in it?'), A('October, mostly.')], pour: [N('He pours. The ale is the color of a bruise.')],
  ribs: [N('For three seconds the stones are not stones.')], rider: [E('Marcus?'), N('He is on a horse at the far edge of the ring, waving. The horse has too many joints.'), N('Then only the horse.')],
  phone: [N('His phone is in the saddlebag. Three clips. The horse turns its head to watch the first one with you.')],
  shadow: [N('The horse stops. Its shadow peels off the grass and goes on toward the road without it.')], marker: [N('The mile marker. No number on it. The second clip starts by itself.')], steeple: [N('The steeple stands in water that was not here in the clip. The bell rope is wet from the inside. The last clip is the ferry landing.')],
  june: [J('You left. He stayed. Now you\u2019re both back, and the river doesn\u2019t know which of you is real.'), J('Get in or don\u2019t. I\u2019m making the last run either way.')], juneSorry: [E('I should have called.'), J('You should have. Get in.')], juneBrother: [E('Did you see him cross?'), J('I saw him go in the middle of the river. I didn\u2019t see him get to either side.')],
  engine: [N('The engine dies. The boat keeps going.'), E('June. Look down.')], lookDown: [N('Under the hull another boat is traveling the same water. It is yours. The people in it are wearing yellow.'), J('I\u2019ve been looking down for three years. That\u2019s why I still love you. If I look up, I have to admit the sky has started answering.')],
  juneStay: [E('Then don\u2019t look up. I\u2019ll do it for both of us.'), J('That\u2019s the first useful thing you\u2019ve said to me in three years.')], juneGo: [E('What did you hear it say?'), J('Your name. It had the right voice.')], dock: [N('You feel the boards knock against the hull behind you. You don\u2019t turn around.'), J('Go on. Don\u2019t thank me. It\u2019ll hear you.')],
  toby: [N('Toby\u2019s garage. Every engine is running. Every seat is empty.'), T('They started themselves at 3:17. Been idling ever since.'), T('If you get in one, it\u2019ll take you where Marcus went. If you don\u2019t, it\u2019ll take you anyway. Your call, filmmaker.')], tobySign: [E('Who painted that?'), T('Transmission fluid. I\u2019m not missing any.')],
  highway: [N('The door closes, and the garage is gone.'), N('A helicopter keeps perfect pace above you. No sound from the rotors. The pilot is Marcus. He is smiling with someone else\u2019s mouth.')], onlySign: 'Only a sign. In the mirror it is already standing again.', loops: ['Every exit is the entrance you just left.', 'You have passed this sign. You are passing it now.', 'Something on this road is wrong. Everything else is only strange.', 'Two suns. There is only one, and it isn\u2019t up.'],
  carcosa: [N('The billboard folds like paper. Behind it, for a moment, there is a shore.'), N('Ahead, on the right, somebody has turned on the lights at a rest stop.')], mirror: [N('Headlights coming straight at you. Your headlights. You don\u2019t brake, and neither do you.')], run: [N('The road stops. So does the truck. The helicopter has set down in the field, and there is nobody in it.')],
  mouth: [N('The cloud opens. It has been open the whole time.'), N('You don\u2019t fall. The ground rises to meet you.')],
  verse: [['Townsfolk', 'Along the shore the cloud waves break,'], ['Townsfolk', 'The twin suns sink behind the lake,'], ['Townsfolk', 'The shadows lengthen'], ['Townsfolk', 'In Carcosa.']],
  play: [E('Stop. That\u2019s not real. Chambers wrote that. It\u2019s a story.'), A('Stories are how the real things knock. You brought the cameras. You brought the questions. You drank.'), A('Now the Circle has an audience. Finish the scene, or the scene finishes you.')],
  marcus: [N('Marcus steps out from behind a stone. He is holding the bicycle. The frame is bone-white, and warm.'), M('I tried to film it too. The camera kept showing a different ending. In that one you never came. In that one the helicopter lands and no one gets out.'), M('Bring them all in, El. Everything you came here on. All at once, into the middle. Then turn it off.')],
  merged: [N('Metal, flesh, water and rotor try to stand in the same place.'), N('The Circle clears its throat. The scene starts again from your entrance.')], silence: [N('You cut the engines.'), N('The silence that follows is worse.')],
  last: [M('Drink the rest, El. Then we can both leave. Or neither of us does. The ale doesn\u2019t care.')],
});
export const ENDINGS = Object.freeze({
  brother: { title: 'I came for my brother.', text: 'You pour it out on the grass. The stones let go of the light one at a time. Marcus is sitting on the table, looking at his hands as if they had just been returned to him. June is at the edge of the ring, looking up. Nothing answers. The tape in the truck is blank from the first frame to the last, and you have never been so glad of a wasted trip.' },
  audience: { title: 'I\u2019m leaving with the audience.', text: 'It tastes like iron and October. The ring is full of people you have never met, and they have all been so patient. You find the lens. You always could. Somewhere on a two-lane road a bicycle is lying in the headlights, and the chain is still turning, and somebody is ten minutes out.' },
});
