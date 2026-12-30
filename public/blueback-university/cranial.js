import {RoomEnvironment} from '../casino-floor/anatomy-kit.js';
import * as THREE from '../casino-floor/three.module.js';
import {liveVoice} from './lab-audio.js';
import {recordSkillEvent,buildSuiteUrl} from './blueback-sim-addon.js';
import {noteFor} from './anatomy-landmark-patch.js';

import {FSW} from './cranial-flight.js';
import {A,TIS,SIM} from './cranial-model.js';
import {CASES,FAULTS,deviceControls,pressureFraction,parseAssignment,createRadarHazardKit} from './cranial-training.js';
import {reviewPanel,work} from './cranial-review.js';
const RIG = (() => {
// rig.js: everything articulated. Joints are built and driven in code; there are no model files.
const { clamp, lerp } = FSW;
const { TOOLS, T } = SIM;

const steel = new THREE.MeshPhysicalMaterial({ color: 0xc9d0d6, metalness: 1, roughness: .27, clearcoat: .3 });
const satin = new THREE.MeshStandardMaterial({ color: 0x99a3ab, metalness: .95, roughness: .48 });
const dark = new THREE.MeshStandardMaterial({ color: 0x27323c, metalness: .5, roughness: .5 });
const shell = new THREE.MeshPhysicalMaterial({ color: 0xdfe6ea, metalness: .05, roughness: .35, clearcoat: .6 });
const blue = new THREE.MeshPhysicalMaterial({ color: 0x1f6fb5, roughness: .4, clearcoat: .4 });
const glow = new THREE.MeshStandardMaterial({ color: 0x0b2a3a, emissive: 0x55c8ff, emissiveIntensity: 1.4 });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const cyl = (r0, r1, h, m, y, s = 24) => mesh(new THREE.CylinderGeometry(r1, r0, h, s), m, 0, y + h / 2, 0);
const tube = (pts, r, m, n = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 12), m);
const joint = (name, parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); g.userData.joint = true; parent.add(g); return g; };

// Every instrument: origin at the working tip, +y along the handle, +x is the cutting direction.
function instrument(id) {
  const root = new THREE.Group(), pivot = joint('pivot', root), wrist = joint('wrist', pivot), tip = joint('tip', wrist), J = { pivot, wrist, tip };
  if (id === 'probe') { wrist.add(cyl(.02, .09, 4, steel, 0), cyl(.2, .2, 7, satin, 4), mesh(new THREE.SphereGeometry(.05), glow)); for (const [x, y] of [[-1, 10.5], [1, 10.5], [0, 12]]) wrist.add(mesh(new THREE.SphereGeometry(.28, 20, 14), shell, x, y, 0)); wrist.add(mesh(new THREE.BoxGeometry(2, .1, .1), dark, 0, 10.5, 0), cyl(.05, .05, 1.2, dark, 10.8)); }
  if (id === 'scalpel') {
    const s = new THREE.Shape(); s.moveTo(-.02, 0); s.bezierCurveTo(.25, .12, .42, .5, .42, 1.1); s.lineTo(.36, 2.5); s.lineTo(-.16, 2.7); s.lineTo(-.16, 1.4); s.lineTo(-.02, 0);
    const b = new THREE.ExtrudeGeometry(s, { depth: .025, bevelEnabled: true, bevelThickness: .012, bevelSize: .02, bevelSegments: 2, curveSegments: 24 }); b.translate(0, 0, -.0125); tip.add(mesh(b, steel));
    const h = new THREE.Shape(); h.moveTo(-.12, 1.7); h.lineTo(.24, 1.7); h.lineTo(.42, 3.1); h.lineTo(.46, 12.4); h.quadraticCurveTo(.13, 13, -.2, 12.4); h.lineTo(-.22, 3.1); h.lineTo(-.12, 1.7);
    const g = new THREE.ExtrudeGeometry(h, { depth: .16, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 3 }); g.translate(0, 0, -.08); wrist.add(mesh(g, satin));
    for (let i = 0; i < 11; i++) wrist.add(mesh(new THREE.BoxGeometry(.74, .1, .36), steel, .12, 3.6 + i * .24, 0)); wrist.add(mesh(new THREE.BoxGeometry(.09, .85, .29), dark, .1, 2.35, 0));
  }
  if (id === 'suction') wrist.add(tube([[0, 0, 0], [0, 2.4, 0], [.15, 4.2, 0], [.9, 6, 0], [1.6, 8.5, 0]], .13, steel, 60), tube([[1.6, 8.4, 0], [1.9, 9.6, 0], [2.3, 11.5, 0], [2.6, 14, .5]], .27, shell), mesh(new THREE.TorusGeometry(.14, .035, 10, 24).rotateX(Math.PI / 2), steel));
  if (id === 'cautery') { for (const k of [-1, 1]) { const j = joint(k < 0 ? 'tineL' : 'tineR', wrist, 0, 9, 0); j.add(tube([[k * .02, -9, 0], [k * .1, -7.4, 0], [k * .42, -5, 0], [k * .3, -1, 0], [0, 0, 0]], .085, blue), tube([[k * .02, -9, 0], [k * .05, -8.4, 0], [k * .09, -7.7, 0]], .07, steel, 12)); J[k < 0 ? 'l' : 'r'] = j; } wrist.add(cyl(.28, .22, 2.4, blue, 8.8), cyl(.1, .1, 3, dark, 11)); }
  if (id === 'clip') { for (const k of [-1, 1]) { const j = joint(k < 0 ? 'jawL' : 'jawR', wrist, 0, 4, 0); j.add(tube([[k * .05, -4, 0], [k * .22, -3, 0], [k * .12, -.6, 0], [0, 0, 0], [-k * .3, 1.5, 0], [-k * .9, 5.4, 0]], .11, steel, 50), mesh(new THREE.TorusGeometry(.62, .1, 12, 32), steel, -k * 1.25, 6.1, 0)); J[k < 0 ? 'l' : 'r'] = j; } wrist.add(mesh(new THREE.CylinderGeometry(.18, .18, .32, 20).rotateX(Math.PI / 2), satin, 0, 4, 0)); }
  if (id === 'retractor') { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .34; tip.add(tube([[x, 0, .12], [x, -.12, -.12], [x, .25, -.3], [x, 1.1, -.2], [x * .75, 1.8, 0]], .055, steel, 24)); } wrist.add(mesh(new THREE.BoxGeometry(1.1, .5, .16), steel, 0, 2, 0), tube([[0, 2.1, 0], [0, 4, 0], [0, 7, 0]], .16, satin), mesh(new THREE.BoxGeometry(.75, 5.5, .22), satin, 0, 9.4, 0)); }
  if (id === 'drill') { const s = joint('spindle', wrist); s.add(cyl(.12, .54, .55, steel, 0), cyl(.54, .54, .9, satin, .55), cyl(.2, .2, 2, steel, 1.45)); for (let i = 0; i < 4; i++) { const f = mesh(new THREE.BoxGeometry(.06, .7, .5), dark, 0, .75, 0); f.rotation.y = i * Math.PI / 4; s.add(f); } J.spin = s; wrist.add(cyl(.5, .72, 1, dark, 3.2), cyl(.72, .72, 5, shell, 4.2), cyl(.74, .74, .25, glow, 5), cyl(.6, .6, 1.8, dark, 9.2)); }
  if (id === 'saw') { const s = joint('spindle', wrist); s.add(cyl(.1, .1, 1.6, steel, 0)); J.spin = s; wrist.add(mesh(new THREE.BoxGeometry(.5, .08, .22), steel, .08, -.1, 0), mesh(new THREE.BoxGeometry(.08, 1.6, .2), steel, -.2, .7, 0), cyl(.3, .55, 1, dark, 1.5), cyl(.55, .62, 6, shell, 2.5), cyl(.64, .64, .25, glow, 3.2)); }
  root.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return { root, J };
}

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), Yv = new THREE.Vector3(0, 1, 0);
const span = (o, p, q) => { o.position.copy(p); o.quaternion.setFromUnitVectors(Yv, c.copy(q).sub(p).normalize()); };

// Robot arm: analytic two-bone inverse kinematics with a pole vector, plus a wrist gimbal.
class Arm {
  constructor(scene, base, pole, L1 = 13, L2 = 13) {
    Object.assign(this, { base: new THREE.Vector3(...base), pole: new THREE.Vector3(...pole).normalize(), L1, L2, elbow: new THREE.Vector3(), wrist: new THREE.Vector3(...base).add(new THREE.Vector3(0, -8, 4)), goal: new THREE.Vector3() });
    const link = (l, r0, r1) => { const g = new THREE.Group(); g.add(cyl(r0, r1, l, shell, 0), mesh(new THREE.SphereGeometry(r0 * 1.12, 28, 20), dark), cyl(r0 * 1.03, r0 * 1.03, .22, glow, l * .16)); scene.add(g); return g; };
    this.up = link(L1, 1.25, .95); this.fore = link(L2, .95, .6); this.cuff = new THREE.Group(); this.cuff.add(mesh(new THREE.SphereGeometry(.68, 24, 18), dark), mesh(new THREE.TorusGeometry(.95, .13, 12, 40), satin), mesh(new THREE.TorusGeometry(.78, .1, 12, 40).rotateY(Math.PI / 2), satin)); scene.add(this.cuff);
  }
  solve(target, k = 1) {
    this.wrist.lerp(target, k); const d0 = a.copy(this.wrist).sub(this.base).length(), d = clamp(d0, Math.abs(this.L1 - this.L2) + .1, this.L1 + this.L2 - .05); a.normalize();
    const x = (d * d + this.L1 * this.L1 - this.L2 * this.L2) / (2 * d), h = Math.sqrt(Math.max(0, this.L1 * this.L1 - x * x));
    b.copy(this.pole).addScaledVector(a, -this.pole.dot(a)).normalize();
    this.elbow.copy(this.base).addScaledVector(a, x).addScaledVector(b, h);
    span(this.up, this.base, this.elbow); span(this.fore, this.elbow, this.wrist); this.cuff.position.copy(this.wrist); this.cuff.quaternion.copy(this.fore.quaternion);
  }
}

