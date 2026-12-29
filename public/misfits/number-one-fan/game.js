'use strict';
/* =========================================================================
   NUMBER ONE FAN — a Kansas City action game in nine levels of torment
   Howard Rice Media. Original story (see story doc). Three.js, no build step.
   Citizens are semi-soul, statistical stand-ins — never sentient.
   ========================================================================= */

// ---------------- Save ----------------
const SAVE_KEY = 'numberOneFanSaveV1';
let save = { unlocked: 1, tagged: {}, pages: 0, chapters: [], ending: null, l7warned: false };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && Number.isInteger(s.unlocked)) save = Object.assign(save, s); } catch (e) {}
save.unlocked = Math.max(1, Math.min(9, save.unlocked));
save.tagged = save.tagged && typeof save.tagged === 'object' ? save.tagged : {};
save.chapters = Array.isArray(save.chapters) ? save.chapters.slice(0,3) : [];
save.pages = Number.isFinite(save.pages) ? Math.max(0, Math.min(100, save.pages)) : 0;
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

// ---------------- Tiny utils ----------------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist2d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const $ = id => document.getElementById(id);

// ---------------- Audio (WebAudio, generated only) ----------------
const AudioSys = {
  ctx: null, muted: false, master: null, windGain: null, bedOsc: [],
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.55; this.master.connect(this.ctx.destination);
      // wind: looped noise buffer through a wandering bandpass
      const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = 0.6;
      this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0.05;
      src.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master); src.start();
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoG = this.ctx.createGain(); lfoG.gain.value = 180; lfo.connect(lfoG); lfoG.connect(bp.frequency); lfo.start();
      // low music bed: two detuned triangles on a root drone
      [55, 55 * 1.5, 110.3].forEach((f, i) => {
        const o = this.ctx.createOscillator(); o.type = i === 2 ? 'sine' : 'triangle'; o.frequency.value = f;
        const g = this.ctx.createGain(); g.gain.value = i === 2 ? 0.012 : 0.02;
        o.connect(g); g.connect(this.master); o.start(); this.bedOsc.push(o);
      });
    } catch (e) {}
  },
  setWind(v) { if (this.windGain && this.ctx) this.windGain.gain.linearRampToValueAtTime(v, this.ctx.currentTime + 0.4); },
  blip(freq, dur, vol, type) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + (dur || 0.07));
    o.connect(g); g.connect(this.master); o.start(); o.stop(this.ctx.currentTime + (dur || 0.07));
  },
  click() { this.blip(1800 + Math.random() * 600, 0.03, 0.05, 'square'); },
  thud() { this.blip(90, 0.16, 0.16, 'sine'); },
  crash() { this.blip(60, 0.5, 0.25, 'sawtooth'); },
  chime() { this.blip(880, 0.2, 0.07, 'sine'); setTimeout(() => this.blip(1320, 0.3, 0.06, 'sine'), 90); },
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.55; return this.muted; }
};

// ---------------- Input ----------------
const keys = {};
let camYaw = 0, camPitch = 0.32, dragging = false, lastPX = 0, lastPY = 0;
const joy = { active: false, x: 0, y: 0 };
let touchE = false, touchF = false;
addEventListener('keydown', e => { keys[e.code] = true; if (['ArrowUp','ArrowDown','Space'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });
function bindPointer(canvas) {
  canvas.addEventListener('mousedown', e => { dragging = true; lastPX = e.clientX; lastPY = e.clientY; });
  addEventListener('mousemove', e => {
    if (!dragging) return;
    camYaw -= (e.clientX - lastPX) * 0.005; camPitch = clamp(camPitch + (e.clientY - lastPY) * 0.004, 0.05, 1.1);
    lastPX = e.clientX; lastPY = e.clientY;
  });
  addEventListener('mouseup', () => dragging = false);
  canvas.addEventListener('touchstart', e => { const t = e.touches[0]; dragging = true; lastPX = t.clientX; lastPY = t.clientY; }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    if (!dragging) return; const t = e.touches[0];
    camYaw -= (t.clientX - lastPX) * 0.006; camPitch = clamp(camPitch + (t.clientY - lastPY) * 0.005, 0.05, 1.1);
    lastPX = t.clientX; lastPY = t.clientY;
  }, { passive: true });
  canvas.addEventListener('touchend', () => dragging = false);
}
function bindTouchControls() {
  const stick = $('stick'), knob = $('stick-knob');
  if (!stick) return;
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (isTouch) document.body.classList.add('touch-device');
  const move = t => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (t.clientX - cx) / (r.width / 2), dy = (t.clientY - cy) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joy.x = dx; joy.y = dy; joy.active = true;
    knob.style.left = (32 + dx * 30) + 'px'; knob.style.top = (32 + dy * 30) + 'px';
  };
  stick.addEventListener('touchstart', e => { move(e.touches[0]); e.preventDefault(); }, { passive: false });
  stick.addEventListener('touchmove', e => { move(e.touches[0]); e.preventDefault(); }, { passive: false });
  stick.addEventListener('touchcancel',clearInput);
  stick.addEventListener('touchend', () => { joy.x = joy.y = 0; joy.active = false; knob.style.left = '32px'; knob.style.top = '32px'; });
  const hold = (id, set) => { const el = $(id); el.addEventListener('touchstart', e => { set(true); e.preventDefault(); }, { passive: false }); el.addEventListener('touchend', () => set(false)); el.addEventListener('touchcancel', () => set(false)); };
  hold('btn-e', v => touchE = v); hold('btn-f', v => touchF = v);
}
const keyE = () => keys['KeyE'] || touchE;
const keyF = () => keys['KeyF'] || touchF;
function moveInput() {
  let x = 0, y = 0;
  if (keys['KeyW'] || keys['ArrowUp']) y -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) y += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) x -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) x += 1;
  if (joy.active) { x += joy.x; y += joy.y; }
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  return { x, y };
}

// ---------------- Local voice / captions ----------------
const Voice = {
 enabled:true,active:false,
 stop(){window.BluebackVox?.stop()},
 say(text,who){if(!this.active||!this.enabled||AudioSys.muted)return;window.BluebackVox?.start('Number One Fan');window.BluebackVox?.narrate(text,{speaker:who==='narrator'?'NARRATOR':who})}
};
addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); if (currentLevel && !completed) setPause(true); } });
// ---------------- HUD ----------------
const HUD = {
  meters: {},
  show() { $('hud').style.display = 'block'; $('mute-btn').style.display = 'block'; },
  hide() { $('hud').style.display = 'none'; },
  card(title, theme) { $('level-title').textContent = title; $('level-theme').textContent = theme || ''; },
  objective(html) { $('objective').innerHTML = '<b>Objective</b> — ' + html; },
  narrator(text, holdMs) {
    Voice.say(text, 'narrator');
    const n = $('narrator');
    n.innerHTML = '<span class="who">Narrator — Ziggy</span>“' + text + '”';
    n.style.display = 'block';
    clearTimeout(this._nt);
    this._nt = setTimeout(() => { n.style.display = 'none'; }, holdMs || 9000);
  },
  say(speaker, line) {
    Voice.say(line, speaker);
    const n = $('narrator');
    n.innerHTML = '<span class="who">' + speaker + '</span>“' + line + '”';
    n.style.display = 'block';
    clearTimeout(this._nt); this._nt = setTimeout(() => { n.style.display = 'none'; }, 7000);
  },
  toast(text, ms) {
    const t = $('toast'); t.textContent = text; t.style.display = 'block';
    clearTimeout(this._tt); this._tt = setTimeout(() => t.style.display = 'none', ms || 3400);
  },
  prompt(text) { const p = $('prompt'); if (text) { p.textContent = text; p.style.display = 'block'; } else p.style.display = 'none'; },
  meter(id, label, color) {
    if (this.meters[id]) return this.meters[id];
    const wrap = document.createElement('div'); wrap.className = 'meter'; wrap.style.display = 'block';
    wrap.innerHTML = '<label><span>' + label + '</span><span class="val"></span></label><div class="bar"><div class="fill" style="background:' + color + '"></div></div>';
    $('meters').appendChild(wrap);
    const m = { wrap, fill: wrap.querySelector('.fill'), val: wrap.querySelector('.val'),
      set(v, max) { const pct = clamp((v / (max || 100)) * 100, 0, 100); this.fill.style.width = pct + '%'; this.val.textContent = Math.round(v) + (max && max !== 100 ? ' / ' + max : ''); },
      hide() { this.wrap.style.display = 'none'; }, show() { this.wrap.style.display = 'block'; } };
    this.meters[id] = m; return m;
  },
  clearMeters() { Object.values(this.meters).forEach(m => m.wrap.remove()); this.meters = {}; },
  timer(show, text) { const t = $('timer'); t.style.display = show ? 'block' : 'none'; if (text !== undefined) t.textContent = text; },
  dialogue(speaker, line, choices, cb) {
    Voice.say(line, speaker);
    const d = $('dialogue'); d.style.display = 'block';
    d.querySelector('.speaker').textContent = speaker;
    d.querySelector('.line').textContent = line;
    const box = d.querySelector('.choices'); box.innerHTML = '';
    choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.textContent = (i + 1) + '. ' + c.text;
      b.onclick = () => { this.hideDialogue(); cb(c); };
      box.appendChild(b);
    });
    this._dlgKeys = e => {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= choices.length) { removeEventListener('keydown', this._dlgKeys); this.hideDialogue(); cb(choices[n - 1]); }
    };
    addEventListener('keydown', this._dlgKeys);
  },
  hideDialogue() { $('dialogue').style.display = 'none'; if (this._dlgKeys) removeEventListener('keydown', this._dlgKeys); },
  pain(level) { $('vig').style.boxShadow = 'inset 0 0 120px rgba(140,10,0,' + clamp(level, 0, 0.75) + ')'; }
};

// ---------------- Three setup ----------------
const canvas = $('game-canvas');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference:'high-performance' }); } catch(error) { $('start-now').disabled=true; $('intro-sound').disabled=true; document.querySelector('.intro-note').textContent='3D graphics are unavailable. Enable hardware acceleration or try another device.'; throw error; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 600);
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault(); if(currentLevel&&!completed)setPause(true); $('resume-btn').disabled=true; $('resume-btn').textContent='Graphics recovering…'; });
canvas.addEventListener('webglcontextrestored',()=>{$('resume-btn').disabled=false;$('resume-btn').textContent='Resume';if(currentLevel){startLevel(levelNum);HUD.toast('Graphics recovered. Chapter restarted.');}});
bindPointer(canvas);

let world = null;           // THREE.Group for current level
let colliders = [];         // {minX,maxX,minZ,maxZ}
let interactables = [];     // {x,z,r,label,action,when}
let dynamics = [];          // {update(dt,t)}
let snowPts = null;

const MAT = {
  wallIn: new THREE.MeshStandardMaterial({ color: 0x8a6f4d, roughness: 0.95 }),
  wallIn2: new THREE.MeshStandardMaterial({ color: 0x74563a, roughness: 0.95 }),
  floor: new THREE.MeshStandardMaterial({ color: 0x5a4126, roughness: 0.9 }),
  snow: new THREE.MeshStandardMaterial({ color: 0xdfe8f2, roughness: 1 }),
  road: new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 1 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1c1a17, roughness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6e4f2a, roughness: 0.85 }),
  red: new THREE.MeshStandardMaterial({ color: 0x7e1d1d, roughness: 0.8 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc9973f, roughness: 0.4, metalness: 0.5 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xaac6dd, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.5 }),
  glow: new THREE.MeshStandardMaterial({ color: 0xffca66, emissive: 0xff9d2e, emissiveIntensity: 1.6 }),
  black: new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.6 })
};
// Seeded material grain and surface finish, local textures with bounded memory.
function surfaceTexture(kind) {
 const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
 const c = canvas.getContext('2d'), data = c.createImageData(128,128);
 let state = 8831;
 for (let y=0;y<128;y++) for (let x=0;x<128;x++) {
   state = (Math.imul(state,1664525)+1013904223)>>>0;
   const grain = (state>>>24)/255;
   let n = 202 + grain*45;
   if(kind==='wood') n -= (Math.sin(x*.36+Math.sin(y*.13)*1.6)+1)*17 + (x%32<2?32:0);
   if(kind==='road') n -= grain*50;
   if(kind==='plaster') n -= (Math.sin(y*.12)*Math.sin(x*.16))*10;
   const i=(y*128+x)*4; data.data[i]=data.data[i+1]=data.data[i+2]=n; data.data[i+3]=255;
 }
 c.putImageData(data,0,0); const t = new THREE.CanvasTexture(canvas);
 t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy()); return t;
}
for (const [name, kind] of [['floor','wood'],['wood','wood'],['wallIn','plaster'],['wallIn2','plaster'],['road','road']]) MAT[name].map = surfaceTexture(kind);
const persistentMaterials = new Set(Object.values(MAT));
function disposeObject(root) {
 if(!root) return;
 const geometries=new Set(), materials=new Set(), textures=new Set();
 root.traverse(o=>{if(o.geometry) geometries.add(o.geometry); if(o.material) for(const m of [].concat(o.material)) if(!persistentMaterials.has(m)) materials.add(m);
 if(o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }});
 for(const m of materials) { for(const v of Object.values(m)) if(v && v.isTexture) textures.add(v); m.dispose(); }
 for(const t of textures) t.dispose(); for(const g of geometries) g.dispose();
 root.removeFromParent();
}
function box(parent, x, y, z, w, h, d, mat, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || MAT.dark);
  m.position.set(x, y, z); m.castShadow = !(opts && opts.noShadow); m.receiveShadow = true;
  parent.add(m); return m;
}
function collide(x, z, w, d) { colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }); }
function wallSeg(parent, x, z, w, d, h, mat, solid) {
  const m = box(parent, x, (h || 3) / 2, z, w, h || 3, d, mat || MAT.wallIn);
  if (solid !== false) collide(x, z, w, d);
  return m;
}
function hitWall(px, pz, r) {
  for (const c of colliders) {
    if (px > c.minX - r && px < c.maxX + r && pz > c.minZ - r && pz < c.maxZ + r) return c;
  }
  return null;
}
function moveWithCollision(ent, dx, dz, r) {
  let nx = ent.pos.x + dx, nz = ent.pos.z + dz;
  const bound=levelNum===6?110:levelNum===9?155:levelNum===1&&L.phase==='drive'?180:44;
  if (Math.abs(nx)<=bound && !hitWall(nx, ent.pos.z, r)) ent.pos.x = nx;
  if (Math.abs(nz)<=bound && !hitWall(ent.pos.x, nz, r)) ent.pos.z = nz;
}
function makeSnow(parent, area, count) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { pos[i * 3] = (Math.random() - 0.5) * area; pos[i * 3 + 1] = Math.random() * 18; pos[i * 3 + 2] = (Math.random() - 0.5) * area; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.85 }));
  parent.add(pts);
  dynamics.push({ update(dt, t, cx, cz) {
    const a = geo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      a[i * 3 + 1] -= dt * (1.6 + (i % 5) * 0.3);
      a[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.7;
      if (a[i * 3 + 1] < 0) { a[i * 3 + 1] = 18; a[i * 3] = cx + (Math.random() - 0.5) * area; a[i * 3 + 2] = cz + (Math.random() - 0.5) * area; }
    }
    geo.attributes.position.needsUpdate = true;
  }});
  return pts;
}
function labelSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d'); g.fillStyle = 'rgba(8,6,4,0.72)'; g.fillRect(0, 0, 512, 96);
  g.font = 'bold 40px Georgia'; g.fillStyle = color || '#e8b64c'; g.textAlign = 'center'; g.fillText(text, 256, 62);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  sp.scale.set(4.6, 0.86, 1); return sp;
}

