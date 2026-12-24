// Queen discipline logic tests — fake skills module + fake storage.
import { MandingoQueen, QUEEN } from "../game/js/queen.js";

let failures = 0;
const ok = (cond, label) => { console.log((cond ? "PASS" : "FAIL") + " " + label); if (!cond) failures++; };

function fakeSkills() {
  return {
    state: {},
    saved: 0, xpLog: [],
    _saveState() { this.saved++; },
    awardXP(key, n) {
      if (!this.state[key]) this.state[key] = { xp: 0, level: 1 };
      this.state[key].xp += n; this.xpLog.push([key, n]);
      this.state[key].level = Math.min(4, 1 + Math.floor(this.state[key].xp / 100));
    },
  };
}
function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

const skills = fakeSkills();
const q = new MandingoQueen(skills, fakeStorage());
ok(!!skills.state[QUEEN], "queen branch registered in skills state");
ok(skills.state[QUEEN].name.includes("Queen"), "branch name present");
ok(skills.saved >= 1, "registration persisted through _saveState");
ok(q.level() === 1, "starts at tier 1");
ok(q.getModifiers().wingSink === 2.3, "tier-1 wing sink 2.3 m/s");

// Guru's Way toggle + crowns persist in their own store.
ok(q.gurusWay === false, "guru's way off by default");
q.setGurusWay(true);
ok(q.gurusWay === true, "guru's way toggles on");
q.recordCrown(1); q.recordCrown(3); q.recordCrown(1);
ok(JSON.stringify(q.gw.crowns) === "[1,3]", "crowns dedupe + sort");
const q2 = new MandingoQueen(skills, q.storage);
ok(q2.gurusWay === true && q2.gw.crowns.length === 2, "guru's way record reloads from store");

// Wing glide: airborne + Space + no paraglider -> vy eases toward -sink.
const player = { pos: { x: 0, y: 100, z: 0 }, vel: { x: 0, y: -20, z: 0 }, grounded: false, stamina: 100 };
const ctx = { keys: { Space: true }, paragliderDeployed: false, traversalActive: false, driving: false, grappleActive: false, nearestPredatorDist: null, moving: true, say: null };
for (let i = 0; i < 200; i++) q.update(1 / 30, player, ctx);
ok(q.wingGliding === true, "wing glide engages on Space airborne");
ok(player.vel.y > -3.2 && player.vel.y < -1.4, "fall eased toward wing sink (vy=" + player.vel.y.toFixed(2) + ")");
ok(skills.state[QUEEN].xp > 0, "glide earns QUEEN XP");

// Soft-walk stalk: grounded + C + predator near -> XP accrues.
const before = skills.state[QUEEN].xp;
const p2 = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, grounded: true, stamina: 100 };
for (let i = 0; i < 200; i++) q.update(1 / 30, p2, { ...ctx, keys: { KeyC: true }, nearestPredatorDist: 10 });
ok(q.softWalking === true, "soft-walk engages on C");
ok(skills.state[QUEEN].xp > before, "stalking earns QUEEN XP");

// Guru's Way drain: stamina falls while on + moving.
const p3 = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, grounded: true, stamina: 100 };
q.update(1.0, p3, { ...ctx, keys: {}, moving: true });
ok(p3.stamina < 100, "guru's way drains stamina while moving");

console.log(failures === 0 ? "ALL PASS" : failures + " FAILURES");
process.exit(failures === 0 ? 0 : 1);
