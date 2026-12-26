/**
 * OZARK DEEP — dive Cipher Hollow Lake. Down the line to the drowned town at 150 ft for its treasure,
 * down the slope to the bluff at 390 ft, into the cave. The way back collapses behind you: find the
 * eight golden ciphers to open the gate, get out past the things that live in the dark, and decompress
 * all the way up. Play credits (AFK) only.
 */
import { solo } from './motor-pool.js';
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
const quality=params.get('quality')||'auto', high=quality==='high', phone=matchMedia('(pointer:coarse)').matches, motion=matchMedia('(prefers-reduced-motion: reduce)');
const renderer=new THREE.WebGLRenderer({antialias:high,powerPreference:'high-performance'});
const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
const software=!!debug&&/SwiftShader|llvmpipe|software raster/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)||'');
const low=quality==='low'||(!high&&(phone||software));let resolutionScale=software&&!high?.78:1;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=!low;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement); renderer.domElement.id = 'dv-canvas';
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 3000);
const resize=()=>{const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),ratio=resolutionScale*Math.min(devicePixelRatio,high?1.75:low?1:1.4,Math.sqrt(2073600/(w*h)));renderer.setPixelRatio(ratio);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();if(composer){composer.setPixelRatio(ratio);composer.setSize(w,h);}};
let good=0,slow=0,frameCount=0;
function adapt(raw){if(quality!=='auto'||raw>0.5)return;if(raw>.038){slow++;good=0;}else if(raw<.021){good++;slow=Math.max(0,slow-1);}else{good=0;slow=Math.max(0,slow-1);}if(++frameCount%40===0){if(slow>24&&resolutionScale>.70){resolutionScale=Math.max(.70,resolutionScale*.88);slow=0;resize();}else if(good>160&&resolutionScale<1&&!software){resolutionScale=Math.min(1,resolutionScale*1.06);good=0;resize();}}}
addEventListener('resize', resize);
const SKY = new THREE.Color(0x9ec4e0), DEEP = new THREE.Color(0x020507), GREEN = new THREE.Color(0x1f5a52);
scene.fog = new THREE.FogExp2(GREEN, 0.02);
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x24302a, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(80, 300, 140); sun.castShadow = !low; sun.shadow.mapSize.set(high?2048:1024,high?2048:1024);
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 700 }); scene.add(sun, sun.target);
// Synthetic sky radiance, generated locally in linear HDR; not a photographed HDRI.
if(high){const w=128,h=64,a=new Float32Array(w*h*4);const sd=new THREE.Vector3(.25,.9,.35).normalize();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const ph=x/w*6.283185,th=y/h*Math.PI,yy=Math.cos(th),xx=Math.sin(th)*Math.cos(ph),zz=Math.sin(th)*Math.sin(ph),k=Math.max(0,yy),sun=Math.pow(Math.max(0,xx*sd.x+yy*sd.y+zz*sd.z),350)*9,i=(y*w+x)*4;a[i]=.17+.32*k+sun;a[i+1]=.24+.36*k+sun*.84;a[i+2]=.30+.39*k+sun*.65;a[i+3]=1;}const env=new THREE.DataTexture(a,w,h,THREE.RGBAFormat,THREE.FloatType);env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.LinearSRGBColorSpace;env.needsUpdate=true;scene.environment=env;scene.environmentIntensity=.62;}
// the dive light: a narrow, bright beam with a visible cone in the silt
const lamp = new THREE.SpotLight(0xf4f8ff, 0, 50, 0.42, 0.7, 1.15);
const fill = new THREE.PointLight(0xbfd8ff, 0, 14, 1.4); camera.add(fill); // light scattered back off the silt around you lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.camera.near = 0.3;
camera.add(lamp); lamp.position.set(0.25, -0.2, 0); lamp.target.position.set(0, 0, -10); camera.add(lamp.target); scene.add(camera);
const beam=new THREE.Mesh(new THREE.ConeGeometry(4.2,22,24,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uOpacity:{value:.02}},vertexShader:`varying vec3 vP,vN,vV;void main(){vP=position;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-p.xyz;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 vP,vN,vV;uniform float uOpacity;void main(){float t=clamp((11.-vP.y)/22.,0.,1.);float edge=pow(abs(dot(normalize(vN),normalize(vV))),1.5);gl_FragColor=vec4(.51,.72,.68,uOpacity*edge*exp(-t*2.5)*smoothstep(0.,.08,t)*(1.-smoothstep(.6,1.,t)));}`}));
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
const causticChunk = `
  float bbC(vec2 p,float t){p+=vec2(.6*sin(p.y*.9+t*.5),.7*cos(p.x*.83-t*.4));float a=abs(sin(p.x+t*.3)*cos(p.y-t*.26));float b=abs(cos(p.x*1.83+p.y*.64-t*.29)*sin(p.y*1.31-p.x*.51+t*.38));return pow(1.-min(a,b),7.);}`;