// ---------------- The house at the fictional Highland residence Highland ----------------
/* Plan (x east, z south; front door faces +z toward street):
   Spare room x[-12,-5] z[-4,4] | Hallway z[-1,1] x[-5,11] | Pantry x[7,11] z[-6,-1]
   Kitchen x[4,11] z[1,8] | Shrine/front room x[-5,4] z[1,8] | Bath nook x[-5,-1] z[-6,-1] */
const HOUSE = { frontDoorX: 0, bedPos: { x: -9.5, z: 0.5 }, typePos: { x: -10.6, z: 3.2 }, shrinePos: { x: -0.5, z: 7.6 }, turntablePos: { x: 2.8, z: 7.2 } };
function buildHouse(parent, opt) {
  opt = opt || {};
  const wallMat = opt.underworld ? new THREE.MeshStandardMaterial({ color: 0x3a0f0f, roughness: 1 }) : MAT.wallIn;
  const wallMat2 = opt.underworld ? new THREE.MeshStandardMaterial({ color: 0x2a0a0a, roughness: 1 }) : MAT.wallIn2;
  const H = opt.underworld ? 4.6 : 3;
  // floor + ceiling
  const fl = box(parent, 0, -0.05, 1, 26, 0.1, 18, opt.underworld ? MAT.black : MAT.floor, { noShadow: true }); fl.castShadow = false;
  box(parent, 0, H + 0.05, 1, 26, 0.1, 18, MAT.dark, { noShadow: true });
  // perimeter walls (front wall has door gap at x[-0.8,0.8] and window gaps)
  wallSeg(parent, -6.75, -8, 12.5, 0.3, H, wallMat); wallSeg(parent, 8.25, -8, 7.5, 0.3, H, wallMat);           // back
  wallSeg(parent, -13, 1, 0.3, 18, H, wallMat);                                                                    // west (spare room window built below)
  wallSeg(parent, 13, 1, 0.3, 18, H, wallMat);                                                                     // east
  wallSeg(parent, -6.9, 10, 12.2, 0.3, H, wallMat); wallSeg(parent, 7.1, 10, 11.8, 0.3, H, wallMat);               // front segments
  box(parent, 0, H - 0.35, 10, 1.9, 0.7, 0.3, wallMat);                                                            // lintel over front door
  // interior partitions
  wallSeg(parent, -5, -2.5, 0.3, 5, H, wallMat2); wallSeg(parent, -5, 5.5, 0.3, 5, H, wallMat2);                    // spare room east wall, door gap z[-0.5? no: gap at hallway]
  wallSeg(parent, -8.5, 4, 7, 0.3, H, wallMat2);                                                                   // spare room south (partial: leaves shrine open west)
  wallSeg(parent, -1, -1, 8, 0.3, H, wallMat2); wallSeg(parent, 8.5, -1, 5, 0.3, H, wallMat2);                     // hall north wall w/ pantry gap
  wallSeg(parent, 4, 4.5, 0.3, 7, H, wallMat2);                                                                    // shrine/kitchen divider, gap at hall z~1
  wallSeg(parent, 7, -3.5, 0.3, 5, H, wallMat2);                                                                   // pantry west wall, gap at z[-1..]
  wallSeg(parent, -3, -6, 4, 0.3, H, wallMat2);                                                                    // bath nook
  // windows (glass panes in west + front walls, snow visible)
  const winMat = opt.night ? MAT.glass : MAT.glow;
  const w1 = box(parent, -12.95, 1.7, 0.5, 0.12, 1.3, 2.2, winMat, { noShadow: true }); w1.castShadow = false;
  const w2 = box(parent, -6, 1.8, 9.95, 2.4, 1.3, 0.12, winMat, { noShadow: true }); w2.castShadow = false;
  const w3 = box(parent, 8.6, 1.8, 9.95, 2.4, 1.3, 0.12, winMat, { noShadow: true }); w3.castShadow = false;
  // Architectural detail: baseboards, crown molding, window trim, lamps and floor runner.
  for (const z of [-7.8,9.8]) for (const x of [-7,7]) {
    box(parent,x,.14,z,11,.23,.12,MAT.wood,{noShadow:true});
    box(parent,x,H-.14,z,11,.17,.13,MAT.wood,{noShadow:true});
  }
  for(const x of [-12.8,12.8]) { box(parent,x,.13,1,.12,.22,17,MAT.wood,{noShadow:true}); }
  for(const [x,z] of [[-6,9.82],[8.6,9.82]]) {
    for(const dx of [-1.27,1.27]) box(parent,x+dx,1.8,z,.12,1.58,.10,MAT.wood);
    for(const dy of [-.7,.7]) box(parent,x,1.8+dy,z,2.65,.12,.10,MAT.wood);
  }
  box(parent,-9.0,0.018,-1.3,3.8,.035,4.0,MAT.red,{noShadow:true});
  const lamp = new THREE.Group(); lamp.position.set(-11.7,0,-2.2); parent.add(lamp);
  box(lamp,0,.6,0,.8,1.2,.8,MAT.wood);
  const lampshade=new THREE.Mesh(new THREE.CylinderGeometry(.22,.42,.52,18),MAT.glow);
  lampshade.position.y=1.52; lamp.add(lampshade);
  // ---- spare room furniture ----
  const bed = new THREE.Group(); bed.position.set(HOUSE.bedPos.x, 0, HOUSE.bedPos.z); parent.add(bed);
  box(bed, 0, 0.35, 0, 2.4, 0.5, 4.4, MAT.wood); box(bed, 0, 0.68, 0, 2.2, 0.22, 4.2, new THREE.MeshStandardMaterial({ color: 0xd8cfc0 }));
  box(bed, 0, 0.85, -1.8, 2.0, 0.25, 0.7, new THREE.MeshStandardMaterial({ color: 0xf0ead8 }));
  box(bed, 0, 1.05, 0, 2.5, 0.9, 0.15, MAT.wood);
  const tray = box(parent, HOUSE.typePos.x, 0.95, HOUSE.typePos.z, 1.5, 0.08, 1.0, MAT.wood);
  const typewriter = new THREE.Group(); typewriter.position.set(HOUSE.typePos.x, 1.12, HOUSE.typePos.z); parent.add(typewriter);
  box(typewriter, 0, 0, 0, 0.85, 0.22, 0.6, MAT.black); box(typewriter, 0, 0.22, -0.1, 0.7, 0.3, 0.08, new THREE.MeshStandardMaterial({ color: 0xe8e2d2 }));
  // medicine cabinet (west wall)
  box(parent, -12.7, 1.8, -3, 0.25, 1.1, 0.9, MAT.gold);
  // wheelchair (spare room corner)
  const wc = buildWheelchair(parent, -6.2, 3.4);
  // fireplace tools by shrine fireplace
  box(parent, -4.4, 0.5, 7.4, 0.18, 1.0, 0.18, MAT.black);
  // ---- shrine room ----
  box(parent, -0.5, 0.25, 9.7, 3.4, 0.5, 0.5, MAT.red); // fireplace base on front wall
  const fire = box(parent, -0.5, 0.55, 9.75, 1.6, 0.6, 0.3, new THREE.MeshStandardMaterial({ color: 0xff7722, emissive: 0xff5500, emissiveIntensity: 2 }), { noShadow: true });
  const fireLight = new THREE.PointLight(0xff8033, opt.fire ? 2.4 : 0.7, 12, 1.6); fireLight.position.set(-0.5, 1.1, 8.8); parent.add(fireLight);
  dynamics.push({ update(dt, t) { fireLight.intensity = (opt.fire ? 2.2 : 0.65) + Math.sin(t * 11) * 0.25 + Math.sin(t * 23.7) * 0.15; fire.material.emissiveIntensity = 1.7 + Math.sin(t * 13) * 0.4; } });
  // shrine frames along south + west shrine walls
  for (let i = 0; i < 6; i++) {
    const f = box(parent, -4.4 + i * 0.02, 1.4 + (i % 3) * 0.55, 4.6 + i * 0.75, 0.08, 0.95, 0.7, i === 5 ? MAT.wallIn2 : MAT.gold, { noShadow: true });
    f.castShadow = false;
  }
  const blank = box(parent, 3.6, 1.8, 9.8, 0.9, 1.2, 0.08, new THREE.MeshStandardMaterial({ color: 0xefe6cc }), { noShadow: true }); blank.castShadow = false;
  // turntable
  const tt = new THREE.Group(); tt.position.set(HOUSE.turntablePos.x, 0, HOUSE.turntablePos.z); parent.add(tt);
  box(tt, 0, 0.45, 0, 1.1, 0.9, 0.8, MAT.wood);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 24), MAT.black); disc.position.set(0, 0.93, 0); tt.add(disc);
  dynamics.push({ update(dt, t) { if (tt.userData.spin) disc.rotation.y += dt * 6; } });
  tt.userData.isTurntable = true;
  // kitchen: counters, kettle
  box(parent, 10.5, 0.5, 4.5, 3.4, 1.0, 0.8, MAT.wallIn2); box(parent, 7.5, 0.5, 7.6, 5, 1.0, 0.8, MAT.wallIn2);
  box(parent, 10.4, 1.15, 4.2, 0.35, 0.3, 0.3, MAT.gold);
  // pantry: shelves + key hook
  box(parent, 10.6, 1.2, -5.5, 0.7, 2.2, 3.4, MAT.wood);
  const keyMesh = box(parent, 7.3, 1.7, -3.2, 0.1, 0.3, 0.05, MAT.glow, { noShadow: true });
  // hallway runner + doors (visual)
  box(parent, 3, 0.02, 0, 15, 0.04, 1.7, MAT.red, { noShadow: true });
  // basement hatch in pantry floor (visual)
  box(parent, 9, 0.03, -4, 1.6, 0.05, 1.6, MAT.black, { noShadow: true });
  // lighting
  const amb = new THREE.AmbientLight(opt.underworld ? 0x662222 : 0xffe0b3, opt.night ? 0.25 : 0.5); parent.add(amb);
  const warm = new THREE.PointLight(opt.underworld ? 0xff3322 : 0xffc37a, opt.night ? 0.7 : 1.15, 26, 1.4);
  warm.position.set(0, 2.7, 2); warm.castShadow = !opt.night; parent.add(warm);
  const lamp2 = new THREE.PointLight(0xffb36b, 0.5, 12, 1.5); lamp2.position.set(-9, 2.2, 0); parent.add(lamp2);
  return { typewriter, turntable: tt, disc, keyMesh, fireLight, bed };
}
function buildWheelchair(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const wheelG = new THREE.TorusGeometry(0.42, 0.045, 8, 20);
  [-0.33, 0.33].forEach(dx => {
    const w = new THREE.Mesh(wheelG, MAT.black); w.position.set(dx, 0.42, 0.1); g.add(w);
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 14), MAT.black); sw.position.set(dx, 0.14, -0.42); g.add(sw);
  });
  box(g, 0, 0.52, 0, 0.62, 0.07, 0.6, MAT.red); box(g, 0, 0.95, 0.32, 0.62, 0.55, 0.07, MAT.red);
  return g;
}
function buildStreet(parent, opt) {
  opt = opt || {};
  const ground = box(parent, 0, -0.08, 26, 90, 0.1, 60, MAT.snow, { noShadow: true }); ground.castShadow = false; ground.receiveShadow = true;
  const road = box(parent, 0, 0.0, 20, 90, 0.06, 7, MAT.road, { noShadow: true }); road.castShadow = false;
  box(parent, 0, 0.01, 12.4, 90, 0.05, 1.6, new THREE.MeshStandardMaterial({ color: 0xb9c2cc }), { noShadow: true }); // sidewalk
  // porch + steps for the fictional Highland residence
  box(parent, 0, 0.18, 11, 4.4, 0.36, 2, MAT.wood, { noShadow: true });
  // neighbor houses
  [-26, -15, 15, 26].forEach((hx, i) => {
    box(parent, hx, 2.2, 6, 8, 4.4, 9, i % 2 ? MAT.wallIn2 : MAT.wallIn);
    box(parent, hx, 4.9, 6, 9, 1, 10, MAT.dark);
    const lw = box(parent, hx - 1.5, 2.4, 10.6, 1.4, 1.2, 0.1, MAT.glow, { noShadow: true }); lw.castShadow = false;
    collide(hx, 6, 8.4, 9.4);
  });
  // houses across the street
  [-20, 0, 20].forEach(hx => {
    box(parent, hx, 2.4, 33, 10, 4.8, 8, MAT.wallIn2);
    box(parent, hx, 5.3, 33, 11, 1, 9, MAT.dark);
    collide(hx, 33, 10.4, 8.4);
  });
  // streetlights
  [-30, -10, 10, 30].forEach(lx => {
    box(parent, lx, 2.6, 15.6, 0.16, 5.2, 0.16, MAT.black);
    const bulb = box(parent, lx, 5.3, 15.6, 0.5, 0.22, 0.5, MAT.glow, { noShadow: true }); bulb.castShadow = false;
    const pl = new THREE.PointLight(0xffd9a0, opt.dawn ? 0.35 : 0.8, 15, 1.6); pl.position.set(lx, 5.1, 15.6); parent.add(pl);
  });
  const moon = new THREE.DirectionalLight(opt.dawn ? 0xffc9a3 : 0x9db8dd, opt.dawn ? 0.85 : 0.4);
  moon.position.set(-18, 30, -12); moon.castShadow = true;
  moon.shadow.camera.left = -40; moon.shadow.camera.right = 40; moon.shadow.camera.top = 40; moon.shadow.camera.bottom = -40;
  parent.add(moon);
  if (!opt.noSign) { const s = labelSprite('HIGHLAND DISTRICT — KCMO'); s.position.set(6.4, 3.4, 12.2); parent.add(s); }
}

