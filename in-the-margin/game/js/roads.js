// ============================================================================
// IN THE MARGIN — THE MANDINGO FREEWAY & the road network (game code).
// Howard's directive (2026-12-23): "Every village is connected by the Mandingo
// freeway" — then expanded: "a 500 mile circle track that drives through the
// mountains in a figure 8 … set up like I-70, based off a map in 3d."
//
// THE FREEWAY IS A FIGURE-8. The route is defined FIRST as a top-down map —
// a parametric Lissajous figure-8 — then laid over the terrain field, sampled,
// graded, and built as geometry. It crosses itself at the Central Interchange
// in a benched pass in the gorge corridor, east of the Nimba crest, so the
// road runs THROUGH the mountains (Howard's words) without ever climbing a
// summit: the eight peaks are still stamped on foot (Build 2 guardrail).
//
// SCALE (stated once, used everywhere): the terrain field's planar design
// length for this loop is 12,918.9 units. WORLD SCALE = 62.286 story-meters
// per terrain unit, chosen so the loop measures exactly 500.0 story-miles.
// Mileposts, exit numbers and the Freeway Run all read in story miles at this
// scale. The speedometer reads true m/s → mph (a jeep at 46 units/s reads
// ~103 mph, honest interstate pace); the odometer counts story miles.
//
// Interstate character (I-70 as Howard's design template): divided dual
// carriageway ribbon with a median, exit ramps at all nine villages, mile
// markers, rest areas at the two lobe tips, and original Mandingo Freeway
// signage (red-over-blue shield drawn for this game — evokes the interstate
// system; it is NOT the I-70 / FHWA shield art).
//
// River math note: getMainRiverX / tributary defs replicate the watershed
// module's own pure formulas (vendor code is never modified; the established
// pattern in this project is read/mirror, cf. sectorWind in expedition.js).
// Bridges are detected where the loop crosses that water.
//
// STATUS: game code, written for this project. NOT run-tested — the whole
// game awaits Howard's run approval (see BUILD-REPORT.md).
// ============================================================================
import * as THREE from "three";

export const FREEWAY_NAME = "MANDINGO FREEWAY";
export const FREEWAY_DESIGN_LENGTH_UNITS = 12918.9; // planar parametric length
export const STORY_METERS_PER_UNIT = (500 * 1609.344) / FREEWAY_DESIGN_LENGTH_UNITS; // ≈ 62.286
export const UNITS_PER_STORY_MILE = 1609.344 / STORY_METERS_PER_UNIT; // ≈ 25.84

export function unitsToStoryMiles(u) { return u / UNITS_PER_STORY_MILE; }
export function speedToMph(unitsPerSec) { return unitsPerSec * 2.23694; } // units are meters for speed

// --- figure-8 map (the "map in 3d" starts here, top-down) -------------------
// Lissajous 1:2 — x = cx + A·sin(t), z = cz + B·sin(2t). Crosses itself at
// (cx, cz) at t = 0 and t = π. Lobes run east and west, each sweeping the
// full north–south extent of the range: the drive goes through the mountains
// twice, once on each flank, and meets itself in the middle.
export const FREEWAY_MAP = Object.freeze({
  cx: 150, cz: 0, A: 900, B: 1500,
  freewayHalfWidth: 10.5,   // full ribbon 21 units: two carriageways + median
  freewayMaxGrade: 0.085,   // interstate-grade: gentler than any spur
  spurHalfWidth: 3.6,
  spurMaxGrade: 0.16,
  benchRadius: 150,         // Central Interchange bench (flattened pass)
});

export function freewayPoint(t) {
  return {
    x: FREEWAY_MAP.cx + FREEWAY_MAP.A * Math.sin(t),
    z: FREEWAY_MAP.cz + FREEWAY_MAP.B * Math.sin(2 * t),
  };
}

