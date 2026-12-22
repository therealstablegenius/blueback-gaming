/**
 * OZARK DEEP — dive Cipher Hollow Lake. Down the line to the drowned town at 150 ft for its treasure,
 * down the slope to the bluff at 390 ft, into the cave. The way back collapses behind you: find the
 * eight golden ciphers to open the gate, get out past the things that live in the dark, and decompress
 * all the way up. Play credits (AFK) only.
 */
import * as THREE from './three.module.js';
import { Diver, FT, TIME_X, STOP_X, GASES, MAX_ASCENT, pAmb } from './dive-physics.js';
import { LAKE, gpsOf, bottomY, CLIFF_Z, BOAT, CAVE_NODES, CHAMBERS, CIPHERS, GATE, gatePoint, caveSDF, inCave, CAVE_FACE, CAVE_RECT, buildCaveGeometry, TOWN, TOWN_Y, TREASURE, townWalls, MONSTER_LINES, MONSTER_HOMES } from './dive-world.js';
import { Wildlife } from './dive-life.js';
import { pbr } from './kc-kit.js';
import { createCopilot } from './ez-copilot.js';
import { heistJob } from './heist-hook.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'Ozark Deep', state: () => [{ x: pos.x, y: pos.y, z: pos.z }, st, diver], playing: () => st.phase === 'dive' }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SAVE_KEY = 'bb-truth-ave-v1';
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const clamp = THREE.MathUtils.clamp;
const toast = (msg, ms = 3800) => { const el = $('dv-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); };

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, params.get('quality') === 'low' ? 1 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement); renderer.domElement.id = 'dv-canvas';
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 3000);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); composer?.setSize(innerWidth, innerHeight); };
addEventListener('resize', resize);
const SKY = new THREE.Color(0x9ec4e0), DEEP = new THREE.Color(0x020507), GREEN = new THREE.Color(0x1f5a52);
scene.fog = new THREE.FogExp2(GREEN, 0.02);
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x24302a, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(80, 300, 140); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 700 }); scene.add(sun, sun.target);
// the dive light: a narrow, bright beam with a visible cone in the silt
const lamp = new THREE.SpotLight(0xf4f8ff, 0, 50, 0.42, 0.7, 1.15);
const fill = new THREE.PointLight(0xbfd8ff, 0, 14, 1.4); camera.add(fill); // light scattered back off the silt around you lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.camera.near = 0.3;
camera.add(lamp); lamp.position.set(0.25, -0.2, 0); lamp.target.position.set(0, 0, -10); camera.add(lamp.target); scene.add(camera);
// A subtle, tapered scatter proxy, not a full volume: fade both ends and the
// grazing silhouette so that the cone never reads as a solid object.
const beamU = { opacity: { value: 0.025 }, tint: { value: new THREE.Color(0xbfd8ff) } };
const beam = new THREE.Mesh(new THREE.ConeGeometry(4.2, 22, 24, 1, true), new THREE.ShaderMaterial({
  uniforms: beamU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  vertexShader: `varying float vAlong; varying vec3 vView; varying vec3 vNormal;
    void main(){ vec4 p=modelViewMatrix*vec4(position,1.0); vAlong=position.y/22.0+0.5;
      vView=-p.xyz; vNormal=normalMatrix*normal; gl_Position=projectionMatrix*p; }`,
  fragmentShader: `uniform float opacity; uniform vec3 tint; varying float vAlong; varying vec3 vView; varying vec3 vNormal;
    void main(){ float taper=smoothstep(0.0,0.42,vAlong)*(1.0-smoothstep(0.88,1.0,vAlong));
      float facing=smoothstep(0.0,0.24,abs(dot(normalize(vView),normalize(vNormal))));
      gl_FragColor=vec4(tint,opacity*taper*facing);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}));
// ConeGeometry's tip points +Y; rotate its tip toward the lamp, not away.
beam.rotation.x = Math.PI / 2; beam.position.set(0.25, -0.2, -11.2); beam.visible = false; camera.add(beam);

/* ---------------- textures ---------------- */
function canvasTex(w, h, draw, srgb = true, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t;
}
const noiseFill = (x, w, h, base, spread, n = 9000, size = 3) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = (Math.random() - 0.5) * spread; x.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 240 : 0},${v > 0 ? 210 : 0},${Math.abs(v)})`; x.fillRect(Math.random() * w, Math.random() * h, size * Math.random() + 1, size * Math.random() + 1); } };
const siltTex = canvasTex(512, 512, (x, w, h) => { noiseFill(x, w, h, '#6d6450', 0.14, 26000, 3); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(40,34,26,${0.15 + Math.random() * 0.2})`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 18, 3 + Math.random() * 8, Math.random() * 3, 0, 7); x.fill(); } }, true, [60, 60]);
const siltBump = canvasTex(256, 256, (x, w, h) => noiseFill(x, w, h, '#808080', 0.5, 9000, 4), false, [90, 90]);
const plankTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#5a4a36'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = `rgba(0,0,0,${0.15 + Math.random() * 0.15})`; x.fillRect(0, y, w, 2); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(30,24,16,${Math.random() * 0.25})`; x.fillRect(Math.random() * w, y + 2 + Math.random() * 12, 20 + Math.random() * 40, 1); } } x.fillStyle = 'rgba(70,90,60,.25)'; x.fillRect(0, 0, w, h); }, true, [2, 2]);
const glyphTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd56a'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 96, 0, 7); x.stroke(); x.font = 'bold 120px Georgia'; x.fillStyle = '#ffe9a8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⟁', 128, 136); });

/* ---------------- the lake: bottom, caustics, surface, bluff, sky ---------------- */
// Original bounded, projected caustic approximation. Inject into linear light
// before tone mapping and fog; receiver depth (not camera depth) controls the fade.
const causticChunk = `
  float bbRidge(float phase) {
    float width = max(0.12, 1.45 * fwidth(phase));
    return 1.0 - smoothstep(0.04, width + 0.12, abs(sin(phase)));
  }
  float bbCaustic(vec2 p, float t) {
    p += 0.30 * vec2(sin(p.y*1.3 + t*0.55), cos(p.x*1.1 - t*0.48));
    float a = bbRidge(p.x*1.4 + p.y*0.6 + sin(p.y*0.91-t*0.41));
    float b = bbRidge(p.y*1.6 - p.x*0.5 + cos(p.x*1.16+t*0.34));
    return clamp(0.42*(a+b) + 0.34*a*b, 0.0, 1.0);
  }`;