// ---------------- Characters (full-size human rigs) ----------------
function makeHuman(opt) {
  opt = opt || {};
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: opt.skin || 0x8a5a34, roughness: 0.8 });
  const cloth = new THREE.MeshStandardMaterial({ color: opt.cloth || 0x33415e, roughness: 0.9 });
  const cloth2 = new THREE.MeshStandardMaterial({ color: opt.cloth2 || 0x22242a, roughness: 0.9 });
  const s = opt.scale || 1;
  const pelvis = new THREE.Group(); pelvis.position.y = 0.98 * s; g.add(pelvis);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.23*s,0.22*s,5,12),cloth); torso.scale.set(1.05,1.05,.70); torso.position.y=.32*s; torso.castShadow=true; pelvis.add(torso);
  const head = new THREE.Group(); head.position.y = 0.78 * s; pelvis.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155 * s, 14, 12), skin); skull.position.y = 0.12 * s; skull.castShadow = true; head.add(skull);
  if (opt.hat) { const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.26 * s, 0.05 * s, 14), MAT.black); brim.position.y = 0.22 * s; head.add(brim); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.16 * s, 0.16 * s, 14), MAT.black); top.position.y = 0.3 * s; head.add(top); }
  if (opt.hair) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.165 * s, 14, 10, 0, Math.PI * 2, 0, 1.9), new THREE.MeshStandardMaterial({ color: opt.hair, roughness: 1 })); h.position.y = 0.14 * s; head.add(h); }
  function limb(mat, w, len) {
    const grp = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(w*.52,len-w,4,9),mat);
    m.position.y=-len/2; m.castShadow=true; grp.add(m);
    const end = new THREE.Mesh(new THREE.SphereGeometry(w*.45,8,6),mat===cloth?skin:MAT.black);
    end.scale.set(1,.8,mat===cloth?1:1.7); end.position.set(0,-len,mat===cloth?0:.045); grp.add(end); return grp;
  }
  const armL = limb(cloth, 0.13 * s, 0.62 * s); armL.position.set(-0.34 * s, 0.58 * s, 0); pelvis.add(armL);
  const armR = limb(cloth, 0.13 * s, 0.62 * s); armR.position.set(0.34 * s, 0.58 * s, 0); pelvis.add(armR);
  const legL = limb(cloth2, 0.16 * s, 0.95 * s); legL.position.set(-0.14 * s, 0, 0); g.add(legL); legL.position.y = 0.98 * s;
  const legR = limb(cloth2, 0.16 * s, 0.95 * s); legR.position.set(0.14 * s, 0, 0); g.add(legR); legR.position.y = 0.98 * s;
  for (const x of [-.055,.055]) {
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.014*s,7,5),MAT.black); eye.position.set(x*s,.15*s,.142*s); head.add(eye);
  }
  g.userData.parts = { pelvis, head, armL, armR, legL, legR };
  g.userData.walkPhase = Math.random() * 6;
  return g;
}
function animateHuman(g, speed, dt, crawl) {
  const p = g.userData.parts; if (!p) return;
  g.userData.walkPhase += dt * (speed > 0.1 ? speed * 3.4 : 0);
  const ph = g.userData.walkPhase, sw = clamp(speed * 0.32, 0, 0.55);
  if (crawl) {
    p.pelvis.position.y = 0.42; p.pelvis.rotation.x = 1.15;
    p.legL.rotation.x = -1.2 + Math.sin(ph) * 0.3; p.legR.rotation.x = -1.2 + Math.cos(ph) * 0.3;
    p.armL.rotation.x = -1.4 + Math.sin(ph) * 0.5; p.armR.rotation.x = -1.4 + Math.cos(ph) * 0.5;
  } else {
    p.pelvis.position.y = 0.98 + Math.abs(Math.sin(ph)) * 0.03 * (speed > 0.1 ? 1 : 0);
    p.pelvis.rotation.x = 0;
    p.legL.rotation.x = Math.sin(ph) * sw; p.legR.rotation.x = -Math.sin(ph) * sw;
    p.armL.rotation.x = -Math.sin(ph) * sw * 0.8; p.armR.rotation.x = Math.sin(ph) * sw * 0.8;
  }
}

// ---------------- Player ----------------
const player = {
  mesh: null, pos: new THREE.Vector3(), yaw: 0, speed: 3.4, crawl: false, health: 100, pain: 0,
  spawn(x, z, yaw, opt) {
    opt = opt || {};
    if (this.mesh) disposeObject(this.mesh);
    this.mesh = makeHuman(opt.look || { cloth: 0x5e1f1f, cloth2: 0x1d1d22, hat: true });
    this.pos.set(x, 0, z); this.yaw = yaw || 0;
    this.canCrawl = false; this.crawl = !!opt.crawl; this.speed = opt.speed || 3.4;
    this.health = opt.health !== undefined ? opt.health : 100; this.pain = 0;
    this.mesh.position.copy(this.pos);
    scene.add(this.mesh);
    return this.mesh;
  },
  update(dt) {
    const mv = moveInput();
    const crawlKey = keys['ShiftLeft'] || keys['ShiftRight'];
    const crawling = this.crawl || crawlKey && this.canCrawl;
    let sp = this.speed * (crawling ? 0.38 : 1);
    if (this.pain > 60) sp *= 0.75;
    let moving = 0;
    if (mv.x || mv.y) {
      // camera forward (horizontal) = (-sin(camYaw), -cos(camYaw)); right = (cos, -sin) in xz
      const fx = Math.sin(camYaw) * mv.y + Math.cos(camYaw) * mv.x;
      const fz = Math.cos(camYaw) * mv.y - Math.sin(camYaw) * mv.x;
      moveWithCollision(this, fx * sp * dt, fz * sp * dt, 0.36);
      this.yaw = Math.atan2(fx, fz);
      this.stepTime = (this.stepTime || 0) + dt*sp; if(this.stepTime > 1.25){ this.stepTime=0; AudioSys.thud(); }
      moving = sp;
    }
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;
    animateHuman(this.mesh, moving, dt, crawling);
    if (this.vehicleChair) { this.vehicleChair.position.set(this.pos.x, 0, this.pos.z); this.vehicleChair.rotation.y = this.yaw; }
  }
};
// camera: smooth third-person follow + level-start push-in
const camState = { intro: 0, from: new THREE.Vector3(), active: true };
function startPushIn(fromPos) { camState.intro = 2.6; camState.from.copy(fromPos); }
function updateCamera(dt) {
  if (!player.mesh) return;
  const target = player.pos.clone(); target.y += player.crawl ? 0.8 : 1.55;
  const indoor = Math.abs(target.x)<13 && target.z>-8 && target.z<10 && levelNum!==6;
  const back = indoor ? 3.4 : 5.2, h = indoor ? .60 + Math.sin(camPitch)*.45 : 1.6 + Math.sin(camPitch) * 2.4;
  const ideal = new THREE.Vector3(
    target.x - Math.sin(camYaw) * -back * Math.cos(camPitch) * -1,
    target.y + h,
    target.z - Math.cos(camYaw) * -back * Math.cos(camPitch) * -1);
  // camera sits behind player relative to yaw: offset = -(forward)*back where forward=(sin(camYaw)*-1...)
  ideal.set(target.x + Math.sin(camYaw) * back * Math.cos(camPitch), target.y + h, target.z + Math.cos(camYaw) * back * Math.cos(camPitch));
  if (indoor) {
    // Clip camera against walls, never above the ceiling.
    const ray = ideal.clone().sub(target);
    for (let f=.07;f<=1;f+=.07) {
      const x=target.x+ray.x*f,z=target.z+ray.z*f;
      if(hitWall(x,z,.17)){ideal.copy(target).addScaledVector(ray,Math.max(.10,f-.12)); break;}
    }
    camState.intro=0;
  }
  if (camState.intro > 0) {
    camState.intro -= dt;
    const t = clamp(1 - camState.intro / 2.6, 0, 1), e = t * t * (3 - 2 * t);
    camera.position.lerpVectors(camState.from, ideal, e);
  } else {
    camera.position.lerp(ideal, 1 - Math.pow(0.0001, dt));
  }
  if(indoor && hitWall(camera.position.x,camera.position.z,.1)) camera.position.copy(ideal);
  camera.lookAt(target.x, target.y + 0.1, target.z);
}

// ---------------- Mara (patrolling NPC with vision cone) ----------------
class Mara {
  constructor(parent, waypoints, opt) {
    opt = opt || {};
    this.mesh = makeHuman({ cloth: 0x707a68, cloth2: 0x4a4238, hair: 0xb8b0a0, skin: 0x75472c, scale: opt.scale || 1 });
    parent.add(this.mesh);
    this.pos = this.mesh.position; this.pos.set(waypoints[0].x, 0, waypoints[0].z);
    this.wps = waypoints; this.wi = 0; this.wait = 0; this.speed = opt.speed || 1.6;
    this.yaw = 0; this.alert = 0; this.enabled = true; this.stun = 0; this.rushAt = null;
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffcc55, transparent: true, opacity: opt.coneOpacity !== undefined ? opt.coneOpacity : 0.10, side: THREE.DoubleSide, depthWrite: false }));
    this.cone.rotation.x = Math.PI / 2; this.cone.position.y = 1.2; parent.add(this.cone);
  }
  sees(targetPos, maxDist) {
    const d = dist2d(this.pos, targetPos);
    if (d > (maxDist || 7.5)) return false;
    const ang = Math.atan2(targetPos.x - this.pos.x, targetPos.z - this.pos.z);
    let diff = Math.abs(((ang - this.yaw) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
    if (diff >= 0.62) return false;
    for(let f=.10; f<.95; f+=.075) if(hitWall(lerp(this.pos.x,targetPos.x,f),lerp(this.pos.z,targetPos.z,f),.05)) return false;
    return true;
  }
  update(dt) {
    if (!this.enabled) { this.cone.visible = false; return; }
    this.cone.visible = true;
    if (this.stun > 0) { this.stun -= dt; animateHuman(this.mesh, 0, dt, false); this.syncCone(); return; }
    let target = null, sp = this.speed;
    if (this.rushAt) { target = this.rushAt; sp = this.speed * 2.1; if (dist2d(this.pos, target) < 0.8) this.rushAt = null; }
    else {
      const wp = this.wps[this.wi];
      if (this.wait > 0) { this.wait -= dt; animateHuman(this.mesh, 0, dt, false); this.syncCone(); return; }
      target = wp;
      if (dist2d(this.pos, wp) < 0.4) { this.wi = (this.wi + 1) % this.wps.length; this.wait = wp.wait || 1.2; }
    }
    if (target) {
      const dx = target.x - this.pos.x, dz = target.z - this.pos.z, m = Math.hypot(dx, dz);
      if (m > 0.05) {
        const holder = { pos: this.pos };
        moveWithCollision(holder, dx / m * sp * dt, dz / m * sp * dt, 0.36);
        this.yaw = Math.atan2(dx, dz);
      }
    }
    this.mesh.rotation.y = this.yaw;
    animateHuman(this.mesh, sp, dt, false);
    this.syncCone();
  }
  syncCone() {
    // apex at Mara, wide end 6m ahead of her facing (facing dir = (sin yaw, cos yaw) in xz)
    this.cone.position.set(this.pos.x + Math.sin(this.yaw) * 3, 1.2, this.pos.z + Math.cos(this.yaw) * 3);
    this.cone.rotation.order = 'YXZ'; this.cone.rotation.y = this.yaw; this.cone.rotation.x = -Math.PI / 2; this.cone.rotation.z = 0;
  }
}

// ---------------- Interact + projectiles ----------------
let nearInteract = null;
let paused = false, session = 0, completed = false, frameCount = 0;
const later = (fn, ms) => { const token = session; return setTimeout(() => { if (token === session) fn(); }, ms); };
function clearInput() { Object.keys(keys).forEach(k => keys[k] = false); joy.x = joy.y = 0; joy.active = false; dragging = false; touchE = touchF = false; if ($('stick-knob')) { $('stick-knob').style.left = '32px'; $('stick-knob').style.top = '32px'; } }
function addInteract(x, z, r, label, action, when) { interactables.push({ x, z, r, label, action, when }); }
function updateInteract(keepPrompt=false) {
  nearInteract = null;
  for (const it of interactables) {
    if (it.when && !it.when()) continue;
    if (levelNum===6 && L.inCar && typeof it.x !== 'function') continue;
    const x=typeof it.x==='function'?it.x():it.x, z=typeof it.z==='function'?it.z():it.z;
    if (Math.hypot(player.pos.x-x,player.pos.z-z) < it.r && (!nearInteract || Math.hypot(player.pos.x-x,player.pos.z-z)<nearInteract.distance)) { nearInteract={...it,distance:Math.hypot(player.pos.x-x,player.pos.z-z)}; }
  }
  if(nearInteract || !keepPrompt) HUD.prompt(nearInteract ? ('[E] ' + nearInteract.label) : null);
  if (nearInteract && keyE() && !updateInteract._held) nearInteract.action();
  updateInteract._held = !!keyE();
}
const projectiles = [];
function throwObject(from, dirYaw, opt) {
  opt = opt || {};
  const m = box(scene, from.x, 1.2, from.z, opt.size || 0.28, opt.size || 0.28, opt.size || 0.28, opt.mat || MAT.wood, { noShadow: true });
  projectiles.push({ mesh: m, vx: Math.sin(dirYaw) * (opt.power || 9), vz: Math.cos(dirYaw) * (opt.power || 9), vy: opt.up || 2.6, dmg: opt.dmg || 10, onLand: opt.onLand, spin: Math.random() * 8 });
  AudioSys.blip(300, 0.06, 0.04, 'triangle');
}
function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.vy -= 16 * dt;
    p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
    p.mesh.rotation.x += p.spin * dt; p.mesh.rotation.z += p.spin * 0.7 * dt;
    if (p.mesh.position.y <= 0.15 || hitWall(p.mesh.position.x,p.mesh.position.z,.06)) {
      p.mesh.position.y = 0.15; AudioSys.thud();
      if (p.onLand) p.onLand(p.mesh.position);
      disposeObject(p.mesh); projectiles.splice(i, 1);
    }
  }
}

