/**
 * Blueback humans — skinned, anatomical bodies for the shared figure rig (high/ultra tiers).
 * truth-ave-humans.js builds its light primitive figure first and returns it at once; upgradeHuman() then swaps the
 * body for a skinned one on the SAME joints, so every game's poses, aim, seats and accessories keep working.
 * Any failure (old browser, blocked file, bad data) leaves the primitive figure in place.
 * Bodies: tools/characters (sources and licences in docs/graphics-asset-licenses.md).
 */
import * as THREE from '../three.module.js';
import { GLTFLoader } from '../gltf.js';

const HERE = new URL('./', import.meta.url), LOD_AT = [0, 6.5, 20], LOD_PHONE = [0, 9]; // _phone files: the same bodies without their closest detail level (tools/characters/phone_bodies.py)
const bodies = new Map(), textures = new Map();
let ready = 0;

function texture(name, srgb, repeat = 0) {
  if (!textures.has(name)) textures.set(name, new THREE.TextureLoader().loadAsync(new URL('human_' + name + '.webp', HERE).href).then((t) => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = true; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
    return t;
  }));
  return textures.get(name);
}

function body(id) {
  if (!bodies.has(id)) bodies.set(id, (async () => {
    const res = await fetch(new URL('human_' + id + '.glb.gz', HERE), { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw Error('human ' + id + ' ' + res.status);
    const raw = await res.arrayBuffer(); // some hosts already unzip .gz on the way
    const glb = new Uint8Array(raw, 0, 1)[0] === 0x1f ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw;
    const { scene } = await new GLTFLoader().parseAsync(glb, '');
    scene.updateMatrixWorld(true);
    const parts = []; let names = null; const rest = {};
    scene.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      if (!names) { names = o.skeleton.bones.map((b) => b.name); for (const b of o.skeleton.bones) rest[b.name] = b.getWorldPosition(new THREE.Vector3()); }
      const m = /_([a-z]+)_lod(\d)$/.exec(o.name), geo = o.geometry;
      geo.setAttribute('aInfo', geo.attributes.color); geo.deleteAttribute('color');
      parts.push({ part: m[1], lod: +m[2], geo });
    });
    return { parts, names, rest };
  })());
  return bodies.get(id);
}

/** Adds the baked per-vertex data and a small surface routine to a standard material. */
function surface(mat, kind, code) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec4 aInfo;\nvarying vec4 vInfo;\nvarying vec2 vCloth;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vInfo = aInfo; vCloth = uv;');
    sh.fragmentShader = 'varying vec4 vInfo;\nvarying vec2 vCloth;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + code);
  };
  mat.customProgramCacheKey = () => 'bb-human-' + kind;
  return mat;
}
const std = (o) => new THREE.MeshStandardMaterial({ metalness: 0, ...o });
const HAIR = /* glsl */`
  vec2 q = vCloth * 640.; q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), f = fract(q) - .5;
  float rnd = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), far = clamp(max(fwidth(q.x), fwidth(q.y)) * 1.1 - .35, 0., 1.);
  f += .3 * (vec2(fract(rnd * 91.7), fract(rnd * 57.3)) - .5);
  float strand = rnd * step(length(f), mix(.72, .34, vInfo.a));
  if (mix(strand, .5, far) < vInfo.a * mix(1., .72, far)) discard;
  diffuseColor.rgb *= vInfo.r * (.75 + .5 * rnd);`;
const cloth = (jacket) => /* glsl */`
  float ao = vInfo.r, torso = vInfo.g, rim = vInfo.b;
  vec3 weave = texture2D(normalMap, vNormalMapUv).xyz; diffuseColor.rgb *= mix(.62, 1.08, weave.z * weave.z);
  float px = fwidth(vCloth.x) + 1e-5;
  float stitch = smoothstep(.10, .0, abs(rim - .${jacket ? '86' : '40'})) * step(.3, fract(vCloth.x * 240.)) * (1. - smoothstep(.0008, .003, px)); diffuseColor.rgb *= 1. - .28 * stitch;
  ${jacket ? `float ribs = (1. - smoothstep(.74, .80, rim)); diffuseColor.rgb *= 1. - ribs * mix(.12, .34 * (.5 + .5 * sin(vCloth.x * 1500.)), 1. - smoothstep(.0008, .002, px));
  float side = abs(vInfo.a - .5) * .4, front = step(.9, torso) * step(vCloth.x, .12); float mid = front * (1. - smoothstep(-.5, .5, (side - .0042) / px)); float flap = front * smoothstep(1.2 * px + .0016, 0., abs(side - .017));
  diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .4 * flap), vec3(.42, .41, .39) * (.55 + .45 * step(.5, fract(vCloth.y * 260.))), mid * .8); roughnessFactor = mix(roughnessFactor, .38, mid);`
  : ''}
  diffuseColor.rgb *= mix(1., ao, .9);`;
