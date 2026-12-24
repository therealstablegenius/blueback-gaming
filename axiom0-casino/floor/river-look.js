/**
 * RIVER RUN LOOK — the Missouri as you see it from the boat: silty water that reflects the sky, the tree line and your hull; bow wave and
 * wake; mud banks, reeds, cottonwood-bottom woods, rubble wing dikes, sandbars and limestone bluffs; a real sky. Everything is code. No downloads.
 * Looks only: it reads the river, the boat and the clock and never changes them, and it never draws from Math.random during play.
 * The river is 305 miles long in the game, so only a window around the boat is built, and it moves with the boat.
 * riverboat.html?kit=off or ?quality=low leaves all of it out and gives the old picture back.
 */
import { createTrees } from './i70-trees.js';
import { seasonFor } from './i70-season.js';
import { buildRiverBoat, ledgerName, HULL } from './river-boat.js';
import { createTraffic } from './river-traffic.js';
import { createCaptain, createHoward } from './river-helmsman.js';
import { createTowns } from './river-towns.js';

const fract = (v) => v - Math.floor(v), hash = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const noise1 = (x) => { const i = Math.floor(x), f = x - i; return mix(hash(i, 7), hash(i + 1, 7), f * f * (3 - 2 * f)); };
export const SHORE = 162, WINDOW = 9000, STEP = 300; // metres from mid-channel to the water's edge; how far the drawn river reaches; how far the boat goes before the window moves

/** Where the water ends, in metres from mid-channel. The game stops the boat at 165; the marinas' docks stand at 147–157. */
export function shoreline(s, sd, towns = []) {
  let v = SHORE + 2 + (noise1(s / 90 + sd * 41) - 0.5) * 7 + (noise1(s / 23 + sd * 17) - 0.5) * 2.4;
  for (const t of towns) if (t.marina && t.sd === sd) v = mix(156, v, smooth(120, 260, Math.abs(s - t.s)));
  return v;
}
/** Cross-sections to draw around the boat: close together near it, far apart toward the horizon. */
export function sections(s, len, small = false) {
  const out = [], near = small ? 420 : 700, a = small ? 15 : 10, half = (dir) => { for (let d = dir > 0 ? 0 : a; d <= WINDOW; d += d < near ? a : d < 2600 ? 50 : 200) { const v = s + d * dir; if (v >= 0 && v <= len - 1) out.push(v); } };
  half(1); half(-1); return out.sort((p, q) => p - q);
}
/** The trees standing within reach of a point on the river: always the same ones in the same place. bluff(s, sd) and town(s, sd) keep them clear. */
export function woods(s, len, { small = false, town = () => 0, bluff = () => false } = {}) {
  const out = [], reach = small ? 2600 : 4200, cell = 10;
  for (let i = Math.max(0, Math.ceil((s - reach) / cell)), n = Math.min(Math.floor(len / cell) - 1, Math.floor((s + reach) / cell)); i <= n; i++) {
    const at = i * cell, d = Math.abs(at - s), thin = d < 700 ? 1 : d < 1600 ? 0.7 : 0.42; if (hash(i, 3) > thin * (small ? 0.8 : 1)) continue;
    for (const sd of [-1, 1]) for (let row = 0; row < (d < 900 ? 5 : 3); row++) {
      const a = hash(i * 4 + row, sd * 13 + 5), b = hash(i * 4 + row, sd * 29 + 11), c = hash(i * 4 + row, sd * 7 + 23), gap = noise1(at / 210 + sd * 9), open = town(at, sd);
      if (gap < 0.2 && row || a < 0.1 + open * 0.75) continue; const brush = row === 0, off = brush ? 176 + b * 7 : 184 + row * 13 + b * 13; if (!brush && off > 212 && bluff(at, sd)) continue;
      const tall = (brush ? 0.55 + c * 0.6 : 2.1 + c * 1.5 + (row === 3 ? 0.5 : 0)) * mix(0.75, 1.15, gap); out.push({ s: at + (a - 0.5) * cell * 1.6, lat: off * sd, size: tall * (d > 1300 ? 1.25 : 1), oak: hash(i, row + sd * 3) > 0.12 });
    }
  }
  return out;
}

/** One repeating tile: red and green = wave slopes, blue = soft clouds, alpha = foam cells. */
export function rippleTile(S = 256) {
  const px = new Uint8Array(S * S * 4), W = Array.from({ length: 34 }, (_, i) => { const k = 1.5 + (i / 34) ** 1.5 * 22, a = (hash(i, 1) - 0.5) * 2.7 + (hash(i, 9) < 0.25 ? 1.4 : 0); return { x: Math.round(Math.sin(a) * k), y: Math.round(Math.cos(a) * k), a: 1 / k ** 0.55, p: hash(i, 2) * 6.283 }; });
  const sx = new Float32Array(S * S), sy = new Float32Array(S * S), T = Array.from({ length: S }, (_, i) => Math.sin(i / S * Math.PI * 2)); let top = 0;
  for (const w of W) { const c = Array.from({ length: S }, (_, i) => Math.cos(i / S * Math.PI * 2 + w.p)); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = c[((w.x * x + w.y * y) % S + S) % S] * w.a, o = y * S + x; sx[o] += v * w.x / 9; sy[o] += v * w.y / 9; } }
  for (let i = 0; i < sx.length; i++) top += sx[i] * sx[i] + sy[i] * sy[i]; const unit = 38 / Math.sqrt(top / sx.length / 2);
  const cells = 9, seed = Array.from({ length: cells * cells }, (_, i) => [(i % cells + hash(i, 4)) / cells * S, ((i / cells | 0) + hash(i, 5)) / cells * S]), val = (x, y, n, q) => { const gx = x / S * n, gy = y / S * n, i = Math.floor(gx), j = Math.floor(gy), u = gx - i, v = gy - j, h = (a, b) => hash((a % n) + (b % n) * n, q), e = (t) => t * t * (3 - 2 * t); return mix(mix(h(i, j), h(i + 1, j), e(u)), mix(h(i, j + 1), h(i + 1, j + 1), e(u)), e(v)); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = y * S + x, n = val(x, y, 4, 31) * 0.5 + val(x, y, 9, 32) * 0.28 + val(x, y, 20, 33) * 0.15 + val(x, y, 41, 34) * 0.07, wx = x + T[(y * 3) % S] * 5, wy = y + T[(x * 2) % S] * 5, cx = Math.floor(wx / S * cells), cy = Math.floor(wy / S * cells); let a = 1e9, b = 1e9;
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const q = seed[(i + cells) % cells + (j + cells) % cells * cells], dx = q[0] + Math.floor(i / cells) * S - wx, dy = q[1] + Math.floor(j / cells) * S - wy, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    px[o * 4] = clamp(128 + sx[o] * unit, 0, 255); px[o * 4 + 1] = clamp(128 + sy[o] * unit, 0, 255); px[o * 4 + 2] = clamp(n) * 255; px[o * 4 + 3] = clamp(1.05 - (Math.sqrt(b) - Math.sqrt(a)) / (S / cells) * 2.1) * 255;
  }
  return px;
}

