/**
 * Company. Every so often the crickets stop, and somebody is standing where he just walked. One more every time, and a little closer.
 * They never touch him and they never jump out: they wait to be looked at. No drawing here, so the tests can watch them too.
 */
export const VISIT = Object.freeze({ first: 30, every: 44, hush: 2.6, wait: 15, near: 3.4, most: 7 });
/** What they say once he has seen them, or once he has gone too long without looking. Three for each series, then three for Hell. */
export const PRESENCE = Object.freeze([
  ["We're all still here, Cricket. They locked the doors, and nobody ever came back to unlock them.", "Your mama heard you crying. She turned the radio up.", "Count the children again. Count them slow."],
  ["You stepped over me in March. You said, excuse me.", "That's my coat you've got on. I was still in it.", "Nobody came. We'll wait with you. We're good at it."],
  ["The nurse went home hours ago. Who's been holding your hand?", "You never stood up, Cricket. You only think you stood up.", "There's somebody in your bed. He's got your bracelet on."],
  ["You sang so pretty that we dug up toward it.", "My mouth's full of dirt, and I'm still saying your name.", "They buried me with the phone. Why didn't you pick up?"],
  ["It has roots, you know. Where did you think they went?", "The last one who wore it is still wearing it. Look down.", "Turn around slow. It likes to be looked at."],
  ["I signed for my daughter. They came on a Tuesday.", "He's in the walls, counting. He's up to your teeth.", "You can leave any time. Your shadow's the deposit."],
  ["Go on and laugh. They let you keep your face if you laugh.", "I had a name before the pie.", "We're not the show. We're the audience. We've been under your seat."],
  ["They're under the skin now. Hold still. They're only reading.", "That wasn't a cricket. That was somebody learning to be one.", "It's quiet because it's listening to you swallow."],
  ["You were right about every one of us. Look what it did.", "We saved you the seat. It's still warm. It's you.", "He's been dead since the third pew. Let him finish."],
  ["There isn't a bottom. We checked. We're still checking.", "Somebody up there is saying your name wrong.", "You still smell like outside."],
].map((r) => Object.freeze(r.map((t) => t.replace(/'/g, '\u2019')))));
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Visitors {
  constructor(play) { this.play = play; this.trail = []; this.state = 'AWAY'; this.t = VISIT.first; this.look = 0; this.at = []; }
  get game() { return this.play.game; } get quiet() { return this.state === 'HUSH' || this.state === 'HERE'; }
  /** Not where he is running, fighting, drowning, or finding his way by the sound that would have to stop. */
  get fit() { const s = this.play.stage, p = this.play.p; return !s.nave && !s.waves && !s.deaf && !s.surge && !s.trains && !'CTFYPK'.includes(s.form) && !this.play.foes.some((f) => f.hp > 0 && f.awake && d2(f, p) < 14) && !this.play.wardens.some((w) => w.awake && w.state !== 'DEAD' && d2(w, p) < 16); }
  /** The places behind him that he has walked through, nearest first, and that he can't see from here. */
  behind(yaw, from) { const p = this.play.p, fx = -Math.sin(yaw), fz = -Math.cos(yaw); return this.trail.filter((q) => { const d = d2(q, p); return d >= from && d < 24 && Math.abs(q.y - p.y) < 1.2 && ((q.x - p.x) * fx + (q.z - p.z) * fz) / d < 0.1; }).sort((a, b) => d2(a, p) - d2(b, p)); }
  stand(yaw, n, from) { const p = this.play.p, list = this.behind(yaw, from), out = []; for (const q of list) { if (out.length >= n) break; if (out.every((o) => d2(o, q) > 0.95)) out.push({ x: q.x, y: q.y, z: q.z, tall: 1 + ((out.length * 37) % 11) / 60 }); } return out; }
  step(dt, yaw) {
    const p = this.play.p, g = this.game, last = this.trail.at(-1); if (p.ground && (!last || d2(last, p) > 1.1)) { this.trail.push({ x: p.x, y: p.y, z: p.z }); if (this.trail.length > 90) this.trail.shift(); }
    if (this.state !== 'AWAY' && !this.fit) { this.leave(false); return; } this.t -= dt;
    if (this.state === 'AWAY') { if (this.t <= 0) { if (this.fit && this.behind(yaw, 7).length) { this.state = 'HUSH'; this.t = VISIT.hush; g.emit('hush', {}); } else this.t = 3; } return; }
    if (this.state === 'HUSH') { if (this.t > 0) return; const n = Math.min(VISIT.most, 1 + (g.visits || 0)), from = Math.max(4.6, 10 - (g.visits || 0) * 0.9); this.at = this.stand(yaw, n, from); if (!this.at.length) { this.leave(false); return; } g.visits = (g.visits || 0) + 1; this.state = 'HERE'; this.t = VISIT.wait; this.look = 0; this.creep = 4.5; g.emit('here', { n: this.at.length }); return; }
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), seen = this.at.some((q) => { const d = d2(q, p); return d < 26 && ((q.x - p.x) * fx + (q.z - p.z) * fz) / Math.max(0.01, d) > 0.82; }); if (seen) { if (!this.look) g.emit('beheld', {}); this.look += dt; } else if ((this.creep -= dt) <= 0) { /* he hasn't turned round, so they come up behind him */ this.creep = 3.2; const near = this.stand(yaw, this.at.length, Math.max(VISIT.near, Math.min(...this.at.map((q) => d2(q, p))) - 2.4)); if (near.length) { this.at = near; g.emit('creep', {}); } }
    if (this.look > 1.5 || this.t <= 0 || (this.look && this.at.some((q) => d2(q, p) < 2.2))) this.leave(true);
  }
  leave(said) { const g = this.game, n = g.visits || 0; this.state = 'AWAY'; this.at = []; this.look = 0; this.t = VISIT.every + (n * 17) % 19; if (!said) return; const row = PRESENCE[g.level.hell ? 9 : g.level.series - 1]; g.emit('gone', { n }); g.emit('lines', { lines: [['Nobody', row[(n - 1 + g.level.id) % 3]]] }); }
}
