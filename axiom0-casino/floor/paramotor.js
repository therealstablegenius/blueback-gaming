/**
 * SKY RUN — powered paragliding across real Missouri.
 *  THE SLIDER RUN: launch at Bluff House outside Kansas City, fly I-70 to St. Louis and land at the Black Castle
 *  lot for a sack of sliders. THE BARBECUE RUN: from River House (or the Castle) back to Kansas City for burnt ends.
 *  Real terrain and USGS aerial imagery, true GPS the whole way (download your track as GPX), fuel stops at the
 *  I-70 towns, a full trick list, and the Missouri Air Patrol's helicopter over the cities. Play credits (AFK) only.
 */
import * as THREE from './three.module.js';
import { Paramotor, WING, TRICKS, trickByKey, thermalAt, toGPX, haversine, MPH, FT } from './paramotor-core.js';
import { ESTATES, ESTATE, geo, toLonLat, fmtGPS, MSL0, CITIES, I70, MISSOURI_RIVER, MISSISSIPPI } from './estates-data.js';
import { buildEstate, buildMissouri } from './estate-world.js';
import { buildMarker } from './estate-horses.js';
import { buildHuman, animateHuman } from './truth-ave-humans.js';
import { ProceduralParagliderAsset } from './paraglider-asset.js';
import { Terrain, TERRAIN_CREDIT } from './geo-terrain.js';
import { ImageryGround, IMAGERY_CREDIT } from './geo-tiles.js';
import { STOPS, gpsAtMile } from './i70-exits.js';
import { AirPatrol, PATROL_CALLS } from './air-patrol.js';
import { SFX } from './bb-sfx.js';
import { createCopilot } from './ez-copilot.js';
import { createJukebox, pickFor } from './bb-music.js';
import { createKCSky } from './kc-sky.js';
import { createRecord } from './run-record.js';
const record = createRecord({ game: 'Sky Run', state: () => [pm, { phase: st.phase, mission: st.mission && st.mission.id, rate: st.rate, dist: st.dist }], playing: () => st.phase === 'fly' }); // counted time, full-state hash, SHA-256 seals

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SAVE_KEY = 'bb-truth-ave-v1';
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } };
const patchSave = (fn) => { const v = loadSave(); fn(v); try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch { /* */ } return v; };
const clamp = THREE.MathUtils.clamp;
const toast = (msg, ms = 3800) => { const el = $('pm-toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms); };

/* ---------------- renderer, sky, real Missouri ---------------- */
const lowGraphics = params.get('quality') === 'low' || matchMedia('(pointer: coarse)').matches;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, lowGraphics ? 1 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
$('stage').append(renderer.domElement);
const scene = new THREE.Scene(), SKY = new THREE.Color(0x9cc4e4); scene.background = SKY; scene.fog = new THREE.Fog(SKY, 900, 16000);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 400000);
scene.add(new THREE.HemisphereLight(0xdfeeff, 0x4a5a3a, 1.1));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(lowGraphics ? 1024 : 2048, lowGraphics ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 900 }); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
const terrain = new Terrain({ enabled: !params.has('flat') });
// An original aerial fallback mosaic in approximately 4 km repeat tiles.
// Agricultural parcels, irregular hedgerows and muted soil/vegetation color;
// never presented as real aerial data. A local PRNG cannot alter gameplay RNG.
function makeAerialFallback() {
  const size=lowGraphics?1024:2048, canvas=document.createElement('canvas'); canvas.width=canvas.height=size;
  const g=canvas.getContext('2d'), scale=size/1024;
  g.scale(scale,scale);
  let seed=0x9e3779b9; const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const palette=['#61714b','#697750','#746d4b','#8b7d56','#81754e','#536746','#60694b','#928566','#6e7759','#73664d','#7a8152'];
  g.fillStyle='#566047';g.fillRect(0,0,1024,1024);
  const rows=[0,154,340,493,710,878,1024];
  for(let r=0;r<rows.length-1;r++){
    let x=0; const y0=rows[r], y1=rows[r+1];
    while(x<1024){
      const width=Math.min(1024-x,100+next()*150);
      const inset=2.1+next()*2.2, lean=(next()-.5)*15;
      const edge=x+width, left=x+inset, right=edge-inset;
      const pts=[[left,y0+inset],[right,y0+inset],[right+lean,y1-inset],[left+lean,y1-inset]];
      g.save();g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);g.closePath();g.clip();
      g.fillStyle=palette[Math.floor(next()*palette.length)];g.fillRect(x-18,y0,width+36,y1-y0);
      // Low-contrast crop row structure plus multi-scale irregular variation.
      const pitch=3.3+next()*3.7;g.strokeStyle='rgba(34,43,29,.10)';g.lineWidth=.55;
      g.beginPath();for(let k=x-24;k<edge+28;k+=pitch){g.moveTo(k,y0);g.lineTo(k+lean,y1);}g.stroke();
      for(let n=0;n<23;n++){const cx=x+next()*width,cy=y0+next()*(y1-y0),rad=12+next()*34;
        const grad=g.createRadialGradient(cx,cy,0,cx,cy,rad);
        grad.addColorStop(0,next()>.5?'rgba(172,153,94,.16)':'rgba(36,48,30,.15)');grad.addColorStop(1,'rgba(110,115,78,0)');
        g.fillStyle=grad;g.fillRect(cx-rad,cy-rad,rad*2,rad*2);
      }
      g.restore();
      // Parcel tracks and a handful of compact roadside hedge/tree canopies.
      g.strokeStyle='rgba(147,135,101,.46)';g.lineWidth=1.4;g.beginPath();g.moveTo(edge,y0);g.lineTo(edge+lean,y1);g.stroke();
      if(next()>.35)for(let n=0;n<Math.ceil((y1-y0)/10);n++){
        const yy=y0+5+n*10,xx=edge+lean*(yy-y0)/(y1-y0)+(next()-.5)*2.5;
        g.fillStyle=palette[Math.floor(next()*4)];g.beginPath();g.ellipse(xx,yy,1.8+next()*2.1,2+next()*2.2,0,0,Math.PI*2);g.fill();
      }
      x=edge;
    }
    g.fillStyle='#7b7457';g.fillRect(0,y1-1.2,1024,2.4);
  }
  // Tile borders share the same narrow track, suppressing visible hard seams.
  g.strokeStyle='#74735b';g.lineWidth=2;g.strokeRect(0,0,1024,1024);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(225,130);
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
const missouri = buildMissouri(scene, { terrain: terrain.enabled, farmTexture:makeAerialFallback() });
const fallbackTex = missouri.farm.clone(); fallbackTex.repeat.set(10, 10); fallbackTex.needsUpdate = true;
const imagery = new ImageryGround(scene, { enabled: !params.has('noimagery'), terrain, fallback: terrain.enabled ? fallbackTex : null, anisotropy: renderer.capabilities.getMaxAnisotropy() });
// Original seamless mown-grass surface: muted leaf/soil tones, subtle broad
// mowing bands and independent blade-scale height. No external asset or RNG.
function makeFlightLawn() {
  const size = lowGraphics ? 512 : 1024, hash = (x, y) => {
    let n = Math.imul(x + 0x632be59b, 0x9e3779b1) ^ Math.imul(y + 0x85157af5, 0x85ebca6b);
    n ^= n >>> 16; n = Math.imul(n, 0x7feb352d); n ^= n >>> 15;
    return (n >>> 0) / 4294967295;
  };
  const fade = t => t*t*(3-2*t);
  function periodic(u, v, count) {
    const x=u*count, y=v*count, i=Math.floor(x), j=Math.floor(y), a=fade(x-i), b=fade(y-j);
    const x0=i%count, x1=(i+1)%count, y0=j%count, y1=(j+1)%count;
    return (hash(x0,y0)*(1-a)+hash(x1,y0)*a)*(1-b)+(hash(x0,y1)*(1-a)+hash(x1,y1)*a)*b;
  }
  const color=new Uint8Array(size*size*4), height=lowGraphics?null:new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const u=x/size,v=y/size, q=periodic(u,v,7), m=periodic(u,v,43), f=periodic(u,v,173), grain=hash(x,y);
    const dry=THREE.MathUtils.smoothstep(q*0.67+m*0.33,0.57,0.84);
    const mow=1+0.045*Math.cos(v*Math.PI*8);
    const detail=(m-.5)*18+(f-.5)*28+(grain-.5)*17;
    const k=(y*size+x)*4;
    color[k]=Math.round((79+dry*35+detail)*mow); color[k+1]=Math.round((100+dry*12+detail)*mow);
    color[k+2]=Math.round((48+dry*10+detail*.65)*mow); color[k+3]=255;
    const h=Math.round(128+(f-.5)*66+(grain-.5)*35);
    if(height){height[k]=height[k+1]=height[k+2]=h; height[k+3]=255;}
  }
  function texture(data,srgb) {
    const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
    t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.repeat.set(12,12); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter;
    t.generateMipmaps=true; t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); t.needsUpdate=true; return t;
  }
  return new THREE.MeshStandardMaterial({map:texture(color,true),bumpMap:lowGraphics?null:texture(height,false),bumpScale:0.045,roughness:0.95});
}
const lawnMaterial = makeFlightLawn();
const estates = Object.fromEntries(ESTATES.map((e) => { const b = buildEstate(e, { low: true, lawnMaterial }); scene.add(b.root); b.pad = terrain.addPad(e.x, e.z - 170, 900, 700); terrain.load(e.lon, e.lat, 12); return [e.id, b]; }));
const ground = (x, z) => terrain.height(x, z);
let terrainDirty = true; terrain.onChange(() => { terrainDirty = true; });
// Cloud clusters share geometry and issue one instanced submission per group.
// Retain the original placement formulas and dimensions; fade grazing edges
// instead of showing opaque hard sphere silhouettes. These are mesh impostors,
// not volumetric/ray-marched clouds.
const cloudMat = new THREE.MeshLambertMaterial({ color: 0xf6f7fa, emissive: 0xb9cce1, emissiveIntensity: 0.42, transparent: true, opacity: 0.87, depthWrite: false });
cloudMat.onBeforeCompile = sh => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
    diffuseColor.a *= smoothstep(0.0,0.82,max(0.0,dot(normalize(vViewPosition),normal)));
    #include <opaque_fragment>`);
};
const cloudGeo = new THREE.SphereGeometry(1, lowGraphics ? 10 : 16, lowGraphics ? 8 : 12);
const clouds = new THREE.Group(); scene.add(clouds);
const cloudMatrix = new THREE.Matrix4(), cloudQ = new THREE.Quaternion(), cloudP = new THREE.Vector3(), cloudS = new THREE.Vector3();
for(let i=0;i<140;i++){
  const c = new THREE.InstancedMesh(cloudGeo,cloudMat,5);
  for(let k=0;k<5;k++){
    const radius = 80 + Math.random()*90;
    cloudP.set((Math.random()-.5)*300,Math.random()*50,(Math.random()-.5)*200);
    cloudS.set(radius,radius*.55,radius); cloudMatrix.compose(cloudP,cloudQ,cloudS); c.setMatrixAt(k,cloudMatrix);
  }
  const p=geo(-94.6+Math.random()*4.5,38.5+Math.random()*.8); c.position.set(p.x,1500+Math.random()*500,p.z);
  c.instanceMatrix.needsUpdate=true; c.computeBoundingSphere(); clouds.add(c);
}
// Analytic sky gradient, shares horizon radiance with the existing real-weather
// fog color; visual aerial perspective, not an atmosphere transport simulation.
const flightSkyU = { haze: {value: SKY.clone()}, daylight: {value:1}, clarity:{value:1} };
const flightSky = new THREE.Mesh(new THREE.SphereGeometry(90000,32,16), new THREE.ShaderMaterial({
  uniforms:flightSkyU, side:THREE.BackSide, depthWrite:false, fog:false, toneMapped:false,
  vertexShader:`varying vec3 vSkyDir;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){vSkyDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader:`varying vec3 vSkyDir; uniform vec3 haze; uniform float daylight; uniform float clarity;
    #include <common>
    #include <logdepthbuf_pars_fragment>
    void main(){
      #include <logdepthbuf_fragment>
      vec3 d=normalize(vSkyDir); float up=pow(max(0.0,d.y),0.48);
      vec3 zenith=mix(haze*vec3(0.52,0.67,0.93),haze*vec3(0.78,0.86,0.99),1.0-clarity);
      vec3 col=mix(haze,zenith,up*(0.55+0.45*daylight));
      float mu=max(0.0,dot(d,normalize(vec3(200.0,500.0,150.0))));
      col += vec3(1.0,0.75,0.42)*pow(mu,48.0)*0.17*daylight*clarity;
      gl_FragColor=vec4(col,1.0);
      #include <colorspace_fragment>
    }`
}));
flightSky.frustumCulled=false; flightSky.renderOrder=-1000; scene.add(flightSky);
// Flight visibility uses distance in metres; the original street-level KC sky
// fog (900m clear) otherwise hides the terrain even on a clear day. Weather
// kinds retain different visibility; this is representative, not measured meteo.
function updateFlightAtmosphere(agl, look) {
  const range={clear:16000,partly:13000,cloudy:7500,fog:900,rain:3000,snow:2400,storm:1400}[look.kind] ?? 16000;
  const clear=look.kind==='clear'||look.kind==='partly';
  const heightFactor=clear?1+Math.min(0.6,agl/2000):1;
  const far=range*heightFactor*(lowGraphics?0.75:1);
  scene.fog.near=far*(clear?0.09:0.035); scene.fog.far=far;
  flightSky.position.copy(camera.position); flightSkyU.haze.value.copy(scene.fog.color);
  flightSkyU.daylight.value=look.daylight; flightSkyU.clarity.value={clear:1,partly:.75,cloudy:.22,fog:.05,rain:.12,snow:.18,storm:.05}[look.kind] ?? 1;
  clouds.visible=look.kind==='clear'||look.kind==='partly'||look.kind==='cloudy';
  cloudMat.emissiveIntensity=0.42*look.daylight;
}

/* ---------------- the rig: wing, lines, pilot, paramotor ---------------- */
function buildRig() {
  const rig = new THREE.Group(), wingG = new THREE.Group(); rig.add(wingG);
  // the wing: Howard's 38-cell procedural ram-air wing (Blueback gold, blue and white cells), its line cascade and a carbon pod harness.
  // It is built facing −z, so it turns around to face the rig's +z; its carabiners (0.45 m in its space) meet the risers at 1.55 m.
  const asset = new ProceduralParagliderAsset({ span: 11.8, chord: 2.65, cells: 38, lineLength: 6.7, archRadius: 6.8 });
  asset.root.rotation.y = Math.PI; asset.root.position.y = 1.1; asset.harnessGroup.children[1].visible = false; // the pilot wears his own helmet
  wingG.add(asset.canopyGroup, asset.linesGroup); asset.canopyGroup.rotation.y = asset.linesGroup.rotation.y = Math.PI; asset.canopyGroup.position.y = asset.linesGroup.position.y = 1.1;
  asset.harnessGroup.rotation.y = Math.PI; asset.harnessGroup.position.y = 1.1; rig.add(asset.harnessGroup);
  asset.brakeLineMaterial.color.setHex(0xa7463b); asset.brakeLineMaterial.opacity=0.76;
  // the pilot in a harness with the paramotor on his back
  const pilot = buildHuman({ height: 1.78, build: 'strong', skin: 0x6b4430, top: 0x1d3f8f, jacket: 0x1d3f8f, legs: 0x1b1d22, shoes: 0x111111, hair: 0x120d0a });
  pilot.rotation.x = 0.35; pilot.position.set(0, -0.05, 0); rig.add(pilot);
  // Original open-face helmet shell, attached to the head joint (including
  // the shared skinned-model upgrade) so it follows the pilot's motion.
  const helmet = new THREE.Group(); helmet.position.set(0,0.10,0);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.153,24,14,0,Math.PI*2,0,Math.PI*0.64),
    new THREE.MeshPhysicalMaterial({color:0xf5b942,roughness:0.32,metalness:0.08,clearcoat:0.45,clearcoatRoughness:0.23,side:THREE.DoubleSide}));
  helmet.add(shell);
  const pads = new THREE.MeshStandardMaterial({color:0x20252a,roughness:0.88});
  for(const side of [-1,1]){
    const ear=new THREE.Mesh(new THREE.SphereGeometry(0.061,12,8),pads); ear.scale.set(0.42,1.15,0.95); ear.position.set(side*0.139,-0.025,0.005);helmet.add(ear);
    const strap=new THREE.Mesh(new THREE.CapsuleGeometry(0.012,0.12,4,8),pads);strap.position.set(side*0.091,-0.09,0.034);strap.rotation.z=side*-0.57;helmet.add(strap);
  }
  pilot.userData.rig.head.add(helmet);
  const pm = new THREE.Group(); pm.position.set(0, 1.0, -0.55); rig.add(pm);
  const frameM = new THREE.MeshStandardMaterial({ color: 0x9aa1a9, metalness: 0.8, roughness: 0.3 });
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.02, 6, 48), frameM); pm.add(cage);
  for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3, 4), frameM); sp.rotation.z = i / 6 * Math.PI; sp.position.z = 0.02; pm.add(sp); }
  const eng = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.3), new THREE.MeshStandardMaterial({ color: 0x1b1d22, metalness: 0.5, roughness: 0.4 })); eng.position.set(0, -0.1, -0.12); pm.add(eng);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.2), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.4, transparent: true, opacity: 0.8 })); tank.position.set(0, -0.42, -0.1); pm.add(tank);
  const prop = new THREE.Group(); prop.position.z = 0.08; pm.add(prop);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.015), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.4 })); b.position.y = s * 0.3; prop.add(b); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); blur.position.z = 0.08; pm.add(blur);
  const reserve = new THREE.Mesh(new THREE.SphereGeometry(3.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff3a2a, side: THREE.DoubleSide, roughness: 0.6 })); reserve.position.y = 9; reserve.visible = false; rig.add(reserve);
  rig.userData = { wingG, pilot, helmet, prop, blur, reserve, asset, seatBlend:0 };
  rig.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return rig;
}
const rig = buildRig(); scene.add(rig);
// the Missouri Air Patrol helicopter
function buildHeli() {
  const g = new THREE.Group(), blue = new THREE.MeshStandardMaterial({ color: 0x1d3f8f, roughness: 0.35, metalness: 0.3 }), white = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), blue); body.scale.set(1, 0.9, 1.7); g.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0c1420, metalness: 0.9, roughness: 0.05 })); glass.rotation.x = -Math.PI / 2; glass.position.set(0, 0.2, -1.3); g.add(glass);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 5, 8), white); boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.3, 3.8); g.add(boom);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.8), blue); fin.position.set(0, 0.9, 6.1); g.add(fin);
  const rotor = new THREE.Group(); rotor.position.y = 1.55; g.add(rotor); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 5.2), new THREE.MeshStandardMaterial({ color: 0x222222 })); b.rotation.y = i * Math.PI / 4; b.position.z = 0; rotor.add(b); }
  for (const s of [-1, 1]) { const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), white); sk.rotation.x = Math.PI / 2; sk.position.set(s * 0.9, -1.3, 0); g.add(sk); }
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); red.position.set(-0.5, 1.2, -0.6); g.add(red); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3b82f6 })); bl.position.set(0.5, 1.2, -0.6); g.add(bl);
  const tag = buildMarker('MISSOURI AIR PATROL', 0x60a5fa); tag.children[0].visible = false; tag.scale.setScalar(0.4); g.add(tag);
  g.userData = { strobe: red, rotor }; return g;
}

/* ---------------- the route: launch fields, fuel stops, the two food runs ---------------- */
const lz = (mile, name, food, bite, off = 420) => { const g = gpsAtMile(mile), p = geo(g.lon, g.lat); return { mile, name, food, bite, x: p.x, z: p.z + off, lon: g.lon, lat: g.lat }; };
const CASTLE = lz(249.34, 'ST. LOUIS · EXIT 249B', 'BLACK CASTLE', 'a sack of sliders', -260);
const BBQ = lz(2.94, 'KANSAS CITY · EXIT 3A', 'GATE CITY BAR-B-Q', 'a pound of burnt ends', 260);
const FUEL = STOPS.filter((s) => s.food && s.mile > 10 && s.mile < 245).map((s) => lz(s.mile, s.town, s.food, s.bite));
const launchOf = (e) => ({ x: e.x, z: e.z + 230, hdg: -Math.PI / 2, name: e.estate }); // the lawn by the gate, facing west into the wind
const MISSIONS = {
  slider: { id: 'slider', name: 'THE SLIDER RUN', from: () => launchOf(ESTATE.kc), to: CASTLE, pay: 400, blurb: 'Bluff House, Kansas City → the Black Castle lot in St. Louis. About 240 miles of I-70 by air. Plan your fuel stops.' },
  bbq: { id: 'bbq', name: 'THE BARBECUE RUN', from: () => (loadSave().skyRun?.atCastle ? { x: CASTLE.x, z: CASTLE.z, hdg: Math.PI / 2, name: 'the Black Castle lot' } : launchOf(ESTATE.stl)), to: BBQ, pay: 400, blurb: 'St. Louis → Gate City Bar-B-Q, Kansas City. Into the west wind the whole way. Burnt ends at the end.' },
  free: { id: 'free', name: 'FREE FLIGHT', from: () => launchOf(ESTATE[params.get('at')] || ESTATE.kc), to: null, pay: 0, blurb: 'Launch from an estate and fly where you like. Thermals, tricks, the river bluffs.' },
};
const markers = [];
function plant(p, label, color) { const m = buildMarker(label, color); m.position.set(p.x, ground(p.x, p.z), p.z); m.scale.setScalar(3); scene.add(m); markers.push({ m, p }); return m; }
plant(CASTLE, `🍔 ${CASTLE.food}`, 0xf5b942); plant(BBQ, `🔥 ${BBQ.food}`, 0xf5b942);
for (const f of FUEL) plant(f, `⛽ ${f.name}`, 0x22c55e);

/* ---------------- state ---------------- */
let pm = new Paramotor(ground);
const st = { phase: 'menu', mission: null, view: 'chase', rate: 1, t: 0, track: [], trackT: 0, dist: 0, startT: 0, hot: false, cityT: 0, patrolDone: false, dragT: 0, look: { yaw: 0, pitch: 0 }, said: {}, musicAt: null, lastLand: null, trail: null };
const keys = new Set();
const sfx = new SFX(); let engine = null;
const ez = createCopilot({ name: () => loadSave().callsign || null });
// Keep the original live voice card (including its mute listener) within the
// status flow instead of positioning it over the flight instruments.
$('pm-status').append($('ez-nav'));
let jukebox = null;
const patrol = new AirPatrol(scene, buildHeli);
const nearestEstate = () => ESTATES.slice().sort((a, b) => Math.hypot(a.x - pm.pos.x, a.z - pm.pos.z) - Math.hypot(b.x - pm.pos.x, b.z - pm.pos.z))[0];
const say = (text) => { ez.show(true); ez.say(text, {}, 0, true); };

/* ---------------- the vario: beeps going up, a low drone sinking fast ---------------- */
const vario = { ctx: null, osc: null, gain: null, next: 0 };
function varioOn() { const C = window.AudioContext || window.webkitAudioContext; if (!C || vario.ctx) return; const c = vario.ctx = new C(); vario.osc = c.createOscillator(); vario.gain = c.createGain(); vario.gain.gain.value = 0; vario.osc.type = 'square'; vario.osc.connect(vario.gain); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2500; vario.gain.connect(f); f.connect(c.destination); vario.osc.start(); }
function varioTick(vy) {
  if (!vario.ctx || st.varioMute || pm.onGround) { if (vario.gain) vario.gain.gain.value = 0; return; }
  const c = vario.ctx, now = c.currentTime;
  if (vy > 0.2) { if (now >= vario.next) { const per = clamp(0.5 - vy * 0.09, 0.1, 0.5); vario.osc.frequency.setValueAtTime(clamp(650 + vy * 170, 650, 1400), now); vario.gain.gain.setValueAtTime(0.05, now); vario.gain.gain.setValueAtTime(0, now + per * 0.55); vario.next = now + per; } }
  else if (vy < -2.5) { vario.osc.frequency.setValueAtTime(260 + vy * 10, now); vario.gain.gain.setTargetAtTime(0.025, now, 0.05); }
  else vario.gain.gain.setTargetAtTime(0, now, 0.05);
}

/* ---------------- the menu ---------------- */
function renderMenu() {
  const box = $('pm-missions'); box.textContent = ''; const sv = loadSave().skyRun || {};
  for (const m of Object.values(MISSIONS)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pm-btn pm-mission';
    const best = sv.best?.[m.id]; b.innerHTML = `<b>${m.name}${m.pay ? ` · +${m.pay} AFK` : ''}</b><span>${m.blurb}${best ? ` Best: ${fmtTime(best)}.` : ''}</span>`;
    b.addEventListener('click', () => startMission(m.id)); box.append(b);
  }
  $('pm-hot').checked = st.hot;
  $('pm-best').textContent = sv.tricks ? `Trick points all time: ${sv.tricks.toLocaleString()}` : '';
}
$('pm-hot').addEventListener('change', (e) => { st.hot = e.target.checked; });
const fmtTime = (s) => `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m`;

function startMission(id) {
  const m = MISSIONS[id], from = m.from();
  sfx.unlock(); varioOn();
  if (!jukebox) {
    jukebox = createJukebox();
    // Preserve the original player and stop handler. Its compact label is
    // a real toggle, so the player cannot cover flight controls uninvited.
    const host=jukebox.host, toggle=document.createElement('button');
    toggle.type='button'; toggle.className='pm-music-toggle';
    toggle.setAttribute('aria-label','Show or hide music player');
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-controls','pm-music-frame');
    toggle.append(host.querySelector('.bbj-label')); host.prepend(toggle);
    toggle.addEventListener('click',()=>{
      const open=host.classList.toggle('pm-music-open');
      toggle.setAttribute('aria-expanded',String(open));
    });
    host.querySelector('.bbj-off').addEventListener('click',()=>{
      host.classList.remove('pm-music-open');toggle.setAttribute('aria-expanded','false');
    });
    $('pm-map-column').append(host);
  }
  jukebox.warmUp();
  if(jukebox.frame)jukebox.frame.id='pm-music-frame';
  pm = new Paramotor(ground); terrain.load(toLonLat(from.x, from.z).lon, toLonLat(from.x, from.z).lat, 12);
  pm.place(from.x, from.z, from.hdg); pm.throttle = 0; pm.wind.dir = Math.PI * 1.5 + (Math.random() - 0.5) * 0.6; pm.wind.ms = 2 + Math.random() * 4;
  Object.assign(st, { phase: 'fly', mission: m, rate: 1, track: [], dist: 0, startT: 0, cityT: 0, patrolDone: false, said: {}, musicAt: null, lastLand: null });
  patrol.stop(); engine?.stop(); engine = sfx.engine('prop', { rpm: 7200, blades: 2 });
  $('pm-menu').hidden = true; $('pm-hud').hidden = false; $('pm-end').hidden = true; document.body.classList.add('pm-flying'); document.querySelector('.pm-messages').append($('pm-toast'));
  const pauseButton=$('pm-pause'); if(pauseButton) { pauseButton.setAttribute('aria-pressed','false'); pauseButton.textContent='PAUSE'; }
  drawTrail(true);
  toast(`${m.name}: ${from.name}. Hold W to run and bring the wing up, Shift for power, then off you go. Wind from the ${compass(pm.wind.dir)} at ${Math.round(pm.wind.ms * MPH)} mph.`, 8000);
  say(m.to ? `${ez.name}, ${m.to === CASTLE ? 'two hundred forty miles to sliders' : 'barbecue in Kansas City'}. Fuel stops are the green markers along I-70. Keep it low near the cities — the Air Patrol flies a helicopter.` : `Free flight, ${ez.name}. Find a thermal, throw some tricks. Keys 1 through 8.`);
}
const compass = (a) => ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 4)) % 8];

/* ---------------- input ---------------- */
addEventListener('keydown', (e) => {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) return;
  keys.add(e.code);
  if (st.phase === 'paused' && (e.code === 'Escape' || e.code === 'KeyP')) { pause(); return; }
  if (st.phase !== 'fly') return;
  if (/^Digit[1-8]$/.test(e.code)) { const t = trickByKey(e.code.slice(5)); const r = pm.startTrick(t.id); if (!r.ok && r.why !== 'busy') toast(r.why, 2500); else if (r.ok) { st.rate = 1; toast(`${t.name}!`, 1200); } }
  if (e.code === 'KeyR') { if (pm.deployReserve()) { toast('RESERVE OUT. Hang on — it\u2019s a hard landing under round canopy.', 4000); say('Reserve is out. Feet and knees together.'); } }
  if (e.code === 'KeyM') { pm.motor = !pm.motor; toast(pm.motor ? 'Motor on.' : 'Motor off — you\u2019re a glider now.', 1600); }
  if (e.code === 'KeyX') pm.throttle = 0;
  if (e.code === 'KeyT') { pm.trim = pm.trim >= 1 ? -1 : pm.trim + 1; toast(`Trimmers ${['SLOW', 'NEUTRAL', 'FAST'][pm.trim + 1]}`, 1200); }
  if (e.code === 'KeyV') st.view = st.view === 'chase' ? 'pilot' : st.view === 'pilot' ? 'side' : 'chase';
  if (e.code === 'KeyK') $('pm-tricks').hidden = !$('pm-tricks').hidden;
  if (e.code === 'KeyG') downloadGPX();
  if (e.code === 'KeyB') st.varioMute = !st.varioMute;
  if (e.code === 'BracketRight' || e.code === 'Equal') simRate(2);
  if (e.code === 'BracketLeft' || e.code === 'Minus') simRate(0.5);
  if (e.code === 'KeyH') document.body.classList.toggle('pm-help');
  if (e.code === 'Escape' || e.code === 'KeyP') pause();
  if (e.code === 'Enter' && pm.landed && !pm.crashed) relaunch();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
let drag = null; renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; }); addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', (e) => { if (!drag || e.pointerType === 'touch') return; st.look.yaw -= (e.clientX - drag.x) * 0.005; st.look.pitch = clamp(st.look.pitch - (e.clientY - drag.y) * 0.004, -1.2, 1.2); drag = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('dblclick', () => { st.look.yaw = 0; st.look.pitch = 0; });
const touchHold = new Set(); document.querySelectorAll('[data-hold]').forEach((b) => { const k = b.dataset.hold; b.addEventListener('pointerdown', (e) => { e.preventDefault(); touchHold.add(k); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => touchHold.delete(k)); });
document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => dispatchEvent(new KeyboardEvent('keydown', { code: b.dataset.k }))));
const held = (...c) => c.some((k) => keys.has(k) || touchHold.has(k));
function input() {
  const left = held('KeyA', 'ArrowLeft') ? 1 : 0, right = held('KeyD', 'ArrowRight') ? 1 : 0, both = held('KeyS', 'ArrowDown') ? 1 : 0;
  return { bl: Math.max(left, both), br: Math.max(right, both), bar: held('KeyW', 'ArrowUp') && !pm.onGround ? 1 : 0, ws: (held('KeyE') ? 1 : 0) - (held('KeyQ') ? 1 : 0), run: held('KeyW', 'ArrowUp'), thrUp: held('ShiftLeft', 'ShiftRight'), thrDown: held('ControlLeft', 'ControlRight') };
}
function simRate(m) {
  const next = clamp(Math.round(st.rate * m), 1, 32);
  if (next > 1 && (pm.onGround || pm.agl < 120 || pm.trick || patrol.on)) { toast('Sim rate works cruising above 400 ft, not in a trick or a chase.', 2400); return; }
  st.rate = next; toast(`Sim rate ${st.rate}×`, 1000);
}
function pause() { if (st.phase === 'fly') { st.phase = 'paused'; toast('Paused — P or Esc to fly on.', 99999); } else if (st.phase === 'paused') { st.phase = 'fly'; $('pm-toast').hidden = true; } const b=$('pm-pause'); if(b) { b.setAttribute('aria-pressed',String(st.phase==='paused')); b.textContent=st.phase==='paused'?'RESUME':'PAUSE'; } }

/* ---------------- the flight frame ---------------- */
function flyFrame(dt) {
  const inp = input(); st.inp = inp;
  const steps = Math.max(1, Math.ceil(st.rate * dt / 0.05)), h = st.rate * dt / steps;
  const prevAgl = pm.agl;
  for (let i = 0; i < steps && !pm.landed; i++) pm.step(h, inp);
  if (pm.landed && !st.lastLand) onLanded();
  if (!pm.landed) st.lastLand = null;
  // terrain that streams in under you can't swallow you: keep your height above the ground
  if (!pm.onGround && pm.agl < -2 && prevAgl > 15) pm.pos.y = ground(pm.pos.x, pm.pos.z) + prevAgl;
  if (st.rate > 1 && (pm.agl < 120 || pm.trick || patrol.on || nearTarget() < 4000)) { st.rate = 1; toast('Sim rate back to 1×.', 1500); }
  // foot drag: skim under 4 ft
  if (held('Digit9') && !pm.onGround && pm.agl < 1.25 && pm.agl > 0.05) { st.dragT += dt; if (st.dragT > 2) { st.dragT = -99; pm.score += 100 * pm.combo; toast('FOOT DRAG! +100', 1800); pm.lastTrickEnd = pm.t; } } else if (st.dragT > 0) st.dragT = 0;
  if (pm.lastTrick) { toast(`${pm.lastTrick.name} +${pm.lastTrick.pts}${pm.lastTrick.combo > 1 ? ` (combo ×${pm.lastTrick.combo})` : ''}`, 1800); if (pm.score > 600 && !st.said.show) { st.said.show = true; say(`${ez.name}, that's a show. Somebody's filming this from the interstate.`); } pm.lastTrick = null; }
  if (pm.collapse > 3.9) { toast('COLLAPSE! Throw your reserve (R) or pump the brakes and pray.', 3500); say('Collapse! Reserve, reserve!'); }
  // GPS track
  st.trackT -= dt; if (st.trackT <= 0) { st.trackT = 2; const g = toLonLat(pm.pos.x, pm.pos.z), last = st.track[st.track.length - 1], pt = { lat: g.lat, lon: g.lon, ele: pm.pos.y + MSL0, t: Date.now() }; if (last) st.dist += haversine(last, pt); st.track.push(pt); drawTrail(); }
  st.startT += dt * st.rate;
  airPatrolFrame(dt);
  fuelAndTalk(dt);
  musicFrame();
  engine?.update({ n1: pm.rpm / 8400, ias: pm.v * 1.94, gs: pm.gs, onGround: pm.onGround, inside: st.view === 'pilot', vol: st.phase === 'fly' ? 0.8 : 0 });
  varioTick(pm.vy);
}
function nearTarget() { const t = st.mission?.to; return t ? Math.hypot(t.x - pm.pos.x, t.z - pm.pos.z) : Infinity; }
function relaunch() { pm.relaunch(); toast('Back on your feet. W to run, Shift for power.', 3000); }
function onLanded() {
  st.lastLand = pm.landed; const L = pm.landed; st.rate = 1; patrol.stop(); $('pm-chase').hidden = true;
  if (!L.ok) return end('crash');
  const at = (p) => Math.hypot(p.x - pm.pos.x, p.z - pm.pos.z) < 220;
  // touch & go: power on and running as your feet hit
  if (!pm.reserve && L.gs > 6 && pm.throttle > 0.5 && held('KeyW', 'ArrowUp') && !(st.mission.to && at(st.mission.to))) { pm.score += Math.round(60 * pm.combo); toast('TOUCH & GO! +60', 1800); pm.landed = null; pm.onGround = true; pm.inflate = 1; pm.runV = 7; return; }
  if (st.mission.to && at(st.mission.to)) return end('arrive');
  const fuel = FUEL.find(at);
  if (fuel) { pm.fuel = WING.tank; toast(`${L.grade}. Fuel stop at ${fuel.name}: tank topped off, and ${fuel.bite} from ${fuel.food}. Enter to launch again.`, 7000); say(`Refueled, ${ez.name}. ${fuel.bite[0].toUpperCase() + fuel.bite.slice(1)} — you earned it.`); return; }
  toast(`${L.grade}${L.fpm ? ` · ${Math.round(L.fpm)} fpm` : ''}. You're in a field${pm.fuel < 2 ? ' and nearly out of fuel — walk it to the nearest stop (it\u2019s on the map)' : ''}. Enter to launch again.`, 6000);
  if (pm.fuel < 0.3) { const near = FUEL.slice().sort((a, b) => Math.hypot(a.x - pm.pos.x, a.z - pm.pos.z) - Math.hypot(b.x - pm.pos.x, b.z - pm.pos.z))[0]; pm.place(near.x + 40, near.z, pm.hdg); pm.fuel = WING.tank * 0.5; toast(`Out of fuel. A farmer drove you and the wing to ${near.name} and sold you a few liters. Enter to launch.`, 7000); pm.landed = { grade: 'TRUCKED IN', ok: true }; st.lastLand = pm.landed; }
}
function airPatrolFrame(dt) {
  // the cities have airspace: above 500 ft over Kansas City or St. Louis for 8 seconds and the helicopter comes up
  const g = toLonLat(pm.pos.x, pm.pos.z), inCity = CITIES.some((c) => c.size >= 1 && Math.hypot((g.lon - c.lon) * 85, (g.lat - c.lat) * 111) < 22);
  st.cityT = !pm.onGround && pm.agl > 152 && inCity ? st.cityT + dt * st.rate : Math.max(0, st.cityT - dt);
  if (!patrol.on && !st.patrolDone && !pm.onGround && ((st.hot && pm.agl > 100 && st.startT > 60) || st.cityT > 8)) {
    const jetLike = { pos: new THREE.Vector3(pm.pos.x, pm.pos.y, pm.pos.z), heading: pm.hdg, ac: { vcruise: 60 } };
    patrol.launch(jetLike, { vmax: 48, turn: 0.45, back: 2200 }); st.rate = 1;
    const call = PATROL_CALLS.launch[0].replace('{cs}', 'paramotor pilot'); radio(call);
    toast('MISSOURI AIR PATROL helicopter is up. Get under 500 ft and stay there 15 seconds — the hills and the river valleys hide you.', 7000);
    say(`${ez.name}, helicopter. Get low — under five hundred feet — and use the river bluffs.`);
    if (jukebox && !jukebox.off) jukebox.play('devilsRejects', 55);
  }
  if (!patrol.on) return;
  const jetLike = { pos: new THREE.Vector3(pm.pos.x, pm.pos.y, pm.pos.z), vel: new THREE.Vector3(pm.vel.x, pm.vel.y, pm.vel.z), gs: pm.gs, heading: pm.hdg, ac: { vcruise: 60 } };
  const r = patrol.update(dt, jetLike, pm.agl);
  if (patrol.mesh) patrol.mesh.userData.rotor.rotation.y += dt * 40;
  const el = $('pm-chase'); el.hidden = false; el.classList.toggle('hot', r.dist < 400);
  el.textContent = `🚁 MO AIR PATROL ${r.dist < 1000 ? Math.round(r.dist * FT) + ' ft' : (r.dist / 1609).toFixed(1) + ' mi'}${r.hold > 1 ? ` · ON YOU ${Math.ceil(10 - r.hold)}s` : ''}${r.low > 1 ? ` · hidden low ${Math.floor(r.low)}/15s` : ''}`;
  if (r.state === 'lost') { patrol.stop(); st.patrolDone = true; el.hidden = true; radio(PATROL_CALLS.lost[1]); toast('You lost the helicopter in the hills. Nicely done.', 4000); say('He\u2019s gone. Breathe.'); st.musicAt = null; }
  else if (r.state === 'busted') { patrol.stop(); el.hidden = true; radio(PATROL_CALLS.busted[0].replace('{cs}', 'paramotor pilot')); end('busted'); }
}
function radio(text) { const d = $('pm-radio'); d.textContent = `📻 ${text}`; d.hidden = false; clearTimeout(radio.t); radio.t = setTimeout(() => { d.hidden = true; }, 6000); if (window.speechSynthesis) try { const u = new SpeechSynthesisUtterance(text); u.rate = 1.15; u.pitch = 0.85; window.speechSynthesis.speak(u); } catch { /* */ } }
function fuelAndTalk() {
  const rangeMi = pm.fuel / Math.max(1, WING.burnIdle + (WING.burnFull - WING.burnIdle) * pm.throttle) * pm.gs * 3600 / 1609;
  st.rangeMi = rangeMi;
  if (pm.fuel < 3 && !st.said.fuel) { st.said.fuel = true; say(`${ez.name}, fuel's under three liters. Next green marker — don't be a hero.`); }
  if (pm.lift > 1.2 && !pm.onGround && !st.said['th' + Math.floor(pm.t / 120)]) { st.said['th' + Math.floor(pm.t / 120)] = true; say(`Thermal! Circle in it, ${ez.name} — free altitude.`); }
  if (st.mission.to && nearTarget() < 3000 && !st.said.near) { st.said.near = true; say(st.mission.to === CASTLE ? `There's the Castle lot, ${ez.name}. Bring it in into the wind, flare at the end.` : `Smell that? Burnt ends. Land it pretty, ${ez.name}.`); }
}
function musicFrame() { if (!jukebox || jukebox.off || pm.onGround || patrol.on) return; const near = nearestEstate().id; if (near !== st.musicAt) { st.musicAt = near; const a = jukebox.play(pickFor(near), 45); if (a) ez.dj(a.name); } }
function end(kind) {
  if (st.phase === 'end') return; record.end(kind); st.phase = 'end'; document.body.classList.remove('pm-flying'); if(jukebox){jukebox.host.classList.remove('pm-music-open');jukebox.host.querySelector('.pm-music-toggle')?.setAttribute('aria-expanded','false');} $('pm-toast').hidden=true; document.body.append($('pm-toast')); engine?.stop(); engine = null; patrol.stop(); jukebox?.stop(); if (vario.gain) vario.gain.gain.value = 0;
  const m = st.mission, tricks = pm.score, pay = kind === 'arrive' ? m.pay + Math.round(tricks / 5) : kind === 'crash' || kind === 'busted' ? 0 : Math.round(tricks / 5);
  const v = patchSave((s) => {
    s.afk = (s.afk ?? 250) + pay; s.skyRun = s.skyRun || { best: {}, tricks: 0 }; s.skyRun.tricks = (s.skyRun.tricks || 0) + tricks;
    if (kind === 'arrive') { s.skyRun.best[m.id] = Math.min(s.skyRun.best[m.id] || 1e12, st.startT); s.skyRun.atCastle = m.id === 'slider'; s.skyRun.runs = (s.skyRun.runs || 0) + 1; }
  });
  const T = { arrive: [m.to === CASTLE ? 'SLIDERS ACQUIRED' : 'BURNT ENDS ACQUIRED', `You landed at ${m.to?.food} with ${m.to?.bite}. ${(st.dist / 1609).toFixed(0)} miles in ${fmtTime(st.startT)}, ${tricks} trick points. +${pay} AFK (${v.afk.toLocaleString()} AFK).${m.id === 'slider' ? ' Now fly them home — THE BARBECUE RUN starts at the Castle.' : ''}`],
    crash: ['CRASHED', `${pm.landed?.grade || 'You hit hard.'} The wing's in a tree and you're walking it out. No payout this run.`],
    busted: ['ESCORTED DOWN', 'The Missouri Air Patrol helicopter sat on you until you landed. They wrote you up and trucked you home. No payout this run.'],
    quit: ['FLIGHT OVER', `${(st.dist / 1609).toFixed(0)} miles flown, ${tricks} trick points: +${pay} AFK.`] }[kind];
  $('pm-end-title').textContent = T[0]; $('pm-end-text').textContent = T[1]; $('pm-end').hidden = false; $('pm-hud').hidden = true; ez.show(false);
}
$('pm-again').addEventListener('click', () => { $('pm-end').hidden = true; $('pm-menu').hidden = false; st.phase = 'menu'; renderMenu(); });
$('pm-gpx').addEventListener('click', downloadGPX); $('pm-gpx2').addEventListener('click', downloadGPX);
$('pm-quit').addEventListener('click', () => end('quit'));
function downloadGPX() {
  if (st.track.length < 2) { toast('Fly a little first — the track is empty.', 2000); return; }
  const blob = new Blob([toGPX(st.track, `Blueback Sky Run · ${st.mission?.name || 'Free flight'}`)], { type: 'application/gpx+xml' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `blueback-sky-run-${new Date().toISOString().slice(0, 10)}.gpx`; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------------- the trail (your GPS track drawn in the sky) and the minimap ---------------- */
const trailGeo = new THREE.BufferGeometry(), TRAIL = 4000, trailPos = new Float32Array(TRAIL * 3); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setDrawRange(0, 0);
const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.8 })); scene.add(trail);
function drawTrail(reset) { if (reset) { trailGeo.setDrawRange(0, 0); st.trailN = 0; return; } const n = Math.min(TRAIL - 1, st.trailN || 0); trailPos[n * 3] = pm.pos.x; trailPos[n * 3 + 1] = pm.pos.y; trailPos[n * 3 + 2] = pm.pos.z; st.trailN = n + 1; trailGeo.attributes.position.needsUpdate = true; trailGeo.setDrawRange(0, st.trailN); trailGeo.computeBoundingSphere(); }
const mm = $('pm-map'), mx = mm.getContext('2d'), LON = [-94.75, -90.05], LAT = [38.45, 39.35];
const mp = (lon, lat) => [(lon - LON[0]) / (LON[1] - LON[0]) * mm.width, (1 - (lat - LAT[0]) / (LAT[1] - LAT[0])) * mm.height];
function drawMap() {
  const W = mm.width, H = mm.height; mx.clearRect(0, 0, W, H); mx.fillStyle = 'rgba(8,11,18,.78)'; mx.fillRect(0, 0, W, H);
  const line = (pts, c, w) => { mx.strokeStyle = c; mx.lineWidth = w; mx.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = mp(lo, la); i ? mx.lineTo(x, y) : mx.moveTo(x, y); }); mx.stroke(); };
  line(MISSOURI_RIVER, '#3b82c4', 2); line(MISSISSIPPI, '#3b82c4', 2); line(I70, '#e5e7eb', 1.5);
  for (const c of CITIES) { const [x, y] = mp(c.lon, c.lat); mx.fillStyle = '#9ca3af'; mx.fillRect(x - 2, y - 2, 4, 4); mx.font = '9px system-ui'; mx.fillText(c.name, x + 4, y - 3); if (c.size >= 1) { mx.strokeStyle = 'rgba(96,165,250,.5)'; mx.beginPath(); mx.arc(x, y, 22 / 111 / (LAT[1] - LAT[0]) * H, 0, 7); mx.stroke(); } }
  for (const f of FUEL) { const [x, y] = mp(f.lon, f.lat); mx.fillStyle = '#22c55e'; mx.beginPath(); mx.arc(x, y, 2.5, 0, 7); mx.fill(); }
  for (const t of [CASTLE, BBQ]) { const [x, y] = mp(t.lon, t.lat); mx.fillStyle = '#f5b942'; mx.beginPath(); mx.arc(x, y, 4, 0, 7); mx.fill(); }
  if (st.track.length > 1) line(st.track.map((p) => [p.lon, p.lat]), '#f5b942', 1.5);
  const g = toLonLat(pm.pos.x, pm.pos.z), [px, py] = mp(g.lon, g.lat); mx.save(); mx.translate(px, py); mx.rotate(pm.hdg); mx.fillStyle = '#fff'; mx.beginPath(); mx.moveTo(0, -6); mx.lineTo(4, 5); mx.lineTo(-4, 5); mx.fill(); mx.restore();
  if (patrol.on) { const h = toLonLat(patrol.p.x, patrol.p.z), [hx, hy] = mp(h.lon, h.lat); mx.fillStyle = '#ff2a2a'; mx.fillRect(hx - 3, hy - 3, 6, 6); }
}

