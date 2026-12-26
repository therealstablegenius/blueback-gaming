// IN THE MARGIN — the Mandingo Range Expedition (Mountains 1–3).
// Game wiring around Howard's supplied simulation stack (all integrated as
// source text, NOT run-tested — pending his run approval; see BUILD-REPORT.md):
//   range-sim.js       terrain kernel + slope/altitude shader + sector physics
//   range-ecosystem.js 10 instanced feature systems + colliders/depenetration
//   range-traversal.js grapple (75 m), piton wall-climb, ledge mantle
//   range-audio.js     synthesized WebAudio foley (wind/waterfall/rope/steps)
//   range-rappel.js    belay rappel (G anchor, S feed, W jumar, Shift brake)
//   range-beacons.js   summit light-pillars + compass HUD; capture = summit
//   range-paraglider.js FLY mode (V) — polar sink, ridge lift, thermals, vario
//   range-wildlife.js  Crowned Eagles + Klipspringers
//   range-weather.js   diurnal cycle, sky dome (owns the background), storms
// Original game code here: scene assembly, input (keyboard/touch/drag-look),
// the paranormal layer (apparitions, whispers), HUD, Ledger stamp on capture.
import * as THREE from "./three.module.js";
import {
  MandingoTerrainField, createMandingoTerrainMaterial,
  createRangePlayer, stepRangePhysics, warpToSector,
} from "./range-sim.js";
import { MandingoEcosystem } from "./range-ecosystem.js";
import { MandingoVerticalTraversal } from "./range-traversal.js";
import { MandingoAudioEngine } from "./range-audio.js";
import { MandingoRappelController } from "./range-rappel.js";
import { MandingoSummitBeacons } from "./range-beacons.js";
import { MandingoParaglider } from "./range-paraglider.js";
import { MandingoWildlifeSystem } from "./range-wildlife.js";
import { MandingoWeatherCycle } from "./range-weather.js";
import { MandingoPlayerSkills } from "./range-skills.js";
import { MandingoJungleSerpents } from "./range-serpents.js";
import { MandingoExpandedWatershedAndFauna } from "./range-watershed.js";
import { createMinimap } from "./minimap.js";
import { TimeTrial, loadRecords, formatTime } from "./timetrial.js";
import { loadSave, storeSave, markClimbed } from "./save.js";
import { MandingoFreewayNetwork, MANSION, FREEWAY_NAME } from "./roads.js";
import { JeepController } from "./vehicles.js";
import { FreewayTraffic } from "./traffic.js";
import { FreewayRun, loadFreewayRecords } from "./freewayrun.js";
import { MandingoSkillsPlus } from "./skills-plus.js";
import { MandingoQueen } from "./queen.js";
import { Minds } from "./minds.js";
import { begin } from "./margin-side.js";

const SECTOR_NAMES = { 1: "MT TRUTH", 2: "MT PROSPECT", 3: "MT INDEPENDENCE" };
const PEAK_NO = { FOUTA: 1, NIMBA: 2, LOMA: 3 };

