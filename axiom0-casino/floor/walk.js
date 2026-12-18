/**
 * THE WALKTHROUGH — first-person connected rooms.
 *
 * Built from Howard's pasted Three.js starter (pointer lock + WASD +
 * crosshair), pinned to three@0.160.0 and extended into the casino:
 * Casino Floor, TV Lounge and ELI Studio as one animated space with
 * fog and reveal light (mystery and mystique), Howard the dealer at
 * his table (portrait placeholder until Howard confirms the photo),
 * Ezmerelda moving through the rooms as life of the party, and the
 * Oriole perched in the rafters, watching.
 *
 * Phone fallback: drag to look, on-screen move buttons, room tabs to
 * jump. Pointer lock/WASD are desktop-only and never required.
 * prefers-reduced-motion: ambient animation holds still.
 */
import * as THREE from './three.module.js';

const stage = document.getElementById('walkStage');
const hint = document.getElementById('walkHint');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let started = false;
let renderer, scene, camera, clock;
let yaw = 0, pitch = 0;
const keys = {};
const moveHeld = {};
let ezmerelda, oriole, tvScreen, meterBars = [], dealerSign;
const player = new THREE.Vector3(0, 1.7, 14);
const portals = [];
const ray = new THREE.Raycaster();
const portalAim = new THREE.Vector2(0, 0);

function addGamePortals() {
  // Same premium four-panel artwork as the CSS gallery. The geometry is
  // navigation-only; it never participates in game math or settlement.
  const atlas = new THREE.TextureLoader().load('/media/rooms.webp', () => {
    portals.forEach(mesh => { mesh.material.map.needsUpdate = true; });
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
    const frame = box(5.7, 3.5, .25, 0xb8860b, x, 2.2, 5.5);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.45, 3.25),
      new THREE.MeshBasicMaterial({ map: texture, color: 0xffffff }));
    mesh.position.set(x, 2.2, 5.66);
    mesh.userData.href = href; mesh.userData.name = name;
    scene.add(mesh); portals.push(mesh);
    const sign = textSprite(name, color, 34);
    sign.position.set(x, 4.38, 5.67); scene.add(sign);
  });
}
function enterPortal(point=portalAim) {
  if (!camera || document.body.getAttribute('data-view') !== 'room' ||
      document.body.getAttribute('data-room') !== 'walk') return;
  camera.updateMatrixWorld();
  ray.setFromCamera(point, camera);
  const hit = ray.intersectObjects(portals)[0];
  if (hit) {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    window.location.assign(hit.object.userData.href); return true;
  } else hint.textContent = 'Aim at a premium game-room portal, or choose a shortcut below.';
}

function textSprite(text, color, size) {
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
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  return new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), mat);
}

