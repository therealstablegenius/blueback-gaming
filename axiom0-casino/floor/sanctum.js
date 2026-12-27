/**
 * THE SANCTUM — Howard, the AfroTron Oracle and Cyber-Griot, at the centre of the grid.
 * An octagonal dais of dark African walnut, hammered brass and gold circuit inlay;
 * an Oracle console shaped like a royal stool fused with a rotary DJ mixer, two
 * platters, analog VU needles, a crate of gold disks, and a celestial astrolabe
 * hologram. Howard wears a tailored dark coat with pulsing Kente-circuit trim.
 * He adjusts knobs, studies a gold disk, looks up at visitors, and on every
 * Oracle event takes a disk from the crate and drops it on the platter.
 * Local coordinates: the visitor approaches from +z; Howard faces +z.
 */
import * as THREE from './three.module.js';
import { canvasTexture, decoLabel } from './kc-world.js';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const GOLD = new THREE.Color(1.0, 0.7, 0.24), CYAN = new THREE.Color(0.08, 0.95, 0.78);
const glow = (c, k) => new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k), toneMapped: false });
const DAIS_H = 1.2;

function walnutTexture() {
  let seed = 4; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#2a170c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) { g.strokeStyle = `rgba(${60 + rnd() * 30},${30 + rnd() * 16},${12},${.25 + rnd() * .3})`; g.lineWidth = 1 + rnd() * 2.5;
      g.beginPath(); const y = rnd() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (rnd() - .5) * 30, w * .7, y + (rnd() - .5) * 30, w, y + (rnd() - .5) * 12); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// Gold circuit inlay for the dais top: octagon rings, Kente steps, traces.
function inlayTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineCap = 'round';
    const oct = (r) => { g.beginPath(); for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
    g.lineWidth = 8; oct(480); g.lineWidth = 3; oct(440); oct(300);
    g.lineWidth = 4;
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 300, h / 2 + Math.sin(a) * 300);
      const mid = 360 + (k % 3) * 20; g.lineTo(w / 2 + Math.cos(a) * mid, h / 2 + Math.sin(a) * mid); g.lineTo(w / 2 + Math.cos(a + .08) * 430, h / 2 + Math.sin(a + .08) * 430); g.stroke();
      g.beginPath(); g.arc(w / 2 + Math.cos(a + .08) * 430, h / 2 + Math.sin(a + .08) * 430, 7, 0, Math.PI * 2); g.stroke(); }
  });
}

// Kente-circuit weave: stepped blocks and traces, used as emissive trim.
function kenteTexture() {
  const t = canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const cols = ['#ffcf5a', '#1fe8a8', '#ffcf5a', '#ff7a2a'];
    for (let i = 0; i < 16; i++) { const x = i * 16; g.fillStyle = cols[i % 4];
      if (i % 2) { g.fillRect(x + 2, 6, 12, 10); g.fillRect(x + 2, 48, 12, 10); g.fillRect(x + 6, 20, 4, 24); }
      else { g.fillRect(x + 2, 22, 12, 20); g.fillRect(x, 4, 16, 3); g.fillRect(x, 57, 16, 3); } }
  });
  t.wrapS = THREE.RepeatWrapping; return t;
}

function brass(rough = .3) { return new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 1, roughness: rough }); }