const KNIT = 'if (vInfo.a > .9) discard; diffuseColor.rgb *= (.55 + .45 * vInfo.r) * mix(.7, 1.05, .5 + .5 * sin(vCloth.x * 1500.));';
const PLAIN = 'diffuseColor.rgb *= mix(1., vInfo.r, .9);';
const DRESS = 'diffuseColor.rgb *= mix(1., vInfo.r, .9) * mix(.8, 1.04, texture2D(normalMap, vNormalMapUv).z);';
const SKIN = /* glsl */`
  diffuseColor.rgb *= mix(vec3(1.), pow(vec3(vInfo.r), vec3(.75, 1.1, 1.2)), .9); // occluded skin goes red, not grey
  roughnessFactor *= mix(1.12, .9, smoothstep(.3, .75, vInfo.r));`;

async function materials(opts, meta) {
  if (opts.suit) { const m = opts.suit; return { skin: m, eyes: m, top: m, jacket: m, pants: m, hair: null, shoes: std({ color: opts.shoes || 0x777777, roughness: 0.6 }), sole: std({ color: 0x33312e, roughness: 0.8 }) }; }
  const [skin, pores, eye, weave] = await Promise.all([texture('skin_' + meta.sex, true), opts.light ? null : texture('skin_normal', false), texture('eye', true), texture('weave', false, 46)]);
  const c = (x) => new THREE.Color(x), tone = c(opts.skin || 0x6b4430).multiplyScalar(1.65), fine = (n) => new THREE.Vector2(n, n);
  const wear = (color, rough, kind, code, n) => surface(std({ color: c(color), roughness: rough, normalMap: weave, normalScale: fine(n) }), kind, code);
  const shoe = c(opts.shoes || 0x777777);
  return {
    skin: surface(std({ color: tone, map: skin, normalMap: pores, normalScale: fine(0.3), roughness: 0.56 }), 'skin', SKIN),
    eyes: surface(std({ map: eye, roughness: 0.09 }), 'plain', PLAIN),
    jacket: meta.dress ? wear(opts.jacket, 0.62, 'dress', DRESS, 0.25) : wear(opts.jacket || 0x333333, 0.74, 'jacket', cloth(true), 0.7),
    pants: wear(opts.legs || 0x2a2a2a, 0.86, 'pants', cloth(false), 0.6), top: wear(opts.top || 0x222222, 0.85, 'dress', DRESS, 0.4),
    shoes: surface(std({ color: shoe, roughness: 0.5 }), 'plain', PLAIN),
    sole: surface(std({ color: meta.dress ? shoe : c(0xb9b5ac).lerp(shoe, 0.35), roughness: 0.8 }), 'plain', PLAIN),
    hair: opts.hair ? surface(std({ color: c(opts.hair).multiplyScalar(1.6), roughness: 0.72 }), 'hair', HAIR) : null,
  };
}

const MEN = ['marcus', 'devon', 'strong'], ALL = ['marcus', 'elena', 'devon', 'tasha', 'strong'];
/** Which body a look gets. Stable for the same look, and never touches Math.random (games may seed it). */
export function pickBody(o) {
  const named = /^(MARCUS|ELENA|DEVON|TASHA) /.exec(o.name || ''); if (named) return named[1].toLowerCase();
  if (o.top === o.jacket && o.jacket === o.legs && (o.height || 1.78) <= 1.72) return 'simone';
  if (o.build === 'strong' || o.build === 'muscular' || (o.height || 1.78) > 1.86) return 'strong';
  let h = 2166136261; for (const v of [o.skin, o.top, o.jacket, o.legs, o.shoes, Math.round((o.height || 1.78) * 1000)]) h = Math.imul(h ^ (v | 0), 16777619) >>> 0;
  return ALL[(h >>> 7) % ALL.length];
}

/** Accessories were placed on the old figure's proportions: old joint space → the new body's. */
const FIT = {
  head: (p, s) => p.set(p.x * 0.95, (p.y - 0.1 * s) * 0.95 + 0.042 * s, p.z * 1.04 + 0.014 * s),
  neck: (p, s) => p.set(p.x, p.y + 0.025 * s, p.z + 0.022 * s),
  chestJ: (p, s) => p.set(p.x, 0.075 * s + p.y * 0.86, p.z),
  elbow: (p, s) => p.set(p.x, p.y - 0.045 * s, p.z),
};