// Colours are worked out in linear light and written for the screen at the end, so the sky, its reflection and the game's fog always agree.
const SKY = /* glsl */`
uniform vec3 uHorizon, uZenith, uSunDir, uSunCol; uniform float uTime, uCloud, uNight; uniform sampler2D uTile;
vec3 skyAt(vec3 d) { float y = clamp(d.y, 0., 1.); vec3 c = mix(uHorizon, uZenith, pow(y, .52)); float s = max(dot(d, uSunDir), 0.); return c + uSunCol * (pow(s, 6.) * .035 + pow(s, 60.) * .09); }
vec3 clouds(vec3 c, vec3 d) { if (d.y < .015) return c; vec2 p = d.xz / (d.y + .16); float n = texture2D(uTile, p * .09 + uTime * .0004).b * .62 + texture2D(uTile, p * .27 - uTime * .0003).b * .38, m = smoothstep(1. - uCloud, 1.22 - uCloud, n + .18) * smoothstep(.015, .2, d.y);
 vec3 lit = mix(uHorizon * 1.12, uHorizon * .62 + uZenith * .1, smoothstep(.45, .95, n)); return mix(c, lit + uSunCol * .05 * pow(max(dot(d, uSunDir), 0.), 4.), m * .85); }
vec3 screen(vec3 c) { return pow(max(c, 0.), vec3(1. / 2.2)); }`;
const WATER = /* glsl */`
uniform vec3 uDir, uTree, uMud, uSilt, uDeep, uShoal, uFoam, uFogCol, uBoat, uHull; uniform vec2 uFog, uHead; uniform float uChop, uGlint; uniform vec4 uTow; uniform vec3 uTowAt; uniform vec2 uTowHead; uniform vec4 uBars[BARS]; uniform vec4 uDikes[DIKES];
varying vec3 vEye; varying vec4 vRiver; varying vec2 vFlow;
float box(vec3 o, vec3 r, vec3 lo, vec3 hi) { vec3 a = (lo - o) / r, b = (hi - o) / r, n = min(a, b), f = max(a, b); float i = max(max(n.x, n.y), n.z), e = min(min(f.x, f.y), f.z); return e > max(i, 0.) ? 1. : 0.; }
/** lat, s: metres across and along. add: extra slope from the wake. foam: 0..1. */
vec3 waterAt(vec2 add, float foam, float churn) {
 float lat = vRiver.x, s = vRiver.y, dist = length(vEye), edge = min(vRiver.z - lat, vRiver.w + lat); vec3 V = -vEye / dist, D = vec3(vFlow.x, 0., vFlow.y), A = vec3(vFlow.y, 0., -vFlow.x); vec2 p = vec2(lat, s);
 float deep = 9.5 * (1. - lat * lat / 19600.), wash = 0.;
 for (int i = 0; i < BARS; i++) { vec4 b = uBars[i]; if (b.w == 0.) continue; vec2 q = vec2((lat * b.y - 106.) / 34., (s - b.x) / b.z); float r = pow(q.x * q.x * q.x * q.x + q.y * q.y * q.y * q.y, .25); deep = min(deep, mix(.05, 9.5, smoothstep(.86, 1.5, r))); wash = max(wash, 1. - abs(r - .93) * 26.); }
 for (int i = 0; i < DIKES; i++) { vec4 k = uDikes[i]; if (k.w == 0.) continue; float a = s - k.x, o = max(k.z - lat * k.y, 0.), r = length(vec2(a, o)); deep = min(deep, mix(.2, 9.5, smoothstep(5., 15., r))); float tail = exp(-max(a, 0.) / 22.) * step(0., a + 5.) * smoothstep(-18., 6., lat * k.y - k.z); churn += tail * .8; wash = max(wash, max(1. - abs(r - 6.) * .42, tail * .72)); }
 float towShade = 0.; if (uTow.w > 0.) { vec2 q = vec2(lat - uTow.y, (s - uTow.x) * uTow.z), o = max(abs(q) - vec2(12., 63.), 0.); float d = length(o), aft = -63. - q.y, fore = q.y - 60.; if (aft < 260. && fore < 40. && abs(q.x) < 90.) { towShade = exp(-d * .5) * .8; wash = max(wash, exp(-d * .75) * .42); float w = 5. + max(aft, 0.) * .075, prop = smoothstep(-2., 5., aft) * exp(-max(aft, 0.) / 85.) * exp(-pow(q.x / w, 2.)); churn += prop * 1.5; wash = max(wash, prop * .95); float back = 63. - q.y, arm = abs(q.x) - 12. - max(back, 0.) * .2; wash = max(wash, exp(-pow(arm * .55, 2.)) * smoothstep(-3., 4., back) * exp(-max(back, 0.) / 55.) * .6); wash = max(wash, smoothstep(5., .5, fore - 3.5) * step(3., fore) * smoothstep(13., 11., abs(q.x)) * .8); } }
 float t = uTime, far = 1. / (1. + dist * .011);
 vec4 a = texture2D(uTile, p / 28. + vec2(.011, -.055) * t), b = texture2D(uTile, vec2(.6 * lat - .8 * s, .8 * lat + .6 * s) / 10.5 + vec2(.05, .045) * t); vec2 sl = (a.xy - .5) * .62 + (b.xy - .5) * .5 * far;
#ifndef SMALL
 vec4 c = texture2D(uTile, p / 120. + vec2(-.004, -.012) * t); sl += (c.xy - .5) * .4; vec4 e = texture2D(uTile, vec2(.8 * lat + .6 * s, -.6 * lat + .8 * s) / 3.5 + vec2(.13, -.1) * t); sl += (e.xy - .5) * .34 * far * far; float patchy = c.b;
#else
 float patchy = texture2D(uTile, p / 120. + vec2(-.004, -.012) * t).b;
#endif
 float lane = texture2D(uTile, vec2(lat / 60., s / 840.) + vec2(0., -.0016) * t).b;
 sl *= uChop * mix(.45, 1.25, smoothstep(.3, .7, patchy)) * (.35 + .65 * far) * smoothstep(-.5, 9., edge) * (1. + churn * 1.6); sl += add;
 vec3 N = normalize(vec3(0., 1., 0.) - A * sl.x - D * sl.y); float facing = max(dot(N, V), 0.); vec3 R = reflect(-V, N); R.y = sqrt(R.y * R.y + .0035); R = normalize(R);
 float rough = clamp(dist / 900., 0., 1.), F = .02 + .93 * pow(1. - clamp(facing + .05 + rough * .055, 0., 1.), 5.);
 // what the surface mirrors: the sky, then the tree line and mud of whichever bank the ray meets first
 vec3 sky = clouds(skyAt(R), R); float across = dot(R, A), along = dot(R, D), run = (across > 0. ? vRiver.z + 17. - lat : vRiver.w + 17. + lat) / max(abs(across), .002), up = run * R.y, land = 1. - smoothstep(uFog.x, uFog.y * .8, run + dist);
 float crown = 7. + 13. * texture2D(uTile, vec2((s + along * run) / 210., across > 0. ? .3 : .7)).b + 6. * texture2D(uTile, vec2((s + along * run) / 30., .11)).b; vec3 bank = mix(uMud, uTree * mix(.75, 1.2, clamp(up / 16., 0., 1.)), smoothstep(.6, 4.5, up)); sky = mix(sky, bank, land * smoothstep(crown * 1.45, crown * .55, up));
 // the boat: its hull and roof mirrored close by, and the shade under it
 vec3 rel = vEye - uBoat; vec3 o = vec3(rel.x * uHead.y - rel.z * uHead.x, 0., rel.x * uHead.x + rel.z * uHead.y), q = vec3(R.x * uHead.y - R.z * uHead.x, R.y, R.x * uHead.x + R.z * uHead.y); float close = dot(o.xz, o.xz), shade = 0.;
 if (close < 1600.) { q += vec3(1e-4); sky = mix(sky, uHull, max(box(o, q, vec3(-1.75, -.1, -6.2), vec3(1.75, 1.05, 5.6)), .8 * box(o, q, vec3(-1.2, 2.9, -1.6), vec3(1.2, 3.3, 2.4)))); vec2 e2 = vec2(max(abs(o.x) - 1.1, 0.), max(abs(o.z) - 5.2, 0.)); shade = exp(-dot(e2, e2) * .55) * .75; }
 #ifndef SMALL
 if (uTow.w > 0.) { vec3 r2 = vEye - uTowAt; vec2 h = uTowHead; vec3 o2 = vec3(r2.x * h.y - r2.z * h.x, 0., r2.x * h.x + r2.z * h.y), q2 = vec3(R.x * h.y - R.z * h.x, R.y, R.x * h.x + R.z * h.y) + 1e-4; if (dot(o2.xz, o2.xz) < 90000.) { sky = mix(sky, uHull * vec3(1.2, .7, .35), box(o2, q2, vec3(-12., -.1, -43.), vec3(12., 1.5, 61.))); sky = mix(sky, uFoam * .62, .85 * max(box(o2, q2, vec3(-3.6, 1.6, -61.), vec3(3.6, 7., -46.)), box(o2, q2, vec3(-11., 1.5, -42.), vec3(11., 2.7, 57.)))); } }
 #endif
 shade = max(shade, towShade * .7);
 // silt: what light comes back up out of the water
 float d = clamp(deep / 9.5, 0., 1.); vec3 body = mix(uSilt, uDeep, smoothstep(.12, .95, d)); body = mix(uShoal, body, smoothstep(.03, .34, d)); body *= .8 + .42 * mix(patchy, lane, .6); body = mix(uShoal * .62, body, smoothstep(-.4, 5., edge)); body *= 1. - shade * .8;
 vec3 col = mix(body, sky, F * (1. - shade * .5)); float g = max(dot(R, uSunDir), 0.); col += uSunCol * (pow(g, 420.) * 2.4 + pow(g, 60.) * .16) * uGlint * (1. - shade);
 // foam: thin along the shore and the bars, broken water at the dikes, and whatever the boat stirs up
 float cells = texture2D(uTile, p / 7. + vec2(.01, -.03) * t).a * .6 + b.a * .4, lap = 1. - abs(edge - .9 - sin(s * .21 + t * .7) * .35 - patchy * 1.4) * 1.5; foam = max(foam, max(lap * .42, wash * .85 * smoothstep(.3, .6, patchy + .1)) / (1. + dist * .004)); float bub = texture2D(uTile, p / 2.3 + vec2(.02, -.05) * t).a, f = smoothstep(1. - foam, 1.75 - foam, cells * .72 + bub * .34 + .1 * foam); col = mix(col, uFoam * (.82 + .2 * bub), f * clamp(foam * 1.4, 0., .9));
 float fog = smoothstep(uFog.x, uFog.y, dist); return mix(screen(col), uFogCol, fog);
}`;
const LOGV = '#include <common>\n#include <logdepthbuf_pars_vertex>', LOGF = '#include <common>\n#include <logdepthbuf_pars_fragment>';