function caustics(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = causticU.uTime; sh.uniforms.uSurf = causticU.uSurf;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime; uniform float uSurf;' + causticChunk)
      .replace('#include <tonemapping_fragment>', 'float cd=clamp(1.0+vW.y/36.0,0.0,1.0)*uSurf; gl_FragColor.rgb+=vec3(.10,.22,.16)*bbC(vW.xz*.49,uTime*.6)*cd;\n#include <tonemapping_fragment>');
  };
  return mat;
}
const causticU = { uTime: { value: 0 }, uSurf: { value: 1 } };
const segments=low?176:250;const bottomGeo = new THREE.PlaneGeometry(1000, 1000, segments, segments); bottomGeo.rotateX(-Math.PI / 2);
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
// Original lake surface: wave-slope field with grazing-angle filtering, a sky
// reflection approximation and a refracted sky window. Not scene ray tracing.
const surfU = { uTime:{value:0}, uUnder:{value:0},uSun:{value:new THREE.Vector3(.25,.9,.35).normalize()} };
const waterLight = surfU;
const surface = new THREE.Mesh(new THREE.PlaneGeometry(2400,2400,1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
 uniforms:surfU,transparent:true,side:THREE.DoubleSide,depthWrite:false,
 vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vW;uniform float uTime,uUnder;uniform vec3 uSun;
 vec3 skyRadiance(vec3 d){float h=clamp(d.y,0.,1.);return mix(vec3(.43,.58,.64),vec3(.095,.24,.42),pow(h,.55));}
 void main(){
  if(uUnder>.5&&cameraPosition.y < -22.){float k=exp(max(-60.,cameraPosition.y)*.14);gl_FragColor=vec4(mix(vec3(.013,.050,.042),vec3(.052,.123,.102),k),.98);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   return;}
  vec2 p=vW.xz;vec3 V=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);
  float warp=.75*sin(dot(p,vec2(.17,.21))+uTime*.37)+.38*cos(dot(p,vec2(-.24,.19))-uTime*.32);
  float a=dot(p,vec2(.48,.27))+uTime*.85+warp;
  float b=dot(p,vec2(-.80,.63))-uTime*1.22-warp*.67;
  float c=dot(p,vec2(2.43,-1.74))+uTime*1.8+warp;
  float d=dot(p,vec2(4.71,2.17))-uTime*2.1-warp;
  float f=1.-smoothstep(.3,1.6,max(fwidth(c),fwidth(d)));
  f*=1.-smoothstep(18.,150.,dist);
  float m=1.-smoothstep(.4,2.1,max(fwidth(a),fwidth(b)));
  vec3 N=normalize(vec3(m*(.078*sin(a)-.057*cos(b))+f*(.047*sin(c)+.022*cos(d)),1.,m*(.044*sin(a)+.074*cos(b))+f*(-.033*sin(c)+.035*cos(d))));
  float cosV=clamp(abs(dot(N,V)),0.,1.);
  float F=.0204+.9796*pow(1.-cosV,5.);
  vec3 col;float alpha;
  if(uUnder<.5){
   vec3 ref=reflect(-V,N);vec3 sky=skyRadiance(ref);
   vec3 water=vec3(.023,.085,.071)+vec3(.008,.025,.018)*(.5+.3*sin(a)+.2*cos(b))*m;
   float sun=pow(max(0.,dot(N,normalize(uSun+V))),mix(65.,170.,f))*1.05;
   col=mix(water,sky,F)+vec3(1.,.83,.54)*sun;
   col=mix(col,vec3(.43,.58,.64),smoothstep(165.,900.,dist));
   alpha=mix(.93,.995,max(F,smoothstep(8.,85.,dist)));
  } else{
   float critical=smoothstep(.63,.70,abs(dot(N,V)));
   float dep=exp(max(-60.,cameraPosition.y)*.14);
   vec3 lake=vec3(.013,.050,.042),window=vec3(.41,.66,.70);
   vec3 reflected=mix(lake,vec3(.04,.14,.12),F);
   col=mix(reflected,window,critical*dep);
   col+=vec3(.035,.095,.075)*f*(.5+.5*sin(c))*dep;
   alpha=mix(.96,.86,critical*dep);
  }
  gl_FragColor=vec4(col,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
}));
surface.renderOrder=2;scene.add(surface);
// Light shafts: thin, tapered original geometry. Keep the old random draw
// sequence for the existing world generators; fade shafts at the silhouette.
const rays = new THREE.Group();scene.add(rays);
const shaftMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uOpacity:{value:.03}},
 vertexShader:`varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=position;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 vP,vN,vV;uniform float uOpacity;void main(){float edge=pow(abs(dot(normalize(vN),normalize(vV))),1.8);float y=clamp((vP.y+30.)/60.,0.,1.);gl_FragColor=vec4(.39,.60,.51,uOpacity*edge*smoothstep(0.,.4,y)*(1.-smoothstep(.94,1.,y)));}`
});
for(let i=0;i<14;i++){const r=new THREE.Mesh(new THREE.CylinderGeometry(rnd(.6,2),rnd(2,5),60,10,1,true),shaftMat);r.position.set(rnd(-30,30),-30,rnd(-30,30));r.rotation.set(rnd(-.18,.18),0,rnd(-.18,.18));rays.add(r);}

