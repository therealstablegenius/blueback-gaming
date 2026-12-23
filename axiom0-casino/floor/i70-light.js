/**
 * I-70 NIGHT LIGHT — the light that traffic and towns throw on the ground after dark, and the glow round every lamp.
 * None of it is real light: flat soft patches that brighten whatever they lie on (so the road keeps its grain and its paint), plus
 * small glows that face you. All traffic is three draws and each town one, on every machine. Nothing here is made or loaded by day.
 * Looks only: it is told where the vehicles are drawn and never writes the drive.
 */
/** Where each body carries its lamps: [half apart, height, along]. beam/red = how far ahead and how wide the light falls. */
export const LAMPS = Object.freeze({
  car: { head: [0.62, 0.66, 2.36], tail: [0.64, 0.8, -2.36], beam: [27, 9], red: [7.5, 4.6] },
  tall: { head: [0.64, 0.82, 2.36], tail: [0.76, 0.86, -2.36], beam: [27, 9], red: [7.5, 4.6] },
  truck: { head: [0.93, 1.12, 8.05], tail: [1.05, 1.02, -7.0], beam: [34, 11], red: [9, 6] },
});
export const lampsOf = (kind) => kind === 'tractor' ? LAMPS.truck : kind === 'sedan' || kind === 'patrol' ? LAMPS.car : LAMPS.tall;
/** How much plain light each kind of patch adds on top. */
const WASH = { beam: 0.13, red: 0.13, town: 0.2 };
/** Your own dipped beams on phones and the low setting: the same patch laid three times, [across, along, start, strength]. A long narrow throw,
 *  a wide near spread that finds both lane lines, and a faint far reach. */
export const OWN = Object.freeze([[9, 38, 0.1, 1], [17, 30, -0.6, 0.85], [21, 62, 2, 0.6]]);
/** Your own tail lamps on the road behind you: a soft pool under each lamp, [across from the middle, wide, long, start behind the lamps].
 *  They fade almost to nothing where they meet, so it reads as two lamps and not as a red mat. The motorcycle has one short lamp bar: two small pools close together. */
export const TAIL = Object.freeze({ car: [0.84, 2.0, 5.6, -0.4], bike: [0.3, 0.8, 3.8, -0.3] });
const clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** How bright a dipped-headlight patch is at (u across 0..1, v 0 at the bumper .. 1 far end): two lamps that merge into one. */
export function beamAt(u, v) {
  const lobe = (c) => { const w = 0.11 + v * 0.3, x = (u - c) / w; return Math.exp(-x * x * 1.6); }, along = smooth(0, 0.16, v) * (1 - smooth(0.3, 1, v)) ** 1.25;
  return clamp((lobe(0.5 - 0.13 + v * 0.05) + lobe(0.5 + 0.13 + v * 0.05)) * 0.62) * along * smooth(0, 0.12, u) * smooth(0, 0.12, 1 - u);
}
/** A round soft patch, bright in the middle. */
export const roundAt = (u, v) => (1 - smooth(0, 1, Math.hypot(u - 0.5, v - 0.5) * 2)) ** 1.5;

/** Is this vehicle slowing down? From how far it moved in how much game time, and nothing else. Give each vehicle its own. */
export function brakeWatch(limit = 3, hold = 0.35) {
  let s = NaN, t = NaN, speed = NaN, until = -1, on = false;
  return (at, time) => {
    const dt = time - t; if (dt === 0) return on; const ds = Math.abs(at - s), v = ds / dt;
    if (!(dt > 0 && dt < 0.5) || v > 90) { speed = NaN; until = -1; } // a new place, or the clock jumped: start again
    else { if (speed - v > limit * dt) until = time + hold; speed = v; }
    s = at; t = time; return (on = time < until);
  };
}

