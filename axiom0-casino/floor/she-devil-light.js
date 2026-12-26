/* SHE DEVIL — street light at night.
 *
 * Every lamp on the street lights the road, the sidewalks, the walls and its neighbours' posts, however far ahead it stands.
 * No lights are added: the lamps stand at even steps, so one 28 m stretch of lamplight is worked out once per mission into two
 * tiny maps, and every surface looks up its own place along (s) and across (d) the street. Four real lights follow you for people and vehicles.
 * People and vehicles near you block that light, so each lamp throws its own shadow of them. Your car, truck or motorcycle
 * lights the road ahead.
 *
 * By day the walls get light from the sky above and the street below, and the glass shows some sky (she-devil-sky.js says how much).
 * Snow on the road and sidewalks is drawn here too, because only this file knows where the wheels and feet go. kc-ground.js does the rest.
 *
 * Looks only: reads the game's numbers, never writes them, never calls Math.random. */
import * as THREE from './three.module.js';

const FIRST = 10, STEP = 28, HIGH = 7.1; // where buildMission() stands the lamps
const BEAM = { car: [0.62, 2.1, 0.7], truck: [0.72, 2.7, 1.0], bike: [0.1, 0.9, 0.95] }; // half the space between the headlights, how far in front, height
const SIZE = { car: [1.0, 2.3, 1.35], truck: [1.08, 2.8, 1.8], bike: [0.36, 1.05, 1.5], foot: [0.27, 0.27, 1.75], fight: [0.3, 0.3, 1.85], vehicle: [1.0, 2.5, 1.6] }; // half width, half length, height

/** How far the street lamps and windows are on, 0 to 1: they start just before sunset, are half up as the sun goes and full about 15 minutes later. Dawn runs the same way back. */
export const lampLevel = (daylight) => { const t = Math.min(1, Math.max(0, (0.55 - daylight) / 0.25)); return t * t * (3 - 2 * t); };

const REACH = 1.5 * STEP, ACROSS = 24, TALL = 32; // a lamp's reach along the street; how far across and how far up the two maps go
const FRONT = 4.2; // the walls stand this far behind the lamps

const PLACE = {
  path: ' vStreet = aPath.xy; vAlong = aPath.zw; vStreetY = position.y;',
  // an instanced block: local z runs along the street, local x towards the street on its right-hand side
  wall: ' { vec3 q = mat3(instanceMatrix) * position; vStreet = vec2(aPath.x + dot(q.xz, aPath.zw), aPath.y + dot(q.xz, vec2(-aPath.w, aPath.z))); vStreetY = q.y + instanceMatrix[3].y; vFace = vec2(normal.x * sign(aPath.y), normal.z); }',
};
const COMMON = 'varying vec2 vStreet; varying float vStreetY; varying vec3 vStreetW;';
const DAY = { wall: `
// By day. Low on a wall there is less sky and more light off the street; between two buildings there is less of both.
if (uDay > 0.) { float open = 1. / (1. + .13 * clamp(abs(vStreet.y) - uStreet.x - ${FRONT.toFixed(1)}, 0., 7.)) * (1. - .35 * max(-vFace.x, 0.)), up = clamp(vStreetY / 14., 0., 1.); irradiance = mix(irradiance, irradiance * mix(.78, 1.12, up) * open + uBounce * open / (1. + vStreetY * .11), uDay); }`,
  // The glass is the only blue thing painted on the sheet.
  glass: 'if (uDay > 0.) { float glass = uDay * smoothstep(.98, .72, diffuseColor.r / max(diffuseColor.b, .001)) * max(vFace.x, abs(vFace.y)); outgoingLight = mix(outgoingLight, uSky, glass * (.1 + .5 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.))); }' };
/* Snow on the road and sidewalks. The ploughs keep the lanes thin, wheels wear two tracks in each, feet wear a path down the middle of
 * the sidewalk, and it lies deep where the plough left it, along the kerb. snowK: how white. snowWet: how wet the bare part is. */
