/**
 * SHOW-ME BULLET — the driver's cab: glare-shield desk, A-pillars, laminated windshield, the master controller
 * (notched power, brake), and a live glass cockpit display (ATP speedometer with the target arc, propulsion and
 * adhesion, signal block and odometer). It rides with the camera in the cab view and tilts with the carbody.
 */
import * as THREE from './three.module.js';
import { MPH, LINE_KV } from './bullet-train-core.js';

// Batch only opaque, non-moving meshes with identical materials. The glass,
// screen, lighting and articulated controller keep separate draw/order/state.
function batchStaticCab(group) {
  const batches = new Map();
  for (const mesh of group.children) {
    if (!mesh.isMesh || mesh.material.transparent || mesh.material.isMeshBasicMaterial) continue;
    if (!batches.has(mesh.material)) batches.set(mesh.material, []);
    batches.get(mesh.material).push(mesh);
  }
  for (const [material, meshes] of batches) {
    if (meshes.length < 2) continue;
    const attributes = { position: [], normal: [], uv: [] };
    for (const mesh of meshes) {
      mesh.updateMatrix();
      const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      source.applyMatrix4(mesh.matrix);
      for (const key of Object.keys(attributes)) attributes[key].push(...source.getAttribute(key).array);
      source.dispose(); mesh.geometry.dispose(); group.remove(mesh);
    }
    const geometry = new THREE.BufferGeometry();
    for (const [key, values] of Object.entries(attributes)) geometry.setAttribute(key, new THREE.Float32BufferAttribute(values, key === 'uv' ? 2 : 3));
    group.add(new THREE.Mesh(geometry, material));
  }
}