function caustics(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = causticU.uTime; sh.uniforms.uSurf = causticU.uSurf;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime; uniform float uSurf;' + causticChunk)
      .replace('#include <opaque_fragment>', `float bbDepth = max(0.0, -vW.y);
        float bbFade = exp(-bbDepth * 0.13) * (1.0 - smoothstep(24.0, 38.0, bbDepth)) * step(vW.y, 0.0) * uSurf;
        float bbLight = bbCaustic(vW.xz*0.85, uTime) * bbFade;
        outgoingLight += diffuseColor.rgb * vec3(0.78,1.0,0.88) * bbLight * 1.35;
        #include <opaque_fragment>`);
  };
  return mat;
}
const causticU = { uTime: { value: 0 }, uSurf: { value: 1 } };
const bottomGeo = new THREE.PlaneGeometry(1000, 1000, 250, 250); bottomGeo.rotateX(-Math.PI / 2);
{ const p = bottomGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bottomY(p.getX(i), p.getZ(i) - 0)); bottomGeo.computeVertexNormals(); }
const bottom = new THREE.Mesh(bottomGeo, caustics(new THREE.MeshStandardMaterial({ map: siltTex, bumpMap: siltBump, bumpScale: 0.6, roughness: 1 }))); bottom.position.z = 0; bottom.receiveShadow = true; scene.add(bottom);
// rocks, logs and the standing timber every Ozark reservoir drowned
const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a8578, roughness: 0.95 }); pbr(rockMat, 'limestone', [1, 1], { metalness: 0, tint: 0xb8b2a2 });
const rnd = (a, b) => a + Math.random() * (b - a);
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
{
  const rg = new THREE.DodecahedronGeometry(1, 1); const rocks = new THREE.InstancedMesh(rg, rockMat, 420), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 420; i++) { const x = rnd(-380, 380), z = rnd(-410, 300), s = rnd(0.3, i < 60 ? 4 : 1.5); q.setFromEuler(e.set(rnd(0, 6), rnd(0, 6), rnd(0, 6))); m4.compose(new THREE.Vector3(x, bottomY(x, z) + s * 0.25, z), q, new THREE.Vector3(s, s * rnd(0.5, 0.9), s * rnd(0.8, 1.3))); rocks.setMatrixAt(i, m4); }
  rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);
  const barkM = new THREE.MeshStandardMaterial({ color: 0x3e3428, roughness: 1 }), tg = new THREE.CylinderGeometry(0.18, 0.35, 1, 7); tg.translate(0, 0.5, 0);
  const trees = new THREE.InstancedMesh(tg, barkM, 260);
  for (let i = 0; i < 260; i++) { const x = rnd(-360, 360), z = rnd(-380, 290); if (Math.abs(x) < 95 && z > -125 && z < 70) { i--; continue; } const h = rnd(4, 16), by = bottomY(x, z); q.setFromEuler(e.set(rnd(-0.12, 0.12), rnd(0, 6), rnd(-0.12, 0.12))); m4.compose(new THREE.Vector3(x, by, z), q, new THREE.Vector3(1, Math.min(h, -by - 0.5), 1)); trees.setMatrixAt(i, m4); }
  trees.castShadow = true; scene.add(trees);
  const lg = new THREE.CylinderGeometry(0.25, 0.3, 7, 7); lg.rotateZ(Math.PI / 2); const logs = new THREE.InstancedMesh(lg, barkM, 70);
  for (let i = 0; i < 70; i++) { const x = rnd(-300, 300), z = rnd(-380, 290); q.setFromEuler(e.set(0, rnd(0, 6), rnd(-0.1, 0.1))); m4.compose(new THREE.Vector3(x, bottomY(x, z) + 0.3, z), q, new THREE.Vector3(1, 1, 1)); logs.setMatrixAt(i, m4); }
  scene.add(logs);
}
// Shared analytic sky radiance, no cube camera/SSR or scene-color sampling.
// Optical model approximates water Fresnel, Snell's window, and RGB Beer-Lambert
// attenuation. It is not a volume simulation or actual shoreline reflection.
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const waterLow = params.get('quality') === 'low' || matchMedia('(pointer: coarse)').matches;
const surfU = { uTime: { value: 0 }, uUnder: { value: 0 }, uSun: { value: new THREE.Vector3(80, 300, 140).normalize() } };
const lakeSky = `
  vec3 lakeSky(vec3 d, vec3 sunDir) {
    float h = clamp(d.y, 0.0, 1.0);
    vec3 horizon = vec3(0.56,0.72,0.80), zenith = vec3(0.075,0.265,0.58);
    vec3 sky = mix(horizon, zenith, pow(h,0.42));
    float s = max(dot(d,sunDir),0.0);
    return sky + vec3(1.0,0.71,0.40)*(0.12*pow(s,10.0) + 1.9*pow(s,420.0));
  }`;
