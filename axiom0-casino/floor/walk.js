/**
 * THE WALKTHROUGH — first-person Blueback casino, full house.
 *
 * Built from Howard's pasted Three.js starter (pointer lock + WASD +
 * crosshair), originally pinned to three@0.160.0/build/three.module.js
 * and served locally. The house is now a walled, painted hall roughly
 * 60 m × 68 m: marble foyer, carpeted Casino Floor with the TV Lounge
 * and ELI Studio, an archway into the Table Pit (blackjack, poker,
 * craps, roulette, baccarat — Howard dealing at every table from his
 * dealer portrait), and the Blueback Bar on a wood floor at the back.
 * Ezmerelda moves through every room as hostess; walk up to her and she
 * checks on you. The Oracle watches from the rafters.
 *
 * Surfaces (paint, damask, wainscot, carpet, marble, wood) are drawn on
 * canvases at load — no extra downloads, CSP-safe (img-src 'self' data:).
 * Phone fallback: drag to look, on-screen move buttons, jump buttons.
 * Pointer lock/WASD are desktop-only and never required.
 * prefers-reduced-motion: ambient animation holds still.
 */
import * as THREE from './three.module.js';

const stage = document.getElementById('walkStage');
const hint = document.getElementById('walkHint');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Hall bounds (meters). Player starts in the foyer facing the portals.
const HALL = { x0: -30, x1: 30, z0: -44, z1: 24, h: 9 };
const DIVIDER_Z = -12, ARCH = 6;
const JUMPS = {
  foyer: [0, 20, 0], floor: [0, 2.5, 0], pit: [0, -14.5, 0], bar: [0, -34, 0],
};

let started = false;
let renderer, scene, camera, clock;
let yaw = 0, pitch = 0;
const keys = {};
const moveHeld = {};
let ezmerelda, oriole, tvScreen, roulette, meterBars = [];
const dealers = [];
const obstacles = []; // {x, z, r} circles the player cannot walk into
const player = new THREE.Vector3(0, 1.7, 20);
const portals = [];
const ray = new THREE.Raycaster();
const portalAim = new THREE.Vector2(0, 0);
let lastEzAsk = -1e9;

/* ---------- canvas surfaces: paint, carpet, marble, wood ---------- */

function canvasTex(w, h, draw, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  return t;
}

// Painted wall: satin paint with a faint damask, gold chair rail, dark
// wood wainscot panels, crown molding. One texture = full wall height.
function wallTexture(paint, damask) {
  return canvasTex(512, 1024, (g, w, h) => {
    const rail = h * 0.66;
    const grad = g.createLinearGradient(0, 0, 0, rail);
    grad.addColorStop(0, shade(paint, -0.25)); grad.addColorStop(1, paint);
    g.fillStyle = grad; g.fillRect(0, 0, w, rail);
    // damask motif, two staggered rows per tile
    g.strokeStyle = damask; g.fillStyle = damask; g.lineWidth = 3; g.globalAlpha = 0.28;
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 3; col++) {
        const cx = col * 256 + (row % 2 ? 128 : 0), cy = 70 + row * 110;
        g.beginPath();
        g.moveTo(cx, cy - 44); g.bezierCurveTo(cx + 40, cy - 20, cx + 40, cy + 20, cx, cy + 44);
        g.bezierCurveTo(cx - 40, cy + 20, cx - 40, cy - 20, cx, cy - 44); g.stroke();
        g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(cx - 26, cy); g.quadraticCurveTo(cx, cy - 16, cx + 26, cy); g.stroke();
      }
    }
    g.globalAlpha = 1;
    // crown molding
    g.fillStyle = '#c9a052'; g.fillRect(0, 0, w, 14);
    g.fillStyle = '#5a3f1c'; g.fillRect(0, 14, w, 6);
    // chair rail
    g.fillStyle = '#e0b35f'; g.fillRect(0, rail - 10, w, 14);
    g.fillStyle = '#6b4a1f'; g.fillRect(0, rail + 4, w, 4);
    // wainscot wood panels
    const wood = g.createLinearGradient(0, rail, 0, h);
    wood.addColorStop(0, '#3b2414'); wood.addColorStop(1, '#22140b');
    g.fillStyle = wood; g.fillRect(0, rail + 8, w, h - rail - 8);
    for (let i = 0; i < 2; i++) {
      const x = 22 + i * 256, y = rail + 34, pw = 212, ph = h - rail - 90;
      g.strokeStyle = '#1a0e06'; g.lineWidth = 6; g.strokeRect(x, y, pw, ph);
      g.strokeStyle = '#8a6232'; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, pw - 12, ph - 12);
    }
    // baseboard
    g.fillStyle = '#120a05'; g.fillRect(0, h - 30, w, 30);
    g.fillStyle = '#b48a43'; g.fillRect(0, h - 32, w, 3);
  });
}