// ---------------- Level framework ----------------
let annie = null, currentLevel = null, levelNum = 0, camOverride = null, L = {};
const NARR = {
  open: 'Every king has a kingdom. His was a city that sang his name back at him. But kingdoms end at a front door — and behind one door on Highland Avenue, his biggest believer was waiting to collect what she believed he owed her.',
  l1: 'She pulled him out of the fire and into the furnace, and called it love both times.',
  l2: 'Absolute power in that house wore a cardigan and kept a medication schedule.',
  l3: 'He wrote by day like a man possessed, and crawled by night like a man escaping — which is to say, the same man, working.',
  l4: 'She took his wheels and thought she had taken his road. She had never once asked what a man from Kansas City does with a wall. He writes on it. Then he walks through it.',
  l5: 'All sixes and sevens — that’s what the old folks called a house where nothing is where it should be. He had ninety seconds to make sure the right man felt it.',
  l6: 'She had taken one man. She had not reckoned on the strength of a city united: take the king, and the kingdom comes to your street.',
  l7: 'She burned his book to teach him what a story is worth. He answered with the oldest trick a performer knows: when they take your stage, make the whole street your stage.',
  l8: 'She wanted the character back the way you want a bird back — in the cage, singing on command. He wrote her the truth instead: anything that comes back, comes back its own.',
  l9true: 'She said she was his number one fan, and in the end she was right about exactly one thing — she was the one who made him prove what the crown was for. It was never for the taking. It was for the holding back.',
  l9less: 'The city remembers what its king did in that room.'
};
function clearWorld() {
  session++; completed=false; clearInput(); updateInteract._held=false; Voice.stop();
  clearTimeout(HUD._nt); clearTimeout(HUD._tt); $('narrator').style.display='none'; $('toast').style.display='none';
  if (world) disposeObject(world);
  world = new THREE.Group(); scene.add(world);
  colliders = []; interactables = []; dynamics = [];
  projectiles.forEach(p => disposeObject(p.mesh)); projectiles.length = 0;
  if (player.mesh) { disposeObject(player.mesh); player.mesh = null; }
  if (player.vehicleChair) { disposeObject(player.vehicleChair); player.vehicleChair = null; }
  annie = null; camOverride = null; L = {};
  HUD.clearMeters(); HUD.timer(false); HUD.prompt(null); HUD.hideDialogue(); HUD.pain(0);
  scene.fog = null;
}
function sky(color, fogColor, fogNear, fogFar) {
  scene.background = new THREE.Color(color);
  if (fogColor !== undefined) scene.fog = new THREE.Fog(fogColor, fogNear || 30, fogFar || 120);
}
function startLevel(n) {
  if (!Number.isInteger(n) || n<1 || n>9) return;
  setPause(false); levelNum = n;
  $('overlay').style.display = 'none'; $('title-screen').style.display = 'none'; $('intro-screen').style.display = 'none';
  HUD.show(); AudioSys.init();
  clearWorld();
  currentLevel = LEVELS[n];
  HUD.card('Level ' + n + ' — ' + currentLevel.title, currentLevel.theme);
  $('help').innerHTML = currentLevel.help || '';
  currentLevel.start();
  camera.position.set(player.pos.x,3,player.pos.z+4);
  $('ending-choice').hidden=true; $('wayfinder').hidden=true;
  $('chapter-count').textContent = String(n).padStart(2,'0')+' / 09';
  $('game-tools').hidden=false;
}
function levelDone(title, text, opts) {
  opts = opts || {};
  if (completed) return; completed=true;
  if (levelNum >= save.unlocked && levelNum < 9) { save.unlocked = levelNum + 1; }
  if (opts.ending) save.ending = opts.ending;
  persist();
  later(() => {
    $('ov-title').textContent = title;
    $('ov-text').textContent = text;
    const nx = $('ov-next');
    const vid = $('ov-video'), vlab = $('ov-video-label');
    if (opts.encore) { vlab.style.display='block'; vid.style.display='block'; vid.innerHTML='<div class="encore"><span>BLUEBACK GAMING</span><strong>THE CITY<br>REMEMBERS</strong><small>A rose. An empty seat. A second chance.</small></div>'; }
    else { vlab.style.display='none'; vid.style.display='none'; vid.innerHTML=''; }
    if (levelNum < 9) { nx.textContent = 'Continue — Level ' + (levelNum + 1); nx.onclick = () => startLevel(levelNum + 1); }
    else { nx.textContent = 'Back to Title'; nx.onclick = () => showTitle(); }
    $('overlay').style.display = 'flex';
  }, opts.delay || 2600);
}
function showTitle() {
  $('overlay').style.display = 'none'; $('intro-screen').style.display = 'none';
  setPause(false); HUD.hide(); clearWorld(); currentLevel = null; $('game-tools').hidden=true;
  sky(0x0b0906);
  buildTitleButtons();
  $('title-screen').style.display = 'flex';
}
function buildTitleButtons() {
  const wrap = $('level-select'); wrap.innerHTML = '';
  for (let n = 1; n <= 9; n++) {
    const b = document.createElement('button');
    b.innerHTML = '<span class="lv">Level ' + n + '</span>' + LEVELS[n].title;
    b.disabled = n > save.unlocked;
    b.onclick = () => startLevel(n);
    wrap.appendChild(b);
  }
  $('start-btn').textContent = save.unlocked > 1 ? 'Continue — Level ' + save.unlocked : 'Begin — Level 1';
  $('start-btn').onclick = () => startLevel(Math.min(save.unlocked, 9));
}

// ---------------- LEVEL 1 — THE WRECK ----------------
const LEVELS = [null,
{ title: 'THE WRECK', theme: 'Whiteout — the fall',
  help: 'Drive: A / D steer · Survey: WASD move · E tag objects · Drag mouse to look',
  start() {
    sky(0x11161f, 0x11161f, 8, 70);
    L.phase = 'drive'; L.t = 0; L.slide = 0; L.skipPlayerMove = true;
    // icy road running toward -z
    const road = box(world, 0, -0.05, -80, 16, 0.1, 220, MAT.road, { noShadow: true }); road.castShadow = false;
    box(world, 0, -0.06, -80, 90, 0.08, 220, MAT.snow, { noShadow: true });
    for (let i = 0; i < 14; i++) { box(world, -9.5, 2.5, -i * 16, 0.18, 5, 0.18, MAT.black); const b = box(world, -9.5, 5.1, -i * 16, 0.5, 0.2, 0.5, MAT.glow, { noShadow: true }); b.castShadow = false; }
    const dl = new THREE.DirectionalLight(0xaFC4de, 0.5); dl.position.set(6, 20, 4); world.add(dl);
    world.add(new THREE.AmbientLight(0x8899bb, 0.5));
    L.car = new THREE.Group(); world.add(L.car);
    box(L.car, 0, 0.55, 0, 1.9, 0.65, 4.4, new THREE.MeshStandardMaterial({ color: 0x24303e, roughness: 0.35, metalness: 0.5 }));
    box(L.car, 0, 1.05, -0.2, 1.7, 0.55, 2.2, new THREE.MeshStandardMaterial({ color: 0x1a222c, roughness: 0.2, metalness: 0.5 }));
    box(L.car, -0.8, 1.0, -2.25, 0.5, 0.18, 0.1, MAT.glow, { noShadow: true }); box(L.car, 0.8, 1.0, -2.25, 0.5, 0.18, 0.1, MAT.glow, { noShadow: true });
    L.car.position.set(0, 0, 10); L.carX = 0; L.carZ = 10;
    player.spawn(0, 14, Math.PI, {}); player.mesh.visible = false;
    makeSnow(world, 60, 500);
    AudioSys.setWind(0.12);
    HUD.objective('Drive the final mile. The ice has other plans — hold the road as long as you can. (A / D)');
    HUD.narrator(NARR.open, 11000);
    camOverride = dt => {
      const cp = L.car.position;
      camera.position.lerp(new THREE.Vector3(cp.x * 0.7, 3.4, cp.z + 9.5), 0.08);
      camera.lookAt(cp.x, 0.8, cp.z - 12);
    };
  },
  update(dt) {
    if (L.phase === 'drive') {
      L.t += dt;
      let steer = 0;
      if (keys['KeyA'] || keys['ArrowLeft']) steer -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) steer += 1;
      if (joy.active) steer += joy.x;
      L.slide += dt * 0.055; // the slide always wins eventually
      L.carX += (steer * 6.5 - Math.sin(L.t * 0.6) * L.slide * 3.2) * dt;
      L.carZ -= 15 * dt;
      if (L.carZ < -170) L.carZ = 9;
      L.car.position.set(L.carX, 0, L.carZ);
      L.car.rotation.z = -steer * 0.05 - L.slide * 0.14;
      L.car.rotation.y = steer * 0.1;
      player.pos.set(L.carX, 0, L.carZ+4);
      if (L.t > 20 || Math.abs(L.carX) > 8.6) {
        L.phase = 'crash'; L.t = 0; AudioSys.crash(); AudioSys.setWind(0.07);
        HUD.toast('The road lets go. Black ice, a ditch above the river — and then, a stranger’s hands.', 4200);
      }
      return;
    }
    if (L.phase === 'crash') {
      L.t += dt; L.car.rotation.z += dt * 1.4; L.car.position.y -= dt * 0.4;
      if (L.t > 2.4) this.toRoom();
      return;
    }
    if (annie) annie.update(dt);
    updateInteract();
  },
  toRoom() {
    L.phase = 'room';
    clearWorld(); L.phase = 'room'; L.tagged = 0; L.runTags = {};
    sky(0x141a24, 0x141a24, 25, 90);
    buildHouse(world, {}); buildStreet(world, {});
    makeSnow(world, 70, 350);
    player.spawn(HOUSE.bedPos.x, HOUSE.bedPos.z, Math.PI / 2, { speed: 1.25 });
    player.canCrawl = true; player.mesh.visible = true;
    camYaw = Math.PI; camPitch = 0.3;
    startPushIn(new THREE.Vector3(2, 2.2, 16));
    HUD.card('Level 1 — THE WRECK', 'Whiteout — the fall');
    HUD.objective('You wake in a stranger’s spare room at <b>Highland district</b>. Legs broken, phone gone. Learn this room — tag all <b>6 objects</b>. Everything you notice is a tool later; everything you miss, isn’t there later.');
    const objs = [
      ['doorLock', -4.6, 0.2, 'Door lock — two locks. A king can count.'],
      ['windowLatch', -12.4, 0.5, 'Window latch — frozen, but a latch.'],
      ['wheelchair', -6.2, 3.4, 'Wheelchair — your legs, when she allows them.'],
      ['medCabinet', -12.4, -3, 'Medicine cabinet — her schedule, her mercy.'],
      ['typewriter', HOUSE.typePos.x, HOUSE.typePos.z, 'Typewriter tray — where the work will happen.'],
      ['fireTools', -4.4, 7.4, 'Fireplace tools — iron, weight, reach.']
    ];
    objs.forEach(o => {
      addInteract(o[1], o[2], 1.5, 'Study: ' + o[0].replace(/([A-Z])/g, ' $1').toLowerCase(), () => {
        if (L.runTags[o[0]]) return;
        L.runTags[o[0]] = true;
        save.tagged[o[0]] = true; persist(); L.tagged++;
        AudioSys.chime(); HUD.toast('Noted — ' + o[3] + ' (' + L.tagged + ' / 6)', 3000);
        if (L.tagged >= 6) {
          annie = new Mara(world, [{ x: -3.4, z: 0.2 }], { speed: 0 }); annie.enabled = false;
          annie.mesh.position.set(-3.4, 0, 0.2); annie.mesh.rotation.y = -Math.PI / 2;
          HUD.say('MARA VALE', 'I’m your number one fan. That’s not a figure of speech, Mr. Cole. That’s a census of one.');
          later(() => HUD.narrator(NARR.l1, 9000), 5000);
          levelDone('Level 1 Complete — The Wreck', 'He knows the room now: two locks, a latch, a chair with wheels, a cabinet, a tray, and iron by the fire. The house has told him its first secrets.', {});
        }
      }, () => !L.runTags[o[0]]);
    });
  }
},

// ---------------- LEVEL 2 — THE DEMAND ----------------
{ title: 'THE DEMAND', theme: 'The bargain — power and trust',
  help: 'WASD move · E talk to Mara · Number keys 1–3 (or tap) to answer',
  start() {
    sky(0x141a24, 0x141a24, 25, 90);
    buildHouse(world, {}); buildStreet(world, {});
    makeSnow(world, 70, 300);
    player.spawn(-8.6, 1.2, Math.PI / 2, { speed: 1.5 }); player.canCrawl = true;
    annie = new Mara(world, [{ x: 0.5, z: 5.6, wait: 2 }, { x: 2.8, z: 6.8, wait: 2 }, { x: -1.8, z: 5.4, wait: 2 }], { speed: 0.7, coneOpacity: 0.05 });
    L.trust = 10; L.temper = 20; L.reds = 0; L.round = 0; L.busy = false; L.medsGone = false;
    L.mTrust = HUD.meter('trust', 'Her Trust', '#e8b64c'); L.mTemper = HUD.meter('temper', 'Her Temper', '#c0392b');
    L.mTrust.set(L.trust); L.mTemper.set(L.temper);
    startPushIn(new THREE.Vector3(-4.6, 2.0, 7.6));
    camYaw = Math.PI * 0.9;
    HUD.objective('She is showing you the shrine — and the new album, the one where you killed <b>MR. HAVOC</b>. Talk with her (E). Win her <b>trust to 70</b>. If her temper hits red <b>three times</b>, the medicine schedule goes away.');
    HUD.narrator('She wheels him past the shrine — every album, every poster, every article, framed. And one empty frame, labeled with his name, the date left blank.', 9000);
    const rounds = [
      { line: 'You killed him. Havoc. In the last verse of the last song, like he was nothing. Explain that to me.', choices: [
        { text: '“A character isn’t a man, Mara. Stories end.” (Defy)', trust: -4, temper: 26 },
        { text: '“You heard what nobody else heard in it. Tell me what you heard.” (Listen)', trust: 14, temper: -6 },
        { text: '“I wrote him tired. That’s the truth of it.” (Craft)', trust: 10, temper: 4 } ] },
      { line: 'I have paper. Good paper. The kind that takes ink like it means it.', choices: [
        { text: '“Then I’ll need quiet, and my medicine on time.” (Terms)', trust: 8, temper: 6 },
        { text: '“You bought the good paper. Of course you did.” (Flatter)', trust: 13, temper: -4 },
        { text: '“I’m not writing a word for you.” (Defy)', trust: -6, temper: 30 } ] },
      { line: 'I know every word you ever made. Every one. Do you know what that makes me?', choices: [
        { text: '“My number one fan.” (Give her the words)', trust: 15, temper: -8 },
        { text: '“It makes you a reader. The best kind.” (Craft)', trust: 11, temper: 0 },
        { text: '“It makes you my jailer.” (Defy)', trust: -8, temper: 30 } ] },
      { line: 'If he comes back… he comes back right. Not tired. Not small. Promise me.', choices: [
        { text: '“He’ll come back like a storm off the river.” (Promise)', trust: 14, temper: -5 },
        { text: '“He’ll come back true. That’s the only promise a writer can keep.” (Craft)', trust: 12, temper: 2 },
        { text: '“I don’t promise endings.” (Defy)', trust: -5, temper: 24 } ] },
      { line: 'Your legs will mend. My cooking will see to that. And then — well. We’ll see.', choices: [
        { text: '“Then let’s start. Set the tray.” (Accept the desk)', trust: 16, temper: -6 },
        { text: '“You saved my life, Mara. I don’t forget a debt.” (Flatter)', trust: 13, temper: -3 },
        { text: '“When I walk, I walk out.” (Defy)', trust: -10, temper: 34 } ] }
    ];
    L.rounds = rounds;
    addInteract(0.5, 5.8, 2.6, 'Talk with Mara', () => {
      if (L.busy || L.round >= rounds.length) return;
      L.busy = true;
      const r = rounds[L.round];
      HUD.dialogue('MARA VALE', r.line, r.choices, c => {
        L.trust = clamp(L.trust + c.trust, 0, 100); L.temper = clamp(L.temper + c.temper, 0, 100);
        if (L.temper >= 100) {
          L.reds++; L.temper = 45;
          if (L.reds >= 3 && !L.medsGone) { L.medsGone = true; HUD.toast('Third red. She takes the medicine schedule off the wall — the pain runs hot now.', 4200); }
          else HUD.toast('Her smile thins to wire. Temper red — ' + L.reds + ' of 3.', 3200);
          AudioSys.blip(140, 0.3, 0.12, 'sawtooth');
        }
        L.mTrust.set(L.trust); L.mTemper.set(L.temper);
        L.round++; L.busy = false;
        if (L.trust >= 70) LEVELS[2].finish();
        else if (L.round >= rounds.length) {
          L.round = 3; // she circles back to the promise — keep negotiating
          HUD.toast('She isn’t satisfied yet. Talk with her again.', 3000);
        }
      });
    });
  },
  finish() {
    if (L.done) return; L.done = true;
    HUD.say('MARA VALE', 'You’ll write him back. And Mr. Cole — the N sticks. You’ll have to write around it. Artists rise to their limitations.');
    later(() => HUD.narrator(NARR.l2, 8000), 4500);
    levelDone('Level 2 Complete — The Demand', 'The desk is set. A typewriter with a dead N, a stack of good paper, and a reader who knows every word he ever made. The work begins.', {});
  },
  update(dt) {
    if (annie) annie.update(dt);
    if (L.medsGone) { player.pain = clamp(player.pain + dt * 2.2, 0, 80); HUD.pain(player.pain / 130); }
    updateInteract();
  }
},