// --- river math (mirrors range-watershed.js, read-only pattern) -------------
export function getMainRiverX(z) { return Math.sin(z * 0.0022) * 320 + 420; }
export const TRIBUTARY_DEFS = Object.freeze([
  { id: "FOUTA_CREEK", startX: -140, zBase: -1020, width: 16 },
  { id: "NIMBA_TORRENT", startX: -110, zBase: 80, width: 14 },
  { id: "LOMA_RUN", startX: -160, zBase: 1060, width: 18 },
]);
export function tributaryWaterAt(x, z) {
  for (const t of TRIBUTARY_DEFS) {
    const endX = getMainRiverX(t.zBase);
    if (x >= t.startX - 10 && x <= endX + 10) {
      const p = THREE.MathUtils.clamp((x - t.startX) / (endX - t.startX), 0, 1);
      const sz = t.zBase + Math.sin(p * Math.PI * 2.0) * 55.0;
      if (Math.abs(z - sz) < t.width * 0.65 + 4) return t;
    }
  }
  return null;
}

// --- villages ---------------------------------------------------------------
// Working names in the range's naming register (Howard approves/renames —
// Build 2 spec §3.3 rule). Each village is anchored to the loop: site search
// walks outward from its interchange for the gentlest ground, so every
// village genuinely sits ON the Freeway with a short exit ramp.
export const VILLAGE_DEFS = [
  { id: "bassa",    name: "BASSA FOOTHOLD",   peak: "Fouta Massif",       t: 5.50 },
  { id: "terrace",  name: "TERRACE GATE",     peak: "Fouta Massif",       t: 4.55 },
  { id: "ironroot", name: "IRONROOT",         peak: "Nimba Iron Ridge",   t: 3.60 },
  { id: "ferry",    name: "FERRYMAN'S REST",  peak: "Nimba Iron Ridge",   t: 2.65 },
  { id: "scree",    name: "SCREE HOLLOW",     peak: "Mount Axiom",        t: 1.70 },
  { id: "benches",  name: "THE NINE BENCHES", peak: "Mount Oriole",       t: 0.75 },
  { id: "kpelle",   name: "KPELLE CROSSING",  peak: "Mount Afro",         t: 5.95 },
  { id: "mansa",    name: "MANSA'S REST",     peak: "Loma Mansa Summit",  t: 0.30 },
  { id: "cloudgate",name: "CLOUDGATE",        peak: "Mount Mandingo",     t: 1.25 },
];

// Mansion cluster anchors (Build 2 spec §6/§6.5): the Pilgrim Stair base at
// the north end, with the stable, garage and helipad around a forecourt.
export const MANSION = Object.freeze({
  stairBase: { x: 150, z: 1640 },
  forecourt: { x: 210, z: 1560 },
  stable:    { x: 285, z: 1515 },
  garage:    { x: 130, z: 1505 },
  helipad:   { x: 235, z: 1665 },
});

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Grade-limit + smooth a sampled elevation profile. `closed` wraps the ends
// (the Freeway loop); spurs are open polylines pinned at both ends.
function gradeProfile(ys, dists, maxGrade, closed) {
  const n = ys.length;
  const y = ys.slice();
  // smoothing passes (box blur) — freeways are graded, not draped
  for (let pass = 0; pass < 3; pass++) {
    const src = y.slice();
    for (let i = 0; i < n; i++) {
      if (!closed && (i === 0 || i === n - 1)) continue;
      const a = src[(i - 1 + n) % n], b = src[(i + 1) % n];
      y[i] = (a + src[i] * 2 + b) / 4;
    }
  }
  // grade limiting, forward + backward sweeps until settled (bounded)
  for (let sweep = 0; sweep < 6; sweep++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      const j = i + 1;
      if (j >= n && !closed) break;
      const jj = closed ? j % n : j;
      const d = dists[closed ? i : Math.min(i, n - 2)] || 1;
      const maxDelta = maxGrade * d;
      if (y[jj] > y[i] + maxDelta) { y[jj] = y[i] + maxDelta; changed = true; }
      if (y[jj] < y[i] - maxDelta) { y[jj] = y[i] - maxDelta; changed = true; }
    }
    for (let i = n - 1; i >= 0; i--) {
      const j = i - 1;
      if (j < 0 && !closed) break;
      const jj = closed ? (j + n) % n : j;
      const d = dists[closed ? jj : Math.min(jj, n - 2)] || 1;
      const maxDelta = maxGrade * d;
      if (y[jj] > y[i] + maxDelta) { y[jj] = y[i] + maxDelta; changed = true; }
      if (y[jj] < y[i] - maxDelta) { y[jj] = y[i] - maxDelta; changed = true; }
    }
    if (!changed) break;
  }
  return y;
}