// Casino carpet: deep base, medallions, swirls and confetti flecks.
function carpetTexture(base, a, b, repeat) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const medal = (cx, cy, r) => {
      g.strokeStyle = a; g.lineWidth = 7;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = b; g.lineWidth = 4;
      for (let k = 0; k < 8; k++) {
        const t = k * Math.PI / 4;
        g.beginPath(); g.moveTo(cx, cy);
        g.quadraticCurveTo(cx + Math.cos(t + .5) * r * .9, cy + Math.sin(t + .5) * r * .9,
          cx + Math.cos(t) * r * .75, cy + Math.sin(t) * r * .75);
        g.stroke();
      }
      g.fillStyle = a; g.beginPath(); g.arc(cx, cy, r * .18, 0, Math.PI * 2); g.fill();
    };
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) medal(x, y, 92);
    g.strokeStyle = b; g.lineWidth = 3; g.globalAlpha = .7;
    for (const [x, y, s] of [[w / 2, 0, 1], [0, h / 2, -1], [w / 2, h, -1], [w, h / 2, 1]]) {
      g.beginPath(); g.moveTo(x - 70, y); g.bezierCurveTo(x - 30, y + 50 * s, x + 30, y - 50 * s, x + 70, y); g.stroke();
    }
    g.globalAlpha = 1;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 380; i++) {
      g.fillStyle = [a, b, '#ffffff'][i % 3]; g.globalAlpha = .35;
      g.fillRect(rnd() * w, rnd() * h, 3, 3);
    }
    g.globalAlpha = 1;
  }, repeat, repeat);
}

function marbleTexture(repeat) {
  return canvasTex(512, 512, (g, w, h) => {
    const s = w / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.fillStyle = (i + j) % 2 ? '#e9e2d3' : '#1b1a1f';
      g.fillRect(i * s, j * s, s, s);
    }
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.lineWidth = 1.4;
    for (let v = 0; v < 40; v++) {
      g.strokeStyle = v % 2 ? 'rgba(120,110,95,.35)' : 'rgba(200,170,110,.28)';
      g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rnd() - .4) * 60; y += (rnd() - .5) * 60; g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = '#b8924a'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
    }
  }, repeat, repeat);
}

function woodTexture(rx, ry) {
  return canvasTex(512, 512, (g, w, h) => {
    const rows = 8, rh = h / rows;
    let seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 180;
      for (let x = -off; x < w; x += 360) {
        const tone = 70 + rnd() * 30;
        g.fillStyle = `rgb(${tone + 40},${tone + 8},${tone - 25})`;
        g.fillRect(x, r * rh, 358, rh - 2);
        g.strokeStyle = 'rgba(40,20,8,.35)'; g.lineWidth = 1;
        for (let k = 0; k < 5; k++) {
          g.beginPath(); const y = r * rh + 6 + k * (rh / 5);
          g.moveTo(x, y); g.bezierCurveTo(x + 120, y + 4, x + 240, y - 4, x + 358, y); g.stroke();
        }
      }
    }
  }, rx, ry);
}

function ceilingTexture(rx, ry) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#120f1a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1c1828'; g.fillRect(24, 24, w - 48, h - 48);
    g.strokeStyle = '#a07a3a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.strokeStyle = '#6a4f25'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48);
  }, rx, ry);
}

function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, k * 0.5);
  return '#' + c.getHexString();
}

/* ---------- small builders ---------- */

function textSprite(text, color, size, wide = 4.4) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(10,12,20,0.85)';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = color; ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = color;
  ctx.font = 'bold ' + (size || 44) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
  return new THREE.Mesh(new THREE.PlaneGeometry(wide, wide / 4), mat);
}

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.15, ...opts });
}

function box(w, h, d, color, x, y, z, emissive) {
  const m = mat(color, { emissive: emissive || 0x000000, emissiveIntensity: emissive ? 0.9 : 0 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

function floorPlane(w, d, x, z, material, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
  scene.add(m);
  return m;
}

// Wall segment along X (facing ±z) or along Z (facing ±x). Painted on
// both faces; texture repeats once per ~6 m so the damask stays in scale.
function wall(x1, z1, x2, z2, paintTex, height = HALL.h, y0 = 0) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const t = paintTex.clone(); t.needsUpdate = true;
  t.repeat.set(Math.max(1, len / 6), height / HALL.h);
  t.offset.set(0, 1 - height / HALL.h);
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, height, 0.35),
    [mat(0x2a1c12), mat(0x2a1c12), mat(0x2a1c12), mat(0x2a1c12),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 })]);
  m.position.set((x1 + x2) / 2, y0 + height / 2, (z1 + z2) / 2);
  m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
  scene.add(m);
  return m;
}

function column(x, z) {
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, HALL.h, 20), mat(0x2b1d2e, { roughness: .4 }));
  shaft.position.set(x, HALL.h / 2, z); scene.add(shaft);
  for (const y of [0.2, HALL.h - 0.3, 3.2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 10, 28),
      mat(0xd4a850, { metalness: .8, roughness: .3, emissive: 0x3a2508, emissiveIntensity: .6 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, y, z); scene.add(ring);
  }
  obstacles.push({ x, z, r: 0.75 });
}

function chandelier(x, z, scale = 1) {
  const g = new THREE.Group();
  const gold = mat(0xd9ad55, { metalness: .85, roughness: .25, emissive: 0x4a3008, emissiveIntensity: .5 });
  const crystal = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffcf7a, emissiveIntensity: 1.5 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.4, 6), gold); rod.position.y = .7; g.add(rod);
  for (const [r, y, n] of [[1.2, 0, 14], [.8, -.35, 10], [.4, -.7, 6]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .04, 8, 36), gold);
    ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(.09), crystal);
      drop.position.set(Math.cos(t) * r, y - .16, Math.sin(t) * r); g.add(drop);
    }
  }
  g.scale.setScalar(scale);
  g.position.set(x, HALL.h - 1.6 * scale, z);
  scene.add(g);
  return g;
}

