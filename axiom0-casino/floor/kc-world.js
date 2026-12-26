/**
 * KC WORLD — the Kansas City grid the Oracle presides over.
 * Modern-day Tron, real city: a glossy obsidian floor etched with gold and
 * cyan circuit lines laid out on downtown Kansas City's streets, the
 * Missouri River as a fiber-optic ribbon, low amber fog, Art Deco towers
 * with lit windows and audio-reactive gold channels, a rotating wireframe
 * halo after the old Western Auto sign, City of Fountains data fountains,
 * spinning vinyl monolith portals and the gold data-disks of the hunt.
 * Everything is procedural (canvas + GLSL); nothing is downloaded.
 * Coordinates: metres, x = east, z = south (north is −z). The Sanctum is at 0,0.
 */
import * as THREE from './three.module.js';

export const WORLD_R = 124;
export const SANCTUM = { x: 0, z: 0, r: 7.2 };
// The real casino hall stands west of downtown, door facing the Sanctum.
export const HALL_PLACE = { x: -64, z: 0, rot: Math.PI / 2, rect: [-109, -39, -31, 31] }; // rect: x0,x1,z0,z1
// The Amphitheater stands across the grid, south, facing north.
export const AMPH = { x: 0, z: 66, rect: [-27, 27, 40, 82] };

// Downtown KC, simplified. N–S streets west→east, E–W streets north→south.
const NS = [['Central', -34], ['Wyandotte', -27], ['Baltimore', -20], ['Main', -13], ['Walnut', -6.5], ['Grand', 7], ['McGee', 13.5],
  ['Oak', 20], ['Locust', 27], ['Cherry', 34], ['Holmes', 41], ['Charlotte', 48], ['Paseo', 60], ['Vine', 72]];
const EW = [['5th', -52], ['7th', -43], ['9th', -35], ['10th', -29], ['11th', -23], ['12th', -17], ['13th', -10], ['14th', 10],
  ['Truman Rd', 16], ['16th', 22], ['17th', 28], ['18th', 34], ['19th', 40], ['20th', 46], ['22nd', 54], ['Pershing', 62], ['25th', 72]];
const AVENUES = new Set(['Main', 'Grand']);
// Missouri River (north edge of downtown) and the Kaw joining from the southwest.
const RIVER = [[-130, -74], [-100, -66], [-78, -70], [-58, -80], [-30, -84], [-6, -80], [18, -72], [44, -70], [70, -78], [96, -90], [130, -96]];
const KAW = [[-78, -70], [-90, -52], [-118, -38]];

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const GOLD = new THREE.Color(1.0, 0.7, 0.24), CYAN = new THREE.Color(0.12, 0.9, 1.0), AMBER = new THREE.Color(1.0, 0.55, 0.18);

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const glslArr = (vals) => vals.map(f).join(',');
const glslVec2 = (pts) => pts.map(([x, z]) => `vec2(${f(x)},${f(z)})`).join(',');

export function riverZAt(x) {
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1];
    if (x >= ax && x <= bx) return az + (bz - az) * (x - ax) / (bx - ax);
  }
  return -80;
}

/* ---------------- shared bits ---------------- */

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Gold Art Deco lettering on a transparent sprite.
export function decoLabel(text, { color = '#ffcf6e', size = 64, glow = 1.4, scale = 1, sub = '' } = {}) {
  const font = `600 ${size}px "Futura","Avenir Next","Century Gothic","Josefin Sans",system-ui,sans-serif`;
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  g.font = font; const w = Math.ceil(g.measureText(text).width + size * 1.4);
  c.width = Math.max(64, w); c.height = Math.round(size * (sub ? 2.1 : 1.6));
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = size * 0.25; g.fillStyle = color;
  g.letterSpacing = Math.round(size * 0.12) + 'px';
  g.fillText(text, c.width / 2, size * 0.8);
  if (sub) { g.font = `500 ${Math.round(size * 0.42)}px system-ui,sans-serif`; g.globalAlpha = .85; g.fillText(sub, c.width / 2, size * 1.62); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
  m.color.setScalar(glow);
  const s = new THREE.Sprite(m);
  const k = scale * 0.02; s.scale.set(c.width * k, c.height * k, 1);
  return s;
}

function glowMat(color, k = 2) {
  return new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(k), toneMapped: false });
}

/* ---------------- Adinkra + Bakongo glyph atlas ---------------- */
// Simplified line drawings, respectfully kept recognisable. 4 x 2 atlas.
export const GLYPHS = [
  ['ADINKRAHENE', 'greatness, leadership'], ['SANKOFA', 'go back and fetch it'], ['DWENNIMMEN', 'humility with strength'],
  ['NKYINKYIM', 'initiative, versatility'], ['EBAN', 'love, safety, security'], ['AKOMA NTOSO', 'understanding, agreement'],
  ['NSOROMMA', 'a child of the heavens'], ['DIKENGA', 'Bakongo cosmogram: the cycle of life'],
];
function glyphAtlas() {
  return canvasTexture(1024, 512, (g) => {
    g.clearRect(0, 0, 1024, 512); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    const cell = (i, fn) => { g.save(); g.translate((i % 4) * 256 + 128, Math.floor(i / 4) * 256 + 128); fn(); g.restore(); };
    const circ = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); fill ? g.fill() : g.stroke(); };
    cell(0, () => { circ(0, 0, 92); circ(0, 0, 60); circ(0, 0, 26, true); });
    cell(1, () => { g.beginPath(); g.moveTo(0, 92); g.bezierCurveTo(-90, 30, -96, -40, -48, -70); g.bezierCurveTo(-10, -90, 0, -54, 0, -30);
      g.bezierCurveTo(0, -54, 10, -90, 48, -70); g.bezierCurveTo(96, -40, 90, 30, 0, 92); g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 40, -20, 22, 0, Math.PI * 1.6 * s, s < 0); g.stroke(); }
      g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 56); g.stroke(); });
    cell(2, () => { for (const s of [-1, 1]) for (const t of [-1, 1]) { g.beginPath(); g.arc(s * 46, t * 40, 34, 0, Math.PI * 1.5); g.stroke(); }
      g.beginPath(); g.moveTo(-12, -90); g.lineTo(-12, 90); g.moveTo(12, -90); g.lineTo(12, 90); g.stroke(); });
    cell(3, () => { g.beginPath(); g.moveTo(-60, -96); for (let k = 0; k < 5; k++) { g.lineTo(k % 2 ? -60 : 60, -96 + (k + 1) * 38); } g.stroke(); });
    cell(4, () => { g.strokeRect(-88, -88, 176, 176); g.strokeRect(-48, -48, 96, 96); g.beginPath(); g.moveTo(-88, -88); g.lineTo(-48, -48); g.moveTo(88, -88); g.lineTo(48, -48); g.moveTo(-88, 88); g.lineTo(-48, 48); g.moveTo(88, 88); g.lineTo(48, 48); g.stroke(); });
    cell(5, () => { for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(0, -18); g.bezierCurveTo(-40, -50, -20, -96, 0, -70); g.bezierCurveTo(20, -96, 40, -50, 0, -18); g.stroke(); g.restore(); } circ(0, 0, 14, true); });
    cell(6, () => { for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -92); g.stroke(); g.restore(); } circ(0, 0, 30); circ(0, 0, 10, true); });
    cell(7, () => { circ(0, 0, 80); g.beginPath(); g.moveTo(-104, 0); g.lineTo(104, 0); g.moveTo(0, -104); g.lineTo(0, 104); g.stroke();
      for (const [x, y] of [[0, -80], [80, 0], [0, 80], [-80, 0]]) circ(x, y, 18, true); });
  });
}