export function buildSanctum(parent, { LOW }) {
  const root = new THREE.Group(); parent.add(root);
  const walnut = new THREE.MeshStandardMaterial({ map: walnutTexture(), roughness: .5, metalness: .08 });
  const hammered = brass(.42);

  // Dais.
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.7, DAIS_H, 8), walnut); dais.rotation.y = Math.PI / 8; dais.position.y = DAIS_H / 2; root.add(dais);
  const inlayMat = new THREE.MeshStandardMaterial({ map: walnut.map, roughness: .45, emissive: 0xffffff, emissiveMap: inlayTexture(), emissiveIntensity: 1.2 });
  inlayMat.emissive.copy(GOLD);
  const top = new THREE.Mesh(new THREE.CircleGeometry(6.2, 8), inlayMat); top.rotation.x = -Math.PI / 2; top.rotation.z = Math.PI / 8; top.position.y = DAIS_H + .005; root.add(top);
  for (const y of [DAIS_H, .06]) { const r = y > .5 ? 6.24 : 6.72; const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .14, 8, 1, true), hammered); t.rotation.y = Math.PI / 8; t.position.y = y; root.add(t); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.3, .05, 6, 8), glow(GOLD, 2)); ring.rotation.x = Math.PI / 2; ring.rotation.z = Math.PI / 8; ring.position.y = DAIS_H + .08; root.add(ring);
  for (let s = 0; s < 2; s++) { const st = new THREE.Mesh(new THREE.BoxGeometry(4.2, DAIS_H * (2 - s) / 3, .9), walnut); st.position.set(0, DAIS_H * (2 - s) / 6, 6.6 + s * .9); root.add(st);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(4.2, .05, .05), glow(GOLD, 1.6)); edge.position.set(0, DAIS_H * (2 - s) / 3, 7.05 + s * .9); root.add(edge); }

  // Console: a royal stool (curved seat on a carved pillar) carrying the mixer.
  const consoleG = new THREE.Group(); consoleG.position.set(0, DAIS_H, -.9); consoleG.scale.y = .78; root.add(consoleG);
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, .35, 1.6), walnut); base.position.y = .18; consoleG.add(base);
  for (const x of [-1.5, 0, 1.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, .6, 8), walnut); p.position.set(x, .62, 0); consoleG.add(p);
    const band = new THREE.Mesh(new THREE.TorusGeometry(.25, .04, 6, 16), hammered); band.rotation.x = Math.PI / 2; band.position.set(x, .62, 0); consoleG.add(band); }
  // Curved seat (the stool's crescent) as the deck surface.
  const seatShape = new THREE.Shape(); seatShape.moveTo(-2.5, -.8); seatShape.lineTo(2.5, -.8); seatShape.lineTo(2.5, .8); seatShape.lineTo(-2.5, .8); seatShape.lineTo(-2.5, -.8);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(5.2, .22, 1.8, 24, 1, 1), walnut);
  { const pos = seat.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setY(i, pos.getY(i) + (x * x) * .028); } seat.geometry.computeVertexNormals(); }
  seat.position.y = 1.02; consoleG.add(seat);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(4.9, .04, 1.55), hammered); plate.position.y = 1.15; consoleG.add(plate);
  const kente = kenteTexture();
  const kenteMat = new THREE.MeshBasicMaterial({ map: kente, toneMapped: false }); kenteMat.color.setScalar(1.1); kente.repeat.set(6, 1);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .5), kenteMat); front.position.set(0, .7, .81); consoleG.add(front);

  // Platters + gold disks.
  const platters = [];
  for (const x of [-1.55, 1.55]) {
    const pl = new THREE.Group(); pl.position.set(x, 1.19, .05); consoleG.add(pl);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .06, 48), new THREE.MeshStandardMaterial({ color: 0x111014, metalness: .8, roughness: .3 })); pl.add(plinth);
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .1, 8), hammered); spindle.position.y = .06; pl.add(spindle);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.04, .03, .7), hammered); arm.position.set(.55, .08, -.1); arm.rotation.y = .35; pl.add(arm);
    platters.push({ group: pl, disk: null, speed: 0 });
  }
  // Rotary mixer: knobs and VU needles (analog, not sci-fi).
  const knobs = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const k = new THREE.Group(); k.position.set(-.48 + c * .32, 1.2, -.3 + r * .34); consoleG.add(k);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .09, 16), brass(.25)); cap.position.y = .045; k.add(cap);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(.015, .012, .07), glow(GOLD, 2.4)); tick.position.set(0, .095, .03); k.add(tick);
    knobs.push(k);
  }
  const vu = [];
  for (const x of [-.32, .32]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({ color: 0xb9a070 })); face.position.set(x, 1.42, -.62); face.rotation.x = -.5; consoleG.add(face);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(.008, .24, .006), new THREE.MeshBasicMaterial({ color: 0x220000 }));
    needle.geometry.translate(0, .12, 0); needle.position.set(x, 1.3, -.56); needle.rotation.x = -.5; consoleG.add(needle);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(.56, .36, .04), hammered); frame.position.set(x, 1.42, -.645); frame.rotation.x = -.5; consoleG.add(frame);
    vu.push(needle);
  }
  // Crate of gold disks on Howard's left (+x).
  const crate = new THREE.Group(); crate.position.set(3.1, DAIS_H, -1.3); root.add(crate);
  const crateBox = new THREE.Mesh(new THREE.BoxGeometry(.9, .7, .7), walnut); crateBox.position.y = .35; crate.add(crateBox);
  const goldDiskMat = new THREE.MeshStandardMaterial({ color: 0xffc34a, metalness: 1, roughness: .22, emissive: 0xffa21a, emissiveIntensity: .9 });
  const diskGeo = new THREE.CylinderGeometry(.48, .48, .02, 48);
  const crateDisks = [];
  for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(diskGeo, goldDiskMat); d.rotation.z = Math.PI / 2; d.position.set(-.3 + i * .12, .78, 0); crate.add(d); crateDisks.push(d); }

  // Howard.
  const H = buildHoward(kente);
  H.root.position.set(0, DAIS_H, -2.0); H.root.scale.setScalar(1.06); root.add(H.root);

  // Astrolabe hologram + reading panel.
  const holo = new THREE.Group(); holo.position.set(0, DAIS_H + 3.6, -.4); root.add(holo);
  const lineM = (c, o = .9) => new THREE.LineBasicMaterial({ color: c.clone().multiplyScalar(2), transparent: true, opacity: o, toneMapped: false, depthWrite: false });
  const rings = [];
  for (let i = 0; i < 4; i++) { const r = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.TorusGeometry(1.0 + i * .28, .01, 3, 64)), lineM(i % 2 ? CYAN : GOLD, .8)); r.rotation.set(i * .7, i * 1.1, 0); holo.add(r); rings.push(r); }
  const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.62, 1)), lineM(GOLD)); holo.add(ico);
  const oct = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(.35)), lineM(CYAN)); holo.add(oct);
  const panelCanvas = document.createElement('canvas'); panelCanvas.width = 1024; panelCanvas.height = 512;
  const panelTex = new THREE.CanvasTexture(panelCanvas); panelTex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: panelTex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  panel.material.color.setScalar(1.5); panel.position.set(0, DAIS_H + 7.1, -.4); root.add(panel);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, .25, 3.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc45a, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.set(0, DAIS_H + 2.6, -.4); root.add(beam);

  // "Now Spinning" ticker in gold Art Deco type, circling above the Sanctum.
  const tickCanvas = document.createElement('canvas'); tickCanvas.width = 2048; tickCanvas.height = 128;
  const tickTex = new THREE.CanvasTexture(tickCanvas); tickTex.colorSpace = THREE.SRGBColorSpace; tickTex.wrapS = THREE.RepeatWrapping;
  const tickMat = new THREE.MeshBasicMaterial({ map: tickTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }); tickMat.color.setScalar(1.8);
  const ticker = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, .8, 96, 1, true), tickMat); ticker.position.y = DAIS_H + 9.6; ticker.visible = false; root.add(ticker);

  const lamp = new THREE.PointLight(0xffc06a, 60, 20, 1.6); lamp.position.set(0, DAIS_H + 4.5, 1.5); root.add(lamp);
  // Key light on Howard's face and a cyan rim behind him so he reads against the night.
  const key = new THREE.SpotLight(0xffe0b0, 140, 14, .5, .6, 1.4); key.position.set(.8, DAIS_H + 3.4, 2.6); key.target = H.root; root.add(key);
  const rim = new THREE.PointLight(0x40f0d0, 30, 6, 1.6); rim.position.set(0, DAIS_H + 2.4, -3.6); root.add(rim);
  const under = new THREE.PointLight(0x2ef0c0, 5, 7, 1.8); under.position.set(0, DAIS_H + 2.2, -.4); root.add(under);

  /* ----- drawing helpers ----- */
  function drawPanel(title, text, chars) {
    const g = panelCanvas.getContext('2d'), w = 1024, h = 512;
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(4,10,12,.55)'; g.fillRect(16, 16, w - 32, h - 32);
    g.strokeStyle = '#ffcf6e'; g.lineWidth = 4; g.strokeRect(16, 16, w - 32, h - 32);
    g.strokeStyle = 'rgba(80,240,200,.5)'; g.lineWidth = 2; g.strokeRect(30, 30, w - 60, h - 60);
    g.fillStyle = '#ffcf6e'; g.font = '700 34px "Futura","Avenir Next","Century Gothic",system-ui,sans-serif'; g.textAlign = 'center';
    g.fillText(title, w / 2, 82);
    g.fillStyle = '#e9fff7'; g.font = '500 38px Georgia,"Times New Roman",serif'; g.textAlign = 'left';
    const shown = text.slice(0, chars), words = shown.split(' '); let line = '', y = 150;
    for (const word of words) { const test = line ? line + ' ' + word : word; if (g.measureText(test).width > w - 120) { g.fillText(line, 60, y); y += 52; line = word; } else line = test; }
    if (line) g.fillText(line, 60, y);
    for (let yy = 40; yy < h - 30; yy += 6) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(30, yy, w - 60, 2); }   // scanlines
    panelTex.needsUpdate = true;
  }
  function drawTicker(artist, title) {
    const g = tickCanvas.getContext('2d'), w = 2048, h = 128; g.clearRect(0, 0, w, h);
    g.font = '700 64px "Futura","Avenir Next","Century Gothic",system-ui,sans-serif'; g.textBaseline = 'middle';
    g.fillStyle = '#ffcf5a'; g.shadowColor = '#ff9a2a'; g.shadowBlur = 14;
    const s = `NOW SPINNING  ◆  ${artist.toUpperCase()}  —  ${title.toUpperCase()}  ◆  `;
    let x = 0; while (x < w) { g.fillText(s, x, h / 2); x += g.measureText(s).width; }
    tickTex.needsUpdate = true;
  }

  /* ----- state machine ----- */
  const S = { mode: 'idle', t: 0, seq: null, holoA: 0, holoTarget: 0, reading: '', title: '', chars: 0, look: 0, inspect: 0, knob: 0, nextIdle: 3, idleKind: 'knobs', heldDisk: null, spinning: null };
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function worldOf(obj, out) { return obj.getWorldPosition(out); }

  // Ask: Howard takes a disk from the crate and drops it on the platter.
  function perform({ title = 'EZMERELDA READS THE ORACLE', text = '', onDrop }) {
    S.pIdx = (S.pIdx || 0) ^ 1;
    S.seq = { t: 0, onDrop, dropped: false, title, text, platter: platters[S.pIdx] };
    S.mode = 'sequence';
  }
  function showReading(title, text) {
    S.title = title; S.reading = text; S.holoTarget = 1; S.readT = 0;
    // Clear the previous reading even before the first typed character. In
    // reduced motion, publish the complete text in a single texture update.
    S.chars = motionPreference.matches ? text.length : 0;
    drawPanel(title, text, S.chars);
  }
  function nowSpinning(artist, title) { drawTicker(artist || 'Unknown artist', title || 'Untitled'); ticker.visible = true; }

  function update(t, dt, cam, signal) {
    const reducedMotion = motionPreference.matches;
    const camLocal = root.worldToLocal(tmp.copy(cam.position));
    const dist = Math.hypot(camLocal.x, camLocal.z);
    // Holograms.
    S.holoA += (S.holoTarget - S.holoA) * (reducedMotion ? 1 : Math.min(1, dt * 3));
    const hv = .25 + S.holoA * .75;
    holo.children.forEach((c) => { if (c.material) c.material.opacity = hv * .9; });
    if (!reducedMotion) { rings.forEach((r, i) => { r.rotation.x += dt * (.2 + i * .07); r.rotation.y += dt * (.13 + i * .05); }); ico.rotation.y += dt * .5; oct.rotation.x -= dt * .8; }
    holo.scale.setScalar(reducedMotion ? 1 : 1 + signal.subBass * .12);
    panel.visible = S.holoA > .02; panel.material.opacity = S.holoA;
    if (panel.visible) panel.lookAt(cam.position.x, panel.getWorldPosition(tmp2).y, cam.position.z);
    // A dismissed reading never needs a new canvas upload, even during its
    // fade-out. The full transcript remains available in the existing DOM HUD.
    if (S.holoTarget && S.reading && S.chars < S.reading.length) {
      S.readT += dt;
      const n = reducedMotion ? S.reading.length : Math.min(S.reading.length, Math.floor(S.readT * 42));
      if (n !== S.chars) { S.chars = n; drawPanel(S.title, S.reading, n); }
    }
    if (ticker.visible && !reducedMotion) tickTex.offset.x -= dt * .03;
    beam.material.opacity = .04 + S.holoA * .08 + (reducedMotion ? 0 : signal.subBass * .05);
    inlayMat.emissiveIntensity = 1 + signal.subBass * 1.6 + signal.kick * .8;
    kenteMat.color.setScalar(1 + signal.midRange * 1.4);
    H.kenteMat.color.setScalar(1.2 + signal.subBass * 1.8 + signal.kick * .6);
    vu.forEach((n, i) => { n.rotation.z = -.7 + Math.min(1.4, (i ? signal.midRange : signal.subBass) * 1.7); });
    for (const p of platters) { if (p.disk) { p.speed += ((p.spinning ? 3.5 : 0) - p.speed) * Math.min(1, dt * 2); if (!reducedMotion) p.disk.rotation.y += dt * p.speed; } }

    // Hand targets in Howard's local space.
    const knobPos = (k) => H.root.worldToLocal(worldOf(knobs[k], new THREE.Vector3()).add(new THREE.Vector3(0, .12, 0)));
    let right = knobPos(S.knob), left = H.root.worldToLocal(worldOf(platters[1].group, new THREE.Vector3()).add(new THREE.Vector3(-.3, .14, .15)));
    let lookTarget = null;

    if (S.mode === 'sequence') {
      const q = S.seq; q.t += dt;
      const crateTop = H.root.worldToLocal(worldOf(crateDisks[crateDisks.length - 1], new THREE.Vector3()).add(new THREE.Vector3(0, .25, 0)));
      const platterTop = H.root.worldToLocal(worldOf(q.platter.group, new THREE.Vector3()).add(new THREE.Vector3(0, .32, 0)));
      if (q.t < .9) { left = crateTop; lookTarget = crate.getWorldPosition(new THREE.Vector3()); }
      else if (q.t < 2.1) {
        if (!S.heldDisk) { S.heldDisk = new THREE.Mesh(diskGeo, goldDiskMat); H.handL.add(S.heldDisk); S.heldDisk.position.set(0, -.08, .12); S.heldDisk.rotation.set(0, 0, 0); }
        const k = (q.t - .9) / 1.2, e = k * k * (3 - 2 * k);
        left = crateTop.clone().lerp(platterTop, e); left.y += Math.sin(e * Math.PI) * .45; lookTarget = q.platter.group.getWorldPosition(new THREE.Vector3());
      } else if (!q.dropped) {
        q.dropped = true;
        if (q.platter.disk) q.platter.group.remove(q.platter.disk);
        const d = new THREE.Mesh(diskGeo, goldDiskMat); d.position.y = .05; q.platter.group.add(d); q.platter.disk = d; q.platter.spinning = true;
        platters.forEach((p) => { if (p !== q.platter) p.spinning = false; });
        if (S.heldDisk) { H.handL.remove(S.heldDisk); S.heldDisk = null; }
        if (q.text) showReading(q.title, q.text);
        q.onDrop && q.onDrop();
      } else if (q.t < 4.2) { left = platterTop; lookTarget = cam.position; }
      else { S.mode = 'idle'; S.nextIdle = 4; S.seq = null; }
    } else {
      // Idle choreography: knobs, studying a disk, looking up at the visitor.
      S.nextIdle -= dt;
      if (S.nextIdle <= 0) { S.idleKind = ['knobs', 'inspect', 'knobs', 'look'][Math.floor(Math.random() * 4)]; S.nextIdle = 4 + Math.random() * 4; S.knob = Math.floor(Math.random() * knobs.length); }
      if (S.idleKind === 'knobs') { if (!reducedMotion) knobs[S.knob].rotation.y = Math.sin(t * 2.2) * .9; }
      if (S.idleKind === 'inspect') {
        left = H.headLocal().add(new THREE.Vector3(.05, -.32, .38));
        if (!S.heldDisk) { S.heldDisk = new THREE.Mesh(diskGeo, goldDiskMat); H.handL.add(S.heldDisk); S.heldDisk.position.set(0, -.06, .14); S.heldDisk.rotation.set(Math.PI / 2, 0, 0); }
        if (!reducedMotion) S.heldDisk.rotation.z += dt * .8;
        lookTarget = S.heldDisk.getWorldPosition(new THREE.Vector3());
      } else if (S.heldDisk && S.mode !== 'sequence') { H.handL.remove(S.heldDisk); S.heldDisk = null; }
      if (S.idleKind === 'look' || dist < 26) lookTarget = cam.position;
    }
    H.solve(right, left, dt, lookTarget, t, signal);
  }

  const obstacle = { x: 0, z: 0, r: 0 }; // the dais is walkable (a step up)
  return { root, perform, showReading, nowSpinning, update, platters, howard: H, DAIS_H, obstacle, hideReading: () => { S.holoTarget = 0; } };
}

