// IN THE MARGIN — minds. Every animal on the range remembers you, one by one, between visits.
// Walk soft near one and it lets you closer next time. Run at it, or draw near it, and it keeps its distance for days.
// Eagles know where the rising air is, and once they trust you they'll show you. This is memory and mood in plain rules, not a living thing.
const KEY = "inTheMargin.minds.v1", clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const WARM = { KLIPSPRINGER: "The klipspringer looks up, and goes back to eating. It has decided about you.", LEOPARD: "The leopard lies down where it can see you. That is as close to yes as it gets.", MANDRILL: "The mandrills stop calling. One of them is copying the way you walk.", BONGO: "The bongo lets you pass. It will know you next time.", EAGLE: "The eagles have seen you walk soft. Fly, and they'll show you the rising air." };
export class Minds {
  constructor(groups, store) { this.store = store === undefined ? (() => { try { return localStorage; } catch { return null; } })() : store; let old = {}; try { old = JSON.parse(this.store?.getItem(KEY) || "{}") || {}; } catch { /* start fresh */ } this.all = []; this.told = new Set(old.told || []); for (const [kind, list] of Object.entries(groups)) (list || []).forEach((it, i) => { const id = `${kind}${i}`, trust = clamp(Number(old.trust?.[id]) || 0, -1, 1); this.all.push({ id, kind, it, trust }); it.nerve = this.nerve(trust); }); this.wait = 0; this.since = 0; }
  /** How near it lets you: 1.45 times as far if it fears you, a quarter if it trusts you. */
  nerve(t) { return clamp(1 - t * (t > 0 ? 0.75 : 0.45), 0.25, 1.45); }
  average(kind) { const l = this.all.filter((m) => m.kind === kind); return l.length ? l.reduce((s, m) => s + m.trust, 0) / l.length : 0; }
  /** p: the climber. c: {soft, fast, threat, flying, say, thermals}. */
  update(dt, p, c) {
    if ((this.wait -= dt) > 0) return; const step = 0.25; this.wait = step; let met = false;
    for (const m of this.all) { if (m.kind === "EAGLE") continue; const d = Math.hypot(m.it.x - p.pos.x, m.it.z - p.pos.z); if (d > 48) continue; met = true; const was = m.trust; m.trust = clamp(m.trust + step * (c.threat ? -0.25 : c.fast ? -0.05 : c.soft ? 0.05 : 0.008), -1, 1); m.it.nerve = this.nerve(m.trust); if (was < 0.5 && m.trust >= 0.5 && !this.told.has(m.kind)) { this.told.add(m.kind); c.say?.(WARM[m.kind] || "It has decided about you.", 6000); } }
    if (met && c.soft) for (const m of this.all) if (m.kind === "EAGLE") { const was = m.trust; m.trust = clamp(m.trust + step * 0.03, -1, 1); if (was < 0.4 && m.trust >= 0.4 && !this.told.has("EAGLE")) { this.told.add("EAGLE"); c.say?.(WARM.EAGLE, 6000); } }
    this.guide(p, c); if ((this.since += step) > 8) { this.since = 0; this.save(); }
  }
  /** Three eagles come and circle in the nearest thermal, at your height, the way real ones mark it for pilots. */
  guide(p, c) {
    const e = this.all.filter((m) => m.kind === "EAGLE"); if (!e.length) return; const on = c.flying && this.average("EAGLE") >= 0.4 && c.thermals?.length; this.guiding = !!on;
    const t = on ? [...c.thermals].sort((a, b) => Math.hypot(a.x - p.pos.x, a.z - p.pos.z) - Math.hypot(b.x - p.pos.x, b.z - p.pos.z))[0] : null;
    e.slice(0, 3).forEach(({ it }, i) => { it.home ||= { centerX: it.centerX, centerZ: it.centerZ, altitude: it.altitude, radius: it.radius }; const to = t ? { centerX: t.x, centerZ: t.z, altitude: p.pos.y + 14 + i * 9, radius: 22 + i * 8 } : it.home; for (const k of Object.keys(to)) it[k] += (to[k] - it[k]) * 0.06; });
  }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ told: [...this.told], trust: Object.fromEntries(this.all.filter((m) => Math.abs(m.trust) > 0.02).map((m) => [m.id, +m.trust.toFixed(2)])) })); } catch { /* private window */ } }
}
