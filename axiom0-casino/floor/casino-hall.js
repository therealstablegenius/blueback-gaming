/**
 * THE BLUEBACK CASINO HALL — the real, human-scale casino inside the Oracle world.
 * Moved here from the original walkthrough (walk.js) with its rooms intact:
 * marble foyer, Casino Floor with the TV Lounge and ELI Studio, the Table Pit
 * (Howard dealing at every table from his portrait) and the Blueback Bar.
 * Ezmerelda makes her rounds. The hall now stands on the Kansas City grid with
 * a doorway and an obsidian-and-gold facade; walk.js places it in the world.
 * Surfaces are canvas-painted at load (CSP-safe, no downloads).
 * Coordinates below are hall-local metres; the front door is at +z.
 */
import * as THREE from './three.module.js';
import { HowardShift } from './howard-shift.js';

export const HALL = { x0: -30, x1: 30, z0: -44, z1: 24, h: 9 };
const DIVIDER_Z = -12, ARCH = 6, DOOR = 3.6, DOOR_H = 4.6;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let root, opts;
let ezmerelda, tvScreen, roulette, meterBars = [];
const dealers = [];
let shift = null;
const obstacles = []; // {x, z, r} hall-local circles
const portals = [];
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
  root.add(mesh);
  return mesh;
}

function floorPlane(w, d, x, z, material, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
  root.add(m);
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
  root.add(m);
  return m;
}

function column(x, z) {
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, HALL.h, 20), mat(0x2b1d2e, { roughness: .4 }));
  shaft.position.set(x, HALL.h / 2, z); root.add(shaft);
  for (const y of [0.2, HALL.h - 0.3, 3.2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 10, 28),
      mat(0xd4a850, { metalness: .8, roughness: .3, emissive: 0x3a2508, emissiveIntensity: .6 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, y, z); root.add(ring);
  }
  obstacles.push({ x, z, r: 0.75 });
}

function legacyChandelier(x, z, scale = 1) {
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
  root.add(g);
  return g;
}