const surface = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: surfU, defines: waterLow ? { BB_WATER_LOW: 1 } : {}, transparent: true, side: THREE.DoubleSide, depthWrite: false,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `varying vec3 vW; uniform float uTime; uniform float uUnder; uniform vec3 uSun;
    ${lakeSky}
    // Directional analytic surface slopes; pixel footprint attenuates unresolved waves.
    vec2 wave(vec2 p, vec2 direction, float frequency, float slope, float speed) {
      float phase = dot(p, direction)*frequency + uTime*speed;
      float visibleWave = 1.0 - smoothstep(0.75,2.9,fwidth(phase));
      return direction * (cos(phase)*slope*visibleWave);
    }
    vec3 nrm(vec2 p) {
      vec2 g = wave(p,vec2(0.88,0.475),1.5,0.10,1.30)
             + wave(p,vec2(-0.51,0.86),2.75,0.075,1.95)
             + wave(p,vec2(0.17,0.985),5.6,0.051,3.1);
      #ifndef BB_WATER_LOW
        g += wave(p,vec2(0.95,-0.31),9.3,0.036,4.5)
           + wave(p,vec2(-0.71,-0.71),15.1,0.025,5.8);
      #endif
      return normalize(vec3(-g.x,1.0,-g.y));
    }
    float fresnel(float cosI, float etaI, float etaT) {
      float sinT2 = (etaI/etaT)*(etaI/etaT)*max(0.0,1.0-cosI*cosI);
      if(sinT2 >= 1.0) return 1.0;
      float cosT = sqrt(max(0.0,1.0-sinT2));
      float rs = (etaI*cosI-etaT*cosT)/max(0.0001,etaI*cosI+etaT*cosT);
      float rp = (etaT*cosI-etaI*cosT)/max(0.0001,etaT*cosI+etaI*cosT);
      return clamp(0.5*(rs*rs+rp*rp),0.0,1.0);
    }
    void main(){
      vec3 n = nrm(vW.xz), v = normalize(cameraPosition-vW);
      vec3 water = vec3(0.012,0.055,0.045);
      float distanceToSurface = length(cameraPosition-vW);
      vec3 col;
      if(uUnder < 0.5) {
        float cosI = clamp(dot(n,v),0.0,1.0);
        float f = fresnel(cosI,1.0,1.333);
        vec3 reflection = reflect(-v,n);
        vec3 sky = lakeSky(reflection,uSun);
        // Broaden unresolved highlights with distance; only analytic sky is reflected.
        vec3 h = normalize(uSun+v);
        float gloss = mix(140.0,34.0,clamp(distanceToSurface/150.0,0.0,1.0));
        float sparkle = pow(max(dot(n,h),0.0),gloss)*0.72;
        col = mix(water,sky,f) + vec3(1.0,0.86,0.65)*sparkle*f;
        // A tiny shallow-water transmission contribution, never ghost distant geometry.
        gl_FragColor = vec4(col,mix(0.90,1.0,smoothstep(1.0,25.0,distanceToSurface)));
      } else {
        vec3 facing = -n;
        float cosI = clamp(dot(facing,v),0.0,1.0);
        float f = fresnel(cosI,1.333,1.0);
        vec3 through = refract(-v,facing,1.333);
        vec3 transmitted = vec3(0.0);
        if(f < 0.9999) transmitted = lakeSky(through,uSun);
        // Outside Snell's window, total internal reflection of the modeled water
        // color. No claim of actual scene reflection.
        vec3 scatter = vec3(0.009,0.040,0.033);
        vec3 transmittance = exp(-vec3(0.24,0.105,0.14)*distanceToSurface);
        col = mix(transmitted,water,f)*transmittance + scatter*(1.0-transmittance);
        // Ambient water radiance itself fades away at the deepest levels.
        col *= exp(-max(0.0,-cameraPosition.y-8.0)/24.0);
        // At long optical path lengths the distant surface loses contrast into
        // lake haze rather than forming a dark, hard-edged ceiling.
        gl_FragColor = vec4(col, exp(-distanceToSurface/21.0));
      }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
surface.renderOrder = 2; scene.add(surface);
// god rays from the surface
const rays = new THREE.Group(); rays.position.set(BOAT.x, 0, BOAT.z); scene.add(rays);
for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(rnd(0.6, 2), rnd(2, 5), 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfe8d8, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); r.position.set(rnd(-30, 30), -30, rnd(-30, 30)); r.rotation.set(rnd(-0.18, 0.18), 0, rnd(-0.18, 0.18)); rays.add(r); }
// the bluff: limestone face at the north end; the cave mesh covers a window in it
const bluffMat = new THREE.MeshStandardMaterial({ color: 0x9a9282, roughness: 0.95 }); pbr(bluffMat, 'limestone', [24, 6], { metalness: 0, tint: 0xa8a090 });
{
  const r = CAVE_RECT, z = CAVE_FACE, mk = (x0, x1, y0, y1) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 6), bluffMat); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, z - 3); b.receiveShadow = true; scene.add(b); };
  mk(-520, r.x0, -160, 40); mk(r.x1, 520, -160, 40); mk(r.x0, r.x1, r.y1, 40); mk(r.x0, r.x1, -170, r.y0);
}
// shore: wooded Ozark hills all around, limestone bluffs, the sky
const hillMat = new THREE.MeshStandardMaterial({ color: 0x3f5a30, roughness: 1 });
for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2, r = 560 + rnd(0, 120), h = rnd(40, 110); const hill = new THREE.Mesh(new THREE.SphereGeometry(rnd(90, 160), 12, 8), hillMat); hill.scale.y = h / 140; hill.position.set(Math.cos(a) * r, -10, Math.sin(a) * r * 0.9 + 40); scene.add(hill); }
{
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 9, 7), new THREE.MeshStandardMaterial({ color: 0x2f4a26, roughness: 1 }), 900), m4 = new THREE.Matrix4();
  for (let i = 0; i < 900; i++) { const a = rnd(0, Math.PI * 2), r = rnd(330, 520); const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85 + 40; if (Math.abs(x) < 300 && z < 300 && z > -420) { i--; continue; } m4.makeTranslation(x, rnd(2, 12), z); crown.setMatrixAt(i, m4); }
  scene.add(crown);
  const shoreBank = new THREE.Mesh(new THREE.PlaneGeometry(900, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6a5e44, roughness: 1 })); shoreBank.position.set(0, 1.2, 330); scene.add(shoreBank);
}
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2600, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uSun: surfU.uSun },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `varying vec3 vP; uniform vec3 uSun; ${lakeSky}
    void main(){
      gl_FragColor=vec4(lakeSky(normalize(vP),uSun),1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
scene.add(skyDome);
// the dive boat, its ladder, the descent line down to the town and the deco line with its hang bottles
const boat = new THREE.Group(); {
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 11), new THREE.MeshStandardMaterial({ color: 0xe8e8ea, roughness: 0.4 })); hull.position.y = 0.2; boat.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 0.9 })); deck.position.y = 0.85; boat.add(deck);
  const top = new THREE.Mesh(new THREE.BoxGeometry(3, 1.8, 3), new THREE.MeshStandardMaterial({ color: 0x1d3f6f, roughness: 0.5 })); top.position.set(0, 1.8, -1.5); boat.add(top);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), new THREE.MeshBasicMaterial({ color: 0xd22, side: THREE.DoubleSide, map: canvasTex(64, 48, (x) => { x.fillStyle = '#d22'; x.fillRect(0, 0, 64, 48); x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 48); x.stroke(); }) })); flag.position.set(1.2, 3.6, 0); boat.add(flag); // diver-down flag
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.4, 0.1), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8, roughness: 0.3 })); ladder.position.set(0, -0.5, 5.6); boat.add(ladder);
}
boat.position.set(BOAT.x, 0, BOAT.z); scene.add(boat);
const lineMat = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.6 });
function rope(a, b) { const v = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, v.length(), 5), lineMat); m.position.copy(a).addScaledVector(v, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); scene.add(m); return m; }
const SHOT = new THREE.Vector3(30, 0, 90); rope(new THREE.Vector3(BOAT.x - 1, 0, BOAT.z - 5), SHOT.clone().setY(-1)); rope(SHOT.clone().setY(-1), new THREE.Vector3(SHOT.x, TOWN_Y + 0.5, SHOT.z));
rope(new THREE.Vector3(BOAT.x + 1.5, 0, BOAT.z + 3), new THREE.Vector3(BOAT.x + 1.5, -22, BOAT.z + 3));
for (const d of [21, 12, 6]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.6, 4, 8), new THREE.MeshStandardMaterial({ color: 0xe9e9e9, metalness: 0.6, roughness: 0.3 })); b.position.set(BOAT.x + 1.8, -d, BOAT.z + 3); scene.add(b); }

/* ---------------- the drowned town of Cipher Hollow ---------------- */
const brickMat = new THREE.MeshStandardMaterial({ color: 0x8a5040, roughness: 0.9 }); pbr(brickMat, 'brick_red', [3, 2], { metalness: 0, tint: 0x9a7a6a });
const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa09888, roughness: 0.9 }); pbr(stoneMat, 'limestone', [3, 2], { metalness: 0, tint: 0x908a7a });
const woodMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.95 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a3630, roughness: 0.9 });
const walls = townWalls();
for (const w of walls) { const kind = TOWN[w.bi][6], m = new THREE.Mesh(new THREE.BoxGeometry(w.max[0] - w.min[0], w.max[1] - w.min[1], w.max[2] - w.min[2]), kind === 'brick' ? brickMat : kind === 'stone' ? stoneMat : woodMat); m.position.set((w.min[0] + w.max[0]) / 2, (w.min[1] + w.max[1]) / 2, (w.min[2] + w.max[2]) / 2); m.castShadow = m.receiveShadow = true; scene.add(m); }
TOWN.forEach(([name, x, z, w, d, h, kind, intact]) => {
  if (intact) { for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 0.3, d / 2 + 1), roofMat); r.position.set(x, TOWN_Y + h + d / 8, z + s * d / 4); r.rotation.x = s * 0.45; r.castShadow = true; scene.add(r); } }
  else { const r = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.3, d * 0.5), roofMat); r.position.set(x + rnd(-1, 1), TOWN_Y + 0.6, z + rnd(-2, 2)); r.rotation.set(rnd(-0.3, 0.3), rnd(0, 1), rnd(-0.3, 0.3)); scene.add(r); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 1, 9), 1.1), new THREE.MeshStandardMaterial({ map: canvasTex(512, 64, (c) => { c.fillStyle = '#2b2a22'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#c8b88a'; c.font = 'bold 40px Georgia'; c.textAlign = 'center'; c.fillText(name, 256, 46); }), roughness: 0.9 }));
  sign.position.set(x, TOWN_Y + Math.min(h - 1, 4.6), z + d / 2 + 0.05); scene.add(sign);
  if (name === 'FIRST CHURCH') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 1.6, 9, 4), stoneMat); st.position.set(x + 8, TOWN_Y + 1.6, z - 4); st.rotation.z = Math.PI / 2 - 0.25; scene.add(st); } // the fallen steeple
});
{ // main street: the old road, a Model A, the water tower, the town sign
  // main street: the old road has long since silted over
  const car = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.7, metalness: 0.4 });
  car.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 3.8), cm), 0, 1, 0)); car.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.7), cm), 0, 1.8, 0.3));
  for (const [sx, sz] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 8, 14), cm); wh.rotation.y = Math.PI / 2; wh.position.set(sx, 0.45, sz); car.add(wh); }
  car.position.set(3, TOWN_Y, 12); car.rotation.set(0.04, 0.3, 0.06); scene.add(car);
  const tower = new THREE.Group(); for (const [sx, sz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 14, 6), cm); l.position.set(sx, 7, sz); tower.add(l); }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5, 16), new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.8, metalness: 0.3 })); tank.position.y = 16; tower.add(tank); tower.position.set(-60, TOWN_Y, -100); scene.add(tower);
  const ts = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.6), new THREE.MeshStandardMaterial({ map: canvasTex(512, 128, (c) => { c.fillStyle = '#e8e2cf'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#20201a'; c.font = 'bold 44px Georgia'; c.textAlign = 'center'; c.fillText('CIPHER HOLLOW', 256, 56); c.font = '30px Georgia'; c.fillText('POP. 412 · EST. 1858', 256, 104); }) }));
  ts.position.set(-7, TOWN_Y + 2.2, 70); scene.add(ts); const tp = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), cm); tp.position.set(-7, TOWN_Y + 1.1, 69.95); scene.add(tp);
}
// treasure chests
const chests = TREASURE.map(([bi, off, name, afk], i) => {
  const [, x, z] = TOWN[bi], g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 0.7), woodMat), 0, 0.3, 0));
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 0.72), woodMat); lid.position.set(0, 0.66, -0.3); lid.rotation.x = -0.9; g.add(lid);
  const gold = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.56), new THREE.MeshStandardMaterial({ color: 0xffc84a, emissive: 0x8a5a10, emissiveIntensity: 0.8, metalness: 1, roughness: 0.25 })); gold.position.y = 0.58; g.add(gold);
  g.position.set(x + off[0], TOWN_Y + 0.02, z + off[2]); scene.add(g);
  return { g, gold, name, afk, i, taken: false };
});