export class TrainCab {
  constructor() {
    this.group = new THREE.Group(); this.levers = {};
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = 512; this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    // Original metre-scale furniture: dielectric textured polymer, dark rubber, brushed metal.
    // Deterministic 128² scalar roughness map; not a photograph or an imported asset.
    const grain = new Uint8Array(128 * 128 * 4);
    let seed = 8271;
    for (let i = 0; i < grain.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const v = 175 + (seed >>> 27); grain[i] = grain[i + 1] = grain[i + 2] = v; grain[i + 3] = 255;
    }
    const roughnessMap = new THREE.DataTexture(grain, 128, 128);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(3, 3); roughnessMap.magFilter = THREE.LinearFilter;
    roughnessMap.minFilter = THREE.LinearMipmapLinearFilter; roughnessMap.generateMipmaps = true; roughnessMap.needsUpdate = true;
    const composite = new THREE.MeshStandardMaterial({ color: 0x383e43, roughness: 0.94, roughnessMap, metalness: 0 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x646d73, roughness: 0.64, metalness: 0 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x191e20, roughness: 0.88, metalness: 0 });
    const alloy = new THREE.MeshStandardMaterial({ color: 0x9c9fa0, roughness: 0.35, metalness: 0.92 });
    const red = new THREE.MeshStandardMaterial({ color: 0x9f251e, roughness: 0.5, metalness: 0 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xe2f3f6, transparent: true, opacity: 0.045, roughness: 0.08, metalness: 0, ior: 1.52, depthWrite: false });
    // Bevelled blocks catch specular highlights at realistic edge radii. Centre extrusion on origin.
    const bevel = (w, h, d, m, x, y, z, r = .018) => {
      const shape = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
      shape.moveTo(-a, -b); shape.lineTo(a, -b); shape.lineTo(a, b); shape.lineTo(-a, b); shape.closePath();
      const g = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * r, steps: 1, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 1 });
      g.translate(0, 0, -(d - 2 * r) / 2);
      const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); this.group.add(mesh); return mesh;
    };
    // Glare shield and lower fascia are beneath the lowest edge of the live display.
    bevel(2.46, .36, .98, composite, 0, .54, -1.1, .035);
    bevel(2.48, .085, 1.02, rubber, 0, .77, -1.1, .028);
    bevel(2.42, .10, .075, trim, 0, .65, -.60, .012);
    // Raked structural windshield surrounds, joined by a roof rail and sill.
    for (const side of [-1, 1]) {
      const pillar = bevel(.17, 1.40, .17, trim, side * 1.08, 1.48, -1.31, .024);
      pillar.rotation.set(-.20, 0, side * .13);
      const gasket = bevel(.065, 1.38, .075, rubber, side * .979, 1.48, -1.23, .013);
      gasket.rotation.copy(pillar.rotation);
    }
    bevel(2.22, .17, .20, composite, 0, 2.17, -1.44, .03);
    bevel(2.24, .115, .16, rubber, 0, .83, -1.14, .025);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.30), glass); ws.position.set(0, 1.48, -1.35); ws.rotation.x = -.20; ws.renderOrder = 5; this.group.add(ws);
    // Recessed instrument housing, gasket and raised hood: actual canvas data on the front face.
    const housing = bevel(.91, .47, .12, rubber, 0, 1.11, -1.02, .026); housing.rotation.x = -.28;
    const bezel = bevel(.85, .425, .04, trim, 0, 1.127, -.946, .012); bezel.rotation.x = -.28;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(.80, .40), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }));
    screen.position.set(0, 1.133, -.920); screen.rotation.x = -.28; this.group.add(screen);
    const hood = bevel(.96, .055, .21, composite, 0, 1.345, -.987, .013); hood.rotation.x = -.28;
    // The mechanical master controller follows the existing power and brake state.
    bevel(.30, .09, .36, rubber, -.62, .87, -.83, .022);
    bevel(.247, .04, .29, alloy, -.62, .927, -.83, .009);
    const pivot = new THREE.Group(); pivot.position.set(-.62, .95, -.83);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.022, .029, .21, 16), alloy); shaft.position.y = .105;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.047, .047, .19, 24), red); grip.rotation.z = Math.PI / 2; grip.position.y = .22;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(.041, .046, .045, 16), rubber); collar.position.y = .023;
    pivot.add(shaft, grip, collar); this.levers.master = pivot; this.group.add(pivot);
    const hornBase = new THREE.Mesh(new THREE.CylinderGeometry(.060, .060, .035, 20), alloy); hornBase.position.set(.62,.85,-.83);
    const hornB = new THREE.Mesh(new THREE.CylinderGeometry(.042,.045,.030,20), new THREE.MeshStandardMaterial({ color: 0xb58a32, roughness: .55, metalness: 0 })); hornB.position.set(.62,.881,-.83); this.group.add(hornBase,hornB);
    // Low-intensity fill; existing scene environment supplies approximate reflected sky light.
    const lamp = new THREE.PointLight(0xe3e9ec, 0.6, 3); lamp.position.set(0, 1.9, -0.6); this.group.add(lamp);
    batchStaticCab(this.group);
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    // the eye sits at the origin, about 1.5 m above the cab floor: move the furniture down to meet it
    this.group.position.set(0, -1.42, -0.05); this.t = 0;
  }
  /** t: { mph, limitMph, notch (0..1), brake (0..1), tilt (deg), accelG, pipe, amps, slip, cabPa, heat, odo (m), signal: {text, color}, brakeNow } */
  update(dt, t) {
    this.t += dt; const r = Math.min(1, t.mph / 600);
    this.group.rotation.z = THREE.MathUtils.degToRad(t.tilt) + (this.reducedMotion.matches ? 0 : Math.sin(t.odo * 0.45) * 0.0018 * r);
    this.group.position.y = -1.42 + (this.reducedMotion.matches ? 0 : Math.cos(t.odo * 0.9) * 0.002 * r);
    this.levers.master.rotation.x = -t.notch * 0.55 + t.brake * 0.65;
    if ((this.drawT = (this.drawT || 0) - dt) <= 0) { this.drawT = 0.1; this.draw(t); }
  }
  draw(t) {
    const c = this.ctx, w = 1024, h = 512; c.fillStyle = '#070b12'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1b2838'; c.lineWidth = 2; c.strokeRect(8, 8, w - 16, h - 16); c.beginPath(); c.moveTo(460, 16); c.lineTo(460, h - 16); c.moveTo(760, 16); c.lineTo(760, h - 16); c.stroke();
    // ATP speedometer, 0–650 mph: the cyan arc is the speed the line allows here
    const cx = 230, cy = 265, R = 175, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, MAX = 650, ang = (v) => a0 + Math.min(MAX, v) / MAX * (a1 - a0);
    c.beginPath(); c.arc(cx, cy, R, a0, a1); c.strokeStyle = '#1f2d3d'; c.lineWidth = 18; c.stroke();
    c.beginPath(); c.arc(cx, cy, R, ang(600), a1); c.strokeStyle = '#5c1020'; c.stroke();
    c.beginPath(); c.arc(cx, cy, R + 14, a0, ang(t.limitMph)); c.strokeStyle = '#00e5ff'; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.arc(cx, cy, R, a0, ang(t.mph)); c.strokeStyle = t.mph > t.limitMph + 1 ? '#ff2a55' : '#00ff9d'; c.lineWidth = 18; c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 76px monospace'; c.textAlign = 'center'; c.fillText(String(Math.round(t.mph)).padStart(3, '0'), cx, cy + 20);
    c.fillStyle = '#7f9eb2'; c.font = 'bold 20px monospace'; c.fillText(`MPH  |  ATP ${Math.round(t.limitMph)}`, cx, cy + 56);
    c.fillStyle = t.heat > 80 ? '#ff2a55' : t.heat > 60 ? '#ffaa00' : '#7f9eb2'; c.fillText(`HEAT ${Math.round(t.heat)}%`, cx, cy + 90);
    // propulsion and adhesion
    c.textAlign = 'left'; c.fillStyle = '#00e5ff'; c.font = 'bold 17px monospace'; c.fillText('PROPULSION / ADHESION', 485, 48, 265);
    const rows = [['CATENARY', `${LINE_KV.toFixed(2)} kV / ${Math.round(t.amps)} A`], ['LONGITUDINAL G', `${t.accelG >= 0 ? '+' : ''}${t.accelG.toFixed(3)} G`], ['BRAKE PIPE', `${t.pipe.toFixed(2)} BAR`], ['WHEEL SLIP', `${t.slip.toFixed(1)} %`], ['CAB PRESSURE', `${(t.cabPa / 100).toFixed(1)} hPa`], ['ACTIVE TILT', `${t.tilt.toFixed(1)} DEG`]];
    rows.forEach(([label, val], k) => { const y = 98 + k * 62; c.fillStyle = '#6c8599'; c.font = '18px monospace'; c.fillText(label, 485, y); c.fillStyle = label === 'WHEEL SLIP' && t.slip > 4 ? '#ffaa00' : '#e0f2fe'; c.font = 'bold 24px monospace'; c.fillText(val, 485, y + 26); });
    // signal block and odometer
    c.fillStyle = '#00e5ff'; c.font = 'bold 20px monospace'; c.fillText('SIGNAL BLOCK', 785, 48);
    c.fillStyle = t.signal.color; c.font = 'bold 30px monospace'; t.signal.text.split('\n').forEach((l, k) => c.fillText(l, 785, 100 + k * 36, 225));
    if (t.brakeNow && (this.reducedMotion.matches || Math.floor(this.t * 3) % 2 === 0)) { c.fillStyle = '#ff2a55'; c.font = 'bold 34px monospace'; c.fillText('BRAKE NOW', 785, 200, 225); }
    c.fillStyle = '#7f9eb2'; c.font = '18px monospace'; c.fillText('ODOMETER', 785, 300); c.fillStyle = '#fff'; c.font = 'bold 26px monospace'; c.fillText(`${(t.odo / 1609.34).toFixed(2)} mi`, 785, 330);
    c.fillStyle = '#7f9eb2'; c.font = '18px monospace'; c.fillText('POWER NOTCH', 785, 380); c.fillStyle = '#fff'; c.font = 'bold 26px monospace'; c.fillText(t.brake > 0 ? `BRAKE ${Math.round(t.brake * 100)}%` : `P${Math.round(t.notch * 10)}`, 785, 410);
    this.tex.needsUpdate = true;
  }
}