export async function upgradeHuman(root, opts, primitives) {
  const id = pickBody(opts), male = MEN.includes(id), rig = root.userData.rig, data = await body(opts.light ? id + '_phone' : id);
  const mats = await materials(opts, { sex: male ? 'male' : 'female', dress: id === 'simone' });
  const H = opts.height || 1.78, k = H / { marcus: 1.8, devon: 1.88, strong: 1.8, elena: 1.68, tasha: 1.74, simone: 1.68 }[id], at = (n) => data.rest[n].clone().multiplyScalar(k);
  const group = (parent, name, from) => { const g = new THREE.Group(); g.name = name; g.position.copy(at(name).sub(at(from))); parent.add(g); return g; };
  const shadow = primitives.some((m) => m.castShadow), [R, L] = rig.arms, [RL, LL] = rig.legs;
  const own = new Set([rig.hips, rig.spine, rig.chestJ, rig.neck, rig.head, ...rig.arms.flatMap((a) => [a.sh, a.elbow]), ...rig.legs.flatMap((l) => [l.hip, l.knee, l.ankle])]);
  for (const m of primitives) m.removeFromParent();
  for (const [name, joints] of [['head', [rig.head]], ['neck', [rig.neck]], ['chestJ', [rig.chestJ]], ['elbow', [R.elbow, L.elbow]]]) for (const j of joints) for (const c of j.children) if (!own.has(c)) { FIT[name](c.position, rig.s); if (name === 'head') c.scale.multiplyScalar(0.92); }
  const find = (n) => root.getObjectByName(n), beanie = find('beanie'), band = find('phones-band'), belt = find('tool-belt'), strap = find('bag-strap'), bag = find('bag');
  const knit = beanie && !opts.suit ? surface(std({ color: beanie.material.color, roughness: 0.92, normalMap: await texture('weave', false, 46), normalScale: new THREE.Vector2(0.8, 0.8) }), 'knit', KNIT) : null; // the hair cap, worn as a hat
  if (band) band.rotation.x = -Math.PI / 2 - 0.25; if (belt) { belt.scale.set(0.93, 0.84, 1); belt.position.y -= 0.02 * rig.s; belt.position.z += 0.004; }
  const cap = find('police-cap'), badge = find('police-badge'); // the old head was shorter: a cap sits on the crown, not the eyes
  if (cap) { cap.position.set(0, 0.138 * rig.s, 0.010 * rig.s); cap.scale.set(0.76, 1.0, 0.94); cap.rotation.x = -0.12; } if (badge) { badge.position.set(-0.085 * rig.s, 0.165 * rig.s, 0.182 * rig.s); badge.rotation.set(-0.2, -0.3, 0); }
  if (strap) { // across the chest: over the right shoulder, down to the bag on the left hip
    const long = new THREE.Vector3(-0.62, 0.78, 0).normalize(), deep = new THREE.Vector3(0, 0, 1); strap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(long, deep, long.clone().cross(deep)));
    strap.scale.set(1.36, 0.80, 1); strap.position.set(0.035, 0.13, 0.036).multiplyScalar(rig.s); if (bag) { bag.position.set(0.2, -0.06, -0.03).multiplyScalar(rig.s); bag.rotation.y = Math.PI / 2; }
  }
  // The rig keeps its joints and only learns this body's real joint positions.
  const J = { hips: rig.hips, spine: rig.spine, chest: rig.chestJ, neck: rig.neck, head: rig.head, upperArmR: R.sh, foreArmR: R.elbow, upperArmL: L.sh, foreArmL: L.elbow, upperLegR: RL.hip, lowerLegR: RL.knee, footR: RL.ankle, upperLegL: LL.hip, lowerLegL: LL.knee, footL: LL.ankle };
  const up = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' }; for (const s of 'LR') Object.assign(up, { ['upperArm' + s]: 'chest', ['foreArm' + s]: 'upperArm' + s, ['upperLeg' + s]: 'hips', ['lowerLeg' + s]: 'upperLeg' + s, ['foot' + s]: 'lowerLeg' + s });
  for (const [n, p] of Object.entries(up)) J[n].position.copy(at(n).sub(at(p)));
  const lift = rig.hips.position.y - (rig.hipY ?? 0.98 * rig.s); rig.hipY = at('hips').y; rig.hips.position.y = rig.hipY + lift;
  for (const [n, p] of [['jaw', 'head'], ['eyeL', 'head'], ['eyeR', 'head'], ['handL', 'foreArmL'], ['handR', 'foreArmR']]) J[n] = group(J[p], n, p);
  const inverse = data.names.map((n) => new THREE.Matrix4().makeScale(k, k, k).setPosition(at(n).negate()));
  const skeleton = new THREE.Skeleton(data.names.map((n) => J[n]), inverse), identity = new THREE.Matrix4();
  const lod = new THREE.LOD(); lod.name = 'CHR_' + id; const levels = (opts.light ? LOD_PHONE : LOD_AT).map((d) => { const g = new THREE.Group(); lod.addLevel(g, d, 0.08); return g; }); let face = null;
  for (const { part, lod: n, geo } of data.parts) {
    const mat = part === 'bun' ? mats.hair : part === 'hair' && knit ? knit : mats[part]; if (!mat) continue;
    const m = new THREE.SkinnedMesh(geo, mat); m.name = `${id}_${part}_${n}`; m.bind(skeleton, identity); m.castShadow = shadow && part !== 'eyes'; m.receiveShadow = shadow && !opts.suit;
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H * 0.5, 0), H * 1.15); // generous: covers jumps, sprints and falls
    levels[n].add(m); if (part === 'skin' && n === 0) face = m;
  }
  root.add(lod); if (beanie && knit) beanie.visible = false;
  Object.assign(rig, { jaw: J.jaw, eyes: [J.eyeR, J.eyeL], hands: [J.handR, J.handL], face, blink: 1 + (rig.phase % 3), body: id });
  ready++; return true;
}
export const humansReady = () => ready;
