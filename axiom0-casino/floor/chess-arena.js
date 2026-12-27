// GrandioseChessStage — the board that floats above the Sanctum.
//  · Board shader: obsidian & bone squares with gold inlay; T overlays both sides' control
//    (gold vs violet heat), pawn-proof outposts, last move, legal targets, premoves and a
//    pulsing ring around a king in check.
//  · Kintsugi pieces: lathe-turned ivory (Gold) and obsidian glass, cracked and mended with
//    gold veins (MeshStandardMaterial + onBeforeCompile baked seam projection that glow with flow).
//  · TactileJuice: spring-driven moves with a lift arc and landing squash, capture shatter
//    (instanced shards + gold dust), 45 ms hit-stop and trauma camera shake.
//  · GrandmasterMindSpace filaments (PIN / FORK / XRAY_DEFENSE / BATTERY) and SovereignChronicle
//    PV holograms (ghost pieces on numbered arcs), explorer and premove arrows.
//  · The eval monolith and a CinematographyDirector for captures, checks and mates.
import * as THREE from './three.module.js';

export const ARENA = { x: 0, y: 24, z: -1 };
const FILES = 'abcdefgh';
export const squareXZ = (s) => [FILES.indexOf(s[0]) - 3.5, 3.5 - (+s[1] - 1)];
export const cellOf = (s) => [FILES.indexOf(s[0]), +s[1] - 1];
const TOP = .2;
const GOLD = new THREE.Color(1, .74, .3);
const FIL_COLOURS = { PIN: new THREE.Color(1, .3, .55), FORK: new THREE.Color(.3, .95, 1), XRAY_DEFENSE: new THREE.Color(1, .8, .35), BATTERY: new THREE.Color(.45, 1, .55) };

/* ---------------- piece geometry ---------------- */
// Original turned stone set; keep each footprint inside its own 1-unit square.
// Profile beads and eased fillets catch real highlights rather than emissive stripes.
function lathe(points, seg = 32) { return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
const BASE = [[0,0],[.32,0],[.372,.035],[.362,.071],[.297,.104],[.297,.122],[.325,.154],[.252,.19]];
function pieceGeometry(type, low) {
  const seg=low?16:24, turn=p=>lathe([...BASE,...p],seg);
  const ball=(r,y,x=0,z=0)=>{const g=new THREE.SphereGeometry(r,low?8:10,low?5:7);g.translate(x,y,z);return g;};
  switch(type){
    case 'p': return turn([[.17,.21],[.135,.34],[.194,.384],[.194,.405],[.113,.433],[.16,.483],[.171,.535],[.145,.59],[.09,.622],[0,.636]]);
    case 'r': {
      const body=turn([[.23,.21],[.21,.27],[.192,.51],[.222,.53],[.275,.555],[.279,.58],[.265,.609],[.268,.635],[.201,.635],[.197,.606],[0,.606]]);
      const parts=[body];
      for(let i=0;i<6;i++){const ang=i*Math.PI/3, g=new THREE.BoxGeometry(.135,.105,.113);g.rotateY(-ang);g.translate(Math.cos(ang)*.222,.677,Math.sin(ang)*.222);parts.push(g);}
      return merge(parts);
    }
    case 'b': return turn([[.184,.23],[.13,.41],[.126,.45],[.22,.473],[.221,.493],[.18,.517],[.107,.537],[.167,.568],[.183,.63],[.167,.714],[.108,.79],[.038,.862],[.049,.88],[.04,.906],[0,.921]]);
    case 'q': {
      const parts=[turn([[.204,.24],[.152,.30],[.122,.54],[.15,.58],[.22,.60],[.221,.622],[.166,.648],[.139,.677],[.18,.78],[.25,.873],[.247,.905],[.192,.919],[.16,.875],[.111,.853],[.087,.919],[.073,.971],[0,.985]])];
      for(let i=0;i<6;i++){const a=i*Math.PI/3;parts.push(ball(.045,.929,.222*Math.cos(a),.222*Math.sin(a)));}
      parts.push(ball(.065,1.014));return merge(parts);
    }
    case 'k': {
      const body=turn([[.21,.24],[.145,.30],[.128,.55],[.16,.60],[.231,.62],[.23,.648],[.171,.672],[.135,.70],[.181,.815],[.212,.883],[.22,.93],[.18,.965],[.11,.985],[.077,1.013],[0,1.02]]);
      const crossV=new THREE.BoxGeometry(.075,.245,.074);crossV.translate(0,1.13,0);
      const crossH=new THREE.BoxGeometry(.23,.075,.074);crossH.translate(0,1.15,0);
      return merge([body,crossV,crossH]);
    }
    case 'n': {
      const body=turn([[.225,.213],[.195,.243],[.19,.275],[.16,.303],[0,.303]]);
      // Curved equine silhouette: arched crest, ears, cheek, muzzle and throat.
      const s=new THREE.Shape();s.moveTo(-.205,0);s.lineTo(.19,0);s.bezierCurveTo(.255,.12,.26,.265,.18,.41);
      s.bezierCurveTo(.135,.53,.103,.64,.033,.685);s.lineTo(.04,.755);s.lineTo(-.045,.703);s.lineTo(-.125,.747);s.lineTo(-.137,.641);
      s.bezierCurveTo(-.23,.61,-.215,.535,-.302,.455);s.bezierCurveTo(-.345,.417,-.337,.37,-.286,.35);
      s.lineTo(-.207,.362);s.bezierCurveTo(-.175,.395,-.13,.423,-.081,.405);s.bezierCurveTo(-.06,.366,-.111,.275,-.18,.204);s.lineTo(-.205,0);s.closePath();
      const head=new THREE.ExtrudeGeometry(s,{depth:.18,bevelEnabled:true,bevelThickness:.047,bevelSize:.035,bevelSegments:1,curveSegments:low?3:5});
      head.translate(0,.266,-.09);
      // Near-side cheek bosses make the wood/stone carving read in profile.
      const cheeks=[-.123,.123].map(z=>{const g=new THREE.SphereGeometry(.045,10,6);g.scale(1,.72,.42);g.translate(-.098,.835,z);return g;});
      head.rotateY(Math.PI*.24);cheeks.forEach(g=>g.rotateY(Math.PI*.24));
      return merge([body,head,...cheeks]);
    }
  }
}
function merge(geos) {
  // Preserve the lathe's smooth normals; recomputing normals after de-indexing
  // made the old knight/king faceted. Temporary source geometry is never rendered.
  const parts=geos.map(g=>g.index?g.toNonIndexed():g);
  const n=parts.reduce((a,g)=>a+g.attributes.position.count,0),pos=new Float32Array(n*3),nor=new Float32Array(n*3);
  let o=0;for(const g of parts){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;}
  for(const g of new Set([...geos,...parts]))g.dispose();
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));return out;
}