/** Lit ground in one town, in its plot's frame: x across, z toward the road. [x, z, half wide, half deep, colour, strength] */
export function spill(type, w, d) {
  const WARM = [1, 0.72, 0.4], COOL = [0.86, 0.95, 1], NEON = [1, 0.5, 0.34];
  return {
    store: [[-w / 4, d / 2 - 0.6, w * 0.34, 5.4, WARM, 0.5], [w / 4, d / 2 - 0.6, w * 0.34, 5.4, WARM, 0.5]],
    loft: [[0, d / 2, 7, 4.6, WARM, 0.36]],
    ware: [[-w / 2 + 9.4, d / 2 - 3.6, 5, 5, COOL, 0.42], [-w / 2 + 15, d / 2 - 3.6, 5, 5, COOL, 0.42], [-w / 2 + 20.3, d / 2 - 3.6, 5, 5, COOL, 0.42]],
    gas: [[-2.5, 5.6, 16, 11, COOL, 0.62], [w / 2 - 1.7, d / 2 - 1.2, 4.5, 4.5, WARM, 0.32]],
    motel: [[-w / 4, 1.8, w * 0.36, 5, WARM, 0.46], [w / 4 - 2, 1.8, w * 0.36, 5, WARM, 0.46], [w / 2 - 1.5, d / 2 - 1.6, 5, 5, NEON, 0.4]],
    diner: [[-1.2, 3.2, 11, 6.4, WARM, 0.52], [w / 2 - 1.2, d / 2 - 1.6, 4.5, 4.5, NEON, 0.38]],
    elev: [[w / 2 - 4.4, d / 2 - 0.2, 5, 4, WARM, 0.36]],
  }[type] ?? [];
}

/**
 * traffic: begin(camera), then vehicle(...) for each one drawn, then end(). towns(sites, groups) lays the light round the shops.
 * reach = how far off a patch still shows; phones use less.
 */
