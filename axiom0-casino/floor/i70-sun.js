
/**
 * I-70 SUN SHADOWS — real cast shadows by day, on desktops that run the high-graphics look. Phones, low quality and every night
 * drive keep the soft patches under the vehicles and never come through here.
 * One shadow map, a square laid over the road from just behind you to about 130 m ahead. It never turns, and it moves in whole
 * shadow pixels, so edges stay still while you drive; it fades out before its border, so nothing pops into view.
 * Looks only: it reads where you are and moves the light's camera, not the light's angle.
 */
export const SHADOW = Object.freeze({ half: 72, ahead: 50, size: 2048, reach: 320, fade: 0.8 });
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The light's own axes, exactly as three.js makes them: z back toward the sun, x and y across the map. */
export function sunAxes(toSun) { const z = unit(toSun), x = unit(cross([0, 1, 0], z)); return { x, y: cross(z, x), z }; }
/** The centre of the map for a point on the ground: the nearest place where every shadow pixel lands where it did before. */
export function snapped([px, py, pz], axes, { half, size } = SHADOW) {
  const step = half * 2 / size, p = [px, py, pz], a = Math.round(dot(p, axes.x) / step) * step, b = Math.round(dot(p, axes.y) / step) * step, c = dot(p, axes.z);
  return [0, 1, 2].map((i) => axes.x[i] * a + axes.y[i] * b + axes.z[i] * c);
}
/** 1 where cast shadows are at full strength, 0 where the map has faded out. The shader does the same sum. */
export function strength([px, py, pz], centre, axes, { half, fade } = SHADOW) {
  const p = [px - centre[0], py - centre[1], pz - centre[2]], e = Math.max(Math.abs(dot(p, axes.x)), Math.abs(dot(p, axes.y))) / half, t = Math.min(1, Math.max(0, (e - fade) / (1 - fade))); return 1 - t * t * (3 - 2 * t);
}

/** Lets a thing throw and catch shadows. Single sheets (signs, boards) throw one from either side; so do vehicles (`open`), which have no floor to stop the light. */
export function shades(root, { cast = true, receive = true, open = false } = {}) {
  root.traverse((m) => { if (!m.isMesh) return; m.castShadow = cast && !m.material.transparent; m.receiveShadow = receive; if (open || m.geometry.type === 'PlaneGeometry') m.material.shadowSide = 2; }); return root;
}

/** For i70.js. set(true) turns the map on; update(point) every frame before drawing, with the spot on the road `ahead` metres on. */
export function createSunShadow({ THREE, renderer, sun }) {
  const C = THREE.ShaderChunk, end = 'return mix( 1.0, shadow, shadowIntensity );'; let on = false, centre = [0, 0, 0], axes = null;
  if (!C.shadowmap_pars_fragment.includes('i70Edge')) { if (!C.shadowmap_pars_fragment.includes(end)) throw new Error('three.js shadow code has changed'); C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(end, `vec2 i70Edge = abs( shadowCoord.xy * 2.0 - 1.0 );\n\t\treturn mix( 1.0, shadow, shadowIntensity * ( 1.0 - smoothstep( ${SHADOW.fade.toFixed(2)}, 1.0, max( i70Edge.x, i70Edge.y ) ) ) );`); }
  const s = sun.shadow, k = s.camera; s.mapSize.set(SHADOW.size, SHADOW.size); s.bias = -0.0002; s.normalBias = 0.035; s.radius = 1.6; k.left = k.bottom = -SHADOW.half; k.right = k.top = SHADOW.half; k.near = 1; k.far = SHADOW.reach * 2; k.updateProjectionMatrix();
  const toSun = sun.position.clone().sub(sun.target.position).toArray(); axes = sunAxes(toSun);
  return {
    get on() { return on; }, axes,
    set(v) { if (v === on) return; on = v; if (v) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; } sun.castShadow = v; if (!v && s.map) { s.map.dispose(); s.map = null; } },
    update(p) { if (!on) return; centre = snapped([p.x, 0, p.z], axes); sun.target.position.set(...centre); sun.position.set(...centre.map((v, i) => v + axes.z[i] * SHADOW.reach)); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); },
    /** Is a spot on the ground inside the full-strength part? There the soft patch under a vehicle must go, or it would have two shadows. */
    covers(p, reach = 0) { return on && (reach ? Math.hypot(p.x - centre[0], p.z - centre[2]) < SHADOW.half * 1.8 + reach : strength([p.x, 0, p.z], centre, axes) > 0.5); }, // with a reach: could any of it land on the map?
  };
}
