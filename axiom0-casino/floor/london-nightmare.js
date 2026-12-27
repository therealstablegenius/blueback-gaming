/**
 * Kansas City Werewolf in London — draws the Nine Nightmares and the wolf's claws (rules live in london-nightmare-core.js).
 * Everything here is simple geometry built when a scene starts and removed when it ends. One light, no textures loaded.
 */
import * as THREE from './three.module.js';
import { labelSprite } from './truth-ave-atlas.js';
import { NightmareRun, LycanForm, LYCAN, MOON, moonAt } from './london-nightmare-core.js';
import { CITY } from './truth-ave-city.js';
export { LYCAN, MOON, moonAt };

const std = (color, emissive = 0x000000, ei = 1, extra = {}) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, roughness: 0.55, ...extra });
const M = {
  wood: std(0x3b2417), clay: std(0xb59a84, 0x2a1c14), brass: std(0xd4a24a, 0x5a3c0c, 0.6, { metalness: 0.8, roughness: 0.3 }), steel: std(0xaab4c0, 0x111820, 1, { metalness: 0.8, roughness: 0.3 }),
  lit: std(0xffe0a0, 0xffb74a, 2.2), off: std(0x4a4a52), done: std(0x6ee7a8, 0x22c55e, 1.4), dark: std(0x0b0f16, 0x05080c), bone: std(0xe8e2d0, 0x6a6454, 0.5), red: std(0xb3121f, 0x4a0408, 0.8),
  eyeSkin: std(0x4c1d95, 0x3b0764, 0.8), stone: std(0xa9a498, 0x1a1814), rail: std(0xffe066, 0xffc400, 2.4), eye: std(0xfff3b0, 0xffd000, 2.6), violet: std(0xd8b4fe, 0x9333ea, 1.6), crystal: std(0xff2a2a, 0xdc2626, 1.4), fur: std(0x2b2420, 0x0c0808), deep: std(0x1d4650, 0x0c2a33, 0.9),
  glass: new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35, roughness: 0.1 }),
  mist: new THREE.MeshBasicMaterial({ color: 0xc9d6e8, transparent: true, opacity: 0.5, depthWrite: false }),
  gaze: new THREE.MeshBasicMaterial({ color: 0xc026d3, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
  shock: new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }),
};
const G = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14), ball: new THREE.SphereGeometry(0.5, 18, 12), cone: new THREE.ConeGeometry(0.5, 1, 14), oct: new THREE.OctahedronGeometry(0.5, 0), cap: new THREE.CapsuleGeometry(0.35, 1, 4, 12), ring: new THREE.RingGeometry(0.965, 1, 64) };
function part(g, geo, mat, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; }