// ---------------- LEVEL 3 — THE MANUSCRIPT ----------------
{ title: 'THE MANUSCRIPT', theme: 'Ink and iron — the work that never stops',
  help: 'Hold E at the typewriter to write · Shift = crawl · Hold E at the front door to work the lock · Don’t be seen outside the spare room',
  start() {
    sky(0x10151d, 0x10151d, 25, 90);
    buildHouse(world, {}); buildStreet(world, {});
    makeSnow(world, 70, 300);
    const h = buildHouseRefs(world);
    L.house = h;
    player.spawn(HOUSE.typePos.x + 0.9, HOUSE.typePos.z, -Math.PI / 2, { speed: 3.1 });
    player.canCrawl = true;
    annie = new Mara(world, [
      { x: 0, z: 5.5, wait: 2.6 }, { x: 0, z: 0 }, { x: 9, z: 0 }, { x: 8, z: 4.5, wait: 2.2 },
      { x: 9, z: 0 }, { x: -3.5, z: 0, wait: 0.7 }], { speed: 1.5 });
    L.pages = 0; L.lock = 0; L.days = 1; L.choiceAt = [25, 50, 75]; L.caughtCd = 0;
    L.draft = [];
    L.mPages = HUD.meter('pages', 'Pages Written', '#e8b64c');
    L.mLock = HUD.meter('lock', 'The Way Out', '#7fb069');
    HUD.objective('By day, write: <b>hold E at the typewriter</b> until PAGES reach 100. By inches, escape: <b>crawl (Shift)</b> to the front door and <b>hold E</b> to work the lock. Mara patrols — if she <b>sees you out of the spare room</b>, you lose a day.');
    HUD.narrator('Pages by day. Lock pins by night. The manuscript grows; so does the map of her house in his head.', 9000);
    const chapterQs = [
      'Chapter choice — Havoc, cornered in the underworld, needs one thing:',
      'Chapter choice — Havoc finds the door of his cage. It is guarded by:',
      'Chapter choice — To come back, Havoc must give up:'
    ];
    L.chapterQs = chapterQs;
    L.chapterOpts = [
      ['A map written in a dead man’s dialogue', 'A blade made of folded pages', 'The name of the one who caged him'],
      ['His own reflection, ten feet tall', 'A nurse with a ring of keys', 'Nothing. The guard is asleep. The lock is the test'],
      ['His anger', 'His kingdom', 'Nothing — he takes it all back with him']
    ];
  },
  update(dt, t) {
    if (annie) annie.update(dt);
    L.caughtCd = Math.max(0, L.caughtCd - dt);
    const nearType = Math.hypot(player.pos.x - HOUSE.typePos.x, player.pos.z - HOUSE.typePos.z) < 1.6;
    const nearDoor = Math.hypot(player.pos.x - 0, player.pos.z - 9.2) < 1.7;
    // chapter choices pause the writing
    if (L.pendingChoice) { updateInteract(); return; }
    if (nearType && keyE()) {
      L.pages = clamp(L.pages + dt * 6, 0, 100);
      if (Math.random() < dt * 9) AudioSys.click();
      const next = L.choiceAt[0];
      if (next !== undefined && L.pages >= next) {
        L.choiceAt.shift();
        const qi = 3 - L.choiceAt.length - 1;
        L.pendingChoice = true;
        HUD.dialogue('THE MANUSCRIPT', L.chapterQs[qi], L.chapterOpts[qi].map(o => ({ text: o })), c => {
          save.chapters[qi]=c.text; persist(); L.pendingChoice = false;
          HUD.toast('Written. Havoc will remember this in Level 8.', 2800);
        });
      }
    }
    if (nearDoor && keyE()) {
      L.lock = clamp(L.lock + dt * 5, 0, 100);
      if (Math.random() < dt * 6) AudioSys.blip(2400, 0.03, 0.04);
    }
    HUD.prompt(nearType ? 'Hold E — write' : nearDoor ? 'Hold E — work the lock (quietly)' : null);
    L.mPages.set(L.pages); L.mLock.set(L.lock);
    save.pages = Math.round(L.pages);
    // caught?
    const outOfRoom = player.pos.x > -4.6;
    if (outOfRoom && annie && annie.sees(player.pos, 7.5) && L.caughtCd <= 0) {
      L.caughtCd = 3; L.days++;
      L.pages = Math.max(0, L.pages - 20); L.lock *= 0.5;
      player.pos.set(HOUSE.bedPos.x, 0, HOUSE.bedPos.z);
      AudioSys.blip(120, 0.4, 0.14, 'sawtooth');
      HUD.toast('Caught out of bed. A day is lost — she re-locks, re-counts, and the pain schedule slips. (Day ' + L.days + ')', 4200);
      HUD.objective('Day ' + L.days + '. PAGES to 100, THE WAY OUT to 100. She is watching the hallway harder now.');
    }
    if (L.pages >= 100 && L.lock >= 100 && !L.done) {
      L.done = true; persist();
      HUD.say('ACE', 'Okay. Two locks. A king can count.');
      later(() => HUD.narrator(NARR.l3, 9000), 4000);
      levelDone('Level 3 Complete — The Manuscript', 'The book is written and the first lock is beaten — but the storm door is frozen and a second lock waits behind it. In the morning, she finds the hairpin marks.', {});
    }
    updateInteract(true);
  }
},

// ---------------- LEVEL 4 — THE PUNISHMENT ----------------
{ title: 'THE PUNISHMENT', theme: 'The silence — the darkest room',
  help: 'M = tray mirror (see the noise) · Hold E near an item to reach for it — only reach under noise cover',
  start() {
    sky(0x0d1016, 0x0d1016, 20, 80);
    buildHouse(world, { night: true }); buildStreet(world, {});
    makeSnow(world, 60, 250);
    collide(-5, 1.5, 0.6, 3.2); // she has barred the spare-room door — your world is the bed, the tray, the window
    player.spawn(HOUSE.bedPos.x, HOUSE.bedPos.z + 1.2, Math.PI / 2, { speed: 1.35 });
    player.canCrawl = true;
    annie = new Mara(world, [{ x: 8.5, z: 4.5, wait: 5 }, { x: 9, z: 0, wait: 1 }, { x: -3.2, z: 0, wait: 1.6 }, { x: 9, z: 0, wait: 1 }], { speed: 1.3, coneOpacity: 0.06 });
    L.items = [
      { name: 'a spoon, bent honest', x: -8.1, z: 2.9, got: false },
      { name: 'a can opener', x: -11.2, z: -1.6, got: false },
      { name: 'a hairpin', x: -7.4, z: -2.6, got: false }
    ];
    L.items.forEach(it => { const m = box(world, it.x, 0.75, it.z, 0.3, 0.08, 0.3, MAT.glow, { noShadow: true }); m.castShadow = false; it.mesh = m; });
    L.mirror = false; L.noise = 20; L.noiseEvt = 0; L.noiseT = 6; L.strikes = 0; L.holdItem = null; L.holdProg = 0; L.danger = 0;
    L.mNoise = HUD.meter('noise', 'Noise Cover (mirror)', '#7fb069'); L.mNoise.hide();
    if (!window.__nofMirrorKey) {
      window.__nofMirrorKey = true;
      addEventListener('keydown', e => {
        if (e.code !== 'KeyM' || !L.mNoise) return;
        L.mirror = !L.mirror;
        if (L.mirror) { L.mNoise.show(); HUD.toast('Mirror up: you can see the hall — and judge the noise. Mara is ' + (annie ? Math.round(dist2d(player.pos, annie.pos)) : '?') + 'm away.', 2600); }
        else { L.mNoise.hide(); HUD.toast('Mirror down. Listen instead.', 1800); }
      });
    }
    HUD.objective('She took the wheelchair to the basement. Your world is this room. With the tray mirror (<b>M</b>), judge the <b>noise cover</b> — kettle, television, storm gusts — and <b>hold E</b> to reach for <b>3 tools</b> while the noise is high. Reach in silence three times and a chapter burns.');
    HUD.narrator('The punishment is not pain. The punishment is smallness — a bed, a tray, a window, and a woman who has decided the size of his world.', 9000);
    AudioSys.setWind(0.06);
  },
  update(dt, t) {
    if (annie) annie.update(dt);
    // noise events cycle
    L.noiseT -= dt;
    if (L.noiseT <= 0) { L.noiseEvt = 3 + Math.random() * 3; L.noiseT = 9 + Math.random() * 8; AudioSys.blip(1500, 0.4, 0.05, 'sine'); }
    if (L.noiseEvt > 0) { L.noiseEvt -= dt; L.noise = lerp(L.noise, 88 + Math.sin(t * 7) * 10, dt * 5); }
    else L.noise = lerp(L.noise, 16 + Math.sin(t * 1.3) * 5, dt * 3);
    if (L.mirror) L.mNoise.set(L.noise);
    // reaching
    let near = null;
    for (const it of L.items) if (!it.got && Math.hypot(player.pos.x - it.x, player.pos.z - it.z) < 1.3) near = it;
    if(near !== L.holdItem) { L.holdItem=near; L.holdProg=0; L.danger=0; }
    if (near && keyE()) {
      if (L.noise >= 45) { L.holdProg += dt; L.danger = Math.max(0, L.danger - dt * 2); }
      else { L.danger += dt; HUD.prompt('Too quiet — she’ll hear the reach!'); }
      if (L.danger > 1.1) {
        L.strikes++; L.danger = 0; L.holdProg = 0;
        annie.rushAt = { x: -4.2, z: 0.2 };
        AudioSys.blip(110, 0.35, 0.13, 'sawtooth');
        if (L.strikes >= 3) { L.strikes = 0; save.pages = Math.max(0, (save.pages || 0) - 30); persist(); HUD.toast('She comes early — and a chapter goes into the fireplace. Pages burn. (Strikes reset.)', 4200); }
        else HUD.toast('Boards creak. She is coming — hands back! Strike ' + L.strikes + ' of 3.', 3000);
      }
      if (L.holdProg >= 1.5 && near) {
        near.got = true; near.mesh.visible = false; L.holdProg = 0; AudioSys.chime();
        const left = L.items.filter(i => !i.got).length;
        HUD.toast('Got it — ' + near.name + '.' + (left ? ' ' + left + ' to go.' : ''), 3000);
        if (!left && !L.done) {
          L.done = true;
          HUD.toast('In the mirror, upside down: a basement key on a pantry hook — and a calendar. A date. His name. The blank frame’s date, filled in.', 5200);
          later(() => HUD.narrator(NARR.l4, 10000), 4600);
          levelDone('Level 4 Complete — The Punishment', 'A spoon, a can opener, a hairpin — and a date with his name on it. She has scheduled the ending. He intends to reschedule.', {});
        }
      }
    } else { L.holdProg = Math.max(0, L.holdProg - dt * 2); if (near) HUD.prompt('Hold E — reach (noise: ' + (L.noise >= 45 ? 'COVERED' : 'too quiet') + ')'); }
    if (!near) { L.holdItem=null; updateInteract(); }
  }
},