class Instruments {
  constructor(head) { this.set = TOOLS.map(t => { const i = instrument(t.id); i.root.visible = false; head.add(i.root); return i; }); this.close = 0; }
  update(sim, dt) {
    this.set.forEach((s, i) => { s.root.visible = i === sim.tool; }); const s = this.set[sim.tool], J = s.J;
    s.root.position.set(...sim.tip); s.root.quaternion.set(...sim.att.q); this.close = lerp(this.close, sim.engaged ? 1 : 0, 1 - Math.exp(-dt * 14));
    if (J.l) { const o = (1 - this.close) * (sim.tool === T.clip ? .13 : .05); J.l.rotation.z = -o; J.r.rotation.z = o; }
    if (J.spin && sim.engaged) J.spin.rotation.y += dt * 60;
    if (sim.tool === T.scalpel) J.wrist.rotation.z = -sim.fn * .02;
    return s;
  }
}

// Scalp flap: a seven-joint bone chain. Joint i takes a share of the hinge angle, later joints lag for a soft curl.
const FLAP_JOINTS = 7, SHARE = [0, 1.25, .95, .4, .12, .06, 0], AT = [0, .05, .16, .3, .47, .65, .83];
function flapSkeleton() {
  const bones = [], p = [0, 0, 0]; let prev = null;
  for (let i = 0; i < FLAP_JOINTS; i++) { A.uvPoint(0, A.FLAP.v0 + A.FLAP.h * AT[i], .2, p); const B = new THREE.Bone(); B.name = 'flap' + i; const w = new THREE.Vector3(...p); B.position.copy(prev ? w.clone().sub(prev.userData.w) : w); B.userData.w = w; if (prev) prev.add(B); bones.push(B); prev = B; }
  return bones;
}
const U = new THREE.Vector3(...A.U0);
function poseFlap(bones, open, vel) { for (let i = 0; i < bones.length; i++) { const f = clamp(open * 1.35 - i * .05, 0, 1); bones[i].quaternion.setFromAxisAngle(U, SHARE[i] * f + clamp(-vel * .05 * i / 6, -.12, .12)); } }
return { Arm, Instruments, FLAP_JOINTS, flapSkeleton, poseFlap, SHARE, AT };
})();