/* ---------------- the cave ---------------- */
const caveMat = new THREE.MeshStandardMaterial({ color: 0x7a7468, roughness: 0.92, side: THREE.DoubleSide }); pbr(caveMat, 'limestone', [1, 1], { metalness: 0, tint: 0x8a8476 });
let cave = null;
function buildCave() {
  if (cave) return; cave = new THREE.Mesh(buildCaveGeometry(params.get('quality') === 'low' ? 1.8 : 1.4), caveMat); cave.receiveShadow = true; cave.castShadow = true; scene.add(cave);
  // stalactites in the chambers
  const sg = new THREE.ConeGeometry(0.25, 2.2, 6); sg.rotateX(Math.PI); const stal = new THREE.InstancedMesh(sg, rockMat, 260), m4 = new THREE.Matrix4(); let k = 0;
  for (const [key, r] of Object.entries(CHAMBERS)) { const c = CAVE_NODES[key]; for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), rr = rnd(0, r * 0.7); const x = c[0] + Math.cos(a) * rr, z = c[2] + Math.sin(a) * rr; let y = c[1]; while (caveSDF([x, y + 0.5, z]) < -0.4 && y < c[1] + r) y += 0.5; m4.compose(new THREE.Vector3(x, y - 0.4, z), new THREE.Quaternion(), new THREE.Vector3(1, rnd(0.6, 1.8), 1)); if (k < 260) stal.setMatrixAt(k++, m4); } }
  stal.count = k; scene.add(stal);
}
const cipherMat = new THREE.MeshStandardMaterial({ color: 0xffc84a, emissive: 0xffa520, emissiveIntensity: 1.6, metalness: 1, roughness: 0.2 });
const ciphers = CIPHERS.map(([key, off], i) => {
  const c = CAVE_NODES[key], g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 10, 32), cipherMat));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), new THREE.MeshStandardMaterial({ map: glyphTex, emissiveMap: glyphTex, emissive: 0xffc060, emissiveIntensity: 1.4, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide })); g.add(disc);
  g.position.set(c[0] + off[0], c[1] + off[1], c[2] + off[2]); scene.add(g); return { g, i, taken: false };
});
// the cipher gate and the rockfall
const gp = gatePoint(), gate = new THREE.Group(); {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 10, 40), cipherMat); gate.add(ring);
  for (let i = -3; i <= 3; i++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.2, 8), cipherMat); bar.position.x = i * 0.85; gate.add(bar); }
  const a = CAVE_NODES[GATE.a], b = CAVE_NODES[GATE.b]; gate.position.set(...gp); gate.lookAt(b[0], b[1], b[2]); void a; scene.add(gate);
}
const rockfall = new THREE.Group(); {
  const n1 = CAVE_NODES.N1, e = CAVE_NODES.E; for (let i = 0; i < 26; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.6, 1.6), 0), rockMat); const t = rnd(0.25, 0.7); r.position.set(e[0] + (n1[0] - e[0]) * t + rnd(-2.4, 2.4), e[1] + (n1[1] - e[1]) * t + rnd(-2.4, 2.4), e[2] + (n1[2] - e[2]) * t + rnd(-2, 2)); r.rotation.set(rnd(0, 6), rnd(0, 6), 0); rockfall.add(r); }
  rockfall.visible = false; scene.add(rockfall);
}

/* ---------------- the monsters ---------------- */
const fleshMat = new THREE.MeshPhysicalMaterial({ color: 0xc9aea4, roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color(0xffd8d0), clearcoat: 0.4, clearcoatRoughness: 0.4 });
function buildMonster() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), fleshMat); body.scale.set(0.8, 0.7, 2.6); g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 4), fleshMat); tail.rotation.x = -Math.PI / 2; tail.scale.set(0.15, 1, 1); tail.position.z = 2.3; g.add(tail);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.15, -1.6); g.add(jaw);
  const lower = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), fleshMat); lower.scale.set(1, 0.5, 1.4); jaw.add(lower);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0x220806 })); mouth.position.set(0, 0.05, -0.35); mouth.rotation.x = -Math.PI / 2.4; g.add(mouth); mouth.position.add(jaw.position);
  const toothM = new THREE.MeshStandardMaterial({ color: 0xf8f4e8, roughness: 0.3 });
  for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * 2.6, t = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 5), toothM); t.position.set(Math.sin(a) * 0.38, i % 2 ? 0.1 : -0.06, -0.1 - Math.cos(a) * 0.38); if (i % 2) t.rotation.x = Math.PI; jaw.add(t); }
  for (const s of [-1, 1]) { const pit = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb8a098, roughness: 0.9 })); pit.position.set(s * 0.35, 0.3, -1.3); g.add(pit); const fin = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 3), fleshMat); fin.scale.set(0.15, 1, 1); fin.rotation.z = s * 1.2; fin.position.set(s * 0.55, -0.1, -0.4); g.add(fin); }
  g.userData = { tail, jaw }; return g;
}
const monsters = MONSTER_HOMES.map((key, i) => { const c = CAVE_NODES[key], m = buildMonster(); m.position.set(c[0] + 3, c[1], c[2] + 3); scene.add(m); return { m, home: key, state: 'drift', t: rnd(0, 5), fleeT: 0, spokeT: -99, biteT: 0, i, v: new THREE.Vector3() }; });

/* ---------------- wildlife ---------------- */
const life = new Wildlife(scene);
life.cave(['H', 'A', 'C'].map((k) => CAVE_NODES[k]));

/* ---------------- particles: marine snow, bubbles, silt ---------------- */
const SNOW = 1600, snowGeo = new THREE.BufferGeometry(), snowPos = new Float32Array(SNOW * 3);
for (let i = 0; i < SNOW * 3; i++) snowPos[i] = rnd(-15, 15); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xd8e0d0, size: 0.04, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(snow);
const BUB = 240, bubGeo = new THREE.BufferGeometry(), bubPos = new Float32Array(BUB * 3).fill(9999), bubV = new Float32Array(BUB); bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3));
const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.75, depthWrite: false })); scene.add(bubbles); let bubI = 0;
const SILT = 400, siltGeo = new THREE.BufferGeometry(), siltPos = new Float32Array(SILT * 3).fill(9999), siltLife = new Float32Array(SILT); siltGeo.setAttribute('position', new THREE.BufferAttribute(siltPos, 3));
const siltCloud = new THREE.Points(siltGeo, new THREE.PointsMaterial({ color: 0x6a5a40, size: 0.9, transparent: true, opacity: 0.22, depthWrite: false })); scene.add(siltCloud); let siltI = 0;