/* ---------------- baked original seam map ---------------- */
// Deterministic original fracture field, baked once and shared by the six
// silhouettes. One object-space projected 2D lookup (not volumetric texture,
// ray tracing or a physical fracture simulation). Linear data with mipmaps.
function seamMap(low) {
  const size=low?256:512,data=new Uint8Array(size*size);
  const n=5,pitch=n+2,sites=new Float32Array(pitch*pitch*2);
  let state=0x93f57acd;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for(let y=-1;y<=n;y++)for(let x=-1;x<=n;x++){
    const i=((y+1)*pitch+x+1)*2;sites[i]=x+.15+.7*rand();sites[i+1]=y+.15+.7*rand();
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const px=(x+.5)*n/size,py=(y+.5)*n/size;
    const ix=Math.floor(px),iy=Math.floor(py);let d1=100,d2=100;
    for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
      const k=((j+1)*pitch+i+1)*2,dx=px-sites[k],dy=py-sites[k+1],d=dx*dx+dy*dy;
      if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;
    }
    const v=Math.max(0,1-(Math.sqrt(d2)-Math.sqrt(d1))/.045);data[y*size+x]=Math.round(v*v*255);
  }
  const t=new THREE.DataTexture(data,size,size,THREE.RedFormat,THREE.UnsignedByteType);
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;return t;
}
function kintsugi(base,{rough,shared,seams}) {
  const m=new THREE.MeshStandardMaterial({color:base,roughness:rough,metalness:0,envMapIntensity:.78});
  m.onBeforeCompile=sh=>{
    sh.uniforms.uTime=shared.uTime;sh.uniforms.uFlow=shared.uFlow;sh.uniforms.uSeam={value:seams};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vKPos;').replace('#include <begin_vertex>','#include <begin_vertex>\nvKPos = position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vKPos; uniform float uTime; uniform float uFlow; uniform sampler2D uSeam; float kVein;')
      .replace('#include <color_fragment>',`#include <color_fragment>
vec2 suv=vec2((vKPos.x+vKPos.z*.48)/1.17+.5,(vKPos.y+vKPos.z*.26+.13)/1.48);
kVein=clamp(texture2D(uSeam,suv).r*1.25,0.0,1.0);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.38,.08),kVein);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,kVein);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.92,kVein);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.7,.38,.09)*kVein*(.012+.14*uFlow*(.7+.3*sin(uTime*2.0+vKPos.y*4.0)));');
  };
  m.customProgramCacheKey=()=> 'pinnacle-seam-map-v2';
  return m;
}

// Small repeatable, mipmapped original stone field: multiple mineral scales and
// irregular veins. Board's tactical marks remain in the existing overlay shader.
function stoneField(low) {
  const size=low?256:512,data=new Uint8Array(size*size*4);let seed=0x254f81;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const grids=[4,12,32,96].map(n=>({n,a:Float32Array.from({length:n*n},rand)}));
  const sample=(g,x,y)=>{const xx=x*g.n,yy=y*g.n,i=Math.floor(xx),j=Math.floor(yy),u=xx-i,v=yy-j,f=u*u*(3-2*u),h=v*v*(3-2*v);
    const at=(a,b)=>g.a[((b+g.n)%g.n)*g.n+(a+g.n)%g.n];return (at(i,j)*(1-f)+at(i+1,j)*f)*(1-h)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*h;};
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i/size,y=j/size,n=sample(grids[0],x,y),m=sample(grids[1],x,y),f=sample(grids[2],x,y),g=sample(grids[3],x,y);
    const v=.035*Math.abs(Math.sin((x+y)*Math.PI*6+5*n+2*m));const vein=Math.max(0,1-v/.006);
    const off=(j*size+i)*4;data[off]=Math.round(255*(.42*n+.28*m+.20*f+.10*g));data[off+1]=Math.round(255*vein);data[off+2]=Math.round(g*255);data[off+3]=255;
  }
  const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}

/* ---------------- board shader ---------------- */
const boardVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const boardFrag = `
varying vec2 vUv;
uniform sampler2D uControl; uniform sampler2D uMarks; uniform sampler2D uStone;
uniform vec4 uLast; uniform vec3 uCheck; uniform vec2 uSel; uniform vec2 uHover;
uniform float uOverlay; uniform float uTime; uniform float uFlow; uniform float uFlip;
bool same(vec2 a, vec2 b){ return abs(a.x-b.x) < .5 && abs(a.y-b.y) < .5; }
void main(){
  vec2 g = vUv * 8.0, cell = floor(g), f = fract(g);
  float lightSq = mod(cell.x + cell.y, 2.0);
  vec3 field=texture2D(uStone,g*.63).rgb;
  vec3 dark=mix(vec3(.045,.052,.064),vec3(.13,.15,.18),field.r)+field.g*.024;
  vec3 bone=mix(vec3(.42,.34,.24),vec3(.68,.58,.43),field.r)+field.g*.038;
  vec3 col=mix(dark,bone,lightSq);
  float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
  // A fine grout line and restrained brass inlay, never a luminous grid.
  col=mix(col,col*.64,1.-smoothstep(.004,.016,edge));
  col+=vec3(.25,.14,.035)*(1.-smoothstep(.008,.018,edge))*(.5+.3*uFlow);
  vec2 uvc = (cell + .5) / 8.0;
  vec4 ctl = texture2D(uControl, uvc), mk = texture2D(uMarks, uvc);
  // Control heat: gold for Gold's attacks, violet for Obsidian's; contested squares are hatched.
  vec3 heat = vec3(1., .7, .22) * ctl.r + vec3(.55, .32, 1.) * ctl.g;
  float contested = step(.01, ctl.r) * step(.01, ctl.g) * step(.5, fract((g.x + g.y) * 4.));
  col = mix(col, col * .45 + heat * 1.1, uOverlay * clamp(ctl.r + ctl.g, 0., 1.) * .85);
  col = mix(col, vec3(1.), uOverlay * contested * .12);
  // Outposts: a gold (Gold) or violet (Obsidian) diamond.
  float dia = abs(f.x - .5) + abs(f.y - .5);
  float ring = smoothstep(.04, .0, abs(dia - .32));
  col = mix(col, vec3(1., .82, .4), uOverlay * mk.g * ring); col = mix(col, vec3(.7, .5, 1.), uOverlay * mk.b * ring);
  // Last move, selection, hover.
  if (same(cell, uLast.xy) || same(cell, uLast.zw)) col = mix(col, vec3(.95, .72, .28), .32);
  if (same(cell, uSel)) col = mix(col, vec3(.3, 1., .85), .45);
  if (same(cell, uHover)) col += vec3(.08, .12, .1);
  // Legal targets: dots (quiet) or corner brackets (captures).
  float dot = smoothstep(.15, .12, length(f - .5));
  float corners = step(.82, max(abs(f.x - .5), abs(f.y - .5)) * 2.) * step(.6, min(abs(f.x - .5), abs(f.y - .5)) * 2.);
  col = mix(col, vec3(.3, 1., .85), mk.r * (mk.r > .75 ? corners * .85 : dot * .75));
  // Premoves.
  col = mix(col, vec3(.65, .4, 1.), mk.a * .45);
  // Check: a pulsing red ring around the king.
  if (uCheck.z > 0. && same(cell, uCheck.xy)) {
    float r = length(f - .5), p = .5 + .5 * sin(uTime * 9.);
    col = mix(col, vec3(1., .12, .1), uCheck.z * (smoothstep(.5, .2, r) * .5 + smoothstep(.06, 0., abs(r - .3 - p * .12)) * .9));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/* ---------------- the stage ---------------- */
export function buildArena(scene, { LOW = false } = {}) {
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  const root = new THREE.Group(); root.position.set(ARENA.x, ARENA.y, ARENA.z); scene.add(root);
  const shared = { uTime: { value: 0 }, uFlow: { value: 0 } };

  // Floating platform, gold rim and four light pillars down to the Sanctum.
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 6.6, .5, 64), new THREE.MeshStandardMaterial({ color: 0x07060b, metalness: .7, roughness: .3 }));
  platform.position.y = -.35; root.add(platform);
  const rimMat = new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(2), toneMapped: false });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(7.4, .05, 8, 96), rimMat); rim.rotation.x = Math.PI / 2; rim.position.y = -.1; root.add(rim);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.08, .5, ARENA.y - 4, 8, 1, true), beamMat); const a = i * Math.PI / 2 + Math.PI / 4; b.position.set(Math.cos(a) * 6.4, -(ARENA.y - 4) / 2 - .5, Math.sin(a) * 6.4); root.add(b); }
  const glow = new THREE.PointLight(0xffe0b0, 14, 18, 1.6); glow.position.set(0, 6, 2); root.add(glow);
  const key = new THREE.DirectionalLight(0xfff2dc, .92); key.position.set(4, 10, 6); key.target = platform; root.add(key);

  // Frame with coordinates.
  const fc = document.createElement('canvas'); fc.width = fc.height = 1024;
  const frameTex = new THREE.CanvasTexture(fc); frameTex.colorSpace = THREE.SRGBColorSpace;
  function drawFrame(flip) {
    const g = fc.getContext('2d'); g.fillStyle = '#0a0810'; g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = '#d9a74a'; g.lineWidth = 6; g.strokeRect(14, 14, 996, 996); g.lineWidth = 2; g.strokeRect(54, 54, 916, 916);
    g.fillStyle = '#f0cf86'; g.font = '600 34px "Futura","Avenir Next",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = 1024 / 9.2;                            // canvas px per board unit
    for (let i = 0; i < 8; i++) {
      const c = (i - 3.5) * s + 512, file = FILES[i], rank = String(8 - i);
      g.fillText(file, c, 1024 - 28); g.fillText(file, c, 28);
      g.fillText(rank, 28, c); g.fillText(rank, 1024 - 28, c);
    }
    frameTex.needsUpdate = true;
  }
  drawFrame(false);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(9.2, .36, 9.2), [0, 1, 2, 3, 4, 5].map((i) => i === 2 ? new THREE.MeshStandardMaterial({ map: frameTex, roughness: .5, metalness: .4 }) : new THREE.MeshStandardMaterial({ color: 0x0a0810, metalness: .8, roughness: .3 })));
  frame.position.y = TOP - .19; root.add(frame);

  // Original stone backing closes the open 10 mm gap under the playing plane.
  // Its face ends at TOP (the logical contact plane); the shader remains 1 mm
  // above it as before, avoiding z-fighting without shifting any pick targets.
  const contactStone = new THREE.MeshStandardMaterial({ color: 0x25232a, roughness: .57, metalness: .03 });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(8, .01, 8), contactStone);
  backing.name = 'pinnacle-board-backing'; backing.position.y = TOP - .005; root.add(backing);

  // Board squares.
  const ctlData = new Uint8Array(64 * 4), markData = new Uint8Array(64 * 4);
  const ctlTex = new THREE.DataTexture(ctlData, 8, 8, THREE.RGBAFormat); ctlTex.needsUpdate = true;
  const markTex = new THREE.DataTexture(markData, 8, 8, THREE.RGBAFormat); markTex.needsUpdate = true;
  const U = { uControl: { value: ctlTex }, uMarks: { value: markTex }, uStone: { value: stoneField(LOW) }, uLast: { value: new THREE.Vector4(-9, -9, -9, -9) }, uCheck: { value: new THREE.Vector3(-9, -9, 0) },
    uSel: { value: new THREE.Vector2(-9, -9) }, uHover: { value: new THREE.Vector2(-9, -9) }, uOverlay: { value: 0 }, uTime: shared.uTime, uFlow: shared.uFlow, uFlip: { value: 0 } };
  const boardGeo = new THREE.PlaneGeometry(8, 8); boardGeo.rotateX(-Math.PI / 2);
  const board = new THREE.Mesh(boardGeo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: boardVert, fragmentShader: boardFrag }));
  board.position.y = TOP + .001; root.add(board);
  const pickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Eval monolith beside the board: gold rises with White's chances.
  const evalU = { uW: { value: .5 }, uD: { value: 0 }, uTime: shared.uTime };
  const monolith = new THREE.Mesh(new THREE.BoxGeometry(.5, 8, .5), new THREE.ShaderMaterial({ uniforms: evalU, vertexShader: boardVert, fragmentShader: `
    varying vec2 vUv; uniform float uW; uniform float uD; uniform float uTime;
    void main(){ float y = vUv.y; vec3 c = y < uW ? vec3(1.,.76,.32) : vec3(.05,.04,.09);
      float dl = abs(y - uW); c = mix(c, vec3(.75), smoothstep(uD * .5, 0., dl) * step(.001, uD));
      c += vec3(1.,.8,.4) * smoothstep(.012, 0., dl) * (1.2 + .4 * sin(uTime * 4.));
      gl_FragColor = vec4(c, 1.); }` }));
  monolith.position.set(5.2, 4.2, 0); root.add(monolith);

  // The floating arena is intentional fiction; objects on it still need
  // visible support. A three-course display plinth spans the original
  // .30-unit void from the platform deck (-.10) to the evaluation column (.20).
  // All three tiers reuse the same geometry detail budget on mobile and desktop.
  const plinth = new THREE.Group(); plinth.name = 'pinnacle-eval-plinth';
  plinth.position.set(monolith.position.x, 0, monolith.position.z);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb58a49, roughness: .43, metalness: .72 });
  for (const [name, width, height, center, material] of [
    ['base', .94, .12, -.04, contactStone],
    ['band', .76, .04, .04, brass],
    ['cap', .58, .14, .13, contactStone],
  ]) {
    const course = new THREE.Mesh(new THREE.BoxGeometry(width, height, width), material);
    course.name = name; course.position.y = center; plinth.add(course);
  }
  root.add(plinth);

  /* ---------- pieces ---------- */
  const geos={};for(const t of 'pnbrqk')geos[t]=pieceGeometry(t,LOW);
  const seams=seamMap(LOW),mats={w:kintsugi(0xbfad91,{rough:.42,shared,seams}),b:kintsugi(0x485160,{rough:.32,shared,seams})};
  const pieceGroup = new THREE.Group(); root.add(pieceGroup);
  let pieces = [];
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
  const sg=shadowCanvas.getContext('2d'),rg=sg.createRadialGradient(32,32,5,32,32,31);
  rg.addColorStop(0,'rgba(0,0,0,0.75)');rg.addColorStop(.55,'rgba(0,0,0,.44)');rg.addColorStop(1,'rgba(0,0,0,0)');sg.fillStyle=rg;sg.fillRect(0,0,64,64);
  const shadowTexture=new THREE.CanvasTexture(shadowCanvas);
  const shadowGeo=new THREE.PlaneGeometry(1.12,1.12);shadowGeo.rotateX(-Math.PI/2);
  const shadows=new THREE.InstancedMesh(shadowGeo,new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,opacity:.76,polygonOffset:true,polygonOffsetFactor:-1}),32);
  shadows.count=0;shadows.frustumCulled=false;shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(shadows);
  const shadowMatrix=new THREE.Matrix4();
  function spawn(type, color, square, rise = true) {
    const m = new THREE.Mesh(geos[type], mats[color]); m.castShadow = false;
    const [x, z] = squareXZ(square);
    const p = { mesh: m, type, color, square, pos: new THREE.Vector3(x, rise ? TOP - .8 : TOP, z), vel: new THREE.Vector3(), target: new THREE.Vector3(x, TOP, z), squash: 0, moving: false };
    m.position.copy(p.pos); if (type === 'n') m.rotation.y = color === 'w' ? 0 : Math.PI;
    pieceGroup.add(m); pieces.push(p); return p;
  }
  function removePiece(p) { pieceGroup.remove(p.mesh); pieces = pieces.filter((q) => q !== p); }
  function setTarget(p, square) { const [x, z] = squareXZ(square); p.square = square; p.target.set(x, TOP, z); p.moving = true; }
  const fenMap = (fen) => {
    const out = {}; const rows = fen.split(' ')[0].split('/');
    rows.forEach((row, i) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) f += +ch; else { out[FILES[f] + (8 - i)] = { type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' }; f++; } } });
    return out;
  };
  /**
   * Brings the pieces to `fen`. With a verbose chess.js move, animates it exactly
   * (castling rook, en passant, promotion, capture shatter); otherwise moved pieces glide.
   */
  function setPosition(fen, move = null) {
    if (move) {
      const mover = pieces.find((p) => p.square === move.from);
      const capSq = move.flags?.includes('e') ? move.to[0] + move.from[1] : move.to;
      const victim = move.captured ? pieces.find((p) => p.square === capSq && p !== mover) : null;
      if (victim) { shatter(victim); removePiece(victim); }
      if (mover) { setTarget(mover, move.to); if (move.promotion) { mover.type = move.promotion; mover.mesh.geometry = geos[move.promotion]; } }
      if (move.flags?.includes('k') || move.flags?.includes('q')) {
        const r = move.color === 'w' ? '1' : '8', [rf, rt] = move.flags.includes('k') ? ['h' + r, 'f' + r] : ['a' + r, 'd' + r];
        const rook = pieces.find((p) => p.square === rf); if (rook) setTarget(rook, rt);
      }
    }
    const want = fenMap(fen), keep = new Set(), free = [];
    for (const p of pieces) { const w = want[p.square]; if (w && w.type === p.type && w.color === p.color && !keep.has(p.square)) keep.add(p.square); else free.push(p); }
    const missing = Object.entries(want).filter(([s]) => !keep.has(s));
    for (const [s, w] of missing) {
      let best = null, bd = 1e9; const [x, z] = squareXZ(s);
      for (const p of free) if (p.type === w.type && p.color === w.color) { const d = Math.hypot(p.target.x - x, p.target.z - z); if (d < bd) { bd = d; best = p; } }
      if (best) { free.splice(free.indexOf(best), 1); setTarget(best, s); } else spawn(w.type, w.color, s);
    }
    for (const p of free) removePiece(p);
  }
  function pieceAt(square) { return pieces.find((p) => p.square === square) || null; }
  function lift(square, on) { const p = pieceAt(square); if (p) { p.lifted = on; } }

  /* ---------- capture shatter ---------- */
  const SHARDS = LOW ? 160 : 400;
  const shardGeo = new THREE.TetrahedronGeometry(.08);
  const shardMesh = new THREE.InstancedMesh(shardGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .6, roughness: .25, emissive: 0x3a2400 }), SHARDS);
  shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shardMesh.count = 0; shardMesh.frustumCulled = false; root.add(shardMesh);
  const shards = []; let shardHead = 0;
  const dustGeo = new THREE.BufferGeometry(); const dustPos = new Float32Array(240 * 3); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffc860, size: .07, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; root.add(dust);
  const dustVel = new Float32Array(240 * 3); let dustLife = 0;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3();
  const shardCol = { w: new THREE.Color(0xe8dcc2), b: new THREE.Color(0x15131c) };
  function shatter(p) {
    if(reduced)return;
    const n = Math.min(48, SHARDS), at = p.mesh.position;
    for (let i = 0; i < n; i++) {
      const k = shardHead++ % SHARDS, a = Math.random() * Math.PI * 2, up = 1.5 + Math.random() * 3.5, out = 1 + Math.random() * 2.6;
      shards[k] = { p: new THREE.Vector3(at.x + (Math.random() - .5) * .3, TOP + Math.random() * .8, at.z + (Math.random() - .5) * .3), v: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, 0), life: 1.4 + Math.random() * .6 };
      shardMesh.setColorAt(k, i % 5 === 0 ? GOLD : shardCol[p.color]);
    }
    if (shardMesh.instanceColor) shardMesh.instanceColor.needsUpdate = true;
    for (let i = 0; i < 240; i++) { dustPos[i * 3] = at.x; dustPos[i * 3 + 1] = TOP + .4; dustPos[i * 3 + 2] = at.z; const a = Math.random() * 6.283, s = Math.random() * 3; dustVel[i * 3] = Math.cos(a) * s; dustVel[i * 3 + 1] = Math.random() * 3; dustVel[i * 3 + 2] = Math.sin(a) * s; }
    dustLife = 1.6; juice.hitstop(45); juice.addTrauma(.45);
  }

  /* ---------- juice: hit-stop + trauma ---------- */
  const juice = { frozenUntil: 0, trauma: 0, hitstop(ms) { if(reduced)return;this.frozenUntil = Math.max(this.frozenUntil, performance.now() + ms); }, addTrauma(k) { if(reduced)return;this.trauma = Math.min(1, this.trauma + k); } };

  /* ---------- filaments, PV holograms, arrows ---------- */
  const filGroup = new THREE.Group(); root.add(filGroup);
  const labelCache = {};
  function label(text, colour) {
    const k = text + colour.getHexString(); if (labelCache[k]) return labelCache[k];
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.font = '700 34px "Futura","Avenir Next",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#' + colour.getHexString(); g.shadowBlur = 14; g.fillStyle = '#fff'; g.fillText(text.replace('_', ' '), 128, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (labelCache[k] = t);
  }
  const flowMat = (colour, opacity = .9) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: colour }, uTime: shared.uTime, uO: { value: opacity } }, vertexShader: boardVert,
    fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uTime; uniform float uO; void main(){ float d = fract(vUv.x * 6. - uTime * 1.4); float a = (.35 + .65 * smoothstep(.0,.15,d) * smoothstep(.6,.3,d)) * uO; gl_FragColor = vec4(uC * 2.2, a); }' });
  function clearGroup(g) { for (const c of [...g.children]) { g.remove(c); if(!c.userData.sharedGeometry)c.geometry?.dispose?.(); if (c.material && !c.material.userData.keep) c.material.dispose?.(); } }
  function arcPoints(path, height) {
    const pts = path.map((s) => { const [x, z] = squareXZ(s); return new THREE.Vector3(x, TOP + height, z); });
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = a.clone().add(b).multiplyScalar(.5); m.y += .3 + a.distanceTo(b) * .18; out.push(m, b); }
    return out;
  }
  function setFilaments(list) {
    clearGroup(filGroup);
    for (const f of list.slice(0, 10)) {
      const colour = FIL_COLOURS[f.type] || GOLD;
      const curve = new THREE.CatmullRomCurve3(arcPoints(f.path, .9));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, f.type === 'PIN' && f.absolute ? .05 : .035, 6, false), flowMat(colour));
      filGroup.add(tube);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(f.type, colour), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.position.copy(curve.getPoint(.5)).add(new THREE.Vector3(0, .35, 0)); sp.scale.set(1.4, .35, 1); filGroup.add(sp);
    }
  }
  const pvGroup = new THREE.Group(); root.add(pvGroup);
  const ghostMat = { w: new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }), b: new THREE.MeshBasicMaterial({ color: 0x9a7bff, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }) };
  ghostMat.w.userData.keep = ghostMat.b.userData.keep = true;
  /** SovereignChronicle: the engine's main line as ghost pieces on numbered arcs. */
  function setPV(fen, uci, Chess) {
    clearGroup(pvGroup); if (!uci || !uci.length) return;
    const g = new Chess(fen);
    uci.slice(0, 5).forEach((u, i) => {
      let mv; try { mv = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); } catch { mv = null; } if (!mv) return;
      const fade = 1 - i * .16, colour = mv.color === 'w' ? GOLD : new THREE.Color(.6, .48, 1);
      const curve = new THREE.QuadraticBezierCurve3(...(() => { const [ax, az] = squareXZ(mv.from), [bx, bz] = squareXZ(mv.to); return [new THREE.Vector3(ax, TOP + .15, az), new THREE.Vector3((ax + bx) / 2, TOP + 1 + i * .25, (az + bz) / 2), new THREE.Vector3(bx, TOP + .15, bz)]; })());
      pvGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .025, 5, false), flowMat(colour, .8 * fade)));
      const ghost = new THREE.Mesh(geos[mv.promotion || mv.piece], ghostMat[mv.color]); const [x, z] = squareXZ(mv.to); ghost.position.set(x, TOP + .02, z); ghost.scale.setScalar(.92);ghost.userData.sharedGeometry=true;pvGroup.add(ghost);
      const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(String(i + 1), colour), transparent: true, depthWrite: false })); n.position.set(x, TOP + 1.35, z); n.scale.set(1.1, .28, 1); pvGroup.add(n);
    });
  }
  const arrowGroup = new THREE.Group(); root.add(arrowGroup);
  function arrow(from, to, colour, width, opacity) {
    const [ax, az] = squareXZ(from), [bx, bz] = squareXZ(to), len = Math.hypot(bx - ax, bz - az);
    const s = new THREE.Shape(), w = width / 2, hl = Math.min(.45, len * .4);
    s.moveTo(-w, 0); s.lineTo(-w, len - hl); s.lineTo(-w * 2.4, len - hl); s.lineTo(0, len); s.lineTo(w * 2.4, len - hl); s.lineTo(w, len - hl); s.lineTo(w, 0); s.closePath();
    const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    // The shape points down local -z after rotateX; turn it to face the destination.
    m.position.set(ax, TOP + .02, az);
    m.rotation.y = Math.atan2(-(bx - ax), -(bz - az));
    return m;
  }
  /** arrows: [{from,to,kind:'book'|'premove'|'hint', weight 0..1}] */
  function setArrows(list) {
    clearGroup(arrowGroup);
    for (const a of list) arrowGroup.add(arrow(a.from, a.to, a.kind === 'premove' ? 0xa070ff : a.kind === 'hint' ? 0x4cf0d0 : 0xffc45a, .08 + .14 * (a.weight ?? .5), a.kind === 'book' ? .25 + .5 * (a.weight ?? .5) : .7));
  }

  /* ---------- marks ---------- */
  function setControl(map) {
    for (let i = 0; i < 64; i++) { ctlData[i * 4] = Math.min(255, map[i] * 90); ctlData[i * 4 + 1] = Math.min(255, map[64 + i] * 90); }
    ctlTex.needsUpdate = true;
  }
  function setMarks({ legal = [], captures = [], outposts = { w: [], b: [] }, premoves = [] } = {}) {
    markData.fill(0);
    const put = (s, ch, v) => { const [f, r] = cellOf(s); markData[(r * 8 + f) * 4 + ch] = v; };
    legal.forEach((s) => put(s, 0, 150)); captures.forEach((s) => put(s, 0, 255));
    outposts.w.forEach((s) => put(s, 1, 255)); outposts.b.forEach((s) => put(s, 2, 255));
    premoves.forEach((m) => { put(m.from, 3, 200); put(m.to, 3, 255); });
    markTex.needsUpdate = true;
  }
  const cellVec = (s) => s ? new THREE.Vector2(...cellOf(s)) : new THREE.Vector2(-9, -9);
  function setLast(from, to) { const a = cellVec(from), b = cellVec(to); U.uLast.value.set(a.x, a.y, b.x, b.y); }
  function setCheck(square) { const c = cellVec(square); U.uCheck.value.set(c.x, c.y, square ? 1 : 0); if (square) juice.addTrauma(.3); }
  function setSelect(square) { U.uSel.value.copy(cellVec(square)); }
  function setHover(square) { U.uHover.value.copy(cellVec(square)); }
  let overlayGoal = 0;
  function overlay(on) { overlayGoal = on ? 1 : 0; }
  const evalGoal = { w: .5, d: 0 };
  function setEval(whiteShare, drawShare = 0) { evalGoal.w = whiteShare; evalGoal.d = drawShare; }
  function setFlow(f) { shared.uFlow.value = f; }

  /* ---------- picking ---------- */
  const tmpV = new THREE.Vector3(), inv = new THREE.Matrix4();
  function squareFromRay(ray) {
    inv.copy(root.matrixWorld).invert();
    const local = ray.ray.clone().applyMatrix4(inv);
    pickPlane.constant = -TOP;
    if (!local.intersectPlane(pickPlane, tmpV)) return null;
    const f = Math.floor(tmpV.x + 4), r = Math.floor(4 - tmpV.z);
    return f >= 0 && f < 8 && r >= 0 && r < 8 ? FILES[f] + (r + 1) : null;
  }

  /* ---------- camera rigs + director ---------- */
  const director = { enabled: !reduced, shot: null };
  function cue(kind, square) {
    if (reduced || !director.enabled || !square) return;
    const dur = kind === 'mate' ? 3.2 : kind === 'check' ? 1.3 : 1.5;
    director.shot = { kind, square, t: 0, dur, a0: Math.random() * Math.PI * 2 };
    if (kind === 'mate') juice.addTrauma(1);
  }
  /** World-space pose for the arena camera. view: 'player' | 'top'; side: 'w' | 'b'. */
  function cameraPose(view, side, out = { pos: new THREE.Vector3(), target: new THREE.Vector3() }) {
    const s = side === 'b' ? -1 : 1;
    if (view === 'top') { out.pos.set(0, 14, -.9 * s + .0001 * s); out.target.set(0, TOP, -.9 * s); }
    else if (view === 'broadcast') { out.pos.set(9.5 * s, 7.5, 9.5 * s); out.target.set(0, TOP, 0); }
    else { out.pos.set(0, 7.6, 8.8 * s); out.target.set(0, TOP - .4, .7 * s); }
    const sh = director.shot;
    if (sh && view !== 'top') {
      const [x, z] = squareXZ(sh.square), k = Math.min(1, sh.t / sh.dur), e = Math.sin(k * Math.PI);
      const a = sh.a0 + k * (sh.kind === 'mate' ? 2.2 : 1.1), r = sh.kind === 'mate' ? 3.2 : 4.2;
      const cine = new THREE.Vector3(x + Math.cos(a) * r, TOP + 1.6 + (sh.kind === 'mate' ? .4 : 1), z + Math.sin(a) * r);
      out.pos.lerp(cine, e); out.target.lerp(new THREE.Vector3(x, TOP + .4, z), e);
    }
    out.pos.applyMatrix4(root.matrixWorld); out.target.applyMatrix4(root.matrixWorld);
    // Trauma: shake grows with the square of trauma.
    const tr = juice.trauma * juice.trauma, t = performance.now() / 1000;
    if (tr > .001) { out.pos.x += Math.sin(t * 47) * tr * .28; out.pos.y += Math.sin(t * 53 + 1) * tr * .22; out.target.x += Math.sin(t * 41 + 2) * tr * .12; }
    out.roll = Math.sin(t * 37) * tr * .05;
    return out;
  }

  /* ---------- frame ---------- */
  const K = 140, C = 2 * Math.sqrt(K) * .8;
  function update(t, dtRaw) {
    shared.uTime.value = reduced?0:t;
    const frozen = performance.now() < juice.frozenUntil, dt = frozen ? 0 : dtRaw;
    juice.trauma = Math.max(0, juice.trauma - dtRaw * 1.5);
    if (director.shot) { director.shot.t += dt; if (director.shot.t >= director.shot.dur) director.shot = null; }
    U.uOverlay.value += (overlayGoal - U.uOverlay.value) * Math.min(1, dtRaw * 8);
    evalU.uW.value += (evalGoal.w - evalU.uW.value) * Math.min(1, dtRaw * 3); evalU.uD.value += (evalGoal.d - evalU.uD.value) * Math.min(1, dtRaw * 3);
    for (const p of pieces) {
      const dx = p.target.x - p.pos.x, dz = p.target.z - p.pos.z, far = Math.hypot(dx, dz);
      const liftY = p.lifted ? (reduced?.08:.45) : !reduced&&far > .04 ? Math.min(1.1, .25 + far * .22) : 0;
      const ty = p.target.y + liftY;
      // Critically-damped-ish springs per axis.
      p.vel.x += (dx * K - p.vel.x * C) * dt; p.vel.z += (dz * K - p.vel.z * C) * dt; p.vel.y += ((ty - p.pos.y) * K - p.vel.y * C) * dt;
      if(reduced){p.pos.set(p.target.x,ty,p.target.z);p.vel.set(0,0,0);p.squash=0;p.moving=false;}else p.pos.addScaledVector(p.vel, dt);
      if (p.moving && far < .04 && Math.abs(p.pos.y - p.target.y) < .03) { p.moving = false; p.squash = 1; }
      p.squash = Math.max(0, p.squash - dt * 5);
      const sq = Math.sin(p.squash * Math.PI) * .16;
      p.mesh.position.copy(p.pos); p.mesh.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6);
    }
    let shCount=0;
    for(const p of pieces){const lift=Math.max(0,p.pos.y-TOP),scale=1+Math.min(.35,lift*.2);shadowMatrix.makeScale(scale,1,scale);shadowMatrix.setPosition(p.pos.x,TOP+.006,p.pos.z);shadows.setMatrixAt(shCount++,shadowMatrix);}
    shadows.count=shCount;shadows.instanceMatrix.needsUpdate=true;
    let alive = 0;
    for (let k = 0; k < SHARDS; k++) {
      const s = shards[k]; if (!s || s.life <= 0) continue;
      s.life -= dt; s.v.y -= 9 * dt; s.p.addScaledVector(s.v, dt);
      if (s.p.y < TOP) { s.p.y = TOP; s.v.y *= -.35; s.v.x *= .7; s.v.z *= .7; }
      s.r.x += dt * 8; s.r.y += dt * 6;
      tmpQ.setFromEuler(tmpE.set(s.r.x, s.r.y, 0)); tmpS.setScalar(Math.max(0, Math.min(1, s.life)));
      tmpM.compose(s.p, tmpQ, tmpS); shardMesh.setMatrixAt(k, tmpM); alive = Math.max(alive, k + 1);
    }
    shardMesh.count = alive; shardMesh.instanceMatrix.needsUpdate = true;
    if (dustLife > 0) {
      dustLife -= dt; dust.material.opacity = Math.max(0, dustLife / 1.6);
      for (let i = 0; i < 240; i++) { dustVel[i * 3 + 1] -= 2.5 * dt; for (let a = 0; a < 3; a++) dustPos[i * 3 + a] += dustVel[i * 3 + a] * dt; }
      dustGeo.attributes.position.needsUpdate = true;
    }
    rimMat.color.copy(GOLD).multiplyScalar(1.1 + shared.uFlow.value * 2.5 + (reduced?0:Math.sin(t * 2) * .2));
    filGroup.visible = filGroup.children.length > 0;
  }

  function setOrientation(side) { drawFrame(side === 'b'); }
  return { root, board, monolith, juice, director, reducedMotion:reduced, pieces: () => pieces, setPosition, pieceAt, lift, squareFromRay, setControl, setMarks, setLast, setCheck, setSelect, setHover, overlay,
    setEval, setFlow, setFilaments, setPV, setArrows, cue, cameraPose, update, setOrientation, shatter: (square) => { const p = pieceAt(square); if (p) shatter(p); } };
}
