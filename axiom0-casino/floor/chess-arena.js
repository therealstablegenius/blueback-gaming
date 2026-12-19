// GrandioseChessStage — the board that floats above the Sanctum.
//  · Board shader: obsidian & bone squares with gold inlay; Tab overlays both sides' control
//    (gold vs violet heat), pawn-proof outposts, last move, legal targets, premoves and a
//    pulsing ring around a king in check.
//  · Kintsugi pieces: lathe-turned ivory (Gold) and obsidian glass, cracked and mended with
//    gold veins (MeshStandardMaterial + onBeforeCompile Voronoi seams that glow with flow).
//  · TactileJuice: spring-driven moves with a lift arc and landing squash, capture shatter
//    (instanced shards + gold dust), 45 ms hit-stop and trauma camera shake.
//  · GrandmasterMindSpace filaments (PIN / FORK / XRAY_DEFENSE / BATTERY) and SovereignChronicle
//    PV holograms (ghost pieces on numbered arcs), explorer and premove arrows.
//  · The eval monolith and a CinematographyDirector for captures, checks and mates.
import * as THREE from './three.module.js';

export const ARENA = { x: 0, y: 24, z: -1 };
const FILES = 'abcdefgh';
export const squareXZ = (s) => [FILES.indexOf(s[0]) - 3.5, 3.5 - (+s[1] - 1)];
export const cellOf = (s) => [FILES.indexOf(s[0]), +s[1] - 1];
const TOP = .2;
const GOLD = new THREE.Color(1, .74, .3);
const FIL_COLOURS = { PIN: new THREE.Color(1, .3, .55), FORK: new THREE.Color(.3, .95, 1), XRAY_DEFENSE: new THREE.Color(1, .8, .35), BATTERY: new THREE.Color(.45, 1, .55) };

/* ---------------- piece geometry ---------------- */
function lathe(points, seg = 40) { return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
const BASE = [[0, 0], [.36, 0], [.38, .04], [.36, .08], [.3, .1], [.31, .14], [.26, .17]];
function pieceGeometry(type) {
  switch (type) {
    case 'p': return lathe([...BASE, [.16, .22], [.12, .34], [.15, .38], [.1, .4], [.16, .46], [.17, .52], [.14, .58], [.07, .61], [0, .62]]);
    case 'r': return lathe([...BASE, [.22, .22], [.2, .52], [.27, .56], [.28, .7], [.2, .7], [.2, .64], [0, .64]], 8);
    case 'b': return lathe([...BASE, [.17, .24], [.11, .44], [.18, .48], [.1, .52], [.17, .62], [.18, .72], [.12, .82], [.06, .86], [.08, .9], [0, .93]]);
    case 'q': return lathe([...BASE, [.2, .24], [.12, .52], [.2, .58], [.12, .64], [.18, .8], [.25, .92], [.16, .95], [.1, .98], [.07, 1.03], [0, 1.05]], 24);
    case 'k': {
      const body = lathe([...BASE, [.21, .24], [.13, .56], [.22, .62], [.13, .68], [.19, .86], [.22, .96], [.1, .98], [0, 1]]);
      const crossV = new THREE.BoxGeometry(.06, .26, .06); crossV.translate(0, 1.11, 0);
      const crossH = new THREE.BoxGeometry(.2, .06, .06); crossH.translate(0, 1.13, 0);
      return merge([body, crossV, crossH]);
    }
    case 'n': {
      const body = lathe([...BASE, [.22, .22], [.16, .3], [0, .3]]);
      const s = new THREE.Shape();
      [[-.18, 0], [.2, 0], [.22, .18], [.14, .36], [.2, .52], [.26, .6], [.16, .66], [.02, .7], [-.12, .66], [-.24, .5], [-.3, .38], [-.26, .3], [-.12, .36], [-.04, .3], [-.16, .12]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
      const head = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 2, curveSegments: 6 });
      head.translate(0, .28, -.1); head.rotateY(Math.PI / 2);
      return merge([body, head]);
    }
  }
}
function merge(geos) {
  // Minimal merge (position + normal) so the knight and king are one draw each.
  const parts = geos.map((g) => g.index ? g.toNonIndexed() : g);
  let n = 0; parts.forEach((g) => { n += g.attributes.position.count; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

/* ---------------- kintsugi material ---------------- */
function kintsugi(base, { rough, metal, shared }) {
  const m = new THREE.MeshStandardMaterial({ color: base, roughness: rough, metalness: metal });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = shared.uTime; sh.uniforms.uFlow = shared.uFlow;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKPos = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vKPos; uniform float uTime; uniform float uFlow; float kVein;
vec3 kHash(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float kSeams(vec3 p){ vec3 i=floor(p), f=fract(p); float d1=8., d2=8.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 r=g+kHash(i+g)-f; float d=dot(r,r); if(d<d1){d2=d1;d1=d;} else if(d<d2) d2=d; }
  return sqrt(d2)-sqrt(d1); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
kVein = 1.0 - smoothstep(0.0, 0.05, kSeams(vKPos * 3.4 + vec3(0.0, 1.7, 0.0)));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.72, 0.28), kVein);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.18, kVein);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 1.0, kVein);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.62, 0.2) * kVein * (0.18 + 1.6 * uFlow * (0.6 + 0.4 * sin(uTime * 3.0 + vKPos.y * 9.0)));');
  };
  m.customProgramCacheKey = () => 'kintsugi';
  return m;
}

