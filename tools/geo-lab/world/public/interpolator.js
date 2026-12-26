const wrap = (x) => ((x % 360) + 360) % 360;
export class EntityInterpolator {
    history = new Map();
    stale;
    expire;
    cap;
    constructor(o = {}) {
        this.stale = o.staleAfterMs ?? 90000;
        this.expire = o.expireAfterMs ?? 600000;
        this.cap = o.maxExtrapolateMs ?? 15000;
    }
    remove(id) { this.history.delete(id); }
    upsert(s) {
        if (!s.id || ![s.lat, s.lon, s.altM, s.hdgDeg, s.tsMs].every(Number.isFinite) || Math.abs(s.lat) > 90 || Math.abs(s.lon) > 180)
            return;
        const list = this.history.get(s.id) ?? [];
        if (list.length && s.tsMs <= list[list.length - 1].tsMs)
            return;
        list.push({ ...s });
        if (list.length > 4)
            list.shift();
        this.history.set(s.id, list);
    }
    sampleAt(t) {
        const out = [];
        for (const [id, l] of this.history) {
            let i = l.length - 1;
            while (i >= 0 && l[i].tsMs > t)
                i--;
            if (i < 0)
                continue;
            const seen = l[i], ageMs = t - seen.tsMs;
            if (ageMs > this.expire) {
                if (i === l.length - 1)
                    this.remove(id);
                continue;
            }
            const b = l[Math.min(i + 1, l.length - 1)], a = b === seen ? (l[i - 1] ?? seen) : seen;
            const span = b.tsMs - a.tsMs;
            const f = span > 0 ? (Math.min(t, b.tsMs + this.cap) - a.tsMs) / span : 0;
            const mix = (x, y) => x + (y - x) * f;
            out.push({ ...seen, tsMs: t, ageMs, state: ageMs > this.stale || seen.meta?.state === 'stale' ? 'stale' : 'active',
                lat: Math.min(90, Math.max(-90, mix(a.lat, b.lat))), altM: mix(a.altM, b.altM),
                lon: wrap(a.lon + (wrap(b.lon - a.lon + 180) - 180) * f + 180) - 180,
                hdgDeg: wrap(a.hdgDeg + (wrap(b.hdgDeg - a.hdgDeg + 180) - 180) * Math.min(1, f)) });
        }
        return out;
    }
}