const SCN = (() => {
// scene.js: patient surfaces, materials and lighting. Reads the simulation, never writes to it.

const { N, SPAN, HALF } = TIS;
const { T } = SIM;
const { Arm, Instruments, flapSkeleton, poseFlap, AT } = RIG;
const { clamp, lerp } = FSW;

const TONES = ['#6b4330', '#8d5b3f', '#b9835f', '#e0ad8a'];
const NOISE = `
float sq(float x){return x*x;}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);} // defined for falling edges too
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*vn(p)+.25*vn(p*2.03)+.125*vn(p*4.1)+.0625*vn(p*8.2);}
vec3 layerCol(float mm,vec3 p){float n=vn(p*7.);
 vec3 c=mix(vec3(.62,.2,.17),vec3(.74,.36,.31),n);
 c=mix(c,mix(vec3(.80,.50,.13),vec3(.93,.72,.30),ss(.25,.75,n)),ss(1.7,2.1,mm));
 c=mix(c,vec3(.78,.55,.52),ss(3.1,3.4,mm)); c=mix(c,mix(vec3(.50,.10,.09),vec3(.66,.24,.21),n),ss(3.9,4.4,mm));return c*c;}
vec3 bloody(vec3 c,float b,inout float r){float k=ss(.18,.62,b);r=mix(r,.13,k);return mix(c,vec3(.115,.002,.005),k*.94);}
varying vec3 vRest;varying vec2 vP;varying float vL;uniform sampler2D uField;uniform vec3 uTone;uniform float uTime;
vec4 field(){return texture2D(uField,vP/${SPAN.toFixed(1)}+.5);}
float inFlap(vec2 p,float g){vec2 q=vec2(abs(p.x)/(${A.FLAP.a}+g),(p.y+${-A.FLAP.v0})/(${A.FLAP.h}+g));return p.y>${A.FLAP.v0.toFixed(2)}?pow(q.x,${A.FLAP.n})+pow(max(q.y,0.),${A.FLAP.n}):9.;}
float inBone(vec2 p){return pow(abs(p.x)/${A.BONE.a},${A.BONE.n})+pow(abs(p.y-${A.BONE.v0})/${A.BONE.b},${A.BONE.n});}
`;
const SKIN = `
vec3 q=vRest;float mott=fbm(q*1.1),fine=vn(q*26.);
vec3 skin=uTone*(.80+.42*mott)*(.94+.12*fine);
skin=mix(skin,skin*vec3(1.16,.84,.80),ss(.45,.75,fbm(q*.7+9.))*.55);
float Z=abs(q.z);
float hair=ss(-.1,.8,q.y-(.7+max(0.,q.x)*.62+max(0.,-q.x-2.)*-.5))*ss(6.6,5.2,q.x-.05*q.y);
hair*=1.-ss(1.6,.9,length((q.xy-vec2(-1.2,-.6))*vec2(.8,1.)))*.7;
vec3 g=q*9.;vec3 gi=floor(g),gf=fract(g)-.5;vec3 o=vec3(h1(gi),h1(gi+7.),h1(gi+13.))-.5;float dt_=ss(.34,.12,length(gf-o*.6));
float far=clamp(fwidth(g.x)+fwidth(g.y),0.,1.);
skin=mix(skin,skin*vec3(.46,.47,.52),hair*.75);skin=mix(skin,skin*.32,hair*mix(dt_,.22,ss(.35,.9,far))*.85);
float brow=exp(-sq((q.y-1.2-.10*(Z-3.)+.09*sq(Z-3.))/.32))*ss(1.1,1.9,Z)*ss(5.1,4.2,Z)*step(5.,q.x);
skin=mix(skin,vec3(.045,.03,.022),brow*ss(.28,.62,vn(vec3(q.z*9.+q.y*6.,q.y*3.,q.x)))*.92);
float ly=-1.98-.0*Z+.26*sq((Z-3.15)/1.3);float lash=exp(-sq((q.y-ly)/.06))*ss(1.45,.95,abs(Z-3.15))*step(5.5,q.x);
skin=mix(skin,vec3(.03,.018,.015),lash*.9);
skin=mix(skin,skin*vec3(1.05,.72,.68),ss(.8,.2,abs(q.y+6.6))*ss(2.4,1.7,Z)*step(6.5,q.x)*.7);
`;

class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const gl=r.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');
    this.lite=ex&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ex.UNMASKED_RENDERER_WEBGL));
    r.shadowMap.enabled = !this.lite; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x0c1c27); s.fog = new THREE.Fog(0x0c1c27, 42, 90);
    if(!this.lite){const pm = new THREE.PMREMGenerator(r);const room=new RoomEnvironment();s.environment=pm.fromScene(room,.035).texture;s.environmentIntensity=.38;pm.dispose();room.dispose();}
    else s.add(new THREE.HemisphereLight(0xffffff,0x61768c,1.55));
    this.cam = new THREE.PerspectiveCamera(31, 1, 1, 200); this.view = { yaw: .1, pitch: .03, dist: 31, x: .9, y: -1.1 }; this.eye = { ...this.view };
    const key = this.key = new THREE.SpotLight(0xfff3e2, 2350, 0, .42, .55, 1.9); key.position.set(-9, 27, 28); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .04; key.shadow.camera.near = 15; key.shadow.camera.far = 70; s.add(key, key.target);
    const fill = new THREE.DirectionalLight(0x9cc8ff, .55); fill.position.set(20, 4, 18); s.add(fill); const rim = new THREE.DirectionalLight(0x7fd0ff, 1.1); rim.position.set(-14, 10, -16); s.add(rim);
    const head = this.head = new THREE.Group(); head.rotation.set(-.42, -.06, -.2); s.add(head);
    this.U = { uField: { value: null }, uTone: { value: new THREE.Color(TONES[1]) }, uTime: { value: 0 }, uOpen: { value: 0 }, uLift: { value: 0 }, uMarks: { value: null }, uPulse: { value: 0 }, uBMarks: { value: null } };
    this.tex = new THREE.DataTexture(new Uint8Array(N * N * 4), N, N, THREE.RGBAFormat); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.U.uField.value = this.tex;
    this.buildMarks(); this.buildPatient(); this.buildDrape(); this.buildProps();
    this.inst = new Instruments(head); this.right = new Arm(s, [19, 13, 1], [.4, .6, -.6]); this.left = new Arm(s, [-20, -3, -2], [-.4, .9, .1]);
    this.rake = null; this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.ray = new THREE.Raycaster(); this.inv = new THREE.Matrix4(); this.upTick = 0; this.bones = false;
    head.updateMatrixWorld(true); this.site = new THREE.Vector3(...A.uvPoint(.4, -.2, 0, [0, 0, 0])).applyMatrix4(head.matrixWorld); key.target.position.copy(this.site);
    this.anchorL = A.uvPoint(.3, -4.7, -1.4, [0, 0, 0]);
  }

  mat(kind, opt = {}) { // one physical material, specialised by surface kind
    const m = new THREE.MeshPhysicalMaterial({ roughness: .55, side: THREE.FrontSide, ...opt }); m.userData.kind = kind;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.U);
      sh.vertexShader = 'attribute vec3 rest;attribute vec2 puv;attribute float layer;varying vec3 vRest;varying vec2 vP;varying float vL;uniform sampler2D uField;uniform float uPulse;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vRest=rest;vP=puv;vL=layer;${kind === 'patch' ? `transformed-=normal*texture2D(uField,puv/${SPAN.toFixed(1)}+.5).r*.8;` : kind === 'bone' ? `transformed-=normal*texture2D(uField,puv/${SPAN.toFixed(1)}+.5).a*.8;` : kind === 'dura' ? 'transformed+=normal*uPulse*.045*exp(-dot(puv,puv)*.12);' : ''}`);
      const color = {
        head: `if(max(abs(vP.x),abs(vP.y-.1))<5.35&&vRest.z>0.)discard;${SKIN} vec3 col=skin;`,
        ear: `${SKIN} vec3 col=skin*mix(vec3(1.),vec3(1.12,.82,.78),.45)*(1.-.45*vL);`,
        patch: `vec4 F=field();float fl=inFlap(vP,.05);if(uOpen>.004&&fl<1.)discard;${SKIN}
          vec4 mk=texture2D(uMarks,vP/${SPAN.toFixed(1)}+.5);skin=mix(skin,mk.rgb,mk.a*.86);float mm=F.r*8.;vec3 col=mix(skin,layerCol(mm,q),ss(.12,.45,mm));
          col*=1.-.5*ss(.05,.5,mm)*ss(1.6,.6,mm);rg=mix(rg,.28,ss(.2,1.,mm));col=mix(col,vec3(.05,.035,.03),F.b*.9);col=bloody(col,F.g+(vn(q*9.)-.5)*.16*step(.05,F.g),rg);`,
        flap: `vec4 F=field();if(inFlap(vP,.0)>1.02)discard;vec3 col;if(vL<.1){${SKIN} vec4 mk=texture2D(uMarks,vP/${SPAN.toFixed(1)}+.5);skin=mix(skin,mk.rgb,mk.a*.86);float mm=F.r*8.;col=mix(skin,layerCol(mm,q),ss(.12,.45,mm));}
          else{col=layerCol(vL,vRest);rg=.26;if(vL>4.){float n=fbm(vRest*2.2);col=mix(vec3(.50,.13,.12),vec3(.74,.42,.38),ss(.3,.62,n));col=mix(col,vec3(.86,.62,.26),ss(.55,.72,vn(vRest*3.1+4.))*.55);float ves=ss(.035,.0,abs(vn(vRest*1.7+2.)-.5));col=mix(col,vec3(.33,.02,.04),ves*.7);col*=col;}}col=mix(col,vec3(.05,.035,.03),F.b*.9);`,
        wall: `vec4 F=field();if(uOpen<.004)discard;vec3 col=layerCol(vL,vRest);rg=.25;col=bloody(col,F.g*.8,rg);`,
        bone: `vec4 F=field();if(F.a>.805)discard;if(uLift>.004&&inBone(vP)<1.)discard;float n=fbm(vRest*2.);vec3 col=mix(vec3(.80,.70,.55),vec3(.93,.86,.74),n);col=mix(col,vec3(.72,.40,.34),ss(.5,.72,fbm(vRest*1.3+3.))*.4);
          float mm=F.a*8.;vec3 dip=mix(vec3(.55,.16,.12),vec3(.86,.66,.50),ss(.35,.6,vn(vRest*14.)));col=mix(col,dip,ss(1.4,2.,mm)*ss(5.2,4.4,mm));vec4 mk=texture2D(uBMarks,vP/${SPAN.toFixed(1)}+.5);col=mix(col,mk.rgb,mk.a*.8);col*=1.-.35*ss(1.,6.,mm);col*=col*.85;rg=.5;col=bloody(col,F.g*.75,rg);`,
        chip: `vec4 F=field();if(F.a>.805&&inBone(vP)>.80)discard;float n=fbm(vRest*2.);vec3 col=mix(vec3(.80,.70,.55),vec3(.93,.86,.74),n);if(vL>.5&&vL<6.)col=mix(col,mix(vec3(.55,.16,.12),vec3(.86,.66,.5),ss(.35,.6,vn(vRest*14.))),ss(1.4,2.,vL)*ss(5.2,4.4,vL));rg=.5;`,
        bwall: `vec4 F=field();if(uLift<.004||F.a>.86&&inBone(vP)>1.35)discard;vec3 col=mix(vec3(.90,.82,.68),mix(vec3(.55,.16,.12),vec3(.86,.66,.5),ss(.35,.6,vn(vRest*14.))),ss(1.4,2.,vL)*ss(5.2,4.4,vL));rg=.4;`,
        dura: `vec4 F=field();vec3 q=vRest;float gy=abs(fbm(q*1.05+vec3(fbm(q*.8)*2.2))-.47)*7.;float sul=ss(.55,.05,gy);
          vec3 col=mix(vec3(.84,.62,.55),vec3(.62,.30,.29),sul*.75);col=mix(col,vec3(.90,.80,.74),.30+.12*vn(q*5.));
          float a1=vn(q*1.25+vec3(1.7,0.,3.)),a2=vn(q*2.6+vec3(5.));float ves=max(ss(.030,.006,abs(a1-.5)),ss(.028,.004,abs(a2-.5))*.65);col=mix(col,mix(vec3(.55,.05,.06),vec3(.23,.08,.20),step(.5,vn(q*.9))),ves*.85);rg=.17;col*=col;col=mix(col,vec3(.02,.012,.01),F.b*.8);col=bloody(col,F.g,rg);`
      }[kind];
      sh.fragmentShader = NOISE + 'uniform float uOpen,uLift;uniform sampler2D uMarks,uBMarks;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `float rg=roughness;${color} diffuseColor.rgb=${['chip', 'bwall'].includes(kind) ? 'col*col' : 'col'};`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;')
        .replace('#include <normal_fragment_maps>', kind === 'patch' || kind === 'bone' ? `#include <normal_fragment_maps>
          {float cutK=ss(.02,.12,F.${kind === 'patch' ? 'r' : 'a'});if(cutK>0.){vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(fN,normal)<0.)fN=-fN;normal=normalize(mix(normal,fN,cutK*.85));}}` : '#include <normal_fragment_maps>');
    };
    m.customProgramCacheKey = () => 'bb-' + kind; return m;
  }

  sheet(nu, nv, at, flip) { // grid surface; at(i,j) -> [u, v, depth cm, layer mm]
    const P = [], NN = [], R = [], Q = [], L = [], I = [], p = [0, 0, 0], n = [0, 0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [u, v, d, l = 0] = at(i / nu, j / nv); A.uvPoint(u, v, d, p); A.normalAt(p, n); const f = flip ? -1 : 1; P.push(...p); NN.push(n[0] * f, n[1] * f, n[2] * f); R.push(...p); Q.push(u, v); L.push(l); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
    return this.geo(P, NN, R, Q, L, I);
  }
  geo(P, NN, R, Q, L, I) { const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', P, 3); if (NN) f('normal', NN, 3); f('rest', R, 3); f('puv', Q, 2); f('layer', L, 1); g.setIndex(I); if (!NN) g.computeVertexNormals(); return g; }
  add(g, kind, opt, parent = this.head) { const m = new THREE.Mesh(g, this.mat(kind, opt)); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }

  buildMarks() {
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t, x: c.getContext('2d') }; };
    this.mk = mk(); this.bk = mk(); this.U.uMarks.value = this.mk.t; this.U.uBMarks.value = this.bk.t; this.drawMarks([null, null]);
  }
  drawMarks(marks) {
    const px = (p) => [(p[0] / SPAN + .5) * 1024, (p[1] / SPAN + .5) * 1024], line = (x, pts, w, col, dash, close) => { x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash); x.lineCap = 'round'; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...px(p))); if (close) x.closePath(); x.stroke(); };
    const x = this.mk.x; x.clearRect(0, 0, 1024, 1024); const ink = '#3a2468';
    line(x, A.INCISION, 6, ink, [26, 17]);
    if (marks[1]) line(x, A.TEMPORAL_LINE, 3.5, '#4d3a86', [3, 12]);
    for (const m of marks) if (m) { const [a, b] = px(m); x.setLineDash([]); x.lineWidth = 5; x.strokeStyle = ink; x.beginPath(); x.moveTo(a - 13, b - 13); x.lineTo(a + 13, b + 13); x.moveTo(a + 13, b - 13); x.lineTo(a - 13, b + 13); x.stroke(); }
    this.mk.t.needsUpdate = true;
    const y = this.bk.x; y.clearRect(0, 0, 1024, 1024); line(y, A.KERF, 4, '#3a2468', [14, 12], true); for (const b of A.BURRS) { const [a, c] = px(b); y.setLineDash([]); y.beginPath(); y.arc(a, c, 38, 0, 7); y.stroke(); } this.bk.t.needsUpdate = true;
  }

  buildPatient() {
    // whole head
    const nu = 260, nv = 190, P = [], NN = [], Q = [], I = [], p = [0, 0, 0], n = [0, 0, 0], uv = [0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const th = i / nu * 2 * Math.PI, ph = .02 + j / nv * 2.55, dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th), t = A.surfT(dx, dy, dz); p[0] = dx * t; p[1] = dy * t; p[2] = dz * t; A.normalAt(p, n); P.push(...p); NN.push(...n); A.pointUV(...p, uv); Q.push(...uv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
    const phys = { roughness: .52, sheen: .22, sheenRoughness: .5, sheenColor: new THREE.Color(0xb5563c), specularIntensity: .5 }; this.phys = phys;
    this.skull = this.add(this.geo(P, NN, P, Q, new Array(P.length / 3).fill(0), I), 'head', phys);
    // operative patch, displaced live by the cut-depth field
    this.patch = this.add(this.sheet(230, 230, (a, b) => [lerp(-5.45, 5.45, a), lerp(-5.35, 5.55, b), 0]), 'patch', phys);
    this.wall = this.add(this.strip(A.flapEdge, .05, 0, .46, 0, 4.6, 200, 12, false), 'wall', { side: THREE.DoubleSide });
    this.bone = this.add(this.sheet(200, 190, (a, b) => [lerp(-4, 4, a), lerp(-3.1, 3.5, b), A.BONE_TOP]), 'bone', { side: THREE.DoubleSide, clearcoat: .25, clearcoatRoughness: .4 });
    this.bwall = this.add(this.strip(A.boneEdge, .04, .45, 1.12, 0, 6.5, 200, 8, true), 'bwall', { side: THREE.DoubleSide });
    this.dura = this.add(this.sheet(70, 64, (a, b) => [lerp(-3.4, 3.4, a), lerp(-2.6, 3, b), A.DURA]), 'dura', { clearcoat: 1, clearcoatRoughness: .12 });
    // skinned scalp flap
    const S = 72, H = 44, G = { P: [], N: [], R: [], Q: [], L: [], I: [], si: [], sw: [] };
    const put = (s, t, d, l, f) => { const a = A.flapEdge(s), u = a[0], v = A.FLAP.v0 + (a[1] - A.FLAP.v0) * t; A.uvPoint(u, v, d, p); A.normalAt(p, n); G.P.push(...p); G.N.push(n[0] * f, n[1] * f, n[2] * f); G.R.push(...p); G.Q.push(u, v); G.L.push(l); const h = clamp((v - A.FLAP.v0) / A.FLAP.h, 0, .999); let i = 0; while (i < 5 && h > AT[i + 1]) i++; const k = clamp((h - AT[i]) / (AT[i + 1] - AT[i]), 0, 1); G.si.push(i, i + 1, 0, 0); G.sw.push(1 - k, k, 0, 0); };
    const quad = (o, w, h, f) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = o + j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1; f ? G.I.push(a, c, b, b, c, d) : G.I.push(a, b, c, b, d, c); } };
    let o = 0; for (let j = 0; j <= H; j++) for (let i = 0; i <= S; i++) put(i / S, j / H, .004, 0, 1); quad(o, S, H, false); o = G.L.length;
    for (let j = 0; j <= H; j++) for (let i = 0; i <= S; i++) put(i / S, j / H, .40, 4.4, -1); quad(o, S, H, true); o = G.L.length;
    for (let j = 0; j <= 8; j++) for (let i = 0; i <= S; i++) { put(i / S, 1, .40 * j / 8, .2 + 4 * j / 8, 1); const e = A.INCISION[Math.round(i / S * 159)], q = A.uvPoint(e[0] * .9, (e[1] + .5) * .9 - .5, 0, [0, 0, 0]), k = G.P.length - 3, dx = G.P[k] - q[0], dy = G.P[k + 1] - q[1], dz = G.P[k + 2] - q[2], l = Math.hypot(dx, dy, dz) || 1; G.N[k] = dx / l; G.N[k + 1] = dy / l; G.N[k + 2] = dz / l; } quad(o, S, 8, true);
    const g = this.geo(G.P, G.N, G.R, G.Q, G.L, G.I); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(G.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(G.sw, 4));
    this.flap = new THREE.SkinnedMesh(g, this.mat('flap', { ...phys, side: THREE.DoubleSide })); this.flap.castShadow = this.flap.receiveShadow = true; this.flap.frustumCulled = false; this.flapBones = flapSkeleton(); this.flap.add(this.flapBones[0]); this.head.add(this.flap); this.flap.updateMatrixWorld(true); this.flap.bind(new THREE.Skeleton(this.flapBones)); this.flap.visible = false;
    this.skel = new THREE.SkeletonHelper(this.flapBones[0]); this.skel.material.depthTest = false; this.skel.visible = false; this.scene.add(this.skel);
    // bone flap (free piece)
    this.chip = new THREE.Group(); this.head.add(this.chip); this.chip.visible = false; const disc = (d, l, f) => this.sheet(80, 26, (a, b) => { const e = A.boneEdge(a, -.06), k = Math.max(.001, b); return [e[0] * k, A.BONE.v0 + (e[1] - A.BONE.v0) * k, d, l]; }, f);
    this.add(disc(.45, 0, false), 'chip', { side: THREE.DoubleSide }, this.chip); this.add(disc(1.08, 7, true), 'chip', { side: THREE.DoubleSide }, this.chip); this.add(this.strip(A.boneEdge, -.06, .45, 1.08, .6, 5.9, 200, 8, true), 'chip', { side: THREE.DoubleSide }, this.chip);
    this.buildEar(phys);
  }
  strip(edge, grow, d0, d1, l0, l1, n, m) { return this.sheet(n, m, (a, b) => { const e = edge(a, grow + Math.sin(b * Math.PI) * -.05 * (d1 < .6 ? 1 : 0)); return [e[0], e[1], lerp(d0, d1, b), lerp(l0, l1, b)]; }); }
  buildEar(phys) {
    const P = [], Q = [], L = [], I = [], S = 96, K = 40, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
    for (let k = 0; k <= K; k++) for (let i = 0; i <= S; i++) {
      const th = i / S * 2 * Math.PI, r = k / K, c = Math.cos(th), s = Math.sin(th), low = clamp(-s, 0, 1);
      const R = (1.75 + .28 * s - .12 * c) * (1 - .32 * low * low), x = R * r * c - .15 * s * r, y = r * s * (s > 0 ? 3 : 3.25);
      const helix = bump(r, .93, .075) * .62 * (1 - .75 * low ** 3), anti = bump(r, .62, .12) * .5 * clamp(.55 - c * .8, 0, 1) * (1 - .5 * low), concha = -bump(r, .22, .27) * .75, tragus = bump(x, 1.0, .3) * bump(y, -.5, .5) * .75, back = r > .97 ? -.35 : 0;
      P.push(x, y, .35 + helix + anti + concha + tragus + back - .28 * x); Q.push(99, 99); L.push(clamp(-concha * 1.1 + bump(r, .79, .07) * .55 * (1 - low), 0, 1));
    }
    for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) { const a = k * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const R = P.map((v, i) => i % 3 === 0 ? v - 40 : v), m = this.add(this.geo(P, null, R, Q, L, I), 'ear', { ...phys, side: THREE.DoubleSide }), q = [-1.3, -2.5, 0]; let z = 12; for (let i = 0; i < 60; i++) z -= A.headSDF(q[0], q[1], z) * .9; m.position.set(q[0], q[1], z + .12); m.rotation.set(0, -.3, .16); m.scale.setScalar(.86);
  }

  buildDrape() {
    const S = 240, K = 70, P = [], I = [], p = [0, 0, 0], n = [0, 0, 0], d = [0, 0, 0], inv = this.head.quaternion.clone().invert(), down = new THREE.Vector3(0, -1, 0).applyQuaternion(inv), back = new THREE.Vector3(0, 0, -1).applyQuaternion(inv);
    const c0 = A.uvPoint(0, 0, 0, [0, 0, 0]);
    for (let k = 0; k <= K; k++) for (let i = 0; i <= S; i++) {
      const th = i / S * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), hem = 7.1 + 3.6 * Math.exp(-((((th + .38 + Math.PI) % (2 * Math.PI) - Math.PI) / .55) ** 2)) + 1.6 * Math.max(0, -s) ** 2 * (c < .3 ? 1 : 0) + .9 * Math.max(0, s) + .16 * Math.sin(th * 7 + 1) + .1 * Math.sin(th * 13);
      const t = k / K, a = hem + t * t * 30, near = Math.min(a, 15.5), out = Math.max(0, a - hem);
      A.uvDir(near * c, near * s, d); const T0 = A.surfT(d[0], d[1], d[2], 0), fold = Math.sin(th * 11 + 2 * Math.sin(th * 3)) * .5 + Math.sin(th * 23 + 1.3 * Math.sin(th * 5)) * .25, lift = .1 + .32 * Math.min(1, k / 2) + fold * Math.min(1.5, out * .16) + .12 * Math.sin(out * 2.1 + th * 6);
      const q = Math.min(1, Math.max(0, (a - hem - 1.5) / 9)), w = q * q * (3 - 2 * q), rr = a - 1, B = 5.5 + out * .55;
      for (let j = 0; j < 3; j++) { const on = d[j] * (T0 + lift), flat = c0[j] + (A.U0[j] * c + A.V0[j] * s) * rr * 1.15 + back.getComponent(j) * (B + fold * 1.1); P.push(lerp(on, flat, w)); }
    }
    for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) { const a = k * (S + 1) + i; I.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x2f6796, roughness: .86, sheen: .6, sheenColor: new THREE.Color(0x6fb0e6), sheenRoughness: .6, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; this.head.add(m); this.drape = m;
  }

  buildProps() {
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .035, 10, 48), new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: .9, depthTest: false, toneMapped: false })); this.ring.renderOrder = 9; this.head.add(this.ring);
    this.clipMat = new THREE.MeshPhysicalMaterial({ color: 0x2f9be0, roughness: .35, clearcoat: .6 }); this.clips = new THREE.Group(); this.head.add(this.clips);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(235,240,245,.55)'); gr.addColorStop(1, 'rgba(235,240,245,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c);
    this.smoke = Array.from({ length: 34 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); s.userData.l = 0; this.scene.add(s); return s; }); this.smokeN = 0; this.smokeT = 0;
    // corner hooks that hold the raised flap once the second arm has it
    this.hold = new THREE.Group(); this.hold.visible = false; this.head.add(this.hold);
  }
  addClip(c) {
    const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, 0, .26, -.5, Math.PI + .5); s.absarc(0, 0, .16, Math.PI + .5, -.5, true); const e = new THREE.ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 16 }); e.translate(0, 0, -.21);
    const m = new THREE.Mesh(e, this.clipMat); m.castShadow = true; g.add(m); const i = clamp(c.k, 1, 158), a = A.INCISION[i - 1], b = A.INCISION[i + 1], tu = b[0] - a[0], tv = b[1] - a[1], l = Math.hypot(tu, tv), p = A.uvPoint(c.u - tv / l * .13, c.v + tu / l * .13, .1, [0, 0, 0]), n = new THREE.Vector3(...A.normalAt(p, [0, 0, 0])), z = new THREE.Vector3(); for (let j = 0; j < 3; j++) z.setComponent(j, (tu * A.U0[j] + tv * A.V0[j]) / l);
    z.addScaledVector(n, -z.dot(n)).normalize(); const X = new THREE.Vector3().crossVectors(n, z); g.matrix.makeBasis(X, n, z); g.quaternion.setFromRotationMatrix(g.matrix); g.position.set(...p); this.clips.add(g);
  }
  clear() { this.clips.clear(); this.drawMarks([null, null]); }

  size(w, h, dpr) { this.r.setPixelRatio(this.lite?Math.min(.7,dpr):dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.fit = w / h < 1.05 ? 1.12 / Math.sqrt(w / h) : 1; this.cam.updateProjectionMatrix(); }
  pickUV(nx, ny, depth, out) { // screen point -> operative-site chart, by sphere-tracing the head itself
    this.ray.setFromCamera({ x: nx, y: ny }, this.cam); this.inv.copy(this.head.matrixWorld).invert(); const o = this.ray.ray.origin.applyMatrix4(this.inv), d = this.ray.ray.direction.transformDirection(this.inv); let t = 8;
    for (let i = 0; i < 80; i++) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, s = A.headSDF(x, y, z) + depth; if (s < .004) { A.pointUV(x, y, z, out); return Math.hypot(out[0], out[1]) < 9; } t += s * .93; if (t > 90) return false; }
    return false;
  }
  toScreen(p, w, h) { this.v.set(...p).applyMatrix4(this.head.matrixWorld).project(this.cam); return [(this.v.x + 1) / 2 * w, (1 - this.v.y) / 2 * h]; }

  render(sim, dt) {
    const e = this.eye, v = this.view, k = 1 - Math.exp(-dt * 9), U = this.U; for (const i in v) e[i] += (v[i] - e[i]) * k;
    const D = e.dist * this.fit; this.cam.position.set(this.site.x + e.x + D * Math.sin(e.yaw) * Math.cos(e.pitch), this.site.y + e.y + D * Math.sin(e.pitch), this.site.z + D * Math.cos(e.yaw) * Math.cos(e.pitch)); this.cam.lookAt(this.site.x + e.x, this.site.y + e.y, this.site.z);
    this.upTick += dt; if (sim.tissue.dirty && this.upTick > .03) { this.upTick = 0; sim.tissue.pack(); this.tex.image.data = sim.tissue.tex; this.tex.needsUpdate = true; }
    const P = sim.patient, ph = P.phase; U.uTime.value += dt; U.uOpen.value = sim.flap; U.uLift.value = sim.lift; U.uPulse.value = Math.exp(-(((ph - .42) / .12) ** 2)) + .5 * Math.sin(P.time * 1.5);
    this.flap.visible = sim.flap > .004; if (this.flap.visible) poseFlap(this.flapBones, sim.flap, sim.flapV);
    const ch = this.chip; ch.visible = sim.lift > .004 && sim.lift < 1; if (ch.visible) { const l = sim.lift; ch.position.set(...A.N0).multiplyScalar(l * 5).addScaledVector(this.w.set(...A.V0), l * l * 9).addScaledVector(this.w.set(...A.U0), -l * l * 9); ch.rotation.x = -l * .5; }
    while (this.clips.children.length < sim.clips.length) this.addClip(sim.clips[this.clips.children.length]);
    const I = this.inst.update(sim, dt), J = I.root; J.updateMatrixWorld(true);
    this.right.solve(this.v.set(0, sim.tool === T.drill ? 11.4 : sim.tool === T.saw ? 8.8 : 12.6, 0).applyMatrix4(J.matrixWorld), 1 - Math.exp(-dt * 30));
    // second arm: parks, then takes the flap edge once it is raised
    if (sim.phase >= 4 && sim.flap > .9) { this.flapBones[6].getWorldPosition(this.v); this.v.add(this.w.set(-1.2, -1.2, 1)); } else this.v.set(-13, -9, 1); this.left.solve(this.v, 1 - Math.exp(-dt * 3));
    const g = sim.mode === 3 ? null : sim.target_uv(); this.ring.visible = !!g && this.hints !== false; if (g) { const p = A.uvPoint(g[0], g[1], (sim.base || 0) - .06, [0, 0, 0]), n = A.normalAt(p, [0, 0, 0]); this.ring.position.set(...p); this.ring.quaternion.setFromUnitVectors(this.w.set(0, 0, 1), this.v.set(...n)); this.ring.scale.setScalar(1 + .12 * Math.sin(U.uTime.value * 5)); }
    this.smokeT -= dt; if (sim.tool === T.cautery && sim.engaged && sim.temp > 58 && this.smokeT < 0) { this.smokeT = .07; const s = this.smoke[this.smokeN++ % this.smoke.length]; s.userData.l = 1; s.position.set(...sim.tip).applyMatrix4(this.head.matrixWorld); s.userData.s = Math.random() * 6; }
    for (const s of this.smoke) { const l = s.userData.l; if (l > 0) { s.userData.l -= dt * .55; s.position.y += dt * 3.4; s.position.x += dt * Math.sin(s.userData.s + l * 7) * .7; s.scale.setScalar(.5 + (1 - l) * 2.6); s.material.opacity = Math.max(0, l) * .38; } else s.material.opacity = 0; }
    this.skel.visible = this.bones && this.flap.visible; this.r.render(this.scene, this.cam);
  }
  setBones(on) { this.bones = on; this.head.traverse(o => { if (o.userData.joint && !o.userData.ax) { o.userData.ax = new THREE.AxesHelper(1.6); o.userData.ax.material.depthTest = false; o.userData.ax.renderOrder = 10; o.add(o.userData.ax); } if (o.userData.ax) o.userData.ax.visible = on; }); for (const m of [this.right.up, this.right.fore, this.left.up, this.left.fore, this.right.cuff, this.left.cuff]) { if (!m.userData.ax) { m.userData.ax = new THREE.AxesHelper(3); m.userData.ax.material.depthTest = false; m.userData.ax.renderOrder = 10; m.add(m.userData.ax); } m.userData.ax.visible = on; } }
}
return { TONES, Stage };
})();

