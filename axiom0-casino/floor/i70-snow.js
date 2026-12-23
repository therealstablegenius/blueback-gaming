/**
 * I-70 SNOW — what lies on the ground, roofs and limbs while it is snowing in Kansas City (kc-sky.js, real weather).
 * Looks only: nothing here touches grip, speed or the drive. It reads the weather and changes how the scene's own materials are
 * shaded. The flakes and the ploughed banks are in i70-snowfall.js. Until the first snow report no material is touched,
 * which is why a clear, cold day costs nothing and looks exactly as it did. After it, the snowy shaders are compiled off to the side,
 * one at a time, while the old look stays up; only then do the materials change.
 * Test hook: i70.html?wx=snow.
 */
export const LANES = Object.freeze({ inner: 6.5, yellow: 7.5, dash: 11.2, white: 14.9, outer: 17.5, track: 0.82, fade: 45 });

/** How deep it lies, 0 to 1. Snow already falling when you arrive has been falling a while; a change during a drive takes `fade` seconds. */
export function nextCover(cover, kind, dt, driving) {
  const to = kind === 'snow' ? 1 : 0; if (!driving) return to;
  const step = Math.max(0, dt) / LANES.fade; return to > cover ? Math.min(to, cover + step) : Math.max(to, cover - step);
}

const VARY = 'varying vec3 vSnowW; varying vec3 vSnowN;\n';
const VERTEX = `
#include <project_vertex>
{ vec4 q = vec4(transformed, 1.); vec3 e = normal;
#ifdef USE_INSTANCING
 q = instanceMatrix * q; e = mat3(instanceMatrix) * e;
#endif
 vSnowW = (modelMatrix * q).xyz; vSnowN = normalize(mat3(modelMatrix) * e); }`;