// Original stepped brass and faceted opal/crystal chandelier. All six fixtures
// reuse the same three indexed models (individual fixtures are still culled).
// The crystal is an opaque faceted approximation with the city's existing
// environment probe; not screen-space refraction or scene-correct GI.
let chandelierKit = null;
function fixtureGeometry(parts) {
  const pos = [], norm = [], uv = [], index = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const { geometry, matrix } of parts) {
    const offset = pos.length / 3, a = geometry.attributes;
    nm.getNormalMatrix(matrix);
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(matrix); pos.push(p.x, p.y, p.z);
      n.fromBufferAttribute(a.normal, i).applyNormalMatrix(nm); norm.push(n.x, n.y, n.z);
      uv.push(a.uv?.getX(i) || 0, a.uv?.getY(i) || 0);
    }
    if (geometry.index) {
      for (let i = 0; i < geometry.index.count; i++) index.push(offset + geometry.index.getX(i));
    } else for (let i = 0; i < a.position.count; i++) index.push(offset + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(index); out.computeBoundingSphere(); return out;
}
function makeChandelierKit() {
  const brass = [], opal = [], crystal = [];
  const put = (arr, geometry, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    arr.push({ geometry, matrix });
  };
  const profile = (points, segments) => new THREE.LatheGeometry(points.map(([r,y]) => new THREE.Vector2(r,y)), segments);
  // The suspension reaches the ceiling at the original fixture placement.
  put(brass, new THREE.CylinderGeometry(.16, .23, .10, 16), 0, 1.55, 0);
  put(brass, new THREE.CylinderGeometry(.035, .035, 1.46, 8), 0, .8, 0);
  // Closed metal collar, supporting spokes, opal lamps and cut crystal prisms.
  const prism = profile([[0, -.27], [.075, -.15], [.059, 0]], 5);
  for (const [r, y, count] of [[1.2, 0, 14], [.8, -.35, 10], [.4, -.7, 6]]) {
    const band = profile([[r-.065,-.065],[r+.065,-.065],
      [r+.065,.055],[r-.065,.055],[r-.065,-.065]], 16);
    put(brass, band, 0, y, 0);
    const diffuser = new THREE.TorusGeometry(r-.037, .018, 3, 16);
    put(opal, diffuser, 0, y-.055, 0, Math.PI/2);
    const spoke = new THREE.BoxGeometry(.025,.027,r);
    for (let i=0;i<4;i++) {
      const a = i*Math.PI/2;
      put(brass, spoke, Math.sin(a)*r*.5, y+.02, Math.cos(a)*r*.5,0,a,0);
    }
    for (let i=0;i<count;i++) {
      const a = i*Math.PI*2/count;
      put(crystal, prism, Math.sin(a)*r, y-.066, Math.cos(a)*r,0,a,0);
    }
  }
  put(brass, new THREE.CylinderGeometry(.045,.045,.83,8), 0,-.37,0);
  const bands = [
    { name:'brass', parts:brass, material:mat(0xad8950,{metalness:.94,roughness:.38,envMapIntensity:.5}) },
    { name:'opal', parts:opal, material:new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd9a0).multiplyScalar(1.3)}) },
    { name:'crystal', parts:crystal, material:mat(0xbab2a6,{metalness:.12,roughness:.42,flatShading:true,envMapIntensity:.4,emissive:0xffc882,emissiveIntensity:.07}) },
  ];
  const geometries = new Set(bands.flatMap(b=>b.parts.map(p=>p.geometry)));
  const kit = bands.map(b=>({name:b.name,geometry:fixtureGeometry(b.parts),material:b.material}));
  for (const geometry of geometries) geometry.dispose();
  return kit;
}
function chandelier(x, z, scale = 1) {
  if (opts.detailDecor === false) return legacyChandelier(x,z,scale);
  chandelierKit ||= makeChandelierKit();
  const g = new THREE.Group();
  g.name = 'Oracle Art Deco chandelier';
  for (const {name,geometry,material} of chandelierKit) {
    const mesh = new THREE.Mesh(geometry,material); mesh.name = 'Oracle chandelier '+name; g.add(mesh);
  }
  g.scale.setScalar(scale);
  g.position.set(x, HALL.h - 1.6 * scale, z);
  root.add(g);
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
  root.add(g);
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
  s.position.set(x, 4.4, z); root.add(s);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.2, .5, 24, 1, true),
    mat(0x0d2a20, { emissive: 0x0c3a1e, emissiveIntensity: .7, side: THREE.DoubleSide }));
  lamp.position.set(x, 3.4, z); root.add(lamp);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(.9, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
  glow.rotation.x = Math.PI / 2; glow.position.set(x, 3.16, z); root.add(glow);
}

function halfMoonTable(x, z, game, name, color) {
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, .14, 40, 1, false, -Math.PI / 2, Math.PI), felt(color));
  top.position.set(x, 1.0, z); root.add(top);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(1.8, .09, 10, 40, Math.PI), rail);
  edge.rotation.x = -Math.PI / 2; edge.rotation.z = Math.PI; edge.position.set(x, 1.06, z); root.add(edge);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, .9, 40, 1, false, -Math.PI / 2, Math.PI), rail);
  base.position.set(x, .45, z); root.add(base);
  for (let i = 0; i < 5; i++) {
    const t = Math.PI * (0.15 + i * 0.175);
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(.24, .2, .75, 14), mat(0x6b1420));
    stool.position.set(x + Math.cos(t) * 2.35, .38, z + Math.sin(t) * 2.35); root.add(stool);
  }
  clickable(top, '/room?game=' + game, name);
  makeDealer(x, z - .35, 0, 'HOWARD · DEALER');
  tableSign(name, '#9fe8bb', x, z + .6);
  obstacles.push({ x, z: z + .5, r: 2.2 });
}

function ovalTable(x, z, game, name, color, sx = 1.6, sz = 1) {
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, .14, 40), felt(color));
  top.scale.set(sx, 1, sz); top.position.set(x, 1.0, z); root.add(top);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(1.5, .1, 10, 48), rail);
  edge.rotation.x = Math.PI / 2; edge.scale.set(sx, sz, 1); edge.position.set(x, 1.07, z); root.add(edge);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, .92, 32), rail);
  base.scale.set(sx, 1, sz); base.position.set(x, .46, z); root.add(base);
  clickable(top, '/room?game=' + game, name);
  obstacles.push({ x, z, r: 1.5 * Math.max(sx, sz) + .4 });
  return top;
}