function box(w, h, d, color, x, y, z, emissive) {
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.65, metalness: 0.15,
    emissive: emissive || 0x000000, emissiveIntensity: emissive ? 0.9 : 0,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

function buildScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e18);
  scene.fog = new THREE.FogExp2(0x180c0a, 0.028); // mystique, not obscurity

  camera = new THREE.PerspectiveCamera(68, 16 / 10, 0.1, 120);
  clock = new THREE.Clock();

  scene.add(new THREE.AmbientLight(0x8a7bd8, 0.55));
  const gold = new THREE.PointLight(0xffb454, 60, 40); gold.position.set(0, 5, 6); scene.add(gold);
  const tvGlow = new THREE.PointLight(0x83baff, 45, 30); tvGlow.position.set(-11, 4, -4); scene.add(tvGlow);
  const studioGlow = new THREE.PointLight(0xc4a8ff, 45, 30); studioGlow.position.set(11, 4, -4); scene.add(studioGlow);

  // Floor: deep carpet with a gold path connecting the rooms.
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 30),
    new THREE.MeshStandardMaterial({ color: 0x460914, roughness: 0.95 }));
  carpet.rotation.x = -Math.PI / 2;
  scene.add(carpet);
  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 26),
    new THREE.MeshStandardMaterial({ color: 0x69111b, roughness: 0.5, emissive: 0x332200 }));
  path.rotation.x = -Math.PI / 2; path.position.y = 0.01;
  scene.add(path);

  // Back wall + room signs.
  box(36, 7, 0.4, 0x171b28, 0, 3.5, -12);
  const signs = [
    ['ELI STUDIO', '#c4a8ff', 11], ['CASINO FLOOR', '#ffb454', 0], ['TV LOUNGE', '#83baff', -11],
  ];
  signs.forEach(([text, color, x]) => {
    const s = textSprite(text, color);
    s.position.set(x, 5.6, -11.7);
    scene.add(s);
  });

  // Polished brass carpet edging, ceiling coffers and globe lights.
  for(const x of [-1.61,1.61])box(.05,.018,26,0xb48a43,x,.018,0,0x69452b);
  const bulb=new THREE.SphereGeometry(.084,12,8);
  const porcelain=new THREE.MeshStandardMaterial({color:0xffdd8a,emissive:0xffb848,emissiveIntensity:1.7});
  const lights=new THREE.InstancedMesh(bulb,porcelain,128);
  let index=0;
  for(const x of [-12,-4,4,12]){
   for(const dx of [-2.89,2.89]){
    box(.19,4.6,.24,0xc18d46,x+dx,2.3,5.56,0x50300f);
    for(let j=0;j<10;j++)lights.setMatrixAt(index++,new THREE.Matrix4().makeTranslation(x+dx,.46+j*.39,5.73));
   }
   for(let j=0;j<12;j++)lights.setMatrixAt(index++,new THREE.Matrix4().makeTranslation(x-2.64+j*.48,3.94,5.76));
  }
  scene.add(lights);
  addGamePortals();

  // Casino Floor (center): Oriole Classic cabinets + dealer's table.
  [-3.4, 0, 3.4].forEach((x, i) => {
    box(1.7, 2.6, 0.9, 0x232942, x, 1.3, -8.5);
    box(1.4, 0.9, 0.1, 0xf7f2e4, x, 1.95, -8.0, i === 1 ? 0x665522 : 0x222211);
    box(1.4, 0.28, 0.1, 0xf5821f, x, 2.75, -8.0, 0x7a3c08);
  });
  box(4.6, 0.18, 1.8, 0x1d3a2a, 0, 1.02, -4.6);            // dealer table felt
  box(4.6, 1.0, 1.8, 0x2c1e12, 0, 0.5, -4.6);
  // Howard the dealer: portrait placeholder billboard behind the table.
  dealerSign = textSprite('HOWARD · YOUR DEALER', '#ffd28a', 40);
  dealerSign.position.set(0, 3.6, -6.4);
  scene.add(dealerSign);
  if (window.Axiom0DealerPortrait) {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.CanvasTexture(img);
      const portrait = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 1.15),
        new THREE.MeshBasicMaterial({ map: tex }));
      portrait.position.set(1.65, 2.35, -6.35);
      scene.add(portrait);
    };
    img.src = window.Axiom0DealerPortrait;
  }
  const dealerBody = box(0.85, 1.5, 0.4, 0x1c1c22, 0, 1.55, -6.2);
  const dealerHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 24, 18),
    new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 0.7 }));
  dealerHead.position.set(0, 2.62, -6.2);
  scene.add(dealerHead);
  const bowtie = box(0.34, 0.14, 0.06, 0xf5821f, 0, 2.28, -5.98, 0x552a05);
  bowtie.rotation.z = 0.0;
  dealerBody.userData.isDealer = true;

  // TV Lounge (left): big glowing screen + seats.
  tvScreen = box(6.4, 3.6, 0.18, 0x0a1626, -11, 2.7, -10.6, 0x1d4d7a);
  const tvLabel = textSprite('BLUEBACK TV · CH 2 LIVE', '#83baff', 38);
  tvLabel.position.set(-11, 2.7, -10.45);
  scene.add(tvLabel);
  [-13, -11, -9].forEach((x) => box(1.5, 0.9, 1.1, 0x2a1e3e, x, 0.45, -6.4));

  // ELI Studio (right): pad wall, console, animated meters.
  box(5.6, 0.16, 1.6, 0x241a38, 11, 1.05, -7.6);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const colors = [0xc4a8ff, 0x83baff, 0xffb454, 0xf5821f];
      box(0.62, 0.1, 0.62, colors[r], 9.6 + c * 0.95, 1.18, -8.1 + r * 0.34, colors[r]);
    }
  }
  for (let i = 0; i < 8; i++) {
    const bar = box(0.3, 1, 0.12, 0x9fe8bb, 8.6 + i * 0.68, 2.4, -10.9, 0x1d5c38);
    meterBars.push(bar);
  }
  const eliLabel = textSprite('ELI · DEMO PADS', '#c4a8ff', 40);
  eliLabel.position.set(11, 4.1, -10.8);
  scene.add(eliLabel);

  // Ezmerelda: a warm violet presence who moves through the rooms.
  ezmerelda = new THREE.Group();
  const ezBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 28, 22),
    new THREE.MeshStandardMaterial({ color: 0x7a4fd0, emissive: 0x4a2a8a, emissiveIntensity: 0.9, roughness: 0.35 }));
  ezBody.position.y = 1.55;
  const ezHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.045, 12, 40),
    new THREE.MeshStandardMaterial({ color: 0xffb454, emissive: 0x8a5a10, emissiveIntensity: 1 }));
  ezHalo.position.y = 2.25; ezHalo.rotation.x = Math.PI / 2.4;
  const ezLight = new THREE.PointLight(0xc4a8ff, 18, 9);
  ezLight.position.y = 1.8;
  ezmerelda.add(ezBody, ezHalo, ezLight);
  scene.add(ezmerelda);

  // The Oriole in the rafters: orange, watchful, mostly still.
  oriole = new THREE.Group();
  const oBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 22, 18),
    new THREE.MeshStandardMaterial({ color: 0xf5821f, emissive: 0x5c2c05, emissiveIntensity: 0.7 }));
  oBody.scale.set(1.25, 0.9, 0.9);
  const oHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xf5821f, emissive: 0x5c2c05, emissiveIntensity: 0.7 }));
  oHead.position.set(0.34, 0.2, 0);
  const oWing = box(0.5, 0.08, 0.34, 0x1c1c22, -0.05, 0.08, 0.24);
  scene.remove(oWing); oriole.add(oWing);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 7, 10),
    new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.9 }));
  beam.rotation.z = Math.PI / 2; beam.position.y = -0.34;
  oriole.add(oBody, oHead, beam);
  oriole.position.set(4.6, 5.4, -2);
  scene.add(oriole);

  // String lights for mystique: small emissive orbs overhead.
  for (let i = 0; i < 26; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd28a, emissive: 0xffb454, emissiveIntensity: 1.6 }));
    const t = i / 25;
    orb.position.set(-15 + t * 30, 6.1 - Math.sin(t * Math.PI * 4) * 0.35, 2.5);
    scene.add(orb);
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (document.hidden || document.body.getAttribute('data-view') !== 'room' ||
      document.body.getAttribute('data-room') !== 'walk') return;
  const t = clock.elapsedTime;

  // Movement: WASD/arrows + held on-screen buttons.
  const speed = 5.2 * dt;
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  let fwd = 0, strafe = 0;
  if (keys.w || keys.arrowup || moveHeld.forward) fwd += 1;
  if (keys.s || keys.arrowdown || moveHeld.back) fwd -= 1;
  if (keys.a || keys.arrowleft || moveHeld.left) strafe -= 1;
  if (keys.d || keys.arrowright || moveHeld.right) strafe += 1;
  player.x += (-sin * fwd + cos * strafe) * speed;
  player.z += (-cos * fwd - sin * strafe) * speed;
  player.x = Math.max(-16, Math.min(16, player.x));
  player.z = Math.max(-10.4, Math.min(15, player.z));

  camera.position.copy(player);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  if (!reducedMotion) {
    // Ezmerelda drifts floor -> lounge -> studio, life of the party.
    const phase = (t % 36) / 36;
    const stops = [[0, -2.5], [-11, -3.4], [0, -2.5], [11, -4.6], [0, -2.5]];
    const seg = Math.min(3, Math.floor(phase * 4));
    const local = phase * 4 - seg;
    const ease = local * local * (3 - 2 * local);
    const [x1, z1] = stops[seg], [x2, z2] = stops[seg + 1];
    ezmerelda.position.set(
      x1 + (x2 - x1) * ease,
      Math.sin(t * 1.7) * 0.14,
      z1 + (z2 - z1) * ease);
    ezmerelda.rotation.y = Math.sin(t * 0.8) * 0.5;
    // Oriole: calm head turns; an occasional short flight between perches.
    oriole.rotation.y = Math.sin(t * 0.45) * 0.65;
    const flight = (t % 48);
    if (flight > 44) {
      const k = (flight - 44) / 4;
      oriole.position.x = 4.6 - Math.sin(k * Math.PI) * 9.2 * Math.sign(Math.sin(t));
      oriole.position.y = 5.4 + Math.sin(k * Math.PI) * 0.8;
    } else {
      oriole.position.y = 5.4 + Math.sin(t * 2.2) * 0.03;
    }
    meterBars.forEach((bar, i) => {
      const h = 0.35 + Math.abs(Math.sin(t * 3.1 + i * 1.3)) * 1.5;
      bar.scale.y = h;
      bar.position.y = 1.9 + h / 2;
    });
    if (tvScreen) tvScreen.material.emissiveIntensity = 0.85 + Math.sin(t * 2.3) * 0.18;
  }
  renderer.render(scene, camera);
}