// main.js: operator interface. Pointer in, pictures and sound out.
const { Executive, clamp, HZ } = FSW;
const { Sim, TOOLS, T, PHASES, MODES, selfTest } = SIM;
const { Stage, TONES } = SCN;

const $ = i => document.getElementById(i), txt = (i, s) => { const e = $(i); if (e.textContent !== s) e.textContent = s; };
// Handoff from anatomy.html / ekg.html: ?procedure=&structure=&landmark=&from=
const qs = new URLSearchParams(location.search), clean = k => (qs.get(k) || '').slice(0, 80) || null;
const HANDOFF = { track: 'cranial', proxy:clean('proxy'),landmarkNote:clean('landmarkNote'), procedure: clean('procedure') || clean('proc') || 'craniotomy', structure: clean('structure') || 'parietotemporal_field', landmark: clean('landmark'), from: clean('from') };
let sim, exec, stage, seed = 1989, source = 'pointer_synthetic', dragging = null, micro = false, shown = 0;

const coach=liveVoice($('speak'),$('say')), proxyNote=noteFor(qs);
$('launchOr').href=buildSuiteUrl('./operating-room.html',{from:'cranial',procedure:'craniotomy'});
const graded=new WeakMap(), params=new URLSearchParams(location.search);
if(!params.has('seed'))params.set('seed',new URLSearchParams(location.hash.slice(1)).get('seed')||'1989');
const first=parseAssignment(params);
for(const [id,v] of Object.entries(CASES))$('case').add(new Option(v.label,id,false,first.key===id));
for(const [id,v] of Object.entries(FAULTS))$('fault').add(new Option(v,id,false,first.fault===id));
$('seed').value=params.get('seed').slice(0,64);$('after').value=first.after;
function assignment(){
  return parseAssignment(new URLSearchParams(['case','fault','after','seed'].map(id=>[id,$(id).value])));
}
function assignmentURL(){
  const url=new URL(location.href);url.hash='';
  for(const id of ['case','fault','after','seed'])url.searchParams.set(id,$(id).value);
  return url.href;
}
$('apply').onclick=()=>{if(!$('case').reportValidity()||!$('after').reportValidity()||!$('seed').reportValidity())return;
  try{history.replaceState(null,'',assignmentURL());}catch{}
  $('dsys').close();start();};