// Limestone bluff: keep the four original rectangles and the open cave window.
// The visual front face is recessed, never extended into the old collision wall.
const bluffMat=new THREE.MeshStandardMaterial({color:0x9a9282,roughness:.95,vertexColors:true,side:THREE.DoubleSide});pbr(bluffMat,'limestone',[24,6],{metalness:0,tint:0xa8a090,normal:.8});
{
 const r=CAVE_RECT,z=CAVE_FACE,mk=(x0,x1,y0,y1)=>{
  const w=x1-x0,h=y1-y0,geo=new THREE.PlaneGeometry(w,h,Math.ceil(w/7),Math.ceil(h/3)),p=geo.attributes.position,col=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i)+.5*(x0+x1),y=p.getY(i)+.5*(y0+y1),edge=clamp(Math.min(x-x0,x1-x,y-y0,y1-y)/8,0,1);
   const rib=.5+.5*Math.sin(y*.73+Math.sin(x*.062)*.9);
   p.setZ(i,-edge*(.25+1.35*rib+.30*Math.sin(x*.19+y*.13)));
   const v=.68+.22*rib+.08*Math.sin(x*.18+y*.11);col.push(v,v*.98,v*.91);
  }geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
  const b=new THREE.Mesh(geo,bluffMat);b.position.set((x0+x1)/2,(y0+y1)/2,z);b.receiveShadow=true;scene.add(b);
 };
 mk(-520,r.x0,-160,40);mk(r.x1,520,-160,40);mk(r.x0,r.x1,r.y1,40);mk(r.x0,r.x1,-170,r.y0);
}
// Continuous Ozark ridge and forest, outside the playable water boundary.
// Original procedural terrain, not a surveyed coastline.
const ridgeHeight=(a,t)=>{const peak=55+20*Math.sin(a*3+.8)+14*Math.cos(a*7-.6)+10*Math.sin(a*11+1.4);return -1.7+peak*Math.pow(Math.sin(Math.PI*t),1.15)+4*Math.sin(a*23+t*12)*Math.sin(Math.PI*t);};
const ridgeRadius=(a,t)=>472+21*Math.sin(a*5+.4)+12*Math.cos(a*9)+t*470;
const ridgeGroup=new THREE.Group();scene.add(ridgeGroup);
const ridgePoint=(a,t)=>new THREE.Vector3(Math.cos(a)*ridgeRadius(a,t),ridgeHeight(a,t),Math.sin(a)*ridgeRadius(a,t)*.9+40);
{
 // Preserve the 70 existing visual random draws before placing the trees.
 for(let i=0;i<70;i++){rnd(0,120);rnd(40,110);rnd(90,160);}
 const p=[],c=[],idx=[],N=240,R=24;
 for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,t=j/R,v=ridgePoint(a,t);p.push(...v.toArray());
  const n=.5+.5*Math.sin(a*51+t*42)*Math.cos(a*29-t*23),h=clamp(v.y/90,0,1);
  const color=new THREE.Color().setRGB(.093+.042*n,.154+.055*n,.075+.035*n);
  color.lerp(new THREE.Color(.24,.19,.115),1-THREE.MathUtils.smoothstep(v.y,1,11));
  color.multiplyScalar(.8+.30*h);c.push(color.r,color.g,color.b);
 }
 for(let j=0;j<R;j++)for(let i=0;i<N;i++){const q=j*(N+1)+i;idx.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();
 const terrain=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));terrain.receiveShadow=false;ridgeGroup.add(terrain);
 const canopy=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:0xffffff}),1800),m4=new THREE.Matrix4(),rot=new THREE.Quaternion(),scale=new THREE.Vector3(),e=new THREE.Euler();
 for(let i=0;i<900;i++){const a=rnd(0,Math.PI*2),r=rnd(330,520),xx=Math.cos(a)*r,zz=Math.sin(a)*r*.85+40;if(Math.abs(xx)<300&&zz<300&&zz>-420){i--;continue;}const h=rnd(2,12),t=.03+.58*((r-330)/190);
  const p=ridgePoint(a,t),w=2.2+h*.27;rot.setFromEuler(e.set(0,a*2,0));
  for(let j=0;j<2;j++){scale.set(w*(j? .7:1),w*(j?.95:.8),w*(j?.8:1));const pt=p.clone().add(new THREE.Vector3(j? .6:0,2.6+j*w*.6,0));m4.compose(pt,rot,scale);const k=i*2+j;canopy.setMatrixAt(k,m4);canopy.setColorAt(k,new THREE.Color().setHSL(.25+.045*Math.sin(i*1.7),.28+.13*Math.sin(i*.42)**2,.14+.075*Math.sin(i*.91+j)**2));}
 }
 ridgeGroup.add(canopy);
 const bank=new THREE.Mesh(new THREE.PlaneGeometry(900,60).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x6a5e44,roughness:1}));bank.position.set(0,1.2,330);ridgeGroup.add(bank);
}
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(2600,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 vP;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 d=normalize(vP);float h=clamp(d.y,0.,1.);vec3 c=mix(vec3(.43,.58,.64),vec3(.095,.24,.42),pow(h,.55));vec2 p=d.xz/max(.08,h)*2.6;float cl=noise(p)*.58+noise(p*2.13)*.27+noise(p*4.23)*.15;float mask=smoothstep(.49,.73,cl)*smoothstep(.12,.35,h);c=mix(c,vec3(.72,.74,.72),mask*.72);float sun=max(0.,dot(d,normalize(vec3(.25,.9,.35))));c+=vec3(1.,.81,.55)*(.12*pow(sun,24.)+2.8*smoothstep(.9995,.99985,sun));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
scene.add(skyDome);

// Original dive tender: separate hull bands, deck, cabin, safety hardware and
// the real interaction ladder at the original stern coordinate (z=+5.6).
const boat=new THREE.Group();
{
 const paint=new THREE.MeshStandardMaterial({color:0xf0e9d8,roughness:.38,metalness:.06});
 const navy=new THREE.MeshStandardMaterial({color:0x1d4350,roughness:.38,metalness:.14});
 const anti=new THREE.MeshStandardMaterial({color:0x4d3f36,roughness:.74});
 const deck=new THREE.MeshStandardMaterial({color:0x9c9680,roughness:.93});
 const glass=new THREE.MeshStandardMaterial({color:0x143842,roughness:.22,metalness:.25});
 const steel=new THREE.MeshStandardMaterial({color:0x9daaa8,roughness:.38,metalness:.62});
 const rubber=new THREE.MeshStandardMaterial({color:0x242b2c,roughness:.9});
 const safety=new THREE.MeshStandardMaterial({color:0xd57932,roughness:.7});
 const cube=new THREE.BoxGeometry(1,1,1),tube=new THREE.CylinderGeometry(1,1,1,10);
 const station=[[-5.5,.05,.43],[-5.1,.60,.18],[-4.4,1.15,0],[-3.3,1.68,0],[-1.7,1.94,0],[1.5,2.02,0],[3.8,1.94,0],[5.15,1.77,.08],[5.5,1.55,.13]];
 const box=(x,y,z,w,h,d,mat)=>{const m=new THREE.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,d);boat.add(m);return m;};
 const rod=(a,b,r,mat)=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),m=new THREE.Mesh(tube,mat);m.position.copy(av).addScaledVector(delta,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());m.scale.set(r,delta.length(),r);boat.add(m);return m;};
 const band=(y0,y1,f0,f1,mat)=>{const p=[],uv=[],idx=[];
  for(const [z,w,lift] of station){for(const [y,f] of [[y0,f0],[y1,f1]])p.push(-w*f,y+lift,z,w*f,y+lift,z);}
  for(let i=0;i<station.length-1;i++){const a=i*4,b=a+4;idx.push(a,b,a+2,a+2,b,b+2,a+1,a+3,b+1,a+3,b+3,b+1);}
  idx.push(0,2,1,1,2,3);let l=(station.length-1)*4;idx.push(l,l+1,l+2,l+1,l+3,l+2);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  const m=mat.clone();m.side=THREE.DoubleSide;boat.add(new THREE.Mesh(g,m));
 };
 band(-.89,-.28,.08,.61,anti);band(-.28,.13,.61,.97,navy);band(.13,.80,.97,1,paint);
 const p=[],idx=[];for(const [z,w,l] of station)p.push(-w,.80+l,z,w,.80+l,z);
 for(let i=0;i<station.length-1;i++){const j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();deck.side=THREE.DoubleSide;boat.add(new THREE.Mesh(g,deck));
 for(const s of [-1,1]){for(let i=0;i<station.length-1;i++){const [z,w,l]=station[i],[zz,ww,ll]=station[i+1];rod([s*w,.82+l,z],[s*ww,.82+ll,zz],.065,rubber);}
  for(const z of [1.2,2.9,4.65])rod([s*1.75,.85,z],[s*1.75,1.65,z],.033,steel);
  rod([s*1.75,1.65,1.2],[s*1.75,1.65,4.65],.035,steel);
  rod([s*1.75,1.25,1.2],[s*1.75,1.25,4.65],.025,steel);
  for(const z of [2,3.8]){const f=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.42,4,8),rubber);f.position.set(s*2,.49,z);boat.add(f);}
 }
 box(0,1.37,-1.7,2.95,1.05,3.25,navy);box(0,2.07,-1.7,2.88,.52,3.25,glass);
 for(const s of [-1,1]){box(s*1.43,2.08,-1.7,.09,.57,3.27,paint); // trim split into clear panels below
  box(s*1.48,2.07,-2.58,.025,.42,1.36,glass);box(s*1.48,2.07,-.86,.025,.42,1.36,glass);
 }
 box(0,2.34,-1.7,3.16,.14,3.48,paint);box(0,2.08,-3.36,2.64,.49,.035,glass);box(0,2.08,-3.39,.065,.55,.05,paint);
 box(0,1.61,-.04,.88,1.54,.07,paint);box(0,2.07,.005,.62,.54,.035,glass);
 rod([0,2.44,-1.3],[0,3.62,-1.3],.04,steel);
 // Actual ladder rungs/rails at the same stern interaction centre.
 for(const s of [-1,1]){rod([s*.41,-1.64,5.6],[s*.41,1.43,5.6],.037,steel);rod([s*.41,1.43,5.6],[s*.41,1.43,5.04],.037,steel);}
 for(let i=0;i<8;i++)rod([-.41,-1.46+i*.32,5.6],[.41,-1.46+i*.32,5.6],.034,steel);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.09,8,24),safety);ring.position.set(-1.48,1.45,.55);ring.rotation.y=Math.PI/2;boat.add(ring);
 for(const x of [-.47,.47]){const tank=new THREE.Mesh(new THREE.CapsuleGeometry(.10,.63,5,10),steel);tank.position.set(x,1.29,2.35);boat.add(tank);}
 rod([1.2,.85,0],[1.2,4.03,0],.028,steel);
 const flag=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.8),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,map:canvasTex(128,96,(x,w,h)=>{x.fillStyle='#b82022';x.fillRect(0,0,w,h);x.strokeStyle='#f6f1e3';x.lineWidth=16;x.beginPath();x.moveTo(0,0);x.lineTo(w,h);x.stroke();})}));flag.position.set(1.74,3.6,0);boat.add(flag);
 boat.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
}
boat.position.set(BOAT.x,0,BOAT.z);scene.add(boat);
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
  sign.position.set(x, TOWN_Y + Math.min(h - 1, 3.78), z + d / 2 + 0.19); scene.add(sign);
  if (name === 'FIRST CHURCH') { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 1.6, 9, 4), stoneMat); st.position.set(x + 8, TOWN_Y + 1.6, z - 4); st.rotation.z = Math.PI / 2 - 0.25; scene.add(st); } // the fallen steeple
});
{ // main street: the old road, a Model A, the water tower, the town sign
  // main street: the old road has long since silted over
  const cm = new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.7, metalness: 0.4 }), car = solo('antique', 0x2a2c28, { detail: false, shadow: false });
  car.position.set(3, TOWN_Y, 12); car.rotation.set(0.04, 0.3, 0.06); scene.add(car);
  const tower = new THREE.Group(); for (const [sx, sz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 14, 6), cm); l.position.set(sx, 7, sz); tower.add(l); }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5, 16), new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.8, metalness: 0.3 })); tank.position.y = 16; tower.add(tank); tower.position.set(-60, TOWN_Y, -100); scene.add(tower);
  const ts = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.6), new THREE.MeshStandardMaterial({ map: canvasTex(512, 128, (c) => { c.fillStyle = '#e8e2cf'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#20201a'; c.font = 'bold 44px Georgia'; c.textAlign = 'center'; c.fillText('CIPHER HOLLOW', 256, 56); c.font = '30px Georgia'; c.fillText('POP. 412 · EST. 1858', 256, 104); }) }));
  ts.position.set(-7, TOWN_Y + 2.2, 70); scene.add(ts); const tp = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), cm); tp.position.set(-7, TOWN_Y + 1.1, 69.95); scene.add(tp);
}
// Recessed-looking boarded facades: trims sit against existing solid walls,
// never inside the original open doorway nor change collision/treasure points.
{
 const trimMat=new THREE.MeshStandardMaterial({color:0x7e7a6a,roughness:.92});
 const boardMat=new THREE.MeshStandardMaterial({color:0x413d34,map:plankTex,roughness:.96});
 const sillMat=new THREE.MeshStandardMaterial({color:0x888273,roughness:.87});
 const ironMat=new THREE.MeshStandardMaterial({color:0x3e4841,roughness:.71,metalness:.20});
 const batches=new Map(),cube=new THREE.BoxGeometry(1,1,1),tmp=new THREE.Object3D();
 const add=(mat,x,y,z,w,h,d,rz=0)=>{if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push([x,y,z,w,h,d,rz]);};
 for(const [name,x,z,w,d,h,kind,intact] of TOWN){
  const front=z+d*.5+.055,base=TOWN_Y,stone=kind!=='wood';
  // Continuous fascia above the existing door, weathered corner and plinth.
  add(trimMat,x,base+3.15,front,w-.15,.23,.22);
  add(trimMat,x,base+h-.26,front,w+.15,.36,.24);
  for(const side of [-1,1]){
   add(trimMat,x+side*(w*.5-.23),base+h*.5,front,.30,h,.22);
   add(sillMat,x+side*(w*.25+ .8),base+.25,front,w*.5-1.78,.35,.19);
   add(trimMat,x+side*1.77,base+1.5,front,.24,3,.18);
   for(let k=0;k<(w>=14?2:1);k++){
    const xx=x+side*(2.8+k*2.65),ww=Math.min(1.65,w*.17);
    if(Math.abs(xx-x)+ww*.5>w*.5-.45)continue;
    add(boardMat,xx,base+1.95,front+.02,ww,2.02,.09);
    add(sillMat,xx,base+.87,front+.11,ww+.24,.18,.26);
    add(trimMat,xx,base+3.04,front+.08,ww+.18,.20,.18);
    for(const a of [-1,1])add(trimMat,xx+a*(ww*.5+.05),base+1.95,front+.10,.12,2.16,.18);
    // boarded windows remain visibly closed; no phantom traversable opening
    for(let j=0;j<3;j++)add(ironMat,xx,base+1.32+j*.55,front+.11,ww-.1,.075,.12);
   }
  }
  if(stone&&h>6.8){for(let i=0;i<Math.floor(w/2.6)-1;i++){const xx=x-w*.5+2.3+i*2.6,yy=base+h-1.7;
    add(boardMat,xx,yy,front+.02,1.30,1.75,.09);
    add(sillMat,xx,yy-.94,front+.13,1.65,.16,.27);
    add(trimMat,xx,yy+.94,front+.08,1.52,.15,.16);
    for(const t of [-1,1])add(trimMat,xx+t*.72,yy,front+.06,.11,1.88,.15);
  }}
  if(intact){add(trimMat,x,base+h+.03,z+d*.5,w+.8,.27,.25);add(trimMat,x,base+h+.03,z-d*.5,w+.8,.27,.25);}
 }
 for(const [mat,rows] of batches){const m=new THREE.InstancedMesh(cube,mat,rows.length);rows.forEach(([x,y,z,w,h,d,rz],i)=>{tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,0,rz);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);});m.receiveShadow=true;m.castShadow=true;scene.add(m);}
 // Faint silt-covered Main Street wheel ruts, fitted to the exact visual
 // terrain elevation. They are markings, not new physics or collision.
 const p=[],cols=[],idx=[],n=72;for(let i=0;i<=n;i++){const z=70-i*2.65;
  for(const [x,shade] of [[-4.5,.26],[-2.4,.14],[0,.27],[2.4,.14],[4.5,.25]]){p.push(x,bottomY(x,z)+.06,z);cols.push(shade,shade*.91,shade*.72);}
 }
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=i*5+j;idx.push(a,a+5,a+1,a+1,a+5,a+6);}
 const road=new THREE.BufferGeometry();road.setAttribute('position',new THREE.Float32BufferAttribute(p,3));road.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));road.setIndex(idx);road.computeVertexNormals();
 scene.add(new THREE.Mesh(road,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));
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
const caveMat = new THREE.MeshStandardMaterial({ color: 0x7a7468, roughness: 0.92, side: THREE.DoubleSide, vertexColors:true }); pbr(caveMat, 'limestone', [1, 1], { metalness: 0, tint: 0x8a8476 });
let cave = null;
function buildCave() {
  if(cave)return;const geo=buildCaveGeometry(low?1.8:1.4),p=geo.attributes.position,cols=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),strata=.5+.5*Math.sin(y*1.08+.32*Math.sin(x*.45+z*.24)),stain=.5+.5*Math.sin(x*.77+z*.31)*Math.cos(y*.62);const q=.62+.24*strata+.12*stain;cols.push(q,q*.98,q*.89);}geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));cave=new THREE.Mesh(geo,caveMat); cave.receiveShadow = true; cave.castShadow = true; scene.add(cave);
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
for (let i = 0; i < SNOW * 3; i++) snowPos[i] = rnd(-15, 15); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3).setUsage(THREE.DynamicDrawUsage));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xd8e0d0, size: 0.04, transparent: true, opacity: 0.6, depthWrite: false })); snow.frustumCulled = false; scene.add(snow);
const BUB = 240, bubGeo = new THREE.BufferGeometry(), bubPos = new Float32Array(BUB * 3).fill(9999), bubV = new Float32Array(BUB); bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3).setUsage(THREE.DynamicDrawUsage));
const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.75, depthWrite: false })); bubbles.frustumCulled = false; bubbles.visible = false; scene.add(bubbles); let bubI = 0;
const SILT = 400, siltGeo = new THREE.BufferGeometry(), siltPos = new Float32Array(SILT * 3).fill(9999), siltLife = new Float32Array(SILT); siltGeo.setAttribute('position', new THREE.BufferAttribute(siltPos, 3).setUsage(THREE.DynamicDrawUsage));
const siltCloud = new THREE.Points(siltGeo, new THREE.PointsMaterial({ color: 0x6a5a40, size: 0.9, transparent: true, opacity: 0.22, depthWrite: false })); siltCloud.frustumCulled = false; siltCloud.visible = false; scene.add(siltCloud); let siltI = 0;