export class MandingoFreewayNetwork {
  constructor(scene, field) {
    this.scene = scene;
    this.field = field;
    this.group = new THREE.Group();
    this.group.name = "MandingoFreewayNetwork";
    scene.add(this.group);

    this._buildLoop();
    this._buildVillages();
    this._buildMansionSpurs();
    this._buildGraph();
    this._buildSignage();
  }

  // ---- the loop -------------------------------------------------------------
  _buildLoop() {
    const N = 900; // samples around the figure-8 (~14.4 units apart)
    const pts = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const p = freewayPoint(t);
      pts.push({ t, x: p.x, z: p.z, rawY: this.field.sample(p.x, p.z) });
    }
    const dists = pts.map((p, i) => {
      const q = pts[(i + 1) % N];
      return Math.hypot(q.x - p.x, q.z - p.z);
    });
    let y = gradeProfile(pts.map(p => p.rawY), dists, FREEWAY_MAP.freewayMaxGrade, true);
    // blend back toward the ground so the ribbon sits in the country it crosses
    y = y.map((v, i) => v * 0.72 + pts[i].rawY * 0.28);

    // Central Interchange bench: flatten the profile near the crossing so
    // the two carriageways meet on one graded pass.
    const cross = { x: FREEWAY_MAP.cx, z: FREEWAY_MAP.cz };
    let crossY = 0, cw = 0;
    pts.forEach((p, i) => {
      const d = Math.hypot(p.x - cross.x, p.z - cross.z);
      if (d < FREEWAY_MAP.benchRadius) { const w = 1 - d / FREEWAY_MAP.benchRadius; crossY += y[i] * w; cw += w; }
    });
    if (cw > 0) crossY /= cw;
    pts.forEach((p, i) => {
      const d = Math.hypot(p.x - cross.x, p.z - cross.z);
      if (d < FREEWAY_MAP.benchRadius) {
        const k = Math.pow(1 - d / FREEWAY_MAP.benchRadius, 2);
        y[i] = y[i] * (1 - k) + crossY * k;
      }
    });
    this.crossingY = crossY;

    // bridges: runs of samples over the river / tributaries get a level deck
    const water = pts.map(p => {
      const riverD = Math.abs(p.x - getMainRiverX(p.z));
      if (riverD < 34) return { y: Math.max(8.5, this.field.sample(getMainRiverX(p.z), p.z) + 1.8), kind: "river" };
      const trib = tributaryWaterAt(p.x, p.z);
      if (trib) return { y: Math.max(8.5, this.field.sample(p.x, p.z) + 1.1), kind: trib.id };
      return null;
    });
    const bridgeRuns = [];
    {
      let run = null;
      for (let i = 0; i <= N; i++) {
        const w = water[i % N];
        if (w && !run) run = { start: i, kind: w.kind };
        if (!w && run) { run.end = i - 1; bridgeRuns.push(run); run = null; }
      }
    }
    for (const run of bridgeRuns) {
      const a = (run.start - 2 + N) % N, b = (run.end + 2) % N;
      const deckA = y[a], deckB = y[b];
      for (let i = run.start; i <= run.end; i++) {
        const idx = i % N, k = (i - run.start) / Math.max(1, run.end - run.start);
        const wY = water[idx] ? water[idx].y : 0;
        y[idx] = Math.max(deckA + (deckB - deckA) * k, wY + 3.0);
        pts[idx].bridge = run.kind;
      }
    }

    // arc-length table + headings
    this.samples = pts.map((p, i) => ({ ...p, y: y[i] }));
    let s = 0;
    for (let i = 0; i < N; i++) {
      const p = this.samples[i], q = this.samples[(i + 1) % N];
      p.s = s;
      p.heading = Math.atan2(q.x - p.x, q.z - p.z);
      s += Math.hypot(q.x - p.x, q.z - p.z);
    }
    this.totalLength = s;