/* ---------------- Howard ---------------- */

function buildHoward(kente) {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x6e4630, roughness: .5, metalness: .02 });
  const coat = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: .5, metalness: .18 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x1b1c22, roughness: .7 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: .7 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .3, metalness: .4 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x0d0a08, roughness: .9 });
  const kenteMat = new THREE.MeshBasicMaterial({ map: kente, toneMapped: false, transparent: true });
  const goldRim = new THREE.MeshStandardMaterial({ color: 0xd9ad55, metalness: 1, roughness: .2 });

  const hips = new THREE.Group(); hips.position.y = .98; root.add(hips);
  // Legs.
  for (const s of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(.095, .42, 4, 10), pants); thigh.position.set(s * .11, -.27, 0); hips.add(thigh);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .42, 4, 10), pants); shin.position.set(s * .11, -.74, 0); hips.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(.12, .08, .28), shoe); foot.position.set(s * .11, -.95, .06); hips.add(foot);
  }
  const torso = new THREE.Group(); hips.add(torso);
  // Tailored structured coat: chest, waist and a skirt to mid-thigh.
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(.25, .2, .58, 16), coat); chest.scale.z = .62; chest.position.y = .32; torso.add(chest);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(.205, .26, .55, 16, 1, true), coat); skirt.scale.z = .66; skirt.position.y = -.2; torso.add(skirt);
  const shirtV = new THREE.Mesh(new THREE.PlaneGeometry(.12, .3), shirt); shirtV.position.set(0, .45, .158); torso.add(shirtV);
  for (const s of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), coat); pad.scale.set(1.2, .7, 1); pad.position.set(s * .25, .58, 0); torso.add(pad);
    // Lapels with Kente-circuit trim.
    const lap = new THREE.Mesh(new THREE.PlaneGeometry(.07, .36), kenteMat); lap.position.set(s * .075, .43, .16); lap.rotation.z = s * .32; torso.add(lap);
  }
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(.262, .262, .05, 24, 1, true), kenteMat); hem.scale.z = .66; hem.position.y = -.47; torso.add(hem);
  const placket = new THREE.Mesh(new THREE.PlaneGeometry(.035, .62), kenteMat); placket.position.set(0, -.08, .176); torso.add(placket);
  const pocket = new THREE.Mesh(new THREE.PlaneGeometry(.07, .03), kenteMat); pocket.position.set(.14, .45, .145); torso.add(pocket);
  // Neck + head.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.055, .065, .12, 10), skin); neck.position.y = .66; torso.add(neck);
  const headPivot = new THREE.Group(); headPivot.position.y = .73; torso.add(headPivot);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.118, 24, 18), skin); head.scale.set(.9, 1.08, 1); head.position.y = .12; headPivot.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.121, 24, 12, 0, Math.PI * 2, 0, Math.PI * .45), hair); cap.scale.set(.9, 1.08, 1); cap.position.y = .125; headPivot.add(cap);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 10, 0, Math.PI * 2, Math.PI * .55, Math.PI * .45), hair); beard.scale.set(.92, 1.05, 1.02); beard.position.y = .1; headPivot.add(beard);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), skin); ear.position.set(s * .105, .12, 0); headPivot.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0x0a0605 })); eye.position.set(s * .04, .14, .106); headPivot.add(eye);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.03, .004, 6, 20), goldRim); rim.position.set(s * .042, .14, .118); headPivot.add(rim);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(.025, .004, .004), goldRim); bridge.position.set(0, .142, .12); headPivot.add(bridge);

  // Arms: shoulder -> elbow -> hand, solved with 2-bone IK.
  const arms = {};
  for (const [name, s] of [['R', -1], ['L', 1]]) {
    const shoulder = new THREE.Group(); shoulder.position.set(s * .27, .53, 0); torso.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(.065, .22, 4, 10), coat); upper.position.y = -.15; shoulder.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -.3; shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .2, 4, 10), coat); fore.position.y = -.13; elbow.add(fore);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .05, 14, 1, true), kenteMat); cuff.position.y = -.25; elbow.add(cuff);
    const hand = new THREE.Group(); hand.position.y = -.31; elbow.add(hand);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(.075, .1, .035), skin); palm.position.y = -.04; hand.add(palm);
    arms[name] = { shoulder, elbow, hand, L1: .3, L2: .31, cur: new THREE.Vector3(s * .3, .4, .4) };
  }
  kente.repeat.set(1, 1);

  const v = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), q = new THREE.Quaternion();
  function solveArm(arm, targetRoot, pole) {
    // Work in the shoulder's parent (torso) space.
    const parent = arm.shoulder.parent;
    const tgt = parent.worldToLocal(root.localToWorld(targetRoot.clone()));
    const s = arm.shoulder.position, d = tgt.clone().sub(s); let len = d.length();
    len = Math.min(len, arm.L1 + arm.L2 - .001); len = Math.max(len, .08);
    const dir = d.normalize();
    const a = Math.acos(Math.min(1, Math.max(-1, (arm.L1 * arm.L1 + len * len - arm.L2 * arm.L2) / (2 * arm.L1 * len))));
    const axis = new THREE.Vector3().crossVectors(dir, pole).normalize();
    const upperDir = dir.clone().applyAxisAngle(axis, -a);
    arm.shoulder.quaternion.setFromUnitVectors(down, upperDir);
    const elbowPos = s.clone().add(upperDir.clone().multiplyScalar(arm.L1));
    const foreDir = s.clone().add(dir.clone().multiplyScalar(len)).sub(elbowPos).normalize();
    const inv = arm.shoulder.quaternion.clone().invert();
    arm.elbow.quaternion.setFromUnitVectors(down, foreDir.applyQuaternion(inv));
  }
  const headLocal = () => root.worldToLocal(headPivot.getWorldPosition(new THREE.Vector3()));
  function solve(rightT, leftT, dt, lookAt, t, sig) {
    const reducedMotion = motionPreference.matches;
    const k = Math.min(1, dt * 5);
    arms.R.cur.lerp(rightT, k); arms.L.cur.lerp(leftT, k);
    solveArm(arms.R, arms.R.cur, new THREE.Vector3(-.4, -.2, -1).normalize());
    solveArm(arms.L, arms.L.cur, new THREE.Vector3(.4, -.2, -1).normalize());
    // Breathing, a groove when the music runs, and the head finding the visitor.
    if (!reducedMotion) { torso.position.y = Math.sin(t * 1.6) * .006 + sig.subBass * .02; torso.rotation.z = Math.sin(t * .9) * .01 + (sig.level > .1 ? Math.sin(t * 6) * .02 * sig.level : 0); }
    let yaw = 0, pitch = -.18;
    if (lookAt) { const p = headPivot.parent.worldToLocal(lookAt.clone()).sub(headPivot.position); yaw = Math.atan2(p.x, p.z); pitch = -Math.atan2(p.y, Math.hypot(p.x, p.z)); }
    yaw = Math.max(-1, Math.min(1, yaw)); pitch = Math.max(-.6, Math.min(.35, pitch));
    headPivot.rotation.y += (yaw - headPivot.rotation.y) * k; headPivot.rotation.x += (pitch - headPivot.rotation.x) * k;
    if (sig.level > .15 && !reducedMotion) headPivot.rotation.x += Math.sin(t * 7.5) * .03 * sig.level;
  }
  return { root, solve, handL: arms.L.hand, handR: arms.R.hand, headLocal, kenteMat };
}