const NOISE = `uniform float snowCover;
float snH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float snN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(snH(i), snH(i+vec2(1,0)), f.x), mix(snH(i+vec2(0,1)), snH(i+vec2(1,1)), f.x), f.y); }
// high = how much of the thing stands proud of the snow: 0 goes under first, past 1.1 never does
float snLay(float high){ return snowCover * smoothstep(high - .16, high + .16, snowCover * 1.1); }
`;
const SNOW = 'vec3(.78, .81, .86)';
/* Each look sets snowK (how white this point is), and may set snowWet (0 to 1). */
const LOOK = {
  field: `{ vec2 w = vSnowW.xz; float far = smoothstep(.05, .4, length(fwidth(w))), wide = snN(w / 46.) * .6 + snN(w / 11.) * .4;
   float straw = mix(snN(w * vec2(2.6, 3.4)) * .6 + snN(w * 9.) * .4, .5, far);
   snowK = snLay(.18 + wide * .55 + straw * .62) * mix(.93, 1., wide); snowTone = mix(.86, 1.05, snN(w / 23. + 7.) * .6 + snN(w / 2.3) * .4 * (1. - far) + .2 * far); }`,
  road: (at) => `{ vec2 r = ${at}; float d = abs(r.x), far = smoothstep(.06, .5, fwidth(d)), ragged = snN(vec2(d * 1.7, r.y * .09)) - .5;
   float grit = mix(snN(r * vec2(15., 6.)) * .6 + snN(r * vec2(37., 21.)) * .4, .5, far), clods = mix(snN(r * vec2(4.2, 1.3)), .5, far * .8) + (grit - .5) * .7;
   float lane = abs(abs(d - 11.2) - 1.85), wheel = 1. - smoothstep(.36, .62, abs(lane - ${LANES.track}) + ragged * .2 + (grit - .5) * .2), line = smoothstep(.12, .34, abs(d - 11.2)); // the lane line stays readable
   float edge = max(smoothstep(15.1, 16.1, d + ragged * 1.3 + (grit - .5) * .7), 1. - smoothstep(6.8, 7.3, d + ragged * .6 + (grit - .5) * .4));
   float slush = (1. - wheel) * line * smoothstep(.62, .9, clods + ragged * .55) * .62;
   snowK = snowCover * max(edge * mix(.72, .97, smoothstep(.2, .55, grit)), slush); snowTone = mix(.72, .98, edge) * (.86 + .24 * grit); snowWet = snowCover * (1. - edge) * mix(.5, 1., wheel);
   salt = snowCover * (1. - edge) * line * (1. - wheel * .8) * smoothstep(.4, .8, snN(vec2(d * 5.2, r.y * .045)) * .62 + grit * .38); }`,
  // Banks: clods the blade threw up, lit from one side, and road dirt that thins out towards the field. vColor: how clean
  bank: `{ vec2 w = vSnowW.xz; float px = length(fwidth(w)), near = 1. - smoothstep(.05, .3, px), mid = 1. - smoothstep(.3, 1.2, px), a = snN(w * 1.9), b = snN(w * 5.3), c = snN(w * 14.);
   float relief = ((a - snN(w * 1.9 + .35)) * .5 * mid + (b - snN(w * 5.3 + .4)) * .42 * near + (c - snN(w * 14. + .5)) * .2 * near), dirt = 1. - smoothstep(.42, .86, vColor.r + (a - .5) * .3 * mid + (b - .5) * .4 * near + (c - .5) * .3 * near);
   snowK = 1.; snowTone = mix(1.02, .5, dirt) * (1. + relief); }`,
  // Vehicles: it stays on roofs, bonnets and trailers, thinner where the wind takes it, and the flanks pick up road salt. In the vehicle's own space, or it would swim
  vehicle: `{ vec3 w = vSnowL; float n = snN(w.xz * 2.1 + 3.) * .6 + snN(w.xz * 7.) * .4, top = smoothstep(.86, .97, vSnowN.y) * smoothstep(.66, .74, w.y);
   snowK = top * snLay(.24 + n * .5) * .94; snowTone = mix(.88, 1.02, n); salt = snowCover * .8 * (1. - smoothstep(.25, 1.05, w.y + (n - .5) * .4)) * (1. - top); }`,
  // Sign faces: a ragged cap along the top edge, above the lettering
  sign: `{ float x = vSnowW.x + vSnowW.z, n = snN(vec2(x * 1.3, 2.)) * .6 + snN(vec2(x * 5., 9.)) * .4; snowK = snowCover * smoothstep(0., .008, vMapUv.y - .966 + n * .042); snowTone = 1.; }`,
  // Sign steel: whatever faces up, and the top of the crossbeam as seen from the road
  post: `{ float n = snN(vSnowW.xz * 2.7); snowK = snowCover * max(smoothstep(.5, .8, vSnowN.y), smoothstep(-.02, .02, vSnowW.y - 8.92 + n * .1)); }`,
  // Guardrail: a cap along the top edge (0.787 m) and the upper lip of each fold
  rail: `{ float n = snN(vSnowW.xz * 1.9) * .6 + snN(vSnowW.xz * 8.) * .4; snowK = snowCover * max(smoothstep(.1 + n * .25, .35 + n * .25, vSnowN.y), smoothstep(0., .02, vSnowW.y - .755 + n * .06)); snowTone = mix(.9, 1.03, n); }`,
  roof: `{ vec2 w = vSnowW.xz; vec3 c = diffuseColor.rgb; float up = smoothstep(.42, .74, vSnowN.y), n = snN(w / 3.1) * .55 + snN(w * 1.7) * .45;
   float walked = step(vSnowW.y, .4) * (1. - smoothstep(.012, .07, abs(c.r - c.b))); // paving is ploughed, grass is not
   snowK = up * snLay(.1 + n * .62) * mix(1., .1 + .5 * smoothstep(.5, .85, n), walked); snowTone = mix(.9, 1.04, n); snowWet = snowCover * walked * (1. - snowK) * .8; }`,
  // the rest of Kansas City (kc-ground.js): even cover on yards, roofs and open ground; ploughed and wet where it's paved
  city: (paved) => `{ vec2 w = vSnowW.xz; vec3 c = diffuseColor.rgb; float up = smoothstep(.42, .74, vSnowN.y), hi = max(c.r, max(c.g, c.b)), far = smoothstep(.05, .4, length(fwidth(w)));
   float n = snN(w / 7.) * .5 + snN(w / 1.9) * .3 + mix(snN(w * 2.1), .5, far) * .2, plough = ${paved ?? 'step(vSnowW.y, .4) * (1. - smoothstep(.1, .22, (hi - min(c.r, min(c.g, c.b))) / max(hi, .02)))'};
   snowK = up * snLay(.02 + n * .5) * mix(1., .05 + .5 * smoothstep(.52, .85, n) * (1. - far * .7), plough); snowTone = mix(.9, 1.03, n); snowWet = snowCover * plough * (1. - snowK) * .8; }`,
  tree: `{ vec2 u = vMapUv; vec3 c = texture2D(map, u).rgb; float l = dot(c, vec3(.3, .6, .1)), n = snN(vSnowW.xz * 2.3 + vSnowW.y * 1.9), k;
   if (u.y > .5 && u.x < .75) k = .26 + .62 * clamp((texture2D(map, u).a - texture2D(map, u + vec2(0., .0048)).a) * 1.6, 0., 1.); // the top edge of every painted limb
   else if (u.y > .5) k = smoothstep(.035, .13, l) * (.35 + .55 * n); // cedars hold it on the boughs that catch the light
   else if (u.x < .375) k = .2 + .4 * n;
   else if (u.x < .75) k = smoothstep(.03, .12, l) * (.35 + .6 * n) * smoothstep(-.1, .5, vSnowN.y);
   else k = .85 * smoothstep(.3, .62, vSnowN.y + (n - .5) * .3);
   snowK = snowCover * k; }`,
};
const AT = { ribbon: 'vec2(mix(6.5, 17.5, vMapUv.x), vMapUv.y * 24.)', kit: 'vKitR' };

