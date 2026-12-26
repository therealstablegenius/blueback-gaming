/* THE THINGS WE KEEP - Stage 1: the Boa Room in true 3D (Three.js, repo pool).
   Repo systems used: three.module.js, ales-models person()/sit(), truth-ave-humans
   animateHuman() (Truth Ave / Black Salt human kit), walk-kit LOW phone flag.
   Room: Big Mama's back room + kitchen, Prospect Ave & 31st St, Kansas City
   (KC3D trace - LOCATIONS.md). In the room: Big Mama, dead in her chair and
   bearing what the boa did - coil still on her, constriction crush bands, the
   bitten wrist, her face half taken where the feeding had begun (BOA_ROOM_STATE
   in boa-room.js carries this per-tale room state); blood pooled, spattered on
   walls/floor/furniture; the boa alive and remembering; Chestnut, whom the
   player walks to whoever he taps; ledger, closet, heat lamp, kitchen.
   Entry is a flashlight reveal: the light finds her FACE first, then the room.
   Cerebral layer (boa-room.js events): last-minutes replay ghost, boa-view
   flash, multiplying shed skins, a Chestnut-shaped skin, blood spurt + crunch
   on the replay strike (boa-audio.js). */
import * as THREE from './three.module.js';
import { person, sit } from './ales-models.js';
import { animateHuman } from './truth-ave-humans.js';
import { LOW } from './walk-kit.js';

const std = (c, r = 0.85, more = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...more });
const bas = (c, more = {}) => new THREE.MeshBasicMaterial({ color: c, ...more });
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.max(8, n - 4));
function put(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }
const ANCHORS = { bigmama: [0.9, -0.5], boa: [1.6, -1.8], ledger: [2.4, -2.1], lamp: [1.8, -1.9], kitchen: [-2.5, -1.6], chestnut: [-0.7, 0.9] };
const BLOOD = std(0x4d0603, 0.25, { metalness: 0.1 });
const BLOOD_DARK = std(0x2e0302, 0.4);