/* ---------- Howard the dealer (from his portrait) ---------- */

let dealerTexture = null;
const dealerWaiting = [];
function loadDealerTexture() {
  if (!window.Axiom0DealerPortrait) return;
  const img = new Image();
  img.onload = () => {
    // Cut the bust out of the portrait: head oval, neck and shoulders.
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 512, 512);
    const mask = document.createElement('canvas');
    mask.width = mask.height = 512;
    const m = mask.getContext('2d');
    if ('filter' in m) m.filter = 'blur(3px)';
    m.fillStyle = '#fff';
    m.beginPath(); m.ellipse(243, 222, 122, 160, 0, 0, Math.PI * 2); m.fill();
    m.fillRect(190, 300, 110, 110);
    m.beginPath();
    m.moveTo(14, 512); m.bezierCurveTo(20, 420, 90, 372, 245, 368);
    m.bezierCurveTo(400, 372, 470, 420, 498, 512); m.closePath(); m.fill();
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(mask, 0, 0);
    dealerTexture = new THREE.CanvasTexture(c);
    dealerTexture.colorSpace = THREE.SRGBColorSpace;
    dealerWaiting.splice(0).forEach((fn) => fn());
  };
  img.src = window.Axiom0DealerPortrait;
}

// A dealer standing at (x, z) facing `face` radians (0 = toward +z).
function makeDealer(x, z, face, label) {
  const g = new THREE.Group();
  const black = mat(0x15151b, { roughness: .55 });
  const shirt = mat(0xf2efe8, { roughness: .6 });
  const legs = new THREE.Mesh(new THREE.BoxGeometry(.5, .95, .3), black); legs.position.y = .48; g.add(legs);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(.74, .62, .34), black); torso.position.y = 1.26; g.add(torso);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(.2, .6), shirt); front.position.set(0, 1.27, .175); g.add(front);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.16, .62, .2), shirt);
    arm.position.set(s * .44, 1.18, .08); arm.rotation.x = -.5; g.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), mat(0x6b4a36));
    hand.position.set(s * .44, .97, .3); g.add(hand);
  }
  const bust = new THREE.Mesh(new THREE.PlaneGeometry(.92, .92),
    new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .35, color: 0xffffff }));
  bust.position.set(0, 1.98, .02);
  bust.visible = false;
  g.add(bust);
  const apply = () => { bust.material.map = dealerTexture; bust.material.needsUpdate = true; bust.visible = true; };
  if (dealerTexture) apply(); else dealerWaiting.push(apply);
  if (label) {
    const tag = textSprite(label, '#ffd28a', 34, 2.2);
    tag.position.set(0, 2.78, 0); g.add(tag);
  }
  g.position.set(x, 0, z);
  g.rotation.y = face;
  g.userData = { face, x, z, phase: Math.random() * 6, bust };
  scene.add(g);
  dealers.push(g);
  return g;
}

/* ---------- tables ---------- */

const felt = (c) => mat(c, { roughness: .95 });
const rail = mat(0x3a2414, { roughness: .45, metalness: .2 });

function clickable(mesh, href, name) {
  mesh.userData.href = href; mesh.userData.name = name;
  portals.push(mesh);
}

function tableSign(text, color, x, z) {
  const s = textSprite(text, color, 36, 3.6);
  s.position.set(x, 4.4, z); scene.add(s);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.2, .5, 24, 1, true),
    mat(0x0d2a20, { emissive: 0x0c3a1e, emissiveIntensity: .7, side: THREE.DoubleSide }));
  lamp.position.set(x, 3.4, z); scene.add(lamp);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(.9, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
  glow.rotation.x = Math.PI / 2; glow.position.set(x, 3.16, z); scene.add(glow);
}

function halfMoonTable(x, z, game, name, color) {
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, .14, 40, 1, false, -Math.PI / 2, Math.PI), felt(color));
  top.position.set(x, 1.0, z); scene.add(top);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(1.8, .09, 10, 40, Math.PI), rail);
  edge.rotation.x = -Math.PI / 2; edge.rotation.z = Math.PI; edge.position.set(x, 1.06, z); scene.add(edge);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, .9, 40, 1, false, -Math.PI / 2, Math.PI), rail);
  base.position.set(x, .45, z); scene.add(base);
  for (let i = 0; i < 5; i++) {
    const t = Math.PI * (0.15 + i * 0.175);
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(.24, .2, .75, 14), mat(0x6b1420));
    stool.position.set(x + Math.cos(t) * 2.35, .38, z + Math.sin(t) * 2.35); scene.add(stool);
  }
  clickable(top, '/room?game=' + game, name);
  makeDealer(x, z - .35, 0, 'HOWARD · DEALER');
  tableSign(name, '#9fe8bb', x, z + .6);
  obstacles.push({ x, z: z + .5, r: 2.2 });
}