/** The GLSL for one kind of surface. kind: field, road, ribbon, paint, bank, roof, rail, post, sign, vehicle or tree; for the city, city (works out what's paved by colour), open or paved. */
export function snowShader(kind, s, cover, night) {
  const road = kind === 'road' || kind === 'ribbon' || kind === 'paint', kit = kind === 'road' || kind === 'paint', look = road ? LOOK.road(kit ? AT.kit : AT.ribbon) : kind === 'city' ? LOOK.city() : kind === 'open' ? LOOK.city('0.') : kind === 'paved' ? LOOK.city('step(.5, vSnowN.y)') : LOOK[kind], put = (text, at, more) => { if (!text.includes(at)) throw new Error('snow: no ' + at); return text.replace(at, more); };
  s.uniforms.snowCover = cover;
  const own = kind === 'vehicle'; s.vertexShader = VARY + (own ? 'varying vec3 vSnowL;\n' : '') + (kit ? 'attribute vec2 kitR; varying vec2 vKitR;\n' : '') + put(s.vertexShader, '#include <project_vertex>', VERTEX + (kit ? '\n vKitR = kitR;' : '') + (own ? '\n vSnowL = position;' : ''));
  let f = put(s.fragmentShader, '#include <color_fragment>', `#include <color_fragment>\nfloat snowK = 0., snowTone = 1., snowWet = 0., salt = 0.;\n${look}\n${kind === 'paint' ? 'snowK *= .5; salt *= .5;\n' : ''}diffuseColor.rgb = mix(mix(diffuseColor.rgb * mix(1., ${kind === 'ribbon' ? '.72' : '.55'}, snowWet), vec3(.36, .37, .38), salt * .36), ${SNOW} * snowTone, snowK);`);
  if (f.includes('#include <roughnessmap_fragment>')) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .3, snowWet), .95, snowK);');
  if (!['city', 'open', 'paved'].includes(kind)) f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - snowK;'); // or snow on steel would come out as dark as the steel
  if (kind !== 'tree') f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, snowK * .75));');
  f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (kind === 'tree' ? 'totalEmissiveRadiance = mix(totalEmissiveRadiance, emissive * .5, snowK);' : 'totalEmissiveRadiance *= 1. - snowK;'));
  // White snow under the car's own headlamps would burn out to a flat patch.
  if (night) f = put(f, '#include <opaque_fragment>', '{ float l = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (l > .16) outgoingLight *= mix(1., (.16 + .2 * (1. - exp(-(l - .16) / .7))) / l, snowK); }\n#include <opaque_fragment>');
  s.fragmentShader = VARY + (own ? 'varying vec3 vSnowL;\n' : '') + (kit ? 'varying vec2 vKitR;\n' : '') + NOISE + f;
}

/* One stand-in per shader: what a mesh would be drawn with once dressed. It only borrows from the real mesh and material, so nothing on screen changes
 * (and three.js draws no random number, as it does for every material made). */
const sort = (kind, m, o) => [kind, m.type, m.customProgramCacheKey(), !!m.map, !!m.emissiveMap, !!m.normalMap, !!m.roughnessMap, !!m.metalnessMap, !!m.envMap, m.side, m.alphaTest, m.transparent, m.vertexColors, !!o.isInstancedMesh, !!o.instanceColor].join();

/** For i70.js. surfaces: { kind: [materials] } of the plain look; dress(more) adds the road kit's. sky: what an overcast needs to turn grey.
 *  beams: the colour of the headlight patches (i70-light.js). They multiply what they lie on, for dark tarmac; on white snow they would burn out.
 *  view: { renderer, scene, camera } compiles ahead; without it the change is immediate. flakes, banks: i70-snowfall.js. */