/* ---------- scene ---------- */

function addGamePortals() {
  // Same premium four-panel artwork as the CSS gallery. The geometry is
  // navigation-only; it never participates in game math or settlement.
  const atlas = opts.atlas;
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
    root.add(mesh);
    const sign = textSprite(name, color, 34);
    sign.position.set(x, 4.38, 5.67); root.add(sign);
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
  // Front wall opens onto the Kansas City street through a gold doorway.
  wall(x0, z1, -DOOR, z1, wine); wall(DOOR, z1, x1, z1, wine);
  wall(-DOOR, z1, DOOR, z1, wine, h - DOOR_H, DOOR_H);
  wall(x0, z1, x0, DIVIDER_Z, wine); wall(x1, z1, x1, DIVIDER_Z, wine);
  wall(x0, DIVIDER_Z, x0, z0, emerald); wall(x1, DIVIDER_Z, x1, z0, emerald);
  wall(x0, z0, x1, z0, plum);                         // back wall at the bar
  // Divider with a grand arch in the middle.
  wall(x0, DIVIDER_Z, -ARCH, DIVIDER_Z, wine);
  wall(ARCH, DIVIDER_Z, x1, DIVIDER_Z, wine);
  wall(-ARCH, DIVIDER_Z, ARCH, DIVIDER_Z, wine, h - 5.5, 5.5);  // lintel over the arch
  for (const x of [-ARCH, ARCH]) column(x, DIVIDER_Z);
  const archSign = textSprite('THE TABLE PIT', '#9fe8bb', 46, 5);
  archSign.position.set(0, 6.4, DIVIDER_Z + .2); root.add(archSign);
  const back = archSign.clone(); back.position.z = DIVIDER_Z - .2; back.rotation.y = Math.PI; root.add(back);

  // Ceiling with gold coffers.
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, z1 - z0),
    new THREE.MeshStandardMaterial({ map: ceilingTexture(W / 4, (z1 - z0) / 4), roughness: .9 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, h, (z1 + z0) / 2); root.add(ceil);

  // Columns down the long sides; chandeliers in every zone.
  for (const z of [16, 0, -24, -36]) { column(-22, z); column(22, z); }
  chandelier(0, 15, 1.2); chandelier(-10, 0); chandelier(10, 0);
  chandelier(-12, -26); chandelier(12, -26); chandelier(0, -30, 1.3);

  // Foyer welcome sign over the start, facing the room.
  const welcome = textSprite('WELCOME TO BLUEBACK', '#ffd28a', 44, 6);
  welcome.position.set(0, 6.6, z1 - .3); welcome.rotation.y = Math.PI; root.add(welcome);
}