function ovalTable(x, z, game, name, color, sx = 1.6, sz = 1) {
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, .14, 40), felt(color));
  top.scale.set(sx, 1, sz); top.position.set(x, 1.0, z); scene.add(top);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(1.5, .1, 10, 48), rail);
  edge.rotation.x = Math.PI / 2; edge.scale.set(sx, sz, 1); edge.position.set(x, 1.07, z); scene.add(edge);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, .92, 32), rail);
  base.scale.set(sx, 1, sz); base.position.set(x, .46, z); scene.add(base);
  clickable(top, '/room?game=' + game, name);
  obstacles.push({ x, z, r: 1.5 * Math.max(sx, sz) + .4 });
  return top;
}

/* ---------- scene ---------- */

function addGamePortals() {
  // Same premium four-panel artwork as the CSS gallery. The geometry is
  // navigation-only; it never participates in game math or settlement.
  const atlas = new THREE.TextureLoader().load('/media/rooms.webp', () => {
    portals.forEach(mesh => { if (mesh.material.map) mesh.material.map.needsUpdate = true; });
  });
  atlas.colorSpace = THREE.SRGBColorSpace;
  const rooms = [
    ['SAPPHIRE SLOTS', '/cabinet?mode=classic', -12, 0, .5, '#83baff'],
    ['BLACKJACK', '/room?game=blackjack', -4, .5, .5, '#9fe8bb'],
    ['RUBY CRAPS', '/room?game=craps', 4, 0, 0, '#ff9d9d'],
    ['COPPER DOMINOES', '/room?game=dominoes', 12, .5, 0, '#ffb454'],
  ];
  rooms.forEach(([name, href, x, u, v, color]) => {
    const texture = atlas.clone();
    texture.repeat.set(.5, .5); texture.offset.set(u, v);
    box(5.7, 3.5, .25, 0xb8860b, x, 2.2, 5.5);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.45, 3.25),
      new THREE.MeshBasicMaterial({ map: texture, color: 0xffffff }));
    mesh.position.set(x, 2.2, 5.66);
    clickable(mesh, href, name);
    scene.add(mesh);
    const sign = textSprite(name, color, 34);
    sign.position.set(x, 4.38, 5.67); scene.add(sign);
    obstacles.push({ x: x - 2, z: 5.5, r: .9 }, { x, z: 5.5, r: .9 }, { x: x + 2, z: 5.5, r: .9 });
  });
}

function buildShell() {
  const { x0, x1, z0, z1, h } = HALL, W = x1 - x0;
  // Floors: marble foyer, carpet on the floor and in the pit, wood at the bar.
  floorPlane(W, z1 - 8, 0, (z1 + 8) / 2, new THREE.MeshStandardMaterial({ map: marbleTexture(W / 8), roughness: .25, metalness: .1 }));
  floorPlane(W, 8 - DIVIDER_Z, 0, (8 + DIVIDER_Z) / 2, new THREE.MeshStandardMaterial({ map: carpetTexture('#4a0b16', '#d8a64a', '#2a7a72', W / 6), roughness: .96 }));
  floorPlane(W, DIVIDER_Z - (-37), 0, (DIVIDER_Z - 37) / 2, new THREE.MeshStandardMaterial({ map: carpetTexture('#0e2a2a', '#d8a64a', '#9b2238', W / 6), roughness: .96 }));
  floorPlane(W, -37 - z0, 0, (-37 + z0) / 2, new THREE.MeshStandardMaterial({ map: woodTexture(W / 8, 1), roughness: .5 }));
  // Gold runner from the foyer through the arch into the pit.
  floorPlane(3.2, 46, 0, -7, new THREE.MeshStandardMaterial({ color: 0x69111b, roughness: .5, emissive: 0x332200 }), .012);
  for (const x of [-1.61, 1.61]) floorPlane(.06, 46, x, -7, mat(0xb48a43, { emissive: 0x69452b, emissiveIntensity: .8 }), .016);

  // Paint: wine-red damask out front, emerald in the pit, plum at the bar.
  const wine = wallTexture('#5e1424', '#e9b766');
  const emerald = wallTexture('#0f3b33', '#e0c070');
  const plum = wallTexture('#3a1747', '#e7b8ff');
  wall(x0, z1, x1, z1, wine);                         // front (behind start)
  wall(x0, z1, x0, DIVIDER_Z, wine); wall(x1, z1, x1, DIVIDER_Z, wine);
  wall(x0, DIVIDER_Z, x0, z0, emerald); wall(x1, DIVIDER_Z, x1, z0, emerald);
  wall(x0, z0, x1, z0, plum);                         // back wall at the bar
  // Divider with a grand arch in the middle.
  wall(x0, DIVIDER_Z, -ARCH, DIVIDER_Z, wine);
  wall(ARCH, DIVIDER_Z, x1, DIVIDER_Z, wine);
  wall(-ARCH, DIVIDER_Z, ARCH, DIVIDER_Z, wine, h - 5.5, 5.5);  // lintel over the arch
  for (const x of [-ARCH, ARCH]) column(x, DIVIDER_Z);
  const archSign = textSprite('THE TABLE PIT', '#9fe8bb', 46, 5);
  archSign.position.set(0, 6.4, DIVIDER_Z + .2); scene.add(archSign);
  const back = archSign.clone(); back.position.z = DIVIDER_Z - .2; back.rotation.y = Math.PI; scene.add(back);

  // Ceiling with gold coffers.
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, z1 - z0),
    new THREE.MeshStandardMaterial({ map: ceilingTexture(W / 4, (z1 - z0) / 4), roughness: .9 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, h, (z1 + z0) / 2); scene.add(ceil);

  // Columns down the long sides; chandeliers in every zone.
  for (const z of [16, 0, -24, -36]) { column(-22, z); column(22, z); }
  chandelier(0, 15, 1.2); chandelier(-10, 0); chandelier(10, 0);
  chandelier(-12, -26); chandelier(12, -26); chandelier(0, -30, 1.3);

  // Foyer welcome sign over the start, facing the room.
  const welcome = textSprite('WELCOME TO BLUEBACK', '#ffd28a', 44, 6);
  welcome.position.set(0, 6.6, z1 - .3); welcome.rotation.y = Math.PI; scene.add(welcome);
}

