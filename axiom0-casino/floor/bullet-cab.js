/**
 * SHOW-ME BULLET — the driver's cab: glare-shield desk, A-pillars, laminated windshield, the master controller
 * (notched power, brake), and a live glass cockpit display (ATP speedometer with the target arc, propulsion and
 * adhesion, signal block and odometer). It rides with the camera in the cab view and tilts with the carbody.
 */
import * as THREE from './three.module.js';
import { MPH, LINE_KV } from './bullet-train-core.js';

export class TrainCab {
  constructor({detail=true,reduceMotion={matches:false}}={}) {
    this.group=new THREE.Group();this.levers={};this.reduceMotion=reduceMotion;
    this.canvas=document.createElement('canvas');this.canvas.width=1024;this.canvas.height=512;this.ctx=this.canvas.getContext('2d');
    this.tex=new THREE.CanvasTexture(this.canvas);this.tex.colorSpace=THREE.SRGBColorSpace;this.tex.anisotropy=detail?8:2;
    const composite=new THREE.MeshStandardMaterial({color:0x26323d,roughness:.48,metalness:detail?.28:.04}),dark=new THREE.MeshStandardMaterial({color:0x101a22,roughness:.78}),alloy=new THREE.MeshStandardMaterial({color:0x8d99ae,roughness:.3,metalness:detail?.76:.15}),rubber=new THREE.MeshStandardMaterial({color:0x19222a,roughness:.93});
    const glass=new THREE.MeshStandardMaterial({color:0xc8e4ef,transparent:true,opacity:.065,roughness:.12,metalness:detail?.05:0,depthWrite:false,side:THREE.DoubleSide});
    const box=(w,h,d,m,x,y,z,rx=0)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.rotation.x=rx;this.group.add(mesh);return mesh;};
    // Eye-relative cockpit assembly: low desk, distinct instrument housing, readable
    // display and actual transparent aperture; no opaque wall at the camera.
    box(2.8,.42,1.12,dark,0,.58,-1.13,-.12);
    box(2.75,.12,1.04,composite,0,.84,-1.14,-.14);
    box(2.75,.055,.10,alloy,0,.84,-.56,-.13);
    for(const side of [-1,1]){
      const p=new THREE.Mesh(new THREE.CylinderGeometry(.035,.053,1.6,detail?16:8),composite);p.position.set(side*1.31,1.54,-1.32);p.rotation.set(-.42,0,side*.28);this.group.add(p);
      box(.10,.11,1.0,rubber,side*1.34,1.03,-.94,-.13);
      box(.28,.35,.82,composite,side*1.22,.76,-.75,-.12);
    }
    box(2.73,.10,.15,rubber,0,1.00,-1.62,-.18);
    box(2.75,.10,.24,composite,0,2.23,-1.32,-.42);
    const ws=new THREE.Mesh(new THREE.PlaneGeometry(2.64,1.28),glass);ws.position.set(0,1.62,-1.57);ws.rotation.x=-.42;ws.renderOrder=5;this.group.add(ws);
    const bezel=box(1.18,.60,.075,dark,0,1.147,-1.17,-.35);
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.12,.56),new THREE.MeshBasicMaterial({map:this.tex,toneMapped:false}));
    screen.position.copy(bezel.position);screen.position.z+=.052;screen.position.y+=.017;screen.rotation.x=bezel.rotation.x;this.group.add(screen);
    box(.27,.07,.38,alloy,-.81,.94,-.85,-.12);const pivot=new THREE.Group();pivot.position.set(-.81,.98,-.85);
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.019,.023,.23,detail?12:8),alloy);shaft.position.y=.115;
    const grip=new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.17,detail?16:8),new THREE.MeshStandardMaterial({color:0xb62836,roughness:.47}));grip.rotation.z=Math.PI/2;grip.position.y=.23;pivot.add(shaft,grip);this.levers.master=pivot;this.group.add(pivot);
    const btn=(x,z,color)=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.032,detail?16:8),new THREE.MeshStandardMaterial({color,roughness:.53}));b.position.set(x,.99,z);b.rotation.x=-.12;this.group.add(b);};
    for(let k=0;k<3;k++)btn(.76+k*.13,-.88,[0x169b83,0xe0ac38,0xb82f3c][k]);
    for(let k=0;k<4;k++)box(.082,.028,.082,rubber,.71+k*.13,.95,-1.08,-.12);
    const lamp=new THREE.PointLight(0xcfe6ff,.85,3);lamp.position.set(0,1.98,-.6);this.group.add(lamp);
    this.group.position.set(0,-1.42,-.05);this.t=0;
  }
  /** t: { mph, limitMph, notch (0..1), brake (0..1), tilt (deg), accelG, pipe, amps, slip, cabPa, heat, odo (m), signal: {text, color}, brakeNow } */
  update(dt, t) {
    this.t += dt; const r = Math.min(1, t.mph / 600);
    this.group.rotation.z = this.reduceMotion.matches ? 0 : THREE.MathUtils.degToRad(t.tilt) + Math.sin(t.odo * 0.45) * 0.0018 * r;
    this.group.position.y = -1.42 + (this.reduceMotion.matches?0:Math.cos(t.odo * 0.9) * 0.002 * r);
    this.levers.master.rotation.x = -t.notch * 0.55 + t.brake * 0.65;
    if ((this.drawT = (this.drawT || 0) - dt) <= 0) { this.drawT = 0.1; this.draw(t); }
  }
  draw(t) {
    const speed = Math.min(650, t.mph);
    const limit = Math.min(650, t.limitMph);
    const speedText = String(Math.round(t.mph)).padStart(3, '0');
    const limitText = Math.round(t.limitMph);
    const overLimit = t.mph > t.limitMph + 1;
    const heatText = Math.round(t.heat);
    const heatColor = t.heat > 80 ? '#ff2a55' : t.heat > 60 ? '#ffaa00' : '#7f9eb2';
    const rows = [
      ['CATENARY', `${LINE_KV.toFixed(2)} kV / ${Math.round(t.amps)} A`],
      ['LONGITUDINAL G', `${t.accelG >= 0 ? '+' : ''}${t.accelG.toFixed(3)} G`],
      ['BRAKE PIPE', `${t.pipe.toFixed(2)} BAR`],
      ['WHEEL SLIP', `${t.slip.toFixed(1)} %`],
      ['CAB PRESSURE', `${(t.cabPa / 100).toFixed(1)} hPa`],
      ['ACTIVE TILT', `${t.tilt.toFixed(1)} DEG`],
    ];
    const highSlip = t.slip > 4;
    const brakeWarning = t.brakeNow && (this.reduceMotion.matches || Math.floor(this.t * 3) % 2 === 0);
    const odometer = `${(t.odo / 1609.34).toFixed(2)} mi`;
    const power = t.brake > 0 ? `BRAKE ${Math.round(t.brake * 100)}%` : `P${Math.round(t.notch * 10)}`;
    // Include exact arc values and visual thresholds, even if the rounded labels match.
    const display = JSON.stringify([speed, limit, speedText, limitText, overLimit, heatText, heatColor,
      rows, highSlip, t.signal.text, t.signal.color, brakeWarning, odometer, power]);
    if (display === this.lastDisplay) return;
    const c = this.ctx, w = 1024, h = 512; c.fillStyle = '#070b12'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1b2838'; c.lineWidth = 2; c.strokeRect(8, 8, w - 16, h - 16); c.beginPath(); c.moveTo(460, 16); c.lineTo(460, h - 16); c.moveTo(760, 16); c.lineTo(760, h - 16); c.stroke();
    // ATP speedometer, 0–650 mph: the cyan arc is the speed the line allows here
    const cx = 230, cy = 265, R = 175, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, MAX = 650, ang = (v) => a0 + Math.min(MAX, v) / MAX * (a1 - a0);
    c.beginPath(); c.arc(cx, cy, R, a0, a1); c.strokeStyle = '#1f2d3d'; c.lineWidth = 18; c.stroke();
    c.beginPath(); c.arc(cx, cy, R, ang(600), a1); c.strokeStyle = '#5c1020'; c.stroke();
    c.beginPath(); c.arc(cx, cy, R + 14, a0, ang(limit)); c.strokeStyle = '#00e5ff'; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.arc(cx, cy, R, a0, ang(speed)); c.strokeStyle = overLimit ? '#ff2a55' : '#00ff9d'; c.lineWidth = 18; c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 76px monospace'; c.textAlign = 'center'; c.fillText(speedText, cx, cy + 20);
    c.fillStyle = '#7f9eb2'; c.font = 'bold 20px monospace'; c.fillText(`MPH  |  ATP ${limitText}`, cx, cy + 56);
    c.fillStyle = heatColor; c.fillText(`HEAT ${heatText}%`, cx, cy + 90);
    // propulsion and adhesion
    c.textAlign = 'left'; c.fillStyle = '#00e5ff'; c.font = 'bold 20px monospace'; c.fillText('PROPULSION & ADHESION', 485, 48, 256);
    rows.forEach(([label, val], k) => { const y = 98 + k * 62; c.fillStyle = '#6c8599'; c.font = '18px monospace'; c.fillText(label, 485, y); c.fillStyle = label === 'WHEEL SLIP' && highSlip ? '#ffaa00' : '#e0f2fe'; c.font = 'bold 24px monospace'; c.fillText(val, 485, y + 26); });
    // signal block and odometer
    c.fillStyle = '#00e5ff'; c.font = 'bold 20px monospace'; c.fillText('SIGNAL BLOCK', 785, 48);
    c.fillStyle = t.signal.color; c.font = 'bold 30px monospace'; t.signal.text.split('\n').forEach((l, k) => c.fillText(l, 785, 100 + k * 36, 218));
    if (brakeWarning) { c.fillStyle = '#ff2a55'; c.font = 'bold 34px monospace'; c.fillText('BRAKE NOW', 785, 200, 218); }
    c.fillStyle = '#7f9eb2'; c.font = '18px monospace'; c.fillText('ODOMETER', 785, 300); c.fillStyle = '#fff'; c.font = 'bold 26px monospace'; c.fillText(odometer, 785, 330);
    c.fillStyle = '#7f9eb2'; c.font = '18px monospace'; c.fillText('POWER NOTCH', 785, 380); c.fillStyle = '#fff'; c.font = 'bold 26px monospace'; c.fillText(power, 785, 410);
    this.lastDisplay = display;
    this.tex.needsUpdate = true;
  }
}