/* ---------------- board shader ---------------- */
const boardVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const boardFrag = `
varying vec2 vUv;
uniform sampler2D uControl; uniform sampler2D uMarks;
uniform vec4 uLast; uniform vec3 uCheck; uniform vec2 uSel; uniform vec2 uHover;
uniform float uOverlay; uniform float uTime; uniform float uFlow; uniform float uFlip;
float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
bool same(vec2 a, vec2 b){ return abs(a.x-b.x) < .5 && abs(a.y-b.y) < .5; }
void main(){
  vec2 g = vUv * 8.0, cell = floor(g), f = fract(g);
  float lightSq = mod(cell.x + cell.y, 2.0);
  float marble = vnoise(g * 3.0 + vnoise(g * 9.0) * 2.0);
  vec3 dark = mix(vec3(.02,.018,.04), vec3(.07,.05,.12), marble);
  vec3 bone = mix(vec3(.36,.29,.2), vec3(.5,.42,.3), marble);
  vec3 col = mix(dark, bone, lightSq);
  float edge = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y));
  col += vec3(1., .72, .28) * smoothstep(.035, .0, edge) * (.16 + .4 * uFlow);
  vec2 uvc = (cell + .5) / 8.0;
  vec4 ctl = texture2D(uControl, uvc), mk = texture2D(uMarks, uvc);
  // Control heat: gold for Gold's attacks, violet for Obsidian's; contested squares are hatched.
  vec3 heat = vec3(1., .7, .22) * ctl.r + vec3(.55, .32, 1.) * ctl.g;
  float contested = step(.01, ctl.r) * step(.01, ctl.g) * step(.5, fract((g.x + g.y) * 4.));
  col = mix(col, col * .45 + heat * 1.1, uOverlay * clamp(ctl.r + ctl.g, 0., 1.) * .85);
  col = mix(col, vec3(1.), uOverlay * contested * .12);
  // Outposts: a gold (Gold) or violet (Obsidian) diamond.
  float dia = abs(f.x - .5) + abs(f.y - .5);
  float ring = smoothstep(.04, .0, abs(dia - .32));
  col = mix(col, vec3(1., .82, .4), uOverlay * mk.g * ring); col = mix(col, vec3(.7, .5, 1.), uOverlay * mk.b * ring);
  // Last move, selection, hover.
  if (same(cell, uLast.xy) || same(cell, uLast.zw)) col = mix(col, vec3(.95, .72, .28), .32);
  if (same(cell, uSel)) col = mix(col, vec3(.3, 1., .85), .45);
  if (same(cell, uHover)) col += vec3(.08, .12, .1);
  // Legal targets: dots (quiet) or corner brackets (captures).
  float dot = smoothstep(.15, .12, length(f - .5));
  float corners = step(.82, max(abs(f.x - .5), abs(f.y - .5)) * 2.) * step(.6, min(abs(f.x - .5), abs(f.y - .5)) * 2.);
  col = mix(col, vec3(.3, 1., .85), mk.r * (mk.r > .75 ? corners * .85 : dot * .75));
  // Premoves.
  col = mix(col, vec3(.65, .4, 1.), mk.a * .45);
  // Check: a pulsing red ring around the king.
  if (uCheck.z > 0. && same(cell, uCheck.xy)) {
    float r = length(f - .5), p = .5 + .5 * sin(uTime * 9.);
    col = mix(col, vec3(1., .12, .1), uCheck.z * (smoothstep(.5, .2, r) * .5 + smoothstep(.06, 0., abs(r - .3 - p * .12)) * .9));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/* ---------------- the stage ---------------- */
export function buildArena(scene, { LOW = false } = {}) {
  const root = new THREE.Group(); root.position.set(ARENA.x, ARENA.y, ARENA.z); scene.add(root);
  const shared = { uTime: { value: 0 }, uFlow: { value: 0 } };

  // Floating platform, gold rim and four light pillars down to the Sanctum.
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 6.6, .5, 64), new THREE.MeshStandardMaterial({ color: 0x07060b, metalness: .7, roughness: .3 }));
  platform.position.y = -.35; root.add(platform);
  const rimMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(2), toneMapped: false });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(7.4, .05, 8, 96), rimMat); rim.rotation.x = Math.PI / 2; rim.position.y = -.1; root.add(rim);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.08, .5, ARENA.y - 4, 8, 1, true), beamMat); const a = i * Math.PI / 2 + Math.PI / 4; b.position.set(Math.cos(a) * 6.4, -(ARENA.y - 4) / 2 - .5, Math.sin(a) * 6.4); root.add(b); }
  const glow = new THREE.PointLight(0xffe0b0, 14, 18, 1.6); glow.position.set(0, 6, 2); root.add(glow);
  const key = new THREE.DirectionalLight(0xfff2dc, .75); key.position.set(4, 10, 6); key.target = platform; root.add(key);

  // Frame with coordinates.
  const fc = document.createElement('canvas'); fc.width = fc.height = 1024;
  const frameTex = new THREE.CanvasTexture(fc); frameTex.colorSpace = THREE.SRGBColorSpace;
  function drawFrame(flip) {
    const g = fc.getContext('2d'); g.fillStyle = '#0a0810'; g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = '#d9a74a'; g.lineWidth = 6; g.strokeRect(14, 14, 996, 996); g.lineWidth = 2; g.strokeRect(54, 54, 916, 916);
    g.fillStyle = '#f0cf86'; g.font = '600 34px "Futura","Avenir Next",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = 1024 / 9.2;                            // canvas px per board unit
    for (let i = 0; i < 8; i++) {
      const c = (i - 3.5) * s + 512, file = FILES[i], rank = String(8 - i);
      g.fillText(file, c, 1024 - 28); g.fillText(file, c, 28);
      g.fillText(rank, 28, c); g.fillText(rank, 1024 - 28, c);
    }
    frameTex.needsUpdate = true;
  }
  drawFrame(false);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(9.2, .36, 9.2), [0, 1, 2, 3, 4, 5].map((i) => i === 2 ? new THREE.MeshStandardMaterial({ map: frameTex, roughness: .5, metalness: .4 }) : new THREE.MeshStandardMaterial({ color: 0x0a0810, metalness: .8, roughness: .3 })));
  frame.position.y = TOP - .19; root.add(frame);

  // Board squares.
  const ctlData = new Uint8Array(64 * 4), markData = new Uint8Array(64 * 4);
  const ctlTex = new THREE.DataTexture(ctlData, 8, 8, THREE.RGBAFormat); ctlTex.needsUpdate = true;
  const markTex = new THREE.DataTexture(markData, 8, 8, THREE.RGBAFormat); markTex.needsUpdate = true;
  const U = { uControl: { value: ctlTex }, uMarks: { value: markTex }, uLast: { value: new THREE.Vector4(-9, -9, -9, -9) }, uCheck: { value: new THREE.Vector3(-9, -9, 0) },
    uSel: { value: new THREE.Vector2(-9, -9) }, uHover: { value: new THREE.Vector2(-9, -9) }, uOverlay: { value: 0 }, uTime: shared.uTime, uFlow: shared.uFlow, uFlip: { value: 0 } };
  const boardGeo = new THREE.PlaneGeometry(8, 8); boardGeo.rotateX(-Math.PI / 2);
  const board = new THREE.Mesh(boardGeo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: boardVert, fragmentShader: boardFrag }));
  board.position.y = TOP + .001; root.add(board);
  const pickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Eval monolith beside the board: gold rises with White's chances.
  const evalU = { uW: { value: .5 }, uD: { value: 0 }, uTime: shared.uTime };
  const monolith = new THREE.Mesh(new THREE.BoxGeometry(.5, 8, .5), new THREE.ShaderMaterial({ uniforms: evalU, vertexShader: boardVert, fragmentShader: `
    varying vec2 vUv; uniform float uW; uniform float uD; uniform float uTime;
    void main(){ float y = vUv.y; vec3 c = y < uW ? vec3(1.,.76,.32) : vec3(.05,.04,.09);
      float dl = abs(y - uW); c = mix(c, vec3(.75), smoothstep(uD * .5, 0., dl) * step(.001, uD));
      c += vec3(1.,.8,.4) * smoothstep(.012, 0., dl) * (1.2 + .4 * sin(uTime * 4.));
      gl_FragColor = vec4(c, 1.); }` }));
  monolith.position.set(5.2, 4.2, 0); root.add(monolith);

  /* ---------- pieces ---------- */
  const geos = {}; for (const t of 'pnbrqk') geos[t] = pieceGeometry(t);
  const mats = { w: kintsugi(0xb9ab90, { rough: .42, metal: .05, shared }), b: kintsugi(0x0c0b12, { rough: .12, metal: .35, shared }) };
  const pieceGroup = new THREE.Group(); root.add(pieceGroup);
  let pieces = [];
  function spawn(type, color, square, rise = true) {
    const m = new THREE.Mesh(geos[type], mats[color]); m.castShadow = false;
    const [x, z] = squareXZ(square);
    const p = { mesh: m, type, color, square, pos: new THREE.Vector3(x, rise ? TOP - .8 : TOP, z), vel: new THREE.Vector3(), target: new THREE.Vector3(x, TOP, z), squash: 0, moving: false };
    m.position.copy(p.pos); if (type === 'n') m.rotation.y = color === 'w' ? 0 : Math.PI;
    pieceGroup.add(m); pieces.push(p); return p;
  }
  function removePiece(p) { pieceGroup.remove(p.mesh); pieces = pieces.filter((q) => q !== p); }
  function setTarget(p, square) { const [x, z] = squareXZ(square); p.square = square; p.target.set(x, TOP, z); p.moving = true; }
  const fenMap = (fen) => {
    const out = {}; const rows = fen.split(' ')[0].split('/');
    rows.forEach((row, i) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) f += +ch; else { out[FILES[f] + (8 - i)] = { type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' }; f++; } } });
    return out;
  };
  /**
   * Brings the pieces to `fen`. With a verbose chess.js move, animates it exactly
   * (castling rook, en passant, promotion, capture shatter); otherwise moved pieces glide.
   */
  function setPosition(fen, move = null) {
    if (move) {
      const mover = pieces.find((p) => p.square === move.from);
      const capSq = move.flags?.includes('e') ? move.to[0] + move.from[1] : move.to;
      const victim = move.captured ? pieces.find((p) => p.square === capSq && p !== mover) : null;
      if (victim) { shatter(victim); removePiece(victim); }
      if (mover) { setTarget(mover, move.to); if (move.promotion) { mover.type = move.promotion; mover.mesh.geometry = geos[move.promotion]; } }
      if (move.flags?.includes('k') || move.flags?.includes('q')) {
        const r = move.color === 'w' ? '1' : '8', [rf, rt] = move.flags.includes('k') ? ['h' + r, 'f' + r] : ['a' + r, 'd' + r];
        const rook = pieces.find((p) => p.square === rf); if (rook) setTarget(rook, rt);
      }
    }
    const want = fenMap(fen), keep = new Set(), free = [];
    for (const p of pieces) { const w = want[p.square]; if (w && w.type === p.type && w.color === p.color && !keep.has(p.square)) keep.add(p.square); else free.push(p); }
    const missing = Object.entries(want).filter(([s]) => !keep.has(s));
    for (const [s, w] of missing) {
      let best = null, bd = 1e9; const [x, z] = squareXZ(s);
      for (const p of free) if (p.type === w.type && p.color === w.color) { const d = Math.hypot(p.target.x - x, p.target.z - z); if (d < bd) { bd = d; best = p; } }
      if (best) { free.splice(free.indexOf(best), 1); setTarget(best, s); } else spawn(w.type, w.color, s);
    }
    for (const p of free) removePiece(p);
  }
  function pieceAt(square) { return pieces.find((p) => p.square === square) || null; }
  function lift(square, on) { const p = pieceAt(square); if (p) { p.lifted = on; } }

  /* ---------- capture shatter ---------- */
  const SHARDS = LOW ? 160 : 400;
  const shardGeo = new THREE.TetrahedronGeometry(.08);
  const shardMesh = new THREE.InstancedMesh(shardGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .6, roughness: .25, emissive: 0x3a2400 }), SHARDS);
  shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shardMesh.count = 0; shardMesh.frustumCulled = false; root.add(shardMesh);
  const shards = []; let shardHead = 0;
  const dustGeo = new THREE.BufferGeometry(); const dustPos = new Float32Array(240 * 3); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffc860, size: .07, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; root.add(dust);
  const dustVel = new Float32Array(240 * 3); let dustLife = 0;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3();
  const shardCol = { w: new THREE.Color(0xe8dcc2), b: new THREE.Color(0x15131c) };
  function shatter(p) {
    const n = Math.min(48, SHARDS), at = p.mesh.position;
    for (let i = 0; i < n; i++) {
      const k = shardHead++ % SHARDS, a = Math.random() * Math.PI * 2, up = 1.5 + Math.random() * 3.5, out = 1 + Math.random() * 2.6;
      shards[k] = { p: new THREE.Vector3(at.x + (Math.random() - .5) * .3, TOP + Math.random() * .8, at.z + (Math.random() - .5) * .3), v: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, 0), life: 1.4 + Math.random() * .6 };
      shardMesh.setColorAt(k, i % 5 === 0 ? GOLD : shardCol[p.color]);
    }
    if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;
    for (let i = 0; i < 240; i++) { dustPos[i * 3] = at.x; dustPos[i * 3 + 1] = TOP + .4; dustPos[i * 3 + 2] = at.z; const a = Math.random() * 6.283, s = Math.random() * 3; dustVel[i * 3] = Math.cos(a) * s; dustVel[i * 3 + 1] = Math.random() * 3; dustVel[i * 3 + 2] = Math.sin(a) * s; }
    dustLife = 1.6; juice.hitstop(45); juice.addTrauma(.45);
  }

  /* ---------- juice: hit-stop + trauma ---------- */
  const juice = { frozenUntil: 0, trauma: 0, hitstop(ms) { this.frozenUntil = Math.max(this.frozenUntil, performance.now() + ms); }, addTrauma(k) { this.trauma = Math.min(1, this.trauma + k); } };

  /* ---------- filaments, PV holograms, arrows ---------- */
  const filGroup = new THREE.Group(); root.add(filGroup);
  const labelCache = {};
  function label(text, colour) {
    const k = text + colour.getHexString(); if (labelCache[k]) return labelCache[k];
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.font = '700 34px "Futura","Avenir Next",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#' + colour.getHexString(); g.shadowBlur = 14; g.fillStyle = '#fff'; g.fillText(text.replace('_', ' '), 128, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (labelCache[k] = t);
  }
  const flowMat = (colour, opacity = .9) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: colour }, uTime: shared.uTime, uO: { value: opacity } }, vertexShader: boardVert,
    fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uTime; uniform float uO; void main(){ float d = fract(vUv.x * 6. - uTime * 1.4); float a = (.35 + .65 * smoothstep(.0,.15,d) * smoothstep(.6,.3,d)) * uO; gl_FragColor = vec4(uC * 2.2, a); }' });
  function clearGroup(g) { for (const c of [...g.children]) { g.remove(c); c.geometry?.dispose?.(); if (c.material && !c.material.userData.keep) c.material.dispose?.(); } }
  function arcPoints(path, height) {
    const pts = path.map((s) => { const [x, z] = squareXZ(s); return new THREE.Vector3(x, TOP + height, z); });
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = a.clone().add(b).multiplyScalar(.5); m.y += .3 + a.distanceTo(b) * .18; out.push(m, b); }
    return out;
  }
  function setFilaments(list) {
    clearGroup(filGroup);
    for (const f of list.slice(0, 10)) {
      const colour = FIL_COLOURS[f.type] || GOLD;
      const curve = new THREE.CatmullRomCurve3(arcPoints(f.path, .9));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, f.type === 'PIN' && f.absolute ? .05 : .035, 6, false), flowMat(colour));
      filGroup.add(tube);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(f.type, colour), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.position.copy(curve.getPoint(.5)).add(new THREE.Vector3(0, .35, 0)); sp.scale.set(1.4, .35, 1); filGroup.add(sp);
    }
  }
  const pvGroup = new THREE.Group(); root.add(pvGroup);
  const ghostMat = { w: new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }), b: new THREE.MeshBasicMaterial({ color: 0x9a7bff, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }) };
  ghostMat.w.userData.keep = ghostMat.b.userData.keep = true;
  /** SovereignChronicle: the engine's main line as ghost pieces on numbered arcs. */
  function setPV(fen, uci, Chess) {
    clearGroup(pvGroup); if (!uci || !uci.length) return;
    const g = new Chess(fen);
    uci.slice(0, 5).forEach((u, i) => {
      let mv; try { mv = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); } catch { mv = null; } if (!mv) return;
      const fade = 1 - i * .16, colour = mv.color === 'w' ? GOLD : new THREE.Color(.6, .48, 1);
      const curve = new THREE.QuadraticBezierCurve3(...(() => { const [ax, az] = squareXZ(mv.from), [bx, bz] = squareXZ(mv.to); return [new THREE.Vector3(ax, TOP + .15, az), new THREE.Vector3((ax + bx) / 2, TOP + 1 + i * .25, (az + bz) / 2), new THREE.Vector3(bx, TOP + .15, bz)]; })());
      pvGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .025, 5, false), flowMat(colour, .8 * fade)));
      const ghost = new THREE.Mesh(geos[mv.promotion || mv.piece], ghostMat[mv.color]); const [x, z] = squareXZ(mv.to); ghost.position.set(x, TOP + .02, z); ghost.scale.setScalar(.92); pvGroup.add(ghost);
      const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(String(i + 1), colour), transparent: true, depthWrite: false })); n.position.set(x, TOP + 1.35, z); n.scale.set(1.1, .28, 1); pvGroup.add(n);
    });
  }
  const arrowGroup = new THREE.Group(); root.add(arrowGroup);
  function arrow(from, to, colour, width, opacity) {
    const [ax, az] = squareXZ(from), [bx, bz] = squareXZ(to), len = Math.hypot(bx - ax, bz - az);
    const s = new THREE.Shape(), w = width / 2, hl = Math.min(.45, len * .4);
    s.moveTo(-w, 0); s.lineTo(-w, len - hl); s.lineTo(-w * 2.4, len - hl); s.lineTo(0, len); s.lineTo(w * 2.4, len - hl); s.lineTo(w, len - hl); s.lineTo(w, 0); s.closePath();
    const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    // The shape points down local -z after rotateX; turn it to face the destination.
    m.position.set(ax, TOP + .02, az);
    m.rotation.y = Math.atan2(-(bx - ax), -(bz - az));
    return m;
  }
  /** arrows: [{from,to,kind:'book'|'premove'|'hint', weight 0..1}] */
  function setArrows(list) {
    clearGroup(arrowGroup);
    for (const a of list) arrowGroup.add(arrow(a.from, a.to, a.kind === 'premove' ? 0xa070ff : a.kind === 'hint' ? 0x4cf0d0 : 0xffc45a, .08 + .14 * (a.weight ?? .5), a.kind === 'book' ? .25 + .5 * (a.weight ?? .5) : .7));
  }

  /* ---------- marks ---------- */
  function setControl(map) {
    for (let i = 0; i < 64; i++) { ctlData[i * 4] = Math.min(255, map[i] * 90); ctlData[i * 4 + 1] = Math.min(255, map[64 + i] * 90); }
    ctlTex.needsUpdate = true;
  }
  function setMarks({ legal = [], captures = [], outposts = { w: [], b: [] }, premoves = [] } = {}) {
    markData.fill(0);
    const put = (s, ch, v) => { const [f, r] = cellOf(s); markData[(r * 8 + f) * 4 + ch] = v; };
    legal.forEach((s) => put(s, 0, 150)); captures.forEach((s) => put(s, 0, 255));
    outposts.w.forEach((s) => put(s, 1, 255)); outposts.b.forEach((s) => put(s, 2, 255));
    premoves.forEach((m) => { put(m.from, 3, 200); put(m.to, 3, 255); });
    markTex.needsUpdate = true;
  }
  const cellVec = (s) => s ? new THREE.Vector2(...cellOf(s)) : new THREE.Vector2(-9, -9);
  function setLast(from, to) { const a = cellVec(from), b = cellVec(to); U.uLast.value.set(a.x, a.y, b.x, b.y); }
  function setCheck(square) { const c = cellVec(square); U.uCheck.value.set(c.x, c.y, square ? 1 : 0); if (square) juice.addTrauma(.3); }
  function setSelect(square) { U.uSel.value.copy(cellVec(square)); }
  function setHover(square) { U.uHover.value.copy(cellVec(square)); }
  let overlayGoal = 0;
  function overlay(on) { overlayGoal = on ? 1 : 0; }
  const evalGoal = { w: .5, d: 0 };
  function setEval(whiteShare, drawShare = 0) { evalGoal.w = whiteShare; evalGoal.d = drawShare; }
  function setFlow(f) { shared.uFlow.value = f; }

  /* ---------- picking ---------- */
  const tmpV = new THREE.Vector3(), inv = new THREE.Matrix4();
  function squareFromRay(ray) {
    inv.copy(root.matrixWorld).invert();
    const local = ray.ray.clone().applyMatrix4(inv);
    pickPlane.constant = -TOP;
    if (!local.intersectPlane(pickPlane, tmpV)) return null;
    const f = Math.floor(tmpV.x + 4), r = Math.floor(4 - tmpV.z);
    return f >= 0 && f < 8 && r >= 0 && r < 8 ? FILES[f] + (r + 1) : null;
  }

  /* ---------- camera rigs + director ---------- */
  const director = { enabled: true, shot: null };
  function cue(kind, square) {
    if (!director.enabled || !square) return;
    const dur = kind === 'mate' ? 3.2 : kind === 'check' ? 1.3 : 1.5;
    director.shot = { kind, square, t: 0, dur, a0: Math.random() * Math.PI * 2 };
    if (kind === 'mate') juice.addTrauma(1);
  }
  /** World-space pose for the arena camera. view: 'player' | 'top'; side: 'w' | 'b'. */
  function cameraPose(view, side, out = { pos: new THREE.Vector3(), target: new THREE.Vector3() }) {
    const s = side === 'b' ? -1 : 1;
    if (view === 'top') { out.pos.set(0, 14, -.9 * s + .0001 * s); out.target.set(0, TOP, -.9 * s); }
    else if (view === 'broadcast') { out.pos.set(9.5 * s, 7.5, 9.5 * s); out.target.set(0, TOP, 0); }
    else { out.pos.set(0, 7.6, 8.8 * s); out.target.set(0, TOP - .4, .7 * s); }
    const sh = director.shot;
    if (sh && view !== 'top') {
      const [x, z] = squareXZ(sh.square), k = Math.min(1, sh.t / sh.dur), e = Math.sin(k * Math.PI);
      const a = sh.a0 + k * (sh.kind === 'mate' ? 2.2 : 1.1), r = sh.kind === 'mate' ? 3.2 : 4.2;
      const cine = new THREE.Vector3(x + Math.cos(a) * r, TOP + 1.6 + (sh.kind === 'mate' ? .4 : 1), z + Math.sin(a) * r);
      out.pos.lerp(cine, e); out.target.lerp(new THREE.Vector3(x, TOP + .4, z), e);
    }
    out.pos.applyMatrix4(root.matrixWorld); out.target.applyMatrix4(root.matrixWorld);
    // Trauma: shake grows with the square of trauma.
    const tr = juice.trauma * juice.trauma, t = performance.now() / 1000;
    if (tr > .001) { out.pos.x += Math.sin(t * 47) * tr * .28; out.pos.y += Math.sin(t * 53 + 1) * tr * .22; out.target.x += Math.sin(t * 41 + 2) * tr * .12; }
    out.roll = Math.sin(t * 37) * tr * .05;
    return out;
  }

  /* ---------- frame ---------- */
  const K = 140, C = 2 * Math.sqrt(K) * .8;
  function update(t, dtRaw) {
    shared.uTime.value = t;
    const frozen = performance.now() < juice.frozenUntil, dt = frozen ? 0 : dtRaw;
    juice.trauma = Math.max(0, juice.trauma - dtRaw * 1.5);
    if (director.shot) { director.shot.t += dt; if (director.shot.t >= director.shot.dur) director.shot = null; }
    U.uOverlay.value += (overlayGoal - U.uOverlay.value) * Math.min(1, dtRaw * 8);
    evalU.uW.value += (evalGoal.w - evalU.uW.value) * Math.min(1, dtRaw * 3); evalU.uD.value += (evalGoal.d - evalU.uD.value) * Math.min(1, dtRaw * 3);
    for (const p of pieces) {
      const dx = p.target.x - p.pos.x, dz = p.target.z - p.pos.z, far = Math.hypot(dx, dz);
      const liftY = p.lifted ? .45 : far > .04 ? Math.min(1.1, .25 + far * .22) : 0;
      const ty = p.target.y + liftY;
      // Critically-damped-ish springs per axis.
      p.vel.x += (dx * K - p.vel.x * C) * dt; p.vel.z += (dz * K - p.vel.z * C) * dt; p.vel.y += ((ty - p.pos.y) * K - p.vel.y * C) * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.moving && far < .04 && Math.abs(p.pos.y - p.target.y) < .03) { p.moving = false; p.squash = 1; }
      p.squash = Math.max(0, p.squash - dt * 5);
      const sq = Math.sin(p.squash * Math.PI) * .16;
      p.mesh.position.copy(p.pos); p.mesh.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6);
    }
    let alive = 0;
    for (let k = 0; k < SHARDS; k++) {
      const s = shards[k]; if (!s || s.life <= 0) continue;
      s.life -= dt; s.v.y -= 9 * dt; s.p.addScaledVector(s.v, dt);
      if (s.p.y < TOP) { s.p.y = TOP; s.v.y *= -.35; s.v.x *= .7; s.v.z *= .7; }
      s.r.x += dt * 8; s.r.y += dt * 6;
      tmpQ.setFromEuler(tmpE.set(s.r.x, s.r.y, 0)); tmpS.setScalar(Math.max(0, Math.min(1, s.life)));
      tmpM.compose(s.p, tmpQ, tmpS); shardMesh.setMatrixAt(k, tmpM); alive = Math.max(alive, k + 1);
    }
    shardMesh.count = alive; shardMesh.instanceMatrix.needsUpdate = true;
    if (dustLife > 0) {
      dustLife -= dt; dust.material.opacity = Math.max(0, dustLife / 1.6);
      for (let i = 0; i < 240; i++) { dustVel[i * 3 + 1] -= 2.5 * dt; for (let a = 0; a < 3; a++) dustPos[i * 3 + a] += dustVel[i * 3 + a] * dt; }
      dustGeo.attributes.position.needsUpdate = true;
    }
    rimMat.color.copy(GOLD).multiplyScalar(1.1 + shared.uFlow.value * 2.5 + Math.sin(t * 2) * .2);
    filGroup.visible = filGroup.children.length > 0;
  }

  function setOrientation(side) { drawFrame(side === 'b'); }
  return { root, board, monolith, juice, director, pieces: () => pieces, setPosition, pieceAt, lift, squareFromRay, setControl, setMarks, setLast, setCheck, setSelect, setHover, overlay,
    setEval, setFlow, setFilaments, setPV, setArrows, cue, cameraPose, update, setOrientation, shatter: (square) => { const p = pieceAt(square); if (p) shatter(p); } };
}
