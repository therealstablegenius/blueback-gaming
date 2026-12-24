/**
 * Truth Ave Relay — human figures.
 * Jointed rigs (hips → spine → chest → neck → head, shoulder → elbow → hand,
 * hip → knee → foot) at metric scale, Y-up, so every runner moves like a
 * person: arm pump, knee lift, forward lean, shoulder glances, breathing.
 *  - The four KC runners (Marcus, Elena, Devon, Tasha) dressed to spec
 *  - Howard: muscular, handsome, fast — obsidian suit, his own face from
 *    /media/dealer-howard.jpg, 11500K blackbody halo and SDF aura shader
 *  - Bound Sentinels: claimed souls, spectral violet with tether chains
 * Albedo kept inside 30–243 luminance; cloth roughness 0.45–0.88.
 */
import * as THREE from './three.module.js';

/** Skinned bodies (kc3d/humans.js) replace the primitive figure on high/ultra. Phones and ?quality=low keep the
 *  primitives; ?quality=high turns the bodies on for a phone, ?kit=off or ?kit-off=humans turns them off anywhere (same switches as kc-kit.js; read here so this module stays standalone). */
const Q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search), TIER = Q.get('quality');
const KIT = Q.get('kit') !== 'off' && !(Q.get('kit-off') || '').toLowerCase().split(',').some((x) => x.trim() === 'humans');
const SKINNED = typeof document !== 'undefined' && KIT && TIER !== 'low'
  && (TIER === 'high' || TIER === 'ultra' || !matchMedia('(pointer: coarse)').matches);
/** A game may ask for a small skinned body on phones for the few people its player looks at most: buildHuman({ ..., phoneBody: true }).
 *  Not with ?quality=low, and not when the phone asks to save data. */
const PHONE_BODY = typeof document !== 'undefined' && KIT && !SKINNED && TIER !== 'low' && !navigator.connection?.saveData;
let humansKit = null, humansWarned = false;
function upgrade(root, opts, primitives) {
  humansKit = humansKit || import('./kc3d/humans.js');
  root.userData.humanReady = humansKit.then((m) => m.upgradeHuman(root, opts, primitives)).catch((e) => {
    if (!humansWarned) { humansWarned = true; console.warn('Skinned humans unavailable, keeping the light figures:', e?.message || e); } return false;
  });
}

export const RUNNERS = {
  marcus: {
    name: 'MARCUS VANCE', age: 28, role: 'NORTHEAST COURIER', height: 1.80, build: 'lean',
    specialty: 'Corner Break', perk: '+20% sprint speed · cuts 90° alleys off Independence Ave without losing momentum · fast slide recovery',
    skin: 0x6b4430, top: 0x2b3040, jacket: 0xb9c2c9, legs: 0x3d3f38, shoes: 0x8a8f96, hair: 0x15100d, extra: 'bag',
  },
  elena: {
    name: 'ELENA MORALES', age: 31, role: 'GRID FIELD TECHNICIAN', height: 1.68, build: 'sturdy',
    specialty: 'Fast Hash', perk: 'Completes Tasks 2, 5 and 7 (11500K Singularity hold) 25% faster',
    skin: 0x9a6b4c, top: 0x40382e, jacket: 0x4f6a8a, legs: 0x2e3a52, shoes: 0x4a3a28, hair: 0x241812, extra: 'beanie',
  },
  devon: {
    name: 'DEVON BROOKS', age: 24, role: '18TH & VINE SOUND ENGINEER', height: 1.88, build: 'lanky',
    specialty: 'Sub-Bass Sense', perk: "Hears Howard's fixed-point footsteps through walls — radar reaches 25 m farther",
    skin: 0x4a2e22, top: 0x2a2a30, jacket: 0x1f3b73, legs: 0x26262b, shoes: 0xd9d9d9, hair: 0x0f0b09, extra: 'headphones',
  },
  tasha: {
    name: 'TASHA JENKINS', age: 35, role: 'EAST SIDE NIGHT-SHIFT PARAMEDIC', height: 1.74, build: 'strong',
    specialty: 'Soul Anchor', perk: '+40% stamina capacity · soul-tether resistance · one self-revive from the tether · stamina bursts inside Truth Ave',
    skin: 0x5a3727, top: 0x1d2a44, jacket: 0x1f2d4d, legs: 0x1f2126, shoes: 0x55585e, hair: 0x120d0a, extra: 'kit',
  },
};

const cloth = (color, rough = 0.78) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
const skinMat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.0 });