const SNOW = `uniform float snowCover; uniform sampler2D uGrit; float snowK = 0., snowTone = 1., snowWet = 0.;
void streetSnow() {
  float half_ = uStreet.x - .8, a = abs(vStreet.y); vec2 at = vStreetW.xz; vec4 big = texture2D(uGrit, at * .021), fine = texture2D(uGrit, at * .17); vec4 along = texture2D(uGrit, vec2(vStreet.x * .012, vStreet.y * .11));
  float rag = (big.g - .5) * .5 + (along.g - .5) * .7 + (fine.b - .5) * .35;
  if (a < half_) { // the road
    float wide = step(7., half_), lane = wide > 0. ? (a < half_ * .5 ? a - half_ * .26 : a - half_ * .72) : a - half_ * .36, wheel = 1. - smoothstep(.24, .62, abs(abs(lane) - .78) + rag * .55), bank = smoothstep(half_ - 1.5, half_ - .5, a + rag * .9);
    snowK = mix(mix(.8, .16, wheel) * smoothstep(.12, .5, big.r * .5 + fine.g * .5 + .12), 1., bank); snowTone = mix(mix(.62, .8, fine.g), .98, bank); snowWet = (1. - snowK) * .9;
  } else { float walked = 1. - smoothstep(.45, 1.25, abs(a - half_ - 2.1) + rag * .9); snowK = mix(1., .3 + .55 * fine.g, walked); snowTone = mix(1., .82, walked); snowWet = (1. - snowK) * .6; }
  snowK *= smoothstep(0., .35, snowCover - (1. - snowK) * .12) * min(1., .35 + snowCover); snowWet *= min(1., snowCover * 2.); snowTone *= .92 + .16 * fine.r;
}
`;
/* Rain on the road. Water darkens it, lies in the low spots and mirrors the sky at a shallow angle; each lamp ahead of your eye draws its own long streak. */
const WET = (low) => `uniform float uWet; uniform vec3 uGloss;
vec3 streetWet(vec3 c) {
  vec3 v = normalize(cameraPosition - vStreetW); vec2 at = vStreetW.xz; vec4 fine = texture2D(uGrit, at * .23), big = texture2D(uGrit, at * .031); float g = 1. - max(v.y, 0.), road = step(abs(vStreet.y), uStreet.x - .8);
  float pool = smoothstep(.5, .57, big.r * .66 + big.g * .22 + fine.r * .12) * mix(.45, 1., road), f = g * g * g * g * g, hard = mix(70., 420., pool);
  vec3 n = normalize(vec3((fine.rb - .5) * mix(.12, .03, pool), 1.).xzy); c = c * mix(1., mix(.72, .5, pool), uWet) + uGloss * uWet * min(.6, .02 + f) * mix(.3, 1., pool);
  if (uLamp.r > 0.${low ? ' && road > 0.' : ''}) { float ahead = dot(-v.xz, vAlong) < 0. ? -1. : 1., at_ = (vStreet.x - ${FIRST.toFixed(1)}) / ${STEP.toFixed(1)}, near = floor(at_) + max(ahead, 0.), come = ahead > 0. ? fract(at_) : 1. - fract(at_), sum = 0.; // come: the farthest pair fades in, or a line shows across the road
    for (int k = 0; k < ${low ? 4 : 6}; k++) { float s = ${FIRST.toFixed(1)} + (near + ahead * float(k / 2)) * ${STEP.toFixed(1)}, ds = s - vStreet.x, dd = (k == 0 || k == 2 || k == 4 ? 1. : -1.) * uStreet.x - vStreet.y; if (s < 0. || s > uStreet.y) continue;
      vec3 l = vec3(vAlong.x * ds - vAlong.y * dd, ${HIGH.toFixed(1)}, vAlong.y * ds + vAlong.x * dd); float r2 = dot(l, l); l /= sqrt(r2);
      vec3 h = l + v; float up = dot(n, h), hh = dot(h, h); if (up * up < .865 * hh) continue; hh = 1. / sqrt(hh); h *= hh; up *= hh; float e = 1. - max(dot(v, h), 0.), e2 = e * e; sum += (k < ${low ? 2 : 4} ? 1. : come) * pow(up, hard) * (.04 + .96 * e2 * e2 * e) * (hard + 8.) / (1. + r2 * .004); }
    c += uLamp / 230. * min(sum * .05 * uWet, 1.1); }
  return c;
}
`;
const PARS = { wall: `${COMMON} varying vec2 vFace; uniform sampler2D uWall; uniform float uDay; uniform vec3 uLamp, uBounce, uSky; uniform vec2 uStreet;
// Facing the street, or facing up or down it. Farther back between two buildings less light gets in.
float streetLight() { vec3 e = texture2D(uWall, vec2((vStreet.x - ${FIRST.toFixed(1)}) / ${STEP.toFixed(1)} + .5, vStreetY / ${TALL.toFixed(1)})).rgb; return max(vFace.x, 0.) * e.r + (max(vFace.y, 0.) * e.g + max(-vFace.y, 0.) * e.b) / (1. + .15 * max(0., abs(vStreet.y) - uStreet.x - ${FRONT.toFixed(1)})); }
` };
PARS.path = (bodies) => `${COMMON} varying vec2 vAlong; uniform sampler2D uRoad; uniform vec3 uLamp; uniform float uNight, uPaint; uniform vec2 uStreet; uniform vec4 uBody[${bodies}]; uniform vec4 uTurn[${bodies}]; uniform vec4 uBeam, uBeamDir;
float streetUnder = 1.; // the dim patch right under a body, where the sky cannot reach
// What the lamps give here, less what the people and vehicles near you keep off: each is an upright shape, and the ray to a lamp either clears it or does not.
float streetLight() {
  float e = texture2D(uRoad, vec2((vStreet.x - ${FIRST.toFixed(1)}) / ${STEP.toFixed(1)} + .5, abs(vStreet.y) / ${ACROSS.toFixed(1)})).r, kept = 1.;
  for (int i = 0; i < ${bodies}; i++) { vec4 b = uBody[i], c = uTurn[i]; vec2 q = b.xy - vStreetW.xz; float far = dot(q, q); if (b.w <= 0. || far > 100.) continue;
    vec2 p = vec2(dot(q, vec2(c.y, -c.x)), dot(q, c.xy)) / b.zw; streetUnder *= 1. - .7 * uNight * (1. - smoothstep(.55, 1.35, length(p * b.zw / (b.zw + .25))));
    float near = floor((vStreet.x - ${FIRST.toFixed(1)}) / ${STEP.toFixed(1)}), all = 1e-4, off = 0.;
    for (int k = 0; k < 4; k++) { // the pair behind this spot and the pair ahead
      float at = ${FIRST.toFixed(1)} + (near + float(k / 2)) * ${STEP.toFixed(1)}, ds = at - vStreet.x, dd = (k == 0 || k == 2 ? 1. : -1.) * uStreet.x - vStreet.y, r2 = ds * ds + dd * dd + ${(HIGH * HIGH).toFixed(2)}, g = 1. / (r2 * sqrt(r2));
      vec2 way = vec2(vAlong.x * ds - vAlong.y * dd, vAlong.y * ds + vAlong.x * dd);
      vec2 r = vec2(dot(way, vec2(c.y, -c.x)), dot(way, c.xy)) / b.zw; float t = clamp(dot(p, r) / max(dot(r, r), 1e-4), 0., 1.), h = c.z + .05 - vStreetY - ${HIGH.toFixed(1)} * t, wide = .22 + t * 1.6;
      all += g; off += g * (1. - smoothstep(1. - wide * .5, 1. + wide, length(p - r * t))) * smoothstep(-.12, .3 + t, h); }
    kept *= 1. - off / all * c.w * (1. - smoothstep(49., 100., far)); }
  return e * kept;
}
// Low beams: two soft-edged cones laid along the road, brightest a few metres out.
float streetBeam() {
  if (uBeam.w <= 0.) return 0.; vec2 q = vStreetW.xz - uBeam.xy; float f = dot(q, uBeamDir.xy), l = dot(q, vec2(uBeamDir.y, -uBeamDir.x)); if (f < .1 || f > 60. || abs(l) > 4. + f) return 0.;
  vec2 a = (l + vec2(1., -1.) * uBeamDir.z) / (f + 1.5); a *= a; vec2 e = exp(-a * 13.) + .22 * exp(-a * 2.2);
  return uBeam.w * (e.x + e.y) * smoothstep(.1, 5., f) * (1. - smoothstep(24., 60., f)) / (1. + f * f * .003);
}
`;