/* ---------------- post-processing (bloom on the ciphers and the beam) ---------------- */
let composer = null;
if (params.get('quality') !== 'low') import('./postfx.js').then((fx) => {
  composer = new fx.EffectComposer(renderer); composer.addPass(new fx.RenderPass(scene, camera));
  composer.addPass(new fx.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.6, 0.82)); composer.addPass(new fx.OutputPass()); resize();
}).catch(() => { composer = null; });

/* ---------------- audio: regulator breaths, bubbles, the cave, the things in it ---------------- */
const audio = { ctx: null, master: null };
function audioOn() {
  if (audio.ctx) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const c = audio.ctx = new C(); audio.master = c.createGain(); audio.master.gain.value = 0.7; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; audio.lp = lp; audio.master.connect(lp); lp.connect(c.destination);
  const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; audio.noise = buf;
  const hum = c.createBufferSource(); hum.buffer = buf; hum.loop = true; const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 120; const hg = c.createGain(); hg.gain.value = 0.25; hum.connect(hf); hf.connect(hg); hg.connect(audio.master); hum.start(); audio.hum = hg;
}
function hiss(dur, freq, vol) { const c = audio.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = audio.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; const g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(vol, c.currentTime + dur * 0.3); g.gain.linearRampToValueAtTime(0, c.currentTime + dur); s.connect(f); f.connect(g); g.connect(audio.master); s.start(); s.stop(c.currentTime + dur + 0.05); }
function tone(freq, dur, vol = 0.2, type = 'sine') { const c = audio.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur); }
function growl() { const c = audio.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, c.currentTime); o.frequency.linearRampToValueAtTime(40, c.currentTime + 1.2); f.type = 'lowpass'; f.frequency.value = 300; g.gain.setValueAtTime(0.35, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.3); o.connect(f); f.connect(g); g.connect(audio.master); o.start(); o.stop(c.currentTime + 1.4); }
function monsterSay(text) {
  growl(); $('dv-caption').textContent = `🗣 ${text}`; $('dv-caption').hidden = false; clearTimeout(monsterSay.t); monsterSay.t = setTimeout(() => { $('dv-caption').hidden = true; }, 3500);
  if (window.speechSynthesis) try { const u = new SpeechSynthesisUtterance(text); u.pitch = 0.1; u.rate = 0.78; u.volume = 1; window.speechSynthesis.speak(u); } catch { /* */ }
}

/* ---------------- the diver ---------------- */
const ez = createCopilot({ name: () => loadSave().callsign || null });
const st = { phase: 'title', light: false, ciphers: 0, treasure: [], bites: 0, collapsed: false, gateOpen: false, t: 0, breathT: 0, lastY: 0, vy: 0, yaw: Math.PI, pitch: 0, said: {}, inCaveOnce: false, ezT: 0, checkpoint: null };
let diver = new Diver();
const pos = new THREE.Vector3(BOAT.x, -0.2, BOAT.z - 6);
const vel = new THREE.Vector3();
const keys = new Set();
const walls3 = walls.map((w) => ({ min: w.min, max: w.max }));
function ezSay(key, text, force = false) { if (!force && st.said[key]) return; st.said[key] = true; ez.show(true); ez.say(text, {}, 0, true); }

function start(fromCheckpoint = false) {
  audioOn(); buildCave();
  $('dv-title').hidden = true; $('dv-end').hidden = true; $('dv-hud').hidden = false; document.body.classList.add('dv-diving');
  if (fromCheckpoint && st.checkpoint) {
    const c = st.checkpoint; diver = c.diver; pos.copy(c.pos); Object.assign(st, { ciphers: 0, bites: 0, collapsed: true, gateOpen: false, phase: 'dive' }); rockfall.visible = true; ciphers.forEach((c2) => { c2.taken = false; c2.g.visible = true; }); gateAnim = 0;
    toast('Back in the cave. The rocks are still down behind you.', 4000);
  } else {
    diver = new Diver(); pos.set(BOAT.x - 3, 0.2, BOAT.z - 9); st.lastY = 0.2; st.yaw = 0.25; st.pitch = 0.02;
    Object.assign(st, { phase: 'dive', ciphers: 0, treasure: [], bites: 0, collapsed: false, gateOpen: false, said: {}, inCaveOnce: false, checkpoint: null });
    chests.forEach((c) => { c.taken = false; c.gold.visible = true; }); ciphers.forEach((c) => { c.taken = false; c.g.visible = true; }); rockfall.visible = false; gateAnim = 0;
    toast('Floating at the boat. Hold C (or ▼) to drop under, then follow the yellow line down.', 6000);
    ezSay('brief', `${ez.name}, you're on the line. Follow the yellow rope down to Cipher Hollow — 150 feet. Treasure in the old buildings. Then the bluff at 390 and the cave. Take it easy; you breathe a lot more gas down deep.`, true);
  }
  renderer.domElement.requestPointerLock?.();
}
$('dv-start').addEventListener('click', () => start(false));
$('dv-again').addEventListener('click', () => start(false));
$('dv-cp').addEventListener('click', () => start(true));