function limb(r1, r2, len, mat, seg = 10) {
  // A tapered limb hanging down from its joint (pivot at the top).
  const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1);
  g.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(g, mat);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r1, seg, 8), mat);
  const end = new THREE.Mesh(new THREE.SphereGeometry(r2, seg, 8), mat); end.position.y = -len;
  m.add(cap, end);
  return m;
}
function joint(parent, x, y, z) { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; }

/**
 * Build a jointed human. opts: height, build ('lean'|'sturdy'|'lanky'|'strong'|'muscular'),
 * skin, top, jacket, legs, shoes, hair, extra, materials override {suit}
 */
export function buildHuman(opts) {
  const H = opts.height || 1.78;
  const s = H / 1.78;
  const b = opts.build || 'lean';
  const bulk = { lean: 1.0, sturdy: 1.12, lanky: 0.92, strong: 1.1, muscular: 1.38 }[b] || 1;
  const sk = skinMat(opts.skin || 0x6b4430);
  const top = opts.suit || cloth(opts.jacket || 0x333333, 0.72);
  const shirt = opts.suit || cloth(opts.top || 0x222222, 0.8);
  const pants = opts.suit || cloth(opts.legs || 0x2a2a2a, 0.84);
  const shoe = cloth(opts.shoes || 0x777777, 0.6);

  const root = new THREE.Group();
  const hips = joint(root, 0, 0.98 * s, 0);
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s * bulk, 14, 10), pants); pelvis.scale.set(1.15, 0.7, 0.8); hips.add(pelvis);
  const spine = joint(hips, 0, 0.06 * s, 0);
  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s * bulk, 0.16 * s * bulk, 0.26 * s, 14), shirt); abdomen.position.y = 0.13 * s; spine.add(abdomen);
  const chestJ = joint(spine, 0, 0.27 * s, 0);
  // V-taper torso: wider at the shoulders for muscular builds.
  const chestW = (b === 'muscular' ? 0.26 : 0.19) * s * bulk;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(chestW, 0.15 * s * bulk, 0.32 * s, 16), top); chest.position.y = 0.15 * s; chest.scale.z = b === 'muscular' ? 0.72 : 0.68; chestJ.add(chest);
  if (b === 'muscular') {
    for (const sx of [-1, 1]) { const pec = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s * bulk, 12, 10), top); pec.scale.set(1.1, 0.75, 0.6); pec.position.set(sx * 0.1 * s * bulk, 0.2 * s, 0.1 * s); chestJ.add(pec); }
  }
  const neck = joint(chestJ, 0, 0.33 * s, 0);
  const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s * Math.sqrt(bulk), 0.06 * s * Math.sqrt(bulk), 0.09 * s, 10), sk); neckM.position.y = 0.04 * s; neck.add(neckM);
  const head = joint(neck, 0, 0.1 * s, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105 * s, 20, 16), sk); skull.scale.set(0.92, 1.12, 1.0); skull.position.y = 0.1 * s; head.add(skull);
  if (!opts.face) { const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s, 14, 10), sk); jaw.scale.set(1, 0.7, 0.95); jaw.position.set(0, 0.03 * s, 0.025 * s); head.add(jaw); }
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 8, 6), sk); ear.scale.set(0.5, 1, 0.8); ear.position.set(sx * 0.098 * s, 0.1 * s, 0); head.add(ear); }
  if (!opts.face) {
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018 * s, 0.045 * s, 8), sk); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.09 * s, 0.106 * s); head.add(nose);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.2 });
    for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012 * s, 8, 6), eyeMat); eye.position.set(sx * 0.036 * s, 0.115 * s, 0.093 * s); head.add(eye); }
  }
  if (opts.hair) {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), cloth(opts.hair, 0.9));
    hair.scale.set(0.95, 1.1, 1.02); hair.position.y = 0.105 * s; head.add(hair);
  }

  const arms = [], legs = [];
  for (const sx of [-1, 1]) {
    const sh = joint(chestJ, sx * (chestW + 0.035 * s), 0.27 * s, 0);
    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.065 * s * bulk, 12, 10), top); sh.add(delt);
    const upper = limb(0.052 * s * bulk, 0.042 * s * bulk, 0.29 * s, top); sh.add(upper);
    const elbow = joint(sh, 0, -0.29 * s, 0);
    const fore = limb(0.042 * s * bulk, 0.032 * s, 0.26 * s, opts.sleeves === false ? sk : top); elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04 * s, 10, 8), sk); hand.scale.set(0.8, 1.15, 0.55); hand.position.y = -0.3 * s; elbow.add(hand);
    arms.push({ sh, elbow, side: sx });
    const hip = joint(hips, sx * 0.095 * s * bulk, -0.02 * s, 0);
    const thigh = limb(0.075 * s * bulk, 0.055 * s * bulk, 0.44 * s, pants); hip.add(thigh);
    const knee = joint(hip, 0, -0.44 * s, 0);
    const shin = limb(0.055 * s * bulk, 0.04 * s, 0.43 * s, pants); knee.add(shin);
    const ankle = joint(knee, 0, -0.45 * s, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.07 * s, 0.26 * s), shoe); foot.position.set(0, -0.02 * s, 0.06 * s); ankle.add(foot);
    legs.push({ hip, knee, ankle, side: sx });
  }

  // Everything built so far is the body; accessories below (and any a game adds) stay on the joints.
  const primitives = []; root.traverse((o) => { if (o.isMesh) primitives.push(o); });

  // Wardrobe details
  if (opts.extra === 'bag') {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.2 * s, 0.012 * s, 6, 24), cloth(0x6f6450, 0.88)); strap.rotation.set(0, Math.PI / 2, 0.75); strap.position.y = 0.15 * s; strap.name = 'bag-strap'; chestJ.add(strap);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.2 * s, 0.08 * s), cloth(0x7a6d52, 0.88)); bag.position.set(0.16 * s, -0.05 * s, -0.12 * s); bag.name = 'bag'; hips.add(bag);
  } else if (opts.extra === 'beanie') {
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), cloth(0x6b2f2f, 0.88)); beanie.position.y = 0.12 * s; beanie.name = 'beanie'; head.add(beanie);
    const braid = limb(0.02 * s, 0.014 * s, 0.22 * s, cloth(opts.hair || 0x241812, 0.9)); braid.position.set(0, 0.12 * s, -0.1 * s); braid.rotation.x = 0.25; head.add(braid);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.17 * s * bulk, 0.025 * s, 6, 24), cloth(0x5b4630, 0.7)); belt.rotation.x = Math.PI / 2; belt.position.y = 0.02 * s; belt.name = 'tool-belt'; hips.add(belt);
    const scope = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.07 * s, 0.05 * s), new THREE.MeshStandardMaterial({ color: 0x22313a, emissive: 0x38e8ff, emissiveIntensity: 0.35, roughness: 0.4 })); scope.position.set(-0.16 * s, 0, 0.08 * s); hips.add(scope);
  } else if (opts.extra === 'headphones') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.075 * s, 0.012 * s, 6, 20, Math.PI), cloth(0x1b1b1e, 0.5)); band.position.set(0, -0.02 * s, 0.02 * s); band.rotation.x = Math.PI / 2 + 0.3; band.name = 'phones-band'; neck.add(band);
    for (const sx of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * s, 0.035 * s, 0.03 * s, 12), cloth(0x1b1b1e, 0.5)); cup.rotation.z = Math.PI / 2; cup.position.set(sx * 0.075 * s, -0.02 * s, 0.03 * s); neck.add(cup); }
    const an = new THREE.Mesh(new THREE.BoxGeometry(0.06 * s, 0.1 * s, 0.03 * s), new THREE.MeshStandardMaterial({ color: 0x202024, emissive: 0xf5b942, emissiveIntensity: 0.4 })); an.position.set(0.17 * s, 0, 0.06 * s); hips.add(an);
  } else if (opts.extra === 'kit') {
    const kit = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.16 * s, 0.07 * s), cloth(0x3a2020, 0.8)); kit.position.set(0, -0.16 * s, 0.07 * s); legs[1].hip.add(kit);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.05 * s, 0.012 * s, 0.072 * s), new THREE.MeshBasicMaterial({ color: 0xd94040 })); cross.position.set(0, -0.14 * s, 0.075 * s); legs[1].hip.add(cross);
  }

  root.userData.rig = { hips, spine, chestJ, neck, head, arms, legs, s, bulk, phase: Math.random() * 6, breath: 0, glance: 0 };
  if (SKINNED && !opts.face) upgrade(root, opts, primitives); // Howard keeps his own model and face
  else if (PHONE_BODY && opts.phoneBody) upgrade(root, { ...opts, light: true }, primitives);
  return root;
}