function wolf(scale, mat = M.fur) { // upright werewolf, built at 2 m and scaled
  const g = new THREE.Group();
  part(g, G.cap, mat, 0, 1.15, 0, 1.15, 0.75, 0.95, 0.2); part(g, G.ball, mat, 0, 1.55, 0.05, 0.95, 0.7, 0.7);
  part(g, G.ball, mat, 0, 1.95, 0.16, 0.42); part(g, G.cone, mat, 0, 1.9, 0.42, 0.24, 0.42, 0.24, Math.PI / 2);
  for (const s of [-1, 1]) { part(g, G.cone, mat, s * 0.13, 2.2, 0.08, 0.14, 0.26, 0.1); part(g, G.ball, M.eye, s * 0.09, 2.0, 0.34, 0.07); part(g, G.cyl, mat, s * 0.52, 1.2, 0.2, 0.2, 0.95, 0.2, -0.4, 0, s * 0.18); part(g, G.cyl, mat, s * 0.22, 0.4, 0, 0.26, 0.85, 0.26); for (let k = -1; k <= 1; k++) part(g, G.cone, M.brass, s * 0.6 + k * 0.05, 0.72, 0.44, 0.04, 0.24, 0.04, Math.PI); }
  g.scale.setScalar(scale); return g;
}
const NODE = {
  door: (g) => { part(g, G.box, M.wood, 0, 1.3, 0, 1.5, 2.6, 0.22); part(g, G.box, M.brass, 0.5, 1.25, 0.15, 0.1, 0.1, 0.1); g.lamp = part(g, G.ball, M.off, 0, 3.0, 0, 0.55); },
  dish: (g) => { part(g, G.cyl, M.steel, 0, 1.1, 0, 0.16, 2.2, 0.16); part(g, G.cone, M.steel, 0, 2.5, 0, 2.2, 0.7, 2.2, 2.4); g.lamp = part(g, G.ball, M.violet, 0, 2.7, 0, 0.35); },
  hound: (g) => { part(g, G.cyl, M.bone, 0, 0.75, 0, 0.16, 1.1, 0.16, Math.PI / 2); for (const z of [-0.45, 0.45]) for (const x of [-0.14, 0.14]) part(g, G.cyl, M.bone, x, 0.36, z, 0.07, 0.72, 0.07); for (let k = -2; k <= 2; k++) part(g, G.cyl, M.bone, 0, 0.72, k * 0.18, 0.4, 0.04, 0.4, Math.PI / 2); part(g, G.ball, M.bone, 0, 1.05, 0.72, 0.34, 0.3, 0.5); part(g, G.cyl, M.red, 0, 0.92, 0.52, 0.3, 0.1, 0.3, 1.1); for (const x of [-0.09, 0, 0.09]) part(g, G.ball, M.eye, x, 1.14 + (x ? 0 : 0.07), 0.92, 0.08); },
  case: (g) => { part(g, G.box, M.wood, 0, 0.45, 0, 1.3, 0.9, 1.3); part(g, G.box, M.glass, 0, 1.45, 0, 1.2, 1.1, 1.2); g.lamp = part(g, G.ball, M.off, 0, 1.3, 0, 0.42); },
  lamp: (g) => { part(g, G.cyl, M.stone, 0, 0.6, 0, 0.5, 1.2, 0.5); g.lamp = part(g, G.ball, M.off, 0, 1.6, 0, 0.75); },
  window: (g) => { part(g, G.box, M.wood, 0, 1.3, 0, 2.2, 2.6, 0.7); part(g, G.box, M.dark, 0, 1.6, 0.34, 1.4, 0.9, 0.08); g.lamp = part(g, G.box, M.off, 0, 2.85, 0, 1.5, 0.34, 0.5); },
  gap: (g) => { part(g, G.box, M.dark, 0, 0.36, 0, 2.6, 0.06, 2.4); for (const s of [-1, 1]) part(g, G.box, M.crystal, s * 1.3, 0.4, 0, 0.07, 0.07, 2.4); },
  anchor: (g) => { g.lamp = part(g, G.oct, M.crystal, 0, 1.7, 0, 1.4, 2, 1.4); part(g, G.cyl, M.steel, 0, 0.3, 0, 0.7, 0.6, 0.7); },
};
const FOE = {
  regular: (g) => { part(g, G.cap, M.dark, 0, 0.95, 0, 0.95); part(g, G.ball, M.clay, 0, 1.82, 0, 0.46, 0.55, 0.46); },
  crawler: (g) => { part(g, G.ball, M.dark, 0, 0.7, 0, 2, 1.3, 2.4); for (let k = 0; k < 5; k++) part(g, G.ball, M.eye, -0.4 + k * 0.2, 0.9 + (k % 2) * 0.16, 1.05, 0.1); for (let k = 0; k < 6; k++) part(g, G.cyl, M.dark, (k % 2 ? 1 : -1) * 1.1, 0.5, -0.8 + Math.floor(k / 2) * 0.8, 0.12, 1.4, 0.12, 0, 0, (k % 2 ? 1 : -1) * 0.8); },
  lion: (g) => { part(g, G.cap, M.stone, 0, 0.85, 0, 1, 1, 1, Math.PI / 2); part(g, G.ball, M.stone, 0, 1.25, 0.85, 1.05); part(g, G.box, M.stone, 0, 1.12, 1.35, 0.4, 0.34, 0.4); for (const s of [-1, 1]) { part(g, G.ball, M.eye, s * 0.18, 1.4, 1.32, 0.1); for (const z of [-0.55, 0.55]) part(g, G.cyl, M.stone, s * 0.26, 0.35, z, 0.24, 0.7, 0.24); } },
  wraith: (g) => { part(g, G.cone, M.mist, 0, 1.1, 0, 1.3, 2.2, 1.3); part(g, G.ball, M.mist, 0, 2, 0, 0.6); for (const s of [-1, 1]) part(g, G.ball, M.eye, s * 0.12, 2.03, 0.26, 0.09); },
  raven: (g) => { part(g, G.ball, M.steel, 0, 1.9, 0, 0.36, 0.34, 0.75); part(g, G.cone, M.brass, 0, 1.9, 0.48, 0.12, 0.3, 0.12, Math.PI / 2); g.wings = [-1, 1].map((s) => part(g, G.box, M.steel, s * 0.5, 1.95, 0, 0.9, 0.04, 0.4)); },
  beast: (g) => { g.add(wolf(1.7)); g.chain = part(g, G.cyl, M.steel, 0, 2.6, -4, 0.09, 8, 0.09, Math.PI / 2); }, // 12 ft at the ears
};
const PROP = {
  pub: (g) => { part(g, G.cyl, M.wood, 0, 0.55, 0, 1.6, 1.1, 1.6); part(g, G.cyl, M.brass, 0, 1.2, 0, 0.2, 0.3, 0.2); },
  dishes: (g) => { part(g, G.cyl, M.stone, 0, 0.8, 0, 3.4, 1.6, 3.4); part(g, G.cyl, M.steel, 0, 2.6, 0, 0.5, 2.2, 0.5); part(g, G.ball, M.eyeSkin, 0, 9, 0, 6, 4, 6); for (let k = 0; k < 12; k++) part(g, G.ball, M.eye, Math.cos(k * 2.4) * 2.7, 8.4 + (k % 3) * 0.6, Math.sin(k * 2.4) * 2.7, 0.5); for (let k = 0; k < 6; k++) part(g, G.cyl, M.eyeSkin, Math.cos(k) * 1.8, 6.2, Math.sin(k) * 1.8, 0.3, 3.4, 0.3, 0.3, k); },
  tube: (g) => { part(g, G.box, M.red, 0, 1.5, 19, 26, 2.8, 2.6); for (let k = 0; k < 9; k++) { part(g, G.box, M.lit, -11 + k * 2.75, 1.9, 17.68, 1.5, 0.9, 0.06); part(g, G.ball, M.dark, -11 + k * 2.75, 1.75, 17.6, 0.45, 0.6, 0.2); } },
  museum: (g) => { part(g, G.cyl, M.stone, 0, 0.7, 0, 1.6, 1.4, 1.6); const w = wolf(0.8, M.stone); w.position.y = 1.4; g.add(w); },
  cart: (g) => { part(g, G.box, M.red, 0, 1, 0, 3, 1.2, 1.6); part(g, G.box, M.lit, 0, 3, 0, 3.4, 0.16, 2); for (const x of [-1.5, 1.5]) for (const z of [-0.8, 0.8]) part(g, G.cyl, M.steel, x, 2.2, z, 0.08, 1.6, 0.08); part(g, G.cyl, M.dark, 1, 1.9, 0, 0.6, 0.7, 0.6); part(g, G.cap, M.bone, -0.4, 1.75, -1.3, 0.9); part(g, G.ball, M.wood, -0.4, 2.65, -1.3, 0.42); },
  gallery: (g) => { for (let k = 0; k < 10; k++) { const q = k / 10 * Math.PI * 2; part(g, G.cone, M.mist, Math.cos(q) * 4, 1.2, Math.sin(q) * 4, 1.1, 2.4, 1.1); part(g, G.cone, M.bone, Math.cos(q) * 4, 2.8, Math.sin(q) * 4, 0.5, 0.8, 0.25); } },
  forms: (g) => { part(g, G.box, M.wood, 0, 0.55, 0, 3, 1.1, 1.4); part(g, G.cap, M.dark, 0, 1.4, -0.9, 0.9); part(g, G.ball, M.clay, 0, 2.3, -0.9, 0.44); part(g, G.cyl, M.dark, 0, 2.68, -0.9, 0.4, 0.4, 0.4); for (let k = 0; k < 4; k++) part(g, G.box, M.bone, -1 + k * 0.6, 1.3 + (k % 2) * 0.12, 0, 0.45, 0.4 + (k % 3) * 0.2, 0.6); },
  bridge: () => {}, beast: () => {},
};
// Dubai's first nightmare is a fictional coffee house, not a London pub.
// The original, metre-scale prop is cached once: stage teardown detaches the
// clone, just like the existing shared G/M resources. Each world retains
// one clone, including its instance buffers, across repeated entrances.
let dubaiCoffeehouseModel;
function dubaiCoffeehouseProp() {
  if (!dubaiCoffeehouseModel) {
    const g = new THREE.Group(); g.name = 'dxb-fictional-coffeehouse';
    const timber = std(0x503322, 0, 0, { roughness: 0.78 });
    const edge = std(0x372318, 0, 0, { roughness: 0.66 });
    const brass = std(0xb88b46, 0, 0, { metalness: 0.82, roughness: 0.34 });
    const ceramic = std(0xe5d5ad, 0, 0, { roughness: 0.4 });
    const add = (name, geo, mat, x=0, y=0, z=0) => {
      const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x,y,z); g.add(m); return m;
    };
    const revolve = (profile, segments=24) =>
      new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), segments);
    // A 1.60 m round tabletop, 0.78 m high; all four legs bear on the
    // existing flat nightmare plane. The apron's solid rim overlaps the top.
    add('tabletop', new THREE.CylinderGeometry(0.8,0.8,0.07,32), timber,0,0.745,0);
    add('apron', new THREE.CylinderGeometry(0.60,0.60,0.1,24), edge,0,0.665,0);
    const legGeo = new THREE.CylinderGeometry(0.055,0.042,0.62,12);
    const legs = new THREE.InstancedMesh(legGeo,timber,4); legs.name='legs';
    let i=0;
    for (const x of [-0.39,0.39]) for (const z of [-0.39,0.39])
      legs.setMatrixAt(i++,new THREE.Matrix4().makeTranslation(x,0.31,z));
    legs.instanceMatrix.needsUpdate=true; g.add(legs);
    // Low brass serving tray with a turned rim. Cup and pot foot planes
    // sit on the tray's 0.798 m usable surface, not inside it.
    add('tray',revolve([[0,0],[0.249,0],[0.265,0.008],[0.28,0.025],[0.28,0.033],
      [0.26,0.033],[0.249,0.018],[0,0.018]]),brass,0,0.78,0);
    const y=0.798, px=-0.045;
    add('dallah-body',revolve([[0,0],[0.045,0],[0.05,0.01],[0.058,0.035],
      [0.059,0.073],[0.052,0.102],[0.039,0.144],[0.042,0.17],
      [0.054,0.195],[0.054,0.2],[0.045,0.219],[0.019,0.236],
      [0.012,0.25],[0.006,0.26],[0,0.26]]),brass,px,y,0);
    // A curved handle returns into the vessel at both ends.
    const handle = new THREE.CatmullRomCurve3([
      [-0.039,0.174],[-0.088,0.181],[-0.105,0.123],[-0.087,0.065],[-0.053,0.055]
    ].map(([x,h])=>new THREE.Vector3(x,h,0)));
    add('dallah-handle',new THREE.TubeGeometry(handle,16,0.009,8,false),brass,px,y,0);
    // Original tapered, upturned spout; the last two rings form a short
    // return into its mouth, rather than a solid decorative cone.
    const curve = new THREE.CatmullRomCurve3([
      [0.046,0.085],[0.084,0.107],[0.108,0.152],[0.121,0.187],[0.14,0.205]
    ].map(([x,h])=>new THREE.Vector3(x,h,0)));
    const pos=[], idx=[], rings=14, sides=10;
    const ring=(t,r,back=0)=>{
      const p=curve.getPoint(t), d=curve.getTangent(t).normalize();
      p.addScaledVector(d,-back);
      for(let k=0;k<sides;k++) {
        const a=k*2*Math.PI/sides, c=Math.cos(a)*r;
        pos.push(p.x-d.y*c,p.y+d.x*c,p.z+Math.sin(a)*r);
      }
    };
    for(let k=0;k<=rings;k++) ring(k/rings,0.017-0.009*k/rings);
    ring(1,0.0055); ring(1,0.0055,0.012);
    for(let j=0;j<rings+2;j++) for(let k=0;k<sides;k++){
      const a=j*sides+k,b=j*sides+(k+1)%sides,c=a+sides,d=b+sides;
      idx.push(a,b,c,b,d,c);
    }
    const spout=new THREE.BufferGeometry();
    spout.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));spout.setIndex(idx);spout.computeVertexNormals();
    add('dallah-spout',spout,brass,px,y,0);
    // Two small, open handleless cups with closed bases and hollow bowls.
    const cupGeo=revolve([[0,0],[0.024,0],[0.024,0.006],[0.036,0.053],
      [0.036,0.064],[0.032,0.064],[0.029,0.047],[0.019,0.008],[0,0.008]],20);
    const cups=new THREE.InstancedMesh(cupGeo,ceramic,2); cups.name='cups';
    cups.setMatrixAt(0,new THREE.Matrix4().makeTranslation(0.11,y,0.10));
    cups.setMatrixAt(1,new THREE.Matrix4().makeTranslation(0.12,y,-0.095));
    cups.instanceMatrix.needsUpdate=true; g.add(cups);
    dubaiCoffeehouseModel=g;
  }
  return dubaiCoffeehouseModel.clone(true);
}