/** One combined, bounded forward beam for the two original train nose lamps.
 * Scene-level rather than parented to the lead coach: cab view hides that mesh.
 * Approximate inverse-square lighting, not a photometric lamp or volumetrics.
 */
export class TrainHeadlight {
  constructor(scene) {
    this.light = new THREE.SpotLight(0xfff1d6, 0, 260, THREE.MathUtils.degToRad(12), .6, 2);
    this.light.name = 'show-me-bullet-forward-light';
    this.light.target.name = 'show-me-bullet-forward-target';
    // Bounded direct illumination only; no extra shadow pass or shader variant on toggles.
    this.light.castShadow = false;
    scene.add(this.light, this.light.target);
  }
  update(lead, daylight, running) {
    if (!running) { this.light.intensity = 0; return; }
    const heading = lead.rotation.y, x = Math.sin(heading), z = Math.cos(heading);
    const p = lead.position;
    // Just past the 22.45m nose; aim down the track at the rail-head plane.
    this.light.position.set(p.x + x * 22.6, p.y + 2.93, p.z + z * 22.6);
    this.light.target.position.set(p.x + x * 100, 1.69, p.z + z * 100);
    const night = 1 - THREE.MathUtils.clamp(daylight, 0, 1);
    this.light.intensity = 4000 + 116000 * night * night;
  }
}