$('assign').onclick=async()=>{const t=assignmentURL();$('share').value=t;$('share').hidden=false;
  try{await navigator.clipboard.writeText(t);$('deviceState').textContent='Assignment link copied.';}catch{$('share').select();}};
$('inject').onclick=()=>{if(sim.training.inject(sim,$('fault').value)){$('dsys').close();$('auto').setAttribute('aria-pressed','false');}else $('deviceState').textContent='Choose a complication and use an active session.';};
$('respond').onclick=()=>sim.training.respond(sim);
function pressure(v,label){
  if(!Number.isFinite(v))return;
  sim.cmd.level=TOOLS[sim.tool].max*clamp(v,0,1);source=label;txt('src',label);level();
}
const pollDevice=deviceControls({ui:$,get:()=>sim,update:pressure});
function stylus(e){const v=pressureFraction(e.pointerType,e.pressure);if(v!==null)pressure(v,e.pointerType+' pressure');}

function guide(){if(!sim||sim.phase===7)return;
  const t=TOOLS[sim.tool],p=PHASES[sim.phase];
  coach.say('Practice stage '+(sim.phase+1)+' of seven. '+p.name+'. '+p.goal+'. Your simulated instrument is '+t.name+'. '+t.note+'. '+proxyNote);
}
function evaluateRun(result){
  if(!graded.has(sim)){
    const pct=Math.round(result.pct);
    const assisted=sim.autoFrames>0||sim.guided||source==='pointer_synthetic';
    const completed=!!sim.done&&!sim.manualEnd&&!sim.training.breaches&&!sim.training.hold&&!sim.training.late;
    const factor=result.factor;
    const checks=result.rows.map(([name,v])=>({name,earned:v*factor,max:5}));
    const text=(completed?'All stages complete. ':'Manual stop or incomplete stages. ')+(sim.autoFrames?'Autopilot used. ':'')+(assisted?'':'Independent attempt. ');
    const saved=recordSkillEvent('or',{id:'cranial_seven',score:pct,checks,assisted,
      firstTryQualified:completed&&!sim.m.dura&&!assisted,meta:{track:'cranial',landmark:HANDOFF.landmark,autopilotFrames:sim.autoFrames},feedback:text});
    graded.set(sim,'Howard · '+pct+'%. '+text+saved.last.assessment.status+'. '+proxyNote);
  }
  const comment=document.createElement('p');comment.textContent=graded.get(sim);$('deb').prepend(comment);
  reviewPanel({root:$('review'),sim,result,stage,tools:TOOLS,THREE,A,assisted:sim.autoFrames>0||sim.guided||source==='pointer_synthetic'});
  $('d1').textContent='Export NDJSON · '+sim.training.config.seed;
  coach.say(comment.textContent+' '+result.rows.map(([label,n,reason])=>label+' '+n.toFixed(1)+' out of five. '+reason+'.').join(' '));
}
function toast(e) { if(e.kind==='warn')coach.say(e.text); const t = $('toast'); t.textContent = e.text; t.className = e.kind; t.style.opacity = 1; shown = 3.6; }
function start() {
  const spec=assignment();seed=spec.seed;source='pointer_synthetic';
  if(stage.reviewCursor)stage.reviewCursor.visible=false;
  Object.assign(stage.view,{x:.9,y:-1.1,dist:31,yaw:.1,pitch:.03});
  sim = new Sim(seed,{assignment:spec});txt('caseLabel',CASES[spec.key].label+' · Seed '+spec.seed);
  ECG.fill(0);FN.fill(0);FS.fill(0);ei=fi=lastPh=0; exec = new Executive(() => sim.step()); sim.assist.tremor = $('atr').checked; sim.assist.clutch = $('acl').checked;
  sim.guided=$('ahi').checked||sim.assist.tremor||sim.assist.clutch;
  const currentRun=sim;
  sim.on = e => { if (e.kind === 'phase') { paintSteps(); stage.drawMarks(sim.marks); if (e.phase === 7) setTimeout(()=>{if(sim===currentRun)debrief();}, 700); else {guide();if (!sim.auto && e.phase) sound('step');} } else { toast(e); if (e.kind !== 'info') sound(e.kind); if (sim.phase < 1) stage.drawMarks(sim.marks); } };
  stage.clear(); $('auto').setAttribute('aria-pressed', false); paintSteps(); syncTool(true);
}

