/**
 * Walk inside a home for sale, through its own listing pictures. Each picture is projected from where the photographer stood onto the floor,
 * walls and ceiling of a room, so from the doorway you see the picture exactly, and as you walk and look around the room opens up with depth.
 * What the picture never showed (behind you, past its edges) is plain wall in the picture's own colors. Room sizes are ours, not measured.
 */
import * as THREE from './three.module.js';
import { Inside } from './bb-interior.js';
import { photoURL } from './homes-photos.js';
import { homeSheet } from './homes-list.js';
import { commutePanel } from './homes-commute.js';

export const ROOM = Object.freeze({ w: 4.6, eye: 1.5, h: 2.7, back: 5, front: 2.2 }); // metres; the photographer stands at 0, looking at -z
/** Half-widths of the picture's view, as tangents: a wide real-estate lens across the picture's long side. */
export function lens(aspect) { return aspect >= 1 ? { x: 0.84, y: 0.84 / aspect } : { x: 0.84 * aspect, y: 0.84 }; }
/** Where a point of the room is in the picture, 0..1 each way when the picture shows it. */
export function seen(x, y, z, l) { return z >= -0.01 ? null : { u: 0.5 + x / -z / l.x / 2, v: 0.5 + (y - ROOM.eye) / -z / l.y / 2 }; }
/** You can walk most of the room, and never through its walls. */
export const step = (x, z) => ({ x: Math.max(-ROOM.w / 2 + 0.7, Math.min(ROOM.w / 2 - 0.7, x)), z: Math.max(-ROOM.back + 1.5, Math.min(ROOM.front - 0.6, z)) });

const VERT = 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FRAG = `uniform sampler2D map; uniform vec2 lens; uniform vec3 low, high, left, right; uniform float eye, half_w, tall, show; varying vec3 p;
void main(){
  vec3 plain = p.y < .01 ? low : p.y > tall - .01 ? high : p.x < 0. ? left : right;
  float inside = 0.; vec3 pic = plain;
  if (p.z < -.02) { vec2 uv = .5 + vec2(p.x, p.y - eye) / -p.z / lens / 2.; vec2 e = min(uv, 1. - uv); inside = smoothstep(0., .035, min(e.x, e.y)); pic = texture2D(map, clamp(uv, 0., 1.)).rgb; }
  gl_FragColor = vec4(mix(plain, pic, inside) * show, 1.);
  #include <colorspace_fragment>
}`;
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/** The average color of each edge of the picture, for the parts of the room it doesn't show. */
function edges(img) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data;
  const mean = (test) => { const s = [0, 0, 0]; let n = 0; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (test(x, y)) { for (let k = 0; k < 3; k++) s[k] += d[(y * 16 + x) * 4 + k]; n++; } return new THREE.Color().setRGB(...s.map((v) => v / n / 255), THREE.SRGBColorSpace); };
  return { low: mean((x, y) => y > 13), high: mean((x, y) => y < 2), left: mean((x, y) => x < 2 && y > 3 && y < 12), right: mean((x, y) => x > 13 && y > 3 && y < 12) };
}

