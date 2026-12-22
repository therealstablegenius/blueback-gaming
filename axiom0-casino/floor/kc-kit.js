/**
 * Truth Ave v2 kit — shared loaders for the photoreal pack (kc3d/).
 *  - pbr(material, id, repeat): streams basecolor / normal / ORM (R AO, G roughness, B metallic) onto an
 *    existing MeshStandardMaterial. The material renders with its old look until the textures arrive, and
 *    keeps it if they never do.
 *  - landmark(file): loads a civic landmark GLB (Kansas City City Hall, the skyline sculpture) once and
 *    returns a fresh clone per call, or null when it can't be loaded.
 * Everything here is scenery: no colliders, no gameplay state, nothing that can stop a game from starting.
 */
import * as THREE from './three.module.js';
import { STORE } from './bb-store.js';

/** Test switches. Everything is on by default on every device. Turn pieces off from the URL:
 *  ?kit=off                         → all v2 kit visuals off (the games look as they did before the kit)
 *  ?kit-off=storefronts,skyline     → just those: storefronts, skyline, pbr, fountain
 *  ?quality=low                     → the old low-power mode (fewer lights, no bloom/shadows) */
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const OFF = new Set((Q.get('kit-off') || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean));
export function kitOn(piece) { return Q.get('kit') !== 'off' && !OFF.has(piece) && !(STORE && piece === 'storefronts'); }
export const QUALITY_LOW = Q.get('quality') === 'low';

export const KIT_MATERIALS = Object.freeze({
  wet_asphalt: { tile: 4 }, brick_red: { tile: 2 }, dark_brick: { tile: 2 }, limestone: { tile: 2 },
  dark_metal: { tile: 1 }, industrial_concrete: { tile: 2 }, sidewalk: { tile: 2 },
});

const loader = new THREE.TextureLoader();
const cache = new Map();
function tex(id, kind, srgb) {
  const key = id + '_' + kind;
  if (!cache.has(key)) cache.set(key, new Promise((res) => loader.load('kc3d/' + key + '.webp', (t) => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; res(t);
  }, undefined, () => res(null))));
  return cache.get(key);
}

/** Apply kit material `id` to `mat`. repeat = [u, v] tiles across the surface. opts.keepMap keeps the current map
 * (painted lane lines etc.) and only adds surface detail (normal + ORM). Returns a promise of true/false. */
export async function pbr(mat, id, repeat = [1, 1], opts = {}) {
  if (!KIT_MATERIALS[id] || !mat) return false;
  try {
    const [base, normal, orm] = await Promise.all([opts.keepMap ? null : tex(id, 'basecolor', true), tex(id, 'normal', false), tex(id, 'orm', false)]);
    if (!normal || !orm || (!opts.keepMap && !base)) return false;
    const rep = (t) => { const c = t.clone(); c.repeat.set(repeat[0], repeat[1]); c.needsUpdate = true; return c; };
    if (base) { mat.map = rep(base); if (opts.tint !== undefined) mat.color.set(opts.tint); else mat.color.set(0xffffff); }
    mat.normalMap = rep(normal); mat.normalScale.set(opts.normal ?? 1, opts.normal ?? 1);
    if (!opts.keepRoughness) { mat.roughnessMap = rep(orm); mat.roughness = 1; }
    mat.metalnessMap = rep(orm); mat.metalness = opts.metalness ?? 1;
    mat.aoMap = rep(orm); mat.aoMapIntensity = opts.ao ?? 0.8;
    mat.needsUpdate = true;
    return true;
  } catch { return false; }
}

const landmarks = new Map();
let gltfMod = null;
/** A fresh clone of a civic landmark GLB (meters, Y-up, origin at its base), or null. */
export async function landmark(file) {
  try {
    if (!landmarks.has(file)) {
      gltfMod = gltfMod || import('./gltf.js');
      landmarks.set(file, gltfMod.then(({ GLTFLoader }) => new GLTFLoader().loadAsync('kc3d/' + file + '.glb')).catch(() => null));
    }
    const g = await landmarks.get(file);
    if (!g) return null;
    const m = g.scene.clone(true); m.name = 'kc-landmark-' + file;
    m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.matrixAutoUpdate = false; o.updateMatrix(); } });
    return m;
  } catch { return null; }
}

/**
 * A skyline landmark: a far-off building at a true bearing that stays on the horizon. It ignores scene fog (which
 * would swallow anything past a few hundred meters) and instead fades toward the fog colour by distance, so it
 * reads as atmosphere. Past `maxDist` it is drawn at maxDist and scaled down by the same ratio — same bearing, same
 * apparent size, never clipped by the far plane. Scenery only: no colliders.
 * opts: { x, z, rotY, maxDist = 1300, haze = [min, max], flood: 0xRRGGBB night floodlighting (scaled by 1 - light) }
 * Returns { group, tick(camera, fogColor, light) } or null if the model can't load.
 */
