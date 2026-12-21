// The Sunken Town — REAL 3D dive mode (Howard, 2026-12-20: "make this into that").
// A first-person Three.js swim on the Sunken Town page: descend the line to the
// town at 390 ft, enter the cave behind the church, collect the 8 golden ciphers
// in the water — not on cards — and surface before your air does. The story mode
// stays on the same page; this module only wakes when the diver taps DIVE IN 3D,
// and three.module.js loads lazily at that moment. Fail-safe: any error leaves
// the story mode exactly as it was.
const $ = (id) => document.getElementById(id);
const FT = 3.25; // world units -> feet (town floor at y=-120 = 390 ft)

let running = false;

$('dive3dBtn')?.addEventListener('click', async () => {
  if (running) return;
  try {
    const THREE = await import('./three.module.js');
    startDive(THREE);
  } catch (e) {
    const log = $('log'); if (log) log.textContent = 'The 3D dive could not start on this device — the story dive still works.';
  }
});

function startDive(THREE) {
  running = true;
  $('d3').style.display = 'block';
  $('card').style.display = 'none';
  $('bg').style.display = 'none';
  $('shade').style.display = 'none';

  const wrap = $('gl');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  wrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06283d);
  scene.fog = new THREE.FogExp2(0x06283d, 0.016);
  const camera = new THREE.PerspectiveCamera(68, wrap.clientWidth / wrap.clientHeight, 0.1, 600);
  camera.position.set(0, -2, -14);

  scene.add(new THREE.HemisphereLight(0x9fd4e8, 0x0a1a12, 0.85));
  const headlamp = new THREE.SpotLight(0xfff2cc, 2.6, 90, 0.62, 0.45, 0.6);
  camera.add(headlamp); headlamp.position.set(0, 0, 0.2);
  headlamp.target.position.set(0, 0, -6); camera.add(headlamp.target);
  const fill = new THREE.PointLight(0xbfe6ff, 0.7, 30); camera.add(fill);
  scene.add(camera);

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); scene.add(m); return m; };

  // Surface + descent line + buoy
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshBasicMaterial({ color: 0x9fd8ef, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  surf.rotation.x = Math.PI / 2; surf.position.y = 0.5; scene.add(surf);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 122, 5), M(0xf5d58a)); line.position.set(0, -60, 0); scene.add(line);
  const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), M(0xd43a2a)); buoy.position.set(0, 1, 0); scene.add(buoy);

  // Lake bottom + the town at 390 ft (floor y = -120)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(300, 28), M(0x4d4436, { roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -120; scene.add(floor);
  const silt = M(0x6b5f45), darkWood = M(0x3a2c1c), paleStone = M(0x9a958a), roofM = M(0x54382a);
  // Church (0, z 70) with steeple — the landmark
  box(11, 7, 17, paleStone, 0, -116.5, 72);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 4, 4), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 1.5); roof.position.set(0, -110.8, 72); scene.add(roof);
  box(3.4, 13, 3.4, paleStone, 0, -113.5, 62.5);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5, 4), roofM); spire.rotation.y = Math.PI / 4; spire.position.set(0, -104.5, 62.5); scene.add(spire);
  // Houses along Main Street
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
    const z = 2 + i * 11, x = sx * 13;
    box(8, 4.5 + (i % 3), 7, i % 2 ? darkWood : silt, x, -117.5, z);
    const r = new THREE.Mesh(new THREE.ConeGeometry(6, 2.6, 4), roofM); r.rotation.y = Math.PI / 4; r.position.set(x, -113.5, z); scene.add(r);
  }
  // Bank (-14, 28), school (15, 45), press (11, 15), depot (-13, -6)
  box(10, 6, 8, paleStone, -14, -117, 28);
  box(10, 5.5, 8, M(0x7a2e22), 15, -117.2, 45);
  box(8, 4.5, 7, darkWood, 11, -117.7, 15);
  box(9, 5, 9, M(0x5a4632), -13, -117.5, -6);
  // Water tower (-25, 55)
  for (const [lx, lz] of [[-28, 52], [-22, 52], [-28, 58], [-22, 58]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 17, 6), M(0x777777, { metalness: 0.5 })); leg.position.set(lx, -111.5, lz); scene.add(leg); }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 6, 12), M(0x8a8f94, { metalness: 0.4 })); tank.position.set(-25, -100, 55); scene.add(tank);
  // Drowned timber on the way down
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, r = 22 + (i * 37) % 60, y = -18 - (i * 29) % 95;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 14, 5), darkWood);
    t.position.set(Math.cos(a) * r, y, Math.sin(a) * r - 10); t.rotation.z = (i % 5 - 2) * 0.05; scene.add(t);
  }
  // The bluff + cave behind the church (mouth at z ~92, chamber to z 122)
  const rock = M(0x3d3a33, { roughness: 1 });
  box(70, 26, 10, rock, -30, -107, 100); box(70, 26, 10, rock, 38, -107, 100);
  box(70, 8, 10, rock, 0, -98, 100);
  box(6, 26, 34, rock, -9, -107, 112); box(6, 26, 34, rock, 9, -107, 112);
  box(24, 6, 34, rock, 0, -97.5, 112);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(5.4, 20), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  mouth.position.set(0, -115.5, 95.2); scene.add(mouth);
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4, 1.2, 14), paleStone); altar.position.set(0, -119.4, 120); scene.add(altar);
  const squeezeSlab = new THREE.Mesh(new THREE.BoxGeometry(13, 1.4, 6, 10), rock); squeezeSlab.position.set(0, -114.4, 107.5); scene.add(squeezeSlab); // the tight squeeze: duck or don't pass

  // The 8 golden ciphers — swim to them
  const cipherGeo = new THREE.TorusGeometry(0.85, 0.3, 10, 22);
  const spots = [
    ['the Bell', 0, -110.5, 62.5], ['the Vault', -14, -117, 24], ['the Press', 11, -117.5, 12],
    ['the School', 15, -117, 41], ['the Depot', -13, -117.5, -9], ['the Threshold', 0, -117.5, 99],
    ['the Salamander', 5.5, -116.5, 110], ['the Altar', 0, -117.6, 120],
  ];
  const ciphers = spots.map(([name, x, y, z]) => {
    const m = new THREE.Mesh(cipherGeo, new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25, emissive: 0x664d00, emissiveIntensity: 0.7 }));
    m.position.set(x, y, z); m.userData = { name, taken: false, baseY: y }; scene.add(m); return m;
  });
  // THE DRY CAVE: past z=102 the water ends. Monsters, the squeeze, the Golden Sauce.
  const sauce = new THREE.Group();
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.1, 10), new THREE.MeshStandardMaterial({ color: 0xffc21f, metalness: 0.6, roughness: 0.2, emissive: 0xa86e00, emissiveIntensity: 1.4 }));
  bottle.position.y = 0.55; sauce.add(bottle);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), bottle.material); cap.position.y = 1.25; sauce.add(cap);
  const sauceLight = new THREE.PointLight(0xffbf2e, 1.6, 14); sauceLight.position.y = 1.4; sauce.add(sauceLight);
  sauce.position.set(0, -120, 126); scene.add(sauce);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 1, 10), paleStone); pedestal.position.set(0, -119.5, 126); scene.add(pedestal);
  // Cave monsters: two hunters and the big one — the Oovermob.
  function makeMonster(scale, tint) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62 * scale, 1.15 * scale, 4, 8), M(tint, { roughness: 1 }));
    body.rotation.z = Math.PI / 2; body.position.y = 1.05 * scale; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52 * scale, 10, 8), M(tint, { roughness: 1 })); head.position.set(1.05 * scale, 1.25 * scale, 0); g.add(head);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.62 * scale, 0.16 * scale, 0.5 * scale), M(0x1a1210)); jaw.position.set(1.35 * scale, 0.92 * scale, 0); g.add(jaw);
    for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09 * scale, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); eye.position.set(1.32 * scale, 1.45 * scale, 0.24 * scale * s); g.add(eye); }
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.09 * scale, 1.05 * scale, 5), M(tint)); leg.position.set(0.1 * scale, 0.5 * scale, 0.42 * scale * s); g.add(leg); }
    scene.add(g); return g;
  }
  const monsters = [
    { m: makeMonster(1, 0x241d18), speed: 4.4, bite: 12, big: false, x: -6, z: 117 },
    { m: makeMonster(1, 0x2b2118), speed: 4.1, bite: 12, big: false, x: 6.5, z: 121 },
    { m: makeMonster(1.8, 0x191210), speed: 3.7, bite: 18, big: true, x: 0, z: 124 },
  ];
  for (const mo of monsters) { mo.m.position.set(mo.x, -120, mo.z); mo.cool = 0; }

  // Spare tank at the depot (+25% air)
  const spare = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.1, 4, 8), M(0xc0c6cc, { metalness: 0.7, roughness: 0.3 }));
  spare.position.set(-10, -118.6, -3); spare.rotation.z = 1.2; scene.add(spare); let spareUsed = false;

  // Creatures: pale fish circling, a catfish on patrol, the Old Pale One asleep
  const fishMat = M(0xdfe8e2, { emissive: 0x2a3f35, emissiveIntensity: 0.5 });
  const fishes = [];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.5, 6), fishMat);
    f.rotation.x = Math.PI / 2; scene.add(f);
    fishes.push({ m: f, c: i < 5 ? [0, -116, 108] : [8 - i * 3, -112, 30 + i * 6], r: 3 + (i % 4), s: 0.25 + (i % 3) * 0.12, p: i * 1.3 });
  }
  const cat = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.8, 4, 8), M(0x2c2c34)); cat.rotation.z = Math.PI / 2; scene.add(cat);
  const sal = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.6, 4, 8), M(0xe8e2d4, { emissive: 0x333026, emissiveIntensity: 0.4 }));
  sal.rotation.z = Math.PI / 2; sal.position.set(5.5, -118.6, 112); scene.add(sal);
  // Marine snow
  const snowGeo = new THREE.BufferGeometry(); const N = 900; const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 220; pos[i * 3 + 1] = -Math.random() * 125; pos[i * 3 + 2] = (Math.random() - 0.5) * 220 + 40; }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xcfe4ee, size: 0.14, transparent: true, opacity: 0.7 }));
  scene.add(snow);

  // State + HUD (shared with the story mode's gauges)
  const S = { air: 100, got: 0, over: false, won: false, health: 100, sauce: false, legOff: 0, legTimer: 0, bigBites: 0, screamT: 4, dry: false, mudWarned: false };
  let record = null; import('./run-record.js').then((R) => { record = R.createRecord({ game: 'Sunken Town', state: () => [{ x: camera.position.x, y: camera.position.y, z: camera.position.z }, S], playing: () => !S.over }); }).catch(() => {}); // classic start: the dive never waits for it
  // Health gauge joins the shared HUD
  if (!$('hp3')) { const hp = document.createElement('div'); hp.className = 'gauge'; hp.innerHTML = '<span>Health</span><b id="hp3">100</b>'; $('hud')?.appendChild(hp); }
  const flash = document.createElement('div');
  flash.style.cssText = 'position:absolute;inset:0;background:rgba(200,20,10,0);pointer-events:none;transition:background .12s;z-index:4';
  $('d3').appendChild(flash);
  const biteFlash = () => { flash.style.background = 'rgba(200,20,10,.38)'; setTimeout(() => flash.style.background = 'rgba(200,20,10,0)', 140); };
  const scream = () => { try { const u = new SpeechSynthesisUtterance("When I get you, I'm gonna eat you!"); u.pitch = 0.3; u.rate = 0.92; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
  const dotsEl = $('dots'), depthEl = $('depth'), airEl = $('air'), fillEl = $('airfill'), logEl = $('log');
  const say3 = (t, cls) => { if (logEl) { logEl.textContent = t; logEl.className = cls || ''; } };
  say3('You are in the water. Follow the gold line down — the town is at 390 ft.', 'good');
  function hud() {
    const ft = Math.max(0, Math.round(-camera.position.y * FT));
    if (depthEl) depthEl.textContent = ft + ' ft';
    if (airEl) airEl.textContent = Math.max(0, Math.round(S.air)) + '%';
    if (fillEl) { fillEl.style.width = Math.max(0, S.air) + '%'; fillEl.style.background = S.air < 25 ? 'var(--bad)' : S.air < 50 ? '#e8c65a' : 'var(--good)'; }
    if (dotsEl) dotsEl.textContent = '●'.repeat(S.got) + '○'.repeat(8 - S.got);
    const g3 = $('d3depth'), a3 = $('d3air'), d3 = $('d3dots');
    if (g3) g3.textContent = ft + ' ft'; if (a3) a3.textContent = Math.max(0, Math.round(S.air)) + '% air'; if (d3) d3.textContent = '●'.repeat(S.got) + '○'.repeat(8 - S.got);
    const hpEl = $('hp3'); if (hpEl) hpEl.textContent = Math.max(0, Math.round(S.health)) + (S.legTimer > 0 ? ' 🦵' + Math.ceil(S.legTimer) : '') + (S.sauce ? ' 🧂' : '');
    return ft;
  }
  function endBanner(html) {
    record?.end(S.won ? 'won' : 'lost');
    const b = $('d3banner'); b.innerHTML = html + '<br><button id="d3again" class="d3btn">Dive again</button> <button id="d3exit2" class="d3btn">Story mode</button>';
    b.style.display = 'block';
    $('d3again').onclick = () => location.reload();
    $('d3exit2').onclick = () => exitDive();
  }
  function exitDive() {
    hold.fwd = hold.up = hold.down = false; for (const k in keys) keys[k] = false;
    cancelAnimationFrame(raf); running = false;
    $('d3').style.display = 'none'; $('card').style.display = ''; $('bg').style.display = ''; $('shade').style.display = '';
    renderer.dispose(); wrap.innerHTML = '';
  }
  $('d3exit').onclick = exitDive;

  // Controls: drag to look, hold buttons / keys to swim
  let yaw = Math.PI, pitch = 0, dragging = false, lx = 0, ly = 0;
  const keys = {}, hold = { fwd: false, up: false, down: false };
  const el = renderer.domElement;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
  addEventListener('pointerup', () => dragging = false);
  el.addEventListener('pointermove', (e) => { if (!dragging) return; yaw -= (e.clientX - lx) * 0.005; pitch -= (e.clientY - ly) * 0.005; pitch = Math.max(-1.2, Math.min(1.2, pitch)); lx = e.clientX; ly = e.clientY; });
  addEventListener('keydown', (e) => keys[e.code] = true);
  addEventListener('keyup', (e) => keys[e.code] = false);
  const bindHold = (id, k) => { const b = $(id); if (!b) return; const release = () => hold[k] = false; b.addEventListener('pointerdown', (e) => { e.preventDefault(); hold[k] = true; }); b.addEventListener('pointerup', release); b.addEventListener('pointerleave', release); b.addEventListener('pointercancel', release); b.addEventListener('lostpointercapture', release); };
  // A phone interruption (call, gesture, tab switch) must never leave a
  // swim/sink button stuck on — that is how a diver keeps sinking after release.
  const releaseAll = () => { hold.fwd = hold.up = hold.down = false; for (const k in keys) keys[k] = false; dragging = false; };
  addEventListener('pointercancel', releaseAll);
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  bindHold('d3fwd', 'fwd'); bindHold('d3up', 'up'); bindHold('d3down', 'down');

  const clock = new THREE.Clock();
  let raf = 0, hudT = 0;
  function tick() {
    raf = requestAnimationFrame(tick);
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05), t = clock.elapsedTime; record?.frame(raw, dt);
    camera.rotation.set(0, 0, 0); camera.rotateY(yaw); camera.rotateX(pitch);
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const v = new THREE.Vector3();
    const moving = hold.fwd || keys.KeyW || keys.ArrowUp, back = keys.KeyS || keys.ArrowDown;
    if (moving) v.add(fwd); if (back) v.sub(fwd);
    if (keys.KeyA) v.sub(right); if (keys.KeyD) v.add(right);
    if (hold.up || keys.KeyR || keys.Space) v.y += 0.8;
    if (hold.down || keys.KeyF) v.y -= 0.8;
    const isMoving = v.lengthSq() > 0;
    const crouch = hold.down || keys.KeyF;
    const legMul = S.legTimer > 0 ? 0.45 : 1;
    if (isMoving) camera.position.addScaledVector(v.normalize(), 7.5 * legMul * (S.dry ? 1.25 : 1) * dt);
    camera.position.y = Math.max(-119.4, Math.min(-0.5, camera.position.y));
    camera.position.x = Math.max(-140, Math.min(140, camera.position.x));
    camera.position.z = Math.max(-60, Math.min(128, camera.position.z));

    // DRY CAVE phase: past the waterline (z > 102) you are on your feet.
    const wasDry = S.dry;
    S.dry = camera.position.z > 102;
    if (S.dry && !wasDry) say3('The cave is DRY in here — you\'re on your feet. Something in the dark is breathing.', 'bad');
    if (S.dry) {
      const eyeY = crouch ? -118.35 : -116.85;
      camera.position.y += (eyeY - camera.position.y) * Math.min(1, dt * 9);
      scene.fog.color.lerp(new THREE.Color(0x0b0705), 0.06); scene.fog.density += (0.03 - scene.fog.density) * 0.05;
      // The squeeze: z 103–111 under the low slab. No crouch, no pass.
      if (camera.position.z > 103 && camera.position.z < 111.5 && !crouch) {
        camera.position.z = Math.min(camera.position.z, 104.1);
        if (!S.sqWarned || t - S.sqWarned > 5) { S.sqWarned = t; say3('Too tight — hold ▼ Sink to crouch and squeeze through.', 'bad'); }
      }
    } else {
      scene.fog.color.lerp(new THREE.Color(0x06283d), 0.06); scene.fog.density += (0.016 - scene.fog.density) * 0.05;
      // THE MUD: the tunnel current shoves you back toward the cave.
      if (camera.position.z > 92 && camera.position.z <= 102) {
        camera.position.z += 3.1 * dt;
        scene.fog.color.lerp(new THREE.Color(0x2e2114), 0.12);
        if (!S.mudWarned) { S.mudWarned = true; say3('The mud pushes back — kick hard to get out!', 'bad'); }
      } else if (camera.position.z <= 92) S.mudWarned = false;
    }
    // Leg regrowth
    if (S.legTimer > 0) { S.legTimer -= dt; if (S.legTimer <= 0) { S.bigBites = 0; say3('Your leg has grown back. The cave provides.', 'good'); } }

    // Air: burns faster with depth, faster while kicking — like the story dive
    if (!S.over) {
      const depthFt = Math.max(0, -camera.position.y * FT);
      S.air -= dt * 0.055 * (1 + 12 * (depthFt / 390)) * (isMoving ? 1.3 : 1);
      if (S.air <= 0) { S.air = 0; S.over = true; endBanner('Out of air. The line hauls you up, and the town keeps its ciphers — this time. You found ' + S.got + ' of 8.'); }
    }
    hudT += dt; if (hudT > 0.12) { hudT = 0; hud(); }

    // Ciphers: bob, spin, collect on approach
    for (const c of ciphers) {
      if (c.userData.taken) continue;
      c.position.y = c.userData.baseY + Math.sin(t * 1.4 + c.position.x) * 0.25;
      c.rotation.y += dt * 1.2;
      if (camera.position.distanceTo(c.position) < 3.4) {
        c.userData.taken = true; c.visible = false; S.got++;
        say3('Cipher of ' + c.userData.name + ' — ' + S.got + ' of 8.', 'good'); hud();
        if (S.got === 8) say3('8 of 8 ciphers! Now the Golden Sauce — deep in the DRY cave, past the squeeze. It is the way home.', 'good');
      }
    }
    if (!spareUsed && camera.position.distanceTo(spare.position) < 3) { spareUsed = true; spare.visible = false; S.air = Math.min(100, S.air + 25); say3('Spare tank at the depot: +25% air.', 'good'); }
    // MONSTERS: they hunt only in the dry. In the water they will not follow.
    S.screamT -= dt;
    for (const mo of monsters) {
      mo.cool -= dt;
      const mp = mo.m.position, dx = camera.position.x - mp.x, dz = camera.position.z - mp.z;
      const dist = Math.hypot(dx, dz);
      if (S.dry && !S.over && dist < 46) {
        mp.x += (dx / (dist || 1)) * mo.speed * dt; mp.z += (dz / (dist || 1)) * mo.speed * dt;
        mp.z = Math.max(103, Math.min(127.5, mp.z)); mp.x = Math.max(-7.5, Math.min(7.5, mp.x));
        mo.m.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
        mo.m.position.y = -120 + Math.abs(Math.sin(t * 6 + mo.z)) * 0.12;
        if (S.screamT <= 0) { S.screamT = 7 + Math.random() * 4; say3('🗣 "WHEN I GET YOU, I\'M GONNA EAT YOU!"', 'bad'); scream(); }
        if (dist < 1.9 && mo.cool <= 0) {
          mo.cool = 1.4; S.health -= mo.bite; biteFlash();
          camera.position.x -= (dx / (dist || 1)) * 2.2; camera.position.z -= (dz / (dist || 1)) * 2.2;
          if (mo.big) { S.bigBites++; if (S.bigBites >= 2 && S.legTimer <= 0) { S.legTimer = 20; say3('THE OOVERMOB BIT YOUR LEG OFF! It will grow back — 20 seconds. Limp!', 'bad'); } else say3('The Oovermob bit you! −' + mo.bite + ' health.', 'bad'); }
          else say3('Bitten! −' + mo.bite + ' health. Run!', 'bad');
          const hpEl = $('hp3'); if (hpEl) hpEl.textContent = Math.max(0, Math.round(S.health));
          if (S.health <= 0 && !S.over) { S.over = true; endBanner('Eaten. The monsters keep the cave, the ciphers, and the sauce. You found ' + S.got + ' of 8 ciphers.'); }
        }
      }
    }
    // THE GOLDEN SAUCE: on the pedestal at the back of the dry cave.
    if (!S.sauce && camera.position.distanceTo(new THREE.Vector3(0, -118.6, 126)) < 2.6) {
      S.sauce = true; sauce.visible = false;
      say3('🧂 You found the GOLDEN SAUCE! Now — 8 ciphers and the sauce, back through the mud, up the line. That\'s the way home.', 'good');
    }
    if (!S.over && S.got === 8 && !S.sauce && camera.position.y > -4 && !S.sauceWarned) { S.sauceWarned = true; say3('The gate stays shut — you need the Golden Sauce from the dry cave to get home.', 'bad'); }
    if (!S.over && S.got === 8 && S.sauce && camera.position.y > -4) { S.over = true; S.won = true; endBanner('☀️ You surface with all 8 golden ciphers AND the Golden Sauce — air left: ' + Math.round(S.air) + '%, health: ' + Math.max(0, Math.round(S.health)) + '%. The sauce was the way home all along.'); }

    // Creatures move
    for (const f of fishes) { const a = t * f.s + f.p; f.m.position.set(f.c[0] + Math.cos(a) * f.r, f.c[1] + Math.sin(t * 0.7 + f.p) * 0.7, f.c[2] + Math.sin(a) * f.r); f.m.rotation.y = -a; }
    cat.position.set(-14 + Math.sin(t * 0.22) * 6, -116.5, 21 + Math.cos(t * 0.22) * 3); cat.rotation.y = Math.cos(t * 0.22) > 0 ? 0 : Math.PI;
    sal.rotation.y = Math.sin(t * 0.5) * 0.15;
    snow.rotation.y = t * 0.004;
    buoy.position.y = 1 + Math.sin(t * 0.9) * 0.2;
    renderer.render(scene, camera);
  }
  hud(); tick();
}