/** One 28 m stretch of lamplight, worked out once per mission. The road map runs along and across; the wall map along and up, for walls that face the street, the way back and the way on. */
function lampMaps(half) {
  const make = (w, h, at) => { const a = new Uint16Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) at((i + .5) / w - .5, (j + .5) / h).forEach((v, k) => { a[(j * w + i) * 4 + k] = THREE.DataUtils.toHalfFloat(v); });
    const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  // One lamp: straight line, falls off with the square of the distance, more light down than out, and ends softly at its reach.
  const sum = (s, d, y, face) => { const e = [0, 0, 0, 1]; for (let k = -2; k <= 2; k++) for (const side of [1, -1]) { const ds = k * STEP - s, dd = side * half - d, up = HIGH - y, w = 1 - (ds / REACH) ** 2; if (w <= 0) continue; const r2 = Math.max(.5, ds * ds + dd * dd + up * up), r = Math.sqrt(r2), x = Math.min(1, Math.max(0, (up / r - .15) / .8)), c = w * w / r2 / r * (.62 + .58 * x * x * (3 - 2 * x)); face(e, c, ds, dd, up); } return e; };
  return { road: make(64, 48, (u, v) => sum(u * STEP, v * ACROSS, 0, (e, c, ds, dd, up) => { e[0] += c * up; })),
    wall: make(64, 48, (u, v) => sum(u * STEP, half + FRONT, v * TALL, (e, c, ds, dd) => { e[0] += c * Math.max(0, -dd); e[1] += c * Math.max(0, ds); e[2] += c * Math.max(0, -ds); })) };
}