// Shared original casino-floor cabinet prop. Static artwork is a wayfinding
// display, not a spin, outcome or playable machine. All four props reuse the
// same geometry/materials and existing scene environment probe.
function classicCabinetModel() {
  const model = new THREE.Group();
  const shell = mat(0x111721, { roughness: .43, metalness: .12 });
  const trim = mat(0xc7a36b, { roughness: .3, metalness: .82 });
  const inset = mat(0x15171b, { roughness: .68, metalness: .08 });
  const ceramic = mat(0xe8d6ae, { roughness: .27, metalness: .06 });
  const teal = mat(0x31776b, { roughness: .32, metalness: .15 });
  function part(geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); model.add(mesh); return mesh;
  }
  // Cabinet cross-section in depth/height. Beveled solid with an angled
  // console, tapered display support and recessed toe kick; metres.
  const shape = new THREE.Shape();
  shape.moveTo(-.43, .07); shape.lineTo(.31, .07); shape.lineTo(.40, .18);
  shape.lineTo(.40, 1.01); shape.lineTo(.43, 1.12); shape.lineTo(.25, 1.33);
  shape.lineTo(.21, 2.30); shape.lineTo(.29, 2.42); shape.lineTo(.25, 2.61);
  shape.lineTo(-.35, 2.61); shape.lineTo(-.43, 2.48); shape.closePath();
  const body = new THREE.ExtrudeGeometry(shape, { depth: 1.54, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 2, steps: 1 });
  body.translate(0, 0, -.77); body.rotateY(-Math.PI / 2);
  part(body, shell);
  // Plinth and softly beveled metal frame against the enamel shell.
  part(new THREE.BoxGeometry(1.58, .12, .82), inset, 0, .07, -.01);
  part(new THREE.BoxGeometry(1.43, 1.08, .095), trim, 0, 1.83, .275);
  part(new THREE.BoxGeometry(1.35, 1.00, .055), inset, 0, 1.83, .342);
  const artwork = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#101b24'; g.fillRect(0, 0, w, h);
    const title = g.createLinearGradient(0, 0, w, 0);
    title.addColorStop(0, '#1c353b'); title.addColorStop(.5, '#264c50'); title.addColorStop(1, '#1c353b');
    g.fillStyle = title; g.fillRect(10, 10, 492, 86);
    g.strokeStyle = '#bf9c5d'; g.lineWidth = 2; g.strokeRect(13, 13, 486, 80);
    g.fillStyle = '#f3dfb9'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 37px Georgia, serif'; g.fillText('ORACLE CLASSIC', 256, 56);
    // Three individually shaded ivory sample reels. Never animate or show
    // an actual outcome in the walk-through.
    const sample = ['7', 'BAR', '7'];
    for (let i = 0; i < 3; i++) {
      const x = 24 + 156 * i, y = 130, rw = 150, rh = 256;
      g.fillStyle = '#0a1015'; g.fillRect(x - 4, y - 6, rw + 8, rh + 12);
      const paper = g.createLinearGradient(0, y, 0, y + rh);
      paper.addColorStop(0, '#7f7562'); paper.addColorStop(.19, '#d7cbb4'); paper.addColorStop(.5, '#fff4de'); paper.addColorStop(.81, '#d5c7aa'); paper.addColorStop(1, '#786d58');
      g.fillStyle = paper; g.fillRect(x, y, rw, rh);
      g.save(); g.beginPath(); g.rect(x, y, rw, rh); g.clip();
      g.fillStyle = '#885e29'; g.font = 'bold 38px Georgia, serif';
      g.fillText('BAR', x + rw / 2, y + 23); g.fillText('BAR', x + rw / 2, y + rh - 23);
      g.fillStyle = i === 1 ? '#20352f' : '#9e2430'; g.font = i === 1 ? 'bold 47px system-ui, sans-serif' : 'bold 112px Georgia, serif';
      g.fillText(sample[i], x + rw / 2, y + rh / 2 + 4);
      g.restore(); g.strokeStyle = '#bc995c'; g.lineWidth = 3; g.strokeRect(x, y, rw, rh);
    }
    g.fillStyle = '#d5b983'; g.font = '600 21px system-ui, sans-serif'; g.fillText('OPEN CABINET', 256, 447);
    g.fillStyle = '#8b9e9e'; g.font = '16px system-ui, sans-serif'; g.fillText('DISPLAY ONLY · ENTER TO PLAY', 256, 482);
  });
  const display = mat(0xffffff, { map: artwork, emissiveMap: artwork, emissive: 0xffffff, emissiveIntensity: .24, roughness: .31, metalness: 0 });
  part(new THREE.PlaneGeometry(1.29, .94), display, 0, 1.83, .373);
  // Real geometry on the control shelf, with the same muted finish as
  // the frame. The controls are props; clicking the cabinet opens the existing game.
  const deck = part(new THREE.BoxGeometry(1.46, .10, .39), trim, 0, 1.17, .35);
  deck.rotation.x = -.12;
  const cap = new THREE.CylinderGeometry(.075, .095, .065, 16);
  for (let i = 0; i < 4; i++) part(cap, i === 3 ? teal : ceramic, -.42 + i * .28, 1.246, .43);
  part(new THREE.BoxGeometry(1.23, .55, .055), inset, 0, .59, .423);
  part(new THREE.BoxGeometry(.48, .055, .035), trim, 0, .77, .465);
  part(new THREE.BoxGeometry(.38, .046, .035), inset, 0, .77, .486);
  // A subtle title crown instead of the old emissive rectangular block.
  part(new THREE.BoxGeometry(1.42, .14, .11), trim, 0, 2.50, .29);
  return model;
}