// ---------------- LEVEL 5 — THE VISITOR ----------------
{ title: 'THE VISITOR', theme: 'A crack in the silence',
  help: 'E pick up / work blinds / crank turntable · F throw object · Fill SIGNAL before the trooper leaves',
  attempts: 0,
  start() {
    sky(0x131926, 0x131926, 25, 90);
    const refs = buildHouse(world, {}); buildStreet(world, {});
    L.refs = refs;
    makeSnow(world, 70, 300);
    player.spawn(HOUSE.bedPos.x, HOUSE.bedPos.z, Math.PI / 2, { speed: 2.6 });
    player.canCrawl = true;
    // the trooper at the front door
    L.trooper = makeHuman({ cloth: 0x2c3e57, cloth2: 0x1c2733, hat: true, skin: 0xc9976b });
    L.trooper.position.set(0, 0, 12.6); L.trooper.rotation.y = Math.PI; world.add(L.trooper);
    const cruiser = new THREE.Group(); cruiser.position.set(7, 0, 19); cruiser.rotation.y = Math.PI / 2; world.add(cruiser);
    box(cruiser, 0, 0.55, 0, 1.9, 0.6, 4.4, new THREE.MeshStandardMaterial({ color: 0xe8e8e8 })); box(cruiser, 0, 1.0, 0, 1.7, 0.5, 2.2, MAT.black);
    box(cruiser, -0.4, 1.32, 0, 0.35, 0.12, 0.5, new THREE.MeshStandardMaterial({ color: 0x2244cc, emissive: 0x2244cc, emissiveIntensity: 1.4 }), { noShadow: true });
    box(cruiser, 0.4, 1.32, 0, 0.35, 0.12, 0.5, new THREE.MeshStandardMaterial({ color: 0xcc2222, emissive: 0xcc2222, emissiveIntensity: 1.4 }), { noShadow: true });
    annie = new Mara(world, [{ x: 0.6, z: 8.3, wait: 3 }, { x: -1.2, z: 7.8, wait: 3 }], { speed: 1.6, coneOpacity: 0.05 });
    L.time = this.attempts > 0 ? 75 : 90; L.signal = 0; L.carrying = false; L.blindsUsed = 0; L.earlyCd = 0;
    L.mSig = HUD.meter('signal', 'Signal', '#e8b64c');
    HUD.timer(true);
    L.throwSpots = [[-8.5, -2.5], [-6.8, 1.8], [-10.5, 4.4], [-2, 0], [1.5, 3.5]];
    L.throwSpots.forEach(s => {
      const m = box(world, s[0], 0.5, s[1], 0.26, 0.26, 0.26, MAT.wood, { noShadow: true });
      addInteract(s[0], s[1], 1.3, 'Pick up something throwable', () => { if (!L.carrying) { L.carrying = true; m.visible = false; HUD.toast('In hand. Face where you want it heard — F to throw.', 2200); } }, () => !L.carrying && m.visible);
    });
    HUD.objective('A state trooper is at the front door asking about a missing rap star. Mara is gracious. The house is spotless. You have <b>' + Math.round(L.time) + ' seconds</b>: throw objects (F), work the spare-room blinds (hold E at the west window), or crank her turntable (hold E — she will come). Fill <b>SIGNAL to 100</b>.');
    HUD.narrator(NARR.l5, 9500);
  },
  update(dt) {
    if (annie) annie.update(dt);
    L.time -= dt; L.earlyCd = Math.max(0, L.earlyCd - dt);
    HUD.timer(true, '⏱ ' + Math.max(0, Math.ceil(L.time)));
    L.mSig.set(L.signal);
    if (L.time <= 0 && !L.done) {
      L.done = true; this.attempts++;
      HUD.toast('He tips his hat and leaves, believing her. His report will sleep under the snow for a week. The day restarts — harder.', 4200);
      later(() => startLevel(5), 3600); return;
    }
    if (keyF() && L.carrying && !L._fHeld) {
      L._fHeld = true; L.carrying = false;
      throwObject(player.pos, player.yaw, { power: 10, onLand: p => {
        let gain = 6;
        if (dist2d(p, annie.pos) > 3.5) gain += 7;
        if (dist2d(p, { x: 0, z: 12.6 }) < 5) gain += 8;
        L.signal = clamp(L.signal + gain, 0, 100);
        HUD.toast('A sound she can’t explain. (+' + gain + ' signal)', 1600);
      } });
    }
    if (!keyF()) L._fHeld = false;
    const nearBlinds = Math.hypot(player.pos.x + 12.4, player.pos.z - 0.5) < 1.6;
    const nearTT = Math.hypot(player.pos.x - HOUSE.turntablePos.x, player.pos.z - HOUSE.turntablePos.z) < 1.6;
    if (nearBlinds && keyE() && L.blindsUsed < 30) { const add = Math.min(dt * 8, 30 - L.blindsUsed); L.blindsUsed += add; L.signal = clamp(L.signal + add, 0, 100); HUD.prompt('Working the blinds — light stuttering out into the snow…'); }
    else if (nearTT && keyE()) {
      L.signal = clamp(L.signal + dt * 20, 0, 100);
      L.refs.turntable.userData.spin = true;
      annie.rushAt = { x: player.pos.x, z: player.pos.z };
      HUD.prompt('The turntable screams feedback — she is coming!');
      if (dist2d(annie.pos, player.pos) < 1.3 && L.earlyCd <= 0) {
        L.earlyCd = 8; L.time -= 20; player.pos.set(HOUSE.bedPos.x, 0, HOUSE.bedPos.z);
        AudioSys.blip(110, 0.4, 0.14, 'sawtooth');
        HUD.toast('She ends the visit early and wheels you back — twenty seconds gone.', 3400);
      }
    }
    else if (nearBlinds) HUD.prompt('Hold E — work the blinds');
    else if (nearTT) HUD.prompt('Hold E — crank the turntable (loud!)');
    if (L.signal >= 100 && !L.done) {
      L.done = true; HUD.timer(false);
      HUD.say('THE TROOPER', 'Ma’am… one more question.');
      later(() => HUD.narrator('On her shrine wall hangs a concert photograph. In the front row, a young trooper is singing every word. He looks back at the house.', 8000), 4200);
      levelDone('Level 5 Complete — The Visitor', 'He heard it. Worse for her — he felt it. The report will not sleep under the snow after all.', {});
    }
    updateInteract(true);
  }
},

// ---------------- LEVEL 6 — THE CITY REMEMBERS HIM ----------------
{ title: 'THE CITY REMEMBERS HIM', theme: 'The city answers',
  help: 'You are THE ENGINEER · WASD walk · E enter/exit car, talk, search · Drive the search grid',
  start() {
    sky(0x0e1420, 0x0e1420, 40, 190);
    L.skipPlayerMove = false; L.inCar = false;
    const gnd = box(world, 0, -0.06, 0, 240, 0.1, 240, MAT.snow, { noShadow: true }); gnd.castShadow = false;
    box(world, 0, 0, 0, 240, 0.07, 10, MAT.road, { noShadow: true });
    box(world, 0, 0, 0, 10, 0.07, 240, MAT.road, { noShadow: true });
    world.add(new THREE.AmbientLight(0x93a7c4, 0.5));
    const moon = new THREE.DirectionalLight(0xaFC4de, 0.55); moon.position.set(-30, 40, -20); moon.castShadow = true; world.add(moon);
    // Fictional Kansas City district grid: local roads, sidewalks and lamps.
    const concrete=new THREE.MeshStandardMaterial({color:0x697680,roughness:.95});
    for(const x of [-45,45]){
      box(world,x,.015,0,9,.08,218,MAT.road,{noShadow:true});
      for(const edge of [-5.3,5.3])box(world,x+edge,.045,0,1.6,.1,218,concrete,{noShadow:true});
      for(let z=-100;z<100;z+=12)box(world,x,.065,z,.11,.02,4.1,MAT.gold,{noShadow:true});
    }
    for(const z of [-45,45]){
      box(world,0,.016,z,218,.08,9,MAT.road,{noShadow:true});
      for(const edge of [-5.3,5.3])box(world,0,.05,z+edge,218,.1,1.6,concrete,{noShadow:true});
      for(let x=-100;x<100;x+=12)box(world,x,.07,z,4.1,.02,.11,MAT.gold,{noShadow:true});
    }
    for(const [x,z] of [[-13,-45],[13,-45],[-13,45],[13,45],[-45,12],[45,12],[-45,-12],[45,-12]]){
       box(world,x,2.7,z,.14,5.4,.14,MAT.black);
       box(world,x,5.45,z,.62,.15,.35,MAT.glow,{noShadow:true});
    }
    // city blocks
    const blocks = [[-30, -30], [30, -30], [-30, 30], [30, 30], [-62, 8], [62, -12], [-8, -62], [14, 62], [-64, -52], [58, 48]];
    blocks.forEach((b, i) => {
      const h = 6 + (i % 4) * 2.4;
      box(world, b[0], h / 2, b[1], 16, h, 16, i % 2 ? MAT.wallIn2 : MAT.wallIn);
      collide(b[0], b[1], 16.5, 16.5);
      for (let wxi = 0; wxi < 3; wxi++) { const lw = box(world, b[0] - 5 + wxi * 5, 2 + (wxi % 2) * 2, b[1] + 8.2, 1.6, 1.1, 0.1, MAT.glow, { noShadow: true }); lw.castShadow = false; }
    });
    // 18th & Vine club
    box(world, -24, 3, 14, 14, 6, 8, new THREE.MeshStandardMaterial({ color: 0x3a2430 }));
    collide(-24, 14, 14.5, 8.5);
    const vine = labelSprite('18TH & VINE — THE CLUB'); vine.position.set(-24, 7.2, 14); world.add(vine);
    // tow-yard (fenced) with the wreck
    box(world, 44, 1, 34, 22, 0.15, 0.15, MAT.gold, { noShadow: true });
    const wreck = new THREE.Group(); wreck.position.set(44, 0, 40); wreck.rotation.set(0.12, 0.7, 0.28); world.add(wreck);
    box(wreck, 0, 0.55, 0, 1.9, 0.65, 4.4, new THREE.MeshStandardMaterial({ color: 0x1c242e, roughness: 0.6, metalness: 0.4 }));
    box(wreck, 0, 1.05, -0.2, 1.7, 0.5, 2.2, MAT.black);
    const ty = labelSprite('TOW-YARD'); ty.position.set(44, 4.4, 34); world.add(ty);
    // pharmacy
    box(world, 26, 2.6, -22, 12, 5.2, 9, new THREE.MeshStandardMaterial({ color: 0xd8d2c2 }));
    collide(26, -22, 12.5, 9.5);
    const ph = labelSprite('PHARMACY'); ph.position.set(26, 6.4, -22); world.add(ph);
    const cross = box(world, 26, 4.4, -17.4, 0.5, 1.6, 0.15, new THREE.MeshStandardMaterial({ color: 0x2ecc71, emissive: 0x1a9950, emissiveIntensity: 1.2 }), { noShadow: true }); cross.castShadow = false;
    box(world, 26, 4.4, -17.4, 1.6, 0.5, 0.15, cross.material, { noShadow: true });
    // lead markers (glow pillars)
    function pillar(x, z, label) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 7, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8b64c, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
      p.position.set(x, 3.5, z); world.add(p);
      const s = labelSprite(label); s.position.set(x, 5.6, z); world.add(s);
      return p;
    }
    L.leads = { wreck: false, footage: false, meds: false };
    L.pillars = { wreck: pillar(44, 37, 'LEAD: TOW RECORD'), footage: pillar(-24, 8.6, 'LEAD: CAMERA FOOTAGE'), meds: pillar(26, -16.4, 'LEAD: THE MEDICINE TRAIL') };
    // the car
    L.car = new THREE.Group(); world.add(L.car);
    box(L.car, 0, 0.55, 0, 1.9, 0.6, 4.3, new THREE.MeshStandardMaterial({ color: 0x5e1f1f, roughness: 0.35, metalness: 0.5 }));
    box(L.car, 0, 1.02, -0.2, 1.7, 0.5, 2.2, MAT.black);
    L.car.position.set(-14, 0, 6); L.carYaw = Math.PI / 2; L.carSpeed = 0;
    // citizens — semi-soul, statistical stand-ins who wake when spoken to
    L.citizens = [];
    [[-8, -8], [12, 12], [-38, -6], [20, -34]].forEach((c, i) => {
      const m = makeHuman({ cloth: [0x445566, 0x665544, 0x3a5e46, 0x5e3a5e][i], cloth2: 0x22242a, skin: 0xb98a5e });
      m.position.set(c[0], 0, c[1]); world.add(m);
      L.citizens.push({ mesh: m, pos: m.position, tx: c[0], tz: c[1], t: Math.random() * 4 });
    });
    L.pharmacist = makeHuman({ cloth: 0xe8e8e8, cloth2: 0x333a44, skin: 0x75472c });
    L.pharmacist.position.set(26, 0, -16.2); world.add(L.pharmacist);
    L.spooked = false; L.detour = false; L.detourDone = false;
    player.spawn(-16, 2, Math.PI / 2, { speed: 4.2, look: { cloth: 0x2c4a6e, cloth2: 0x1d1d22, skin: 0x6e4525 } });
    camYaw = Math.PI;
    makeSnow(world, 160, 500);
    addInteract(44, 37, 2.6, 'Search the wreck — tow record', () => {
      L.leads.wreck = true; L.pillars.wreck.visible = false; AudioSys.chime();
      HUD.toast('Tow record: SUV pulled from the ditch above the river — driver “taken home by a friend.” No friend was called.', 4200); LEVELS[6].check();
    }, () => !L.leads.wreck);
    addInteract(-24, 8.6, 2.6, 'Ask the club for camera footage', () => {
      L.leads.footage = true; L.pillars.footage.visible = false; AudioSys.chime();
      HUD.toast('Footage: a retired nurse’s sedan, three nights running, buying bandages and pain stock — quantities for two patients. She lives alone.', 4400); LEVELS[6].check();
    }, () => !L.leads.footage);
    addInteract(26, -16.2, 2.2, 'Talk to the pharmacist', () => {
      if (L.spooked && !L.detourDone) { HUD.toast('He won’t talk — you spooked him. A man in the alley behind the pharmacy owes him a favor, though. Go and see.', 3600); return; }
      L.leads.meds = true; L.pillars.meds.visible = false; AudioSys.chime();
      HUD.toast('“Bandages, pain stock, every third night. Cash. A house on Highland — the 5600 block, I think she said.”', 4400); LEVELS[6].check();
    }, () => !L.leads.meds);
    addInteract(() => L.car.position.x, () => L.car.position.z, 3.2, 'Get in / out of the car', () => {
      L.inCar = !L.inCar; L.skipPlayerMove = L.inCar;
      player.mesh.visible = !L.inCar;
      if (!L.inCar) { const offsets=[[2,0],[-2,0],[0,3],[0,-3]]; const o=offsets.find(a=>!hitWall(L.car.position.x+a[0],L.car.position.z+a[1],.4)); if(!o){L.inCar=true;L.skipPlayerMove=true;player.mesh.visible=false;HUD.toast('Move to clear ground before exiting.');return;} L.carSpeed=0; player.pos.set(L.car.position.x+o[0],0,L.car.position.z+o[1]); }
      HUD.toast(L.inCar ? 'Driving. WASD — mind the ice and the citizens.' : 'On foot.', 1800);
    });
    const alley = pillar(34, -30, 'THE ALLEY — A FAVOR OWED'); alley.visible = false; L.alleyPillar = alley;
    addInteract(34, -30, 2.4, 'Call in the favor', () => { L.detourDone = true; alley.visible = false; AudioSys.chime(); HUD.toast('The favor is called in. The pharmacist will talk now.', 3200); }, () => L.spooked && !L.detourDone);
    HUD.objective('You are <b>THE ENGINEER</b>. The “gone fishing” story is a lie and you know it. Run the search grid — collect <b>3 leads</b>: the tow-yard record, the club’s camera footage, and the medicine trail at the pharmacy. Citizens here are semi-soul, statistical stand-ins — they wake when spoken to.');
    HUD.narrator(NARR.l6, 10000);
  },
  check() {
    const n = Object.values(L.leads).filter(Boolean).length;
    if (n < 3) { HUD.toast('Lead ' + n + ' of 3. The net tightens.', 2400); return; }
    if (L.done) return; L.done = true;
    save.l7warned = !!L.spooked; persist();
    HUD.say('THE ENGINEER', 'That’s him. That’s his posture. Nobody types like that but him.');
    later(() => HUD.narrator('Night. Three friends on a dark street, looking at a lit window. Inside it, a silhouette at a typewriter.', 8000), 4200);
    levelDone('Level 6 Complete — The City Remembers Him', 'One block: Highland, the 5600s. The kingdom has come to her street — and back at the house, she has just finished reading his book.', {});
  },
  update(dt) {
    // citizens wander (semi-soul statistics, wake-on-talk)
    for (const c of L.citizens) {
      c.t -= dt;
      if (c.t <= 0) { c.t = 3 + Math.random() * 4; c.tx = clamp(c.pos.x + (Math.random() - 0.5) * 22, -70, 70); c.tz = clamp(c.pos.z + (Math.random() - 0.5) * 22, -70, 70); }
      const dx = c.tx - c.pos.x, dz = c.tz - c.pos.z, m = Math.hypot(dx, dz);
      if (m > 0.4) { const h = { pos: c.pos }; moveWithCollision(h, dx / m * 1.2 * dt, dz / m * 1.2 * dt, 0.36); c.mesh.rotation.y = Math.atan2(dx, dz); animateHuman(c.mesh, 1.2, dt, false); }
    }
    // pharmacist spook check
    if (!L.leads.meds && !L.spooked) {
      const d = dist2d(player.pos, { x: 26, z: -16.2 });
      const fast = L.inCar && Math.abs(L.carSpeed) > 2;
      if (d < (L.inCar ? 2.6 : 0.85) && (fast || !keys['ShiftLeft'])) {
        if (d < 0.85 || fast) { L.spooked = true; L.detour = true; L.alleyPillar.visible = true; AudioSys.blip(140, 0.3, 0.1, 'sawtooth'); HUD.toast('You spooked the pharmacist — that lead just burned. A detour opens: the alley behind the pharmacy.', 4200); }
      }
    }
    if (L.inCar) {
      let th = 0, tu = 0;
      if (keys['KeyW'] || keys['ArrowUp']) th += 1;
      if (keys['KeyS'] || keys['ArrowDown']) th -= 1;
      if (keys['KeyA'] || keys['ArrowLeft']) tu += 1;
      if (keys['KeyD'] || keys['ArrowRight']) tu -= 1;
      if (joy.active) { th -= joy.y; tu -= joy.x; }
      L.carSpeed = clamp(L.carSpeed + th * dt * 7, -6, 15);
      if (!th) L.carSpeed = lerp(L.carSpeed, 0, dt * 0.7);
      L.carYaw += tu * dt * 1.5 * (L.carSpeed >= 0 ? 1 : -1) * clamp(Math.abs(L.carSpeed) / 6, 0, 1);
      const nx = L.car.position.x + Math.sin(L.carYaw) * L.carSpeed * dt;
      const nz = L.car.position.z + Math.cos(L.carYaw) * L.carSpeed * dt;
      if (!hitWall(nx, nz, 1.3)) { L.car.position.x = clamp(nx, -110, 110); L.car.position.z = clamp(nz, -110, 110); }
      else L.carSpeed = 0;
      L.car.rotation.y = L.carYaw;
      player.pos.set(L.car.position.x, 0, L.car.position.z);
      camera.position.lerp(new THREE.Vector3(L.car.position.x - Math.sin(L.carYaw) * 9, 4.2, L.car.position.z - Math.cos(L.carYaw) * 9), 0.1);
      camera.lookAt(L.car.position.x, 1, L.car.position.z);
      camOverride = () => {};
    } else if (camOverride) { camOverride = null; }
    updateInteract();
  }
},

