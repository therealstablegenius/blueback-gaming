/**
 * Campaign signs for every Blueback game, from one pack (campaign/pack.json + the pictures and clips beside it).
 * Any game can ask for a billboard, a wall poster, a video screen or a banner on a bus or trailer; they all show the
 * same pack. The sign worker below changes what is up every pack.everySeconds, off the clock, so every player sees
 * the same line-up. Change the pack (deploy/campaign-add.py, or "on": false) and every game follows the next time its
 * page opens. Every picture and clip already carries the "paid for by" line. App-store editions show none of it.
 */
import * as THREE from './three.module.js';

const HERE = new URL('./campaign/', import.meta.url), WEB = typeof document !== 'undefined' && typeof matchMedia === 'function', LOW = WEB && (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).get('quality') === 'low');
const STORE = WEB && !!document.querySelector('meta[name="bb-store"]'), CALM = WEB && matchMedia('(prefers-reduced-motion: reduce)').matches;
const EMPTY = { on: false, signs: [], banners: [], videos: [], everySeconds: 45 };

/** Which picture slot k shows on a given turn: each turn everything moves along one. */
export const showing = (k, turn, n) => (n ? (((k + turn) % n) + n) % n : 0);
export const turnOf = (ms, every) => Math.floor(ms / 1000 / Math.max(10, every || 45));

if (typeof window !== 'undefined') queueMicrotask(() => { window.BBCampaign = campaign; });
const far = new Set();
let asked = null, turn = -1, clip = null, screenMat = null, still = null, worker = 0; // still: the picture a screen shows whenever there is no film to show
export const campaign = { pack: null, roots: new Set(), screens: new Set(), camera: null, get turn() { return turn; }, get clip() { return clip; } };
export const loadPack = () => (asked ||= STORE || !WEB ? Promise.resolve(EMPTY) : fetch(new URL('pack.json', HERE), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : EMPTY)).catch(() => EMPTY).then((p) => ({ ...EMPTY, ...p })));
export const mediaUrl = (name) => new URL(name, HERE).href;

/* ---------------- shared pictures: one material per slot, so a hundred signs cost six textures ---------------- */
const slots = { signs: [], banners: [] }, textures = new Map(), loader = new THREE.TextureLoader();
const picture = (name) => { if (!textures.has(name)) textures.set(name, new Promise((ok) => loader.load(mediaUrl(name), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, () => ok(null)))); return textures.get(name); };
const SLOTS = { signs: 6, banners: 2 };
function skin(kind, k) {
  const i = ((k % SLOTS[kind]) + SLOTS[kind]) % SLOTS[kind];
  if (!slots[kind][i]) { slots[kind][i] = new THREE.MeshBasicMaterial({ color: 0xd8d8d8, visible: false }); start(); if (turn >= 0) hang(kind, i); }
  return slots[kind][i];
}
/** The material a bus or trailer banner uses (for games that draw many vehicles at once). */
export const bannerSkin = (k = 0) => skin('banners', k);
async function hang(kind, i) {
  const list = campaign.pack[kind], m = slots[kind][i]; if (!list.length || !m) return; const t = await picture(list[showing(i, turn, list.length)]);
  if (!t) return; m.map = t; m.visible = campaign.pack.on; m.needsUpdate = true;
}