// ---------- panels
$('tools').innerHTML = TOOLS.map((t, i) => `<button data-i="${i}" title="Key ${i + 1}">${t.name}<small>${t.note}</small></button>`).join('') + '<button id="fin">Finish and debrief</button>';
$('tools').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { stopAuto(); sim.pick(+b.dataset.i); syncTool(); } };
const NEED = ['Verify pterion and superior temporal line', 'Incise skin and galea to 4.0 mm', 'Control scalp bleeders', 'Raise and hold the scalp flap', 'Drill four burr holes', 'Cut and lift the bone flap', 'Inspect the dura, seal and clear'];
function paintSteps() {
  $('steps').innerHTML = NEED.map((n, i) => `<li class="${sim.phase > i ? 'ok' : sim.phase === i ? 'now' : ''}"><span>${n}</span>${sim.phase === i ? '<i><u id="pg" data-preset="bb0"></u></i>' : ''}</li>`).join('');
  $('crumb').innerHTML = PHASES.slice(0, 7).map((p, i) => i === sim.phase ? `<b>${p.name}</b>` : `<span class="${i < sim.phase ? 'ok' : ''}">${p.name}</span>`).join('<span>→</span>');
  const want = PHASES[sim.phase].tool; document.querySelectorAll('#tools [data-i]').forEach(b => b.classList.toggle('next', +b.dataset.i === want));
}
let lastTool = -1;
function syncTool(force) {
  if (sim.tool === lastTool && !force) return; lastTool = sim.tool; guide(); const t = TOOLS[sim.tool];
  document.querySelectorAll('#tools [data-i]').forEach(b => { b.classList.toggle('on', +b.dataset.i === sim.tool); b.setAttribute('aria-pressed', +b.dataset.i === sim.tool); });
  txt('fl', t.unit === 'W' ? 'Power' : t.unit === 'mmHg' ? 'Vacuum' : 'Hand force'); $('band').style.left = t.lo / t.max * 100 + '%'; $('band').style.width = (t.hi - t.lo) / t.max * 100 + '%'; level();
}
const fmt = (v, u) => `${v.toFixed(u === 'N' ? (v < 5 ? 2 : 1) : 0)} ${u}`;
function level() { const t = TOOLS[sim.tool]; $('lv').value = sim.cmd.level / t.max * 100; txt('fv', fmt(sim.cmd.level, t.unit)); }
$('lv').oninput = e => { stopAuto(); const t = TOOLS[sim.tool]; sim.cmd.level = e.target.value / 100 * t.max; txt('fv', fmt(sim.cmd.level, t.unit)); };
const nudge = d => { const t = TOOLS[sim.tool]; stopAuto(); sim.cmd.level = clamp(sim.cmd.level + d * t.max, 0, t.max); level(); };