/** The moon over London: one sprite, drawn once on a small canvas (disc, soft glow, a few seas). No texture download. */
function moonSprite() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), h = n / 2;
  const glow = x.createRadialGradient(h, h, n * 0.16, h, h, h); glow.addColorStop(0, 'rgba(255,244,214,.55)'); glow.addColorStop(0.45, 'rgba(255,236,190,.16)'); glow.addColorStop(1, 'rgba(255,236,190,0)');
  x.fillStyle = glow; x.fillRect(0, 0, n, n);
  const disc = x.createRadialGradient(h - 6, h - 6, 2, h, h, n * 0.2); disc.addColorStop(0, '#fffaf0'); disc.addColorStop(1, '#efe2bf');
  x.fillStyle = disc; x.beginPath(); x.arc(h, h, n * 0.2, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(150,140,120,.32)'; for (const [dx, dy, r] of [[-7, -5, 6], [5, -8, 4], [6, 5, 7], [-4, 9, 3.5], [-10, 4, 3]]) { x.beginPath(); x.arc(h + dx, h + dy, r, 0, Math.PI * 2); x.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.renderOrder = -1; s.frustumCulled = false; s.name = 'london-moon'; return s;
}
const MOON_DIST = 1150, MOON_SIZE = 220; // inside the 1600 m far plane; about 11 degrees across with its glow, the disc about 4