addEventListener('keydown', (e) => {
  keys.add(e.code); if (st.phase !== 'dive') return;
  if (e.code === 'KeyF') { st.light = !st.light; tone(st.light ? 880 : 440, 0.08, 0.08); }
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyH') document.body.classList.toggle('dv-help');
  if (e.code === 'Escape') document.exitPointerLock?.();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
renderer.domElement.addEventListener('click', () => { if (st.phase === 'dive') renderer.domElement.requestPointerLock?.(); });
addEventListener('mousemove', (e) => { if (document.pointerLockElement !== renderer.domElement) return; st.yaw -= e.movementX * 0.0022; st.pitch = clamp(st.pitch - e.movementY * 0.0022, -1.45, 1.45); });
// touch: left half swims, right half looks
const touch = { move: null, look: null, mx: 0, my: 0 };
addEventListener('touchstart', (e) => { for (const t of e.changedTouches) { if (t.clientX < innerWidth / 2) touch.move = { id: t.identifier, x: t.clientX, y: t.clientY }; else touch.look = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: true });
addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { if (touch.move && t.identifier === touch.move.id) { touch.mx = clamp((t.clientX - touch.move.x) / 60, -1, 1); touch.my = clamp((t.clientY - touch.move.y) / 60, -1, 1); } if (touch.look && t.identifier === touch.look.id) { st.yaw -= (t.clientX - touch.look.x) * 0.005; st.pitch = clamp(st.pitch - (t.clientY - touch.look.y) * 0.005, -1.45, 1.45); touch.look.x = t.clientX; touch.look.y = t.clientY; } } }, { passive: true });
addEventListener('touchend', (e) => { for (const t of e.changedTouches) { if (touch.move && t.identifier === touch.move.id) { touch.move = null; touch.mx = touch.my = 0; } if (touch.look && t.identifier === touch.look.id) touch.look = null; } });
document.querySelectorAll('[data-k]').forEach((b) => { const k = b.dataset.k; b.addEventListener('touchstart', (e) => { e.preventDefault(); keys.add(k); if (k === 'KeyF' || k === 'KeyE') dispatchEvent(new KeyboardEvent('keydown', { code: k })); }); b.addEventListener('touchend', () => keys.delete(k)); });

function interact() {
  for (const c of chests) if (!c.taken && c.g.position.distanceTo(pos) < 2.6) {
    c.taken = true; c.gold.visible = false; st.treasure.push(c.i); tone(660, 0.2, 0.15, 'triangle'); setTimeout(() => tone(990, 0.3, 0.12, 'triangle'), 120);
    toast(`Treasure: ${c.name}. Worth ${c.afk} AFK when you get it home.`, 4500); ezSay('t' + c.i, `${['Nice', 'Beautiful', 'Look at that'][c.i % 3]}, ${ez.name}. ${st.treasure.length} of ${chests.length}.`, true); return;
  }
  if (Math.abs(pos.y) < 1.2 && Math.hypot(pos.x - BOAT.x, pos.z - (BOAT.z + 5.6)) < 4) climbOut();
}

/* ---------------- physics: swim, collide, breathe ---------------- */
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
function collide(p, prev) {
  if (inCave([p.x, p.y, p.z])) {
    const opts = { collision: true, collapsed: st.collapsed, gateOpen: st.gateOpen }, ok = (q) => caveSDF([q.x, q.y, q.z], opts) < -0.55;
    if (!ok(p)) { const t = p.clone(); t.x = prev.x; if (ok(t)) { p.copy(t); return; } t.copy(p); t.y = prev.y; if (ok(t)) { p.copy(t); return; } t.copy(p); t.z = prev.z; if (ok(t)) { p.copy(t); return; } p.copy(prev); }
    return;
  }
  p.y = Math.min(p.y, 0.2); const floor = bottomY(p.x, p.z) + 0.7; if (p.y < floor) p.y = floor;
  p.x = clamp(p.x, -420, 420); p.z = clamp(p.z, -460, 320);
  for (const w of walls3) { if (p.x > w.min[0] - 0.4 && p.x < w.max[0] + 0.4 && p.y > w.min[1] && p.y < w.max[1] + 0.4 && p.z > w.min[2] - 0.4 && p.z < w.max[2] + 0.4) { p.x = prev.x; p.z = prev.z; if (p.y > w.max[1]) p.y = Math.max(p.y, w.max[1] + 0.4); } }
  // the bluff face, apart from the cave window (the cave mesh shapes the holes)
  if (p.z < CAVE_FACE + 0.6 && !(p.x > CAVE_RECT.x0 && p.x < CAVE_RECT.x1 && p.y > CAVE_RECT.y0 && p.y < CAVE_RECT.y1)) p.z = CAVE_FACE + 0.6;
  if (p.z < CAVE_FACE + 0.6 && caveSDF([p.x, p.y, CAVE_FACE - 0.6], { collision: true, collapsed: st.collapsed, gateOpen: st.gateOpen }) > -0.55) p.z = Math.max(p.z, CAVE_FACE + 0.6);
}
let gateAnim = 0;
function swim(dt) {
  const prev = pos.clone(), depth = -pos.y;
  fwd.set(-Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), -Math.cos(st.yaw) * Math.cos(st.pitch));
  right.set(Math.cos(st.yaw), 0, -Math.sin(st.yaw));
  let f = 0, s = 0, v = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) s += 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) s -= 1;
  if (keys.has('Space')) v += 1; if (keys.has('KeyC') || keys.has('ControlLeft')) v -= 1;
  f -= touch.my; s += touch.mx;
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight'), top = sprint ? 1.9 : 1.15;
  const want = new THREE.Vector3().addScaledVector(fwd, f).addScaledVector(right, s).addScaledVector(up, v); if (want.lengthSq() > 1) want.normalize(); want.multiplyScalar(top);
  vel.lerp(want, Math.min(1, dt * 1.6)); // water drag: you glide
  if (pos.y > -1.2 && v >= 0 && !(f > 0 && st.pitch < -0.25)) vel.y = (0.2 - pos.y) * 1.5; // positively buoyant at the surface until you dump air and drop
  pos.addScaledVector(vel, dt); collide(pos, prev);
  // silt: kick near the bottom and it clouds up
  if (!inCave([pos.x, pos.y, pos.z]) && pos.y - bottomY(pos.x, pos.z) < 1.6 && vel.length() > 0.8) for (let i = 0; i < 3; i++) { const k = siltI++ % SILT; siltPos[k * 3] = pos.x + rnd(-1, 1); siltPos[k * 3 + 1] = bottomY(pos.x, pos.z) + rnd(0.2, 1.2); siltPos[k * 3 + 2] = pos.z + rnd(-1, 1); siltLife[k] = 8; }
  // dive physiology
  st.vy = (pos.y - st.lastY) / Math.max(dt, 1e-4); st.lastY = pos.y;
  const stop = diver.stop(), holding = stop > 0 && depth <= stop + 1.6 && depth >= stop - 0.5 && Math.abs(st.vy) < 0.15;
  const rateMpm = st.vy * 60 / (holding ? STOP_X : TIME_X);
  diver.step(dt, Math.max(0, -pos.y), rateMpm, sprint ? 1.6 : (st.monsterNear ? 1.4 : 1), holding);
  st.holding = holding; st.rate = rateMpm;
  // breathing: inhale hiss, exhale bubbles (faster when working)
  st.breathT -= dt; if (st.breathT <= 0) { st.breathT = sprint ? 2.2 : 3.6; hiss(0.9, 1600, 0.05); setTimeout(() => { hiss(1.1, 400, 0.08); for (let i = 0; i < 14; i++) { const k = bubI++ % BUB; bubPos[k * 3] = pos.x + rnd(-0.15, 0.15); bubPos[k * 3 + 1] = pos.y + 0.3 + rnd(0, 0.2); bubPos[k * 3 + 2] = pos.z + rnd(-0.15, 0.15); bubV[k] = rnd(0.5, 1.1); } }, 1000); }
}

/* ---------------- the cave events: collapse, ciphers, gate, monsters ---------------- */
function caveEvents(dt) {
  const p = [pos.x, pos.y, pos.z];
  if (!st.inCaveOnce && inCave(p)) { st.inCaveOnce = true; card('cave', 'THE CAVE · 390 FT · THEY LIVE IN HERE'); ezSay('cave', `390 feet, ${ez.name}. The cave. Stay off the walls, keep your light on, and watch your gas — every breath down here is thirteen at the surface.`); }
  const h = CAVE_NODES.H;
  if (!st.collapsed && Math.hypot(pos.x - h[0], pos.y - h[1], pos.z - h[2]) < CHAMBERS.H - 1) {
    st.collapsed = true; rockfall.visible = true; growl(); shake = 1.4; tone(55, 1.6, 0.4, 'sawtooth');
    st.checkpoint = { diver: Object.assign(Object.create(Object.getPrototypeOf(diver)), JSON.parse(JSON.stringify(diver))), pos: pos.clone() };
    toast('The tunnel behind you just collapsed. The only way out is the gate — and the gate wants eight golden ciphers.', 7000);
    ezSay('collapse', `${ez.name}! The way back is gone. Rocks. Don't panic — breathe slow. There's a golden gate on the east side. Eight ciphers open it. Find them.`);
  }
  for (const c of ciphers) {
    if (c.taken) continue; c.g.rotation.y += dt * 0.8;
    if (c.g.position.distanceTo(pos) < 1.6) { c.taken = true; c.g.visible = false; st.ciphers++; tone(784, 0.25, 0.15, 'triangle'); setTimeout(() => tone(1175, 0.4, 0.12, 'triangle'), 140); toast(`Golden cipher ${st.ciphers} of 8.`, 2500); if (st.ciphers === 8) { st.gateOpen = true; card('chamber', 'EIGHT GOLDEN CIPHERS · THE GATE IS OPENING'); ezSay('gate', `That's eight, ${ez.name}. Listen — the gate is opening. East side, past the last chamber. Then up slow.`); toast('All eight ciphers — the gate is opening!', 5000); tone(392, 1.5, 0.2, 'triangle'); } }
  }
  if (st.gateOpen && gateAnim < 1) { gateAnim = Math.min(1, gateAnim + dt * 0.35); gate.position.set(gp[0], gp[1] - gateAnim * 7, gp[2]); }
  // the things in the dark
  st.monsterNear = false;
  for (const m of monsters) {
    const mp = m.m.position, d = mp.distanceTo(pos), lit = st.light && d < 16 && fwd.angleTo(mp.clone().sub(camera.position).normalize()) < 0.4;
    m.t += dt; m.fleeT = Math.max(0, m.fleeT - dt); m.biteT = Math.max(0, m.biteT - dt);
    if (lit && m.fleeT <= 0 && d < 12) { m.fleeT = 2.6; growl(); }
    let target, speed;
    const c = CAVE_NODES[m.home];
    if (m.fleeT > 0) { target = mp.clone().add(mp.clone().sub(pos).setLength(5)); speed = 2.4; }
    else if (d < 24 && inCave([pos.x, pos.y, pos.z])) { target = pos.clone(); speed = 1.35 + Math.sin(m.t * 0.7) * 0.35 + (d < 6 ? 0.5 : 0); if (st.t - m.spokeT > 9) { m.spokeT = st.t; monsterSay(MONSTER_LINES[Math.floor(Math.random() * MONSTER_LINES.length)]); } st.monsterNear = true; }
    else { target = new THREE.Vector3(c[0] + Math.sin(m.t * 0.3 + m.i) * 6, c[1] + Math.sin(m.t * 0.5) * 2, c[2] + Math.cos(m.t * 0.27 + m.i) * 6); speed = 0.6; }
    const want = target.sub(mp).setLength(speed); m.v.lerp(want, Math.min(1, dt * 1.8));
    const prev = mp.clone(); mp.addScaledVector(m.v, dt);
    if (caveSDF([mp.x, mp.y, mp.z], { collision: true, collapsed: st.collapsed, gateOpen: st.gateOpen }) > -0.9) mp.copy(prev);
    m.m.lookAt(mp.clone().sub(m.v)); m.m.userData.tail.rotation.y = Math.sin(m.t * 6) * 0.5; m.m.userData.jaw.rotation.x = d < 5 ? 0.35 + Math.sin(m.t * 9) * 0.2 : 0.05;
    if (d < 1.9 && m.biteT <= 0 && m.fleeT <= 0) {
      m.biteT = 3; m.fleeT = 1.8; st.bites++; diver.gasL *= 0.85; shake = 1; $('dv-hurt').classList.remove('on'); void $('dv-hurt').offsetWidth; $('dv-hurt').classList.add('on'); growl();
      if (st.bites >= 3) return end('eaten');
      toast(`It bit you — and your hose. Lost gas. ${3 - st.bites} more and it eats you. Shine your light in its face (F)!`, 4500);
    }
  }
}