/** street: { half, length } comes with each mission. low: the phone tier, which follows fewer bodies. */
export function createStreetLight({ scene, hemi, low = false }) {
  const N = low ? 2 : 4, V4 = () => Array.from({ length: N }, () => new THREE.Vector4());
  const u = { uLamp: { value: new THREE.Color(0) }, uStreet: { value: new THREE.Vector2(9, 0) }, uBody: { value: V4() }, uTurn: { value: V4() }, uBeam: { value: new THREE.Vector4() }, uBeamDir: { value: new THREE.Vector4(0, 1, 0, 0) }, uDay: { value: 0 }, uNight: { value: 0 }, uPaint: { value: 1 }, uBounce: { value: new THREE.Color(0) }, uSky: { value: new THREE.Color(0) }, uWet: { value: 0 }, uGloss: { value: new THREE.Color(0) }, snowCover: { value: 0 }, uGrit: { value: null }, uRoad: { value: null }, uWall: { value: null } };
  // First in the scene, so they are the first four in every shader's list and the street's own surfaces can leave them out.
  const WARM = 0xffc88f, PALE = new THREE.Color(1, 0.94, 0.88);
  const pool = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(WARM, 0, 40, 2); scene.add(l); return l; });
  const day = { sky: hemi.color.clone(), ground: hemi.groundColor.clone() }, chunk = THREE.ShaderChunk.lights_fragment_begin, mark = 'pointLight = pointLights[ i ];';
  let made = 0, night = 0, on = false, halo = null; const seen = new THREE.Vector3();

  /** gain: how much more a dark surface gives back than its flat colour (snow lying on it does not get this).
   *  kind: 'path' for ribbons (each corner carries its place), 'wall' for instanced blocks. */
  function wear(m, kind, { flat = false, gain = 1 } = {}) {
    const wall = kind === 'wall', beam = wall ? '' : ' + vec3(1., .93, .8) * streetBeam()';
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = `attribute vec4 aPath; ${COMMON} varying vec2 ${wall ? 'vFace' : 'vAlong'};\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n${PLACE[kind]}\n { vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vStreetW = (modelMatrix * q).xyz; }`);
      s.fragmentShader = (wall ? PARS.wall : PARS.path(N) + SNOW + (flat ? '' : WET(low))) + s.fragmentShader;
      if (!wall) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nif (snowCover > 0.) { streetSnow(); diffuseColor.rgb = mix(diffuseColor.rgb * mix(1., .6, snowWet), vec3(.80, .83, .88) * snowTone, snowK${flat ? ' * .94' : ''}); }`);
      if (flat) { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if (uLamp.r > 0.) { vec3 e = vec3(.035, .04, .06) * uNight + uLamp * streetLight(); outgoingLight *= min(mix(e, vec3(dot(e, vec3(.4, .45, .15))), .7) * .42 * streetUnder + streetBeam() * .2 + uPaint * (1. - uNight), vec3(1.1)); } else outgoingLight *= uPaint;\n#include <opaque_fragment>'); return; }
      if (!chunk.includes(mark)) return; // a different three.js: keep the plain look
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', chunk.replace(mark, `#if UNROLLED_LOOP_INDEX > 3\n${mark}`).replace(/(\bRE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)(\s*\}\s*#pragma unroll_loop_end)/, '$1\n#endif$2')
        + `${wall ? DAY.wall : ''}\nif (uLamp.r > 0.) reflectedLight.directDiffuse += material.diffuseColor * (${gain > 1 ? `mix(${gain.toFixed(2)}, 1., smoothstep(.08, .4, material.diffuseColor.g))` : gain.toFixed(2)}) * (${wall ? 'uLamp' : 'mix(uLamp, vec3(1., .94, .86) * uLamp.r * .42, min(1., snowK + snowWet * 1.5))'} * (RECIPROCAL_PI * streetLight())${beam});`);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', wall ? `${DAY.glass}\n#include <opaque_fragment>` : `outgoingLight *= streetUnder; if (uWet > 0.) outgoingLight = streetWet(outgoingLight);