/* ---------------- the sign worker ---------------- */
function start() { if (worker) return; worker = 1; loadPack().then((p) => { campaign.pack = p; for (const r of campaign.roots) r.visible = p.on; if (!p.on) return; work(); worker = setInterval(work, 1000); }); }
const eye = new THREE.Vector3(), spot = new THREE.Vector3();
function work() {
  const now = turnOf(Date.now(), campaign.pack.everySeconds);
  if (now !== turn) { turn = now; for (const kind of ['signs', 'banners']) slots[kind].forEach((m, i) => m && hang(kind, i)); }
  const cam = typeof campaign.camera === 'function' ? campaign.camera() : campaign.camera; let near = false;
  if (cam && far.size) { cam.getWorldPosition(eye); for (const g of far) g.visible = g.position.distanceTo(eye) < g.userData.far; }
  if (!campaign.screens.size) return;
  if (cam && !document.hidden) { cam.getWorldPosition(eye); for (const s of campaign.screens) { let o = s, up = false; while (o?.visible) { if (o.isScene) up = true; o = o.parent; } if (up && s.getWorldPosition(spot).distanceTo(eye) < s.userData.reach) { near = true; break; } } }
  if (near && !clip) film(); if (clip) { if (near && clip.paused) clip.play().catch(() => { /* the still picture stays up */ }); else if (!near && !clip.paused) clip.pause(); }
}
/** One silent clip plays on every screen at once, like the boards on a square. Phones and calm-motion settings keep the pictures. */
function film() {
  const list = campaign.pack.videos; if (LOW || CALM || !list.length) return; let at = showing(0, turn, list.length);
  clip = document.createElement('video'); clip.muted = true; clip.playsInline = true; clip.setAttribute('playsinline', ''); clip.preload = 'auto'; clip.src = mediaUrl(list[at]);
  // The board never goes black: the picture stays until a frame of film is really there, and a frame that was waiting to be
  // copied is dropped before the clip moves on, which leaves the last good one up. A clip's opening frame is skipped (one of ours is black).
  const tex = clip.tex = new THREE.VideoTexture(clip), byFrame = 'requestVideoFrameCallback' in clip, OPENING = byFrame ? 0.02 : 0.25; let copied = 0; tex.colorSpace = THREE.SRGBColorSpace; tex.onUpdate = () => { copied = tex.version; };
  const wear = (map) => { if (screenMat.map !== map) { screenMat.map = map; screenMat.needsUpdate = true; } };
  const hold = () => { tex.version = copied; if (!copied) wear(still); };
  const frame = (t) => { if (t < OPENING) hold(); else wear(tex); };
  if (byFrame) { const each = (_, info) => { frame(info.mediaTime); clip.requestVideoFrameCallback(each); }; clip.requestVideoFrameCallback(each); } // asked after the texture's own callback, so it runs after it
  else { // the clip's clock can run ahead of its picture here, hence the longer wait
    tex.update = () => { if (clip.readyState >= 2 && clip.currentTime >= OPENING) tex.needsUpdate = true; }; clip.addEventListener('timeupdate', () => { if (clip.readyState >= 2) frame(clip.currentTime); }); }
  const next = () => { hold(); at = (at + 1) % list.length; clip.src = mediaUrl(list[at]); clip.play().catch(() => {}); }; clip.addEventListener('ended', next); let bad = 0; clip.addEventListener('error', () => { if (++bad < list.length) next(); else { hold(); wear(still); } });
}
function screenSkin() { if (!screenMat) { screenMat = new THREE.MeshBasicMaterial({ color: 0xd4d4d4, visible: false }); start(); loadPack().then(async (p) => { const t = p.on && p.signs.length && await picture(p.signs[0]); if (t) { still = t; if (!screenMat.map) screenMat.map = t; } screenMat.visible = p.on; screenMat.needsUpdate = true; }); } return screenMat; }

/* ---------------- things to put up. Each faces +z, its foot at the origin. ---------------- */
let steel = null, dark = null; const plane = (w, h) => new THREE.PlaneGeometry(w, h), part = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const mats = () => { steel ||= new THREE.MeshStandardMaterial({ color: 0x59616a, roughness: 0.6, metalness: 0.5 }); dark ||= new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.7 }); };
function root() { const g = new THREE.Group(); g.name = 'CAMPAIGN'; g.visible = !!campaign.pack?.on; campaign.roots.add(g); const outer = new THREE.Group(); outer.add(g); start(); return { outer, g }; } // the game may show or hide the outer group; the pack switch owns the inner one
/**
 * kind: 'board' (billboard on posts), 'screen' (the same with video), 'poster' / 'tv' (flat on a wall, centered on its origin).
 * w: width in the game's units. k: which slot. up: height of the lower edge. both: a face on the back too.
 */