/**
 * Drive a rig for one frame. speed m/s, stress 0..1 (Howard closing: jog → desperate sprint),
 * opts {lookBack, stumble}
 */
export function animateHuman(root, dt, speed, stress = 0, opts = {}) {
  const r = root.userData.rig; if (!r) return;
  const run = Math.min(1, speed / 9);
  const cadence = speed < 0.2 ? 0 : (1.6 + speed * 0.32) * (1 + stress * 0.18);
  r.phase += dt * cadence * Math.PI * 2 * 0.5;
  r.breath += dt * (1.2 + stress * 2.4 + run * 1.5);
  const p = r.phase, sw = Math.sin(p);
  const amp = 0.25 + run * 0.75;
  const idle = speed < 0.2;
  // Legs: hip swing, knee flex on the recovery leg, ankle plant.
  r.legs.forEach((L, i) => {
    const ph = p + (i ? Math.PI : 0), s1 = Math.sin(ph);
    L.hip.rotation.x = idle ? 0 : -s1 * (0.45 + run * 0.55) * amp;
    L.knee.rotation.x = idle ? 0.03 : Math.max(0, Math.cos(ph) + 0.2) * (0.5 + run * 1.3) * amp;
    L.ankle.rotation.x = idle ? 0 : s1 * 0.25 * amp;
  });
  // Arms: counter-swing pump, elbows bent harder when sprinting.
  r.arms.forEach((A, i) => {
    const ph = p + (i ? 0 : Math.PI), s1 = Math.sin(ph);
    A.sh.rotation.x = idle ? 0.05 : -s1 * (0.35 + run * 0.75) * amp * (1 + stress * 0.3);
    A.sh.rotation.z = A.side * (0.08 + stress * 0.06);
    A.elbow.rotation.x = idle ? -0.15 : -(0.35 + run * 1.15 + stress * 0.2);
  });
  // Body: bounce, forward lean, hunch under pressure, breathing chest.
  const bounce = idle ? Math.sin(r.breath) * 0.004 : Math.abs(Math.cos(p)) * 0.05 * amp * r.s;
  r.hips.position.y = (r.hipY ?? 0.98 * r.s) + bounce - run * 0.03 * r.s;
  r.hips.rotation.y = idle ? 0 : sw * 0.12 * amp;
  r.spine.rotation.x = run * 0.22 + stress * 0.12 + (opts.stumble || 0) * 0.4;
  r.chestJ.rotation.y = idle ? 0 : -sw * 0.16 * amp;
  r.chestJ.scale.setScalar(1 + Math.sin(r.breath) * (0.012 + stress * 0.02));
  // Glances snapping backward as Howard closes.
  const want = opts.lookBack ? 1.25 * (Math.sin(r.breath * 0.6) > 0.55 ? 1 : 0) : 0;
  r.glance += (want - r.glance) * Math.min(1, dt * 9);
  r.neck.rotation.y = r.glance;
  r.neck.rotation.x = -run * 0.15;
  if (r.body) animateFace(r, dt, idle, run);
}