/* ---------------- post-processing (bloom on the ciphers and the beam) ---------------- */
let composer = null;
if(high) import('./postfx.js').then((fx) => {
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
  clearInput(); document.querySelector('[data-k="KeyF"]')?.setAttribute('aria-pressed',String(st.light)); if(!phone)lockPointer();
}
$('dv-start').addEventListener('click', () => start(false));
$('dv-again').addEventListener('click', () => start(false));
$('dv-cp').addEventListener('click', () => start(true));

// Separate physical keyboard, captured control pointers and canvas gestures.
// Pointer cancellation, lost focus and hidden tabs all release held commands.
const touch={move:null,look:null,mx:0,my:0},keyboardKeys=new Set(),buttonKeys=new Map();
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyC','ControlLeft','ShiftLeft','ShiftRight']);
function sync(k){const on=keyboardKeys.has(k)||[...buttonKeys.values()].includes(k);if(on)keys.add(k);else keys.delete(k);document.querySelectorAll('.dv-touch [data-k="'+k+'"]').forEach(b=>{if(movement.has(k))b.setAttribute('aria-pressed',String(on));});}
function clearInput(){keyboardKeys.clear();buttonKeys.clear();keys.clear();touch.move=touch.look=null;touch.mx=touch.my=0;for(const k of movement)sync(k);}
function action(k){if(st.phase!=='dive')return;if(k==='KeyF'){st.light=!st.light;tone(st.light?880:440,.08,.08);const b=document.querySelector('[data-k="KeyF"]');b?.setAttribute('aria-pressed',String(st.light));}else if(k==='KeyE')interact();else if(k==='KeyH')document.body.classList.toggle('dv-help');}
function lockPointer(){try{const p=renderer.domElement.requestPointerLock?.();p?.catch(()=>{});}catch{/* pointer lock may be unavailable; touch remains independent */}}
addEventListener('keydown',e=>{if(st.phase!=='dive'||e.target.closest?.('input,textarea,select')||(e.code==='Space'&&e.target.closest?.('button,a,summary')))return;
 if(movement.has(e.code)){e.preventDefault();keyboardKeys.add(e.code);sync(e.code);}else if(['KeyF','KeyE','KeyH'].includes(e.code)){if(!e.repeat)action(e.code);}else if(e.code==='Escape')document.exitPointerLock?.();
});
addEventListener('keyup',e=>{keyboardKeys.delete(e.code);sync(e.code);});
addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
renderer.domElement.addEventListener('click',()=>{if(st.phase==='dive'&&!phone)lockPointer();});
addEventListener('mousemove',e=>{if(document.pointerLockElement!==renderer.domElement)return;st.yaw-=e.movementX*.0022;st.pitch=clamp(st.pitch-e.movementY*.0022,-1.45,1.45);});
const canvas=renderer.domElement;
canvas.addEventListener('touchstart',e=>{if(st.phase!=='dive')return;for(const t of e.changedTouches){if(t.clientX<innerWidth/2&&!touch.move)touch.move={id:t.identifier,x:t.clientX,y:t.clientY};else if(t.clientX>=innerWidth/2&&!touch.look)touch.look={id:t.identifier,x:t.clientX,y:t.clientY};}},{passive:true});
canvas.addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(touch.move&&t.identifier===touch.move.id){touch.mx=clamp((t.clientX-touch.move.x)/60,-1,1);touch.my=clamp((t.clientY-touch.move.y)/60,-1,1);}if(touch.look&&t.identifier===touch.look.id){st.yaw-=(t.clientX-touch.look.x)*.005;st.pitch=clamp(st.pitch-(t.clientY-touch.look.y)*.005,-1.45,1.45);touch.look.x=t.clientX;touch.look.y=t.clientY;}}},{passive:true});
function releaseGesture(e){for(const t of e.changedTouches){if(touch.move&&t.identifier===touch.move.id){touch.move=null;touch.mx=touch.my=0;}if(touch.look&&t.identifier===touch.look.id)touch.look=null;}}
canvas.addEventListener('touchend',releaseGesture);canvas.addEventListener('touchcancel',releaseGesture);
document.querySelectorAll('.dv-touch [data-k]').forEach(b=>{
 const k=b.dataset.k;
 if(k==='KeyF'||k==='KeyE'){b.addEventListener('click',()=>action(k));return;}
 b.addEventListener('pointerdown',e=>{if(st.phase!=='dive'||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();buttonKeys.set(e.pointerId,k);b.setPointerCapture(e.pointerId);sync(k);});
 const release=e=>{buttonKeys.delete(e.pointerId);sync(k);};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,release);
 b.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();keyboardKeys.add(k);sync(k);}});
 b.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();keyboardKeys.delete(k);sync(k);}});
});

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
    if (c.taken) continue; c.g.rotation.y+=motion.matches?0:dt*.8;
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
      m.biteT = 3; m.fleeT = 1.8; st.bites++; diver.gasL *= 0.85; shake = 1; $('dv-hurt').classList.remove('on'); void $('dv-hurt').offsetWidth; $('dv-hurt').classList.add('on'); clearTimeout(hurtT); hurtT=setTimeout(()=>$('dv-hurt').classList.remove('on'),1200); growl();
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
  if(st.phase!=='dive')return;clearInput();record.end(kind); st.phase = 'end'; document.exitPointerLock?.(); window.speechSynthesis?.cancel();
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
  $('dv-mini-depth').textContent=Math.round(depthFt)+' ft';$('dv-mini-gas').textContent=diver.bar+' bar';$('dv-mini-stop').textContent=stop>0?'STOP '+Math.round(stop*FT/10)*10+' ft':'NO DECO';$('dv-mini').classList.toggle('warning',depthFt<ceil*FT-3);$('dv-deco').classList.toggle('deco', stop > 0); $('dv-deco').classList.toggle('violate', depthFt < ceil * FT - 3);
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
let last = performance.now(), shake = 0, narcFx = 0, hurtT;
const tmpC = new THREE.Color();
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last=now;adapt(raw);record.frame(raw, dt);st.t+=dt;
  if (st.phase === 'dive') {
    swim(dt); caveEvents(dt); hud(dt);
    if (diver.bent && st.phase === 'dive') end('bent'); else if (diver.gasL <= 0 && pos.y < -1.5) end('gas');
  } else if (st.phase === 'title') { st.yaw+=motion.matches?0:dt*.05;pos.set(BOAT.x-20+(motion.matches?0:Math.sin(st.t*.1)*6),-6,BOAT.z-30); st.pitch = -0.15; }
  // camera
  narcFx = diver.narcosis();
  camera.position.copy(pos); if (shake > 0) { shake = Math.max(0, shake - dt); const dx=rnd(-.08,.08),dy=rnd(-.08,.08);if(!motion.matches){camera.position.x+=dx*shake;camera.position.y+=dy*shake;} }
  camera.rotation.set(st.pitch+(motion.matches?0:Math.sin(st.t*.9)*.01*narcFx),st.yaw,motion.matches?0:Math.sin(st.t*.6)*.04*narcFx, 'YXZ');
  // light and water colour by depth: green near the top, black down deep, nothing in the cave but your lamp
  const depth = Math.max(0, -camera.position.y), under = camera.position.y < 0, caveIn = inCave([camera.position.x, camera.position.y, camera.position.z]);
  const sunK=caveIn?0:Math.exp(-depth/22);if(high)scene.environmentIntensity=under?(caveIn?0:.32*sunK):.62;sun.castShadow=!low&&!caveIn&&depth<32;
  if (under) {
    tmpC.copy(GREEN).lerp(DEEP,clamp(depth/75,0,1));scene.fog.color.copy(tmpC);scene.background=tmpC;scene.fog.density=caveIn?.062:.019+clamp(depth/380,0,.020);
    hemi.intensity=(caveIn?.085:.18)+.8*sunK;sun.intensity=2.6*sunK;renderer.toneMappingExposure=1.06+(1-sunK)*.28;
    if (audio.lp) audio.lp.frequency.value = 900;
  } else { scene.fog.color.set(0xb8cfe0); scene.background = SKY; scene.fog.density = 0.0012; hemi.intensity = 0.9; sun.intensity = 2.6; renderer.toneMappingExposure = 1.0; if (audio.lp) audio.lp.frequency.value = 9000; }
  surfU.uUnder.value = under ? 1 : 0; surfU.uTime.value=motion.matches?0:st.t;causticU.uTime.value=motion.matches?0:st.t; causticU.uSurf.value = sunK;
  lamp.intensity=st.light&&under?(caveIn?92:104):0;fill.intensity=st.light&&under?(caveIn?4:2.5):0;beam.visible=st.light&&under;beam.material.uniforms.uOpacity.value=caveIn?.024:.035;
  sun.position.set(camera.position.x + 80, 300, camera.position.z + 140); sun.target.position.set(camera.position.x, camera.position.y - 20, camera.position.z);
  rays.position.set(camera.position.x, 0, camera.position.z); rays.visible = under && depth < 40 && !caveIn; shaftMat.uniforms.uOpacity.value=.022*Math.exp(-depth/16);
  skyDome.position.copy(camera.position); skyDome.visible = !under; ridgeGroup.visible=!under||depth<1;
  // The pools move in world space, so a static geometry sphere is not a valid
  // culling bound (initially the inactive slots are far away). Keep their small
  // fixed capacities, draw only live pools, and skip unchanged buffer uploads.
  snow.visible = under;
  if (under) {
    let snowDirty = false;
    for (let i = 0; i < SNOW; i++) {
      const k = i * 3, oldY = snowPos[k + 1];
      if (!motion.matches) snowPos[k + 1] -= dt * .02;
      snowDirty ||= oldY !== snowPos[k + 1];
      for (let a = 0; a < 3; a++) {
        const c = camera.position.getComponent(a), x = snowPos[k + a];
        // Wrap multiple cells in one step after restart/checkpoint or a long move.
        if (x < c - 15 || x > c + 15) {
          snowPos[k + a] = c + (((x - c + 15) % 30 + 30) % 30 - 15);
          snowDirty = true;
        }
      }
    }
    if (snowDirty) snowGeo.attributes.position.needsUpdate = true;
  }
  let bubblesDirty = false, bubblesActive = false;
  for (let i = 0; i < BUB; i++) {
    const k = i * 3; if (bubPos[k] > 9000) continue;
    bubblesDirty = true;
    bubPos[k + 1] += bubV[i] * dt; bubPos[k] += Math.sin(st.t * 3 + i) * dt * 0.1;
    const top = inCave([bubPos[k], bubPos[k + 1], bubPos[k + 2]]) && caveSDF([bubPos[k], bubPos[k + 1] + 0.2, bubPos[k + 2]]) > 0;
    if (bubPos[k + 1] > 0 || top) bubPos[k] = 9999; else bubblesActive = true;
  }
  bubbles.visible = bubblesActive;
  if (bubblesDirty) bubGeo.attributes.position.needsUpdate = true;
  let siltDirty = false, siltActive = false;
  for (let i = 0; i < SILT; i++) {
    if (siltLife[i] <= 0) continue;
    siltDirty = true;
    siltLife[i] -= dt; siltPos[i * 3 + 1] += dt * 0.05;
    if (siltLife[i] <= 0) siltPos[i * 3] = 9999; else siltActive = true;
  }
  siltCloud.visible = siltActive;
  if (siltDirty) siltGeo.attributes.position.needsUpdate = true;
  life.update(dt, pos);
  for (const c of chests) if (!c.taken) c.gold.material.emissiveIntensity = 0.6+(motion.matches?0:Math.sin(st.t*2+c.i)*.25);
  $('dv-narc').style.opacity = String(narcFx * 0.55);
  if (composer && under) composer.render(); else renderer.render(scene, camera);
}
resize(); requestAnimationFrame(loop);
const best = loadSave().dive; if (best) $('dv-best').textContent = `Your best: ${best.wins ? `${best.wins} escape${best.wins > 1 ? 's' : ''} · ` : ''}deepest ${best.deepest} ft · ${best.ciphers || 0}/8 ciphers`;
window.OzarkDive = { st, pos, vel, get diver() { return diver; }, start, end, keys, life, monsters, chests, ciphers, scene, camera, renderer, swim, caveEvents, collide, buildCave, simulate(sec) { for (let i = 0; i < sec * 30 && st.phase === 'dive'; i++) { st.t += 1 / 30; swim(1 / 30); caveEvents(1 / 30); } } };
