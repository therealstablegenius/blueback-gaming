// Standalone rules only. No campaign state is read or written.
const limits = {
  air:    {top:48, turn:20, lift:13, response:6},
  sub:    {top:34, turn:13, lift:8, response:3.4},
  ground: {top:38, turn:17, lift:0, response:8}
};
const bound = (v,min,max) => Math.min(max, Math.max(min,v));
export function newRun(domain = 'air') {
  return {domain, x:0, y:1.35, z:8, vx:0, vy:0, speed:0, power:60, reserve:100,
    elapsed:0, cleared:0, score:0, rescued:false, misses:0, done:false};
}
export function changeDomain(s, domain) {
  if (!Object.hasOwn(limits,domain)) return;
  s.domain = domain;
  s.vx = s.vy = 0;
  if (domain === 'ground') s.y = 1.35;
  s.speed = Math.min(s.speed,limits[domain].top);
}

function approach(s, p) {
  s.z = p.z + 30;
  s.x = p.x;
  s.y = s.domain === 'ground' ? 1.35 : p.y;
  s.vx = s.vy = s.speed = 0;
}
export function rescue(s, gates) {
  if (s.done) return;
  s.rescued = true;
  s.reserve = Math.min(100,s.reserve + 45);
  s.power = 50;
  approach(s,gates[s.cleared].position);
}

export function step(s, gates, steer, pitch, seconds) {
  if (s.done || !Number.isFinite(seconds) || seconds <= 0) return;
  const cfg = limits[s.domain], ground = s.domain === 'ground';
  // Substeps make the crossing test independent of presentation cadence.
  for (let left = seconds; left > 1e-9 && !s.done; left -= 1/90) {
    const dt = Math.min(1/90,left);
    const {x,y,z} = s, a = 1 - Math.exp(-cfg.response * dt);
    const effective = s.reserve <= 0 ? Math.min(s.power,25) : s.power;
    s.reserve = bound(s.reserve + dt * (s.power > 75 ? -(s.power - 75)*.22 : 3.5),0,100);
    s.speed += (cfg.top * effective / 100 - s.speed) * a;
    s.vx += (steer * cfg.turn - s.vx) * a;
    s.vy += ((ground ? 0 : pitch * cfg.lift) - s.vy) * a;
    s.z -= dt * s.speed;
    const lane = bound((-s.z - 18) / 1.8, .85, 18);
    s.x = bound(x + dt * s.vx, -lane, lane);
    // Automatic launch lift while clearing the deck, then manual height control.
    const lift = !ground && !pitch && z > -28 ? Math.min(dt*6, Math.max(0,6.5-y)) : 0;
    s.y = ground ? 1.35 : bound(y + dt * s.vy + lift,1.35,s.z > -26 ? 8.3 : 17);
    s.elapsed += dt;
    const gate = gates[s.cleared].position;
    if (z > gate.z && s.z <= gate.z) {
      const t = (z - gate.z) / (z - s.z);
      const dx = x + t * (s.x - x) - gate.x;
      // A rover uses its lane position under the arch, as in the supplied design.
      const dy = (ground ? 6.5 : y + t * (s.y - y)) - gate.y;
      const error = Math.hypot(dx,dy);
      if (error <= 9) {
        s.cleared++;
        s.score += 100 + Math.round(50 * (1 - error/9));
        s.done = s.cleared === gates.length;
        if (s.done) s.elapsed -= (1 - t) * dt;
      } else {
        s.misses++;
        s.score = Math.max(0,s.score - 25);
        // Rewind the approach but leave the actual correction to the player.
        s.z = gate.z + 38;
        s.speed = s.vx = s.vy = 0;
      }
    }
  }
}