function buildMainFloor() {
  const signs = [['ELI STUDIO', '#c4a8ff', 15], ['TV LOUNGE', '#83baff', -15]];
  signs.forEach(([text, color, x]) => {
    const s = textSprite(text, color);
    s.position.set(x, 5.6, DIVIDER_Z + .3); root.add(s);
  });
  // Oracle Classic cabinets + Howard's center table.
  // Cabinets flank the arch so the runner stays clear.
  const cabinet = classicCabinetModel();
  const cabinetXs = [-9.4, -7.2, 7.2, 9.4];
  // Batch the identical parts across all four displays: one submission per
  // part instead of four, and one shared artwork texture for the whole set.
  cabinet.updateMatrixWorld(true);
  for (const part of cabinet.children) {
    const instances = new THREE.InstancedMesh(part.geometry, part.material, cabinetXs.length);
    instances.name = 'Oracle Classic cabinet display';
    for (let i = 0; i < cabinetXs.length; i++) {
      const matrix = new THREE.Matrix4().makeTranslation(cabinetXs[i], 0, -8.5).multiply(part.matrix);
      instances.setMatrixAt(i, matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
    root.add(instances);
  }
  const cabinetHitGeometry = new THREE.BoxGeometry(1.7, 2.6, .9);
  const cabinetHitMaterial = new THREE.MeshBasicMaterial({ visible: false });
  cabinetXs.forEach((x) => {
    // Keep the established clickable volume and collision radius independent
    // of the cosmetic model. This matches the other invisible world hit meshes.
    const cab = new THREE.Mesh(cabinetHitGeometry, cabinetHitMaterial);
    cab.position.set(x, 1.3, -8.5); root.add(cab);
    clickable(cab, '/cabinet?mode=classic', 'ORACLE CLASSIC');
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
  tvLabel.position.set(-15, 3.0, DIVIDER_Z + .6); root.add(tvLabel);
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
  eliLabel.position.set(15, 4.3, DIVIDER_Z + .3); root.add(eliLabel);

  // String lights over the main floor.
  for (let i = 0; i < 34; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffb454, emissiveIntensity: 1.6 }));
    const k = i / 33;
    orb.position.set(-26 + k * 52, 7.4 - Math.sin(k * Math.PI * 5) * 0.4, 2.5);
    root.add(orb);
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
  roulette.position.set(14 - 1.4, 1.15, -20); root.add(roulette);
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
  if (opts.detailDecor === false) {
    // Back bar shelves with glowing bottles.
    for (let s = 0; s < 3; s++) {
      box(17, .06, .45, 0x3a2414, 0, 2 + s * .75, z - 2.4);
      for (let i = 0; i < 26; i++) {
        const c = [0x9fe8bb, 0xffb454, 0xc4a8ff, 0x83baff, 0xff9d9d][(i + s) % 5];
        const b = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .42, 10),
          new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .45, transparent: true, opacity: .85 }));
        b.position.set(-8 + i * .64, 2.25 + s * .75, z - 2.4); root.add(b);
      }
    }
  } else {
    // Back-bar glass props: original bottle silhouettes, shoulders, necks,
    // closed tops and paper labels; shelf-local batches keep frustum culling.
    // Opaque tinted dielectric appearance (no fake transparency as emitted light).
    const bottleColors = [0x647b57,0x99733c,0x748b8f,0x465b71,0x75483a];
    // The bottle base is flush with the shelf, so no hidden bottom triangles.
    // Six-sided profile and a closed top remain readable at the visitor distance.
    const shoulder = new THREE.LatheGeometry([[.082,-.21],[.082,.065],[.035,.135],[.035,.205]]
      .map(([r,y])=>new THREE.Vector2(r,y)), 6);
    const lid = new THREE.CircleGeometry(.035,6);
    const bottleGeometry = fixtureGeometry([
      {geometry:shoulder,matrix:new THREE.Matrix4()},
      {geometry:lid,matrix:new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(0,.205,0)}
    ]);
    shoulder.dispose();lid.dispose();
    const labelGeometry = new THREE.PlaneGeometry(.107,.112);
    const labelTexture = canvasTex(128,128,(g,w,h)=>{
      g.fillStyle='#d5c49d';g.fillRect(0,0,w,h);g.strokeStyle='#716044';g.lineWidth=4;g.strokeRect(7,7,114,114);
      g.fillStyle='#342a26';g.textAlign='center';g.font='bold 18px Georgia';g.fillText('BLUEBACK',64,53);
      g.font='13px Georgia';g.fillText('HOUSE',64,79);
    });
    const bottleMaterial = mat(0xffffff,{metalness:0,roughness:.34,envMapIntensity:.5});
    const labelMaterial = mat(0xffffff,{metalness:0,roughness:.79,map:labelTexture});
    const matrix = new THREE.Matrix4(), color = new THREE.Color();
    for (let s = 0; s < 3; s++) {
      box(17, .06, .45, 0x3a2414, 0, 2 + s * .75, z - 2.4);
      // Six-to-seven items per batch keep offscreen parts out of the draw.
      for(let first=0;first<26;first+=7){
        const count=Math.min(7,26-first);
        const body=new THREE.InstancedMesh(bottleGeometry,bottleMaterial,count);
        const label=new THREE.InstancedMesh(labelGeometry,labelMaterial,count);
        body.name='Oracle back bar bottle glass';label.name='Oracle back bar bottle label';
        for (let j=0;j<count;j++) {
          const i=first+j,x=-8+i*.64,y=2.25+s*.75,zz=z-2.4;
          body.setMatrixAt(j,matrix.makeTranslation(x,y,zz)); body.setColorAt(j,color.setHex(bottleColors[(i+s)%5]));
          label.setMatrixAt(j,matrix.makeTranslation(x,y-.055,zz+.083));
        }
        for(const mesh of [body,label]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);}
      }
    }
  }
  box(17.6, 3.2, .1, 0x1a1020, 0, 2.8, z - 2.7, 0x140a1e);
  for (let i = 0; i < 9; i++) {
    const x = -8 + i * 2;
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(.26, .22, .08, 16), mat(0x7a1626));
    stool.position.set(x, .8, z + 1.15); root.add(stool);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .8, 8), mat(0xd9ad55, { metalness: .9 }));
    post.position.set(x, .4, z + 1.15); root.add(post);
  }
  const neon = textSprite('THE BLUEBACK BAR', '#c4a8ff', 46, 6);
  neon.position.set(0, 5.4, z - 2.5); root.add(neon);
  const tip = textSprite('TAP THE BAR · EZMERELDA POURS', '#ffd28a', 30, 4);
  tip.position.set(0, 1.9, z + .6); root.add(tip);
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
  root.add(ezmerelda);
}