// ---------- operator input: left or touch works, right button or two fingers orbits
const cv = $('stage'), pts = new Map(), uv = [0, 0]; let orbit = null;
function aim(e) { const r = cv.getBoundingClientRect(); if (stage.pickUV((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, sim.base || 0, uv)) { sim.cmd.u = uv[0]; sim.cmd.v = uv[1]; return true; } return false; }
function stopAuto() { if (sim.auto) { sim.auto = false; sim.cmd.engage = false; $('auto').setAttribute('aria-pressed', false); } }
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size > 1 || e.button) { orbit = true; sim.cmd.engage = false; dragging = null; return; }
  stopAuto(); if (!aim(e)) { orbit = true; return; }
  dragging = e.pointerId; $('src').textContent = { mouse: 'Mouse', touch: 'Touch', pen: 'Pen, pressure' }[e.pointerType] || 'Pointer'; sim.pos[0] = sim.cmd.u; sim.pos[1] = sim.cmd.v; sim.lpU.reset(sim.cmd.u); sim.lpV.reset(sim.cmd.v); sim.vel.fill(0); sim.d = Math.max(sim.d, -2.5); sim.cmd.engage = true; source='pointer_synthetic';stylus(e);
});
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId);
  if (orbit && p) {
    const dx = e.clientX - p[0], dy = e.clientY - p[1], V = stage.view;
    if (pts.size === 2) { const o = [...pts.entries()].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 5) V.dist = clamp(V.dist * d0 / d1, 13, 60); }
    const k = pts.size === 2 ? .003 : .006; V.yaw = clamp(V.yaw - dx * k, -1.2, 1.2); V.pitch = clamp(V.pitch + dy * k, -.7, 1.1); p[0] = e.clientX; p[1] = e.clientY; return;
  }
  if (sim.auto || orbit) return;
  if (dragging === null || dragging === e.pointerId) aim(e);
  if(dragging===e.pointerId)stylus(e);
});
const up = e => { pts.delete(e.pointerId); if (dragging === e.pointerId) { dragging = null; sim.cmd.engage = false; } if (!pts.size) orbit = null; };
cv.addEventListener('lostpointercapture',up);
function releaseInput(){dragging=null;pts.clear();orbit=null;if(sim)sim.cmd.engage=false;}
addEventListener('blur',releaseInput);document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseInput();buz?.g.gain.setTargetAtTime(0,ac.currentTime,.01);buz?.air.gain.setTargetAtTime(0,ac.currentTime,.01);}});
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || e.shiftKey) stage.view.dist = clamp(stage.view.dist * (1 + (e.deltaY || e.deltaX) * .0012), 13, 60); else nudge(-Math.sign(e.deltaY) * .025); }, { passive: false });
addEventListener('keydown', e => { if (e.target.matches('input,select') || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey) return; const n = +e.key; if (n >= 1 && n <= 8) { stopAuto(); sim.pick(n - 1); syncTool(); } else if (e.key === 'a') $('auto').click(); else if (e.key === 'm') $('micro').click(); else if (e.key === 'ArrowUp') nudge(.025); else if (e.key === 'ArrowDown') nudge(-.025); });
const toggle = (id, f) => $(id).onclick = () => { const on = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', on); f(on); };
toggle('auto', on => { if (sim.mode === 3) { $('auto').setAttribute('aria-pressed', false); return debrief(); } sim.auto = on; sim.ap = {}; sim.cmd.engage = false; });
toggle('micro', on => { micro = on; stage.view.dist = on ? 18 : 31; }); toggle('bones', on => stage.setBones(on)); toggle('snd', on => audio(on));
$('new').onclick = start; $('sys').onclick = () => $('dsys').showModal(); document.addEventListener('click', e => { if (e.target.closest('[data-x]')) e.target.closest('dialog').close(); });
$('atr').onchange = e => sim.assist.tremor = e.target.checked; $('acl').onchange = e => sim.assist.clutch = e.target.checked; $('ahi').onchange = e => stage.hints = e.target.checked; $('tone').onchange = e => stage.U.uTone.value.set(TONES[e.target.value]);
$('fenc').onclick = () => sim.fault('enc'); $('flnk').onclick = () => { sim.fault('link'); $('dsys').close(); }; $('fclr').onclick = () => { sim.enc.clear(); sim.linkOut = 0; sim.wdt = 0; };

// ---------- export
const meta = () => ({ session: { ...HANDOFF, seed, case:sim.training.config.key,fault:sim.training.config.fault,after:sim.training.config.after,events:sim.training.events,assisted:sim.guided||sim.autoFrames>0||source==="pointer_synthetic",assist: sim.assist, autopilot_frames: sim.autoFrames }, source, exported: new Date().toISOString() });
async function save(name, data, type) {
  try { const d = window.claude?.use && await window.claude.use('downloads'); if (d) { await d.save({ filename: name, data: new Blob([data], { type }) }); return; } } catch (e) { return toast({ kind: 'warn', text: 'The file was not saved' }); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const metrics = () => { const s = sim.score(), m = sim.m; return { score_pct: +s.pct.toFixed(1), scales: Object.fromEntries(s.rows.map(r => [r[0], +r[1].toFixed(2)])), tear_risk_pct: +m.tear.toFixed(1), tremor_mm_s: +m.trem.toFixed(3), jerk_m_s3: +m.jerk.toFixed(3), path_cm: +(m.path / 10).toFixed(1), path_economy_pct: +(m.econ * 100).toFixed(1), blood_loss_ml: +sim.patient.loss.toFixed(1), peak_force_n: +m.peak.toFixed(2) }; };
async function exportRecording(type){
  const rec=sim.rec,samples=rec.b.slice(0,Math.min(rec.n,rec.cap)*rec.w);
  if(!rec.n){toast({kind:'warn',text:'Record a frame before exporting.'});return;}
  try{
    const {encoded}=await work({type,cap:rec.cap,n:rec.n,samples,meta:meta(),metrics:metrics()},[samples.buffer]);
    await save('blueback-craniotomy.'+type,encoded,type==='ndjson'?'application/x-ndjson':'application/json');
  }catch(e){toast({kind:'warn',text:e.message});}
}
$('nd').onclick=()=>exportRecording('ndjson');$('js').onclick=()=>exportRecording('json');
// ---------- sound: the pitch of the drill and the beep carry information
let ac = null, buz = null;
function audio(on) { if (!on) { ac?.close(); ac = buz = null; return; } if(!globalThis.AudioContext){$('snd').setAttribute('aria-pressed','false');return;}
  ac = new AudioContext(); const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; o.connect(f).connect(g).connect(globalThis.BBAxiom?.output(ac) ?? ac.destination); o.start(); const buffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const hiss=ac.createBufferSource(),air=ac.createGain(),filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1400;
  hiss.buffer=buffer;hiss.loop=true;air.gain.value=0;hiss.connect(filter).connect(air).connect(globalThis.BBAxiom?.output(ac) ?? ac.destination);hiss.start();
  buz = {o,g,air}; }
function beep(f, d, v) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(globalThis.BBAxiom?.output(ac) ?? ac.destination); o.start(); o.stop(t + d); }
function sound(k) { if (k === 'good') beep(880, .14, .07); else if (k === 'warn') { beep(220, .22, .12); } else if (k === 'step') { beep(660, .12, .08); setTimeout(() => beep(990, .2, .08), 110); } }

// ---------- instruments and traces
function fitC(c) { const w = c.clientWidth, h = +c.getAttribute('height') > 200 ? 96 : c._h || (c._h = +c.getAttribute('height')), r = Math.min(2, devicePixelRatio || 1); if (c._w !== w) { c._w = w; c.width = w * r; c.style.height = h + 'px'; c.height = h * r; } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return [x, w, h]; }
const ECG = new Float32Array(480), FN = new Float32Array(360), FS = new Float32Array(360); let ei = 0, fi = 0, lastPh = 0;
function trace(x, w, h, buf, head, lo, hi, col) { const n = buf.length; x.strokeStyle = col; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i < n; i++) { const v = buf[(head + i) % n], X = i / (n - 1) * w, Y = h - (v - lo) / (hi - lo) * h; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
const grid = (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#20394a'; x.lineWidth = 1; x.beginPath(); for (let i = 1; i < 8; i++) { x.moveTo(w * i / 8, 0); x.lineTo(w * i / 8, h); } for (let i = 1; i < 4; i++) { x.moveTo(0, h * i / 4); x.lineTo(w, h * i / 4); } x.stroke(); };
function plots() {
  let [x, w, h] = fitC($('ecg')); if (w) { grid(x, w, h); trace(x, w, h, ECG, ei, -.45, 1.25, '#58dd8c'); }
  [x, w, h] = fitC($('scope')); if (!w) return; const top = Math.max(3, sim.tool === T.drill ? 20 : 3); grid(x, w, h); trace(x, w, h, FN, fi, -top * .05, top, '#7fd4ff'); trace(x, w, h, FS, fi, -top * .05, top, '#b9c8d0'); x.font = '13px "Saira Semi Condensed",sans-serif'; x.fillStyle = '#7fd4ff'; x.fillText('Normal', 6, 14); x.fillStyle = '#b9c8d0'; x.fillText('Shear', 54, 14); x.fillStyle = '#9db4c1'; x.fillText(top + ' N', w - 28, 14);
}
function nav() { // lateral radiograph-style map, traced from the same head model
  const out = (d) => { let s = ''; for (let i = 0; i <= 120; i++) { const a = i / 120 * 2 * Math.PI, t = A.surfT(Math.cos(a), Math.sin(a), 0, d); s += (i ? 'L' : 'M') + (Math.cos(a) * t).toFixed(2) + ' ' + (-Math.sin(a) * t).toFixed(2); } return s; }, P = (u, v) => { const p = A.uvPoint(u, v, 0, [0, 0, 0]); return p[0].toFixed(2) + ' ' + (-p[1]).toFixed(2); }, L = c => 'M' + c.map(q => P(...q)).join('L'), pt = P(...A.PTERION).split(' ');
  $('nav').innerHTML = `<g fill="none" stroke-linecap="round"><path d="${out(0)}" fill="#13212b" stroke="#48606e" stroke-width=".12"/><path d="${out(.5)}" fill="#9fb0ba" fill-opacity=".28" stroke="#dfe9ee" stroke-width=".22"/><path d="${out(1.15)}" fill="#22313b" stroke="#7d929e" stroke-width=".1"/>
  <path d="M${pt[0]} ${pt[1]}C3.2 -4 2.6 -6.5 1.6 -8.6M${pt[0]} ${pt[1]}C1.5 -3.8 -3.5 -3.6 -5.6 .8M-9.3 -3.4C-8 -2 -7 -1 -5.6 .8" stroke="#e7f0f4" stroke-width=".16"/><path d="M3 1.6C2.6 -.6 2 -2.6 .2 -4.4M2.3 -1.6C.6 -1.8 -1.6 -2.4 -3.6 -3.6M1.4 -3.2C2 -4.4 2.2 -5.6 1.8 -6.8M-1 -2.4C-1.6 -4 -2.6 -5.2 -3.8 -5.8" stroke="#e0605a" stroke-width=".16"/>
  <path d="${L(A.TEMPORAL_LINE)}" stroke="#ffc861" stroke-width=".16" stroke-dasharray=".1 .4"/><path d="${L(A.INCISION)}" stroke="#b9a2ff" stroke-width=".22"/><circle cx="${pt[0]}" cy="${pt[1]}" r=".42" stroke="#ffc861" stroke-width=".2"/></g><g fill="#e6f0f5" font-size=".95"><text x="${+pt[0] + .7}" y="${+pt[1] + .3}">Pterion</text><text x="-8.6" y="-7.9" fill="#ffc861" transform="rotate(0)"> </text></g><g id="nd1"><circle r=".5" fill="#7fd4ff"/><path d="M-1.3 0H1.3M0-1.3V1.3" stroke="#7fd4ff" stroke-width=".12"/></g>`;
  createRadarHazardKit($('nav'),P).mount();
}
function hud() {
  const run=sim.training,active=run.hold,tool=TOOLS[sim.tool],guard=run.guard;
  $('emergency').hidden=!active;
  if(active){$('auto').setAttribute('aria-pressed','false');txt('crisis',FAULTS[active.type]+'. '+(active.type==='swelling'?'Pause and call the team.':'Select suction or cautery and call the team.')+' '+Math.max(0,active.deadline-sim.time).toFixed(1)+' s');}
  const state=guard?(guard.tearRisk>.65?'TEAR RISK':guard.outOfBand?'OUT OF BAND':'IN BAND'):'Ready';
  txt('guard',tool.lo+'–'+tool.hi+' '+tool.unit+' · '+state);
  $('guard').dataset.risk=guard?.tearRisk>.65?'high':guard?.outOfBand?'watch':'low';
  txt('zoneInfo',run.breaches+' proximity events · pool '+Math.round(run.hemo.state.pool)+' mL'+(run.hemo.state.criticalBleed?' · score capped':''));
  const pos=A.uvPoint(sim.pos[0],sim.pos[1],0,[0,0,0]);$('radarTip').setAttribute('cx',pos[0]);$('radarTip').setAttribute('cy',-pos[1]);
  const P = sim.patient, m = sim.m, t = TOOLS[sim.tool], s = Math.floor(sim.time), L = P.loss;
  txt('hr', `${P.hr.toFixed(0)} bpm`); txt('bp', `${P.sys.toFixed(0)}/${P.dia.toFixed(0)}`); txt('sp', `${P.spo2.toFixed(0)}%`); txt('bl', `${L.toFixed(0)} mL`); txt('et', `${P.etco2.toFixed(0)} mmHg`);
  txt('nf', `${sim.fn.toFixed(2)} N`); txt('sf', `${sim.fs.toFixed(2)} N`); txt('tr', `${m.tear.toFixed(0)}%`); txt('ti', `${m.trem.toFixed(2)} mm/s`); txt('pe', `${(m.econ * 100).toFixed(1)}%`); txt('pl', `${(m.path / 10).toFixed(1)} cm`); txt('mj', `${m.jerk.toFixed(2)} m/s³`); txt('fr', sim.rec.n.toLocaleString('en-US'));
  txt('clk', `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`); txt('sp1', sim.phase ? sim.score().pct.toFixed(1) + '%' : '--');
  const g = sim.phase === 5 && sim.prog.kerf > .985 ? 'Take the retractor and drag the bone flap off' : PHASES[sim.phase].goal, w = sim.phase === 5 && sim.prog.kerf > .985 ? T.retractor : PHASES[sim.phase].tool; txt('goal', (sim.auto ? 'Autopilot: ' : '') + g);
  document.querySelectorAll('#tools [data-i]').forEach(b => b.classList.toggle('next', +b.dataset.i === w && sim.phase < 7));
  const on = sim.tissue.bleeders.filter(b => b.on).length, pg = $('pg'); if (pg) pg.style.width = 100 * [sim.marks.filter(Boolean).length / 2, sim.prog.cut / .945, 1 - on / 8, sim.flap, sim.prog.burr, Math.min(sim.prog.kerf, .9) + sim.lift * .1, 1 - on / 3][sim.phase] + '%';
  const q = A.uvPoint(sim.pos[0], sim.pos[1], 0, [0, 0, 0]); $('nd1')?.setAttribute('transform', `translate(${q[0].toFixed(2)} ${(-q[1]).toFixed(2)})`);
  if ($('dsys').open) $('lanes').innerHTML = [['Mode', MODES[sim.mode]], ['Frame', sim.frame], ['Step rate', HZ + ' Hz, physics ×4'], ['CPU load', (exec.load * 100).toFixed(0) + '%'], ['Overruns', exec.overruns], ['Pointing error', (sim.att.err * 57.3).toFixed(1) + '°'], ...['A', 'B', 'C'].map((n, i) => ['Encoder ' + n, sim.enc.ok[i] ? '<b class="ok">Voting</b>' : '<b class="bad">Isolated</b>'])].map(r => `<div><span class="dim">${r[0]}</span><span>${r[1]}</span></div>`).join('');
  syncTool(); if (sim.auto) level();
}
function callouts(w, h) {
  const show = sim.d > -8.6 && sim.mode !== 3, f = $('tf'), d = $('td'); f.hidden = d.hidden = !show; f.style.display = d.style.display = show ? '' : 'none'; $('lp').setAttribute('d', ''); if (!show) return;
  const t = TOOLS[sim.tool], [x, y] = stage.toScreen(sim.tip, w, h), ci = sim.tool === T.cautery, val = ci ? sim.temp : sim.fn, safe = ci ? sim.temp < 95 : sim.fn <= t.hi * 1.02;
  f.firstChild.data = ci ? 'Tip temperature' : 'Force'; f.lastChild.textContent = ci ? `${val.toFixed(0)} °C  ${sim.temp > 98 ? 'charring' : sim.temp > 60 ? 'sealing' : 'heating'}` : `${val.toFixed(2)} N  ${safe ? 'safe' : 'too high'}`; f.lastChild.style.color = safe ? 'var(--gr)' : 'var(--rd)';
  const dp = sim.tool === T.scalpel || sim.tool === T.drill; d.style.display = dp ? '' : 'none'; d.lastChild.textContent = `${sim.depth.toFixed(1)} / ${sim.tool === T.drill ? '6.5' : '4.0'} mm  ${sim.layer}`;
  const W = 150, left = x + 70 + W > w, X = left ? x - 60 - W : x + 60, Y = clamp(y - 20, 60, h - 110); f.style.transform = `translate(${X}px,${Y}px)`; d.style.transform = `translate(${X}px,${Y + 54}px)`; const E = left ? X + W : X; $('lp').setAttribute('d', `M${x} ${y}L${E} ${Y + 20}${dp ? `M${x} ${y}L${E} ${Y + 74}` : ''}`);
}
function debrief() {
  const s = sim.score(), m = metrics();
  $('deb').innerHTML = `<div data-preset="bb1"><div id="pct">${s.pct.toFixed(0)}%</div><p data-preset="bb2">${sim.manualEnd ? 'Manual stop. Practice review only.' : sim.done ? 'All seven steps complete.' : `Stopped at step ${Math.min(7, sim.stopAt + 1)} of 7, so the total is scaled to the steps finished.`} ${sim.autoFrames > 0 ? `Autopilot flew ${(sim.autoFrames / sim.frame * 100).toFixed(0)}% of it.` : 'Flown by hand.'}</p></div>${s.rows.map(r => `<div class="sc"><b>${r[0]}</b><span>${r[1].toFixed(1)} / 5</span><i><u data-fill="${r[1] * 20}"></u></i><small>${r[2]}</small></div>`).join('')}<p class="dim">Tear risk ${m.tear_risk_pct}%, peak hand force ${m.peak_force_n} N, path ${m.path_cm} cm, run hash ${sim.hash()}. ${HANDOFF.landmark ? 'Opened from landmark: <span id="hl"></span>. ' : ''}Practice score only: it is modelled on OSATS scales but has not been validated, and the tissue values are tuned for teaching.</p><div class="btns"><button id="d1">Save NDJSON</button><button id="d2">Save JSON</button><button id="d3">Operate again</button><button data-x>Close</button></div>`;
  for(const bar of $('deb').querySelectorAll('[data-fill]')) bar.style.width=bar.dataset.fill+'%';
  evaluateRun(s); if ($('hl')) $('hl').textContent = HANDOFF.landmark; $('d1').onclick = $('nd').onclick; $('d2').onclick = $('js').onclick; $('d3').onclick = () => { $('ddeb').close(); start(); }; if (!$('ddeb').open) $('ddeb').showModal();
}
$('fin').onclick = () => { if (sim.mode === 3) return debrief(); sim.manualEnd=true; sim.stopAt = sim.phase; sim.finish(); };

// ---------- main loop
let last = 0, ht = 0, pt = 0, slow = 0, dpr = Math.min(2, devicePixelRatio || 1);
function resize() { const r = $('view').getBoundingClientRect(); if (r.width) stage.size(r.width, r.height, dpr); }
function frame(now) {
  const dt = clamp((now - last) / 1000, .001, .25); last = now;
  const paused = document.hidden||document.querySelector('dialog[open]');if(!paused)pollDevice(); if (!paused) { const n = exec.advance(dt); for (let i = 0; i < n >> 1; i++) { ECG[ei] = sim.patient.ecg((sim.patient.phase + i * .004) % 1); ei = (ei + 1) % ECG.length; FN[fi] = sim.fn; FS[fi] = sim.fs; fi = (fi + 1) % FN.length; } }
  if (sim.patient.phase < lastPh) beep(520 + (sim.patient.spo2 - 90) * 22, .07, .05); lastPh = sim.patient.phase;
  if (buz) { const engaged=sim.engaged&&!paused&&sim.mode!==3;
    const load=clamp((sim.z||0)/sim.boneMm,0,1);
    buz.air.gain.setTargetAtTime(engaged&&sim.tool===T.suction?.04*sim.cmd.level/120:0,ac.currentTime,.025);
    const c = engaged && [T.drill, T.saw, T.cautery].includes(sim.tool); buz.g.gain.setTargetAtTime(c ? .035 : 0, ac.currentTime, .03); buz.o.frequency.setTargetAtTime(sim.tool===T.cautery?1100+sim.temp:sim.tool===T.saw?350-sim.fn*8:Math.max(90,395-sim.fn*10-(load>.65?45:0)-(load>.9?55:0)), ac.currentTime, .05); }
  stage.render(sim, dt); const v = $('view'); callouts(v.clientWidth, v.clientHeight);
  if ((ht += dt) > .1) { ht = 0; hud(); } if ((pt += dt) > .05) { pt = 0; plots(); } if (shown > 0 && (shown -= dt) <= 0) $('toast').style.opacity = 0;
  slow = slow * .95 + dt * .05; if (slow > .034 && dpr > .75) { dpr = Math.max(.75, dpr * .8); slow = .016; resize(); }
  requestAnimationFrame(frame);
}
for(const id of ['atr','acl','ahi'])$(id).addEventListener('change',()=>{if(sim&&$(id).checked)sim.guided=true;});
function boot() {
  try { stage = new Stage(cv); } catch (e) { $('load').textContent = 'This simulator needs WebGL, which this browser has turned off.'; console.error(e); return; }
  $('bit').innerHTML = selfTest().map(r => `<div><span>${r.n} <span class="dim">${r.d}</span></span><b class="${r.ok ? 'ok' : 'bad'}">${r.ok ? 'Pass' : 'Fail'}</b></div>`).join('');
  nav(); start(); const ro = new ResizeObserver(resize); ro.observe($('view')); resize(); $('load').remove(); last = performance.now(); requestAnimationFrame(frame);
  toast({ kind: 'info', text: 'Press and hold to work. Right-drag or two fingers to orbit. Scroll sets hand force.' }); shown = 7;
  window.__bb = { get sim() { return sim; }, get exec() { return exec; }, stage };
}
requestAnimationFrame(() => setTimeout(boot, 30));