/* ---------------- the obsidian grid floor ---------------- */

function floorMaterial(u) {
  const nsIdx = NS.map(([n]) => (AVENUES.has(n) ? 1 : 0));
  return new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`
      out vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      precision highp float;
      in vec3 vW;
      uniform float uTime, uPulse, uWaveT, uRadius, uFogDensity, uWarm, uLift;
      uniform vec2 uWaveC;
      uniform vec3 uHalo, uFogColor;
      uniform vec4 uHall, uAmph;
      uniform sampler2D uGlyphs;
      #define NNS ${NS.length}
      #define NEW ${EW.length}
      const float NSX[NNS] = float[NNS](${glslArr(NS.map((s) => s[1]))});
      const float NSA[NNS] = float[NNS](${glslArr(nsIdx)});
      const float EWZ[NEW] = float[NEW](${glslArr(EW.map((s) => s[1]))});
      const vec2 RIV[${RIVER.length}] = vec2[${RIVER.length}](${glslVec2(RIVER)});
      const vec2 KAW[${KAW.length}] = vec2[${KAW.length}](${glslVec2(KAW)});
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float lineAA(float d, float w){ float aa = fwidth(d) * 1.25; return 1. - smoothstep(w, w + aa, d); }
      float seg(vec2 p, vec2 a, vec2 b, out float t){ vec2 pa=p-a, ba=b-a; t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*t); }
      float riverZ(float x){ for(int i=0;i<${RIVER.length - 1};i++){ vec2 a=RIV[i], b=RIV[i+1]; if(x>=a.x && x<=b.x) return mix(a.y,b.y,(x-a.x)/(b.x-a.x)); } return -80.; }
      float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
      float inRect(vec2 p, vec4 r, float pad){ return step(r.x-pad,p.x)*step(p.x,r.y+pad)*step(r.z-pad,p.y)*step(p.y,r.w+pad); }
      void main(){
        vec2 p = vW.xz; float r = length(p);
        vec3 V = normalize(cameraPosition - vW);
        // Obsidian: near-black glass with a faint ripple in the polish.
        float grain = noise(p * 1.7) * .5 + noise(p * 6.3) * .25;
        vec3 N = normalize(vec3((noise(p*.9)-.5)*.05, 1., (noise(p*.9+7.)-.5)*.05));
        vec3 col = vec3(.010,.010,.016) + grain * .006;
        vec3 R = reflect(-V, N);
        float fres = pow(1. - max(dot(V, N), 0.), 5.);
        vec3 toHalo = normalize(uHalo - vW);
        col += vec3(.03,.024,.045) * fres;
        col += vec3(1.,.5,.18) * pow(max(dot(R, toHalo), 0.), 140.) * (.3 + uPulse);
        col += vec3(.03,.02,.04) * smoothstep(.0, 1., R.y) * .6;

        float rz = riverZ(p.x);
        float land = smoothstep(rz + 5., rz + 9., p.y);
        float plaza = smoothstep(11.5, 13.5, r);
        float hall = 1. - inRect(p, uHall, 1.);
        float amph = 1. - inRect(p, uAmph, -1.);
        float mask = land * plaza * hall;

        float gold = 0., cyan = 0.;
        float dxMin = 1e3, dzMin = 1e3;
        for (int i = 0; i < NNS; i++) {
          float d = abs(p.x - NSX[i]); dxMin = min(dxMin, d);
          float av = NSA[i];
          float pk = smoothstep(.965, 1., fract(p.y * .02 - uTime * (.10 + .03 * float(i % 3)) + float(i) * .37));
          float l = lineAA(d, mix(.07, .14, av)) * mask * amph;
          gold += l * (1. - av) * (.42 + 2.6 * pk) + exp(-d * 6.) * .03 * mask * (1. - av);
          cyan += l * av * (.75 + 2.4 * pk) + exp(-d * 4.) * .08 * mask * av;
        }
        for (int j = 0; j < NEW; j++) {
          float d = abs(p.y - EWZ[j]); dzMin = min(dzMin, d);
          float pk = smoothstep(.965, 1., fract(p.x * .02 + uTime * (.09 + .03 * float(j % 4)) + float(j) * .61));
          float jazz = (j == 11) ? 1.6 : 1.;  // 18th Street
          float l = lineAA(d, .08) * mask * amph;
          gold += (l * (.42 + 2.6 * pk) + exp(-d * 6.) * .03 * mask) * jazz;
        }
        // Vias at intersections, and fine circuitry inside the blocks.
        float via = lineAA(abs(length(vec2(dxMin, dzMin)) - .34), .05) * mask;
        gold += via * 1.2;
        vec2 c = floor(p / 2.4); vec2 fc = fract(p / 2.4) - .5; float h = hash(c);
        float trace = h < .3 ? lineAA(abs(fc.y), .018) : (h < .55 ? lineAA(abs(fc.x), .018) : 0.);
        trace += (h > .9) ? lineAA(abs(length(fc) - .12), .02) : 0.;
        float blockInner = smoothstep(.9, 2.2, min(dxMin, dzMin));
        gold += trace * .10 * mask * blockInner * amph;
        // Adinkra symbols set into the blocks like brass inlay.
        vec2 gc = floor(p / 9.); vec2 gl = fract(p / 9.) - .5; float gh = hash(gc + 3.1);
        float emer = 0.;
        if (gh > .66) {
          float id = floor(hash(gc + 9.7) * 7.);     // 0..6 Adinkra (7 = Dikenga, kept for plazas)
          vec2 guv = gl / .62 + .5;
          if (all(greaterThan(guv, vec2(0.))) && all(lessThan(guv, vec2(1.)))) {
            vec2 a = vec2(mod(id, 4.), floor(id / 4.));
            float gs = texture(uGlyphs, (a + guv) / vec2(4., 2.)).a;
            float k = gs * mask * smoothstep(.6, 1.6, min(dxMin, dzMin)) * amph * (.45 + .55 * hash(gc + 1.3));
            if (hash(gc + 5.5) > .5) gold += k * .5; else emer += k * .45;
          }
        }
        // Bakongo cosmogram (Dikenga) laid into the plaza around the Sanctum.
        {
          vec2 duv = p / 26. + .5;
          if (all(greaterThan(duv, vec2(0.))) && all(lessThan(duv, vec2(1.)))) {
            float dk = texture(uGlyphs, (vec2(3., 1.) + duv) / vec2(4., 2.)).a;
            gold += dk * .85 * step(7.6, r);
          }
        }

        // Freeway loop (I-70 / I-35 / I-670) as a double gold trace.
        float loopD = abs(sdBox(p - vec2(0., -14.5), vec2(30.5, 33.5), 7.));
        gold += (lineAA(abs(loopD - .55), .08) + lineAA(abs(loopD + .55), .08)) * land * hall * 1.1;
        // Sanctum Circle.
        gold += lineAA(abs(r - 12.), .13) * 1.5 + lineAA(abs(r - 12.9), .05) * .8;
        // Hall footprint and stage outlined in gold light.
        gold += lineAA(abs(sdBox(p - vec2((uHall.x+uHall.y)*.5,(uHall.z+uHall.w)*.5), vec2((uHall.y-uHall.x)*.5,(uHall.w-uHall.z)*.5), .5)), .1) * 1.3;

        // The Missouri: a fiber-optic ribbon with flowing strands.
        float along = 0., acc = 0., rd = 1e3;
        for (int i = 0; i < ${RIVER.length - 1}; i++) { float t; float d = seg(p, RIV[i], RIV[i+1], t); float L = length(RIV[i+1]-RIV[i]); if (d < rd) { rd = d; along = acc + t * L; } acc += L; }
        float kd = 1e3, kal = 0.;
        for (int i = 0; i < ${KAW.length - 1}; i++) { float t; float d = seg(p, KAW[i], KAW[i+1], t); if (d < kd) { kd = d; kal = t * 30. + float(i) * 30.; } }
        float W = 6.2, KW = 3.4;
        float wr = 1. - smoothstep(W - .3, W, rd), wk = 1. - smoothstep(KW - .3, KW, kd);
        float lat = rd / W, latk = kd / KW;
        float fib = floor(lat * 9.), fibk = floor(latk * 5.);
        float strand = lineAA(abs(fract(lat * 9.) - .5) / 9. * W, .045);
        float flow = pow(.5 + .5 * sin(along * .7 - uTime * (2.2 + hash(vec2(fib, 3.)) * 1.8) + hash(vec2(fib, 9.)) * 40.), 18.);
        float strandk = lineAA(abs(fract(latk * 5.) - .5) / 5. * KW, .04);
        float flowk = pow(.5 + .5 * sin(kal * .8 - uTime * 2.6 + hash(vec2(fibk, 2.)) * 30.), 18.);
        vec3 water = vec3(.012, .006, .05) + INDIGO * (strand * (.2 + 1.6 * flow)) + GOLDC * flow * strand * .9 + GOLDC * .05 * (1. - lat);
        vec3 waterK = vec3(.01, .005, .04) + INDIGO * (strandk * (.15 + 1.6 * flowk)) + GOLDC * flowk * strandk * .7;
        col = mix(col, water * (1. + uPulse * .6), wr);
        col = mix(col, waterK, wk * (1. - wr));
        gold += lineAA(abs(rd - W), .12) * 1.4 + lineAA(abs(kd - KW), .09) * (1. - wr);

        // Waves of light from the Sanctum (or a fountain) on every Oracle event.
        float age = uTime - uWaveT;
        float wave = age > 0. ? exp(-abs(length(p - uWaveC) - age * 30.) * .3) * exp(-age * .32) : 0.;
        float boost = 1. + uPulse * 1.8 + wave * 3.2 + uLift;
        vec3 G = mix(vec3(1.,.70,.24), vec3(1.,.42,.16), uWarm);
        col += G * gold * boost + CYANC * cyan * (1. + uPulse + wave * 2.) + EMER * emer * boost;
        // Edge of the diorama: a gold rim, then the void.
        col += G * lineAA(abs(r - (uRadius - 1.2)), .22) * 2.2;
        col *= smoothstep(uRadius + .2, uRadius - 3., r);
        // Fog (matches scene FogExp2).
        float fd = length(vW - cameraPosition);
        float fogF = 1. - exp(-uFogDensity * uFogDensity * fd * fd);
        col = mix(col, uFogColor, fogF);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace(/CYANC/g, 'vec3(.08,.95,.78)').replace(/INDIGO/g, 'vec3(.32,.22,1.15)').replace(/GOLDC/g, 'vec3(1.,.66,.2)').replace(/EMER/g, 'vec3(.1,.95,.55)'),
  });
}

/* ---------------- low amber fog ---------------- */

function fogLayer(u, y, scale, alpha, seed) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: u.uTime, uRadius: u.uRadius, uY: { value: y } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      varying vec3 vW; uniform float uTime, uRadius;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
      void main(){
        vec2 p = vW.xz * ${scale.toFixed(4)} + vec2(uTime*.018, uTime*.011) + ${seed.toFixed(1)};
        float d = fbm(p + fbm(p*1.7 - uTime*.01));
        float a = smoothstep(.42, .85, d) * ${alpha.toFixed(3)};
        a *= smoothstep(uRadius, uRadius - 14., length(vW.xz));
        float near = length(vW - cameraPosition);
        a *= smoothstep(2.5, 12., near);
        gl_FragColor = vec4(vec3(1.,.56,.2) * (.55 + .45*d), a);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(WORLD_R, 64), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.renderOrder = 2;
  return mesh;
}

/* ---------------- towers ---------------- */

let windowsTex;
function windowTexture() {
  if (windowsTex) return windowsTex;
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  windowsTex = canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 8; y += 16) for (let x = 6; x < w - 6; x += 14) {
      const r = rnd(); if (r < .74) continue;
      g.fillStyle = r > .93 ? '#9fdcff' : r > .78 ? '#ffd9a0' : '#a8783a';
      g.globalAlpha = .25 + rnd() * .55; g.fillRect(x, y, 8, 9);
    }
  });
  windowsTex.wrapS = windowsTex.wrapT = THREE.RepeatWrapping;
  return windowsTex;
}

// Great Zimbabwe coursing: dry-stacked granite courses, slightly irregular.
let stoneTex, chevronTex, plaqueTex;
function stoneTexture() {
  if (stoneTex) return stoneTex;
  let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  stoneTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#17130f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) { let x = -rnd() * 20;
      while (x < w) { const bw = 14 + rnd() * 22, t = 22 + rnd() * 26; g.fillStyle = `rgb(${t + 8},${t + 2},${t - 4})`; g.fillRect(x + 1, y + 1, bw - 2, 8); x += bw; } }
  });
  stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping; return stoneTex;
}
// Chevron band like the walls of the Great Enclosure, lit in gold.
function chevronTexture() {
  if (chevronTex) return chevronTex;
  chevronTex = canvasTexture(256, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath();
    for (let x = -32; x <= w + 32; x += 32) { g.moveTo(x, 50); g.lineTo(x + 16, 14); g.lineTo(x + 32, 50); } g.stroke();
  });
  chevronTex.wrapS = THREE.RepeatWrapping; return chevronTex;
}
// Benin-bronze style relief plaques, re-drawn as circuitry.
function plaqueTexture() {
  if (plaqueTex) return plaqueTex;
  plaqueTex = canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#3a2410'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { const x = i * 128 + 8;
      g.fillStyle = '#5a3918'; g.fillRect(x, 10, 112, h - 20); g.strokeStyle = '#c8954a'; g.lineWidth = 4; g.strokeRect(x + 4, 14, 104, h - 28);
      g.strokeStyle = '#ffcf6e'; g.lineWidth = 3;
      for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + 20 + (k % 3) * 36, 36 + Math.floor(k / 3) * 150, 6, 0, Math.PI * 2); g.stroke(); } // rosettes
      g.beginPath(); g.ellipse(x + 56, 98, 18, 22, 0, 0, Math.PI * 2); g.stroke();                       // head
      g.beginPath(); g.moveTo(x + 56, 120); g.lineTo(x + 56, 176); g.moveTo(x + 26, 140); g.lineTo(x + 86, 140);
      g.moveTo(x + 56, 176); g.lineTo(x + 36, 210); g.moveTo(x + 56, 176); g.lineTo(x + 76, 210); g.stroke(); // figure as circuit
      for (const yy of [76, 82, 88]) { g.beginPath(); g.moveTo(x + 38, yy); g.lineTo(x + 74, yy); g.stroke(); } // coral collar
    }
  });
  plaqueTex.wrapS = THREE.RepeatWrapping; return plaqueTex;
}
function chevronBand(g, width, y, depth) {
  const m = new THREE.MeshBasicMaterial({ map: chevronTexture().clone(), transparent: true, depthWrite: false, toneMapped: false, color: GOLD.clone().multiplyScalar(1.8), side: THREE.DoubleSide });
  m.map.repeat.set(width / 3, 1); m.map.needsUpdate = true;
  for (let side = 0; side < 4; side++) { const a = side * Math.PI / 2; const pl = new THREE.Mesh(new THREE.PlaneGeometry(width, .75), m);
    pl.position.set(Math.sin(a) * (depth / 2 + .05), y, Math.cos(a) * (depth / 2 + .05)); pl.rotation.y = a; g.add(pl); }
  return m;
}

const bronze = () => new THREE.MeshStandardMaterial({ color: 0x2c1f15, metalness: .82, roughness: .42, emissive: 0xffffff, emissiveIntensity: .5 });
const matte = new THREE.MeshStandardMaterial({ color: 0x0b0b10, metalness: .35, roughness: .8 });

// Shared architectural profile: chamfered bronze backing for the illuminated
// vertical strips. The local y-axis is the extrusion/instance height.
let decoTrimKit;
function getDecoTrimKit() {
  if (!decoTrimKit) {
    // Only the exposed front and bevel sides are rendered. The open back
    // sits within 7 mm of the facade; omitting it and tiny caps saves faces.
    const rail = new THREE.BufferGeometry();
    const verts = [];
    const points = [[-.20,-.045],[-.16,.085],[.16,.085],[.20,-.045]];
    // Counter-clockwise winding looking at the front (+z) of the profile.
    for (let i = 0; i < points.length - 1; i++) {
      const [x0,z0] = points[i], [x1,z1] = points[i+1];
      verts.push(x0,-.5,z0, x1,-.5,z1, x1,.5,z1, x0,-.5,z0, x1,.5,z1, x0,.5,z0);
    }
    rail.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    rail.computeVertexNormals();
    decoTrimKit = {
      rail, box: new THREE.BoxGeometry(1, 1, 1),
      bronze: new THREE.MeshStandardMaterial({ color: 0x655039, metalness: .7, roughness: .42 }),
    };
  }
  return decoTrimKit;
}

function decoTower(world, x, z, h, w, band, fineTrim = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const chan = glowMat(GOLD, 1.6);
  const tiers = [[w, h * .52], [w * .78, h * .22], [w * .58, h * .14], [w * .38, h * .07]];
  let y = 0;
  const pm = new THREE.MeshStandardMaterial({ map: plaqueTexture().clone(), metalness: .85, roughness: .38, emissive: 0xffb050, emissiveIntensity: .35 });
  pm.emissiveMap = pm.map; pm.map.repeat.set((w + 1.2) / 5, 1); pm.map.needsUpdate = true;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 2.4, w + 1.2), [pm, pm, matte, matte, pm, pm]); plinth.position.y = 1.2; g.add(plinth);
  const bands = [];
  const kit = fineTrim ? getDecoTrimKit() : null;
  // Near only physical relief, far exact legacy channel placement in
  // tier-sized batches. Hysteresis avoids rapid switching at the threshold.
  const lod = kit && new THREE.LOD();
  const near = kit && new THREE.Group(), far = kit && new THREE.Group();
  if (kit) {
    near.name = 'deco-near'; far.name = 'deco-far';
    lod.addLevel(near, 0); lod.addLevel(far, 48, .1); g.add(lod);
  }
  const batch = (geometry, material, count, name, parent = near) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = name; parent.add(mesh); return mesh;
  };
  const cornices = kit && batch(kit.box, kit.bronze, tiers.length, 'deco-cornice');
  const dummy = kit && new THREE.Object3D();
  const place = (mesh, index, x, y, z, angle, sx, sy, sz) => {
    dummy.position.set(x, y, z); dummy.rotation.y = angle;
    dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  };
  let tierIndex = 0;
  const finish = mesh => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere(); mesh.computeBoundingBox();
  };
  for (const [tw, th] of tiers) {
    // Tier-sized batches retain coarse frustum culling for near-street views.
    const lights = kit && batch(kit.box, chan, 12, 'deco-channel');
    const rails = kit && batch(kit.rail, kit.bronze, 12, 'deco-pilaster');
    const distantLights = kit && batch(kit.box, chan, 12, 'deco-channel-far', far);
    let stripIndex = 0;
    const m = bronze(); const t = windowTexture().clone(); t.repeat.set(tw / 7, th / 9); t.needsUpdate = true;
    const st = stoneTexture().clone(); st.repeat.set(tw / 6, th / 6); st.needsUpdate = true;
    m.map = st; m.color.set(0xffffff); m.metalness = .3; m.roughness = .72; m.emissiveMap = t;
    const tier = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), m); tier.position.y = y + th / 2 + 1.2; g.add(tier);
    for (let side = 0; side < 4; side++) {
      for (const off of [-.3, 0, .3]) {
        const a = side * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a);
        const cx = nx * tw / 2 + nz * off * tw;
        const cz = nz * tw / 2 - nx * off * tw;
        const cy = y + th / 2 + 1.2;
        if (kit) {
          // The mount almost meets the wall; the original glowing channel
          // sits proud of the bronze instead of clipping into the facade.
          place(rails, stripIndex, cx + nx * .052, cy, cz + nz * .052, a, 1, th * .94, 1);
          place(lights, stripIndex, cx + nx * .14, cy, cz + nz * .14, a, .16, th * .92, .08);
          place(distantLights, stripIndex++, cx + nx * .03, cy, cz + nz * .03, a, .16, th * .92, .08);
        } else {
          const s = new THREE.Mesh(new THREE.BoxGeometry(.16, th * .92, .08), chan);
          s.position.set(nx * (tw / 2 + .03) + nz * off * tw, cy, nz * (tw / 2 + .03) - nx * off * tw);
          s.rotation.y = a; g.add(s);
        }
      }
    }
    if (kit) {
      finish(lights); finish(rails); finish(distantLights);
      place(cornices, tierIndex++, 0, y + th + 1.2 - .17, 0, 0, tw + .48, .28, tw + .48);
    }
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(tw + .3, .14, tw + .3), glowMat(GOLD, .9)); ledge.position.y = y + th + 1.2; g.add(ledge);
    bands.push(chevronBand(g, tw, y + th + .6, tw));
    y += th;
  }
  if (kit) finish(cornices);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(w * .14, w * .18, h * .05, 8), glowMat(AMBER, 1.8)); lantern.position.y = y + 1.2 + h * .025; g.add(lantern);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(w * .08, h * .12, 8), glowMat(GOLD, 1.2)); spire.position.y = y + 1.2 + h * .05 + h * .06; g.add(spire);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.35, 10, 8), glowMat(new THREE.Color(1, .15, .1), 2.5)); beacon.position.y = y + 1.2 + h * .17; g.add(beacon);
  world.add(g);
  return { group: g, chan, band, beacon, bands, x, z, r: (w + 1.2) * .72 };
}

// After Great Zimbabwe's Conical Tower: stacked stone, chevron crown, gold seams.
function coneTower(world, x, z, h, r, band) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const st = stoneTexture().clone(); st.repeat.set(r * 1.2, h / 5); st.needsUpdate = true;
  const t = windowTexture().clone(); t.repeat.set(r, h / 8); t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: st, roughness: .75, metalness: .25, emissive: 0xffffff, emissiveIntensity: .45, emissiveMap: t });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(r * .5, r, h, 32), m); cone.position.y = h / 2; g.add(cone);
  const chan = glowMat(GOLD, 1.6);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const seam = new THREE.Mesh(new THREE.BoxGeometry(.14, h * .96, .1), chan);
    const rr = r * .75 + .02; seam.position.set(Math.cos(a) * rr, h / 2, Math.sin(a) * rr); seam.rotation.y = -a; seam.rotation.z = Math.atan((r * .5) / h) * 0; g.add(seam); }
  const cm = new THREE.MeshBasicMaterial({ map: chevronTexture().clone(), transparent: true, toneMapped: false, depthWrite: false, color: GOLD.clone().multiplyScalar(1.8), side: THREE.DoubleSide });
  cm.map.repeat.set(r * 2, 1); cm.map.needsUpdate = true;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * .56, r * .6, 1.2, 32, 1, true), cm); crown.position.y = h * .86; g.add(crown);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * .52, r * .52, .2, 32), glowMat(GOLD, 1.2)); top.position.y = h; g.add(top);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.35, 10, 8), glowMat(new THREE.Color(1, .15, .1), 2.5)); beacon.position.y = h + .6; g.add(beacon);
  world.add(g);
  return { group: g, chan, band, beacon, bands: [cm], x, z, r: r + .6 };
}

function tubeTower(world, x, z, h, r, band) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(r + .9, r + 1.2, 1.4, 24), matte); plinth.position.y = .7; g.add(plinth);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r * .32, r * .32, h, 16), bronze()); core.material.emissiveIntensity = 0; core.position.y = h / 2 + 1.4; g.add(core);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x0b1a1e, metalness: .4, roughness: .06, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.y = h / 2 + 1.4; g.add(glass);
  const pts = []; const turns = h / 3.2;
  for (let i = 0; i <= 400; i++) { const k = i / 400, a = k * turns * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r * .62, 1.6 + k * (h - .4), Math.sin(a) * r * .62)); }
  const chan = glowMat(GOLD, 1.7);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, .09, 6), chan));
  for (let y = 1.4; y < h + 1.4; y += 6) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r + .05, .12, 8, 40), new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 1, roughness: .3 })); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring); }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bronze()); cap.material.emissiveIntensity = 0; cap.position.y = h + 1.4; g.add(cap);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.35, 10, 8), glowMat(new THREE.Color(1, .15, .1), 2.5)); beacon.position.y = h + 1.4 + r + .4; g.add(beacon);
  world.add(g);
  return { group: g, chan, band, beacon, bands: [], x, z, r: r + 1.4 };
}

/* ---------------- the halo (after the Western Auto sign) ---------------- */

function buildHalo(world) {
  const g = new THREE.Group(); g.position.set(0, 66, -6); g.rotation.x = .18;
  const amberLines = new THREE.LineBasicMaterial({ color: AMBER.clone().multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: .9 });
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.TorusGeometry(26, 1.5, 6, 72)), amberLines); g.add(wire);
  const red = new THREE.Mesh(new THREE.TorusGeometry(22.4, .32, 6, 120), glowMat(new THREE.Color(1, .16, .08), 2.4)); g.add(red);
  // Celestial markings: a Sirius-style ellipse and a ring of star points.
  const orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(4, 0, 18, 8, 0, Math.PI * 2).getPoints(160).map((p) => new THREE.Vector3(p.x, p.y * .2, p.y))),
    new THREE.LineBasicMaterial({ color: GOLD.clone().multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: .8 }));
  g.add(orbit);
  const starPts = []; for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; starPts.push(Math.cos(a) * 33, (k % 4 === 0 ? 1.2 : 0), Math.sin(a) * 33); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
  g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffe0a0, size: 1.1, toneMapped: false })));
  const inner = new THREE.Mesh(new THREE.TorusGeometry(29.5, .16, 6, 140), glowMat(GOLD, 2)); g.add(inner);
  const band = canvasTexture(4096, 160, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.font = '700 112px "Futura","Avenir Next","Century Gothic",system-ui,sans-serif'; c.textBaseline = 'middle';
    c.fillStyle = '#ffb347'; c.shadowColor = '#ff7a1a'; c.shadowBlur = 18;
    const word = 'KANSAS CITY   THE ORACLE   BLUEBACK   ';
    let x = 0, k = 0;
    while (x < w) {
      c.fillText(word, x, h / 2 + 6); x += c.measureText(word).width;
      // Dogon star-map mark between words: a star, its companion, and an elliptical orbit.
      c.save(); c.translate(x - 60, h / 2); c.strokeStyle = '#ffd890'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(0, 0, 44, 18, -.3 + k * .4, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(-14, 2, 9, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(30, -10, 5, 0, Math.PI * 2); c.fill(); c.restore(); k++;
    }
  });
  band.wrapS = THREE.RepeatWrapping;
  const bandMat = new THREE.MeshBasicMaterial({ map: band, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  bandMat.color.setScalar(1.8);
  const letters = new THREE.Mesh(new THREE.CylinderGeometry(25.6, 25.6, 4.4, 160, 1, true), bandMat); letters.position.y = -.2; g.add(letters);
  // A soft cone of amber light pouring down onto the grid.
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(22, 46, 66, 64, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .012, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  cone.position.set(0, 33, -6); world.add(cone);
  const light = new THREE.PointLight(0xff9a40, 900, 220, 1.5); light.position.set(0, 58, -6); world.add(light);
  world.add(g);
  return { group: g, wire, amberLines, red, bandMat, light };
}

/* ---------------- City of Fountains: data fountains ---------------- */

function fountain(world, x, z, name, LOW) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 1, roughness: .28 });
  const tiers = [[5.2, .9, 0], [3, .55, 2.3], [1.5, .4, 3.7]];
  const basins = [];
  for (const [r, hgt, y] of tiers) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .82, hgt, 8), matte); bowl.position.y = y + hgt / 2; bowl.rotation.y = Math.PI / 8; g.add(bowl);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(r + .08, r + .08, .12, 8, 1, true), brass); lip.position.y = y + hgt; lip.rotation.y = Math.PI / 8; g.add(lip);
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(r * .94, 8), new THREE.ShaderMaterial({
      uniforms: { uTime: world.userData.u.uTime, uBoost: { value: 0 } }, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime, uBoost;
        void main(){ float r=length(vUv-.5)*2.; float ring=pow(.5+.5*sin(r*28.-uTime*3.5),6.);
          vec3 c=mix(vec3(.0,.05,.07),vec3(1.,.7,.25),ring*.55*(1.+uBoost))+vec3(.1,.8,1.)*pow(1.-r,3.)*.35;
          gl_FragColor=vec4(c*(1.3+uBoost),1.); }`,
    }));
    liquid.rotation.x = -Math.PI / 2; liquid.rotation.z = Math.PI / 8; liquid.position.y = y + hgt - .06; g.add(liquid);
    basins.push(liquid.material);
  }
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(.45), glowMat(GOLD, 2.2)); finial.position.y = 4.7; g.add(finial);
  // Falling streams of gold data: arcs from the crown and sheets off each lip.
  const N = LOW ? 520 : 1300;
  const seed = new Float32Array(N), lane = new Float32Array(N), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { seed[i] = Math.random(); lane[i] = i % 3; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geo.setAttribute('aLane', new THREE.BufferAttribute(lane, 1));
  const uBoost = { value: 0 };
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uTime: world.userData.u.uTime, uGrav: world.userData.u.uGrav, uBoost, uPix: world.userData.u.uPix },
    vertexShader: `attribute float aSeed, aLane; uniform float uTime, uGrav, uBoost, uPix; varying float vA; varying float vC;
      void main(){
        float rate = .55 + uBoost * .9;
        float life = fract(uTime * rate * (.6 + aSeed * .5) + aSeed * 17.);
        float ang = aSeed * 6.2831 * 9.;
        vec3 p;
        if (aLane < .5) {           // arcs from the crown
          float v = 1.9 + aSeed * 1.2 + uBoost * 1.4; float t = life * 1.5;
          p = vec3(cos(ang) * v * t * .9, 4.7 + (2.6 + uBoost * 2.) * t - 3.2 * uGrav * t * t, sin(ang) * v * t * .9);
          p.y = max(p.y, 2.85);
        } else {                    // sheets falling off the lips
          float R = aLane < 1.5 ? 3.05 : 1.55; float top = aLane < 1.5 ? 2.85 : 4.1; float bottom = aLane < 1.5 ? .9 : 2.85;
          float t = life; p = vec3(cos(ang) * (R + t * .35), top - (top - bottom) * t * t * uGrav, sin(ang) * (R + t * .35));
        }
        vA = (1. - life) * .9; vC = aSeed;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = (1.6 + aSeed * 1.6) * uPix * (60. / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vA; varying float vC;
      void main(){ vec2 q = abs(gl_PointCoord - .5); if (max(q.x, q.y) > .42) discard;
        vec3 c = mix(vec3(1.,.72,.26), vec3(.2,.9,1.), step(.86, vC)); gl_FragColor = vec4(c * 1.15, vA * .7); }`,
  });
  const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; g.add(pts);
  const label = decoLabel(name, { size: 54, scale: .55, sub: 'CITY OF FOUNTAINS' }); label.position.y = 7.4; g.add(label);
  const lamp = new THREE.PointLight(0xffb85a, 25, 18, 1.8); lamp.position.y = 5; g.add(lamp);
  world.add(g);
  return { group: g, x, z, r: 5.6, name, uBoost, basins, finial, kind: 'fountain' };
}