function buildMainFloor() {
  const signs = [['ELI STUDIO', '#c4a8ff', 15], ['TV LOUNGE', '#83baff', -15]];
  signs.forEach(([text, color, x]) => {
    const s = textSprite(text, color);
    s.position.set(x, 5.6, DIVIDER_Z + .3); scene.add(s);
  });
  // Oracle Classic cabinets + Howard's center table.
  // Cabinets flank the arch so the runner stays clear.
  [-9.4, -7.2, 7.2, 9.4].forEach((x, i) => {
    const cab = box(1.7, 2.6, 0.9, 0x232942, x, 1.3, -8.5);
    box(1.4, 0.9, 0.1, 0xf7f2e4, x, 1.95, -8.0, i % 3 === 0 ? 0x665522 : 0x222211);
    box(1.4, 0.28, 0.1, 0xf5821f, x, 2.75, -8.0, 0x7a3c08);
    clickable(cab, '/cabinet?mode=classic', 'ORIOLE CLASSIC');
    obstacles.push({ x, z: -8.5, r: 1.1 });
  });
  box(4.6, 0.18, 1.8, 0x1d3a2a, 0, 1.02, -3.6);
  const t = box(4.6, 1.0, 1.8, 0x2c1e12, 0, 0.5, -3.6);
  clickable(t, '/room?game=blackjack', 'HOWARD\u2019S TABLE');
  obstacles.push({ x: -1.6, z: -3.6, r: 1.2 }, { x: 0, z: -3.6, r: 1.2 }, { x: 1.6, z: -3.6, r: 1.2 }, { x: 0, z: -5.2, r: .6 });
  makeDealer(0, -5.0, 0, 'HOWARD · YOUR DEALER');

  // TV Lounge (left).
  tvScreen = box(7.4, 4.2, 0.18, 0x0a1626, -15, 3.0, DIVIDER_Z + .45, 0x1d4d7a);
  const tvLabel = textSprite('BLUEBACK TV · CH 2 LIVE', '#83baff', 38);
  tvLabel.position.set(-15, 3.0, DIVIDER_Z + .6); scene.add(tvLabel);
  [-18, -15, -12].forEach((x) => {
    box(2.2, 0.55, 1.1, 0x2a1e3e, x, 0.45, -5.4);
    box(2.2, 0.8, 0.3, 0x2a1e3e, x, 0.95, -4.9);
    obstacles.push({ x, z: -5.2, r: 1.2 });
  });
  floorPlane(10, 6, -15, -7.5, felt(0x1d1530), .008);

  // ELI Studio (right): pad console and animated meters.
  box(5.6, 0.16, 1.6, 0x241a38, 15, 1.05, -7.6);
  box(5.6, 1.0, 1.6, 0x18122a, 15, .5, -7.6);
  obstacles.push({ x: 13, z: -7.6, r: 1.1 }, { x: 15, z: -7.6, r: 1.1 }, { x: 17, z: -7.6, r: 1.1 });
  const colors = [0xc4a8ff, 0x83baff, 0xffb454, 0xf5821f];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++)
    box(0.62, 0.1, 0.62, colors[r], 13.6 + c * 0.95, 1.18, -8.1 + r * 0.34, colors[r]);
  for (let i = 0; i < 8; i++) meterBars.push(box(0.3, 1, 0.12, 0x9fe8bb, 12.6 + i * 0.68, 2.4, DIVIDER_Z + .3, 0x1d5c38));
  const eliLabel = textSprite('ELI · DEMO PADS', '#c4a8ff', 40);
  eliLabel.position.set(15, 4.3, DIVIDER_Z + .3); scene.add(eliLabel);

  // String lights over the main floor.
  for (let i = 0; i < 34; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffb454, emissiveIntensity: 1.6 }));
    const k = i / 33;
    orb.position.set(-26 + k * 52, 7.4 - Math.sin(k * Math.PI * 5) * 0.4, 2.5);
    scene.add(orb);
  }
}