export function startExpedition({ audio, startSector = 1, onExit, onSummit, side = null }) {
  const canvas = document.getElementById("gl");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  // Background is owned by the weather module's sky dome (Howard's wiring
  // note: the dome wins). scene.background stays null so nothing fights it.
  scene.background = null;
  const camera = new THREE.PerspectiveCamera(72, 1, 0.5, 4500);

  const field = new MandingoTerrainField(2026);
  const geo = new THREE.PlaneGeometry(field.width, field.depth, field.segmentsX, field.segmentsZ);
  geo.rotateX(-Math.PI / 2);
  field.bake();
  const posAttr = geo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    posAttr.setY(i, field.sample(posAttr.getX(i), posAttr.getZ(i)));
  }
  geo.computeVertexNormals();
  const terrainMat = createMandingoTerrainMaterial();
  field.mat = terrainMat; // the serpents and the water read the sun from here
  scene.add(new THREE.Mesh(geo, terrainMat));

  // Lights for the standard-material systems (ecosystem, wildlife, rigs)
  const ambient = new THREE.AmbientLight(0x8899bb, 0.55); scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffe0b0, 1.4);
  sun.position.set(300, 400, -260);
  scene.add(sun);

  // Everything below may listen for keys. Remember what, so leaving the mountain takes it all away again.
  const bound = [], listen = window.addEventListener;
  window.addEventListener = (...a) => { bound.push(a); listen.apply(window, a); };

  // ---- Howard's supplied stack, in his wiring order ----
  const ecosystem = new MandingoEcosystem(scene, field);
  const serpents = new MandingoJungleSerpents(scene, field, null); // module stores an audio ref but never calls it
  const watershed = new MandingoExpandedWatershedAndFauna(scene, field);
  const traversal = new MandingoVerticalTraversal(scene, camera, field, ecosystem);
  const mandingoAudio = new MandingoAudioEngine();
  mandingoAudio.init(); // expedition starts from a user click on the mission board
  traversal.audioEngine = mandingoAudio; // piton-strike call inside togglePitonClimb
  const beaconsModule = new MandingoSummitBeacons(scene, field, mandingoAudio);
  const weather = new MandingoWeatherCycle(scene, terrainMat, mandingoAudio);
  const wildlife = new MandingoWildlifeSystem(scene, field);
  const paraglider = new MandingoParaglider(scene, camera, field, mandingoAudio);
  const skills = new MandingoPlayerSkills(scene, field, mandingoAudio);

  const stamped = new Set(loadSave().climbed);
  const thisRun = new Set(); // every climb starts with the beacons dark; the Ledger keeps its stamps

  // Weather particles (kit design: dust/mist volume around the player)
  const pCount = 4000;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount * 3; i += 3) {
    pPos[i] = (Math.random() - 0.5) * 400;
    pPos[i + 1] = Math.random() * 140;
    pPos[i + 2] = (Math.random() - 0.5) * 400;
  }
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: 0xffe4c4, size: 0.7, transparent: true, opacity: 0.45,
  }));
  scene.add(particles);

  // Apparitions — dark silhouettes that watch from the mist (paranormal layer)
  const apparitions = [];
  {
    const c = document.createElement("canvas"); c.width = 64; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(8,8,14,0.92)";
    g.beginPath(); g.arc(32, 22, 11, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(32, 30); g.quadraticCurveTo(14, 70, 18, 126); g.lineTo(46, 126); g.quadraticCurveTo(50, 70, 32, 30); g.fill();
    const tex = new THREE.CanvasTexture(c);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }));
      sp.scale.set(7, 14, 1); sp.visible = false;
      scene.add(sp);
      apparitions.push({ sp, t: -1, dur: 6 + Math.random() * 5, next: 14 + Math.random() * 26 });
    }
  }

  const player = createRangePlayer(field, -1500);
  if (startSector !== 1) warpToSector(player, field, startSector);

  const rappel = new MandingoRappelController(scene, field, mandingoAudio);
  rappel.bindPlayer(player, traversal);
  paraglider.bindPlayer(player, traversal, rappel);
  skills.bindSystems(player, camera, traversal, rappel, paraglider, beaconsModule);

  // ---- Roads & vehicles (game code, Howard's 2026-12-23 directives) ----
  // The Mandingo Freeway: a 500-mile figure-8 through the mountains, every
  // village on an exit. Fleet vehicles pulled from Howard's I-70 Run build.
  const roads = new MandingoFreewayNetwork(scene, field);
  const skillsPlus = new MandingoSkillsPlus(skills); // RAIDER + BLADE disciplines
  // QUEEN discipline — pulled from Howard's live Infinite Queen (his
  // directive, from the live game): wing glide, roll, soft-walk, golden
  // grapple rings, the Queen Bow [H], and the Guru's Way crown record.
  const queen = new MandingoQueen(skills);
  queen.bindSystems(THREE, scene, camera, field, beaconsModule.peaks);
  {
    const gwBtn = document.getElementById("btn-gurus-way");
    const paintGW = () => {
      if (gwBtn) gwBtn.textContent = queen.gurusWay
        ? `👑 GURU'S WAY: ON (${queen.gw.crowns.length}/3)`
        : "GURU'S WAY: OFF";
    };
    if (gwBtn) gwBtn.addEventListener("click", () => {
      queen.setGurusWay(!queen.gurusWay); paintGW();
      say(queen.gurusWay
        ? "GURU'S WAY — the mountain charges more, and a summit stamped now earns its crown."
        : "Guru's Way off. The mountain breathes easier.", 4000);
    });
    paintGW();
  }
  const jeepSpots = [
    { id: "garage", name: "MANSION GARAGE", x: MANSION.garage.x, z: MANSION.garage.z, heading: 2.6 },
    ...roads.villages.map(v => ({
      id: `jeep-${v.id}`, name: `${v.name} JEEP`,
      x: v.site.x + 7, z: v.site.z + 5,
      heading: Math.atan2(v.interchange.x - v.site.x, v.interchange.z - v.site.z),
    })),
  ];
  const vehicles = new JeepController(scene, field, roads, ecosystem, jeepSpots);
  const traffic = new FreewayTraffic(scene, roads);
  const freewayRun = new FreewayRun(
    roads.loopVillages.map(v => ({ nodeId: `exit-${v.id}`, name: `${v.name} (EXIT ${v.loopOrder})` }))
  );

  const minds = new Minds({ KLIPSPRINGER: wildlife.herd, LEOPARD: watershed.leopards, MANDRILL: watershed.mandrills, BONGO: watershed.bongos, EAGLE: wildlife.eagles }); // each one remembers you
  let steep = 0, steepTold = -99;

  // Read-only predator positions (serpents + watershed fauna) for the BLADE
  // discipline's sense/escape/throw — positions are read, never written.
  function predatorList() {
    const out = [];
    for (const s of serpents.serpents) out.push({ x: s.x, z: s.z, kind: "PYTHON", ref: s });
    for (const h of watershed.hippos) out.push({ x: h.x, z: h.z, kind: "HIPPO", ref: h });
    for (const l of watershed.leopards) out.push({ x: l.x, z: l.z, kind: "LEOPARD", ref: l });
    return out;
  }

  // Spec features (implemented from Howard's unified-build spec — see
  // BUILD-REPORT.md): live topo radar minimap + 3-peak time-trial.
  const minimap = createMinimap(document.getElementById("minimap"), field);
  const trial = new TimeTrial();
  trial.start();
  {
    const recs = loadRecords();
    document.getElementById("ui-records").textContent =
      recs.length ? `BEST ${formatTime(recs[0].total)} · ${recs.length}/5` : "NO RUNS YET";
  }

  // Adapter feeding the foley engine's rope bus (Howard's wiring notes):
  // grappleState from traversal, isRappelling from the rappel controller.
  const audioAdapter = {
    get grappleState() { return traversal.grappleState; },
    get isClimbing() { return traversal.isClimbing; },
    get isRappelling() { return rappel.isRappelling; },
  };

  // ---- input ----
  const keys = {};
  const touch = { x: 0, z: 0, run: false, crouch: false, jump: false };
  /** Keys and thumbs together, so a phone can climb, fly and rappel too. */
  const hands = () => ({ ...keys, KeyW: keys.KeyW || keys.ArrowUp || touch.z > 0.35, KeyS: keys.KeyS || keys.ArrowDown || touch.z < -0.35, KeyA: keys.KeyA || keys.ArrowLeft || touch.x < -0.35, KeyD: keys.KeyD || keys.ArrowRight || touch.x > 0.35, Space: keys.Space || touch.jump, ShiftLeft: keys.ShiftLeft || keys.ShiftRight || touch.run });
  let disposed = false;
  const onKey = (down) => (e) => {
    if (e.ctrlKey || e.metaKey) return;
    if (down && e.repeat) { if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); return; }
    if (/^(Space|Arrow)/.test(e.code)) e.preventDefault();
    keys[e.code] = down;
    if (!down) {
      // Queen Bow: releasing H looses the arrow.
      if (e.code === "KeyH") queen.onDrawRelease(player);
      return;
    }
    // Jeep: J enters/exits. While driving, the traversal family stands down
    // (same pattern as the paraglider branch) — WASD drive the jeep instead.
    if (e.code === "KeyJ") { toggleJeep(); return; }
    if (vehicles.driving) return;
    if (/^Digit[123]$/.test(e.code)) { traversal.releaseGrapple(); traversal.isClimbing = false; rappel.detach(); paraglider.stow(); warpToSector(player, field, +e.code[5]); trial.startedAt = null; say(`Warped to the foot of ${SECTOR_NAMES[e.code[5]]}. This run is off the clock.`); }
    // Traversal-family actions (the modules' own bindings require pointer
    // lock; the game drives them here so they work with drag-look + touch).
    if (e.code === "KeyE") { traversal.fireGrapple(); skillsPlus.onGrappleFire(); }
    if (e.code === "KeyF") { traversal.togglePitonClimb(); skillsPlus.onPitonToggle(traversal.isClimbing); }
    if (e.code === "KeyR") traversal.releaseGrapple(false);
    if (e.code === "KeyH") queen.onDrawStart(); // Queen Bow: hold to draw
    if (e.code === "KeyG") rappel.toggleRappel();
    if (e.code === "KeyV") paraglider.toggleDeploy();
    // Skills active abilities (the module's own bindings require pointer
    // lock; driven here like the other traversal actions). KeyC is the
    // Adrenaline key — bracing lives on Shift-stationary + touch CROUCH.
    if (e.code === "KeyZ") skills.triggerFlare(player, camera);
    if (e.code === "KeyX") skills.triggerThermalPulse(player, paraglider);
    if (e.code === "KeyC") skills.triggerAdrenaline(player);
    // Skills-plus actives: RAIDER relic sense [Q], BLADE escape [B],
    // thrown-blade tracker [N].
    if (e.code === "KeyQ") {
      const hit = skillsPlus.triggerRelicSense(player, () => [
        ...roads.villages.map(v => ({ x: v.site.x, z: v.site.z, label: v.name })),
        ...beaconsModule.peaks.filter(p => !p.captured).map(p => ({ x: p.x, z: p.z, label: p.name })),
        { x: MANSION.stairBase.x, z: MANSION.stairBase.z, label: "PILGRIM STAIR" },
      ]);
      if (hit) say(`RELIC SENSE — ${hit.label}, ${Math.round(hit.d)} m. The ping fades in twelve seconds.`);
      else say("RELIC SENSE — nothing answers. (RAIDER Tier 2 unlocks the sense.)", 2600);
    }
    if (e.code === "KeyB") {
      const hit = skillsPlus.triggerBladeEscape(player, predatorList());
      if (hit) say(`BLADE ESCAPE — clear of the ${hit.kind.toLowerCase()}. The Ledger notes you kept your soul and your footing.`);
    }
    if (e.code === "KeyN") {
      const hit = skillsPlus.triggerThrownBlade(player, predatorList());
      if (hit) say(`THROWN BLADE — the ${hit.kind.toLowerCase()} is marked. Thirty seconds on the radar.`);
    }
  };

  function toggleJeep() {
    if (vehicles.driving) {
      vehicles.exit(player);
      say("On foot. The climb is yours again.");
    } else {
      const j = vehicles.enter(player);
      if (j) say(`${FREEWAY_NAME} — you're driving. WASD to drive, SPACE brake, J to step out. The Freeway Run starts at EXIT 1 · BASSA FOOTHOLD.`, 6000);
      else say("No jeep here. Jeeps wait at the Mansion garage and every village.", 3000);
    }
  }
  const kd = onKey(true), ku = onKey(false);
  window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);

  let dragging = false, lastPX = 0, lastPY = 0;
  const fine = matchMedia("(pointer: fine)").matches, turn = (dx, dy, k) => { player.yaw -= dx * k; player.pitch = THREE.MathUtils.clamp(player.pitch - dy * k, -1.45, 1.45); };
  const pDown = (e) => {
    mandingoAudio.init();
    if (document.pointerLockElement === canvas) { if (vehicles.driving) return; if (e.button === 2) traversal.releaseGrapple(false); else { traversal.fireGrapple(); skillsPlus.onGrappleFire(); } return; }
    if (fine && e.pointerType === "mouse") canvas.requestPointerLock?.()?.catch?.(() => {});
    dragging = true; lastPX = e.clientX; lastPY = e.clientY;
  };
  const pMove = (e) => {
    if (document.pointerLockElement === canvas) return turn(e.movementX, e.movementY, 0.0024);
    if (!dragging) return;
    player.yaw -= (e.clientX - lastPX) * 0.005;
    player.pitch = THREE.MathUtils.clamp(player.pitch - (e.clientY - lastPY) * 0.005, -1.45, 1.45);
    lastPX = e.clientX; lastPY = e.clientY;
  };
  const pUp = () => { dragging = false; };
  canvas.addEventListener("pointerdown", pDown);
  window.addEventListener("pointermove", pMove);
  window.addEventListener("pointerup", pUp);

  const joy = document.getElementById("joystick"), knob = document.getElementById("joy-knob");
  let joyId = null;
  const joyMove = (e) => {
    const r = joy.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
    touch.x = dx; touch.z = -dy;
    knob.style.left = (32 + dx * 30) + "px"; knob.style.top = (32 + dy * 30) + "px";
  };
  joy.addEventListener("pointerdown", (e) => { joyId = e.pointerId; joy.setPointerCapture(joyId); joyMove(e); });
  joy.addEventListener("pointermove", (e) => { if (e.pointerId === joyId) joyMove(e); });
  const joyEnd = () => { joyId = null; touch.x = 0; touch.z = 0; knob.style.left = "32px"; knob.style.top = "32px"; };
  joy.addEventListener("pointerup", joyEnd); joy.addEventListener("pointercancel", joyEnd);

  const bindBtn = (id, prop) => {
    const el = document.getElementById(id);
    const on = (e) => { e.preventDefault(); touch[prop] = true; el.classList.add("on"); };
    const off = () => { touch[prop] = false; el.classList.remove("on"); };
    el.addEventListener("pointerdown", on); el.addEventListener("pointerup", off);
    el.addEventListener("pointerleave", off); el.addEventListener("pointercancel", off);
    return el;
  };
  bindBtn("btn-run", "run"); bindBtn("btn-crouch", "crouch");
  const actBtn = document.getElementById("btn-act");
  actBtn.textContent = "GRAPPLE";
  actBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); traversal.fireGrapple(); });
  const pitonBtn = document.getElementById("btn-anchor");
  pitonBtn.textContent = "PITON";
  pitonBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); traversal.togglePitonClimb(); });
  const driveBtn = document.getElementById("btn-drive");
  driveBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); toggleJeep(); });
  const jumpBtn = document.getElementById("btn-rest"); jumpBtn.textContent = "JUMP"; bindBtn("btn-rest", "jump");
  const flyBtn = document.getElementById("btn-fly"), rapBtn = document.getElementById("btn-rappel"), onFly = (e) => { e.preventDefault(); if (!vehicles.driving) paraglider.toggleDeploy(); }, onRap = (e) => { e.preventDefault(); if (!vehicles.driving) rappel.toggleRappel(); };
  flyBtn.addEventListener("pointerdown", onFly); rapBtn.addEventListener("pointerdown", onRap);
  document.getElementById("grip-row").style.display = "none";
  document.querySelector("#t-rope-row").firstChild.textContent = "GRIP ";

  // ---- HUD ----
  const $ = (id) => document.getElementById(id);
  let msgTimer = null;
  function say(text, ms = 4200) {
    const el = $("hud-msg"); el.textContent = text; el.classList.add("show");
    clearTimeout(msgTimer); msgTimer = setTimeout(() => el.classList.remove("show"), ms);
  }
  // Surface runtime errors on the HUD (playtest diagnostics): a silent
  // black viewport helps no one — the message shows what actually failed.
  window.addEventListener("error", (e) => {
    const el = $("hud-msg");
    if (el && !el.dataset.err) {
      el.dataset.err = "1";
      el.textContent = "⚠ " + (e.message || "runtime error") + " — please screenshot this and send it to Howard.";
      el.classList.add("show");
    }
  });
  say(startSector === 1
    ? "Sector 1 — Mt Truth. Climb north. The Ledger is transcribing."
    : `Sector ${startSector} — ${SECTOR_NAMES[startSector]}. The Ledger is transcribing.`, 5200);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize); resize();
  window.addEventListener = listen;

  // Wind helper mirroring the kit solver's gust formula — used on the
  // paraglider path, where ground physics stands down (Howard's wiring note).
  function sectorWind(elapsed) {
    const groundY = field.sample(player.pos.x, player.pos.z);
    const challenge = field.getSectorChallenge(player.pos.z, groundY);
    const gust = Math.sin(elapsed * 1.7 + player.pos.z * 0.01) * 0.5 + 0.5;
    const activeWind = challenge.windBase.clone().multiplyScalar(0.6 + gust * 0.8);
    return { groundY, challenge, gust, activeWind };
  }

  const clock = new THREE.Clock();
  let raf = 0, elapsed = 0;
  /** The top of whatever rock is under the boots, if they're above it. */
  const top = (p) => { let y = -Infinity; for (const c of ecosystem.colliders) if (p.y - player.height > c.maxY - 0.7 && (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < c.radius * c.radius) y = Math.max(y, c.maxY); return y; };

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (!hook.paused) tick(Math.min(clock.getDelta(), 0.05)); else clock.getDelta();
  }
  /** One step of the whole mountain. The tests call it directly, without drawing. */
  function tick(dt, draw = true) {
    elapsed += dt; const held = hands();

    const input = {
      moveX: (keys["KeyD"] || keys["ArrowRight"] ? 1 : 0) - (keys["KeyA"] || keys["ArrowLeft"] ? 1 : 0) + touch.x,
      moveZ: (keys["KeyW"] || keys["ArrowUp"] ? 1 : 0) - (keys["KeyS"] || keys["ArrowDown"] ? 1 : 0) + touch.z,
      sprint: !!(keys["ShiftLeft"] || keys["ShiftRight"] || touch.run),
      brace: touch.crouch || ((keys["ShiftLeft"] || keys["ShiftRight"]) && !keys["KeyW"] && !keys["KeyA"] && !keys["KeyS"] && !keys["KeyD"] && touch.x === 0 && touch.z === 0),
      jump: !!held.Space,
    };
    // Queen soft-walk: holding C halves movement (the stalk approach).
    if (keys["KeyC"]) { input.moveX *= 0.45; input.moveZ *= 0.45; }

    const mods = skills.getModifiers();
    let t, vario = null, drive = null;
    if (vehicles.driving) {
      // DRIVE mode: ground/climb/rappel physics stand down; the jeep owns
      // the player transform (synced inside vehicles.update).
      const w = sectorWind(elapsed);
      drive = vehicles.update(dt, {
        throttle: (held.KeyW ? 1 : 0) - (held.KeyS ? 1 : 0),
        steer: (keys["KeyD"] || keys["ArrowRight"] ? 1 : 0) - (keys["KeyA"] || keys["ArrowLeft"] ? 1 : 0) + touch.x,
        brake: !!keys["Space"] || touch.crouch,
      }, player, { mods, trafficAhead: (x, z, h, d) => traffic.trafficAhead(x, z, h, d) });
      const { slopeDeg } = field.getNormalAndSlope(player.pos.x, player.pos.z);
      const altitudeM = Math.round(w.groundY + 950);
      t = {
        groundY: w.groundY, slopeDeg, challenge: w.challenge, activeWind: w.activeWind,
        gust: w.gust, gripFactor: drive && drive.onRoad ? 1 : 0.3, sliding: false, altitudeM,
        o2: Math.max(74, Math.min(99, 100 - (altitudeM - 950) * 0.014)),
        tempC: 29 - (altitudeM - 950) * 0.0065 - w.activeWind.length() * 0.12,
        windKmh: w.activeWind.length() * 3.6,
        speed: drive ? Math.abs(drive.speed) : 0,
      };
      // Freeway Run: checkpoint visits at the village interchanges
      let nodeHere = null;
      for (const v of roads.loopVillages) {
        if (Math.hypot(player.pos.x - v.interchange.x, player.pos.z - v.interchange.z) < 42) { nodeHere = `exit-${v.id}`; break; }
      }
      const ev = freewayRun.visit(nodeHere);
      if (ev && ev.type === "start") say(`FREEWAY RUN — the clock is running. 500 miles of figure-8. First split: ${freewayRun.nextCheckpoint().name}.`, 7000);
      if (ev && ev.type === "split") say(`FREEWAY RUN — SPLIT ${ev.index}/${ev.of}: ${ev.name} at ${formatTime(ev.split)}.`, 6000);
      if (ev && ev.type === "finish") {
        const recs = loadFreewayRecords();
        say(`FREEWAY RUN COMPLETE — ${formatTime(ev.total)}. The full figure-8, written in the margin. Best: ${formatTime(recs[0].total)} · ${recs.length}/5 runs recorded.`, 10000);
      }
    } else if (paraglider.deployed) {
      // FLY mode: ground / climb / rappel physics stand down (Howard's note).
      const w = sectorWind(elapsed);
      vario = paraglider.update(dt, player, held, w.activeWind);
      const { slopeDeg } = field.getNormalAndSlope(player.pos.x, player.pos.z);
      const altitudeM = Math.round(w.groundY + 950);
      t = {
        groundY: w.groundY, slopeDeg, challenge: w.challenge, activeWind: w.activeWind,
        gust: w.gust, gripFactor: 0, sliding: false, altitudeM,
        o2: Math.max(74, Math.min(99, 100 - (altitudeM - 950) * 0.014)),
        tempC: 29 - (altitudeM - 950) * 0.0065 - w.activeWind.length() * 0.12,
        windKmh: w.activeWind.length() * 3.6,
      };
    } else {
      // Vertical traversal first (Howard's wiring order): it may take
      // ownership of the player, which gates the solver's gravity line.
      traversal.update(dt, elapsed, player, held);
      const traversalActive = traversal.isClimbing || traversal.grappleState !== "IDLE" || rappel.isRappelling;
      t = stepRangePhysics(field, player, input, dt, elapsed, { traversalActive, mods, top });
      rappel.update(dt, held, t.activeWind);
    }
    skills.update(dt, player, traversal, rappel, paraglider, beaconsModule, t.activeWind);

    ecosystem.update(elapsed, t.activeWind, player.pos);
    wildlife.update(dt, elapsed, player.pos);
    // Serpents: python shader sun synced from the terrain material each frame
    // so the weather cycle's sun drives them too (Howard's wiring note).
    serpents.pythonMat.uniforms.uSunDir.value.copy(field.mat.uniforms.uSunDir.value);
    serpents.update(dt, elapsed, player);
    // Watershed runs after the solver (which ran above via stepRangePhysics):
    // its tributary buoyancy sets player.grounded=true while in water, so its
    // state wins for the frame; the swim flag is derived from its own
    // water-level query and surfaces on the HUD.
    watershed.update(dt, elapsed, player, field.mat.uniforms.uSunDir.value);
    const tribLevel = watershed.getTributaryWaterLevel(player.pos.x, player.pos.z);
    const swimming = tribLevel !== null && player.pos.y < tribLevel + 1.1;
    const clockStr = weather.update(dt, elapsed, player.pos);

    // Freeway traffic runs the loop every frame (and gliders the thermals).
    traffic.update(dt, elapsed, player.pos, paraglider.thermals);

    // Skills-plus accrual (RAIDER / BLADE): swim, night travel, predator
    // ground — XP from actual play, through the skills module's own engine.
    const hour = parseInt(String(clockStr).slice(0, 2), 10) || 0;
    const preds = predatorList().map(p => ({ ...p, d: Math.hypot(p.x - player.pos.x, p.z - player.pos.z) }));
    const nearestPred = preds.length ? preds.reduce((a, b) => (a.d < b.d ? a : b)) : null;
    if (paraglider.deployed) skillsPlus.onGlideTick(dt);
    skillsPlus.update(dt, player, {
      swimming, hour,
      moving: drive ? Math.abs(drive.speed) > 2 : (Math.abs(input.moveX) + Math.abs(input.moveZ)) > 0.1,
      nearestPredatorDist: nearestPred ? nearestPred.d : null,
    });
    // QUEEN discipline: wing glide, roll, soft-walk stalk, rings, bow.
    queen.update(dt, player, {
      keys: held,
      moving: drive ? Math.abs(drive.speed) > 2 : (Math.abs(input.moveX) + Math.abs(input.moveZ)) > 0.1,
      nearestPredatorDist: nearestPred ? nearestPred.d : null,
      paragliderDeployed: paraglider.deployed,
      traversalActive: traversal.isClimbing || traversal.grappleState !== "IDLE" || rappel.isRappelling,
      grappleActive: traversal.grappleState !== "IDLE",
      driving: vehicles.driving,
      say,
    });
    { const v = Math.hypot(player.vel.x, player.vel.z); minds.update(dt, player, { soft: !vehicles.driving && player.grounded && (v < 3.4 || !!keys.KeyC || touch.crouch), fast: v > 9 || vehicles.driving, threat: queen.draw > 0.2 || !!keys.KeyN || !!keys.KeyB, flying: paraglider.deployed, thermals: paraglider.thermals, say }); }
    // Too steep for boots: say so, once in a while, and say what works.
    steep = t.sliding && (input.moveZ > 0.2) ? steep + dt : Math.max(0, steep - dt); if (steep > 1.6 && elapsed - steepTold > 25) { steepTold = elapsed; steep = 0; say(fine ? "Too steep to walk. Look up and grapple [E or click]. Hold on with a piton [F], rest, then grapple again." : "Too steep to walk. Drag to look up, GRAPPLE, hold on with a PITON, rest, then go again.", 7000); }
    const sensedPreds = preds.filter(p => p.d <= (skillsPlus._senseRadius || 30));
    beaconsModule.update(elapsed, player);
    if (mandingoAudio.initialized && mandingoAudio.masterGain) {
      mandingoAudio.masterGain.gain.value = audio.muted ? 0 : 0.65;
      mandingoAudio.update(dt, player, t.activeWind, audioAdapter, t.challenge.friction);
    }

    // Beacon capture = summit completion = Ledger margin stamp + trial split
    for (const p of beaconsModule.peaks) {
      const no = PEAK_NO[p.id];
      if (!side && p.captured && !thisRun.has(no)) {
        thisRun.add(no); stamped.add(no);
        const save = loadSave(); markClimbed(save, no); storeSave(save);
        audio.stamp();
        skillsPlus.onBeaconCapture();
        if (queen.gurusWay) queen.recordCrown(no); // Guru's Way crown record
        const res = trial.split(p.id);
        if (res && res.finished) {
          const recs = loadRecords();
          document.getElementById("ui-records").textContent =
            `BEST ${formatTime(recs[0].total)} · ${recs.length}/5`;
          say(`TRAVERSE COMPLETE — ${formatTime(res.total)}. All three peaks stand in the margin of the Ledger. The record is written. Return to the Library when ready (✕ Library).`, 10000);
        } else {
          say(no === 3
            ? "MT INDEPENDENCE — beacon synced. The white dark takes your name; the Ledger transcribes it in gold."
            : `${p.name} — beacon synced at ${res ? formatTime(res.split) : ""}, summit stamped in the margin of the Ledger. Climb on, north.`, 8000);
        }
        if (onSummit) onSummit();
      }
    }
    document.getElementById("ui-timer").textContent = trial.elapsedString();
    minimap.draw({
      player, beacons: beaconsModule.peaks, thermals: paraglider.thermals, flares: skills.flares,
      roads, driving: vehicles.driving, trafficDots: traffic.minimapDots(),
      marks: skillsPlus.minimapMarks(elapsed, sensedPreds),
      run: freewayRun.active ? { nextNodeId: `exit-${roads.loopVillages[freewayRun.nextIdx].id}` } : null,
    });

    camera.position.copy(player.pos);
    camera.quaternion.setFromEuler(new THREE.Euler(player.pitch, player.yaw, 0, "YXZ"));
    // chase camera while driving (the jeep is the viewpoint, not the eyes)
    if (vehicles.driving && vehicles.active) {
      const jp = vehicles.active.mesh.position, h = vehicles.active.heading;
      const fx = Math.sin(h), fz = Math.cos(h);
      camera.position.set(jp.x - fx * 11, jp.y + 4.4, jp.z - fz * 11);
      camera.lookAt(jp.x + fx * 16, jp.y + 1.6, jp.z + fz * 16);
    }

    // Sector atmosphere on the terrain shader (the sky dome owns the
    // background; this only drives the terrain's own fog blend).
    terrainMat.uniforms.uFogColor.value.lerp(t.challenge.fogColor, dt * 2.0);
    terrainMat.uniforms.uFogDensity.value = THREE.MathUtils.lerp(terrainMat.uniforms.uFogDensity.value, t.challenge.fogDensity, dt * 2.0);
    terrainMat.uniforms.uTime.value = elapsed;

    // weather particles drift with the wind (kit behavior)
    const pArr = particles.geometry.attributes.position.array;
    for (let i = 0; i < pArr.length; i += 3) {
      pArr[i] += t.activeWind.x * dt * 1.8;
      pArr[i + 1] += t.activeWind.y * dt * 1.8;
      pArr[i + 2] += t.activeWind.z * dt * 1.8;
      if (pArr[i] - player.pos.x > 200) pArr[i] -= 400;
      if (pArr[i] - player.pos.x < -200) pArr[i] += 400;
      if (pArr[i + 1] - player.pos.y > 70) pArr[i + 1] -= 140;
      if (pArr[i + 1] - player.pos.y < -70) pArr[i + 1] += 140;
      if (pArr[i + 2] - player.pos.z > 200) pArr[i + 2] -= 400;
      if (pArr[i + 2] - player.pos.z < -200) pArr[i + 2] += 400;
    }
    particles.geometry.attributes.position.needsUpdate = true;

    // apparitions (paranormal layer)
    const whisperLevel = t.challenge.id === 3 ? 0.9 : t.challenge.id === 2 ? 0.45 : 0.2;
    for (const a of apparitions) {
      if (a.t < 0) {
        a.next -= dt * (0.5 + whisperLevel);
        if (a.next <= 0) {
          const ang = Math.random() * Math.PI * 2, dist = 26 + Math.random() * 22;
          a.sp.position.set(player.pos.x + Math.sin(ang) * dist, 0, player.pos.z + Math.cos(ang) * dist);
          a.sp.position.y = field.sample(a.sp.position.x, a.sp.position.z) + 6.5;
          a.sp.visible = true; a.t = 0;
        }
      } else {
        a.t += dt;
        const k = a.t / a.dur;
        a.sp.material.opacity = k < 0.25 ? k * 2.4 : k > 0.75 ? (1 - k) * 2.4 : 0.6;
        a.sp.lookAt(camera.position.x, a.sp.position.y, camera.position.z);
        if (a.t >= a.dur) { a.sp.visible = false; a.t = -1; a.next = 16 + Math.random() * 26; }
      }
    }

    // HUD
    const curPeak = beaconsModule.peaks[t.challenge.id - 1];
    $("hud-leg").textContent = paraglider.deployed ? `AIRBORNE · ${t.challenge.name}` : `SECTOR ${t.challenge.id} · ${t.challenge.name}`;
    $("hud-objective").textContent = paraglider.deployed
      ? "FLY — ride ridge lift & thermals · V stows · land to resume the climb"
      : curPeak && !curPeak.captured
        ? `Capture the ${curPeak.name} summit beacon`
        : thisRun.size === 3 ? "All three beacons lit. Back to the Library when you're ready" : `Next: ${beaconsModule.peaks.filter((p) => !p.captured).map((p) => `${p.name}, ${p.z > player.pos.z ? "north" : "south"}`).join(" · ")}`;
    if (drive) {
      const next = freewayRun.nextCheckpoint();
      $("hud-objective").textContent = freewayRun.active && next
        ? `FREEWAY RUN ${freewayRun.elapsedString()} · NEXT — ${next.name}`
        : `${FREEWAY_NAME} · ${drive.surfaceLabel}${drive.bridge ? ` · BRIDGE — ${drive.bridge.replace(/_/g, " ")}` : ""}${drive.stalled ? " · TOO STEEP — the jeep will not climb. On foot from here." : ""}`;
      $("hud-leg").textContent = `DRIVING · ${FREEWAY_NAME}`;
    }
    // DRIVE telemetry row + predator sense on the WX row
    const nearJeep = !vehicles.driving && vehicles.nearestJeep(player.pos);
    $("t-drive").textContent = drive
      ? `${Math.round(drive.mph)} MPH · GEAR ${drive.gear} · ${drive.surfaceLabel}`
      : nearJeep ? "JEEP NEAR — [J] DRIVE" : "ON FOOT";
    driveBtn.textContent = vehicles.driving ? "EXIT" : "DRIVE";
    // Unified-HUD merged readouts (Howard's unified layout):
    // ALTITUDE / VARIO · SLOPE / GRIP · WIND / SOLAR TIME
    $("t-elev").textContent = `${t.altitudeM.toLocaleString()} m` +
      (vario === null ? "" : ` · VARIO ${vario >= 0 ? "+" : ""}${vario.toFixed(1)} m/s`);
    $("t-slope").textContent = `${t.slopeDeg.toFixed(1)}° · GRIP ${Math.round(t.gripFactor * 100)}%${t.sliding ? " · SLIDING" : ""}`;
    $("t-hr").textContent = `${Math.round(player.heartRate)} bpm`;
    $("t-o2").textContent = `${t.o2.toFixed(0)}%`;
    $("t-temp").textContent = `${t.tempC.toFixed(1)}°C`;
    $("t-wind").textContent = `${t.windKmh.toFixed(0)} km/h · ${clockStr}`;
    $("t-rope").textContent = swimming ? "SWIMMING · CURRENT → RIVER"
      : paraglider.deployed ? (paraglider.air ? `${(paraglider.air.tas * 3.6).toFixed(0)} KM/H TAS · GLIDE ${paraglider.air.glide.toFixed(1)}:1 · ${paraglider.air.load.toFixed(2)} G · AIR ${Math.round(paraglider.air.sigma * 100)}%${minds.guiding ? " · EAGLES MARK THE LIFT" : ""}` : "CANOPY DEPLOYED") : `μ=${t.challenge.friction.toFixed(2)}`;
    $("t-wx").textContent = t.challenge.hazard;
    // BLADE predator sense rides the WX row when something is close
    if (nearestPred && nearestPred.d <= (skillsPlus._senseRadius || 30) && !drive) {
      $("t-wx").textContent = `${t.challenge.hazard} · ${nearestPred.kind} ${Math.round(nearestPred.d)} M`;
    }
    $("bar-stamina").style.width = `${player.stamina}%`;
    $("gust-warn").hidden = !(t.gust > 0.82 && t.challenge.id !== 2 && !paraglider.deployed);
    audio.setAtmosphere(Math.min(1, t.windKmh / 110), whisperLevel * 0.8);
    if (player.heartRate > 128) audio.heartbeat(player.heartRate); else audio.stopHeartbeat();

    if (sideRun) sideRun.step(dt, { input, foot: !vehicles.driving && !paraglider.deployed && !traversal.isClimbing && traversal.grappleState === "IDLE" && !rappel.isRappelling });
    if (draw) renderer.render(scene, camera);
    if (draw && !window.__marginLive) window.__marginLive = true; // boot watchdog: first real frame rendered
    return t;
  }
  const hook = window.InTheMargin = { paused: false, tick, player, field, keys, touch, camera, renderer, traversal, rappel, paraglider, vehicles, roads, skills, queen, trial, ecosystem, serpents, watershed, freewayRun, peaks: beaconsModule.peaks, minds, warp: (n) => warpToSector(player, field, n) };
  const sideRun = side ? begin(side, { THREE, scene, camera, field, player, audio, sun, ambient, terrain: terrainMat, weather, beacons: beaconsModule, ecosystem }) : null; hook.side = sideRun;
  frame();

  return {
    dispose() {
      disposed = true; window.InTheMargin = null; minds.save(); if (sideRun) sideRun.dispose();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      for (const [n, f, o] of bound) window.removeEventListener(n, f, o);
      flyBtn.removeEventListener("pointerdown", onFly); rapBtn.removeEventListener("pointerdown", onRap);
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku);
      window.removeEventListener("pointermove", pMove); window.removeEventListener("pointerup", pUp);
      window.removeEventListener("resize", resize);
      audio.stopHeartbeat(); audio.setAtmosphere(0.06, 0.05);
      if (traversal.reticle) traversal.reticle.remove();
      if (traversal.prompt) traversal.prompt.remove();
      const compass = document.getElementById("expedition-compass");
      if (compass) compass.remove();
      const hotbar = document.getElementById("gear-hotbar");
      if (hotbar) hotbar.remove();
      if (skills.toastEl) skills.toastEl.remove();
      if (skills.modalEl) skills.modalEl.remove();
      if (mandingoAudio.ctx) mandingoAudio.ctx.suspend();
      document.getElementById("btn-rest").style.display = "";
      document.getElementById("grip-row").style.display = "";
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
      });
      renderer.dispose();
    },
  };
}