// ---------------- LEVEL 7 — THE BURNING OF THE BOOK ----------------
{ title: 'THE BURNING OF THE BOOK', theme: 'The Storm — the confrontation she chooses',
  help: 'F = swing / throw · E = pick up, crank the turntable · Reach the shrine and crank it to 100',
  start() {
    sky(0x0a0c12, 0x0a0c12, 18, 70);
    const refs = buildHouse(world, { night: true, fire: true }); buildStreet(world, {});
    L.refs = refs;
    makeSnow(world, 60, 250);
    player.spawn(HOUSE.bedPos.x, HOUSE.bedPos.z, Math.PI / 2, { speed: 2.3 });
    player.canCrawl = true; player.health = 100; player.pain = 20;
    annie = new Mara(world, [{ x: 0, z: 5.5, wait: 1.4 }, { x: 6, z: 4.5, wait: 1.2 }, { x: -3, z: 0, wait: 0.8 }], { speed: 1.9 });
    L.crank = 0; L.stand = 100; L.weapon = null; L.carryingTW = false; L.rushT = 5; L.hitCd = 0; L.fHeld = false;
    L.mHp = HUD.meter('hp', 'Health', '#c0392b'); L.mPain = HUD.meter('pain', 'Pain', '#8e44ad');
    L.mCrank = HUD.meter('crank', 'Turntable', '#e8b64c'); L.mStand = HUD.meter('stand', 'Her Stand', '#7fb069');
    if (save.l7warned) HUD.toast('Your friends burned a lead in the search — she has been warned, and she is ready for this night.', 4200);
    addInteract(-4.4, 7.4, 1.6, 'Fireplace tools', () => {
      if (save.tagged.fireTools) { L.weapon = 'poker'; AudioSys.chime(); HUD.toast('The poker. Iron, weight, reach — because you studied this room in Level 1.', 3200); }
      else HUD.toast('You never studied the fireplace tools back in Level 1. The game keeps its ledger — bare hands only.', 3800);
    }, () => !L.weapon);
    addInteract(HOUSE.typePos.x, HOUSE.typePos.z, 1.6, 'Heft the typewriter (one throw)', () => { L.carryingTW = true; HUD.toast('The typewriter, in both hands. F to throw it — make it count.', 2600); }, () => !L.carryingTW && !L.twUsed);
    HUD.objective('She has read the ending — Havoc refuses to come back — and the book is burning page by page. Survive the night: reach the <b>turntable</b> in the shrine and <b>hold E to crank it to 100</b>. Fight her off with the poker (F) or the typewriter. If your health fails, the night restarts.');
    HUD.narrator(NARR.l7, 10000);
    AudioSys.setWind(0.13);
  },
  update(dt) {
    if (annie) annie.update(dt);
    L.hitCd = Math.max(0, L.hitCd - dt);
    // her rushes
    L.rushT -= dt;
    if (L.rushT <= 0 && L.stand > 0) { L.rushT = 5.5 + Math.random() * 2; annie.rushAt = { x: player.pos.x, z: player.pos.z }; }
    if (annie && L.stand > 0 && dist2d(annie.pos, player.pos) < 1.15 && L.hitCd <= 0) {
      L.hitCd = 1.1; player.health -= 12; player.pain = clamp(player.pain + 12, 0, 100);
      AudioSys.thud(); HUD.toast('She is on you — get distance!', 1500);
      const dx = player.pos.x - annie.pos.x, dz = player.pos.z - annie.pos.z, m = Math.hypot(dx, dz) || 1;
      moveWithCollision(player, dx / m * 1.6, dz / m * 1.6, 0.36);
    }
    // player attacks
    if (keyF() && !L.fHeld) {
      L.fHeld = true;
      if (L.carryingTW) {
        L.carryingTW = false; L.twUsed = true;
        throwObject(player.pos, player.yaw, { size: 0.5, power: 8, dmg: 34, onLand: p => {
          if (annie && dist2d(p, annie.pos) < 2.3) { L.stand -= 34; annie.stun = 1.6; AudioSys.crash(); HUD.toast('The typewriter lands like a verdict. Her stand falters.', 2600); }
        } });
      } else if (annie && dist2d(annie.pos, player.pos) < 2.0) {
        const dmg = L.weapon === 'poker' ? 15 : 6;
        L.stand -= dmg; annie.stun = 0.7; AudioSys.blip(500, 0.08, 0.08, 'square');
        if (L.stand <= 0) { annie.enabled = false; annie.mesh.position.set(3.8, 0, 8.6); HUD.toast('She goes down behind her barricade of frames — the shrine is open. CRANK THE TURNTABLE.', 3600); }
      }
    }
    if (!keyF()) L.fHeld = false;
    // cranking
    const nearTT = Math.hypot(player.pos.x - HOUSE.turntablePos.x, player.pos.z - HOUSE.turntablePos.z) < 1.7;
    if (nearTT && keyE()) {
      L.crank = clamp(L.crank + dt * 9, 0, 100); L.refs.turntable.userData.spin = L.crank > 10;
      if (Math.random() < dt * 4) AudioSys.blip(200 + L.crank * 6, 0.09, 0.07, 'sawtooth');
      HUD.prompt('CRANKING — ' + Math.round(L.crank) + '%');
    } else L.crank = Math.max(0, L.crank - dt * 1.2);
    L.mHp.set(player.health); L.mPain.set(player.pain); L.mCrank.set(L.crank); L.mStand.set(Math.max(0, L.stand));
    HUD.pain(player.pain / 160 + (100 - player.health) / 300);
    if (player.health <= 0 && !L.done) { L.done = true; HUD.toast('The night folds. The book burns again — from the top.', 3400); later(() => startLevel(7), 3000); return; }
    if (L.crank >= 100 && !L.done) {
      L.done = true;
      HUD.toast('A knock at the door. Her answer comes with a shotgun behind it — and then his own voice, calling for help over the speakers, fills the whole street.', 5200);
      levelDone('Level 7 Complete — The Burning of the Book', 'The trooper heard it. So did the whole street. While the house holds its breath, the game cuts to the story he wrote — to Havoc, and the door of his cage.', {});
    }
    updateInteract(true);
  }
},

// ---------------- LEVEL 8 — HAVOC RETURNS ----------------
{ title: 'HAVOC RETURNS', theme: 'The other side — the world inside the story',
  help: 'You are MR. HAVOC · WASD run · F = page-blade (or fist, up close) · Fell all 6 shadow orderlies, then take the big door',
  start() {
    sky(0x160607, 0x160607, 14, 60);
    buildHouse(world, { underworld: true, night: true });
    // the big door, oversized, at the front of the underworld house
    L.bigDoor = box(world, 0, 2.3, 10.05, 2.6, 4.6, 0.4, new THREE.MeshStandardMaterial({ color: 0x571d1d, roughness: 0.6, emissive: 0x30060, emissiveIntensity: 0.4 }));
    collide(0, 10.05, 2.8, 0.6); L.doorCollider = colliders[colliders.length - 1];
    const frame = box(world, 0, 4.9, 10.05, 3.6, 0.5, 0.5, MAT.gold, { noShadow: true }); frame.castShadow = false;
    const pages = Number.isFinite(save.pages) ? save.pages : 60;
    L.health = clamp(80 + Math.floor(pages / 2), 80, 130); L.maxHealth = L.health;
    L.ammo = 10 + Math.floor(pages / 5) + (save.chapters[0]?.includes('blade')?5:0); L.maxAmmo=L.ammo;
    player.spawn(HOUSE.bedPos.x, HOUSE.bedPos.z, Math.PI / 2, { speed: 4.7, health: L.health, look: { cloth: 0x571d1d, cloth2: 0x12060a, skin: 0x8a5a34, scale: 1.16 } });
    player.mesh.scale.setScalar(1.16);
    L.mHp = HUD.meter('hp', 'Havoc — Vitality', '#c0392b'); L.mHp.set(L.health, L.maxHealth);
    L.mAmmo = HUD.meter('ammo', 'Page-Blades', '#e8e2d2'); L.mAmmo.set(L.ammo, L.ammo);
    L.orderlies = [];
    const spots = [[0, 5.5], [8, 4.5], [-3, 0], [9, 0], [2, -4], [-8, -2.5]];
    spots.forEach(s => {
      const m = makeHuman({ cloth: 0x0c0c10, cloth2: 0x0c0c10, skin: 0x3a3a42, scale: 1.06 });
      m.position.set(s[0], 0, s[1]); world.add(m);
      L.orderlies.push({ mesh: m, pos: m.position, hp: 45, cd: 0, yaw: 0, home: { x: s[0], z: s[1] } });
    });
    L.fHeld = false; L.doorOpen = false;
    HUD.objective('Inside the manuscript: you are <b>MR. HAVOC</b>, unbroken. Your vitality (' + L.health + ') and page-blades (' + L.ammo + ') are exactly what the writing in Level 3 bought you — <b>' + pages + ' pages</b> strong. Fell the <b>6 shadow orderlies</b> and take the big door.');
    HUD.narrator(NARR.l8, 10000);
    if (save.chapters && save.chapters.length) HUD.toast('Your chapters walk with you: ' + save.chapters.join(' · '), 5200);
  },
  update(dt) {
    // orderlies AI
    let alive = 0;
    for (const o of L.orderlies) {
      if (o.hp <= 0) { o.mesh.visible = false; continue; }
      alive++;
      o.cd = Math.max(0, o.cd - dt);
      const d = dist2d(o.pos, player.pos);
      const tgt = d < 9 ? player.pos : o.home;
      const dx = tgt.x - o.pos.x, dz = tgt.z - o.pos.z, m = Math.hypot(dx, dz);
      if (m > (d < 9 ? 1.1 : 0.3)) { const h = { pos: o.pos }; moveWithCollision(h, dx / m * (d < 9 ? 2.6 : 1) * dt, dz / m * (d < 9 ? 2.6 : 1) * dt, 0.38); o.yaw = Math.atan2(dx, dz); }
      o.mesh.rotation.y = o.yaw;
      animateHuman(o.mesh, d < 9 ? 2.6 : 1, dt, false);
      if (d < 1.25 && o.cd <= 0) { o.cd = 1.2; L.health -= 8; AudioSys.thud(); HUD.pain(0.3); L.mHp.set(Math.max(0, L.health), L.maxHealth); }
    }
    // page-blade hits
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      for (const o of L.orderlies) {
        if (o.hp > 0 && Math.hypot(p.mesh.position.x - o.pos.x, p.mesh.position.z - o.pos.z) < 0.9 && p.mesh.position.y < 2.2) {
          o.hp -= 15; AudioSys.blip(700, 0.08, 0.09, 'square');
          disposeObject(p.mesh); projectiles.splice(i, 1);
          if (o.hp <= 0) HUD.toast('An orderly folds into loose pages. ' + L.orderlies.filter(x => x.hp > 0).length + ' remain.', 2200);
          break;
        }
      }
    }
    if (keyF() && !L.fHeld) {
      L.fHeld = true;
      let near = null;
      for (const o of L.orderlies) if (o.hp > 0 && dist2d(o.pos, player.pos) < 2.1) near = o;
      if (near) { near.hp -= 15; AudioSys.blip(420, 0.08, 0.1, 'square'); if (near.hp <= 0) HUD.toast('Down — folded into loose pages.', 2000); }
      else if (L.ammo > 0) { L.ammo--; L.mAmmo.set(L.ammo, L.maxAmmo); throwObject(player.pos, player.yaw, { size: 0.16, mat: new THREE.MeshStandardMaterial({ color: 0xf2ecd8 }), power: 15, up: 1.2 }); }
    }
    if (!keyF()) L.fHeld = false;
    if (alive === 0 && !L.doorOpen) {
      L.doorOpen = true;
      const ci = colliders.indexOf(L.doorCollider); if (ci >= 0) colliders.splice(ci, 1);
      AudioSys.chime(); HUD.toast('The big door groans open. Walk through it — come back free, owing her nothing.', 4200);
    }
    if (L.doorOpen) { L.bigDoor.position.y += dt * 1.2; if (player.pos.z > 9.6 && Math.abs(player.pos.x) < 1.6 && !L.done) {
      L.done = true;
      HUD.toast('In the real house, in the basement dark, ACE’s hand closes on the wheelchair.', 4600);
      levelDone('Level 8 Complete — Havoc Returns', 'He comes back — and he comes back his own. Dawn is coming to Highland Avenue, and the king is done being a guest in his own story.', {});
    } }
    if (L.health <= 0 && !L.done) { L.done = true; HUD.toast('Havoc falls — the manuscript frays. The writing was thin; write him stronger.', 3400); later(() => startLevel(8), 3000); }
    updateInteract();
  }
},

