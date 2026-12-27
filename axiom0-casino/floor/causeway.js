/** THE CHROMA TOXIC CAUSEWAY — three ribbons braided around one bridge, with a door to every game on it (universe.js). */
import { place as placeSigns } from './bb-campaign.js';
import { THREE, has3D, walker, board, fit, boxes, LOW, STILL } from './walk-kit.js';
import { SPANS, DOORS } from './universe.js';
import { HowardShift } from './howard-shift.js';
import { Crowd } from './kc-people.js';
import { buildHoward, animateHuman } from './truth-ave-humans.js';
const $ = (id) => document.getElementById(id), GAP = 6.5, HEAD = 16, END = HEAD + Math.ceil(DOORS.length / 2) * GAP * 2 + SPANS.length * 8 + 14;
export const bend = (s) => Math.sin(s / 46) * 13 + Math.sin(s / 21) * 3.4, tilt = (s) => Math.atan(Math.cos(s / 46) * 13 / 46 + Math.cos(s / 21) * 3.4 / 21);
/** Metric deck: preserve the authored walking surface, edge stripes and portal positions.
 * Original UV-atlas-free procedural ceramic panels; one extra static fascia draw.
 */
export function buildCausewayDeck(end, low = false) {
  const a = -14, b = end + 14, step = 2, h = .42;
  const stations = [];
  for (let s = a; s <= b; s += step) {
    const c = bend(s), k = Math.cos(tilt(s)), q = -Math.sin(tilt(s));
    stations.push({ s, l: [c - 4.6*k, 0, -s + 4.6*q], r: [c + 4.6*k, 0, -s - 4.6*q] });
  }
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i < stations.length; i++) {
    const {s,l,r} = stations[i];
    positions.push(...l,...r); uvs.push(0, (s-a)/2, 4, (s-a)/2);
    if (i) { const j=i*2; indices.push(j-2,j-1,j,j-1,j+1,j); }
  }
  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
  topGeo.setIndex(indices); topGeo.computeVertexNormals(); topGeo.computeBoundingSphere();
  // A capped slab with separate vertex strips so edges retain crisp material normals.
  const sp=[], si=[], bottom=p=>[p[0],-h,p[2]];
  const faceStrip=(pair, reverse=false)=>{
    const offset=sp.length/3;
    stations.forEach((st,i)=>{
      sp.push(...pair(st).flat());
      if(i){const j=offset+i*2, tri=[j-2,j-1,j,j-1,j+1,j];
        si.push(...(reverse?[tri[0],tri[2],tri[1],tri[3],tri[5],tri[4]]:tri));}
    });
  };
  faceStrip(st=>[st.l,bottom(st.l)],true);
  faceStrip(st=>[st.r,bottom(st.r)]);
  faceStrip(st=>[bottom(st.l),bottom(st.r)],true);
  for (const [st,reverse] of [[stations[0],false],[stations.at(-1),true]]) {
    const i=sp.length/3;sp.push(...st.l,...bottom(st.l),...st.r,...bottom(st.r));
    si.push(...(reverse?[i,i+2,i+1,i+1,i+2,i+3]:[i,i+1,i+2,i+1,i+3,i+2]));
  }
  const shellGeo=new THREE.BufferGeometry();
  shellGeo.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));shellGeo.setIndex(si);
  shellGeo.computeVertexNormals();shellGeo.computeBoundingSphere();
  // Repeat every 2.3 x 2m; deterministic tile-edge relief, no network asset.
  const n=low?128:256, pixels=new Uint8Array(n*n*4), relief=low?null:new Uint8Array(n*n*4);
  let seed=17329;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const edge=Math.min(x,y,n-1-x,n-1-y), grain=(seed>>>27)-15;
    const v=edge<2?110+grain:edge<4?160+grain:205+grain;
    const depth=edge<2?50:edge<4?150:205+(grain>>1), k=(y*n+x)*4;
    pixels.set([v,v,v,255],k);if(relief)relief.set([depth,depth,depth,255],k);
  }
  const makeTexture=(data,colorSpace)=>{
    const t=new THREE.DataTexture(data,n,n);t.colorSpace=colorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;
    t.anisotropy=low?1:4;t.needsUpdate=true;return t;
  };
  const mat=new THREE.MeshStandardMaterial({color:0x8a739f, roughness:.65, metalness:.08,
    map:makeTexture(pixels,THREE.SRGBColorSpace), ...(relief?{bumpMap:makeTexture(relief,THREE.NoColorSpace),bumpScale:.009}:{})});
  const top=new THREE.Mesh(topGeo,mat); top.name='causeway-ceramic-deck';
  const shell=new THREE.Mesh(shellGeo,new THREE.MeshStandardMaterial({color:0x574363,roughness:.55,metalness:.38}));
  shell.name='causeway-structural-fascia';
  const group=new THREE.Group();group.add(top,shell);group.name='causeway-deck';
  return group;
}
// the plain list first: it works without 3D
$('panel-b').append(...SPANS.map((sp) => { const box = document.createElement('div'), h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = sp.name; ul.className = 'doors'; ul.append(...sp.doors.map((d) => { const li = document.createElement('li'), a = document.createElement('a'), i = document.createElement('small'); a.href = d.href; a.textContent = d.name; i.textContent = d.line; li.append(a, i); return li; })); box.append(h, ul); return box; }));
if (!has3D(false)) { $('intro').remove(); $('panel').hidden = false; $('panel-x').hidden = true; throw Error('no WebGL2 here: showing the list of doors'); }
let on = false, near = null, going = false; const W = walker($('view'), { far: 420, onUse: () => enter(), onTap: (p) => tap(p) }), { scene, eye } = W; eye.x = bend(2); eye.z = -2; eye.yaw = 0;
const uT = { value: 0 }; scene.fog = new THREE.Fog(0x120a24, 30, 170); scene.add(new THREE.HemisphereLight(0xc9b6ff, 0x3b1140, 1.7)); const torch = new THREE.PointLight(0xffe2ae, 14, 15, 1.5); scene.add(torch);
{ // the sky: oil on water
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; uniform float uT; void main(){ vec3 n=normalize(d); float t=uT*.035; vec2 p=n.xz/(abs(n.y)+.32)*1.6; for(int i=0;i<5;i++){ float k=float(i)+1.; p+=vec2(sin(p.y*1.3+t*k)/k,cos(p.x*1.5-t*k*.8)/k); } float w=sin(p.x*1.7+p.y)*.5+.5,v=sin(p.y*2.1-t*3.)*.5+.5; vec3 c=mix(vec3(.07,.02,.16),vec3(.78,.06,.42),w*w*.75); c=mix(c,vec3(.02,.62,.6),v*v*v*.55); c=mix(c,vec3(.66,.9,.12),smoothstep(.86,1.,w*v)*.7); float s=step(.9985,fract(sin(dot(floor(n.xy*190.),vec2(12.9,78.2)))*43758.5)); c+=s*.7; gl_FragColor=vec4(c*mix(.28,.8,smoothstep(-.4,.7,n.y)),1.); }' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 40, 24), m); sky.onBeforeRender = () => sky.position.copy(W.camera.position); sky.frustumCulled = false; scene.add(sky);
}
const strip = (l, r, y, mat, a = -14, b = END + 14, n = 2) => { const pos = [], idx = []; for (let s = a, i = 0; s <= b; s += n, i++) { const c = bend(s), k = Math.cos(tilt(s)), q = -Math.sin(tilt(s)); for (const o of [l, r]) pos.push(c + o * k, y, -s - o * q); if (i) { const j = i * 2; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); scene.add(m); return m; };
scene.add(buildCausewayDeck(END, LOW)); for (const e of [-4.6, 4.45]) strip(e, e + 0.15, 0.02, new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide }));
const ribbons = [0xff2f92, 0x24e0d0, 0xb6f23a].map((color, i) => { const pts = []; for (let s = -30; s <= END + 40; s += 3) { const a = s / 13 + i * Math.PI * 2 / 3; pts.push(new THREE.Vector3(bend(s) + Math.cos(a) * 9.5, 0.6 + Math.sin(a) * 7.2, -s)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.34, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.3 })); scene.add(m); return m; });
/* ---------------- the doors ---------------- */
let s = HEAD, side = -1, last = -1; const doors = DOORS.map((d) => { if (d.span !== last) { if (last >= 0) s += 8 + (side > 0 ? GAP : 0); side = -1; last = d.span; } const at = { ...d, s, side }; if (side > 0) s += GAP * 1.35; side *= -1; return at; });
const place = (g, q, off) => { const a = tilt(q); g.position.set(bend(q) + off * Math.cos(a), 0, -q + off * Math.sin(a)); };
const doorMat = (color) => new THREE.ShaderMaterial({ uniforms: { uT, uC: { value: new THREE.Color(color) }, uN: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float uT,uN; uniform vec3 uC; void main(){ vec2 p=u-.5; float r=length(p*vec2(1.,1.5)),a=atan(p.y,p.x); float w=sin(r*26.-uT*2.2+a*3.)*.5+.5; vec3 c=mix(uC*.12,uC,w*smoothstep(.75,.05,r)*(.55+uN*.45)); c+=vec3(1.,.93,.75)*smoothstep(.2,0.,r)*(.35+uN*.65); gl_FragColor=vec4(c,1.); }' });
const frameM = new THREE.MeshStandardMaterial({ color: 0xd29d3e, metalness: 0.2, roughness: 0.4, emissive: 0x4a3008 }), pick = [];
for (const d of doors) {
  const g = new THREE.Group(); place(g, d.s, d.side * 5.1); g.rotation.y = tilt(d.s) * -1 + (d.side < 0 ? Math.PI / 2 : -Math.PI / 2); const m = doorMat(d.color), p = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.4), m); p.position.y = 1.72; p.userData.door = d; pick.push(p); g.add(p, boxes([[-1.36, 1.75, 0, 0.2, 3.6, 0.24], [1.36, 1.75, 0, 0.2, 3.6, 0.24], [0, 3.56, 0, 2.92, 0.2, 0.24]], frameM));
  const k = board(640, 200); k.g.fillStyle = '#120b1ff0'; k.g.fillRect(0, 0, 640, 200); k.g.textAlign = 'center'; k.g.textBaseline = 'middle'; k.g.fillStyle = '#fff3d6'; fit(k.g, d.name, 320, 72, 600, 74); k.g.fillStyle = '#d9cfe8'; fit(k.g, d.line, 320, 152, 596, 34, '500 $px system-ui, sans-serif'); const b = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.09), new THREE.MeshBasicMaterial({ map: k.t, transparent: true })); b.position.set(0, 4.35, 0.05); g.add(b); d.mat = m; scene.add(g); d.x = g.position.x; d.z = g.position.z;
}
const booths = SPANS.map((sp, i) => { const first = doors.find((d) => d.span === i), q = first.s - 6.2, g = new THREE.Group(); place(g, q, 0); g.rotation.y = -tilt(q); const k = board(1024, 130); k.g.textAlign = 'center'; k.g.textBaseline = 'middle'; k.g.fillStyle = '#' + sp.color.toString(16).padStart(6, '0'); fit(k.g, sp.name, 512, 68, 980, 92); const b = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.07), new THREE.MeshBasicMaterial({ map: k.t, transparent: true, side: THREE.DoubleSide })); b.position.y = 5.6; g.add(b, boxes([[-4.7, 3, 0, 0.24, 6, 0.24], [4.7, 3, 0, 0.24, 6, 0.24], [0, 6.3, 0, 9.6, 0.18, 0.18], [3.5, 0.55, 0, 1.1, 1.1, 0.9], [3.5, 2.6, 0.1, 1.5, 0.12, 1.3]], frameM)); scene.add(g); const h = new THREE.Group(); place(h, q + 0.75, 3.5); return { x: h.position.x, z: h.position.z, q, name: sp.name }; });
placeSigns(scene, W.camera, SPANS.map((sp, i) => { const q = doors.find((d) => d.span === i).s - 10, a = tilt(q), e = i % 2 ? 1 : -1; return { x: bend(q) + e * 6.6 * Math.cos(a), z: -q + e * 6.6 * Math.sin(a), yaw: -a - e * 0.45, w: 3.2, up: 1.7, k: i, kind: i % 2 ? 'screen' : 'board', reach: 60 }; })); // campaign signs before each span
/* ---------------- the toll collector, and people who live out here ---------------- */
const howard = buildHoward(); { const h = howard.userData.howard; h.halo.visible = h.aura.visible = false; h.glow.intensity = 0; } howard.visible = false; scene.add(howard); const shift = new HowardShift(booths, { reach: 14, far: 34 });
const TOLLS = ['Toll\u2019s already paid. You paid it at the last one.', 'I also work the next booth.', 'You came through here before. You were walking the other way.', 'Mind the ribbons. They only cross when you\u2019re not counting.', 'Every door goes somewhere I work.', 'That\u2019s the last span. The bridge keeps going. The doors don\u2019t.']; let told = -1;
const N = LOW ? 18 : 44, crowd = new Crowd(scene, N), folk = Array.from({ length: N }, (_, i) => ({ s: (i * 2654435761 + 5) >>> 0, q: (i * 61.8) % END, off: ((i * 37 % 100) / 100 - 0.5) * 6, dir: i % 2 ? 1 : -1, v: 0.8 + (i * 13 % 10) / 16, w: 0 })); folk.forEach((f, i) => crowd.dress(i, f)); crowd.dressed(N);
function enter(d = near) { if (!d || going || !on) return; going = true; $('hint').textContent = 'Opening ' + d.name + '…'; document.exitPointerLock?.(); setTimeout(() => location.assign(d.href), STILL ? 0 : 420); }
const ray = new THREE.Raycaster(); function tap(p) { if (!on) return; ray.setFromCamera(p, W.camera); const h = ray.intersectObjects(pick, false)[0]; if (h && h.distance < 26) enter(h.object.userData.door); }
const panel = (v) => { $('panel').hidden = !v; W.held = v; if (v) document.exitPointerLock?.(); }; $('all').addEventListener('click', () => panel(true)); $('list').addEventListener('click', () => { start(); panel(true); }); $('panel-x').addEventListener('click', () => panel(false)); addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('panel').hidden) panel(false); });
function start() { $('intro').hidden = true; $('hud').hidden = false; on = true; } $('enter').addEventListener('click', () => { start(); W.lock(); }); $('use').addEventListener('click', () => enter());
let sayT = 0; W.held = false;
W.run((dt, t, mx, mz) => {
  uT.value = STILL ? 0 : t; if (on) { let q = Math.max(-4, Math.min(END + 6, -(eye.z + mz))); const c = bend(q); eye.z = -q; eye.x = Math.max(c - 4.1, Math.min(c + 4.1, eye.x + mx)); } torch.position.set(eye.x, 3, eye.z);
  near = null; let best = 3.6; for (const d of doors) { const r = Math.hypot(d.x - eye.x, d.z - eye.z), ahead = ((d.x - eye.x) * eye.dx + (d.z - eye.z) * eye.dz) / (r || 1); if (r < best && ahead > 0.35) { best = r; near = d; } } for (const d of doors) d.mat.uniforms.uN.value += ((d === near ? 1 : 0) - d.mat.uniforms.uN.value) * Math.min(1, dt * 6);
  const h = shift.update(dt, eye), b = booths[h.at]; howard.visible = !!b && h.up > 0.01; if (b) { howard.position.set(b.x, -1.95 * (1 - h.up), b.z); howard.rotation.y = Math.atan2(eye.x - b.x, eye.z - b.z); animateHuman(howard, STILL ? 0 : dt, 0, 0.2); if (on && h.up > 0.9 && told !== h.at && Math.hypot(b.x - eye.x, b.z - eye.z) < 6) { told = h.at; $('say').textContent = '\u201c' + TOLLS[h.at] + '\u201d'; sayT = 5; } }
  folk.forEach((f, i) => { const v = f.v * dt; f.q += v * f.dir; f.w += v; if (f.q > END || f.q < 0) f.dir *= -1; crowd.place(i, f, bend(f.q) + f.off, 0, -f.q, f.dir > 0 ? Math.PI : 0, f.w); }); crowd.placed();
  const q = -eye.z, sp = SPANS[Math.max(0, booths.findLastIndex((v) => v.q < q))]; $('where').textContent = q < booths[0].q ? 'THE CAUSEWAY' : sp.name; const nx = doors.find((d) => d.s > q + 1); $('next').textContent = nx ? 'Next: ' + nx.name : 'The bridge keeps going. The doors don\u2019t.'; if (!going) $('hint').textContent = near ? (LOW ? 'USE: ' : 'E: ') + 'enter ' + near.name : '';
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').textContent = '';
});
window.Causeway = { doors, eye, W, shift, near: () => near, END };