/* ---------------- photoreal art from the diving/ pack: zone cards ---------------- */
const PHOTO = { surface: './photo-dive-surface.js', town: './photo-dive-town.js', cave: './photo-dive-cave.js', chamber: './photo-dive-chamber.js' };
async function photo(id) { try { const m = await import(PHOTO[id]); return typeof m.default === 'string' && m.default.startsWith('data:image/') ? m.default : null; } catch { return null; } }
async function card(id, caption) {
  const src = await photo(id); if (!src || st.phase !== 'dive') return;
  const f = $('dv-card'); $('dv-card-img').src = src; $('dv-card-cap').textContent = caption; f.hidden = true; void f.offsetWidth; f.hidden = false;
  clearTimeout(card.t); card.t = setTimeout(() => { f.hidden = true; }, 6000);
}

/* ---------------- the way home ---------------- */
function climbOut() {
  if (diver.stop() > 0) { toast(`Not yet — your computer still has a stop at ${Math.round(diver.stop() * FT / 10) * 10} ft.`, 3500); return; }
  end(st.ciphers === 8 ? 'win' : 'surface');
}
function end(kind) {
  if (st.phase !== 'dive') return; record.end(kind); st.phase = 'end'; document.exitPointerLock?.(); window.speechSynthesis?.cancel();
  const tre = st.treasure.reduce((a, i) => a + chests[i].afk, 0), clean = kind === 'win' || kind === 'surface';
  const pay = clean ? tre + (kind === 'win' ? 8 * 60 + 200 : 0) : 0;
  const v = patchSave((s) => { s.afk = (s.afk ?? 250) + pay; s.dive = s.dive || { runs: 0, wins: 0, deepest: 0 }; s.dive.runs++; if (kind === 'win') s.dive.wins++; s.dive.deepest = Math.max(s.dive.deepest, Math.round(diver.maxDepth * FT)); s.dive.ciphers = Math.max(s.dive.ciphers || 0, st.ciphers); });
  const T = { win: ['OUT ALIVE', `You found all eight golden ciphers, beat the things in the dark, and decompressed all the way up. Treasure ${tre} AFK + ciphers ${8 * 60} + clean deco 200 = +${pay} AFK (${v.afk.toLocaleString()} AFK).`],
    surface: ['BACK ON THE BOAT', `${tre ? `You brought up ${st.treasure.length} treasure${st.treasure.length > 1 ? 's' : ''}: +${pay} AFK.` : 'A clean dive.'} The cave and its eight ciphers are still down there at 390 feet.`],
    eaten: ['EATEN', 'When it got you, it ate you. Nothing comes up from the cave. The treasure stays down there.'],
    bent: ['BENT', 'You went above your decompression ceiling. Decompression sickness — the boat crew hauls you to the chamber. The treasure stays down there.'],
    gas: ['OUT OF GAS', 'Your tanks ran dry. The lake keeps everything you found.'] }[kind];
  const ep = $('dv-end-photo'); ep.hidden = true; photo(kind === 'win' ? 'chamber' : kind === 'surface' ? 'surface' : 'cave').then((src) => { if (src) { ep.src = src; ep.hidden = false; } });
  $('dv-end-title').textContent = T[0]; $('dv-end-text').textContent = T[1] + (kind === 'win' ? (' ' + heistJob('diver')).trimEnd() : ''); $('dv-end').hidden = false; $('dv-hud').hidden = true; ez.show(false);
  $('dv-cp').hidden = !(st.checkpoint && (kind === 'eaten' || kind === 'gas' || kind === 'bent') && inCave([pos.x, pos.y, pos.z]));
}