/** Skinned bodies only: blinks, small eye movements, and hands that trail the forearm. */
function animateFace(r, dt, idle, run) {
  r.blink -= dt; if (r.blink < -0.16) r.blink = 2.2 + 1.9 * (1 + Math.sin(r.breath * 7.3 + r.phase));
  const shut = r.blink < 0 ? Math.sin(Math.min(1, -r.blink / 0.16) * Math.PI) : 0;
  if (r.face?.morphTargetInfluences) { r.face.morphTargetInfluences[0] = shut; r.face.morphTargetInfluences[1] = idle ? 0.12 + 0.1 * Math.sin(r.breath * 0.21) : 0; }
  const look = Math.sin(Math.floor(r.breath * 0.55) * 12.9898) * 0.16, tilt = Math.sin(Math.floor(r.breath * 0.4) * 78.233) * 0.05;
  for (const e of r.eyes) { e.rotation.y += (look + r.glance * 0.2 - e.rotation.y) * Math.min(1, dt * 26); e.rotation.x += (tilt - e.rotation.x) * Math.min(1, dt * 26); }
  r.hands.forEach((h, i) => { h.rotation.x = idle ? 0 : Math.sin(r.phase + (i ? 0 : Math.PI) - 0.7) * 0.18 * (0.4 + run); });
}

/** Howard's face: his photo clipped into an oval, mapped onto the front of the head. */
function howardFace(s) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => {
    ctx.save(); ctx.beginPath(); ctx.ellipse(128, 160, 112, 152, 0, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(img, 78, 40, 164, 210, 0, 0, 256, 320);
    ctx.restore();
    // feather the oval edge into the skin tone
    const g = ctx.createRadialGradient(128, 160, 116, 128, 160, 158);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 320);
    tex.needsUpdate = true;
  };
  img.src = '/media/dealer-howard.jpg';
  const geo = new THREE.SphereGeometry(0.108 * s, 24, 18, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.18, Math.PI * 0.62);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.55, alphaTest: 0.02 }));
  // phi 0.18π..0.82π is the front (+z) of the sphere, left to right as seen by a viewer
  mesh.scale.set(0.95, 1.14, 1.04); mesh.position.y = 0.1 * s;
  return mesh;
}