/* ---------------- HUD ---------------- */
function hud() {
  const g = toLonLat(pm.pos.x, pm.pos.z), msl = (pm.pos.y + MSL0) * FT, agl = Math.max(0, pm.agl * FT);
  $('pm-alt').textContent = `${Math.round(msl).toLocaleString()} ft MSL · ${Math.round(agl).toLocaleString()} AGL`;
  $('pm-vario').textContent = `${pm.vy >= 0 ? '▲' : '▼'} ${Math.abs(pm.vy * 196.85).toFixed(0)} fpm${pm.lift > 0.3 ? ' · THERMAL' : ''} · ${pm.gLoad.toFixed(1)} G · L/D ${pm.glide >= 99 ? '—' : pm.glide.toFixed(1)}${pm.surge > 0 ? ' · SURGE' : ''}${pm.groundEffect && !pm.onGround ? ' · GROUND EFFECT' : ''}`; $('pm-vario').className = pm.vy > 0.25 ? 'up' : pm.vy < -2.5 ? 'down' : '';
  $('pm-speed').textContent = `${Math.round(pm.v * MPH)} mph air · ${Math.round(pm.gs * MPH)} mph ground · HDG ${String(Math.round(((pm.hdg * 180 / Math.PI) % 360 + 360) % 360)).padStart(3, '0')}°`;
  $('pm-thr').value = pm.throttle; $('pm-thr-t').textContent = `${pm.motor ? (pm.fuel > 0 ? 'MOTOR' : 'NO FUEL') : 'MOTOR OFF'} ${Math.round(pm.rpm)} rpm`;
  $('pm-fuel').textContent = `⛽ ${pm.fuel.toFixed(1)} L · ~${Math.round(st.rangeMi || 0)} mi`; $('pm-fuel').classList.toggle('low', pm.fuel < 3);
  const w = pm.windV(); $('pm-wind').textContent = `WIND ${Math.round(Math.hypot(w.x, w.z) * MPH)} mph from the ${compass(pm.wind.dir)}`;
  $('pm-gps').textContent = `GPS ${fmtGPS(g.lon, g.lat)} · ${(st.dist / 1609).toFixed(1)} mi flown · ${fmtTime(st.startT)}${st.rate > 1 ? ` · ${st.rate}×` : ''}`;
  const t = st.mission?.to; const nf = FUEL.slice().sort((a, b) => Math.hypot(a.x - pm.pos.x, a.z - pm.pos.z) - Math.hypot(b.x - pm.pos.x, b.z - pm.pos.z))[0];
  const brg = (p) => { const a = Math.atan2(p.x - pm.pos.x, -(p.z - pm.pos.z)); return Math.round(((a * 180 / Math.PI) % 360 + 360) % 360); };
  $('pm-nav').textContent = `${t ? `🍽 ${t.food}: ${(Math.hypot(t.x - pm.pos.x, t.z - pm.pos.z) / 1609).toFixed(1)} mi @ ${brg(t)}° · ` : ''}⛽ ${nf.name}: ${(Math.hypot(nf.x - pm.pos.x, nf.z - pm.pos.z) / 1609).toFixed(1)} mi @ ${brg(nf)}°`;
  $('pm-score').textContent = `★ ${pm.score} pts${pm.combo > 1 && pm.t - pm.lastTrickEnd < 3 ? ` · combo ×${pm.combo}` : ''}${pm.trick ? ` · ${pm.trick.def.name}` : ''}`;
  $('pm-ground').hidden = !pm.onGround || !!pm.landed;
  if (pm.onGround && !pm.landed) $('pm-ground').textContent = `WING ${Math.round(pm.inflate * 100)}% · ${Math.round(pm.v * MPH)} mph — hold W to run, Shift for power (lift off at ${Math.round(WING.liftOff * MPH)} mph with the wing up)`;
}