/* ---------------- HUD: the dive computer ---------------- */
function fmtMin(m) { return `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`; }
function hud(dt) {
  st.hudT = (st.hudT || 0) - dt; if (st.hudT > 0) return; st.hudT = 0.2;
  const depthFt = Math.max(0, -pos.y * FT), stop = diver.stop(), ceil = diver.ceiling();
  $('dv-depth').textContent = `${Math.round(depthFt)}`; $('dv-max').textContent = `MAX ${Math.round(diver.maxDepth * FT)} ft`;
  $('dv-time').textContent = fmtMin(diver.diveMin) + (st.holding ? ` · ${STOP_X}×` : ` · ${TIME_X}×`);
  $('dv-gas').textContent = `${diver.bar} bar`; $('dv-gasbar').value = diver.gasL / diver.gasMax; $('dv-mix').textContent = `${GASES[diver.gas].name} · ppO₂ ${diver.ppO2().toFixed(2)}`;
  st.ttsT = (st.ttsT || 0) - 0.2; if (st.ttsT <= 0) { st.ttsT = 2; st.tts = diver.tts(); st.ndl = diver.ndl(); }
  $('dv-deco').textContent = stop > 0 ? `STOP ${Math.round(stop * FT / 10) * 10} ft · CEIL ${Math.round(ceil * FT)} ft · TTS ${st.tts} min` : `NO DECO · NDL ${st.ndl >= 99 ? '99+' : st.ndl} min`;
  $('dv-deco').classList.toggle('deco', stop > 0); $('dv-deco').classList.toggle('violate', depthFt < ceil * FT - 3);
  const r = st.rate || 0; $('dv-rate').textContent = `${r > 0.2 ? '▲' : r < -0.2 ? '▼' : '■'} ${Math.abs(r * FT).toFixed(0)} ft/min`; $('dv-rate').classList.toggle('fast', r > MAX_ASCENT);
  const g = gpsOf(pos.x, pos.z); $('dv-gps').textContent = `GPS ${g.lat.toFixed(5)}°N ${Math.abs(g.lon).toFixed(5)}°W · ${LAKE.name}`;
  $('dv-loot').textContent = `💰 ${st.treasure.length}/${chests.length} · ⟁ ${st.ciphers}/8${st.bites ? ` · 🩸 ${st.bites}/3` : ''}${st.light ? ' · 🔦' : ''}`;
  const near = life.nearest(pos); $('dv-guide').textContent = near ? `🐟 ${near}` : ''; $('dv-guide').hidden = !near;
  // Ezmerelda on the deco: hold here, slow down, the gas
  if (stop > 0 && depthFt < (stop + 2) * FT && st.t - st.ezT > 20) { st.ezT = st.t; ez.show(true); ez.say(`Hold at ${Math.round(stop * FT / 10) * 10} feet, ${ez.name}. ${st.tts} minutes to the surface.`, {}, 0, true); }
  if (r > MAX_ASCENT && st.t - (st.fastSaid || -99) > 8) { st.fastSaid = st.t; ez.show(true); ez.say(`Slow down, ${ez.name}! Thirty feet a minute.`, {}, 0, true); tone(1200, 0.15, 0.1, 'square'); }
  if (diver.gasL / diver.gasMax < 0.25 && !st.said.gas) ezSay('gas', `${ez.name}, a quarter of your gas left. Time to head home.`);
  if (depthFt > 140 && !st.said.town) card('town', 'CIPHER HOLLOW · MAIN STREET · DROWNED 1931');
  if (depthFt > 140 && !st.said.town) ezSay('town', `Welcome to Cipher Hollow. Main street, 1931. The bank, the store, the church — the old folks left more than furniture down here.`);
  if (narcFx > 0.4 && !st.said.narc) ezSay('narc', `Feeling a little fuzzy? That's narcosis. Breathe, ${ez.name}. It passes when you go up.`);
}

/* ---------------- render loop ---------------- */
let last = performance.now(), shake = 0, narcFx = 0;
const tmpC = new THREE.Color();
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt); st.t += dt;
  if (st.phase === 'dive') {
    swim(dt); caveEvents(dt); hud(dt);
    if (diver.bent && st.phase === 'dive') end('bent'); else if (diver.gasL <= 0 && pos.y < -1.5) end('gas');
  } else if (st.phase === 'title') { if (!motionPreference.matches) st.yaw += dt * 0.05; pos.set(BOAT.x - 20 + Math.sin((motionPreference.matches ? 0 : st.t) * 0.1) * 6, -6, BOAT.z - 30); st.pitch = -0.15; }
  // camera
  narcFx = diver.narcosis();
  camera.position.copy(pos); if (shake > 0) { shake = Math.max(0, shake - dt); const sx = rnd(-0.08, 0.08) * shake, sy = rnd(-0.08, 0.08) * shake; if (!motionPreference.matches) { camera.position.x += sx; camera.position.y += sy; } }
  camera.rotation.set(st.pitch + (motionPreference.matches ? 0 : Math.sin(st.t * 0.9) * 0.01 * narcFx), st.yaw, motionPreference.matches ? 0 : Math.sin(st.t * 0.6) * 0.04 * narcFx, 'YXZ');
  // light and water colour by depth: green near the top, black down deep, nothing in the cave but your lamp
  const depth = Math.max(0, -camera.position.y), under = camera.position.y < 0, caveIn = inCave([camera.position.x, camera.position.y, camera.position.z]);
  const sunK = caveIn ? 0 : Math.exp(-depth / 22);
  if (under) {
    tmpC.copy(GREEN).lerp(DEEP, clamp(depth / 70, 0, 1)); scene.fog.color.copy(tmpC); scene.background = tmpC; scene.fog.density = caveIn ? 0.045 : 0.016 + clamp(depth / 400, 0, 0.016);
    hemi.intensity = 0.15 + 0.8 * sunK; sun.intensity = 2.6 * sunK; renderer.toneMappingExposure = 1.05 + (1 - sunK) * 0.35;
    if (audio.lp) audio.lp.frequency.value = 900;
  } else { scene.fog.color.set(0xb8cfe0); scene.background = SKY; scene.fog.density = 0.0012; hemi.intensity = 0.9; sun.intensity = 2.6; renderer.toneMappingExposure = 1.0; if (audio.lp) audio.lp.frequency.value = 9000; }
  surfU.uUnder.value = under ? 1 : 0; surfU.uTime.value = motionPreference.matches ? 0 : st.t; causticU.uTime.value = surfU.uTime.value; causticU.uSurf.value = caveIn ? 0 : 1;
  lamp.intensity = st.light ? (under ? 55 : 0) : 0; fill.intensity = st.light && under ? (caveIn ? 5 : 2.5) : 0; beam.visible = st.light && under; beamU.opacity.value = caveIn ? 0.016 : 0.024;
  sun.position.set(camera.position.x + 80, 300, camera.position.z + 140); sun.target.position.set(camera.position.x, camera.position.y - 20, camera.position.z);
  rays.visible = under && depth < 40 && !caveIn && Math.hypot(camera.position.x - BOAT.x, camera.position.z - BOAT.z) < 65; for (const r of rays.children) r.material.opacity = 0.018 * Math.exp(-depth / 18);
  skyDome.position.copy(camera.position); skyDome.visible = !under;
  // particles follow you
  for (let i = 0; i < SNOW; i++) { const k = i * 3; snowPos[k + 1] -= dt * 0.02; for (let a = 0; a < 3; a++) { const c = camera.position.getComponent(a); if (snowPos[k + a] < c - 15) snowPos[k + a] += 30; if (snowPos[k + a] > c + 15) snowPos[k + a] -= 30; } }
  snowGeo.attributes.position.needsUpdate = true; snow.visible = under;
  for (let i = 0; i < BUB; i++) { const k = i * 3; if (bubPos[k] > 9000) continue; bubPos[k + 1] += bubV[i] * dt; bubPos[k] += Math.sin(st.t * 3 + i) * dt * 0.1; const top = inCave([bubPos[k], bubPos[k + 1], bubPos[k + 2]]) && caveSDF([bubPos[k], bubPos[k + 1] + 0.2, bubPos[k + 2]]) > 0; if (bubPos[k + 1] > 0 || top) bubPos[k] = 9999; }
  bubGeo.attributes.position.needsUpdate = true;
  for (let i = 0; i < SILT; i++) { if (siltLife[i] <= 0) continue; siltLife[i] -= dt; siltPos[i * 3 + 1] += dt * 0.05; if (siltLife[i] <= 0) siltPos[i * 3] = 9999; }
  siltGeo.attributes.position.needsUpdate = true;
  life.update(dt, pos);
  for (const c of chests) if (!c.taken) c.gold.material.emissiveIntensity = 0.6 + Math.sin(st.t * 2 + c.i) * 0.25;
  $('dv-narc').style.opacity = String(narcFx * 0.55);
  if (composer && under) composer.render(); else renderer.render(scene, camera);
}
resize(); requestAnimationFrame(loop);
const best = loadSave().dive; if (best) $('dv-best').textContent = `Your best: ${best.wins ? `${best.wins} escape${best.wins > 1 ? 's' : ''} · ` : ''}deepest ${best.deepest} ft · ${best.ciphers || 0}/8 ciphers`;
window.OzarkDive = { st, pos, vel, get diver() { return diver; }, start, end, keys, life, monsters, chests, ciphers, scene, camera, renderer, swim, caveEvents, collide, buildCave, simulate(sec) { for (let i = 0; i < sec * 30 && st.phase === 'dive'; i++) { st.t += 1 / 30; swim(1 / 30); caveEvents(1 / 30); } } };