let R = null;
function build(canvas, onTap) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.25 : 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050403);
  scene.fog = new THREE.FogExp2(0x050403, 0.035);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 60);
  const S = { renderer, scene, camera, canvas, t: 0, active: false, raf: 0, last: 0,
    yaw: 0.22, pitch: 0.33, dist: 5.9, boaAdvance: 0, cerebral: 0, replay: 0, boaView: 0,
    reveal: 0, spurt: 0, walkTo: null, walkSpeed: 0, hit: {}, onTap };

  const amb = new THREE.AmbientLight(0x2a2018, 0.25); scene.add(amb); S.amb = amb;
  S.lampLight = new THREE.PointLight(0xff9a3c, 22, 9, 1.6); S.lampLight.position.set(2.0, 1.5, -2.5); scene.add(S.lampLight);
  S.kitchenLight = new THREE.PointLight(0xffd9a0, 7, 9, 1.8); S.kitchenLight.position.set(-2.4, 2.5, -1); scene.add(S.kitchenLight);
  S.coldLight = new THREE.PointLight(0x5a76a8, 0, 13, 1.6); S.coldLight.position.set(0, 2.2, 2.5); scene.add(S.coldLight);
  S.flash = new THREE.SpotLight(0xfff2d8, 60, 20, 0.32, 0.5, 1.2); scene.add(S.flash); scene.add(S.flash.target);

  const room = new THREE.Group(); scene.add(room);
  const floorM = std(0x3d2a1a, 0.95), wallM = std(0x584a38, 0.97), darkM = std(0x241a12, 0.95);
  put(room, new THREE.PlaneGeometry(8.4, 6.4), floorM, 0, 0, 0, -Math.PI / 2);
  put(room, box(8.4, 3.3, 0.15), wallM, 0, 1.65, -3.2);
  put(room, box(0.15, 3.3, 6.4), wallM, -4.2, 1.65, 0);
  put(room, box(0.15, 3.3, 6.4), wallM, 4.2, 1.65, 0);
  put(room, box(8.4, 0.15, 6.4), darkM, 0, 3.3, 0);
  put(room, box(1.1, 1.4, 0.06), bas(0x1c2a44), -4.12, 1.9, 1.4, 0, Math.PI / 2);
  // kitchen counter, stove, her pot
  put(room, box(2.6, 0.95, 0.8), std(0x4c3a28), -3.4, 0.48, -2.2);
  put(room, box(2.7, 0.06, 0.9), std(0x6a5638), -3.4, 0.99, -2.2);
  put(room, new THREE.CylinderGeometry(0.34, 0.3, 0.34, 18), std(0x777d84, 0.35, { metalness: 0.7 }), -3.5, 1.19, -2.2);
  put(room, new THREE.CylinderGeometry(0.35, 0.35, 0.03, 18), std(0x5a5e63, 0.4, { metalness: 0.7 }), -3.5, 1.38, -2.2);
  const photoCols = [0xcbb98f, 0x9a8a70, 0x8a2f2a, 0xb0a58c, 0x7a6a52];
  S.photos = photoCols.map((c, i) => put(room, new THREE.PlaneGeometry(0.34, 0.44), bas(c), -4.11, 1.7, -2.9 + i * 0.5, 0, Math.PI / 2));
  // table + second chair, family suppers were here
  put(room, box(1.7, 0.07, 1.0), std(0x4d3522), -1.5, 0.78, -0.9);
  for (const dx of [-0.75, 0.75]) for (const dz of [-0.4, 0.4]) put(room, box(0.07, 0.78, 0.07), std(0x3a2818), -1.5 + dx, 0.39, -0.9 + dz);
  // the closet she built (right back): frame, cedar floor, heat lamp, water bowl
  put(room, box(1.9, 2.6, 0.12), std(0x3a2a1c), 2.0, 1.3, -3.05);
  put(room, box(1.7, 0.08, 1.1), std(0x8a6a42), 2.0, 0.05, -2.55);
  put(room, ball(0.09, 10), bas(0xffc37a), 2.0, 1.62, -2.75);
  put(room, new THREE.CylinderGeometry(0.3, 0.24, 0.16, 14), std(0x5d646b, 0.5, { metalness: 0.5 }), 1.35, 0.13, -2.5);
  // ledger on the closet door: a pale book, open
  const ledger = new THREE.Group(); ledger.position.set(2.62, 1.35, -2.95); room.add(ledger);
  put(ledger, box(0.42, 0.55, 0.05), std(0xc9bfa4, 0.9), 0, 0, 0);
  put(ledger, box(0.38, 0.5, 0.02), bas(0xe6dcc2), 0, 0, 0.04);
  S.hit.ledger = ledger;
  // the shed skin on the door - translucent, perfect, hanging
  const skinM = new THREE.MeshStandardMaterial({ color: 0xd8cbb2, roughness: 0.4, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  S.doorSkin = put(room, new THREE.PlaneGeometry(0.34, 1.9, 1, 6), skinM, 1.25, 1.25, -3.1);
  S.extraSkins = new THREE.Group(); S.extraSkins.visible = false; room.add(S.extraSkins);
  put(S.extraSkins, new THREE.PlaneGeometry(0.3, 1.6), skinM, -1.4, 1.5, -3.08);
  put(S.extraSkins, new THREE.PlaneGeometry(0.26, 1.2), skinM, 0.2, 1.7, -3.08);
  put(S.extraSkins, new THREE.PlaneGeometry(0.3, 1.7), skinM, -3.4, 1.4, -3.08);

  /* ---------- Big Mama: dead in her chair, bearing what the boa did ---------- */
  const chair = new THREE.Group(); chair.position.set(1.15, 0, -1.15); chair.rotation.y = -0.5; room.add(chair);
  put(chair, box(0.95, 0.09, 0.9), std(0x4d3522), 0, 0.48, 0);
  put(chair, box(0.95, 1.05, 0.09), std(0x4d3522), 0, 1.0, -0.42);
  for (const dx of [-0.42, 0.42]) for (const dz of [-0.38, 0.38]) put(chair, box(0.08, 0.48, 0.08), std(0x3a2818), dx, 0.24, dz);
  const mama = sit(person('june', { height: 1.66, build: 'sturdy', skin: 0x6e4530, top: 0x4a2a3a, jacket: 0x4a2a3a, legs: 0x2c2620, hair: 0x14100e }));
  mama.position.set(1.15, 0.52, -1.15); mama.rotation.y = -0.5; room.add(mama); S.mama = mama;
  if (mama.userData.rig) { mama.userData.rig.neck.rotation.x = 0.55; mama.userData.rig.head.rotation.x = 0.5; mama.userData.rig.head.rotation.z = 0.35; }
  // the coil still on her: boa body wrapped at her torso, and crush bands beneath it
  const boaM = std(0x2c3717, 0.6), boaM2 = std(0x37451f, 0.55);
  const coilOnHer = new THREE.Group(); coilOnHer.position.set(1.15, 0, -1.15); coilOnHer.rotation.y = -0.5; room.add(coilOnHer);
  for (let i = 0; i < 3; i++) { const t = put(coilOnHer, new THREE.TorusGeometry(0.34 - i * 0.02, 0.075, 10, 22), i % 2 ? boaM : boaM2, 0, 1.02 + i * 0.13, 0.05, Math.PI / 2 + 0.12); t.scale.set(1, 1, 0.82); }
  put(coilOnHer, new THREE.TorusGeometry(0.3, 0.028, 8, 20), std(0x38182a, 0.7), 0, 0.92, 0.05, Math.PI / 2); // constriction bruise band, ribs under it
  // her face, half taken: dark feeding damage over one side of the head, jaws of the boa at her
  const headAnchor = new THREE.Group(); headAnchor.position.set(1.02, 1.62, -1.28); room.add(headAnchor);
  const halfFace = put(headAnchor, ball(0.145, 12), BLOOD_DARK, 0.045, 0.01, 0.03); halfFace.scale.set(0.72, 1.0, 0.95);
  put(headAnchor, ball(0.05, 8), BLOOD, 0.1, -0.09, 0.05);
  put(headAnchor, ball(0.035, 8), BLOOD, -0.02, -0.13, 0.07);
  // the bitten wrist: the strike that started it, dark and torn at her right hand
  put(room, ball(0.055, 8), BLOOD_DARK, 0.78, 0.98, -0.78);
  put(room, ball(0.03, 8), BLOOD, 0.74, 0.94, -0.74);
  // blood: pooled under the chair, spattered on the back wall, tracked across the floor, on the table edge
  const pool = put(room, new THREE.CircleGeometry(0.85, 22), BLOOD, 1.2, 0.012, -0.95, -Math.PI / 2); pool.scale.set(1.25, 0.8, 1);
  put(room, new THREE.CircleGeometry(0.4, 18), BLOOD_DARK, 1.75, 0.014, -0.5, -Math.PI / 2);
  S.spatter = [];
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 26; i++) { const s = put(room, new THREE.CircleGeometry(0.02 + rnd() * 0.05, 7), i % 3 ? BLOOD : BLOOD_DARK, 0.3 + rnd() * 2.4, 0.5 + rnd() * 2.0, -3.11); S.spatter.push(s); }
  for (let i = 0; i < 12; i++) put(room, new THREE.CircleGeometry(0.02 + rnd() * 0.045, 7), BLOOD_DARK, -0.4 + rnd() * 2.6, 0.013, -0.6 + rnd() * 1.6, -Math.PI / 2);
  put(room, box(0.5, 0.02, 0.16), BLOOD, -0.95, 0.83, -0.55, 0, 0.4);
  S.hit.bigmama = mama; S.hit.lamp = coilOnHer;

  /* ---------- the boa: alive, animated, remembering ---------- */
  const boa = new THREE.Group(); boa.position.set(2.0, 0, -2.45); room.add(boa); S.boa = boa;
  for (let i = 0; i < 3; i++) { const t = put(boa, new THREE.TorusGeometry(0.52 - i * 0.1, 0.11, 12, 26), i % 2 ? boaM2 : boaM, 0, 0.12 + i * 0.17, 0, Math.PI / 2); t.scale.set(1, 1, 0.8); }
  // the length that left the coil and found her: a body run from closet to chair
  const runCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(1.9, 0.1, -2.4), new THREE.Vector3(1.55, 0.09, -1.9), new THREE.Vector3(1.3, 0.1, -1.5), new THREE.Vector3(1.18, 0.35, -1.25)]);
  put(room, new THREE.TubeGeometry(runCurve, 20, 0.085, 8), boaM, 0, 0, 0);
  S.neck = new THREE.Group(); S.neck.position.set(0, 0.42, 0); boa.add(S.neck);
  S.neckSegs = [];
  for (let i = 0; i < 5; i++) { const s = put(S.neck, ball(0.105 - i * 0.008, 10), i % 2 ? boaM : boaM2, 0, i * 0.13, -i * 0.05); S.neckSegs.push(s); }
  S.boaHead = new THREE.Group(); S.boaHead.position.set(0, 0.68, -0.28); S.neck.add(S.boaHead);
  const skull = put(S.boaHead, ball(0.115, 12), boaM2, 0, 0, 0); skull.scale.set(0.85, 0.62, 1.35);
  put(S.boaHead, ball(0.028, 8), bas(0xd8c24a), -0.055, 0.045, -0.06);
  put(S.boaHead, ball(0.028, 8), bas(0xd8c24a), 0.055, 0.045, -0.06);
  S.tongue = put(S.boaHead, box(0.016, 0.006, 0.16), bas(0x8a1622), 0, -0.01, -0.2);
  S.hit.boa = boa;

  /* ---------- Chestnut: the player walks him ---------- */
  const chestnut = person('marcus', { height: 1.8, build: 'sturdy', skin: 0x8a5a3e, top: 0x2e3a2e, jacket: 0x2e3a2e, legs: 0x26292e, hair: 0x17110d });
  chestnut.position.set(-1.7, 0, -0.6); chestnut.rotation.y = -0.4; room.add(chestnut); S.chestnut = chestnut;
  const mop = new THREE.Group(); mop.position.set(0.34, 0, 0.15); chestnut.add(mop);
  put(mop, new THREE.CylinderGeometry(0.022, 0.022, 1.35, 8), std(0x8a6a42), 0, 0.75, 0, 0, 0, 0.15);
  put(mop, box(0.16, 0.3, 0.1), std(0xb8b0a0, 0.95), 0.1, 0.12, 0);
  S.hit.chestnut = chestnut;
  // his bucket, left where the player leaves it
  put(room, new THREE.CylinderGeometry(0.19, 0.15, 0.3, 14, 1, true), std(0x707880, 0.4, { metalness: 0.6 }), -1.15, 0.15, 0.85);

  /* ---------- cerebral: her ghost, and the skin that is shaped like him ---------- */
  const ghostM = new THREE.MeshStandardMaterial({ color: 0xcfd8e8, roughness: 1, transparent: true, opacity: 0 });
  S.ghost = person('june', { height: 1.66, build: 'sturdy', skin: 0x9aa4b8, top: 0x5a6474, jacket: 0x5a6474, legs: 0x3a4048, hair: 0x8a8f98 });
  S.ghost.traverse(o => { if (o.isMesh) { o.material = ghostM; } });
  S.ghost.position.set(1.7, 0, -2.2); S.ghost.rotation.y = 2.6; S.ghost.visible = false; room.add(S.ghost);
  put(S.ghost, new THREE.CylinderGeometry(0.16, 0.16, 0.03, 14), ghostM, 0.3, 0.95, -0.25); // the saucer, the offering
  S.ghostM = ghostM;
  const skinGhostM = new THREE.MeshStandardMaterial({ color: 0xd8cbb2, roughness: 0.5, transparent: true, opacity: 0 });
  S.chestnutSkin = person('marcus', { height: 1.8, build: 'sturdy', skin: 0xd8cbb2, top: 0xd8cbb2, jacket: 0xd8cbb2, legs: 0xd8cbb2, hair: 0xd8cbb2 });
  S.chestnutSkin.traverse(o => { if (o.isMesh) o.material = skinGhostM; });
  S.chestnutSkin.position.set(-3.6, 0, 1.35); S.chestnutSkin.rotation.y = 1.2; S.chestnutSkin.visible = false; room.add(S.chestnutSkin);
  S.skinGhostM = skinGhostM;
  // blood spurt particles for the replay strike
  const pGeo = new THREE.BufferGeometry(); const pCount = 90; const pPos = new Float32Array(pCount * 3);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  S.spurtPts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x7d0a06, size: 0.045, transparent: true, opacity: 0 }));
  S.spurtPts.position.set(1.35, 1.3, -1.9); room.add(S.spurtPts); S.pPos = pPos; S.pCount = pCount;
  S.hit.kitchen = room;

  /* ---------- interaction: drag orbits, a tap picks who you tapped ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, far: 0 }; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; S.yaw -= dx * 0.005; S.pitch = Math.max(0.08, Math.min(0.9, S.pitch + dy * 0.003)); });
  canvas.addEventListener('pointerup', e => { const wasTap = drag && drag.far < 8; drag = null; if (!wasTap || !S.active) return;
    const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const pools = [['bigmama', S.hit.bigmama], ['boa', S.hit.boa], ['ledger', S.hit.ledger], ['chestnut', S.hit.chestnut]];
    for (const [id, obj] of pools) { if (obj && ray.intersectObject(obj, true).length) { S.onTap(id); return; } }
    if (e.clientX - r.left < r.width * 0.45) S.onTap('kitchen'); else S.onTap('lamp'); });

  function resize() { const w = canvas.clientWidth || 360, h = canvas.clientHeight || 300; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', () => { if (S.active) resize(); });

  const clock = new THREE.Clock();
  function frame() {
    if (!S.active) return; S.raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta()); S.t += dt; const t = S.t;
    /* entry reveal: the flashlight finds her face first, then the room */
    if (S.reveal < 1) { S.reveal = Math.min(1, S.reveal + dt / 4.2); }
    const rv = S.reveal;
    S.amb.intensity = 0.25 + rv * 0.95;
    S.flash.intensity = 60 * (1 - rv * 0.75);
    S.flash.position.copy(camera.position);
    const facePos = new THREE.Vector3(1.02, 1.62, -1.28), roomPos = new THREE.Vector3(0, 1.0, -0.6);
    S.flash.target.position.copy(facePos.lerp(roomPos, rv));
    /* camera: slow orbit around the room, or the boa's eyes when it shows him */
    if (S.boaView > 0) { S.boaView = Math.max(0, S.boaView - dt);
      const hp = new THREE.Vector3(); S.boaHead.getWorldPosition(hp);
      camera.position.lerp(new THREE.Vector3(hp.x, hp.y + 0.05, hp.z + 0.15), 0.12);
      camera.lookAt(S.chestnut.position.x, 1.35, S.chestnut.position.z);
    } else {
      const cx = 0.3, cz = -0.6;
      camera.position.set(cx + Math.sin(S.yaw) * S.dist * 0.82, 1.1 + S.pitch * 3.4, cz + Math.cos(S.yaw) * S.dist * 0.82);
      camera.lookAt(0.3, 1.0, -0.7);
    }
    /* the boa breathes, sways, tastes the air; it comes closer when he flinches */
    const adv = S.boaAdvance;
    S.boa.position.z = -2.45 + adv * 0.42; S.boa.position.x = 2.0 - adv * 0.28;
    S.neck.rotation.x = Math.sin(t * 0.7) * 0.08 - adv * 0.05;
    S.neck.rotation.y = Math.sin(t * 0.45) * 0.22;
    S.neckSegs.forEach((s, i) => { s.position.x = Math.sin(t * 1.1 + i * 0.7) * 0.03 * (i + 1) * 0.4; });
    S.boaHead.rotation.y = Math.sin(t * 0.45 + 0.4) * 0.3;
    S.tongue.scale.z = (Math.sin(t * 2.6) > 0.55) ? 1.5 : 0.25;
    S.boa.scale.y = 1 + Math.sin(t * 0.9) * 0.015;
    /* her body does not move. that is the point of her. the lamp does, a little */
    S.lampLight.intensity = 22 + Math.sin(t * 7.3) * 1.4 + (S.cerebral >= 2 ? Math.sin(t * 23) * 2.2 : 0);
    S.doorSkin.rotation.z = Math.sin(t * 0.8) * 0.03;
    if (S.extraSkins.visible) S.extraSkins.children.forEach((s, i) => { s.rotation.z = Math.sin(t * 0.7 + i * 2) * 0.05; });
    /* Chestnut walks to whoever he was sent to, then stands in it */
    let speed = 0;
    if (S.walkTo) { const dx = S.walkTo[0] - S.chestnut.position.x, dz = S.walkTo[1] - S.chestnut.position.z, d = Math.hypot(dx, dz);
      if (d < 0.12) { S.walkTo = null; } else { speed = 1.6; const step = Math.min(d, speed * dt); S.chestnut.position.x += dx / d * step; S.chestnut.position.z += dz / d * step; S.chestnut.rotation.y = Math.atan2(dx, dz); } }
    if (S.chestnut.userData.humanReady) S.chestnut.userData.humanReady.then(() => {}).catch(() => {});
    try { animateHuman(S.chestnut, dt, speed, S.cerebral * 0.25); } catch (e) { /* human kit still loading */ }
    /* cerebral: her last minutes, replayed in real time in his head */
    if (S.replay > 0) { S.replay = Math.max(0, S.replay - dt); const k = 1 - S.replay / 9; // 9-second replay
      S.ghost.visible = true; S.ghostM.opacity = Math.sin(Math.min(1, k) * Math.PI) * 0.55;
      /* she does not go gentle: closet -> backs away -> fights for the door -> the strike -> the chair.
         Waypoints of a woman trying to live; the boa's patience is the wall she runs out of road against. */
      { const gp = [[1.7,-2.2],[1.15,-1.85],[0.1,-1.35],[-0.85,-0.85],[-0.95,-0.8],[0.2,-1.0],[1.05,-1.2]];
        const seg = Math.min(gp.length - 2, Math.floor(k * (gp.length - 1))), fr = k * (gp.length - 1) - seg;
        S.ghost.position.x = gp[seg][0] + (gp[seg+1][0] - gp[seg][0]) * fr;
        S.ghost.position.z = gp[seg][1] + (gp[seg+1][1] - gp[seg][1]) * fr;
        S.ghost.rotation.y = 2.6 - k * 1.5;
        const fall = Math.max(0, (k - 0.55) / 0.45); S.ghost.position.y = -fall * 0.34; S.ghost.rotation.x = fall * 0.55; }
      if (k > 0.42 && k < 0.5 && !S.struck) { S.struck = true; S.spurt = 1; if (window.TWK_AUDIO) { window.TWK_AUDIO.crunch(1); window.TWK_AUDIO.spurt(); } }
      if (k >= 0.5 && S.struck && !S.crunched2) { S.crunched2 = true; if (window.TWK_AUDIO) window.TWK_AUDIO.crunch(0.8); }
      if (S.replay === 0) { S.ghost.visible = false; S.struck = false; S.crunched2 = false; }
    }
    /* blood spurt particles, replay strike only */
    if (S.spurt > 0) { S.spurt = Math.max(0, S.spurt - dt * 0.8);
      const pos = S.spurtPts.geometry.attributes.position;
      for (let i = 0; i < S.pCount; i++) { const a = (i / S.pCount) * Math.PI * 2, v = (1 - S.spurt) * (0.5 + (i % 7) / 9);
        pos.setXYZ(i, Math.cos(a) * v * 0.7, (1 - S.spurt) * 0.5 - Math.sin(a) * v * 0.3, Math.sin(a) * v * 0.5 - (1 - S.spurt) * 0.4); }
      pos.needsUpdate = true; S.spurtPts.material.opacity = S.spurt * 0.9;
    } else if (S.spurtPts.material.opacity !== 0) S.spurtPts.material.opacity = 0;
    /* cerebral stages show on the walls and in his peripheral vision */
    S.extraSkins.visible = S.cerebral >= 1;
    S.chestnutSkin.visible = S.cerebral >= 2;
    if (S.chestnutSkin.visible) { S.skinGhostM.opacity = 0.14 + Math.sin(t * 0.6) * 0.05; S.chestnutSkin.rotation.y = 1.2 + Math.sin(t * 0.23) * 0.14; }
    S.coldLight.intensity = S.cerebral >= 3 ? 5 + Math.sin(t * 1.3) * 1.5 : 0;
    S.kitchenLight.intensity = 7 + (S.cerebral >= 2 ? Math.max(0, Math.sin(t * 31)) * -4 : 0);
    renderer.render(scene, camera);
  }
  S.start = () => { if (S.active) return; S.active = true; resize(); clock.start(); frame(); };
  S.stop = () => { S.active = false; cancelAnimationFrame(S.raf); };
  S.apply = (detail) => { const st = detail.state || {};
    if (typeof st.boaAdvance === 'number') S.boaAdvance = st.boaAdvance;
    if (typeof st.cerebral === 'number') S.cerebral = st.cerebral;
    for (const ev of (detail.events || [])) {
      if (ev === 'replay-start') { S.replay = 9; S.struck = false; S.crunched2 = false; }
      if (ev === 'boa-view') S.boaView = 3.6;
      if (ev === 'boa-advance' && window.TWK_AUDIO) window.TWK_AUDIO.rustle();
    }
    if (detail.walkTo && ANCHORS[detail.walkTo]) { const a = ANCHORS[detail.walkTo];
      S.walkTo = [a[0] + (a[0] > 0 ? -0.85 : 0.85), a[1] + 0.85]; }
  };
  return S;
}

window.TWK_BOA3D = {
  start(canvas, onTap) { if (!R) { try { R = build(canvas, onTap); } catch (e) { return null; } } R.onTap = onTap; R.start(); return R; },
  stop() { if (R) R.stop(); },
  apply(detail) { if (R) R.apply(detail || {}); },
  ready() { return !!R; }
};