function buildPit() {
  halfMoonTable(-14, -20, 'blackjack', 'BLACKJACK', 0x135c3c);
  halfMoonTable(-14, -31, 'poker', 'FIVE-CARD DRAW', 0x1b4b6b);

  // Craps: long table with rail, Howard on the stick side.
  const craps = ovalTable(0, -22, 'craps', 'RUBY CRAPS', 0x14563c, 2.1, .9);
  for (const s of [-1, 1]) {
    const die = box(.18, .18, .18, 0xf6f2ea, s * .5, 1.18, -22);
    die.rotation.set(.3 * s, .6, .2);
  }
  void craps;
  makeDealer(0, -23.7, 0, 'HOWARD · STICKMAN');
  tableSign('RUBY CRAPS', '#ff9d9d', 0, -22);

  // Roulette with a spinning wheel.
  ovalTable(14, -20, 'roulette', 'GOLD ROULETTE', 0x175236, 1.5, .85);
  roulette = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.62, .5, .16, 37), mat(0x2b1408, { metalness: .4 }));
  roulette.add(bowl);
  for (let i = 0; i < 37; i++) {
    const t = i / 37 * Math.PI * 2;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(.09, .02, .16),
      mat(i === 0 ? 0x1c8a3c : i % 2 ? 0xb3122a : 0x111111));
    pocket.position.set(Math.cos(t) * .45, .09, Math.sin(t) * .45); pocket.rotation.y = -t;
    roulette.add(pocket);
  }
  const hub = new THREE.Mesh(new THREE.ConeGeometry(.12, .2, 12), mat(0xd9ad55, { metalness: .9, roughness: .2 }));
  hub.position.y = .16; roulette.add(hub);
  roulette.position.set(14 - 1.4, 1.15, -20); scene.add(roulette);
  makeDealer(14, -21.6, 0, 'HOWARD · CROUPIER');
  tableSign('GOLD ROULETTE', '#ffd28a', 14, -20);

  // Baccarat.
  ovalTable(14, -31, 'baccarat', 'ROUGE BACCARAT', 0x6b1424, 1.5, .9);
  makeDealer(14, -32.6, 0, 'HOWARD · DEALER');
  tableSign('ROUGE BACCARAT', '#ff9d9d', 14, -31);

  // Dominoes table near the arch.
  ovalTable(0, -31, 'dominoes', 'COPPER DOMINOES', 0x5a3a1c, 1.2, 1.2);
  for (let i = 0; i < 6; i++) box(.22, .04, .44, 0xf3eee2, -.6 + i * .25, 1.1, -31 + (i % 2 ? .2 : -.2));
  tableSign('COPPER DOMINOES', '#ffb454', 0, -31);
}

function buildBar() {
  const z = -41.2;
  const counter = box(18, 1.15, 1.1, 0x2a160b, 0, .58, z);
  box(18.4, .1, 1.4, 0x111018, 0, 1.2, z);              // black stone top
  box(18, .08, .05, 0xd9ad55, 0, 1.05, z + .56, 0x5a3a10);
  clickable(counter, 'drink', 'THE BLUEBACK BAR');
  obstacles.push(...Array.from({ length: 10 }, (_, i) => ({ x: -9 + i * 2, z, r: 1.2 })));
  // Back bar shelves with glowing bottles.
  for (let s = 0; s < 3; s++) {
    box(17, .06, .45, 0x3a2414, 0, 2 + s * .75, z - 2.4);
    for (let i = 0; i < 26; i++) {
      const c = [0x9fe8bb, 0xffb454, 0xc4a8ff, 0x83baff, 0xff9d9d][(i + s) % 5];
      const b = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .42, 10),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .45, transparent: true, opacity: .85 }));
      b.position.set(-8 + i * .64, 2.25 + s * .75, z - 2.4); scene.add(b);
    }
  }
  box(17.6, 3.2, .1, 0x1a1020, 0, 2.8, z - 2.7, 0x140a1e);
  for (let i = 0; i < 9; i++) {
    const x = -8 + i * 2;
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(.26, .22, .08, 16), mat(0x7a1626));
    stool.position.set(x, .8, z + 1.15); scene.add(stool);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .8, 8), mat(0xd9ad55, { metalness: .9 }));
    post.position.set(x, .4, z + 1.15); scene.add(post);
  }
  const neon = textSprite('THE BLUEBACK BAR', '#c4a8ff', 46, 6);
  neon.position.set(0, 5.4, z - 2.5); scene.add(neon);
  const tip = textSprite('TAP THE BAR · EZMERELDA POURS', '#ffd28a', 30, 4);
  tip.position.set(0, 1.9, z + .6); scene.add(tip);
}

function buildCast() {
  // Ezmerelda: a warm violet presence who moves through every room.
  ezmerelda = new THREE.Group();
  const ezBody = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22),
    mat(0x7a4fd0, { emissive: 0x4a2a8a, emissiveIntensity: 0.9, roughness: 0.35 }));
  ezBody.position.y = 1.55;
  const ezHalo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 12, 40),
    mat(0xffb454, { emissive: 0x8a5a10, emissiveIntensity: 1 }));
  ezHalo.position.y = 2.25; ezHalo.rotation.x = Math.PI / 2.4;
  const ezTag = textSprite('EZMERELDA', '#c4a8ff', 44, 1.8);
  ezTag.position.y = 2.75;
  const ezLight = new THREE.PointLight(0xc4a8ff, 14, 8);
  ezLight.position.y = 1.8;
  ezmerelda.add(ezBody, ezHalo, ezTag, ezLight);
  ezmerelda.userData.tag = ezTag;
  scene.add(ezmerelda);

  // The Oracle in the rafters: orange, watchful, mostly still.
  oriole = new THREE.Group();
  const orange = mat(0xf5821f, { emissive: 0x5c2c05, emissiveIntensity: 0.7 });
  const oBody = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 18), orange);
  oBody.scale.set(1.25, 0.9, 0.9);
  const oHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), orange);
  oHead.position.set(0.34, 0.2, 0);
  const oWing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.34), mat(0x1c1c22));
  oWing.position.set(-0.05, 0.08, 0.24);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 7, 10), mat(0x5a4632, { roughness: 0.9 }));
  beam.rotation.z = Math.PI / 2; beam.position.y = -0.34;
  oriole.add(oBody, oHead, oWing, beam);
  oriole.position.set(4.6, 7.6, -2);
  scene.add(oriole);
}

function buildScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e18);
  scene.fog = new THREE.FogExp2(0x180c0a, 0.014); // mystique, not obscurity

  camera = new THREE.PerspectiveCamera(68, 16 / 10, 0.1, 160);
  clock = new THREE.Clock();

  scene.add(new THREE.HemisphereLight(0xffe7c2, 0x2a1020, 0.75));
  scene.add(new THREE.AmbientLight(0x8a7bd8, 0.35));
  const lights = [
    [0xffd59a, 70, 34, 0, 7, 14],   // foyer
    [0xffb454, 80, 40, 0, 7, -2],   // casino floor
    [0x83baff, 40, 24, -15, 5, -8], // TV lounge
    [0xc4a8ff, 40, 24, 15, 5, -8],  // ELI studio
    [0xffe2b0, 90, 44, 0, 7.5, -26],// table pit
    [0xe7b8ff, 50, 26, 0, 5, -39],  // bar
  ];
  for (const [c, i, d, x, y, z] of lights) {
    const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); scene.add(l);
  }

  loadDealerTexture();
  buildShell();
  addGamePortals();
  buildMainFloor();
  buildPit();
  buildBar();
  buildCast();
}

/* ---------- movement + collision ---------- */

function collide(p) {
  const pad = 0.6;
  p.x = Math.max(HALL.x0 + pad, Math.min(HALL.x1 - pad, p.x));
  p.z = Math.max(HALL.z0 + pad, Math.min(HALL.z1 - pad, p.z));
  // Divider wall: only the arch is open.
  if (Math.abs(p.z - DIVIDER_Z) < pad && Math.abs(p.x) > ARCH - pad) {
    p.z = p.z > DIVIDER_Z ? DIVIDER_Z + pad : DIVIDER_Z - pad;
  }
  for (const o of obstacles) {
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), min = o.r + 0.35;
    if (d < min && d > 1e-4) { p.x = o.x + dx / d * min; p.z = o.z + dz / d * min; }
  }
}

const ezStops = [[0, 1], [-15, -3], [0, -1.5], [15, -4.5], [4, -9], [3, -16], [-10, -24], [0, -35], [10, -27], [4, -10], [0, 12], [0, 1]];

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (document.hidden || document.body.getAttribute('data-view') !== 'room' ||
      document.body.getAttribute('data-room') !== 'walk') return;
  const t = clock.elapsedTime;

  // Movement: WASD/arrows + held on-screen buttons. Shift walks faster.
  const speed = (keys.shift ? 10 : 6) * dt;
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  let fwd = 0, strafe = 0;
  if (keys.w || keys.arrowup || moveHeld.forward) fwd += 1;
  if (keys.s || keys.arrowdown || moveHeld.back) fwd -= 1;
  if (keys.a || keys.arrowleft || moveHeld.left) strafe -= 1;
  if (keys.d || keys.arrowright || moveHeld.right) strafe += 1;
  player.x += (-sin * fwd + cos * strafe) * speed;
  player.z += (-cos * fwd - sin * strafe) * speed;
  collide(player);

  camera.position.copy(player);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  // Howard turns toward you when you're near his table (within reason).
  for (const d of dealers) {
    const { face, x, z, phase } = d.userData;
    const want = Math.atan2(player.x - x, player.z - z);
    let delta = want - face;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    const near = Math.hypot(player.x - x, player.z - z) < 12;
    const target = face + (near ? Math.max(-1.1, Math.min(1.1, delta)) : 0);
    d.rotation.y += (target - d.rotation.y) * Math.min(1, dt * 3);
    if (!reducedMotion) d.position.y = Math.sin(t * 1.3 + phase) * 0.012;
  }

  if (!reducedMotion) {
    // Ezmerelda makes her rounds through every room.
    const loop = 90, phase = (t % loop) / loop, n = ezStops.length - 1;
    const seg = Math.min(n - 1, Math.floor(phase * n)), local = phase * n - seg;
    const ease = local * local * (3 - 2 * local);
    const [x1, z1] = ezStops[seg], [x2, z2] = ezStops[seg + 1];
    ezmerelda.position.set(x1 + (x2 - x1) * ease, Math.sin(t * 1.7) * 0.14, z1 + (z2 - z1) * ease);
    ezmerelda.rotation.y = Math.atan2(player.x - ezmerelda.position.x, player.z - ezmerelda.position.z);
    oriole.rotation.y = Math.sin(t * 0.45) * 0.65;
    const flight = (t % 48);
    if (flight > 44) {
      const k = (flight - 44) / 4;
      oriole.position.x = 4.6 - Math.sin(k * Math.PI) * 9.2 * Math.sign(Math.sin(t));
      oriole.position.y = 7.6 + Math.sin(k * Math.PI) * 0.8;
    } else oriole.position.y = 7.6 + Math.sin(t * 2.2) * 0.03;
    meterBars.forEach((bar, i) => {
      const h = 0.35 + Math.abs(Math.sin(t * 3.1 + i * 1.3)) * 1.5;
      bar.scale.y = h; bar.position.y = 1.9 + h / 2;
    });
    if (tvScreen) tvScreen.material.emissiveIntensity = 0.85 + Math.sin(t * 2.3) * 0.18;
    if (roulette) roulette.rotation.y += dt * 1.6;
  } else if (ezmerelda.position.lengthSq() === 0) ezmerelda.position.set(0, 0, 1);

  // Walk up to Ezmerelda and she checks on you (at most every two minutes).
  const ezDist = Math.hypot(player.x - ezmerelda.position.x, player.z - ezmerelda.position.z);
  if (ezDist < 2.6 && t - lastEzAsk > 120 && window.EzCheckin && !window.EzCheckin.open) {
    lastEzAsk = t;
    window.EzCheckin.ask(Math.floor(t / 120) % 3);
  }
  renderer.render(scene, camera);
}