export async function skylineLandmark(scene, file, opts = {}) {
  const model = await landmark(file);
  if (!model) return null;
  const group = new THREE.Group(); group.name = 'kc-skyline-' + file; group.add(model);
  model.rotation.y = opts.rotY || 0; model.matrixAutoUpdate = true;
  const mats = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const fresh = list.map((m) => { const c = m.clone(); c.fog = false; if (opts.flood && c.map) c.emissiveMap = c.map; mats.push({ m: c, base: c.color.clone() }); return c; });
    o.material = Array.isArray(o.material) ? fresh : fresh[0];
  });
  scene.add(group);
  const flood = opts.flood !== undefined ? new THREE.Color(opts.flood) : null, tmp = new THREE.Color();
  const maxDist = opts.maxDist || 1300, haze = opts.haze || [0.35, 0.8], at = new THREE.Vector3(opts.x || 0, 0, opts.z || 0);
  const tick = (camera, fogColor, light = 1) => {
    const dx = at.x - camera.position.x, dz = at.z - camera.position.z, d = Math.hypot(dx, dz) || 1;
    const k = d > maxDist ? maxDist / d : 1;
    group.position.set(camera.position.x + dx * k, camera.position.y * (1 - k), camera.position.z + dz * k);
    group.scale.setScalar(k);
    const h = Math.min(haze[1], haze[0] + d / 5000), lit = 0.18 + 0.82 * Math.max(0, Math.min(1, light));
    for (const { m, base } of mats) { m.color.copy(base).multiplyScalar((1 - h) * lit); m.emissive.setRGB(0, 0, 0); if (fogColor) m.emissive.copy(fogColor).multiplyScalar(h); if (flood) m.emissive.add(tmp.copy(flood).multiplyScalar(1 - lit)); }
  };
  return { group, tick };
}

/** Killa City: the Paseo fountain model over the arena's basin. Returns true once swapped in. */
export async function paseoFountain(scene, x, z, radius, hide = []) {
  const m = await landmark('paseo_fountain');
  if (!m) return false;
  const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3());
  const k = (radius * 2.1) / Math.max(size.x, size.z);
  m.scale.setScalar(k); m.position.set(x, 0, z); m.traverse((o) => { if (o.isMesh) o.matrixAutoUpdate = true; });
  scene.add(m); for (const h of hide) h.visible = false;
  return true;
}

/**
 * World-space PBR for surfaces whose UVs can't be trusted (merged city blocks, instanced boxes, kilometre-long
 * sidewalks). Walls sample (along-facade, height), floors and roofs sample (x, z), all in metres / tile, so brick
 * courses stay brick-sized on a 4 m shop and a 30 m tower alike. Chains onto any existing onBeforeCompile (the
 * lit-window shader runs after it, so panes and window light stay on top of the brick). Installs only once the
 * three maps have loaded; until then the material keeps its old look.
 * opts: { tile (m), tint (hex), normal (strength), ao (0..1), metalness }
 */
export async function worldPBR(mat, id, opts = {}) {
  if (!mat || !KIT_MATERIALS[id]) return false;
  try {
    const [base, normal, orm] = await Promise.all([tex(id, 'basecolor', true), tex(id, 'normal', false), tex(id, 'orm', false)]);
    if (!base || !normal || !orm) return false;
    const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
    const tile = opts.tile || KIT_MATERIALS[id].tile;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(mat, sh, r);
      Object.assign(sh.uniforms, {
        kBase: { value: base }, kNrm: { value: normal }, kOrm: { value: orm },
        kTile: { value: tile }, kTint: { value: new THREE.Color(opts.tint ?? 0xffffff) }, kNs: { value: opts.normal ?? 1 }, kAo: { value: opts.ao ?? 0.7 },
      });
      sh.vertexShader = 'varying vec3 kWPos; varying vec3 kWNor;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 kw = vec4(transformed, 1.0); vec3 kn = objectNormal;
      #ifdef USE_INSTANCING
        kw = instanceMatrix * kw; kn = mat3(instanceMatrix) * kn;
      #endif
      kWPos = (modelMatrix * kw).xyz; kWNor = normalize(mat3(modelMatrix) * kn); }`);
      sh.fragmentShader = `uniform sampler2D kBase; uniform sampler2D kNrm; uniform sampler2D kOrm; uniform float kTile; uniform vec3 kTint; uniform float kNs; uniform float kAo;
varying vec3 kWPos; varying vec3 kWNor;
vec2 kUV() {
  if (abs(kWNor.y) > 0.5) return kWPos.xz / kTile;
  vec2 t = normalize(vec2(-kWNor.z, kWNor.x));
  return vec2(dot(kWPos.xz, t), kWPos.y) / kTile;
}
mat3 kTBN(vec3 eye, vec3 n, vec2 uv) {
  vec3 q0 = dFdx(eye), q1 = dFdy(eye); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 q1p = cross(q1, n), q0p = cross(n, q0);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
  float det = max(dot(T, T), dot(B, B)); float sc = det == 0.0 ? 0.0 : inversesqrt(det);
  return mat3(T * sc, B * sc, n);
}
` + sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 kuv = kUV(); vec3 kOrmV = texture2D(kOrm, kuv).rgb;
      diffuseColor.rgb = texture2D(kBase, kuv).rgb * kTint * mix(1.0, kOrmV.r, kAo);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = kOrmV.g;`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor = min(metalnessFactor, kOrmV.b);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 kn = texture2D(kNrm, kuv).xyz * 2.0 - 1.0; kn.xy *= kNs; normal = normalize(kTBN(-vViewPosition, normal, kuv) * kn); }`);
    };
    mat.customProgramCacheKey = () => prevKey() + '|kit-world-' + id;
    if (opts.metalness !== undefined) mat.metalness = opts.metalness;
    mat.color.set(0xffffff); mat.map = null; mat.roughnessMap = null;
    mat.needsUpdate = true;
    return true;
  } catch { return false; }
}