// ---------------- LEVEL 9 — LIBERATION ----------------
{ title: 'LIBERATION', theme: 'The King’s City — his own name over the door',
  help: 'Phase by phase: F fight · A/D steer the wheelchair run · At the end: H = HOLD, X = STRIKE',
  start() {
    sky(0x2a2f45, 0x2a2f45, 40, 160);
    buildHouse(world, {}); buildStreet(world, { dawn: true });
    // Continuous collision-free road surface for the wheelchair escape sequence.
    box(world,0,-.07,101,24,.1,134,MAT.snow,{noShadow:true});
    box(world,0,.01,101,12,.06,134,MAT.road,{noShadow:true});
    for(let z=35;z<150;z+=12) box(world,0,.06,z,.13,.015,3.2,MAT.gold,{noShadow:true});
    // dawn sun
    const sun = new THREE.DirectionalLight(0xffc9a3, 0.9); sun.position.set(30, 18, 40); world.add(sun);
    // the wounded trooper by the door
    L.trooperDown = makeHuman({ cloth: 0x2c3e57, cloth2: 0x1c2733, hat: true, skin: 0xc9976b });
    L.trooperDown.position.set(1.8, 0.1, 9.2); L.trooperDown.rotation.z = Math.PI / 2; L.trooperDown.rotation.y = 0.6; world.add(L.trooperDown);
    // wheelchair run course: obstacles down Highland (+z)
    L.obstacles = [];
    [[-2, 34], [2.5, 52], [-3, 74], [1, 96], [-2.5, 118], [3, 138]].forEach(o => {
      box(world, o[0], 0.6, o[1], 1.6, 1.2, 1.6, MAT.wood);
      L.obstacles.push({ x: o[0], z: o[1], hit: false });
    });
    // KCPD line at z = 150
    [-4, 4].forEach(cx => {
      const c = new THREE.Group(); c.position.set(cx, 0, 150); world.add(c);
      box(c, 0, 0.55, 0, 1.9, 0.6, 4.4, new THREE.MeshStandardMaterial({ color: 0xe8e8e8 })); box(c, 0, 1.0, 0, 1.7, 0.5, 2.2, MAT.black);
      box(c, -0.4, 1.32, 0, 0.35, 0.12, 0.5, new THREE.MeshStandardMaterial({ color: 0x2244cc, emissive: 0x2244cc, emissiveIntensity: 1.6 }), { noShadow: true });
      box(c, 0.4, 1.32, 0, 0.35, 0.12, 0.5, new THREE.MeshStandardMaterial({ color: 0xcc2222, emissive: 0xcc2222, emissiveIntensity: 1.6 }), { noShadow: true });
    });
    L.officers = [];
    [-2, 0, 2].forEach(ox => { const m = makeHuman({ cloth: 0x2c3e57, cloth2: 0x1c2733, hat: true, skin: 0xa8763e }); m.position.set(ox, 0, 147); m.rotation.y = Math.PI; world.add(m); L.officers.push(m); });
    const kl = labelSprite('KCPD — THE LINE'); kl.position.set(0, 4.6, 150); world.add(kl);
    player.spawn(-6.5, 2.5, Math.PI / 2, { speed: 3.4 });
    player.health = 100;
    annie = new Mara(world, [{ x: 0, z: 5.5, wait: 1 }], { speed: 2.1 });
    annie.mesh.position.set(0, 0, 5.5);
    L.phase = 'fight'; L.stand = 60; L.gas = 240; L.fHeld = false; L.hitCd = 0;
    L.mHp = HUD.meter('hp', 'Health', '#c0392b'); L.mStand = HUD.meter('stand', 'Her Last Stand', '#7fb069');
    HUD.timer(true);
    HUD.objective('Dawn. The trooper is down in the doorway — protect him. Break <b>her last stand</b> (F, up close), then take the <b>wheelchair downhill</b> to the KCPD line before the gas line she opened in the night turns this house into her pyre.');
    HUD.narrator('The storm is breaking. Sirens are learning the way to Highland Avenue. All of it comes down to one room, one chair, and one choice of hands.', 9500);
  },
  update(dt) {
    HUD.timer(true, 'GAS ⏱ ' + Math.max(0, Math.ceil(L.gas)));
    if (L.phase === 'fight') {
      L.gas -= dt;
      if (annie) annie.update(dt);
      L.hitCd = Math.max(0, L.hitCd - dt);
      if (annie && dist2d(annie.pos, player.pos) < 1.15 && L.hitCd <= 0) {
        L.hitCd = 1.1; player.health -= 10; AudioSys.thud();
        const dx = player.pos.x - annie.pos.x, dz = player.pos.z - annie.pos.z, m = Math.hypot(dx, dz) || 1;
        moveWithCollision(player, dx / m * 1.5, dz / m * 1.5, 0.36);
      }
      if (keyF() && !L.fHeld) {
        L.fHeld = true;
        if (annie && dist2d(annie.pos, player.pos) < 2.1) {
          L.stand -= 12; annie.stun = 0.8; AudioSys.blip(480, 0.08, 0.09, 'square');
          if (L.stand <= 0) {
            annie.enabled = false; annie.mesh.position.set(3.6, 0, 8.4);
            L.phase = 'rescue';
            HUD.objective('Reach the wounded trooper by the front door. Press <b>E</b> to call the rescue team and begin the wheelchair escape.');
            addInteract(1.8,9.2,1.8,'Help the trooper and call for rescue',()=>{
              L.phase='run'; player.vehicleChair=buildWheelchair(scene,0,12);
              player.pos.set(0,0,12); player.mesh.visible=false; L.skipPlayerMove=true;
              L.chair={x:0,z:12,speed:0}; AudioSys.chime();
              HUD.toast('Rescue team alerted. The wheelchair — downhill, to the line. A/D to steer!');
              HUD.objective('The wheelchair run: <b>A / D</b> to steer. Dodge wreckage and reach the rescue line.');
            },()=>L.phase==='rescue');
          }
        }
      }
      if (!keyF()) L.fHeld = false;
      if (L.gas <= 0 || player.health <= 0) { if (!L.done) { L.done = true; HUD.toast('The house takes the choice out of his hands. Dawn restarts.', 3400); later(() => startLevel(9), 3000); } return; }
    }
    else if (L.phase === 'rescue') { L.gas-=dt; if(L.gas<=0&&!L.done){L.done=true;later(()=>startLevel(9),1000);} }
    else if (L.phase === 'run') {
      L.gas -= dt * 0.5;
      let steer = 0;
      if (keys['KeyA'] || keys['ArrowLeft']) steer -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) steer += 1;
      if (joy.active) steer += joy.x;
      L.chair.speed = clamp(L.chair.speed + dt * 5, 0, 11);
      L.chair.x = clamp(L.chair.x + steer * dt * 6.5, -5.5, 5.5);
      L.chair.z += L.chair.speed * dt;
      player.pos.set(L.chair.x, 0, L.chair.z);
      if (player.vehicleChair) { player.vehicleChair.position.set(L.chair.x, 0, L.chair.z); player.vehicleChair.rotation.y = steer * 0.2; }
      camOverride = () => {
        camera.position.lerp(new THREE.Vector3(L.chair.x * 0.8, 3.2, L.chair.z - 8), 0.12);
        camera.lookAt(L.chair.x, 0.8, L.chair.z + 10);
      };
      for (const o of L.obstacles) {
        if (!o.hit && Math.abs(o.z - L.chair.z) < 1.1 && Math.abs(o.x - L.chair.x) < 1.3) {
          o.hit = true; player.health -= 10; L.chair.speed *= 0.4; AudioSys.crash();
          HUD.toast('Wreckage! The chair bucks — keep rolling!', 1800);
        }
      }
      L.mHp.set(player.health);
      if (player.health <= 0 || L.gas <= 0) { if (!L.done) { L.done = true; HUD.toast('The run ends in the wet street. Dawn restarts.', 3400); later(() => startLevel(9), 3000); } return; }
      if (L.chair.z >= 146) {
        L.phase = 'choice'; camOverride = null; L.skipPlayerMove = false;
        player.mesh.visible = true;
        player.pos.set(0, 0, 144);
        if (player.vehicleChair) { player.vehicleChair.position.set(0.8, 0, 143); }
        annie.enabled = true; annie.mesh.visible = true; annie.mesh.position.set(0, 0, 138); annie.rushAt = { x: 0, z: 142.5 };
        HUD.objective('She comes out of the dawn smoke, weeping, empty-handed — and the fight stick goes quiet. The last input is a choice of hands: <b>H — HOLD</b> (take her in, alive) · <b>X — STRIKE</b>.');
        HUD.say('MARA VALE', 'I’m your number one fan. I was always your number one fan—');
        L.choiceT = 0; $('ending-choice').hidden=false;
      }
    }
    else if (L.phase === 'choice') {
      if (annie) { annie.rushAt = { x: 0, z: 142.5 }; annie.update(dt); }
      L.choiceT += dt;
      HUD.prompt('H — HOLD HER · X — STRIKE');
      if (keys['KeyH'] || keys['KeyX']) {
        const hold = !!keys['KeyH'];
        L.phase = 'done'; L.done = true; $('ending-choice').hidden=true; HUD.timer(false); HUD.prompt(null);
        if (hold) {
          HUD.narrator(NARR.l9true, 14000);
          levelDone('LIBERATION — The True Ending', 'He holds her while she weeps, in the wreck of her own front room, in front of his whole city. Months later: a stage, his first show back, the crowd at full voice — and one empty seat in the front row, with a single rose on it. The city remembers what its king did in that room: he held back.', { encore: true, ending: 'hold', delay: 6000 });
        } else {
          HUD.narrator(NARR.l9less, 9000);
          levelDone('LIBERATION — The Lesser Ending', 'The same stage. The same roar. But the front-row seat is simply empty, and the run is marked. He got out of the house. Not all of him got out of the room.', { encore: true, ending: 'strike', delay: 5000 });
        }
      }
    }
    if (L.mHp && L.phase === 'fight') { L.mHp.set(player.health); L.mStand.set(Math.max(0, L.stand)); }
    updateInteract();
  }
}];
function buildHouseRefs() { return {}; }

// ---------------- Main loop ----------------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (currentLevel && !paused && !completed && !L.done) {
    if($('dialogue').style.display==='block') { renderer.render(scene,camera); return; }
    currentLevel.update(dt, t);
    if (!L.skipPlayerMove && player.mesh && player.mesh.visible && !L.done) player.update(dt);
    updateProjectiles(dt);
    for (const d of dynamics) d.update(dt, t, player.pos.x, player.pos.z);
    if (camOverride) camOverride(dt); else updateCamera(dt);
    if(frameCount%10===0) {
      const active=interactables.filter(i=>(!i.when||i.when())&&!(levelNum===6&&L.inCar&&typeof i.x!=='function'));
      const next=active.map(i=>({...i,px:typeof i.x==='function'?i.x():i.x,pz:typeof i.z==='function'?i.z():i.z})).map(i=>({...i,d:Math.hypot(player.pos.x-i.px,player.pos.z-i.pz)})).sort((a,b)=>a.d-b.d)[0];
      const el=$('wayfinder');
      if(next && next.d>next.r && levelNum!==6 || next && next.d>next.r && !L.inCar && !next.label.includes('car')){
        const angle=Math.atan2(next.px-player.pos.x,next.pz-player.pos.z);
        const deg=Math.round(((angle-camYaw+Math.PI)*180/Math.PI+360)%360);
        el.hidden=false; $('wayfinder-arrow').style.transform='rotate('+deg+'deg)'; $('wayfinder-text').textContent=next.label+' · '+Math.round(next.d)+' m';
      } else el.hidden=true;
    }
  }
  renderer.render(scene, camera); frameCount++;
}

// ---------------- Title, pause, mobile actions, and audit ----------------
function setPause(value) {
 paused=!!value; clearInput(); $('pause-panel').hidden=!paused;
 if(paused) { Voice.stop(); if(AudioSys.ctx) AudioSys.ctx.suspend().catch(()=>{}); }
 else if(AudioSys.ctx && !AudioSys.muted) AudioSys.ctx.resume().catch(()=>{});
}
function endIntro() { Voice.active=true; showTitle(); }
$('start-now').onclick=()=>{AudioSys.init();endIntro();};
$('intro-sound').onclick=()=>{AudioSys.init();Voice.active=true;Voice.say(NARR.open,'narrator');$('intro-sound').textContent='Replay narration';};
$('ov-title-btn').onclick=showTitle;
$('mute-btn').onclick=()=>{AudioSys.init();const m=AudioSys.toggleMute();window.BluebackVox?.setEnabled(!m&&Voice.enabled);if(m)Voice.stop();$('mute-btn').textContent=m?'Sound off':'Sound on';};
$('pause-btn').onclick=()=>{if(currentLevel&&!completed)setPause(!paused);};
$('resume-btn').onclick=()=>setPause(false);
$('restart-btn').onclick=()=>startLevel(levelNum);
$('menu-btn').onclick=showTitle;
$('voice-btn').onclick=()=>{Voice.enabled=!Voice.enabled; window.BluebackVox?.setEnabled(Voice.enabled&&!AudioSys.muted);if(!Voice.enabled)Voice.stop();$('voice-btn').textContent='Narration '+(Voice.enabled?'on':'off');};
$('quality-btn').onclick=()=>{const low=renderer.getPixelRatio()>1; renderer.setPixelRatio(low?1:Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=!low;resize();$('quality-btn').textContent=low?'Quality: performance':'Quality: cinematic';};
addEventListener('keydown',e=>{if(e.code==='Escape' && currentLevel && !completed)setPause(!paused);});
function pressKey(code){keys[code]=true;setTimeout(()=>keys[code]=false,190);}
$('mirror-btn').onclick=()=>dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM',key:'m'}));
$('hold-btn').onclick=()=>pressKey('KeyH');$('strike-btn').onclick=()=>pressKey('KeyX');
addEventListener('pointerdown',()=>{Voice.active=true;AudioSys.init();},{once:true});
bindTouchControls();sky(0x0b0906);animate();
// Test hooks are available only on local loopback and only with explicit audit flag.
if(['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('audit')){
 window.__NOF_AUDIT__={start(n){startLevel(n)},tick(dt){if(currentLevel&&!L.done&&!completed)currentLevel.update(dt,clock.elapsedTime)},state(){return {levelNum,phase:L.phase,done:!!L.done,completed,frames:frameCount,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,player:{x:player.pos.x,z:player.pos.z},save:JSON.parse(JSON.stringify(save)),interactables:interactables.map(i=>i.label)}},get lesson(){return L},position(x,z){player.pos.set(x,0,z);},key(code,v){keys[code]=v},goTitle:showTitle,pause:setPause,hitWall,renderer};
}