    this._ribbon(this.samples, FREEWAY_MAP.freewayHalfWidth, true, freewayMaterial());
    this._bridgeWorks(this.samples, FREEWAY_MAP.freewayHalfWidth);
  }

  // ---- villages, ramps ------------------------------------------------------
  _findVillageSite(anchor) {
    // deterministic outward search for gentle ground near the interchange
    let best = null;
    for (let r = 46; r <= 120; r += 12) {
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const x = anchor.x + Math.cos(ang) * r, z = anchor.z + Math.sin(ang) * r;
        if (Math.abs(x) > 1120 || Math.abs(z) > 1720) continue;
        const { slopeDeg } = this.field.getNormalAndSlope(x, z);
        const gy = this.field.sample(x, z);
        const score = slopeDeg + Math.abs(gy - anchor.y) * 0.05;
        if (!best || score < best.score) best = { x, z, y: gy, slopeDeg, score };
      }
      if (best && best.slopeDeg < 9) break;
    }
    return best;
  }

  _spur(from, to, kind, name) {
    // a graded secondary road: straight-ish line with a gentle midpoint bow
    const STEPS = 26;
    const mx = (from.x + to.x) / 2, mz = (from.z + to.z) / 2;
    const dx = to.x - from.x, dz = to.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    const bow = Math.min(18, len * 0.12);
    const cxp = mx + (-dz / len) * bow, czp = mz + (dx / len) * bow;
    const pts = [];
    for (let i = 0; i <= STEPS; i++) {
      const k = i / STEPS;
      const x = (1 - k) * (1 - k) * from.x + 2 * (1 - k) * k * cxp + k * k * to.x;
      const z = (1 - k) * (1 - k) * from.z + 2 * (1 - k) * k * czp + k * k * to.z;
      pts.push({ x, z, rawY: this.field.sample(x, z) });
    }
    const dists = pts.map((p, i) => i < STEPS ? Math.hypot(pts[i + 1].x - p.x, pts[i + 1].z - p.z) : 1);
    let y = gradeProfile(pts.map(p => p.rawY), dists, FREEWAY_MAP.spurMaxGrade, false);
    y = y.map((v, i) => v * 0.6 + pts[i].rawY * 0.4);
    // pin the freeway end to the loop profile so the ramp meets the road
    y[0] = from.y !== undefined ? from.y : y[0];
    const out = pts.map((p, i) => ({ ...p, y: y[i], kind, name }));
    let sAcc = 0;
    out.forEach((p, i) => { p.s = sAcc; if (i < STEPS) sAcc += dists[i]; p.heading = Math.atan2((out[Math.min(i + 1, STEPS)].x - p.x), (out[Math.min(i + 1, STEPS)].z - p.z)); });
    this._ribbon(out, FREEWAY_MAP.spurHalfWidth, false, spurMaterial());
    return out;
  }

  _buildVillages() {
    this.villages = [];
    this.ramps = [];
    for (const def of VILLAGE_DEFS) {
      const anchor = this.sampleAt(def.t);
      const site = this._findVillageSite(anchor) || { x: anchor.x + 60, z: anchor.z, y: anchor.y };
      const ramp = this._spur(
        { x: anchor.x, z: anchor.z, y: anchor.y },
        { x: site.x, z: site.z },
        "ramp", `EXIT — ${def.name}`
      );
      this.ramps.push(ramp);
      this.villages.push({
        ...def, exitNumber: this.villages.length + 1,
        interchange: { x: anchor.x, z: anchor.z, y: anchor.y, s: anchor.s, t: def.t },
        site,
      });
    }
  }

  _buildMansionSpurs() {
    // nearest loop sample to the forecourt anchors the Mansion Approach
    const near = this.nearestOnLoop(MANSION.forecourt.x, MANSION.forecourt.z);
    const fore = { ...MANSION.forecourt, y: this.field.sample(MANSION.forecourt.x, MANSION.forecourt.z) };
    this.mansionSpurs = [];
    this.mansionSpurs.push(this._spur({ x: near.x, z: near.z, y: near.y }, fore, "spur", "MANSION APPROACH"));
    const forePt = { x: fore.x, z: fore.z, y: this.mansionSpurs[0][this.mansionSpurs[0].length - 1].y };
    for (const [key, label] of [["stairBase", "PILGRIM STAIR BASE"], ["stable", "STABLE"], ["garage", "GARAGE"], ["helipad", "HELIPAD"]]) {
      const a = MANSION[key];
      this.mansionSpurs.push(this._spur(forePt, { x: a.x, z: a.z }, "spur", label));
    }
    // helipad clearing: a flat disc at the pad anchor
    const padY = this.field.sample(MANSION.helipad.x, MANSION.helipad.z);
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(16, 24),
      new THREE.MeshStandardMaterial({ color: 0x3c3f45, roughness: 0.95 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(MANSION.helipad.x, padY + 0.25, MANSION.helipad.z);
    this.group.add(pad);
    this.helipadY = padY;
  }

  // ---- route graph ------------------------------------------------------------
  _buildGraph() {
    this.nodes = [];
    this.edges = [];
    const addNode = (id, name, kind, x, z, y, s) => {
      const n = { id, name, kind, x, z, y, s: s || 0 };
      this.nodes.push(n); return n;
    };
    // village interchanges in loop order (by arc position s), rotated so the
    // order starts at Bassa Foothold — Exit 1, the Freeway Run's start/finish
    // (Build 2 spec: Fouta's village is the expedition's natural start).
    const byS = this.villages.slice().sort((a, b) => a.interchange.s - b.interchange.s);
    const startIdx = Math.max(0, byS.findIndex(v => v.id === "bassa"));
    const ordered = byS.slice(startIdx).concat(byS.slice(0, startIdx));
    ordered.forEach((v, i) => { v.loopOrder = i + 1; });
    this.loopVillages = ordered;
    for (const v of ordered) addNode(`exit-${v.id}`, `${v.name}`, "interchange", v.interchange.x, v.interchange.z, v.interchange.y, v.interchange.s);
    addNode("central", "CENTRAL INTERCHANGE", "interchange", FREEWAY_MAP.cx, FREEWAY_MAP.cz, this.crossingY, 0);
    // rest areas at the two lobe tips (t = π/2 east, t = 3π/2 west)
    for (const [id, name, t] of [["rest-east", "EAST RIM REST AREA", Math.PI / 2], ["rest-west", "WEST RIM REST AREA", 3 * Math.PI / 2]]) {
      const p = this.sampleAt(t);
      addNode(id, name, "rest", p.x, p.z, p.y, p.s);
    }
    addNode("forecourt", "MANSION FORECOURT", "mansion", MANSION.forecourt.x, MANSION.forecourt.z, this.field.sample(MANSION.forecourt.x, MANSION.forecourt.z), 0);
    for (const [key, label] of [["stairBase", "PILGRIM STAIR BASE"], ["stable", "STABLE"], ["garage", "GARAGE"], ["helipad", "HELIPAD"]]) {
      addNode(key, label, "mansion", MANSION[key].x, MANSION[key].z, this.field.sample(MANSION[key].x, MANSION[key].z), 0);
    }
    // primary edges: freeway segments between consecutive interchange nodes
    const ring = this.nodes.filter(n => n.kind === "interchange" || n.kind === "rest")
      .sort((a, b) => a.s - b.s);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const len = (b.s - a.s + this.totalLength) % this.totalLength;
      this.edges.push({
        id: `freeway-${i + 1}`, kind: "freeway", name: FREEWAY_NAME,
        from: a.id, to: b.id, lengthUnits: len, lengthMiles: unitsToStoryMiles(len),
      });
    }
    // spur edges
    for (const v of this.villages) {
      this.edges.push({ id: `ramp-${v.id}`, kind: "ramp", name: `EXIT ${v.loopOrder} — ${v.name}`, from: `exit-${v.id}`, to: `village-${v.id}`, lengthUnits: Math.hypot(v.site.x - v.interchange.x, v.site.z - v.interchange.z), lengthMiles: 0 });
      this.edges[this.edges.length - 1].lengthMiles = unitsToStoryMiles(this.edges[this.edges.length - 1].lengthUnits);
    }
  }

  // ---- signage ------------------------------------------------------------------
  _signTexture(lines, opts = {}) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d");
    if (opts.shield) {
      // original Mandingo Freeway shield: red band over deep blue, gold trim —
      // the interstate *idea*, drawn for this game (not FHWA/I-70 art).
      g.fillStyle = "#12264d"; g.fillRect(0, 0, 512, 256);
      g.fillStyle = "#a31f24"; g.fillRect(0, 0, 512, 74);
      g.strokeStyle = "#c9a227"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 240);
      g.fillStyle = "#f3ead2"; g.textAlign = "center";
      g.font = "bold 44px Georgia, serif"; g.fillText("MANDINGO", 256, 56);
      g.font = "bold 62px Georgia, serif"; g.fillText("FREEWAY", 256, 158);
      g.font = "28px Georgia, serif"; g.fillStyle = "#c9a227";
      g.fillText(lines[0] || "", 256, 214);
    } else {
      g.fillStyle = "#0d3b22"; g.fillRect(0, 0, 512, 256);
      g.strokeStyle = "#e8e4d8"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 240);
      g.fillStyle = "#f3ead2"; g.textAlign = "center";
      g.font = "bold 40px Georgia, serif";
      lines.forEach((ln, i) => g.fillText(ln, 256, 96 + i * 58));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _sign(x, z, y, heading, tex, w = 13) {
    const grp = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(w, w / 2),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide })
    );
    board.position.y = 5.4;
    const postMat = new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.8 });
    for (const off of [-w / 3, w / 3]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.4, 6), postMat);
      post.position.set(off, 2.7, 0);
      grp.add(post);
    }
    grp.add(board);
    grp.position.set(x, y, z);
    grp.rotation.y = heading;
    this.group.add(grp);
    return grp;
  }

  _buildSignage() {
    // freeway shields at the crossing and at both rest areas
    const shieldTex = this._signTexture(["500 MILE FIGURE-8 LOOP"], { shield: true });
    const cross = this.sampleAt(0.12);
    this._sign(cross.x + 14, cross.z, cross.y, cross.heading + Math.PI / 2, shieldTex, 15);
    for (const t of [Math.PI / 2, 3 * Math.PI / 2]) {
      const p = this.sampleAt(t);
      this._sign(p.x, p.z + 14, p.y, p.heading - Math.PI / 2, shieldTex, 13);
    }
    // exit signs at every village interchange
    for (const v of this.loopVillages) {
      const tex = this._signTexture([`EXIT ${v.loopOrder}`, v.name, "VILLAGE · SUPPLIES"]);
      const p = v.interchange;
      this._sign(p.x + 13, p.z + 6, p.y, Math.atan2(v.site.x - p.x, v.site.z - p.z), tex, 12);
    }
    // mile markers: a post every story mile around the loop
    const postGeo = new THREE.BoxGeometry(0.22, 1.25, 0.22);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 0.7 });
    const count = Math.floor(this.totalLength / UNITS_PER_STORY_MILE);
    const inst = new THREE.InstancedMesh(postGeo, postMat, count);
    const dummy = new THREE.Object3D();
    for (let m = 0; m < count; m++) {
      const p = this.pointAtS(m * UNITS_PER_STORY_MILE, FREEWAY_MAP.freewayHalfWidth + 1.6);
      dummy.position.set(p.x, p.y + 0.6, p.z);
      dummy.rotation.set(0, p.heading, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(m, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.group.add(inst);
    this.mileMarkerCount = count;
  }

  // ---- geometry -------------------------------------------------------------------
  _ribbon(pts, halfWidth, closed, material) {
    const n = pts.length;
    const count = closed ? n + 1 : n;
    const positions = new Float32Array(count * 2 * 3);
    const uvs = new Float32Array(count * 2 * 2);
    const indices = [];
    for (let i = 0; i < count; i++) {
      const p = pts[i % n];
      const q = pts[(i + 1) % n], r = pts[(i - 1 + n) % n];
      const tx = closed || i < n - 1 ? q.x - p.x : p.x - r.x;
      const tz = closed || i < n - 1 ? q.z - p.z : p.z - r.z;
      const tl = Math.hypot(tx, tz) || 1;
      const px = -tz / tl, pz = tx / tl; // left perpendicular
      const y = p.y + 0.14;
      positions.set([p.x + px * halfWidth, y, p.z + pz * halfWidth], i * 6);
      positions.set([p.x - px * halfWidth, y, p.z - pz * halfWidth], i * 6 + 3);
      uvs.set([0, p.s || i], i * 4);
      uvs.set([1, p.s || i], i * 4 + 2);
      if (i < count - 1) {
        const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = closed ? "MandingoFreeway" : "RoadSpur";
    this.group.add(mesh);
    return mesh;
  }

  _bridgeWorks(pts, halfWidth) {
    // rails + piers where the loop is on a bridge run
    const railMat = new THREE.MeshStandardMaterial({ color: 0x6b6f76, roughness: 0.55, metalness: 0.4 });
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.9 });
    const railGeo = new THREE.BoxGeometry(0.28, 0.85, 1);
    const pierGeo = new THREE.BoxGeometry(1.1, 1, 1.1);
    const rails = [], piers = [];
    pts.forEach((p, i) => {
      if (!p.bridge) return;
      const q = pts[(i + 1) % pts.length];
      const tx = q.x - p.x, tz = q.z - p.z, tl = Math.hypot(tx, tz) || 1;
      const px = -tz / tl, pz = tx / tl;
      for (const side of [-1, 1]) {
        rails.push({ x: p.x + px * side * (halfWidth - 0.3), y: p.y + 0.55, z: p.z + pz * side * (halfWidth - 0.3), heading: p.heading, len: tl });
      }
      if (i % 2 === 0) {
        const gy = this.field.sample(p.x, p.z);
        const h = Math.max(1.5, p.y - gy);
        piers.push({ x: p.x, y: gy + h / 2, z: p.z, h });
      }
    });
    const dummy = new THREE.Object3D();
    const railInst = new THREE.InstancedMesh(railGeo, railMat, Math.max(1, rails.length));
    rails.forEach((r, i) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(0, r.heading, 0);
      dummy.scale.set(1, 1, r.len + 0.1);
      dummy.updateMatrix();
      railInst.setMatrixAt(i, dummy.matrix);
    });
    railInst.count = rails.length; railInst.instanceMatrix.needsUpdate = true;
    this.group.add(railInst);
    const pierInst = new THREE.InstancedMesh(pierGeo, pierMat, Math.max(1, piers.length));
    piers.forEach((r, i) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, r.h, 1);
      dummy.updateMatrix();
      pierInst.setMatrixAt(i, dummy.matrix);
    });
    pierInst.count = piers.length; pierInst.instanceMatrix.needsUpdate = true;
    this.group.add(pierInst);
    this.bridgeCount = new Set(pts.filter(p => p.bridge).map(p => p.bridge)).size;
  }

  // ---- queries (used by vehicles, traffic, minimap, Freeway Run) -------------------
  sampleAt(t) {
    const N = this.samples.length;
    const f = ((t % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * N;
    const i = Math.floor(f) % N, k = f - Math.floor(f);
    const a = this.samples[i], b = this.samples[(i + 1) % N];
    return {
      x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k,
      y: a.y + (b.y - a.y) * k, s: a.s, heading: a.heading, bridge: a.bridge || null,
    };
  }

  // Point at arc position s (units along the loop), with lateral lane offset
  // (positive = left of travel direction for increasing s).
  pointAtS(s, laneOffset = 0) {
    const N = this.samples.length;
    const total = this.totalLength;
    let ss = ((s % total) + total) % total;
    // binary search the arc table
    let lo = 0, hi = N - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (this.samples[mid].s <= ss) lo = mid; else hi = mid - 1; }
    const a = this.samples[lo], b = this.samples[(lo + 1) % N];
    const segLen = (b.s - a.s + total) % total || 1;
    const k = THREE.MathUtils.clamp((ss - a.s) / segLen, 0, 1);
    const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
    const y = a.y + (b.y - a.y) * k;
    const heading = a.heading;
    const px = Math.cos(heading), pz = -Math.sin(heading); // left perpendicular of heading
    return { x: x + px * laneOffset, z: z + pz * laneOffset, y, heading, s: ss, bridge: a.bridge || null };
  }

  nearestOnLoop(x, z) {
    let best = null;
    for (const p of this.samples) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (!best || d < best.dist) best = { ...p, dist: d };
    }
    return best;
  }

  // Nearest road point across the whole network (loop + ramps + spurs).
  nearestRoad(x, z) {
    const loop = this.nearestOnLoop(x, z);
    let best = {
      dist: loop.dist, x: loop.x, z: loop.z, y: loop.y, heading: loop.heading,
      s: loop.s, kind: "freeway", onRoad: loop.dist <= FREEWAY_MAP.freewayHalfWidth + 2.5,
      bridge: loop.bridge || null,
    };
    const check = (pts, kind) => {
      for (const p of pts) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < best.dist) {
          best = { dist: d, x: p.x, z: p.z, y: p.y, heading: p.heading, s: p.s, kind, onRoad: d <= FREEWAY_MAP.spurHalfWidth + 2.0, bridge: null };
        }
      }
    };
    for (const r of this.ramps) check(r, "ramp");
    for (const sp of this.mansionSpurs) check(sp, "spur");
    return best;
  }

  // Polyline for the minimap track view (every 6th sample) + spur lines.
  minimapPolylines() {
    const loop = [];
    for (let i = 0; i < this.samples.length; i += 6) loop.push({ x: this.samples[i].x, z: this.samples[i].z });
    const spurs = [];
    for (const r of this.ramps) spurs.push(r.filter((_, i) => i % 3 === 0).map(p => ({ x: p.x, z: p.z })));
    for (const sp of this.mansionSpurs) spurs.push(sp.filter((_, i) => i % 3 === 0).map(p => ({ x: p.x, z: p.z })));
    return { loop, spurs };
  }
}