if (uLamp.r > 0. && snowK > 0.) { outgoingLight += uNight * snowK * vec3(.012, .017, .03) * streetUnder; float l = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (l > .2) outgoingLight *= mix(1., (.2 + .22 * (1. - exp((.2 - l) / .5))) / l, uNight * min(1., snowK + snowWet * 1.5)); } // white snow under a lamp would burn out
#include <opaque_fragment>`);
      if (!wall) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .45, snowWet), .95, snowK);');
    };
    m.customProgramCacheKey = () => `street-${kind}-${flat ? 'flat' : gain}-${N}`; return m;
  }

  /** A soft glow round every lamp head: one draw for the whole street. */
  function glow(g, lamps) {
    const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap((p) => [p.x, HIGH, p.z])), 3)); geo.instanceCount = lamps.length;
    halo ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { on: { value: 0 }, far: { value: 900 }, size: { value: 1.7 } },
      vertexShader: 'attribute vec3 at; uniform float size; varying vec2 q; varying float d; void main() { q = position.xy; vec4 p = viewMatrix * vec4(at, 1.); d = -p.z; p.xy += q * size * (1. + d * .006); p.z += .6; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float far, on; varying vec2 q; varying float d; void main() { float r = length(q); if (r > 1.) discard; float k = pow(1. - r, 2.6) * .2 + pow(1. - r, 8.) * .4; gl_FragColor = vec4(vec3(1., .62, .3) * on * k * exp(-d / far * 2.) * smoothstep(1.5, 6., d), 1.);\n#include <colorspace_fragment>\n }' });
    const m = new THREE.Mesh(geo, halo); m.name = 'sd-lamp-glow'; m.frustumCulled = false; m.renderOrder = 3; m.visible = night > 0; g.add(m); api.halo = m;
  }

  const api = { wear, glow, pool, uniforms: u, halo: null,
    street(half, length, lit) { if (made !== half) { made = half; u.uRoad.value?.dispose(); u.uWall.value?.dispose(); const maps = lampMaps(half + 0.8); u.uRoad.value = maps.road; u.uWall.value = maps.wall; } u.uStreet.value.set(half + 0.8, length - 1e-3); on = lit; api.halo = null; api.dusk(night, null); },
    /** How far night has come, 0 to 1 (lampLevel), and the sky's own fill: a city sky is never black, and lit pavement sends warm light back up. */
    dusk(level, look) {
      night = u.uNight.value = +level; u.uLamp.value.setHex(night && on ? 0xffc88f : 0).multiplyScalar(230 * night); if (api.halo) api.halo.visible = night > 0 && on; if (halo) halo.uniforms.on.value = night;
      hemi.color.copy(day.sky); hemi.groundColor.copy(day.ground);
      if (night) { hemi.color.setHex(0xaab4e6); hemi.groundColor.setHex(0x6b5340); if (look) hemi.intensity = look.hemi * 2.1; }
      if (halo && look) halo.uniforms.far.value = Math.min(900, look.fogFar);
    },
    /** you: { s, obj, mode }. others: [[object, size name], …] nearest first. lights the road ahead when you drive. */
    update(you, others, pose) {
      if (!night || !on || !you.obj) { for (const l of pool) l.intensity = 0; u.uBeam.value.w = 0; return; }
      const n = Math.floor((you.s - FIRST) / STEP); // the pair behind you and the pair ahead, each fading out before it changes over
      const white = Math.min(1, u.snowCover.value * 2); // on snow the lamps' light comes back paler
      pool.forEach((l, j) => { const k = n + (j >> 1), s = FIRST + k * STEP; if (k < 0 || s >= u.uStreet.value.y) { l.intensity = 0; return; } const w = 1 - ((s - you.s) / STEP) ** 2; pose(s, (j & 1 ? -1 : 1) * u.uStreet.value.x, l.position); l.position.y = HIGH - 0.3; l.intensity = 230 * night * w * w * (1 - 0.4 * white); l.color.setHex(WARM).lerp(PALE, 0.8 * white); });
      for (let i = 0; i < N; i++) { const b = u.uBody.value[i], c = u.uTurn.value[i], o = i ? others[i - 1] : [you.obj, you.mode]; if (!o || !SIZE[o[1]]) { b.w = 0; continue; }
        const [w, l, h] = SIZE[o[1]], e = o[0].matrixWorld.elements; o[0].getWorldPosition(seen); const f = Math.hypot(e[8], e[10]) || 1; b.set(seen.x, seen.z, w, l); c.set(e[8] / f, e[10] / f, seen.y + h, 0.92); }
      const B = BEAM[you.mode], c = u.uTurn.value[0]; if (B) { const p = you.obj.position; u.uBeam.value.set(p.x + c.x * B[1], p.z + c.y * B[1], B[2], 2.6 * night); u.uBeamDir.value.set(c.x, c.y, B[0], 0); } else u.uBeam.value.w = 0;
    } };
  return api;
}