function start() {
  if (started) return;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch { hint.textContent = '3D is unavailable on this device. Use the room shortcuts below.'; return; }
  started = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const w = stage.clientWidth || 360;
  const h = Math.round(w * 0.72);
  renderer.setSize(w, h);
  stage.insertBefore(renderer.domElement, stage.firstChild);
  buildScene();
  camera.aspect=w/h;camera.updateProjectionMatrix();
  animate();
  hint.textContent = 'Tap a framed game to enter. Drag to look or use WASD to walk.';

  // Desktop pointer lock (Howard's starter), drag-look everywhere else.
  let startPoint;
  renderer.domElement.addEventListener('click', (event) => {
    if (document.pointerLockElement === renderer.domElement) return enterPortal();
    if (startPoint && Math.hypot(event.clientX-startPoint.x,event.clientY-startPoint.y)>8) return;
    const bounds=renderer.domElement.getBoundingClientRect();
    const point=new THREE.Vector2((event.clientX-bounds.left)*2/bounds.width-1,1-(event.clientY-bounds.top)*2/bounds.height);
    if(enterPortal(point))return;
    if (window.matchMedia('(pointer: fine)').matches &&
        renderer.domElement.requestPointerLock) {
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
  renderer.domElement.addEventListener('pointerdown', (e) => {
    startPoint = dragging = { x: e.clientX, y: e.clientY };
  });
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
}

window.Axiom0Walk = { start };
// The room router runs before this module is fetched on a deep link.
if (document.body.getAttribute('data-room') === 'walk' &&
    document.body.getAttribute('data-view') === 'room') start();