function enterPortal(point = portalAim) {
  if (!camera || document.body.getAttribute('data-view') !== 'room' ||
      document.body.getAttribute('data-room') !== 'walk') return;
  camera.updateMatrixWorld();
  ray.setFromCamera(point, camera);
  const hit = ray.intersectObjects(portals)[0];
  if (hit && hit.distance < 30) {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    if (hit.object.userData.href === 'drink') { window.EzCheckin?.ask(0); return true; }
    window.location.assign(hit.object.userData.href); return true;
  }
  hint.textContent = 'Aim at a game portal or a table where Howard is dealing, or use a jump button.';
}

function jump(where) {
  const j = JUMPS[where]; if (!j) return;
  player.set(j[0], 1.7, j[1]); yaw = j[2]; pitch = 0;
  hint.textContent = { foyer: 'The marble foyer. Portals ahead.', floor: 'Casino Floor. Howard is dealing at the center table.',
    pit: 'The Table Pit. Tap any table to sit down with Howard.', bar: 'The Blueback Bar. Tap the bar for a drink.' }[where];
}

function start() {
  if (started) return;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch { hint.textContent = '3D is unavailable on this device. Use the room shortcuts below.'; return; }
  started = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const w = stage.clientWidth || 360;
  const h = Math.round(w * 0.72);
  renderer.setSize(w, h);
  stage.insertBefore(renderer.domElement, stage.firstChild);
  buildScene();
  camera.aspect = w / h; camera.updateProjectionMatrix();
  animate();
  hint.textContent = 'Tap a framed game or a table to enter. Drag to look or use WASD to walk.';

  // Desktop pointer lock (Howard's starter), drag-look everywhere else.
  let startPoint;
  renderer.domElement.addEventListener('click', (event) => {
    if (document.pointerLockElement === renderer.domElement) return enterPortal();
    if (startPoint && Math.hypot(event.clientX - startPoint.x, event.clientY - startPoint.y) > 8) return;
    const bounds = renderer.domElement.getBoundingClientRect();
    const point = new THREE.Vector2((event.clientX - bounds.left) * 2 / bounds.width - 1, 1 - (event.clientY - bounds.top) * 2 / bounds.height);
    if (enterPortal(point)) return;
    if (window.matchMedia('(pointer: fine)').matches && renderer.domElement.requestPointerLock) {
      renderer.domElement.requestPointerLock();
    }
  });
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === renderer.domElement) {
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.1, Math.min(1.1, pitch - e.movementY * 0.0022));
    }
  });
  let dragging = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { startPoint = dragging = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    yaw -= (e.clientX - dragging.x) * 0.005;
    pitch = Math.max(-1.1, Math.min(1.1, pitch - (e.clientY - dragging.y) * 0.005));
    dragging = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('pointerup', () => { dragging = null; });

  window.addEventListener('keydown', (e) => {
    if (document.body.getAttribute('data-room') !== 'walk') return;
    if (e.key.toLowerCase() === 'e' && !e.repeat) { enterPortal(); return; }
    keys[e.key.toLowerCase()] = true;
  });
  document.getElementById('walkEnter')?.addEventListener('click', () => enterPortal());
  document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => jump(b.getAttribute('data-jump'))));
  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    for (const k in moveHeld) moveHeld[k] = false;
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  document.querySelectorAll('[data-move]').forEach((btn) => {
    const dir = btn.getAttribute('data-move');
    const on = (e) => { e.preventDefault(); moveHeld[dir] = true; };
    const off = () => { moveHeld[dir] = false; };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('pointercancel', off);
  });
  window.addEventListener('resize', () => {
    if (!renderer) return;
    const nw = stage.clientWidth || 360;
    renderer.setSize(nw, Math.round(nw * 0.72));
    camera.aspect = nw / Math.round(nw * 0.72);
    camera.updateProjectionMatrix();
  });
  // Test hook: render one still frame from a named spot (no animation loop needed).
  window.Axiom0Walk.look = (where, p = 0, y) => { if (Array.isArray(where)) player.set(where[0], 1.7, where[1]); else jump(where); if (y != null) yaw = y; pitch = p; camera.position.copy(player); camera.rotation.set(pitch, yaw, 0, 'YXZ'); renderer.render(scene, camera); };
}

window.Axiom0Walk = { start, jump };
// The room router runs before this module is fetched on a deep link.
if (document.body.getAttribute('data-room') === 'walk' &&
    document.body.getAttribute('data-view') === 'room') start();