const SIGN = { pub: "THE SLAUGHTERED LAMB'S COUSIN", dishes: 'PICCADILLY CIRCUS · LIVE FROM TROOST AVE', tube: 'BAKERLOO LINE · MIND THE GAP', museum: 'STOLEN FAIR AND SQUARE, 1884 · PLEASE DO NOT FEED', cart: 'KC SMOKES & BURNT ENDS', gallery: 'THE WHISPERING GALLERY', forms: 'NOW SERVING: 4 · YOUR TICKET: 1066', bridge: 'RUN', beast: '1950s DINER · OPEN FOREVER' };

export class NightmareWorld {
  constructor({ scene, camera, atlas, still = false }) {
    this.scene = scene; this.camera = camera; this.still = still; this.t = 0;
    this.run = new NightmareRun((la, lo) => atlas.latLonToMeters(la, lo), atlas.truthAve, Math.random, CITY.nightmares || null);
    this.lycan = new LycanForm();
    this.light = new THREE.PointLight(0xc084fc, 0, 60, 1.4); scene.add(this.light);
    this.mark = new THREE.Group(); this.mark.visible = false; scene.add(this.mark);
    part(this.mark, new THREE.RingGeometry(6.4, 7, 48), new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 0.42, 0, 1, 1, 1, -Math.PI / 2);
    part(this.mark, new THREE.CylinderGeometry(0.7, 0.7, 90, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 45, 0);
    this.claws = new THREE.Group(); this.claws.visible = false; camera.add(this.claws);
    for (const s of [-1, 1]) { const paw = new THREE.Group(); paw.position.set(s * 0.34, -0.3, -0.62); this.claws.add(paw); part(paw, G.ball, M.fur, 0, -0.02, 0.1, 0.17, 0.11, 0.26); for (let k = -1.5; k <= 1.5; k++) part(paw, G.cone, M.brass, k * 0.055, 0.02, -0.17, 0.034, 0.24, 0.034, -Math.PI / 2 - 0.25); }
    this.claws.traverse((o) => { o.frustumCulled = false; });
    const el = this.el = document.createElement('div'); el.id = 'nightmare'; el.className = 'mono'; el.hidden = true;
    el.innerHTML = '<div class="nm-head"><b class="nm-title"></b><span class="nm-count"></span></div><div class="nm-goal"></div><div class="nm-track"><i class="nm-fill"></i></div>';
    document.querySelector('.center-top')?.append(el);
    const bars = document.querySelector('.bars');
    if (bars) { const d = document.createElement('div'); d.innerHTML = '<div class="bar-label mono"><span id="rage-label">LUNAR RAGE<i> · [F] WOLF · [G] HOWL</i></span><span id="rage-val">25%</span></div><div class="bar-track"><div class="bar-fill" id="rage-fill"></div></div>'; const m = document.createElement('div'); m.id = 'moon-meter'; m.innerHTML = '<div class="bar-label mono"><span id="moon-label">MOON<i> · FULL AT STAGE 5</i></span><span id="moon-val">0%</span></div><div class="bar-track" role="meter" aria-label="Moon" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="bar-fill" id="moon-fill"></div></div>';
      const both = document.createElement('div'); both.id = 'ldn-meters'; both.append(d); bars.prepend(both);
      // Phones: beside Lunar Rage, so the panel grows no taller (on its side, CSS lifts it to the top). Desktop: under the readout, top left.
      const phone = matchMedia('(max-width: 760px), (max-height: 500px)'), box = document.querySelector('.telemetry-box');
      const place = () => { if (phone.matches || !box) both.prepend(m); else box.append(m); }; place(); phone.addEventListener?.('change', place); }
    this.moon = moonSprite(); this.moon.scale.setScalar(MOON_SIZE); scene.add(this.moon); this.moonRise = 0; this.moonEl = MOON.low; this.moonDir = new THREE.Vector3();
    this.howlRing = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.howlRing.rotation.x = -Math.PI / 2; this.howlRing.visible = false; this.howlT = -1; scene.add(this.howlRing);
    this.placeMoon();
    this.layout = londonHud();
  }
  /** Climb toward where the moon belongs at this stage. Eases on screen; under reduced motion it simply steps. */
  tickMoon(dt, stage, progress) {
    const m = moonAt(stage, progress), k = this.still ? 1 : Math.min(1, dt * 1.5);
    this.moonRise += (m.rise - this.moonRise) * k; this.moonEl += (m.el - this.moonEl) * k; this.moonFull = m.full; this.placeMoon(m.az);
    const pct = Math.round(this.moonRise * 100), v = document.getElementById('moon-val'), f = document.getElementById('moon-fill'), t = f?.parentElement, txt = m.full ? 'FULL' : pct + '%';
    if (v && v.textContent !== txt) v.textContent = txt; if (f) f.style.transform = `scaleX(${this.moonRise})`; if (t && t.getAttribute('aria-valuenow') !== String(pct)) t.setAttribute('aria-valuenow', String(pct));
  }
  placeMoon(az = MOON.az) {
    const e = this.moonEl * Math.PI / 180, a = az * Math.PI / 180, c = this.camera.position;
    this.moonDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    this.moon.position.copy(c).addScaledVector(this.moonDir, MOON_DIST);
    this.moon.material.color.setRGB(1, 0.82 + 0.18 * this.moonRise, 0.62 + 0.38 * this.moonRise); // amber on the rooftops, white when it's up
  }
  /** The howl's reach on the ground (LYCAN.howlR). Grows out under normal motion; under reduced motion it shows and fades in place. */
  howlFx(x, z) { this.howlRing.position.set(x, 0.5, z); this.howlT = 0; this.howlRing.visible = true; }
  tickFx(dt) {
    if (this.howlT < 0) return; this.howlT += dt; const t = this.howlT / 0.7;
    if (t >= 1) { this.howlT = -1; this.howlRing.visible = false; return; }
    this.howlRing.scale.setScalar(LYCAN.howlR * (this.still ? 1 : 0.2 + 0.8 * t)); this.howlRing.material.opacity = 0.8 * (1 - t);
  }
  /** Compile every nightmare material while the start screen is up, so a scene never stutters open (Howard's Hyper-Shell prototype). */
  async prewarm(renderer) {
    const g = new THREE.Group(); Object.values(M).forEach((m) => part(g, G.box, m, 0, 0, 0)); part(g, G.ring, M.shock, 0, 0, 0);
    try { if (renderer.compileAsync) await renderer.compileAsync(g, this.camera, this.scene); else renderer.compile(g, this.camera, this.scene); } catch { /* the scene compiles on first use instead */ }
  }
  reset() { this.run.reset(); this.lycan.reset(); this.clear(); this.shape(); this.moonTurned = false; this.moonRise = 0; this.moonEl = MOON.low; this.howlT = -1; if (this.howlRing) this.howlRing.visible = false; }
  shape() { this.claws.visible = this.lycan.on; document.body.classList.toggle('wolf', this.lycan.on); }
  clear() { if (this.stage) { this.scene.remove(this.stage); this.stage.traverse((o) => { if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); } }); } this.stage = null; this.light.intensity = 0; }
  build() {
    this.clear(); const a = this.run.active, s = a.s, root = this.stage = new THREE.Group(); this.scene.add(root);
    const prop = new THREE.Group(); prop.position.set(s.x, 0, s.z);
    const dubaiCoffeehouse = CITY.id === 'dxb' && s.id === 1 && s.kind === 'pub';
    if (dubaiCoffeehouse) prop.add(this.dubaiCoffeehouse ||= dubaiCoffeehouseProp()); else PROP[s.kind](prop);
    root.add(prop); this.prop = prop;
    const sg = labelSprite(dubaiCoffeehouse ? s.title : SIGN[s.kind], s.kind === 'cart' ? '#ff5a5a' : '#d8b4fe', 60, s.kind === 'cart' ? 0.7 : 1); sg.position.set(s.x, s.kind === 'dishes' ? 13 : 5.2, s.kind === 'beast' ? this.run.fold.southZ - 36 : s.z); root.add(sg);
    this.nodes = a.nodes.map((n) => { const g = new THREE.Group(); NODE[n.kind](g); root.add(g); return g; }); this.foes = [];
    if (s.kind === 'dishes') { const f = new THREE.Mesh(new THREE.CircleGeometry(17, 20, -0.3, 0.6), M.gaze); f.rotation.x = -Math.PI / 2; this.gaze = new THREE.Group(); this.gaze.position.set(s.x, 0.45, s.z); this.gaze.add(f); root.add(this.gaze); }
    if (s.kind === 'gallery') { this.ring = new THREE.Mesh(G.ring, M.shock); this.ring.rotation.x = -Math.PI / 2; this.ring.position.set(s.x, 0.5, s.z); root.add(this.ring); }
    if (a.rails) { this.rails = new THREE.Group(); for (const r of a.rails) part(this.rails, G.box, M.rail, r.x, 0.44, r.z, 2.3, 0.08, 0.3, 0, (r.x * 7) % 3, 0); root.add(this.rails); }
    if (s.kind === 'bridge') { const l = this.lev = new THREE.Group(); part(l, G.ball, M.deep, 0, 2, -12, 26, 24, 22); for (let k = 0; k < 26; k++) part(l, G.ball, M.eye, Math.sin(k * 2.4) * (3 + k * 0.32), 3 + (k * 1.7) % 10, -2.4 - (k % 5) * 0.4, 0.5 + (k % 3) * 0.35); root.add(l); }
    this.light.position.set(s.x, 7, s.z); this.light.intensity = 170; this.light.color.setHex(s.kind === 'cart' ? 0xffa050 : 0xc084fc);
  }
  /** Runs the rules, moves the meshes, fills the HUD panel. Returns the rule events. */
  update(dt, p) {
    this.t += dt; const run = this.run, before = run.active, ev = run.advance(dt, p), a = run.active;
    if (a && a !== before) this.build(); else if (!a && this.stage) this.clear();
    if (a) this.pose(a, p);
    const n = a ? null : run.next(p.stage); this.mark.visible = !!n && !p.inFold; if (n) this.mark.position.set(n.x, 0, n.z);
    this.hud(a, n, p); return ev;
  }
  pose(a, p) {
    a.nodes.forEach((n, i) => {
      const g = this.nodes[i]; if (!g) return; g.position.set(n.x, 0, n.z);
      if (n.kind === 'door' || n.kind === 'window') g.lookAt(a.s.x, 0, a.s.z);
      if (n.kind === 'hound') { g.visible = i === a.step; g.lookAt(p.x, 0, p.z); g.rotateY(Math.PI); }
      if (n.kind === 'anchor') { g.visible = !n.done; g.lamp.rotation.y = this.t * 1.7; }
      if (g.lamp && n.kind !== 'anchor') g.lamp.material = n.done ? M.done : n.lit ? M.lit : n.kind === 'dish' ? M.violet : M.off;
    });
    while (this.foes.length < a.foes.length || this.foes.some((g, i) => a.foes[i] && g.userData.foe !== a.foes[i])) {
      const i = this.foes.findIndex((g, k) => a.foes[k] && g.userData.foe !== a.foes[k]), k = i < 0 ? this.foes.length : i;
      if (this.foes[k]) this.stage.remove(this.foes[k]); const g = new THREE.Group(); g.userData.foe = a.foes[k]; FOE[a.foes[k].kind](g); this.stage.add(g); this.foes[k] = g;
    }
    this.foes.forEach((g, i) => { const f = a.foes[i]; g.visible = !!f && f.alive && (f.kind !== 'crawler' || a.echo > 0 || Math.hypot(f.x - p.x, f.z - p.z) < 6); if (!f) return; const bob = this.still ? 0 : Math.sin(this.t * 5 + i) * 0.08; g.position.set(f.x, bob, f.z); g.lookAt(p.x, bob, p.z); if (g.wings) g.wings.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * Math.sin(this.t * 14) * 0.5; }); if (g.chain) g.chain.visible = a.nodes.some((n) => !n.done); });
    if (a.s.kind === 'dishes') this.gaze.rotation.y = -a.gaze;
    if (this.ring && a.s.kind === 'gallery') { this.ring.visible = a.shock >= 0; this.ring.scale.setScalar(Math.max(0.01, a.shock)); }
    if (a.rails) this.rails.visible = a.echo > 0;
    if (a.s.kind === 'bridge') { this.lev.position.set(a.s.x, 0, a.chaser); this.light.position.set(p.x, 7, p.z); }
    if (a.s.kind === 'beast') this.light.position.set(this.run.fold.x, 7, this.run.fold.southZ - 20);
  }
  hud(a, n, p) {
    const el = this.el, q = (c) => el.querySelector(c), set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
    el.hidden = !a && !n; el.classList.toggle('live', !!a);
    if (a) { set(q('.nm-title'), a.s.title); set(q('.nm-count'), a.count); set(q('.nm-goal'), a.s.goal); }
    else if (n) { set(q('.nm-title'), `NIGHTMARE ${n.id}/9 · ${n.title}`); set(q('.nm-count'), `${Math.round(Math.hypot(n.x - p.x, n.z - p.z))} m`); set(q('.nm-goal'), `${n.place}. Find the violet light on your map.`); }
    const bar = a ? (a.hold > 0 ? a.hold : a.meter) : 0; q('.nm-track').hidden = !(bar > 0); q('.nm-fill').style.transform = `scaleX(${Math.min(1, bar)})`; el.classList.toggle('seen', !!a && !!a.seen);
    const r = Math.round(this.lycan.rage), rv = document.getElementById('rage-val'), rf = document.getElementById('rage-fill'); if (rv) set(rv, this.lycan.on ? `WOLF ${r}%` : r + '%'); if (rf) rf.style.transform = `scaleX(${r / 100})`;
  }
  swipe() { if (!this.lycan.on) return; this.claws.rotation.x = -0.5; document.body.classList.remove('claw'); void document.body.offsetWidth; document.body.classList.add('claw'); }
  settle(dt) { this.claws.rotation.x += (0 - this.claws.rotation.x) * Math.min(1, dt * 9); }
}

