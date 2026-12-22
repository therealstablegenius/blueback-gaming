/**
 * There is one employee and there is only one of him. Every counter, table and register shares him: he works whichever
 * one you walk up to. He changes places only while you aren't looking; if you are already looking at an empty counter
 * when you reach it, he stands up from behind it. Used by the mall, the casino hall and the Truth Ave stores.
 */
export const inView = (eye, p, half = 0.95, far = 60) => { const dx = p.x - eye.x, dz = p.z - eye.z, d = Math.hypot(dx, dz); if (d < 1.2) return true; if (d > far) return false; return (dx * eye.dx + dz * eye.dz) / d > Math.cos(half); };
export class HowardShift {
  /** stations: [{ x, z }]. reach: how close you get before a counter needs him. far: how far you can make him out. */
  constructor(stations, { reach = 9, far = 60, rise = 0.9 } = {}) { Object.assign(this, { stations, reach, far, rise }); this.at = -1; this.up = 0; this.next = -1; this.moves = 0; }
  /** eye: { x, z, dx, dz } with a unit view direction. off: nobody is on shift. Returns { at, up 0..1, moved }. */
  update(dt, eye, off = false) {
    let want = -1, best = Infinity; const S = this.stations;
    if (!off) for (let i = 0; i < S.length; i++) { const dx = S[i].x - eye.x, dz = S[i].z - eye.z, d = Math.hypot(dx, dz); if (d > this.reach * 3) continue; const ahead = d < 0.01 ? 1 : (dx * eye.dx + dz * eye.dz) / d, score = d * (1.35 - ahead * 0.35) - (i === this.at ? 0.8 : 0); if (score < best) { best = score; want = i; } }
    let moved = false; const seen = (i) => i >= 0 && inView(eye, S[i], 0.95, this.far);
    if (want === this.at) this.up = Math.min(1, this.up + dt / this.rise);
    else if (!seen(this.at) && !seen(want)) { this.at = want; this.up = want < 0 ? 0 : 1; moved = want >= 0; }          // between blinks
    else if (want < 0 || Math.hypot(S[want].x - eye.x, S[want].z - eye.z) < this.reach) {                                  // you are watching: duck down there, stand up here
      if (this.at >= 0 && seen(this.at) && this.up > 0) this.up = Math.max(0, this.up - dt / (this.rise * 0.5)); else { this.at = want; this.up = 0; moved = want >= 0; }
    }
    if (moved) this.moves++;
    return { at: this.at, up: this.up, moved };
  }
}