// Outside skin: obsidian glass, gold LED lines, a marquee over the door.
function buildExterior() {
  const { x0, x1, z0, z1, h } = HALL, o = 0.45;
  const glass = new THREE.MeshStandardMaterial({ color: 0x07070b, metalness: 0.75, roughness: 0.22 });
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.72, 0.28).multiplyScalar(2.2), toneMapped: false });
  const slab = (x1_, z1_, x2_, z2_, hh = h + 0.6, y0 = 0) => {
    const len = Math.hypot(x2_ - x1_, z2_ - z1_);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, hh, 0.3), glass);
    m.position.set((x1_ + x2_) / 2, y0 + hh / 2, (z1_ + z2_) / 2);
    m.rotation.y = -Math.atan2(z2_ - z1_, x2_ - x1_);
    root.add(m);
  };
  const X0 = x0 - o, X1 = x1 + o, Z0 = z0 - o, Z1 = z1 + o;
  slab(X0, Z1, -DOOR - .2, Z1); slab(DOOR + .2, Z1, X1, Z1);
  slab(-DOOR - .2, Z1, DOOR + .2, Z1, h + 0.6 - DOOR_H - .2, DOOR_H + .2);
  slab(X0, Z1, X0, Z0); slab(X1, Z1, X1, Z0); slab(X0, Z0, X1, Z0);
  // Roof (seen from the street and the sky), trimmed in gold light.
  // Smoked-glass roof: from the sky you can see the casino glowing inside.
  const roofGlass = new THREE.MeshStandardMaterial({ color: 0x120c08, metalness: .6, roughness: .15, transparent: true, opacity: .42, depthWrite: false });
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), roofGlass);
  for (let x = X0 + 6; x < X1; x += 6) { const b = new THREE.Mesh(new THREE.BoxGeometry(.08, .06, Z1 - Z0), led); b.position.set(x, h + .66, (Z0 + Z1) / 2); root.add(b); }
  for (let z = Z0 + 6; z < Z1; z += 6) { const b = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, .06, .08), led); b.position.set(0, h + .66, z); root.add(b); }
  roof.rotation.x = -Math.PI / 2; roof.position.set(0, h + 0.62, (Z0 + Z1) / 2); root.add(roof);
  const strip = (w, d, x, y, z) => { const s = new THREE.Mesh(new THREE.BoxGeometry(w, .09, d), led); s.position.set(x, y, z); root.add(s); };
  for (const y of [h + 0.64, 3.1]) {
    strip(X1 - X0, .09, 0, y, Z1 + .17); strip(X1 - X0, .09, 0, y, Z0 - .17);
    strip(.09, Z1 - Z0, X0 - .17, y, (Z0 + Z1) / 2); strip(.09, Z1 - Z0, X1 + .17, y, (Z0 + Z1) / 2);
  }
  for (const x of [X0 - .17, X1 + .17]) for (const z of [Z0 - .17, Z1 + .17]) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(.09, h + .64, .09), led); v.position.set(x, (h + .64) / 2, z); root.add(v);
  }
  // Doorway frame, canopy and marquee.
  for (const x of [-DOOR - .1, DOOR + .1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.16, DOOR_H, .5), led); p.position.set(x, DOOR_H / 2, Z1 + .05); root.add(p); }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR * 2 + .36, .16, .5), led); lintel.position.set(0, DOOR_H, Z1 + .05); root.add(lintel);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(DOOR * 2 + 4, .25, 4), glass); canopy.position.set(0, DOOR_H + .55, Z1 + 2.1); root.add(canopy);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(DOOR * 2 + 3.6, 3.6), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  under.rotation.x = Math.PI / 2; under.position.set(0, DOOR_H + .41, Z1 + 2.1); root.add(under);
  const marquee = textSprite('BLUEBACK CASINO', '#ffd28a', 60, 12);
  marquee.material.toneMapped = false; marquee.material.color.setScalar(1.6);
  marquee.position.set(0, h - .9, Z1 + .4); root.add(marquee);
  const sub = textSprite('EVERY TABLE · ONE DEALER', '#9fe8bb', 34, 7);
  sub.position.set(0, DOOR_H + 1.35, Z1 + 4.15); root.add(sub);
  const lamp = new THREE.PointLight(0xffc878, 40, 18, 1.6); lamp.position.set(0, DOOR_H - .2, Z1 + 3); root.add(lamp);
}