/**
 * London HUD layout. Phones get compact panels that expand on tap (readout, objectives, Howard alert, seal chain),
 * every meter in one grid, and a message lane for toasts and captions that sits between the top panels and the
 * bars, clear of the touch buttons. Desktop keeps its panels; toasts and captions take the gap between them.
 * Display only: nothing here touches the simulation, the seals or the run record.
 */
export function londonHud() {
  if (typeof document === 'undefined' || typeof matchMedia === 'undefined') return null;
  const q = (s) => document.querySelector(s), root = document.documentElement;
  const phone = matchMedia('(max-width: 760px), (max-height: 500px)'), flat = matchMedia('(max-height: 500px)');
  const bars = q('.bars'), meters = q('#ldn-meters'), center = q('.center-top'), wp = q('#weapon-panel'), home = q('#combat-hud');
  if (bars && meters) {
    for (const l of [...bars.querySelectorAll(':scope > .bar-label')]) { const m = document.createElement('div'); const t = l.nextElementSibling; m.append(l); if (t?.classList.contains('bar-track')) m.append(t); meters.append(m); }
    const lines = [...bars.querySelectorAll(':scope > .mono:not(.receipt-line)')];
    if (lines.length) { const g = document.createElement('div'); g.className = 'ldn-lines'; lines[0].before(g); g.append(...lines); }
  }
  const msgs = document.createElement('div'); msgs.id = 'ldn-msgs'; document.body.append(msgs);
  for (const id of ['event-toast', 'voice-caption']) { const e = document.getElementById(id); if (e) msgs.append(e); }
  const strip = q('#combat-top'); if (center && strip) center.prepend(strip);
  const place = () => { if (!wp) return; if (phone.matches && center) (q('#compass') || center.firstChild).after(wp); else if (home && wp.parentElement !== home) home.append(wp); };
  const vis = (e) => !!e && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const rect = (e) => (vis(e) ? e.getBoundingClientRect() : null);
  const fit = () => {
    const W = innerWidth, H = innerHeight, br = rect(bars), talk = q('body > .sync-sub'); if (talk) msgs.append(talk); // street talk shares the lane (the phone HUD keeps its own strip)
    if (br) root.style.setProperty('--bbc-bottom', Math.round(H - br.top + 2) + 'px');
    let L = 8, R = W - 8;
    if (!phone.matches) { L = Math.max(rect(q('.telemetry-box'))?.right || 0, br?.right || 0) + 10; R = (rect(q('.task-box'))?.left ?? W) - 10; }
    else if (flat.matches && br) { L = br.left; R = br.right; }
    const hits = (r) => r && r.width > 0 && r.right > L && r.left < R;
    let top = 0; for (const e of document.querySelectorAll('.top-bar > *, .center-top > *')) { if (e.classList.contains('open')) continue; const r = rect(e); if (hits(r)) top = Math.max(top, r.bottom); }
    let bottom = H; for (const e of [bars, q('#minimap'), wp, q('#touch .touch-buttons'), q('#stick'), q('#bb-chat-btn'), q('.bb-kcsky')]) { const r = rect(e); if (hits(r) && r.top > top) bottom = Math.min(bottom, r.top); }
    Object.assign(msgs.style, { left: Math.round(L) + 'px', width: Math.max(0, Math.round(R - L)) + 'px', top: Math.round(top + 6) + 'px', height: Math.max(0, Math.round(bottom - top - 12)) + 'px' });
    msgs.classList.remove('tight'); if (msgs.scrollHeight > msgs.clientHeight + 1) msgs.classList.add('tight'); // a long caption steps its type down rather than run into the bars
  };
  const chip = (el, label) => {
    if (!el) return; el.classList.add('ldn-chip'); el.setAttribute('aria-expanded', 'false'); el.title = label;
    el.addEventListener('click', () => { if (!phone.matches) return; const o = el.classList.toggle('open'); el.setAttribute('aria-expanded', String(o)); document.body.classList.toggle('ldn-chip-open', !!document.querySelector('.ldn-chip.open')); fit(); });
  };
  chip(q('.telemetry-box'), 'Tap for the full readout'); chip(q('.task-box'), 'Tap for all nine objectives'); chip(q('#entity-alert'), 'Tap for Howard\'s full alert'); chip(q('.receipt-line'), 'Tap for the fair-play seal chain');
  if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => fit()); for (const e of [q('.top-bar'), center, bars, q('.task-box'), q('.telemetry-box'), q('#touch .touch-buttons')]) if (e) ro.observe(e); }
  if (typeof MutationObserver !== 'undefined') new MutationObserver(() => fit()).observe(msgs, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('resize', fit); phone.addEventListener?.('change', () => { place(); fit(); });
  place(); fit(); setInterval(fit, 500);
  return { fit, msgs };
}