/** Shader for Howard's SDF-raymarched blackbody aura (inside-out shell, additive). */
function auraMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xd8b4fe) }, uHeat: { value: 0.4 } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = position; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uHeat; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz)-t.x, p.y); return length(q)-t.y; }
      void main(){
        // short raymarch through a folding torus field around Howard's core
        vec3 ro = vP * .9; vec3 rd = -vV; float acc = 0.;
        for(int i=0;i<12;i++){
          vec3 p = ro + rd*float(i)*.09;
          p.xz *= mat2(cos(uTime+p.y*2.),-sin(uTime+p.y*2.),sin(uTime+p.y*2.),cos(uTime+p.y*2.));
          float d = sdTorus(p - vec3(0., sin(uTime*1.7)*.2, 0.), vec2(.55, .05));
          acc += .045 / (abs(d) + .04);
        }
        float rim = pow(1. - abs(dot(vN, vV)), 2.5);
        vec3 c = mix(uColor, vec3(1.), .35*uHeat) * (rim*1.4 + acc*.07*uHeat);
        gl_FragColor = vec4(c, clamp(rim*.45 + acc*.03, 0., .7));
      }`,
  });
}

/** Howard — the Oracle of the Core. Muscular, handsome, fast. */
export function buildHoward() {
  const suit = new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.32, metalness: 0.7, emissive: 0x581c87, emissiveIntensity: 0.16 });
  const root = buildHuman({ height: 1.9, build: 'muscular', skin: 0x7a4a30, suit, shoes: 0x0b0b0e, face: true, sleeves: true });
  const r = root.userData.rig;
  r.head.add(howardFace(r.s));
  // Howard's mole, right side of his face (his right = -x on a figure facing +z). Never removed.
  const mole = new THREE.Mesh(new THREE.SphereGeometry(0.0038 * r.s, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a170d, roughness: 0.95 }));
  mole.scale.z = 0.5; mole.position.set(-0.046 * r.s, 0.072 * r.s, 0.0985 * r.s); mole.name = 'howard-mole';
  r.head.add(mole);
  // Gold circuit seams on the suit
  const seam = new THREE.MeshBasicMaterial({ color: 0xf5b942 });
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.3, 0.012), seam); line.position.set(0, 0.16, 0.19); r.chestJ.add(line);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.014, 8, 64), new THREE.MeshBasicMaterial({ color: 0xd8b4fe }));
  halo.position.y = 1.35; halo.rotation.x = Math.PI / 2; root.add(halo);
  const aura = new THREE.Mesh(new THREE.SphereGeometry(1.25, 28, 20), auraMaterial()); aura.position.y = 1.1; aura.scale.y = 1.35; root.add(aura);
  const glow = new THREE.PointLight(0xd8b4fe, 6, 18, 1.6); glow.position.set(0, 1.2, -0.9); root.add(glow);
  root.userData.howard = { halo, aura, glow, suit };
  return root;
}
export function tickHoward(root, t, kelvinRGB, heat) {
  const h = root.userData.howard; if (!h) return;
  h.halo.rotation.z += 0.08; h.halo.material.color.setRGB(kelvinRGB.r, kelvinRGB.g, kelvinRGB.b);
  h.aura.material.uniforms.uTime.value = t; h.aura.material.uniforms.uHeat.value = heat;
  h.aura.material.uniforms.uColor.value.setRGB(kelvinRGB.r * 0.85, kelvinRGB.g * 0.7, kelvinRGB.b);
  h.glow.color.setRGB(kelvinRGB.r, kelvinRGB.g, kelvinRGB.b); h.glow.intensity = 4 + heat * 10;
  h.suit.emissiveIntensity = 0.12 + heat * 0.3;
}

/** A Bound Sentinel — a claimed runner patrolling for Howard. */
export function buildSentinel(base = RUNNERS.marcus) {
  const spectral = new THREE.MeshStandardMaterial({ color: 0x2a1840, emissive: 0x7c3aed, emissiveIntensity: 0.7, transparent: true, opacity: 0.72, roughness: 0.4 });
  const root = buildHuman({ ...base, suit: spectral, hair: null, extra: null });
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 20), new THREE.MeshBasicMaterial({ color: 0xd8b4fe }));
  chain.rotation.x = Math.PI / 2; chain.position.y = 1.0; root.add(chain);
  const chain2 = chain.clone(); chain2.position.y = 1.35; chain2.scale.setScalar(0.85); root.add(chain2);
  return root;
}

export function buildRunner(id, extra = {}) { return buildHuman({ ...RUNNERS[id], ...extra }); }
