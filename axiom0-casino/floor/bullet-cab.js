/**
 * SHOW-ME BULLET — the driver's cab: glare-shield desk, A-pillars, laminated windshield, the master controller
 * (notched power, brake), and a live glass cockpit display (ATP speedometer with the target arc, propulsion and
 * adhesion, signal block and odometer). It rides with the camera in the cab view and tilts with the carbody.
 */
import * as THREE from './three.module.js';
import { MPH, LINE_KV } from './bullet-train-core.js';

export class TrainCab {
  constructor() {
    this.group = new THREE.Group(); this.levers = {};
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = 512; this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const composite = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.35, metalness: 0.45 });
    const alloy = new THREE.MeshStandardMaterial({ color: 0x8d99ae, roughness: 0.22, metalness: 0.85 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, ior: 1.52, depthWrite: false });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 1.1), composite); desk.position.set(0, 0.72, -1.15); desk.rotation.x = -0.18; this.group.add(desk);
    for (const side of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.45, 16), composite); p.position.set(side * 1.08, 1.38, -1.1); p.rotation.set(-0.48, 0, side * 0.22); this.group.add(p); }
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 1.15), glass); ws.position.set(0, 1.42, -1.28); ws.rotation.x = -0.52; ws.renderOrder = 5; this.group.add(ws);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.48), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); screen.position.set(0, 1.13, -0.98); screen.rotation.x = -0.4; screen.scale.setScalar(0.8); this.group.add(screen);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.38), alloy); base.position.set(-0.48, 0.98, -0.78); base.rotation.x = -0.18;
    const pivot = new THREE.Group(); pivot.position.set(-0.48, 1.02, -0.78);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.22, 12), alloy); shaft.position.y = 0.11;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.3 })); grip.rotation.z = Math.PI / 2; grip.position.y = 0.22;
    pivot.add(shaft, grip); this.levers.master = pivot; this.group.add(base, pivot);
    // the horn button and a small cab light so the desk reads at speed
    const hornB = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xf5b942, emissive: 0x3a2a00 })); hornB.position.set(0.5, 1.0, -0.8); hornB.rotation.x = -0.18; this.group.add(hornB);
    const lamp = new THREE.PointLight(0xcfe6ff, 0.6, 3); lamp.position.set(0, 1.9, -0.6); this.group.add(lamp);
    // the eye sits at the origin, about 1.5 m above the cab floor: move the furniture down to meet it
    this.group.position.set(0, -1.42, -0.05); this.t = 0;
  }
  /** t: { mph, limitMph, notch (0..1), brake (0..1), tilt (deg), accelG, pipe, amps, slip, cabPa, heat, odo (m), signal: {text, color}, brakeNow } */
  update(dt, t) {
    this.t += dt; const r = Math.min(1, t.mph / 600);
    this.group.rotation.z = THREE.MathUtils.degToRad(t.tilt) + Math.sin(t.odo * 0.45) * 0.0018 * r;
    this.group.position.y = -1.42 + Math.cos(t.odo * 0.9) * 0.002 * r;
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
    c.textAlign = 'left'; c.fillStyle = '#00e5ff'; c.font = 'bold 20px monospace'; c.fillText('PROPULSION & ADHESION', 485, 48);
    const rows = [['CATENARY', `${LINE_KV.toFixed(2)} kV / ${Math.round(t.amps)} A`], ['LONGITUDINAL G', `${t.accelG >= 0 ? '+' : ''}${t.accelG.toFixed(3)} G`], ['BRAKE PIPE', `${t.pipe.toFixed(2)} BAR`], ['WHEEL SLIP', `${t.slip.toFixed(1)} %`], ['CAB PRESSURE', `${(t.cabPa / 100).toFixed(1)} hPa`], ['ACTIVE TILT', `${t.tilt.toFixed(1)} DEG`]];
    rows.forEach(([label, val], k) => { const y = 98 + k * 62; c.fillStyle = '#6c8599'; c.font = '18px monospace'; c.fillText(label, 485, y); c.fillStyle = label === 'WHEEL SLIP' && t.slip > 4 ? '#ffaa00' : '#e0f2fe'; c.font = 'bold 24px monospace'; c.fillText(val, 485, y + 26); });
    // signal block and odometer
    c.fillStyle = '#00e5ff'; c.font = 'bold 20px monospace'; c.fillText('SIGNAL BLOCK', 785, 48);
    c.fillStyle = t.signal.color; c.font = 'bold 30px monospace'; t.signal.text.split('\n').forEach((l, k) => c.fillText(l, 785, 100 + k * 36));
    if (t.brakeNow && Math.floor(this.t * 3) % 2 === 0) { c.fillStyle = '#ff2a55'; c.font = 'bold 34px monospace'; c.fillText('BRAKE NOW', 785, 200); }
    c.fillStyle = '#7f9eb2'; c.font = '18px monospace'; c.fillText('ODOMETER', 785, 300); c.fillStyle = '#fff'; c.font = 'bold 26px monospace'; c.fillText(`${(t.odo / 1609.34).toFixed(2)} mi`, 785, 330);
    c.fillStyle = '#7f9eb2'; c.font = '18px monospace'; c.fillText('POWER NOTCH', 785, 380); c.fillStyle = '#fff'; c.font = 'bold 26px monospace'; c.fillText(t.brake > 0 ? `BRAKE ${Math.round(t.brake * 100)}%` : `P${Math.round(t.notch * 10)}`, 785, 410);
    this.tex.needsUpdate = true;
  }
}