/* ---------------- render ---------------- */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; record.frame(raw, dt); st.t += dt;
  if (st.phase === 'fly') flyFrame(dt);
  // the rig
  const p = pm.pos; rig.position.set(p.x, p.y + (pm.onGround ? 0 : 0), p.z);
  const wingUp = pm.onGround ? pm.inflate : 1, ud = rig.userData;
  ud.wingG.rotation.set(-(1 - wingUp) * 1.4, 0, pm.onGround ? 0 : ((pm.wingRoll || 0) - pm.bank) * 0.9);
  if (st.inp && (st.defT = (st.defT || 0) + 1) % 2 === 0) { const q = 0.5 * 1.225 * pm.v * pm.v; ud.asset.updateAeroelasticDeformation(st.inp.bl, st.inp.br, st.inp.bar, q); }
  rig.rotation.order = 'YXZ'; rig.rotation.x = (pm.swing || 0) + (pm.pitch2 || 0); rig.rotation.z = (pm.bank) * 0.9 + (pm.roll2 || 0); rig.rotation.y = Math.PI - pm.hdg + (pm.yaw2 || 0);
  ud.prop.rotation.z += pm.rpm / 60 * Math.PI * 2 * dt; ud.blur.visible = pm.rpm > 1500; ud.reserve.visible = pm.reserve;
  animateHuman(ud.pilot, dt, pm.onGround ? pm.runV : 0, 0);
  // Running uses the original locomotion. In flight ease into a seated
  // harness pose, with knees bent and hands raised toward the risers. Brake
  // inputs lower the corresponding hand. No flight forces or state modified.
  ud.seatBlend=THREE.MathUtils.lerp(ud.seatBlend,pm.onGround?0:1,1-Math.exp(-dt*6));
  const seated=ud.seatBlend, human=ud.pilot.userData.rig;
  ud.pilot.rotation.x=THREE.MathUtils.lerp(0.24,-0.12,seated);
  for(const L of human.legs){
    L.hip.rotation.x=THREE.MathUtils.lerp(L.hip.rotation.x,-1.14,seated);
    L.hip.rotation.z=L.side*0.17*seated;
    L.knee.rotation.x=THREE.MathUtils.lerp(L.knee.rotation.x,1.44,seated);
    L.ankle.rotation.x=THREE.MathUtils.lerp(L.ankle.rotation.x,-0.18,seated);
  }
  for(const A of human.arms){
    const brake=A.side<0?(st.inp?.bl||0):(st.inp?.br||0);
    A.sh.rotation.x=THREE.MathUtils.lerp(A.sh.rotation.x,-0.52,seated);
    A.sh.rotation.z=THREE.MathUtils.lerp(A.sh.rotation.z,A.side*0.66,seated);
    A.elbow.rotation.x=THREE.MathUtils.lerp(A.elbow.rotation.x,-1.92+brake*0.75,seated);
  }
  // A first-person camera must not intersect the player's own head/helmet.
  // The rig/canopy still render; the full pilot is retained in external views.
  ud.pilot.visible=st.phase==='menu'||st.view!=='pilot';
  // camera
  const fwd = new THREE.Vector3(Math.sin(pm.hdg), 0, -Math.cos(pm.hdg));
  if (st.phase === 'menu') { const e = ESTATE.kc, a = reducedMotion.matches ? 0 : st.t * 0.04, py = estates.kc.pad.h ?? 0; camera.position.set(e.x + Math.sin(a) * 600, py + 260, e.z + Math.cos(a) * 600); camera.lookAt(e.x, py + 40, e.z); }
  else if (st.view === 'pilot') { camera.position.set(p.x + fwd.x * 0.3, p.y + 1.75, p.z + fwd.z * 0.3); const q = new THREE.Euler(st.look.pitch + 0.05, -pm.hdg + st.look.yaw, -pm.bank * 0.4, 'YXZ'); camera.quaternion.setFromEuler(q); }
  else if (st.view === 'side') { const s = new THREE.Vector3(-fwd.z, 0, fwd.x); camera.position.set(p.x + s.x * 22 + fwd.x * 6, p.y + 5, p.z + s.z * 22 + fwd.z * 6); camera.lookAt(p.x, p.y + 4, p.z); }
  else { const back = new THREE.Vector3(Math.sin(-st.look.yaw) * 0, 0, 0); void back; const yaw = pm.hdg + st.look.yaw, d = 18; const target = new THREE.Vector3(p.x - Math.sin(yaw) * d, p.y + 7 + st.look.pitch * 12, p.z + Math.cos(yaw) * d); if (camera.position.distanceTo(target) > 120) camera.position.copy(target); else camera.position.lerp(target, Math.min(1, dt * 3)); const gy = ground(camera.position.x, camera.position.z) + 1.5; if (camera.position.y < gy) camera.position.y = gy; camera.lookAt(p.x, p.y + 4, p.z); }
  // world streaming, light, sky
  const agl = Math.max(1, camera.position.y - ground(camera.position.x, camera.position.z));
  updateFlightAtmosphere(agl,kcSky.state);
  st.terrT = (st.terrT || 0) + dt; if (st.terrT > 1) { st.terrT = 0; $('pm-credit').textContent = imagery.loaded ? `${IMAGERY_CREDIT} / procedural fallback · ${terrain.tiles.size ? TERRAIN_CREDIT : 'flat elevation fallback'}` : `Procedural imagery fallback · ${terrain.tiles.size ? TERRAIN_CREDIT : 'flat elevation fallback'}`; terrain.around(camera.position.x, camera.position.z, agl > 2000 ? 2 : 1); if (terrainDirty) { terrainDirty = false; missouri.reground(terrain); for (const k of markers) k.m.position.y = ground(k.p.x, k.p.z); } }
  imagery.update(dt, camera.position.x, camera.position.z, agl);
  sun.position.set(camera.position.x + 200, camera.position.y + 500, camera.position.z + 150); sun.target.position.set(p.x, p.y, p.z);
  for (const b of Object.values(estates)) { const d = Math.hypot(camera.position.x - b.e.x, camera.position.z - b.e.z); b.root.visible = d < 9000; b.root.position.y = b.pad.h ?? 0; if (d < 1500) b.tick(dt, st.t); }
  if (st.phase === 'fly' || st.phase === 'paused') { st.hudT = (st.hudT || 0) - dt; if (st.hudT <= 0) { st.hudT = 0.15; hud(); drawMap(); } }
  renderer.render(scene, camera);
}
const kcSky = createKCSky(THREE, { scene, camera, selfTick: true, fogDistance: false }); // real Kansas City time and weather (kc-sky.js)
window.__kcSky = kcSky;
renderMenu(); requestAnimationFrame(loop);
$('pm-credit').textContent = 'Procedural imagery fallback · flat elevation fallback';
window.SkyRun = { st, get pm() { return pm; }, startMission, keys, patrol, MISSIONS, CASTLE, BBQ, FUEL, flyFrame, end, simulate(sec) { for (let i = 0; i < sec * 20 && st.phase === 'fly'; i++) flyFrame(0.05); }, camera, scene, thermalAt };