export function sign({ kind = 'board', w = 9, k = 0, up = w * 0.45, both = false, reach = 160 } = {}) {
  mats(); const { outer, g } = root(), h = w * 0.75, wall = kind === 'poster' || kind === 'tv', video = kind === 'screen' || kind === 'tv', y = wall ? 0 : up + h / 2, f = w * 0.03, d = w * 0.03;
  part(g, w + f * 2, h + f * 2, d, dark, 0, y, -d / 2 - w * 0.004);
  const face = new THREE.Mesh(plane(w, h), video ? screenSkin() : skin('signs', k)); face.position.set(0, y, w * 0.004); g.add(face);
  if (video) { face.userData.reach = reach; campaign.screens.add(face); }
  if (both) { const b = new THREE.Mesh(face.geometry, video ? screenSkin() : skin('signs', k + 1)); b.rotation.y = Math.PI; b.position.set(0, y, -d - w * 0.012); g.add(b); }
  if (!wall) for (const x of w > 5 ? [-w * 0.3, w * 0.3] : [0]) part(g, w * 0.035, up + h * 0.3, w * 0.035, steel, x, (up + h * 0.3) / 2, -d - w * 0.02);
  return outer;
}
/** Banners on both sides of a vehicle that faces +z (axis 'z') or +x (axis 'x'). half: half its width. */
export function dress(vehicle, { w = 6, half = 1.31, y = 1.6, z = 0, k = 0, axis = 'z' } = {}) {
  const { outer, g } = root(), geo = plane(w, w / 4);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(geo, bannerSkin(k)); if (axis === 'z') { m.position.set(s * (half + 0.02), y, z); m.rotation.y = s * Math.PI / 2; } else { m.position.set(z, y, s * (half + 0.02)); m.rotation.y = s > 0 ? 0 : Math.PI; } g.add(m); }
  vehicle.add(outer); return outer;
}
/** Put a list of signs in a scene: [{ x, y, z, yaw, ...sign options }]. camera: the game's camera, or a function that returns it. */
export function place(scene, camera, list) { campaign.camera = camera; return list.map((s, i) => { const g = sign({ k: i, ...s }); g.position.set(s.x, s.y || 0, s.z); g.rotation.y = s.yaw || 0; scene.add(g); if (s.far) { g.userData.far = s.far; far.add(g); } return g; }); }
/** Spots beside main roads. segments: [{ x1, z1, x2, z2, width }]; clear(x, z, half) → true where a sign may stand. */
export function roadside(segments, { every = 220, max = 40, off = 6, w = 8, up = 5, clear = () => true, far: d = 420 } = {}) {
  const out = []; let side = 1; for (const s of segments) {
    const L = Math.hypot(s.x2 - s.x1, s.z2 - s.z1); if (L < 30) continue; const ux = (s.x2 - s.x1) / L, uz = (s.z2 - s.z1) / L;
    for (let t = Math.min(40, L / 2); t < L - 12 && out.length < max; t += 24) { const o = side * (s.width / 2 + off), x = s.x1 + ux * t - uz * o, z = s.z1 + uz * t + ux * o; if (out.some((q) => Math.hypot(q.x - x, q.z - z) < every) || !clear(x, z, w / 2)) continue; // the face meets the traffic on its side of the road
      const nx = -ux * side * 0.93 + uz * side * 0.36, nz = -uz * side * 0.93 - ux * side * 0.36; out.push({ x, z, yaw: Math.atan2(nx, nz), kind: out.length % 5 === 3 ? 'screen' : 'board', w, up, both: true, far: d }); side *= -1; }
  } return out;
}
