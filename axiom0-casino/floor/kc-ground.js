/**
 * KC GROUND — what the last two days left on Kansas City, lying in the games.
 * Snow on roofs, yards and walks, ploughed on the streets, gone when it's melted. It reads kc-sky.js (which reads the real city,
 * /api/kc-today) and changes how a scene's own materials are shaded: no new meshes, no lights, and nothing at all on a dry day.
 * ?ground=snow|ice|slush|wet|dry tries one on.
 */
import { snowShader } from './i70-snow.js';
export const GRIP = Object.freeze({ dry: 1, wet: 0.7, slush: 0.55, snow: 0.45, ice: 0.28 });
export const GROUND_LABEL = Object.freeze({ dry: '', wet: 'Wet streets', slush: 'Slush', snow: 'Snow on the ground', ice: 'Ice on the ground' });
/** The ground for a forced look, or when only the sky is known. */
export function groundOf(kind, inches = kind === 'snow' ? 3 : kind === 'slush' ? 1.5 : 0) {
  const k = GRIP[kind] ? kind : 'dry';
  return { kind: k, inches, cover: k === 'snow' ? 0.85 : k === 'slush' ? 0.5 : 0, wet: k === 'dry' ? 0 : k === 'wet' || k === 'slush' ? 1 : 0.5, grip: GRIP[k] };
}
const BARE = /water|river|lake|creek|pond|pool|ocean|glass|window|sky|cloud|smoke|neon|sign|light|lamp|screen|person|people|soul|skin|hair|howard|npc|\bcar\b|truck|\bbus\b|wheel|horse/i;
/** Whether a mesh is the kind of thing snow lies on: big, still, solid, and not water. */
export function takesSnow(o, m, size, small = false) {
  return !!(o.isMesh || o.isInstancedMesh) && !o.isSkinnedMesh && !!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)
    && !m.transparent && !(m.metalness > 0.6) && o.userData.snow !== false && !BARE.test(`${o.name} ${m.name} ${o.parent?.name || ''}`) && (small || size > 11);
}
export function createGround(THREE, { roots, small = false, night = false, kindOf = () => 'city' }) {
  const cover = { value: 0 }, worn = new WeakSet(), sc = new THREE.Vector3();
  let next = 0, passes = 0, want = 0, first = true;
  const api = { cover, worn: 0 };
  const wear = (m, kind) => {
    worn.add(m); api.worn++;
    // three's default cache key is the hook's source text, so take the old key before wrapping or different materials would share a program
    const was = m.onBeforeCompile, own = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null, text = m.customProgramCacheKey();
    m.onBeforeCompile = function (s, r) {
      was?.call(m, s, r);
      if (!s.fragmentShader.includes('snowCover') && s.vertexShader.includes('#include <project_vertex>') && s.fragmentShader.includes('#include <color_fragment>') && s.fragmentShader.includes('#include <opaque_fragment>')) snowShader(kind, s, cover, night);
    };
    m.customProgramCacheKey = () => `${own ? own.call(m) : text}|kc-ground-${kind}`;
    m.needsUpdate = true;
  };
  const scan = () => {
    for (const root of typeof roots === 'function' ? roots() : roots) root?.traverse?.((o) => {
      if (!o.material || !o.geometry) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (worn.has(m)) continue;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        o.getWorldScale(sc);
        if (takesSnow(o, m, (o.geometry.boundingSphere?.radius || 0) * Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z)), small)) wear(m, kindOf(o, m) || 'city');
      }
    });
  };
  return Object.assign(api, {
    set(ground) { want = ground?.cover || 0; if (first) { cover.value = want; first = false; } },
    /** New blocks load as you go, so look again now and then. Falling or melting takes a couple of minutes, like it's happening. */
    update(dt) {
      if (!want && !cover.value) return;
      if ((next -= dt) <= 0) { next = passes++ < 6 ? 2.5 : 9; scan(); }
      const d = want - cover.value; cover.value += Math.sign(d) * Math.min(Math.abs(d), dt / 120);
    },
  });
}