export function createSnow({ THREE, NIGHT, surfaces, beams = null, sky: { colour, sun, fill }, onChange = () => {}, view = null, flakes = null, banks = null }) {
  const cover = { value: 0 }, sets = [banks ? { ...surfaces, bank: [banks.material] } : surfaces], done = new WeakSet(), C = (h) => new THREE.Color(h); let active = false, warming = false, atOnce = false, falling = false, zenith = null, shown = 0;
  const grey = NIGHT ? { colour: C(0x1b212c), zenith: C(0x3a4656), sun: 0.38, sunColour: C(0xb5c6e5), fill: 1.05, ground: C(0x5b6370) } : { colour: C(0xbac4cd), zenith: C(0x93a0ad), sun: 0.85, sunColour: C(0xfff8ee), fill: 1.75, ground: C(0x8d949b) };
  const clear = { colour: colour.clone(), sun: sun.intensity, sunColour: sun.color.clone(), fill: fill.intensity, ground: fill.groundColor.clone() };
  const dressed = (kind, m) => { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); return { onBeforeCompile(s, r) { was.call(m, s, r); snowShader(kind, s, cover, NIGHT); }, customProgramCacheKey: () => key + '|i70-snow-' + kind }; };
  const wear = (kind, m) => { if (done.has(m)) return; done.add(m); Object.assign(m, dressed(kind, m)); m.needsUpdate = true; };
  const each = (f) => { for (const set of sets) for (const [kind, list] of Object.entries(set)) if (Array.isArray(list)) for (const m of list) f(kind, m); }, dressAll = () => each(wear);
  function light() {
    const k = cover.value; colour.lerpColors(clear.colour, grey.colour, k); sun.intensity = clear.sun + (grey.sun - clear.sun) * k; sun.color.lerpColors(clear.sunColour, grey.sunColour, k);
    fill.intensity = clear.fill + (grey.fill - clear.fill) * k; fill.groundColor.lerpColors(clear.ground, grey.ground, k); beams?.setScalar(1 - .58 * k); if (zenith) zenith.now.lerpColors(zenith.clear, grey.zenith, k);
  }
  function begin() { active = true; warming = false; dressAll(); onChange(); if (atOnce) { cover.value = shown = 1; light(); } }
  /** Compiles every shader the snow will need, one at a time and a breath apart, then begins. What fails or takes too long is simply compiled when it is drawn. */
  async function warm() {
    const { renderer, scene, camera } = view, seen = new Set(), rest = (ms) => new Promise((go) => { setTimeout(go, ms); }), compile = async (o) => { try { await Promise.race([renderer.compileAsync({ traverse: (f) => f(o), traverseVisible() {} }, camera, scene), rest(4000)]); renderer.properties.get(o.material).currentProgram?.getUniforms(); } catch { /* drawn without */ } await rest(20); };
    if (flakes) { await compile(flakes.points); falling = true; }
    for (let found = true; found;) { // again if the road kit arrived meanwhile
      found = false; const kinds = new Map(), jobs = []; each((kind, m) => kinds.set(m, kind));
      scene.traverse((o) => { const kind = kinds.get(o.material); if (!kind || (kind === 'sign' && !o.material.map)) return; const k = sort(kind, o.material, o); if (!seen.has(k)) { seen.add(k); jobs.push([kind, o]); } });
      for (const [kind, o] of jobs) { found = true; const d = dressed(kind, o.material); await compile(Object.create(o, { material: { value: Object.create(o.material, { onBeforeCompile: { value: d.onBeforeCompile }, customProgramCacheKey: { value: d.customProgramCacheKey } }) } })); }
    }
    begin();
  }
  return {
    get cover() { return cover.value; }, get active() { return active; }, flakes, banks,
    /** The road kit's own surfaces and the top of its sky, once it has loaded. */
    dress(more, top) { sets[1] = more; more.onSheet = (m) => { if (active) wear('sign', m); }; zenith = { now: top, clear: top.clone() }; if (active) { dressAll(); light(); } },
    undress() { sets.length = 1; zenith = null; },
    update(dt, kind, driving, place = null) {
      const snowing = kind === 'snow';
      if (flakes && place && (flakes.points.visible = snowing && (falling || active))) flakes.update(dt, place.camera, place.high, place.car);
      if (!active) { // no snow yet this visit: nothing is touched
        if (!snowing || warming) return; atOnce = !driving; if (view) { warming = true; warm(); return; } begin();
      }
      cover.value = nextCover(cover.value, kind, dt, driving); if (cover.value !== shown) { shown = cover.value; light(); }
      if (banks && place) banks.update(place.s, place.dir, cover.value);
    },
  };
}