/** home: a home from the feed with at least one room picture. */
export function openTour(home, { onExit = () => {} } = {}) {
  Inside.active?.close(); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, rooms = home.rooms;
  const root = mk('div', 'tour-in'), renderer = new THREE.WebGLRenderer({ antialias: true }), view = renderer.domElement, bar = mk('div', 'tour-bar'), head = mk('div', 'tour-head'), title = mk('b', '', home.address), where = mk('span'), note = mk('small', '', 'Listing photos shown as rooms. Sizes are approximate.');
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Inside ' + home.address); where.setAttribute('role', 'status'); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.toneMapping = THREE.NoToneMapping;
  const button = (text, fn) => { const b = mk('button', '', text); b.type = 'button'; b.addEventListener('click', fn); return b; }, prev = button('Previous room', () => { play(false); enter(at - 1); }), next = button('Next room', () => { play(false); enter(at + 1); }), auto = button('Play tour', () => play(!playing)), out = button('Back outside', () => close());
  const facts = mk('aside', 'tour-facts'), more = button('Property details', () => { facts.hidden = !facts.hidden; more.setAttribute('aria-pressed', String(!facts.hidden)); if (!facts.hidden) { play(false); if (!facts.childElementCount) facts.append(homeSheet(home, (i) => { const r = rooms.findIndex((q) => q.id === home.photos[i]); if (r >= 0) enter(r); }), commutePanel(home)); facts.scrollTop = 0; } }); facts.hidden = true; facts.setAttribute('aria-label', 'Property details'); facts.tabIndex = 0; more.setAttribute('aria-pressed', 'false');
  head.append(title, where, note); bar.append(prev, next, auto, more, out); prev.hidden = next.hidden = rooms.length < 2; root.append(view, head, facts, bar); document.body.append(root); const was = document.activeElement;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.05, 40), loader = new THREE.TextureLoader(), blank = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1); blank.needsUpdate = true;
  const u = { map: { value: blank }, lens: { value: new THREE.Vector2(0.84, 0.56) }, eye: { value: ROOM.eye }, half_w: { value: ROOM.w / 2 }, tall: { value: ROOM.h }, show: { value: 0 } }; for (const k of ['low', 'high', 'left', 'right']) u[k] = { value: new THREE.Color(0x222222) };
  const geo = new THREE.BoxGeometry(ROOM.w, ROOM.h, ROOM.back + ROOM.front); geo.translate(0, ROOM.h / 2, (ROOM.front - ROOM.back) / 2); const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide }); scene.add(new THREE.Mesh(geo, mat));
  let playing = false, clock = 0; /* the guided tour: a slow walk into each room with a look to both sides, then the next; it stops after the last one */
  const play = (on) => { playing = on; clock = 0; glide = null; auto.textContent = on ? 'Pause tour' : 'Play tour'; if (on && at === rooms.length - 1) enter(0); };
  const me = { x: 0, z: 0, yaw: 0, pitch: 0 }, keys = new Set(); let glide = null, at = -1, seq = 0, ready = false, goal = 0, walkIn = 0, drag = null, raf = 0, last = performance.now(), closed = false;
  function enter(i) {
    at = (i + rooms.length) % rooms.length; const mine = ++seq, r = rooms[at]; ready = false; goal = 0; where.textContent = `${r.label || 'Room'}, ${at + 1} of ${rooms.length}. Loading\u2026`;
    loader.load(photoURL(r.id), (tex) => {
      if (closed || mine !== seq) return tex.dispose(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const swap = () => { if (closed || mine !== seq) return tex.dispose(); if (!calm && u.show.value > 0.03) return setTimeout(swap, 40); if (u.map.value !== blank) u.map.value.dispose(); u.map.value = tex; const l = lens(tex.image.width / tex.image.height); u.lens.value.set(l.x, l.y); for (const [k, v] of Object.entries(edges(tex.image))) u[k].value.copy(v);
        Object.assign(me, { x: 0, z: 0, yaw: 0, pitch: 0 }); walkIn = calm ? 0 : 1; goal = 1; if (calm) u.show.value = 1; ready = true; where.textContent = `${r.label || 'Room'}, ${at + 1} of ${rooms.length}`; }; swap();
    }, undefined, () => { if (mine === seq) where.textContent = `${r.label || 'Room'} did not load. Try the next room.`; });
  }
  const K = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }, key = (e) => K[e.key.toLowerCase()] || e.key.toLowerCase();
  const kd = (e) => { if (facts.contains(e.target) && e.key !== 'Escape') return e.stopPropagation(); const k = key(e); if (e.key === 'Tab' || ((k === 'enter' || k === ' ') && e.target.tagName === 'BUTTON')) return e.stopPropagation(); e.stopPropagation(); if ('wasd'.includes(k) && k.length === 1) { e.preventDefault(); keys.add(k); } else if (k === 'escape') { if (facts.hidden) close(); else more.click(); } else if (!e.repeat && (k === 'e' || k === 'n')) enter(at + 1); }, ku = (e) => { keys.delete(key(e)); e.stopPropagation(); };
  view.addEventListener('pointerdown', (e) => { play(false); view.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; });
  view.addEventListener('pointermove', (e) => { if (!drag) return; me.yaw += (e.clientX - drag.x) * 0.0035; me.pitch = Math.max(-0.7, Math.min(0.7, me.pitch + (e.clientY - drag.y) * 0.003)); drag.x = e.clientX; drag.y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, (e) => { if (drag && n === 'pointerup' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8 && performance.now() - drag.t < 400) { const far = e.clientY < innerHeight * 0.8 ? 1.3 : -1.3; glide = step(me.x - Math.sin(me.yaw) * far, me.z - Math.cos(me.yaw) * far); } drag = null; }); // tap to step forward
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); const blur = () => keys.clear(); addEventListener('blur', blur);
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; u.show.value += Math.max(-dt * 4, Math.min(dt * 2.6, goal - u.show.value)); walkIn = Math.max(0, walkIn - dt * 0.9);
    const f = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0), s = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0); if ((f || s) && playing) play(false); if (f || s) { glide = null; Object.assign(me, step(me.x + (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) * 1.7 * dt, me.z + (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) * 1.7 * dt)); }
    else if (playing && ready && !walkIn) { clock += dt; const T = calm ? 4 : 7.5, k = Math.min(1, clock / T); if (!calm) { me.z = -2.1 * k * k * (3 - 2 * k); me.yaw = Math.sin(k * Math.PI * 2) * 0.2; me.pitch = 0; } if (k === 1) { if (at < rooms.length - 1) { clock = 0; enter(at + 1); } else play(false); } }
    else if (glide) { const k = calm ? 1 : Math.min(1, dt * 4); me.x += (glide.x - me.x) * k; me.z += (glide.z - me.z) * k; if (Math.hypot(glide.x - me.x, glide.z - me.z) < 0.02) glide = null; }
    const w = root.clientWidth, h = root.clientHeight, a = w / h, l = u.lens.value; if (view.width !== Math.floor(w * renderer.getPixelRatio()) || view.height !== Math.floor(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    cam.aspect = a; cam.fov = 2 * Math.atan(Math.min(l.y, l.x / a) * 0.97) * 180 / Math.PI; cam.updateProjectionMatrix(); // from the doorway the picture just fills the screen
    cam.position.set(me.x, ROOM.eye, me.z + walkIn * walkIn * 1.2); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); renderer.render(scene, cam);
  }
  function close() { if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('blur', blur); if (u.map.value !== blank) u.map.value.dispose(); blank.dispose(); geo.dispose(); mat.dispose(); renderer.dispose(); renderer.forceContextLoss(); root.remove(); Inside.active = null; was?.focus?.({ preventScroll: true }); onExit(); }
  enter(0); raf = requestAnimationFrame(frame); (rooms.length > 1 ? next : out).focus({ preventScroll: true });
  return (Inside.active = { close, root, me, home, enter, play, get playing() { return playing; }, get at() { return at; }, get ready() { return ready && u.show.value > 0.99 && !walkIn; } });
}