// Divided-carriageway freeway surface: dark paved laterite-asphalt, gold
// median lines, white lane dashes and edge lines — painted in the shader
// from the ribbon UV (u across 0..1, v = arc units along the road).
function freewayMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uSunDir: { value: new THREE.Vector3(0.65, 0.52, -0.55).normalize() } },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uSunDir; varying vec2 vUv; varying vec3 vN;
      void main(){
        float u = vUv.x; float v = vUv.y;
        vec3 asphalt = vec3(0.16,0.145,0.14) * (0.85 + 0.3 * fract(sin(dot(floor(vec2(u*40.0, v*2.0)), vec2(12.9898,78.233))) * 43758.5453));
        vec3 col = asphalt;
        // median band
        col = mix(col, vec3(0.23,0.20,0.16), smoothstep(0.035,0.0,abs(u-0.5)-0.028));
        // gold double median lines
        float gold = smoothstep(0.006,0.0,abs(u-0.462)) + smoothstep(0.006,0.0,abs(u-0.538));
        col = mix(col, vec3(0.79,0.64,0.15), clamp(gold,0.0,1.0));
        // lane dashes (each carriageway split in two lanes)
        float dash = step(fract(v/12.19), 0.42);
        float lane = smoothstep(0.005,0.0,abs(u-0.25)) + smoothstep(0.005,0.0,abs(u-0.75));
        col = mix(col, vec3(0.85,0.84,0.80), clamp(lane,0.0,1.0) * dash * 0.8);
        // edge lines
        float edge = smoothstep(0.006,0.0,abs(u-0.035)) + smoothstep(0.006,0.0,abs(u-0.965));
        col = mix(col, vec3(0.88,0.87,0.83), clamp(edge,0.0,1.0));
        float diff = max(dot(normalize(vN), uSunDir), 0.25);
        gl_FragColor = vec4(col * (0.45 + 0.65 * diff), 1.0);
      }`,
    side: THREE.DoubleSide,
  });
}

// Secondary roads: packed laterite dirt in the range palette, wheel-worn.
function spurMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0x8a4a28, roughness: 1.0, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1 });
}