export function createNightLight({ THREE, scene, max, small = false }) {
  const paint = (w, h, f) => { const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = Math.round(255 * f((x + 0.5) / w, (y + 0.5) / h)); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } const t = new THREE.DataTexture(d, w, h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  const round = paint(64, 64, roundAt), soft = (map, o = {}) => { const m = new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, ...o }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', ''); }; m.customProgramCacheKey = () => 'i70-light'; return m; }, flat = { blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, thin = (o) => ({ ...flat, blending: THREE.AdditiveBlending, color: 0xffffff, ...o });
  const group = new THREE.Group(); group.name = 'i70-night-light'; scene.add(group);
  const batch = (name, g, material, count) => { const m = new THREE.InstancedMesh(g, material, count); m.name = 'i70-' + name; m.frustumCulled = false; m.renderOrder = 3; m.setColorAt(0, new THREE.Color(0, 0, 0)); m.count = 0; group.add(m); return m; };
  const ahead = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 0.5); // v = 0 at the bumper
  const beams = batch('beams', ahead, soft(paint(64, 128, beamAt), flat), max * 2 + OWN.length), reds = batch('red-pools', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), soft(round, flat), max + 2), glows = batch('lamp-glows', new THREE.PlaneGeometry(1, 1), soft(round), max * 4);
  /** Dark tarmac times anything is still dark: the same patches again, thinly, as plain added light. They share their numbers. */
  const wash = (m, k) => { const w = new THREE.InstancedMesh(m.geometry, soft(m.material.map, thin({})), 1); w.material.color.setRGB(k, k, k); w.instanceMatrix = m.instanceMatrix; w.instanceColor = m.instanceColor; w.name = m.name + '-wash'; w.frustumCulled = false; w.renderOrder = 3; group.add(w); return w; };
  const washes = [[beams, wash(beams, WASH.beam)], [reds, wash(reds, WASH.red)]];
  const REACH = small ? 260 : 420, GLOW = small ? 650 : 1000, m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color(), eye = new THREE.Vector3();
  const lay = (m, matrix, x, z, wide, long, r, g, b) => { m.setMatrixAt(m.count, m4.compose(p.set(x, 0.05, z), q.identity(), s.set(wide, 1, long)).premultiply(matrix)); m.setColorAt(m.count++, c.setRGB(r, g, b)); };
  let camera = null;
  return {
    group, beams, reds, glows,
    begin(cam) { camera = cam; cam.getWorldPosition(eye); beams.count = reds.count = glows.count = 0; },
    /** matrix = where it stands; d = metres from the camera; lit = false for a parked patrol car sitting dark. */
    vehicle(matrix, lamps, d, braking, lit = true) {
      const e = matrix.elements, fx = e[8], fz = e[10], near = 1 - smooth(REACH * 0.55, REACH, d); if (!lit) return;
      if (near > 0) { const [long, wide] = lamps.beam, [rl, rw] = lamps.red, r = near * (braking ? 1 : 0.5); for (let i = 0; i < 2; i++) lay(beams, matrix, 0, lamps.head[2] + 0.2, wide, long, near, near * 0.93, near * 0.78); lay(reds, matrix, 0, lamps.tail[2] - rl * 0.3, rw, rl, r, r * 0.04, r * 0.03); }
      const dx = eye.x - e[12], dz = eye.z - e[14], front = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1), far = 1 - smooth(GLOW * 0.6, GLOW, d), head = front > 0, [x, y, z] = head ? lamps.head : lamps.tail, k = far * (head ? smooth(0.1, 0.95, front) * 0.85 : smooth(0.1, 0.8, -front) * (braking ? 0.95 : 0.42)), size = (head ? 1.25 : braking ? 1.15 : 0.8) + d * (head ? 0.0085 : 0.005);
      if (k > 0.01) for (const side of [-1, 1]) { p.set(side * x, y, z).applyMatrix4(matrix).lerp(eye, Math.min(0.3, 0.9 / (d || 1))); glows.setMatrixAt(glows.count, m4.compose(p, camera.quaternion, s.set(size, size, 1))); glows.setColorAt(glows.count++, head ? c.setRGB(k, k * 0.93, k * 0.76) : c.setRGB(k, k * 0.07, k * 0.05)); }
    },
    /** Your own tail lamps on the road behind you. */
    own(matrix, back, braking, bike = false) { const [x, wide, long, gap] = bike ? TAIL.bike : TAIL.car, r = braking ? 1 : 0.5; for (const side of [-x, x]) lay(reds, matrix, side, back - gap - long / 2, wide, long, r, r * 0.04, r * 0.03); },
    /** Your own headlights on the road ahead (phones and the low setting; the detailed road is lit well enough by the lamp itself). */
    ahead(matrix, front) { for (const [wide, long, from, k] of OWN) lay(beams, matrix, 0, front + from, wide, long, k, k * 0.93, k * 0.8); },
    end() { for (const m of [beams, reds, glows]) if ((m.visible = m.count > 0)) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; for (const [m, w] of washes) { w.count = m.count; w.visible = m.visible; } },
    towns(sites, groups) {
      const material = soft(round, { vertexColors: true, side: THREE.DoubleSide, ...flat }), haze = soft(round, thin({ vertexColors: true, side: THREE.DoubleSide })); haze.color.setRGB(WASH.town, WASH.town, WASH.town);
      return sites.map((t, i) => {
        const position = [], uv = [], color = [], index = [];
        for (const b of t.buildings) for (const [x, z, a, e, col, k] of spill(b.type, b.w, b.d)) { const n = position.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = x + u * a, lz = z + v * e; position.push(b.x + lz, 0.17, b.z - lx); uv.push((u + 1) / 2, (v + 1) / 2); color.push(...col.map((w) => Math.min(1, w * k * 2.2))); } index.push(n, n + 1, n + 2, n, n + 2, n + 3); }
        const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', position, 3], ['uv', uv, 2], ['color', color, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(index);
        const m = new THREE.Mesh(g, material); m.name = 'i70-town-light'; m.renderOrder = 3; const w = new THREE.Mesh(g, haze); w.name = 'i70-town-light-wash'; w.renderOrder = 3; m.add(w); groups[i].add(m); return m;
      });
    },
  };
}