export function buildCasinoHall(group, options) {
  root = group; opts = options;
  const lights = [
    [0xffd59a, 70, 34, 0, 7, 14],   // foyer
    [0xffb454, 80, 40, 0, 7, -2],   // casino floor
    [0x83baff, 40, 24, -15, 5, -8], // TV lounge
    [0xc4a8ff, 40, 24, 15, 5, -8],  // ELI studio
    [0xffe2b0, 90, 44, 0, 7.5, -26],// table pit
    [0xe7b8ff, 50, 26, 0, 5, -39],  // bar
  ];
  for (const [c, i, d, x, y, z] of lights) {
    const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); root.add(l);
  }
  loadDealerTexture();
  buildShell();
  addGamePortals();
  buildMainFloor();
  buildPit();
  buildBar();
  buildCast();
  buildExterior();
  return { portals, ezmerelda };
}

/* ---------- collision (hall-local): walls as segments, door + arch open ---------- */

const WALLS = (() => {
  const { x0, x1, z0, z1 } = HALL;
  return [
    [x0, z1, -DOOR, z1], [DOOR, z1, x1, z1],              // front, doorway open
    [x0, z1, x0, z0], [x1, z1, x1, z0], [x0, z0, x1, z0],  // sides + back
    [x0, DIVIDER_Z, -ARCH, DIVIDER_Z], [ARCH, DIVIDER_Z, x1, DIVIDER_Z], // arch open
  ];
})();