export function createRiverLook({ THREE, scene, camera, renderer, at, LEN, HALF, path, spacing, towns, tows = [], logs = [], dikes, bars, bluffs, limestone, old, howard, boatMesh, small = false, date = '' }) {
  const t0 = performance.now(), params = new URLSearchParams(location.search), season = seasonFor(date, params.get('season')), V3 = (...a) => new THREE.Vector3(...a), sq = (r, g, b) => V3(r, g, b).multiplyScalar(1 / 255).set((r / 255) ** 2.2, (g / 255) ** 2.2, (b / 255) ** 2.2);
  const root = new THREE.Group(); root.name = 'river-look';
  const tile = new THREE.DataTexture(rippleTile(256), 256, 256); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.magFilter = THREE.LinearFilter; tile.generateMipmaps = true; tile.anisotropy = small ? 2 : 8; tile.needsUpdate = true;
  const BARS = small ? 2 : 4, DIKES = small ? 4 : 7, U = {
    uTile: { value: tile }, uTime: { value: 0 }, uHorizon: { value: V3() }, uZenith: { value: V3() }, uSunDir: { value: V3(0.41, 0.87, 0.27) }, uSunCol: { value: V3() }, uCloud: { value: 0 }, uNight: { value: 0 }, uDir: { value: V3() }, uTree: { value: V3() }, uMud: { value: V3() }, uSilt: { value: V3() }, uDeep: { value: V3() }, uShoal: { value: V3() }, uFoam: { value: V3() }, uFogCol: { value: V3() }, uHull: { value: V3() }, uFog: { value: new THREE.Vector2(800, 9000) },
    uBoat: { value: V3() }, uHead: { value: new THREE.Vector2(0, 1) }, uTow: { value: new THREE.Vector4() }, uTowAt: { value: V3() }, uTowHead: { value: new THREE.Vector2(0, 1) }, uChop: { value: 1 }, uGlint: { value: 1 }, uBars: { value: Array.from({ length: BARS }, () => new THREE.Vector4()) }, uDikes: { value: Array.from({ length: DIKES }, () => new THREE.Vector4()) } };
  const defines = { BARS, DIKES, ...(small ? { SMALL: 1 } : {}) }, shader = (o) => new THREE.ShaderMaterial({ uniforms: { ...U, ...o.uniforms }, defines, toneMapped: false, ...o, ...(o.uniforms ? { uniforms: { ...U, ...o.uniforms } } : {}) });

  /* ---- sky: a dome drawn behind everything; its bottom edge is exactly the game's fog colour ---- */
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), shader({ side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }',
    fragmentShader: `${SKY}\nvarying vec3 vD; void main() { vec3 d = normalize(vD), c = clouds(skyAt(d), d); float s = dot(d, uSunDir), clear = 1. - smoothstep(.5, .9, uCloud); c += uSunCol * clear * mix(smoothstep(.99975, .99992, s) * 14., smoothstep(.99988, .99992, s) * (.7 + .3 * texture2D(uTile, d.xz * 9.).b) * 3.4, uNight);
     if (uNight > .01 && d.y > .02) { vec2 p = d.xz / (1. + d.y) * 95., g = floor(p), f = fract(p) - .5; float h = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5); vec2 j = (vec2(fract(h * 71.), fract(h * 37.)) - .5) * .7; c += vec3(.8, .88, 1.) * smoothstep(.07, .0, length(f - j)) * step(.88, h) * (h - .85) * 7. * uNight * clear * smoothstep(.02, .3, d.y); }
     gl_FragColor = vec4(screen(c), 1.); }` })); dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'river-sky'; root.add(dome);

  /* ---- the window: water and both banks share the same cross-sections, so the mud always meets the water ---- */
  const frame = (s) => { const a = at(clamp(s - 24, 0, LEN - 2)), b = at(clamp(s + 24, 1, LEN - 1)), c = at(s), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: c.x, z: c.z, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l }; };
  const waterG = new THREE.BufferGeometry(), waterM = shader({ vertexShader: `${LOGV}\nattribute vec4 river; attribute vec2 flow; varying vec3 vEye; varying vec4 vRiver; varying vec2 vFlow; void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.); vEye = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz; vRiver = river; vFlow = flow; gl_Position = projectionMatrix * mvPosition; #include <logdepthbuf_vertex>\n }`.replace('; #include', ';\n#include'), fragmentShader: `${LOGF}\n${SKY}\n${WATER}\nvoid main() {\n#include <logdepthbuf_fragment>\n gl_FragColor = vec4(waterAt(vec2(0.), 0., 0.), 1.); }` });
  const water = new THREE.Mesh(waterG, waterM); water.frustumCulled = false; water.name = 'river-water'; root.add(water);
  const LAT = small ? [-1, -0.5, 0, 0.5, 1] : [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
  // banks: under water, wet mud, a crumbling cut bank, the wooded bench, then down to the fields. [metres from the water's edge, height, colour]
  const grass = new THREE.Color(season.ground[0]).multiplyScalar(0.8), floor = grass.clone().lerp(new THREE.Color(0x5a4a34), 0.55), rgb = (h) => new THREE.Color(h), BANK = [[-7, -0.9, rgb(0x4d3d29)], [0, 0.04, rgb(0x4a3a27)], [2.6, 0.34, rgb(0x6a563c)], [6.5, 0.85, rgb(0x8d7755)], [9, 2.2, rgb(0x715b3f)], [12, 2.7, rgb(0x6d6242)], [40, 2.5, floor], [95, 1.6, floor], [170, -0.55, grass]];
  const bankG = new THREE.BufferGeometry(), dirt = new THREE.DataTexture(new Uint8Array(rippleTile(128).map((v, i, a) => i % 4 === 3 ? 255 : clamp(118 + a[i - i % 4 + 2] * 0.5 + (hash(i >> 2, 8) - 0.5) * 34, 0, 255))), 128, 128); dirt.wrapS = dirt.wrapT = THREE.RepeatWrapping; dirt.generateMipmaps = true; dirt.minFilter = THREE.LinearMipmapLinearFilter; dirt.magFilter = THREE.LinearFilter; dirt.anisotropy = small ? 1 : 8; dirt.needsUpdate = true;
  const bankM = new THREE.MeshLambertMaterial({ map: dirt, vertexColors: true }), bank = new THREE.Mesh(bankG, bankM); bank.frustumCulled = false; bank.receiveShadow = true; bank.name = 'river-banks'; root.add(bank);
  const near = (list, s, r) => list.filter((o) => Math.abs(o.s - s) < r);
  function build(s) {
    const S = sections(s, LEN, small), o = at(s), s0 = Math.round(s / 840) * 840, P = [], R = [], F = [], I = [], B = { p: [], c: [], uv: [], i: [] }, q = new THREE.Color(), J = LAT.length, K = BANK.length; water.position.set(o.x, 0, o.z); bank.position.copy(water.position);
    S.forEach((v, n) => {
      const f = frame(v), l = shoreline(v, 1, towns), r = shoreline(v, -1, towns), nx = f.dz, nz = -f.dx, X = f.x - o.x, Z = f.z - o.z;
      for (const u of LAT) { const lat = u > 0 ? u * (l + 3) : u * (r + 3); P.push(X + nx * lat, 0.05, Z + nz * lat); R.push(lat, v - s0, l, r); F.push(f.dx, f.dz); }
      if (n) for (let j = 0; j + 1 < J; j++) { const a = (n - 1) * J + j, b = a + J; I.push(a + 1, a, b, a + 1, b, b + 1); }
      for (const sd of [1, -1]) BANK.forEach(([off, y, c], k) => { const w = noise1(v / 31 + k * 9 + sd * 3), lat = ((sd > 0 ? l : r) + off + (k > 2 && k < 6 ? (w - 0.5) * 3 : 0)) * sd; B.p.push(X + nx * lat, y * (k > 2 ? 0.8 + w * 0.4 : 1), Z + nz * lat); B.uv.push(lat / 9, (v - s0) / 9); q.copy(c).multiplyScalar(0.82 + w * 0.36); B.c.push(q.r, q.g, q.b); });
      if (n) for (let side = 0; side < 2; side++) for (let k = 0; k + 1 < K; k++) { const a = ((n - 1) * 2 + side) * K + k, b = a + K * 2; side ? B.i.push(a, a + 1, b, a + 1, b + 1, b) : B.i.push(a + 1, a, b, a + 1, b, b + 1); }
    });
    waterG.dispose(); bankG.dispose(); bankG.deleteAttribute('normal'); // the number of sections changes, so nothing may be reused from the last window
    waterG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); waterG.setAttribute('river', new THREE.Float32BufferAttribute(R, 4)); waterG.setAttribute('flow', new THREE.Float32BufferAttribute(F, 2)); waterG.setIndex(I);
    bankG.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); bankG.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); bankG.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2)); bankG.setIndex(B.i); bankG.computeVertexNormals();
    return s0;
  }

  /* ---- things that stand on the banks: only the ones within reach are drawn ---- */
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UP = V3(0, 1, 0), pool = (geo, mat, max, name, cast) => { const m = new THREE.InstancedMesh(geo, mat, max); m.name = name; m.frustumCulled = false; m.count = 0; m.castShadow = !!cast; m.receiveShadow = true; root.add(m); return { m, clear() { m.count = 0; }, put(x, y, z, yaw, sx, sy, sz) { if (m.count < max) m.setMatrixAt(m.count++, m4.compose(V3(x, y, z), q4.setFromAxisAngle(UP, yaw), V3(sx, sy, sz))); }, done() { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } }; };
  const grid = (nx, nz, f) => { const p = [], c = [], i = []; for (let a = 0; a <= nx; a++) for (let b = 0; b <= nz; b++) { const [x, y, z, col] = f(a / nx, b / nz, a, b); p.push(x, y, z); c.push(...col); if (a && b) { const k = a * (nz + 1) + b, l = k - nz - 1; i.push(l - 1, l, k, l - 1, k, k - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(i); return g; };
  const stone = (v, warm = 0) => [0.33 * v + warm, 0.315 * v + warm * 0.8, 0.275 * v];
  // wing dikes: rubble, built across the current over exactly the strip where the game wrecks a propeller (the old boxes lay along the river)
  const dikeG = grid(small ? 22 : 40, 8, (u, v, a, b) => { const j = hash(a * 9 + b, 61), e = Math.sin(v * Math.PI), tip = smooth(0, 0.1, u); return [u - 0.5 + (hash(a, b + 70) - 0.5) * 0.016, e * tip * (0.62 + j * 0.75) - 0.35 * (1 - e), (v - 0.5) * 10.4 * mix(0.45, 1, tip) + (hash(b, a + 5) - 0.5) * 0.7, stone(e < 0.5 ? 0.36 : 0.62 + j * 0.6)]; }).toNonIndexed(); dikeG.computeVertexNormals();
  const rough = new THREE.MeshLambertMaterial({ vertexColors: true }), dikePool = pool(dikeG, rough, 40, 'river-dikes');
  // sandbars: low, rounded-off rectangles that cover the strip where the game grounds the boat
  const barG = grid(small ? 7 : 11, small ? 16 : 28, (u, v, a, b) => { const x = u * 2 - 1, z = v * 2 - 1, r = (x ** 4 + z ** 4) ** 0.25, n = noise1(a * 1.7 + b * 0.9 + 50), h = smooth(1.02, 0.3, r), wet = smooth(0.1, 0.42, h), t = 0.86 + n * 0.24; return [x, -0.25 + h * (0.95 + n * 0.3), z, [mix(0.12, 0.47, wet) * t, mix(0.085, 0.36, wet) * t, mix(0.05, 0.225, wet) * t]]; }); barG.computeVertexNormals(); const barPool = pool(barG, rough, 24, 'river-bars');
  const beds = (() => { const w = small ? 256 : 512, c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), k = w / 512; g.scale(k, k); let y = 0, n = 0; while (y < 512) { const h = 7 + hash(n, 11) ** 2 * 34, v = 172 + hash(n, 12) * 62, warm = hash(n, 13) * 14; g.fillStyle = `rgb(${v + warm | 0},${v + warm * 0.4 - 6 | 0},${v - 26 | 0})`; g.fillRect(0, y, 512, h); for (let x = -20 + hash(n, 14) * 60; x < 512; x += 26 + hash(n + x, 15) * 90) { g.fillStyle = `rgba(52,46,38,${0.15 + hash(x, n) * 0.35})`; g.fillRect(x, y, 1.5 + hash(x, n + 3) * 2.5, h); } g.fillStyle = `rgba(44,38,30,${0.25 + hash(n, 16) * 0.5})`; g.fillRect(0, y + h - 2.5, 512, 1.5 + hash(n, 17) * 3); y += h; n++; }
    for (let i = 0; i < 70; i++) { const x = hash(i, 21) * 512, l = 60 + hash(i, 22) * 260, a = 0.05 + hash(i, 24) * 0.13, y0 = hash(i, 23) * 420, d = g.createLinearGradient(0, y0, 0, y0 + l), rust = hash(i, 25) < 0.4; for (const [t, m] of [[0, 0], [0.15, 1], [1, 0]]) d.addColorStop(t, `rgba(${rust ? '128,84,44' : '40,38,34'},${a * m})`); g.fillStyle = d; g.fillRect(x, y0, 5 + hash(i, 26) * 24, l); } for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${hash(i, 31) < 0.5 ? '30,28,24' : '245,238,220'},${hash(i, 32) * 0.13})`; g.fillRect(hash(i, 33) * 512, hash(i, 34) * 512, 1 + hash(i, 35) * 5, 1 + hash(i, 36) * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = small ? 2 : 8; return t; })();
  // bluffs: the same blocks as before, given ledges, a crumbling face and a grassed top
  const G = grass, BU = small ? 34 : 84, BV = small ? 12 : 22, bluffG = grid(BU, BV, (u, v, a, b) => {
    const ang = u * Math.PI * 2, cx = Math.cos(ang), cz = Math.sin(ang), k = Math.min(1.24, 1 / Math.max(Math.abs(cx), Math.abs(cz))), a1 = a % BU, top = v > 0.88, y = Math.min(1, v / 0.88), bed = Math.floor(y * 9), W = (n, q) => { const f = a1 / BU * n, i = Math.floor(f), t = f - i; return mix(hash(i % n, q), hash((i + 1) % n, q), t * t * (3 - 2 * t)); };
    const crack = Math.max(0, W(23, 41) - 0.62) * 0.3, wall = W(11, 40) * 0.12 + W(29, 42) * 0.05 + crack, ledge = (hash(bed, 77) - 0.5) * 0.05 + (hash(a1, bed) - 0.5) * 0.022, talus = smooth(0.3, 0, y) * (0.1 + W(13, 43) * 0.08), r = (0.51 - y * 0.03 - wall * (0.55 + y * 0.45) + ledge) * (top ? 1 - ((v - 0.88) / 0.12) : 1) + talus, n = hash(a1, b), high = 0.86 + 0.14 * W(9, 44);
    const col = top || y > 0.985 ? [G.r * (0.75 + n * 0.3), G.g * (0.75 + n * 0.3), G.b * (0.75 + n * 0.3)] : talus > 0.05 ? [0.17 + n * 0.05, 0.14 + n * 0.04, 0.09] : [0.72, 0.68, 0.58].map((c) => c * (1.05 - crack * 5 - wall * 1.4)); return [cx * k * r, y * high - 0.5 + (top ? 0.02 : 0), cz * k * r, col]; });
  { const uv = []; for (let a = 0; a <= BU; a++) for (let b = 0; b <= BV; b++) uv.push(a / BU * 9, b / BV * 1.7); bluffG.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); } bluffG.computeVertexNormals();
  const bluffM = new THREE.MeshLambertMaterial({ vertexColors: true, map: beds }), bluffPool = pool(bluffG, bluffM, 90, 'river-bluffs'), cliffs = bluffs.map((m) => { const p = V3(), q = new THREE.Quaternion(), z = V3(); m.decompose(p, q, z); return { p, q, z, yaw: 2 * Math.atan2(q.y, q.w) }; });
  // reeds: a painted clump on crossed cards at the water's edge
  const reedMap = (() => { const w = 128, c = document.createElement('canvas'); c.width = w; c.height = w; const g = c.getContext('2d'), dry = season.name === 'winter' || season.name === 'fall'; g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = 14 + hash(i, 1) * 100, h = 46 + hash(i, 2) * 74 * (1 - Math.abs(x - 64) / 90), lean = (hash(i, 3) - 0.5) * 34 + (x - 64) * 0.25, v = 0.55 + hash(i, 4) * 0.6, k = dry ? [164 * v, 132 * v, 78 * v] : [92 * v, 116 * v, 48 * v]; g.strokeStyle = `rgb(${k.map((n) => n | 0)})`; g.lineWidth = 1.6 + hash(i, 5) * 1.4; g.beginPath(); g.moveTo(x, w); g.quadraticCurveTo(x + lean * 0.2, w - h * 0.6, clamp(x + lean, 3, w - 3), w - h); g.stroke(); if (i % 5 === 0) { g.strokeStyle = dry ? 'rgb(120,88,52)' : 'rgb(110,78,42)'; g.lineWidth = 4; g.beginPath(); g.moveTo(clamp(x + lean, 5, w - 5), w - h + 1); g.lineTo(clamp(x + lean * 0.9, 5, w - 5), w - h + 11); g.stroke(); } } const d = g.getImageData(0, 0, w, w); for (let i = 0; i < d.data.length; i += 4) { if (d.data[i + 3] < 110) { d.data[i] = dry ? 128 : 74; d.data[i + 1] = dry ? 102 : 92; d.data[i + 2] = dry ? 62 : 40; d.data[i + 3] = 0; } else d.data[i + 3] = 255; } const t = new THREE.DataTexture(new Uint8Array(d.data), w, w); t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const reedG = new THREE.BufferGeometry(); { const p = [], n = [], u = [], i = []; for (const a of [0.3, 0.3 + Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), k = p.length / 3; p.push(-c, 0, -s, c, 0, s, c, 2, s, -c, 2, -s); u.push(0, 0, 1, 0, 1, 1, 0, 1); for (let j = 0; j < 4; j++) n.push(0, 1, 0); i.push(k, k + 1, k + 2, k, k + 2, k + 3); } reedG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); reedG.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); reedG.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); reedG.setIndex(i); }
  const reedM = new THREE.MeshLambertMaterial({ map: reedMap, alphaTest: 0.35, side: THREE.DoubleSide }), reedPool = pool(reedG, reedM, small ? 240 : 900, 'river-reeds');
  reedM.onBeforeCompile = (o) => { o.fragmentShader = o.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;'); }; // both sides of a clump take the light of the sky
  // posts under the town signs, which used to hang in the air
  { const g = new THREE.BoxGeometry(0.5, 1, 0.5), posts = pool(g, new THREE.MeshLambertMaterial({ color: 0x6b6f72 }), towns.length * 2, 'river-sign-posts'); for (const t of towns) { const p = at(t.s), nx = Math.cos(p.hdg), nz = -Math.sin(p.hdg), lat = (HALF + 20) * t.sd; for (const k of [-9, 9]) posts.put(p.x + nx * (lat + k) - Math.sin(p.hdg) * -0.35, 3.2, p.z + nz * (lat + k) - Math.cos(p.hdg) * -0.35, p.hdg, 1, 7.6, 1); } posts.done(); }
  const trees = createTrees({ THREE, scene: root, small, max: small ? 1500 : 3600, oak: season.name === 'winter' ? { dark: [74, 64, 53], light: [146, 131, 110], leaves: 0, bare: renderer.getContext().getContextAttributes().antialias } : season.oak });
  const town = (s, sd) => { for (const t of towns) if (t.sd === sd && Math.abs(t.s - s) < 520) return smooth(520, 380, Math.abs(t.s - s)); return 0; };
  function plant(s) {
    const o = at(s), hit = (v, r) => { const p = at(v); return cliffs.filter((c) => (c.p.x - p.x) ** 2 + (c.p.z - p.z) ** 2 < r * r); }, here = hit(s, 7000), bluff = (v, sd) => { if (!here.length) return false; const p = at(v); return here.some((c) => { const dx = c.p.x - p.x, dz = c.p.z - p.z; return dx * dx + dz * dz < 330 * 330 && (dx * Math.cos(p.hdg) - dz * Math.sin(p.hdg)) * sd > 0 && Math.abs(dx * Math.sin(p.hdg) + dz * Math.cos(p.hdg)) < c.z.z / 2 + 8; }); };
    const list = woods(s, LEN, { small, town, bluff }).map((t) => { const f = frame(t.s); return { x: f.x + f.dz * t.lat, z: f.z - f.dx * t.lat, size: t.size, oak: t.oak }; }); forest = list; replant();
    bluffPool.clear(); for (const c of here) bluffPool.put(c.p.x, c.p.y, c.p.z, c.yaw, c.z.x * 1.15, c.z.y, c.z.z * 1.18); bluffPool.done();
    dikePool.clear(); for (const k of near(dikes, s, 5000)) { const p = at(k.s), l = shoreline(k.s, k.sd, towns) + 4, a = HALF - k.len, lat = (a + l) / 2 * k.sd; dikePool.put(p.x + Math.cos(p.hdg) * lat, 0, p.z - Math.sin(p.hdg) * lat, p.hdg + (k.sd < 0 ? Math.PI : 0), l - a, 1.25, 1); } dikePool.done();
    barPool.clear(); for (const b of near(bars, s, 6000)) { const p = at(b.s), lat = (HALF - 34) * b.sd; barPool.put(p.x + Math.cos(p.hdg) * lat, 0, p.z - Math.sin(p.hdg) * lat, p.hdg, 30, 0.62, b.len / 2 * 0.98); } barPool.done();
    reedPool.clear(); const reach = small ? 260 : 520, step = small ? 5 : 3; for (let i = Math.ceil((s - reach) / step); i <= (s + reach) / step; i++) { const v = i * step; if (v < 0 || v > LEN - 2) continue; for (const sd of [-1, 1]) { const g = noise1(v / 34 + sd * 77); if (g < 0.36 || hash(i, sd + 90) > g * 1.25 || town(v, sd) > 0.4) continue; const f = frame(v), lat = (shoreline(v, sd, towns) - 1 + hash(i, sd + 91) * 4.5) * sd, z = 0.75 + hash(i, sd + 92) * 0.6; reedPool.put(f.x + f.dz * lat, 0, f.z - f.dx * lat, hash(i, 93) * 6.28, z * 1.15, z, z * 1.15); } } reedPool.done();
  }
  let forest = [], planted = V3(1e9, 0, 0); const replant = () => { planted.copy(camera.position); trees.plant(forest, (t) => (t.x - planted.x) ** 2 + (t.z - planted.z) ** 2 < 150 * 150); };
  if (!small) trees.setDetail(true); for (const m of Object.values(trees.near)) m.castShadow = false;

  /* ---- the wake: where the boat has been, drawn as the same water with waves and foam added ---- */
  const LOGN = small ? 90 : 170, ACROSS = small ? 5 : 9, trail = [], wakeG = new THREE.BufferGeometry(), wp = new Float32Array(LOGN * ACROSS * 3), wr = new Float32Array(LOGN * ACROSS * 4), wf = new Float32Array(LOGN * ACROSS * 2), ww = new Float32Array(LOGN * ACROSS * 4), wh = new Float32Array(LOGN * ACROSS * 2);
  for (const [k, a, n] of [['position', wp, 3], ['river', wr, 4], ['flow', wf, 2], ['wake', ww, 4], ['head', wh, 2]]) wakeG.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage)); { const i = []; for (let n = 1; n < LOGN; n++) for (let j = 0; j + 1 < ACROSS; j++) { const b = n * ACROSS + j, a = b - ACROSS; i.push(a, a + 1, b, a + 1, b + 1, b); } wakeG.setIndex(i); }
  const wakeM = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `${LOGV}\nattribute vec4 river, wake; attribute vec2 flow, head; varying vec3 vEye; varying vec4 vRiver, vWake; varying vec2 vFlow, vHead; void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.); vEye = (vec4(mvPosition.xyz, 0.) * viewMatrix).xyz; vRiver = river; vFlow = flow; vWake = wake; vHead = head; gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n }`,
    fragmentShader: `${LOGF}\n${SKY}\n${WATER}\nvarying vec4 vWake; varying vec2 vHead; // wake: metres across, metres behind, half-width, strength 0..1
    void main() {\n#include <logdepthbuf_fragment>\n float x = vWake.x, b = vWake.y, w = max(vWake.z, .1), k = vWake.w, u = abs(x) / w, age = b * .045; if (k < .004) discard; float arm = exp(-pow((u - .84) * 6., 2.)), fade = exp(-b * .014) * k, n = texture2D(uTile, vec2(x / 5., b / 9.)).b, m = texture2D(uTile, vec2(x / 2.2, b / 3.4 + .3)).b;
     float crest = sin((abs(x) - b * .06) * 1.55 + n * 1.6), slope = crest * (arm * .34 + .07 * (1. - u)) * fade * sign(x), trans = sin(b * .55 + n) * .06 * fade * (1. - u); vec2 h = vHead; float along = dot(h, vFlow), acr = h.x * vFlow.y - h.y * vFlow.x; // slopes are across and along the boat's track; turn them to the river's axes
     vec2 add = vec2(slope * along + trans * acr, -slope * acr + trans * along) + (vec2(n, m) - .5) * .5 * fade * exp(-pow(x / (1.2 + b * .02), 2.));
     float core = exp(-pow(x / (.95 + b * .024), 2.)) * exp(-b * .024) * (.45 + .7 * n), foam = clamp(core * 1.12 + arm * exp(-b * .036) * .62 * smoothstep(.35, .7, m + .12), 0., 1.) * k, edge = smoothstep(1., .9, u);
     gl_FragColor = vec4(waterAt(add * edge, foam * edge, core * .5), edge * smoothstep(0., .06, k)); }` });
  const wake = new THREE.Mesh(wakeG, wakeM); wake.frustumCulled = false; wake.renderOrder = 2; wake.name = 'river-wake'; root.add(wake);

  /* ---- the boats ---- */
  const hull = buildRiverBoat({ THREE, small }), theirs = buildRiverBoat({ THREE, small: true, howard: true }), kept = boatMesh.children.slice(), keptH = howard.children.slice();
  theirs.scale.setScalar(1.25); theirs.position.y = -0.38; theirs.add(ledgerName({ THREE, small }));
  const traffic = createTraffic({ THREE, tows, logs, small, uTile: U.uTile, uNight: U.uNight }), places = createTowns({ THREE, towns, at, LEN, HALF, small, uNight: U.uNight }), helm = createCaptain({ THREE, floor: HULL.sole, wheel: hull.userData.wheel }); hull.add(helm.mesh);
  let his = null; const calm = matchMedia('(prefers-reduced-motion: reduce)'), was = { v: 0, hv: 0, hx: 0, hz: 0, hh: 0, on: false }, bear = (x, z, hdg) => { const a = Math.atan2(x, z) - hdg; return Math.atan2(Math.sin(a), Math.cos(a)); };
  const glance = (a) => clamp(a, -1, 1) * clamp((Math.PI - Math.abs(a)) / 0.9, 0, 1); // he watches your boat; when it is right behind him he looks ahead
  /** The people at the two wheels, from what the boats have just done. Howard's boat has no rudder, so his wheel follows how fast its heading changes (0.9 rad/s is its most). */
  function people(dt, t, boat, s, playing, view) {
    const e = Math.max(dt, 1e-3), sane = (v) => Math.abs(v) < 40 ? v : 0, ahead = at(clamp(s + 70 + boat.v * 5, 0, LEN - 1)); helm.mesh.visible = view !== 'helm';
    helm.update(dt, t, { steer: boat.rudder, v: boat.v, push: sane((boat.v - was.v) / e) / 4, roll: boat.roll, pitch: boat.pitch, look: playing ? clamp(bear(ahead.x - boat.x, ahead.z - boat.z, boat.hdg) * 0.8, -0.7, 0.7) : 0, calm: calm.matches }); was.v = boat.v;
    if (!his) return; const p = howard.position, h = howard.rotation.y, v = was.on ? Math.hypot(p.x - was.hx, p.z - was.hz) / e : 0, near = Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < (small ? 160 : 260); his.mesh.visible = near;
    if (howard.visible && near) his.update(dt, t, { steer: was.on ? clamp(bear(Math.sin(h), Math.cos(h), was.hh) / e / 0.9, -1, 1) : 0, v: Math.min(v, 40), push: was.on ? sane((v - was.hv) / e) / 4 : 0, look: glance(bear(boat.x - p.x, boat.z - p.z, h)), calm: calm.matches });
    Object.assign(was, { on: howard.visible, hx: p.x, hz: p.z, hh: h, hv: v });
  }
  // bow wave: a sheet of water thrown out from each side of the hull
  const sheetG = new THREE.BufferGeometry(); { const p = [], u = [], i = [], n = 18, r = 5; for (const sd of [-1, 1]) { const o = p.length / 3; for (let a = 0; a <= n; a++) for (let b = 0; b <= r; b++) { p.push(sd, a / n, b / r); u.push(a / n, b / r); if (a && b) { const k = o + a * (r + 1) + b, l = k - r - 1; i.push(l - 1, l, k, l - 1, k, k - 1); } } } sheetG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sheetG.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); sheetG.setIndex(i); }
  const speed = { value: 0 }, planing = { value: 0 }, rise = { value: 0 }, sheetM = shader({ uniforms: { uSpeed: speed, uPlane: planing, uRise: rise }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `${LOGV}\nuniform float uSpeed, uPlane, uRise; varying vec2 vUv; varying float vEyeD; void main() { vUv = uv; float a = position.y, b = position.z, k = clamp(uSpeed / 22., 0., 1.), start = mix(5.2, 2.6, uPlane), z = start - a * mix(8., 10.5, k), side = 1.62 * (1. - pow(clamp((z - 1.) / 6.2, 0., 1.), 2.)) + .02; float out_ = b * (.35 + a * 2.7) * (.35 + .9 * k), h = sin(min(b * 1.25, 1.) * 3.1416) * (.12 + .62 * k) * smoothstep(0., .22, a) * (1. - a * .55) ; vec3 p = vec3(position.x * (side + out_), uRise + .06 + h * (1. - b * .4), z - b * a * 1.6 * k); vec4 mvPosition = modelViewMatrix * vec4(p, 1.); vEyeD = -mvPosition.z; gl_Position = projectionMatrix * mvPosition;\n#include <logdepthbuf_vertex>\n }`,
    fragmentShader: `${LOGF}\n${SKY}\nuniform vec3 uFoam; uniform float uSpeed; varying vec2 vUv; void main() {\n#include <logdepthbuf_fragment>\n float k = smoothstep(2.5, 11., uSpeed), n = texture2D(uTile, vec2(vUv.y * .5 + vUv.x * .3, vUv.x * .9 - uTime * (.25 + uSpeed * .035))).b, c = texture2D(uTile, vec2(vUv.y * .9, vUv.x * 2.1 - uTime * (.4 + uSpeed * .05))).a, a = smoothstep(.02 + vUv.y * .3, .45 + vUv.y * .3, n * .7 + c * .3) * smoothstep(0., .1, vUv.x) * (1. - vUv.x * .7) * smoothstep(1., .3, vUv.y) * k; if (a < .01) discard; gl_FragColor = vec4(screen(uFoam * (.78 + .3 * c)), a * .88); }` });
  const sheet = new THREE.Mesh(sheetG, sheetM); sheet.frustumCulled = false; sheet.renderOrder = 3; sheet.name = 'river-bow-wave';
  // spray: drops thrown up at the bow and by the propellers
  const DROPS = small ? 60 : 200, dropG = new THREE.BufferGeometry(), dp = new Float32Array(DROPS * 3), dv = new Float32Array(DROPS * 4); dropG.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dropG.setAttribute('fly', new THREE.BufferAttribute(dv, 4)); let drop = 0, owed = 0, count = 0; dv.fill(-99);
  const px = { value: 1 }, dropM = shader({ uniforms: { uPx: px }, transparent: true, depthWrite: false, vertexShader: `${LOGV}\nuniform float uTime, uPx; attribute vec4 fly; varying float vA; void main() { float t = uTime - fly.w, life = clamp(1. - t / .9, 0., 1.) * step(0., t); vec3 p = position + fly.xyz * t - vec3(0., 4.9 * t * t, 0.); vA = life * step(.02, p.y); vec4 mvPosition = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition; gl_PointSize = vA > 0. ? clamp(uPx * (.16 + t * .5) / -mvPosition.z, 1., 60.) : 0.;\n#include <logdepthbuf_vertex>\n }`, fragmentShader: `${LOGF}\n${SKY}\nuniform vec3 uFoam; varying float vA; void main() {\n#include <logdepthbuf_fragment>\n float a = smoothstep(.5, .05, length(gl_PointCoord - .5)) * vA * .5; if (a < .01) discard; gl_FragColor = vec4(screen(uFoam), a); }` });
  const drops = new THREE.Points(dropG, dropM); drops.frustumCulled = false; drops.renderOrder = 4; drops.name = 'river-spray'; root.add(drops);

  /* ---- hang it all up: from here on nothing can fail half way ---- */
  build(0); plant(0); const fields = old.ground.material; { const f = { spring: [0.85, 1, 1.02, 0.8], summer: [1, 1, 1, 1], fall: [1.12, 1, 0.72, 0.45], winter: [1.12, 0.98, 0.76, 0.22] }[season.name]; fields.onBeforeCompile = (o) => { o.fragmentShader = o.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n { float g = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(g), diffuseColor.rgb, ${f[3].toFixed(2)}) * vec3(${f.slice(0, 3).map((v) => v.toFixed(2))}) * ${season.name === 'winter' ? '.82' : '1.'}; }`); }; fields.customProgramCacheKey = () => 'river-fields-' + season.name; fields.needsUpdate = true; }
  scene.add(root); boatMesh.add(hull, sheet); howard.add(theirs); for (const m of [...kept, ...keptH.slice(0, 2)]) m.visible = false; if (keptH[4]) keptH[4].visible = false; traffic.hang(scene); places.hang(scene); keptH[3]?.position.set(0, 4.75, 0.9); keptH[3]?.scale.setScalar(0.6); for (const m of old.hide) m.visible = false; old.ground.renderOrder = -9; fields.depthWrite = false; // the fields are drawn first and can never cover the river
  let origin = 0, center = 1e9, s1 = 0, hint = -1; const lightNow = { sun: 1, hemi: 1 }, tmp = V3(), dsz = new THREE.Vector2();
  /** Nearest point on the river, without touching the game's own search. */
  const locate = (x, z) => { const N = path.length - 1, d = (i) => (path[i].x - x) ** 2 + (path[i].z - z) ** 2; let b = hint; const scan = (a, e, st) => { let m = 1e30; for (let i = Math.max(0, a); i <= Math.min(N, e); i += st) { const v = d(i); if (v < m) { m = v; b = i; } } return m; }; if (hint < 0 || scan(hint - 12, hint + 12, 1) > 1e6) { scan(0, N, 20); scan(b - 20, b + 20, 1); } hint = b; const i = Math.min(b, N - 1), f = frame(i * spacing), dx = x - f.x, dz = z - f.z; return { s: i * spacing + dx * f.dx + dz * f.dz, lat: dx * f.dz - dz * f.dx, dx: f.dx, dz: f.dz }; };
  const locateNear = (s) => { const p = at(s); return { x: p.x, z: p.z, dx: Math.sin(p.hdg), dz: Math.cos(p.hdg) }; };
  function lights(sky) {
    const L = sky?.look ?? { sun: 1, hemi: 1 }, night = clamp(1 - (sky?.daylight ?? 1) * 2.2), k = sky?.kind ?? 'clear', gloom = { clear: 0, partly: 0.25, cloudy: 0.8, fog: 1, rain: 0.9, snow: 0.8, storm: 1 }[k] ?? 0, h = scene.fog.color, H = U.uHorizon.value; h.getRGB(tmp, THREE.SRGBColorSpace); U.uFogCol.value.set(tmp.r, tmp.g, tmp.b); H.set(tmp.r ** 2.2, tmp.g ** 2.2, tmp.b ** 2.2);
    const z = [mix(mix(0.30, 0.2, night), 0.86, gloom), mix(mix(0.50, 0.24, night), 0.87, gloom), mix(mix(0.80, 0.36, night), 0.9, gloom)]; U.uZenith.value.set(H.x * z[0], H.y * z[1], H.z * z[2]); U.uCloud.value = { clear: 0.2, partly: 0.5, cloudy: 0.78, fog: 0, rain: 0.8, snow: 0.72, storm: 0.86 }[k] ?? 0.2; U.uNight.value = night;
    const day = clamp(L.sun), lit = 0.12 + 0.5 * L.hemi + 0.42 * day - 0.12 * night, moon = night * (1 - gloom), set = (u, r, g, b, m) => { const v = sq(r, g, b); u.value.copy(v).multiplyScalar(m); }; lightNow.k = lit;
    U.uSunCol.value.set(mix(1.0 * day, 0.30 * moon, night), mix(0.93 * day, 0.36 * moon, night), mix(0.78 * day, 0.46 * moon, night)); if (night > 0.5) U.uSunDir.value.set(0.86, 0.36, 0.36).normalize(); else U.uSunDir.value.copy(sunDir);
    set(U.uSilt, 133, 111, 82, lit); set(U.uDeep, 100, 86, 65, lit); set(U.uShoal, 164, 138, 102, lit); set(U.uMud, 112, 92, 66, lit * 0.8); set(U.uFoam, 240, 238, 230, lit * mix(1, 1.6, night)); set(U.uHull, 34, 52, 84, lit); const t = season.oak.leaves < 0.5 ? [98, 91, 83] : [mix(season.oak.dark[0], season.oak.light[0], 0.45), mix(season.oak.dark[1], season.oak.light[1], 0.45), mix(season.oak.dark[2], season.oak.light[2], 0.45)]; set(U.uTree, ...t, lit * 0.85);
    U.uChop.value = k === 'storm' ? 1.5 : k === 'rain' ? 1.25 : 1; U.uGlint.value = 1 - gloom * 0.8; scene.environmentIntensity = 0.05 + 0.95 * Math.min(1, L.hemi * (0.3 + 0.7 * (sky?.daylight ?? 1)));
  }
  const sunDir = V3(0.41, 0.87, 0.27);
  const api = {
    root, hull, captain: helm, get howard() { return his; }, season: season.name, triangles: { boat: hull.userData.triangles, captain: helm.triangles, ...traffic.triangles, town: places.triangles }, ms: 0, uniforms: U,
    /** How far to lower the helm camera so the eye is a standing person's height above the new deck. */
    helmDrop: 0.95,
    /** Once a frame, after the game has moved everything and placed the camera. */
    update(dt, t, boat, sky, sun, playing, view = 'chase') {
      sunDir.copy(sun.position).sub(sun.target.position).normalize(); lights(sky); U.uTime.value = t; U.uFog.value.set(scene.fog.near, scene.fog.far);
      const c = locate(playing ? boat.x : camera.position.x, playing ? boat.z : camera.position.z); s1 = clamp(c.s, 0, LEN - 1); if (Math.abs(s1 - center) > STEP) { center = s1; origin = build(s1); plant(s1); } else if (!small && Math.hypot(camera.position.x - planted.x, camera.position.z - planted.z) > 40) replant();
      const pick = (list, n) => list.filter((o) => Math.abs(o.s - s1 - 500) < 2600).sort((a, b) => Math.abs(a.s - s1 - 150) - Math.abs(b.s - s1 - 150)).slice(0, n); if (Math.abs((api.near ?? 1e9) - s1) > 60 || api.at !== origin) { api.near = s1; api.at = origin; const b = pick(bars, BARS), k = pick(dikes, DIKES); U.uBars.value.forEach((v, i) => b[i] ? v.set(b[i].s - origin, b[i].sd, b[i].len / 2, 1) : v.set(0, 0, 1, 0)); U.uDikes.value.forEach((v, i) => k[i] ? v.set(k[i].s - origin, k[i].sd, HALF - k[i].len, 1) : v.set(0, 0, 0, 0)); }
      U.uBoat.value.set(boat.x - camera.position.x, 0.05 - camera.position.y, boat.z - camera.position.z); U.uHead.value.set(Math.sin(boat.hdg), Math.cos(boat.hdg)); boatMesh.visible = playing; people(dt, t, boat, c.s, playing, view); traffic.update(camera); places.update(camera);
      { const w = traffic.nearest; if (w) { const e = locateNear(w.s); U.uTow.value.set(w.s - origin, w.lat, w.dir, 1); U.uTowAt.value.set(e.x + e.dz * w.lat - camera.position.x, 0.05 - camera.position.y, e.z - e.dx * w.lat - camera.position.z); U.uTowHead.value.set(e.dx * w.dir, e.dz * w.dir); } else U.uTow.value.w = 0; }
      const v = Math.max(0, boat.v), sn = Math.sin(boat.hdg), cs = Math.cos(boat.hdg); speed.value = v; planing.value = boat.plane; rise.value = 0.05 - boatMesh.position.y; sheet.visible = playing && v > 2.5; renderer.getDrawingBufferSize(dsz); px.value = dsz.y / (2 * Math.tan(camera.fov * Math.PI / 360));
      // the track: a new mark every 1.5 m; a jump (a tow, a new run) starts a clean one
      const x = boat.x - sn * 5.4, z = boat.z - cs * 5.4, head = trail[0], gap = head ? Math.hypot(x - head.x, z - head.z) : 1e9; if (gap > 60) trail.length = 0; if (gap > (small ? 2.6 : 1.5)) { trail.unshift({ x, z, h: boat.hdg, v, t, ...(({ s, lat, dx, dz }) => ({ s, lat, dx, dz }))(locate(x, z)) }); if (trail.length > LOGN - 1) trail.length = LOGN - 1; }
      while (trail.length && t - trail.at(-1).t > 14) trail.pop(); wake.visible = playing && trail.length > 2 && trail[0].t > t - 13; if (wake.visible) {
        wake.position.set(x, 0, z); let back = 0, px0 = x, pz0 = z; const now = { x, z, h: boat.hdg, v, t, ...locate(x, z) };
        for (let n = 0; n < LOGN; n++) { const q = n ? trail[Math.min(n - 1, trail.length - 1)] : now; if (n <= trail.length) back += Math.hypot(q.x - px0, q.z - pz0); px0 = q.x; pz0 = q.z; const w = Math.min(26, 2.0 + back * 0.17), k = smooth(0, Math.min(16, trail.length * 0.75), trail.length - n) * smooth(1.5, 9, q.v) * smooth(14, 8, t - q.t) * smooth(LOGN, LOGN * 0.7, n), hx = Math.sin(q.h), hz = Math.cos(q.h), sh = shoreline(q.s, 1, towns), sr = shoreline(q.s, -1, towns);
          for (let j = 0; j < ACROSS; j++) { const o = n * ACROSS + j, u = (j / (ACROSS - 1) * 2 - 1) * w, X = hz * u, Z = -hx * u, L = q.lat + X * q.dz - Z * q.dx; wp.set([q.x + X - x, 0.075, q.z + Z - z], o * 3); wr.set([L, q.s + X * q.dx + Z * q.dz - origin, sh, sr], o * 4); wf.set([q.dx, q.dz], o * 2); wh.set([hx, hz], o * 2); ww.set([u, back, w, Math.abs(L) > (L > 0 ? sh : sr) - 1 ? 0 : k], o * 4); } }
        for (const a of Object.values(wakeG.attributes)) a.needsUpdate = true; }
      // drops, by the hash and not by the game's random numbers
      if (playing && v > 9) { owed += dt * (small ? 40 : 150) * clamp((v - 7) / 20); if (Math.hypot(drops.position.x - boat.x, drops.position.z - boat.z) > 500) { drops.position.set(boat.x, 0, boat.z); dv.fill(-99); } while (owed >= 1) { owed--; const i = drop++ % DROPS, r = (k) => hash(++count, k), sd = r(1) < 0.5 ? -1 : 1, prop = r(2) < 0.3, lx = prop ? sd * 0.46 + (r(3) - 0.5) * 0.5 : sd * (1.5 + r(3) * 0.5), lz = prop ? -7 : 2.2 - r(4) * 5, ox = prop ? (r(5) - 0.5) * 2 : sd * (1.5 + r(5) * 3.4), oz = v * (prop ? 0.45 : 0.72), oy = prop ? 1.6 + r(6) * 2.2 : 1.2 + r(6) * 2.1; dp.set([boat.x + cs * lx + sn * lz - drops.position.x, 0.25, boat.z - sn * lx + cs * lz - drops.position.z], i * 3); dv.set([cs * ox + sn * oz, oy, -sn * ox + cs * oz, t], i * 4); } dropG.attributes.position.needsUpdate = dropG.attributes.fly.needsUpdate = true; } drops.visible = playing && t - (dv[((drop - 1 + DROPS) % DROPS) * 4 + 3] || -99) < 1;
    },
  };
  api.ms = Math.round(performance.now() - t0);
  createHoward({ THREE, floor: HULL.sole, wheel: theirs.userData.wheel, scale: theirs.scale.x }).then((h) => { theirs.add(h.mesh); his = h; api.triangles.howard = h.triangles; }).catch((e) => console.warn('Howard stays off his boat:', e?.message || e)); // after the look is up: nothing waits for it
  return api;
}