/* ---------------- vinyl monolith portals ---------------- */

function labelTex(name, sub, color) {
  return canvasTexture(512, 512, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, '#2a1a08'); grd.addColorStop(1, '#0a0604');
    g.fillStyle = grd; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = color; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 14, 0, Math.PI * 2); g.stroke();
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 58px "Futura","Avenir Next","Century Gothic",system-ui,sans-serif';
    const words = name.split(' '); const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [name];
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 - 40 + i * 64 - (lines.length - 1) * 20));
    g.font = '500 30px system-ui,sans-serif'; g.globalAlpha = .8; g.fillText(sub, w / 2, h / 2 + 96);
    g.globalAlpha = 1; g.fillStyle = '#000'; g.beginPath(); g.arc(w / 2, h / 2, 12, 0, Math.PI * 2); g.fill();
  });
}

function vinylMaterial(u, label) {
  return new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uTime: u.uTime, uHi: { value: 0 }, uLabel: { value: label }, uPulse: u.uPulse },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime, uHi, uPulse; uniform sampler2D uLabel;
      void main(){
        vec2 q = vUv - .5; float r = length(q) * 2.; float a = atan(q.y, q.x);
        if (r > 1.) discard;
        if (r < .34) { vec4 L = texture2D(uLabel, vUv * 1.0); gl_FragColor = vec4(L.rgb * 1.25, 1.); return; }
        float groove = pow(.5 + .5 * sin(r * 260.), 3.);
        float sheen = pow(max(0., cos(a * 2. - uTime * .6)), 14.) * .5;
        vec3 base = vec3(.012, .01, .018);
        vec3 gc = mix(vec3(.9, .62, .22) * .18, vec3(.1, .95, 1.) * (1.1 + uPulse), uHi);
        vec3 c = base + gc * groove * (.25 + uHi * 1.3) + vec3(.6, .5, .4) * sheen * (.4 + uHi);
        c += vec3(1., .72, .25) * smoothstep(.985, 1., r) * 2.;
        gl_FragColor = vec4(c, .86 + uHi * .14);
      }`,
  });
}

export const PORTALS = [
  ['ORACLE CLASSIC', 'Slot cabinet', '/cabinet?mode=classic'],
  ['FIVE CABINETS', 'Slots lounge', '/slots.html'],
  ['ORBITAL SLOTS', 'Fifteen reels', '/orbital.html'],
  ['BLACKJACK', 'Emerald tables', '/room?game=blackjack'],
  ['FIVE-CARD DRAW', 'Poker', '/room?game=poker'],
  ['BACCARAT', 'Rouge tables', '/room?game=baccarat'],
  ['RUBY CRAPS', 'Shared dice', '/room?game=craps'],
  ['GOLD ROULETTE', 'Practice wheel', '/room?game=roulette'],
  ['COPPER DOMINOES', 'Double-six', '#/dominoes'],
  ['TV LOUNGE', 'Blueback TV', '#/tv'],
  ['ELI STUDIO', 'Demo pads', '#/studio'],
  ['ALL THE TABLES', 'Tunk · Pitty Pat · more', '/#rooms'],
  ['TRUTH AVE', 'KC supernatural open world', '/casino-floor/truthave.html'],
  ['KILLA CITY ARENA', 'Co-op waves · extract', '/casino-floor/killa-city.html'],
];

function buildPortals(world, u) {
  const list = [];
  // A ring around the city, leaving the west (the casino hall) open.
  const n = PORTALS.length, a0 = -Math.PI * .78, a1 = Math.PI * .78;
  PORTALS.forEach(([name, sub, href], i) => {
    const ang = a0 + (a1 - a0) * i / (n - 1);
    const R = 94, x = Math.cos(ang) * R, z = Math.sin(ang) * R;
    const color = i % 3 === 0 ? '#ffcf6e' : i % 3 === 1 ? '#9fe8ff' : '#ffb07a';
    const g = new THREE.Group(); g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(-x, -z);           // face the Sanctum
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5.4, 96), vinylMaterial(u, labelTex(name, sub, color)));
    disc.position.y = 8.2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(5.45, .09, 8, 96), glowMat(GOLD, 1.4)); rim.position.y = 8.2;
    const back = new THREE.Mesh(new THREE.CircleGeometry(5.4, 64), new THREE.MeshBasicMaterial({ color: 0x050407 })); back.position.set(0, 8.2, -.06); back.rotation.y = Math.PI;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.18, .5, 3, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x66e8ff, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.y = 1.5;
    const pad = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.45, 48), glowMat(CYAN, 1.3)); pad.rotation.x = -Math.PI / 2; pad.position.y = .04;
    const tag = decoLabel(name, { size: 48, scale: .42, color, sub }); tag.position.y = 15;
    g.add(disc, rim, back, beam, pad, tag);
    disc.userData = { href, name, kind: 'portal', group: g };
    world.add(g);
    list.push({ group: g, disc, mat: disc.material, x, z, href, name, hi: 0, spin: (i % 2 ? 1 : -1) * (.15 + i * .01) });
  });
  return list;
}

/* ---------------- the gold data hunt ---------------- */

export const DATA_SPOTS = [[18, -40], [-24, -32], [44, -18], [-20, 20], [26, 30], [56, 8], [-8, -58], [62, -44], [76, 34], [40, 72], [-36, -50], [86, -6]];

function buildDataDisks(world) {
  const disks = [];
  const goldM = glowMat(GOLD, 2.4), ring = glowMat(CYAN, 1.6);
  const beamM = new THREE.MeshBasicMaterial({ color: 0xffc35a, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false });
  DATA_SPOTS.forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 1.5, z);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .07, 40), goldM); d.rotation.x = Math.PI / 2;
    const r = new THREE.Mesh(new THREE.TorusGeometry(.7, .03, 6, 40), ring);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 14, 6, 1, true), beamM); beam.position.y = 6.5;
    g.add(d, r, hit, beam);
    hit.userData = { kind: 'data', index: i };
    world.add(g);
    disks.push({ group: g, hit, x, z, taken: false, phase: i * .7 });
  });
  return disks;
}

/* ---------------- street life: Art Deco lamp posts ---------------- */

function buildLamps(world, LOW) {
  const spots = [];
  for (const [, x] of NS.filter(([n]) => AVENUES.has(n))) for (let z = -48; z <= 36; z += 8) if (Math.hypot(x, z) > 14) spots.push([x + 1.3, z], [x - 1.3, z + 4]);
  for (let x = -26; x <= 30; x += 8) spots.push([x, 34 + 1.3]);   // 18th Street
  const n = LOW ? Math.min(spots.length, 60) : spots.length;
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .09, 4, 6), new THREE.MeshStandardMaterial({ color: 0x1a1410, metalness: .8, roughness: .4 }), n);
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(.2, 10, 8), glowMat(new THREE.Color(1, .78, .45), 2.6), n);
  const pool = new THREE.InstancedMesh(new THREE.CircleGeometry(2.2, 20), new THREE.MeshBasicMaterial({ color: 0xffb066, transparent: true, opacity: .035, blending: THREE.AdditiveBlending, depthWrite: false }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  for (let i = 0; i < n; i++) {
    const [x, z] = spots[i];
    m.makeTranslation(x, 2, z); post.setMatrixAt(i, m);
    m.makeTranslation(x, 4.1, z); bulb.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, .03, z), q, new THREE.Vector3(1, 1, 1)); pool.setMatrixAt(i, m);
  }
  world.add(post, bulb, pool);
}

/* ---------------- environment map for the metals ---------------- */

function envMap(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ color: 0x050407, side: THREE.BackSide })));
  const panel = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(0xffa040, 3, 0, 40, -10, 40, 12); panel(0xffd08a, 1.4, 30, 10, 20, 18, 30); panel(0x40e0ff, 1.2, -34, 6, -10, 12, 24); panel(0xff3a1a, .8, 10, 18, -38, 14, 6);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, .04); pm.dispose();
  return rt.texture;
}

/* ---------------- build ---------------- */

export function buildKCWorld(scene, renderer, { LOW }) {
  const world = new THREE.Group(); scene.add(world);
  const u = {
    uTime: { value: 0 }, uPulse: { value: 0 }, uWaveT: { value: -100 }, uWaveC: { value: new THREE.Vector2(0, 0) },
    uRadius: { value: WORLD_R }, uFogDensity: { value: .0062 }, uFogColor: { value: new THREE.Color(0x030207) },
    uHalo: { value: new THREE.Vector3(0, 66, -6) }, uWarm: { value: 0 }, uLift: { value: 0 }, uGrav: { value: 1 },
    uPix: { value: 1 },
    uHall: { value: new THREE.Vector4(...HALL_PLACE.rect) }, uAmph: { value: new THREE.Vector4(...AMPH.rect) },
    uGlyphs: { value: glyphAtlas() },
  };
  world.userData.u = u;
  scene.background = new THREE.Color(0x020105);
  scene.fog = new THREE.FogExp2(0x030207, .0062);
  scene.environment = envMap(renderer);
  scene.environmentIntensity = .55;

  // Lights: a dim night with the halo, the Sanctum and the river doing the work.
  scene.add(new THREE.HemisphereLight(0x3a2c55, 0x080406, .35));
  scene.add(new THREE.AmbientLight(0x2a2238, .18));
  const moon = new THREE.DirectionalLight(0x8aa4ff, .35); moon.position.set(-60, 90, 40); scene.add(moon);

  // Floor + floating diorama edge.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(WORLD_R + 1, 160), floorMaterial(u));
  floor.rotation.x = -Math.PI / 2; world.add(floor);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(WORLD_R + 1, WORLD_R * .9, 10, 160, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x050407, metalness: .7, roughness: .35, side: THREE.DoubleSide }));
  skirt.position.y = -5; world.add(skirt);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(WORLD_R + 1, .18, 6, 220), glowMat(GOLD, 2)); rim.rotation.x = Math.PI / 2; rim.position.y = -.05; world.add(rim);
  const under = new THREE.Mesh(new THREE.TorusGeometry(WORLD_R * .9, .12, 6, 200), glowMat(CYAN, 1.2)); under.rotation.x = Math.PI / 2; under.position.y = -10; world.add(under);

  // Low amber fog drifting over the floor.
  const fogLayers = (LOW ? [[.5, .03, .11, 1]] : [[.35, .028, .12, 1], [.95, .021, .08, 9], [1.55, .016, .05, 23]])
    .map(([y, s, a, seed]) => { const m = fogLayer(u, y, s, a, seed); world.add(m); return m; });

  // Void dust.
  const dustN = LOW ? 900 : 2400, dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    const r = 160 + Math.random() * 260, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    dp[i * 3] = r * Math.sin(ph) * Math.cos(th); dp[i * 3 + 1] = r * Math.cos(ph) * .7 + 20; dp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x8a7a66, size: 1.1, sizeAttenuation: true, transparent: true, opacity: .55, fog: false }));
  scene.add(dust);

  // Skyline. Preserve the original low/coarse-pointer geometry path: the
  // new relief adds triangles despite batching its draw submissions.
  const fineTrim = !LOW && !window.matchMedia('(pointer: coarse)').matches;
  const towers = [
    decoTower(world, -16.5, 13, 48, 8, 1, fineTrim),   // Power & Light
    decoTower(world, 23.5, -20, 40, 7.5, 2, fineTrim), // City Hall
    decoTower(world, 30.5, -20, 26, 6, 3, fineTrim),   // Jackson County Courthouse
    tubeTower(world, -9.75, -20, 50, 3.4, 0),// One Kansas City Place
    tubeTower(world, 10.25, -26, 36, 3, 4),
    decoTower(world, -9.75, -32, 34, 6.5, 5, fineTrim),
    coneTower(world, -23.5, -26, 22, 4.2, 6),
    decoTower(world, -23.5, -13.5, 30, 6, 7, fineTrim),
    tubeTower(world, 16.75, -32, 28, 2.8, 2),
    decoTower(world, 37.5, -26, 20, 6, 1, fineTrim),
    decoTower(world, 16.75, 25, 22, 6, 3, fineTrim),
    tubeTower(world, 37.5, 13, 26, 2.8, 5),
    decoTower(world, 23.5, -13.5, 22, 6, 6, fineTrim),
    decoTower(world, -16.5, -44, 16, 6, 7, fineTrim),
    decoTower(world, 54, 25, 18, 6.5, 4, fineTrim),
    coneTower(world, 62, 18, 14, 3.4, 0),
    tubeTower(world, -23.5, 25, 20, 2.6, 2),
  ];
  const landmark = (text, sub, x, y, z, color) => { const s = decoLabel(text, { sub, size: 52, scale: .62, color }); s.position.set(x, y, z); world.add(s); return s; };
  landmark('POWER & LIGHT', 'ART DECO · 1931', -16.5, 76, 13);
  landmark('CITY HALL', '414 E 12TH ST', 23.5, 58, -20);
  landmark('18TH & VINE', 'JAZZ DISTRICT', 70, 18, 34, '#9fe8ff');
  landmark('MISSOURI RIVER', '', -10, 5, -82, '#9fe8ff');
  landmark('KAW', '', -98, 4, -48, '#9fe8ff');
  landmark('MAIN ST', '', -13, 2.4, 48, '#9fe8ff');
  landmark('GRAND BLVD', '', 7, 2.4, -52, '#9fe8ff');
  landmark('THE SANCTUM', 'HOWARD · THE ORACLE', 0, 12.5, 10.5);

  const halo = buildHalo(world);
  const fountains = [
    fountain(world, 70, 34, '18TH & VINE', LOW),
    fountain(world, 42, 52, 'CROWN CENTER', LOW),
    fountain(world, -16, -54, 'RIVER MARKET', LOW),
  ];
  const portals = buildPortals(world, u);
  const dataDisks = buildDataDisks(world);
  buildLamps(world, LOW);

  const obstacles = [...towers.map((t) => ({ x: t.x, z: t.z, r: t.r })), ...fountains.map((f) => ({ x: f.x, z: f.z, r: f.r }))];

  function update(t, dt, audio) {
    u.uTime.value = t;
    const lvl = audio.level, bands = audio.bands;
    // Pulse decays smoothly; beats and drops push it up.
    u.uPulse.value += ((audio.kick * 1.2 + lvl * .5) - u.uPulse.value) * Math.min(1, dt * 9);
    for (const tw of towers) {
      const b = bands[tw.band % bands.length] || 0;
      tw.chan.color.copy(GOLD).multiplyScalar(.9 + b * 3.2 + audio.kick * .6);
      for (const bm of tw.bands) bm.color.copy(GOLD).multiplyScalar(1.2 + b * 2.4);
      tw.beacon.material.color.setRGB(1, .15, .1).multiplyScalar(1.2 + 1.6 * (Math.sin(t * 2.2 + tw.x) > .6 ? 1 : 0));
    }
    if (!reducedMotion) {
      halo.group.rotation.y += dt * (.035 + audio.mid * .08);
      dust.rotation.y += dt * .003;
    }
    const peak = audio.mid + audio.high * .6;
    halo.amberLines.color.copy(AMBER).multiplyScalar(1.8 + peak * 3.5 + audio.kick * 1.5);
    halo.bandMat.color.setScalar(1.6 + peak * 2);
    halo.light.intensity = 800 + peak * 2400 + audio.kick * 1200;
    for (const p of portals) {
      if (!reducedMotion) p.disc.rotation.z += dt * p.spin;
      p.mat.uniforms.uHi.value += (p.hi - p.mat.uniforms.uHi.value) * Math.min(1, dt * 6);
      p.hi = 0;
    }
    for (const d of dataDisks) {
      if (d.taken) continue;
      d.group.rotation.y += dt * 1.4;
      d.group.position.y = 1.5 + Math.sin(t * 1.6 + d.phase) * .25;
    }
    for (const fo of fountains) {
      fo.uBoost.value = Math.max(0, fo.uBoost.value - dt * .25);
      fo.basins.forEach((m) => { m.uniforms.uBoost.value = fo.uBoost.value; });
      fo.finial.rotation.y += dt;
    }
  }

  return { world, u, towers, halo, fountains, portals, dataDisks, obstacles, fogLayers, update };
}