export function hallInside(p, margin = 0) {
  return p.x > HALL.x0 - margin && p.x < HALL.x1 + margin && p.z > HALL.z0 - margin && p.z < HALL.z1 + margin;
}

export function hallCollide(p) {
  if (!hallInside(p, 2)) return;
  const pad = 0.6;
  for (const [ax, az, bx, bz] of WALLS) {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / L2));
    const cx = ax + dx * t, cz = az + dz * t, ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez);
    if (d < pad) {
      if (d > 1e-4) { p.x = cx + ex / d * pad; p.z = cz + ez / d * pad; }
      else { p.z += pad; }
    }
  }
  if (!hallInside(p)) return;
  for (const o of obstacles) {
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), min = o.r + 0.35;
    if (d < min && d > 1e-4) { p.x = o.x + dx / d * min; p.z = o.z + dz / d * min; }
  }
}

const ezStops = [[0, 1], [-15, -3], [0, -1.5], [15, -4.5], [4, -9], [3, -16], [-10, -24], [0, -35], [10, -27], [4, -10], [0, 12], [0, 1]];
let lastEzAsk = -1e9;

// p = visitor position in hall-local metres. Returns true while inside.
export function updateCasinoHall(t, dt, p) {
  // One employee: he deals whichever table you are at, and the others wait (howard-shift.js).
  const heading = p.yaw === undefined ? null : { x: p.x, z: p.z, dx: -Math.sin(p.yaw), dz: -Math.cos(p.yaw) };
  if (heading) { shift ||= new HowardShift(dealers.map((d) => d.userData), { reach: 7, far: 26 }); const on = shift.update(dt, heading, !hallInside(p)); dealers.forEach((d, i) => { d.visible = i === on.at && on.up > 0.01; d.userData.sink = i === on.at ? -2.3 * (1 - on.up) : 0; }); }
  for (const d of dealers) {
    const { face, x, z, phase, sink = 0 } = d.userData;
    const want = Math.atan2(p.x - x, p.z - z);
    let delta = want - face;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    const near = Math.hypot(p.x - x, p.z - z) < 12;
    const target = face + (near ? Math.max(-1.1, Math.min(1.1, delta)) : 0);
    d.rotation.y += (target - d.rotation.y) * Math.min(1, dt * 3);
    d.position.y = sink + (reducedMotion ? 0 : Math.sin(t * 1.3 + phase) * 0.012);
  }
  if (!reducedMotion) {
    const loop = 90, phase = (t % loop) / loop, n = ezStops.length - 1;
    const seg = Math.min(n - 1, Math.floor(phase * n)), local = phase * n - seg;
    const ease = local * local * (3 - 2 * local);
    const [x1, z1] = ezStops[seg], [x2, z2] = ezStops[seg + 1];
    ezmerelda.position.set(x1 + (x2 - x1) * ease, Math.sin(t * 1.7) * 0.14, z1 + (z2 - z1) * ease);
    ezmerelda.rotation.y = Math.atan2(p.x - ezmerelda.position.x, p.z - ezmerelda.position.z);
    meterBars.forEach((bar, i) => {
      const hh = 0.35 + Math.abs(Math.sin(t * 3.1 + i * 1.3)) * 1.5;
      bar.scale.y = hh; bar.position.y = 1.9 + hh / 2;
    });
    if (tvScreen) tvScreen.material.emissiveIntensity = 0.85 + Math.sin(t * 2.3) * 0.18;
    if (roulette) roulette.rotation.y += dt * 1.6;
  } else if (ezmerelda.position.lengthSq() === 0) ezmerelda.position.set(0, 0, 1);
  const inside = hallInside(p);
  // Walk up to Ezmerelda and she checks on you (at most every two minutes).
  const ezDist = Math.hypot(p.x - ezmerelda.position.x, p.z - ezmerelda.position.z);
  if (inside && ezDist < 2.6 && t - lastEzAsk > 120 && window.EzCheckin && !window.EzCheckin.open) {
    lastEzAsk = t;
    window.EzCheckin.ask(Math.floor(t / 120) % 3);
  }
  return inside;
}

export { textSprite, canvasTex, woodTexture };
