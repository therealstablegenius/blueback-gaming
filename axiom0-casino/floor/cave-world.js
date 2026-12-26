import * as THREE from './three.module.js';

/**
 * CAVE WORLD: one continuous procedural cave, about 900 m long. Deep and wide, narrowing to squeezes, opening into huge gothic cathedrals,
 * with deep pools and a river that flows the whole way. Built from a winding path and a radius profile, so every chamber is a real
 * connected space you can fly or walk through.  createCathedralCave(scene, {seed}) -> { group, update, teleport, sampleAt, constrain, info }
 */
const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function makeNoise(seed) {
  const r = mulberry(seed), P = new Uint8Array(512), perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  const h = (x, y, z) => P[P[P[x & 255] + (y & 255)] + (z & 255)] / 255;
  const n3 = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    return lerp(lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w); };
  return (x, y, z) => n3(x, y, z) * 0.55 + n3(x * 2.1, y * 2.1, z * 2.1) * 0.28 + n3(x * 4.3, y * 4.3, z * 4.3) * 0.17;
}

/** Original periodic mineral artwork (no external assets). Color is sRGB;
 * packed grayscale height and roughness are linear data. The tile repeats
 * in physical cave UVs, not once per room. Stable seed and periodic lattice
 * make mipmapped samples coherent across tile edges. */
function stoneMaps(seed, size) {
  const hash = (x,y) => { let n = Math.imul(x + seed, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  function n(u,v,w,h=w) {
    const x=u*w,y=v*h, ix=Math.floor(x),iy=Math.floor(y), fx=x-ix,fy=y-iy;
    const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy),wrap=(i,m)=>(i%m+m)%m;
    const H=(i,j)=>hash(wrap(i,w),wrap(j,h)+w*17+h*23);
    return lerp(lerp(H(ix,iy),H(ix+1,iy),a),lerp(H(ix,iy+1),H(ix+1,iy+1),a),b);
  }
  const color = new Uint8Array(size*size*4), detail = new Uint8Array(color.length);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size, macro=n(u,v,5), medium=n(u,v,17), fine=n(u,v,64), grain=n(u,v,128);
    const warp=n(u,v,6,5), strata=n(u+.045*Math.sin(v*6.283),v+.045*(warp-.5),7,29);
    const fissure=sstep(.79,.94,n(u+.035*(medium-.5),v+.035*(macro-.5),23,26)), pits=sstep(.66,.92,n(u,v,47));
    const mineral=sstep(.30,.80,macro*.65+medium*.35);
    const height=.5+(macro-.5)*.18+(medium-.5)*.24+(fine-.5)*.28+(grain-.5)*.10+(strata-.5)*.13-fissure*.15-pits*.11;
    const base=116+macro*22+medium*23+(strata-.5)*18+(fine-.5)*29+(grain-.5)*18-fissure*26-pits*16+mineral*10;
    const k=(y*size+x)*4, byte=v=>Math.round(Math.max(0,Math.min(255,v)));
    color[k]=byte(base*1.04+5*mineral);color[k+1]=byte(base*.98);color[k+2]=byte(base*.88+7*(1-mineral));color[k+3]=255;
    detail[k]=byte(height*255);detail[k+1]=byte(190+48*medium-65*mineral);detail[k+2]=detail[k];detail[k+3]=255;
  }
  function tex(data, srgb) {const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t;}
  return {map:tex(color,true), detail:tex(detail,false)};
}

/** Partition the already smoothed mesh into longitudinal sections; each
 * section retains the original edge vertices/normals. No cracks, collision
 * changes or per-frame geometry allocations. */
function stripChunk(geo, first, last, sides, material) {
  const row=sides+1, g=new THREE.BufferGeometry(), ids=[];
  for(const [name,attr] of Object.entries(geo.attributes)){
    const start=first*row*attr.itemSize,end=(last+1)*row*attr.itemSize;
    g.setAttribute(name,new THREE.BufferAttribute(attr.array.slice(start,end),attr.itemSize));
  }
  for(let i=0;i<last-first;i++)for(let j=0;j<sides;j++){const a=i*row+j,b=a+row;ids.push(a,b,a+1,b,b+1,a+1);}
  g.setIndex(ids);g.computeBoundingSphere();return new THREE.Mesh(g,material);
}

function mineralSpire(sides) {
  // Original tapered calcite shape: rounded roots, drips and annular ridges.
  const positions=[],ids=[],sections=[[-.5,.95],[-.38,1],[-.15,.72],[.06,.49],[.24,.34],[.42,.13],[.5,.035]];
  for(let i=0;i<sections.length;i++)for(let j=0;j<=sides;j++){
    const th=j/sides*Math.PI*2,[y,r]=sections[i],v=r*(1+.11*Math.cos(th*3+i*.85)+.06*Math.sin(th*5-i*.7));
    positions.push(Math.cos(th)*v+.04*Math.sin(i*.8),y,Math.sin(th)*v);
  }
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;ids.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(ids);g.computeVertexNormals();return g;
}

/** Radius profile keyframes along the path (t 0..1): half-width rx, half-height ry, pool depth. */
export const SECTIONS = [
  { t: 0.00, rx: 5, ry: 4, pool: 0, name: 'ENTRY PASSAGE' }, { t: 0.06, rx: 5, ry: 4, pool: 0 },
  { t: 0.09, rx: 1.7, ry: 1.3, pool: 0, name: 'THE FIRST SQUEEZE' }, { t: 0.12, rx: 6, ry: 5, pool: 0 },
  { t: 0.17, rx: 28, ry: 36, pool: 7, name: 'CATHEDRAL OF THE FIRST RIVER' }, { t: 0.29, rx: 30, ry: 38, pool: 7 },
  { t: 0.33, rx: 3, ry: 3, pool: 0, name: 'THE NARROWS' }, { t: 0.36, rx: 14, ry: 3.4, pool: 0, name: 'THE LOW GALLERY' }, { t: 0.41, rx: 14, ry: 3.4, pool: 2 },
  { t: 0.44, rx: 2, ry: 1.5, pool: 0, name: 'THE SECOND SQUEEZE' }, { t: 0.48, rx: 38, ry: 50, pool: 14, name: 'CATHEDRAL OF THE DEEP LAKE' }, { t: 0.63, rx: 40, ry: 52, pool: 14 },
  { t: 0.68, rx: 3.5, ry: 3.2, pool: 0, name: 'THE STREAM TUNNEL' }, { t: 0.73, rx: 6, ry: 4.5, pool: 9, name: 'THE SUMP GALLERY' }, { t: 0.77, rx: 6, ry: 4.5, pool: 9 },
  { t: 0.80, rx: 34, ry: 56, pool: 10, name: 'THE GREAT CATHEDRAL' }, { t: 0.92, rx: 34, ry: 56, pool: 10 }, { t: 0.96, rx: 4.5, ry: 4, pool: 0, name: 'THE WAY OUT' }, { t: 1.00, rx: 4.5, ry: 4, pool: 0 },
];
function profile(t) {
  let i = 0; while (i < SECTIONS.length - 2 && t > SECTIONS[i + 1].t) i++; const a = SECTIONS[i], b = SECTIONS[i + 1], k = sstep(a.t, b.t, t);
  return { rx: lerp(a.rx, b.rx, k), ry: lerp(a.ry, b.ry, k), pool: lerp(a.pool, b.pool, k) };
}
export function sectionName(t) { let n = SECTIONS[0].name; for (const s of SECTIONS) if (s.name && s.t <= t + 0.002) n = s.name; return n; }

export function createCathedralCave(scene, opts = {}) {
  const seed = opts.seed ?? 7, rnd = mulberry(seed + 1), noise = makeNoise(seed), low = opts.low === true, quiet = opts.reducedMotion === true;
  const group = new THREE.Group(), RINGS = opts.rings ?? 700, SIDES = opts.sides ?? 72, LEN = 900;
  // ---- the winding path: a long gentle S that sinks as it goes
  const ctrl = []; for (let i = 0; i <= 12; i++) { const u = i / 12; ctrl.push(new THREE.Vector3(Math.sin(u * Math.PI * 2.1) * 110 * Math.sin(u * Math.PI), -u * 70 - Math.sin(u * 9) * 4, -u * LEN)); }
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  const up = new THREE.Vector3(0, 1, 0), S = [];
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS, p = curve.getPointAt(t), T = curve.getTangentAt(t).normalize(), N = new THREE.Vector3().crossVectors(T, up).normalize(), B = new THREE.Vector3().crossVectors(N, T).normalize();
    S.push({ t, p, T, N, B, ...profile(t) });
  }
  // ---- the rock: a ring of vertices per sample, ellipse with a flat floor, pointed gothic arch, pool basins and noise
  const pos = new Float32Array((RINGS + 1) * (SIDES + 1) * 3), col = new Float32Array(pos.length), uv = new Float32Array((RINGS+1)*(SIDES+1)*2), idx = [], ring = [];
  const floorLocal = (s) => -0.5 * s.ry, pathLength=curve.getLength();
  for (let i = 0; i <= RINGS; i++) {
    const s = S[i], rowV = [];
    const repeats=Math.max(2,Math.round(2*Math.PI*Math.sqrt((s.rx*s.rx+s.ry*s.ry)*.5)/5.4));
    for (let j = 0; j <= SIDES; j++) {
      const th = (j / SIDES) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
      let x = s.rx * c, y = sn >= 0 ? s.ry * Math.pow(sn, s.ry > 20 ? 1.35 : 1) : s.ry * sn, onFloor = false;
      if (y < floorLocal(s)) { y = floorLocal(s); onFloor = true; }
      const wp = s.p.clone().addScaledVector(s.N, x).addScaledVector(s.B, y), amp = (onFloor ? 0.06 : 0.16) * Math.min(s.rx, s.ry) + 0.25;
      const nv = noise(wp.x * 0.045, wp.y * 0.045, wp.z * 0.045) - 0.5, nv2 = noise(wp.x * 0.2, wp.y * 0.2, wp.z * 0.2) - 0.5, wob = nv * 2 * amp + nv2 * amp * 0.45 + (onFloor?0:(noise(wp.x*.32,wp.y*.32,wp.z*.32)-.5)*Math.min(.36,Math.min(s.rx,s.ry)*.065));
      const rr = Math.hypot(x, y) || 1; x += (x / rr) * wob; y += (y / rr) * wob;
      if (onFloor) {
        const hw = 0.87 * s.rx, bx = Math.min(1, Math.abs(x) / hw), bowl = Math.max(0, 1 - bx * bx);
        const channel = 0.7 * Math.exp(-(x * x) / (2 * 1.6 * 1.6)); y -= Math.max(s.pool * bowl, channel * (s.pool < 1 ? 1 : 0.3));
        y += (noise(wp.x * 0.3, 0, wp.z * 0.3) - 0.5) * 0.25;
      }
      const w = s.p.clone().addScaledVector(s.N, x).addScaledVector(s.B, y), k = (i * (SIDES + 1) + j) * 3; pos[k] = w.x; pos[k + 1] = w.y; pos[k + 2] = w.z;
      const band = noise(w.x * .03, w.y * .22, w.z * .03), tone = .45 + band*.86, wet = y < floorLocal(s) + .8 ? .74 : 1;
      col[k] = tone * wet; col[k + 1] = tone * wet; col[k + 2] = tone * .95 * wet;
      const ui=(i*(SIDES+1)+j)*2;uv[ui]=j/SIDES*repeats;uv[ui+1]=i/RINGS*pathLength/5.4;rowV.push(w);
    }
    ring.push(rowV);
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(idx); geo.computeVertexNormals();
  // Smooth the duplicated angular seam without changing the coordinates.
  const normals=geo.attributes.normal, aN=new THREE.Vector3(),bN=new THREE.Vector3();
  for(let i=0;i<=RINGS;i++){const a=i*(SIDES+1),b=a+SIDES;aN.fromBufferAttribute(normals,a).add(bN.fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,aN.x,aN.y,aN.z);normals.setXYZ(b,aN.x,aN.y,aN.z);}
  const maps=stoneMaps(seed,low?256:512), rockMat = new THREE.MeshStandardMaterial({ vertexColors:true, map:maps.map,bumpMap:maps.detail,bumpScale:.11,roughnessMap:maps.detail,roughness:1,metalness:0,side:THREE.DoubleSide });
  const chunkSize=28;
  for(let i=0;i<RINGS;i+=chunkSize)group.add(stripChunk(geo,i,Math.min(RINGS,i+chunkSize),SIDES,rockMat));
  geo.dispose();
  // ---- stalactites and stalagmites (instanced), grown on the real wall points
  const coneG=mineralSpire(low?7:11), spireMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.72,metalness:0}), N_ST=520;
  const mm=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),pv=new THREE.Vector3(),colors=new THREE.Color(),runs=new Map();
  for(let n=0;n<N_ST;n++){
    const i=3+Math.floor(rnd()*(RINGS-6)),s=S[i],big=Math.min(s.rx,s.ry)>8,down=rnd()<.62||s.pool>3,j=down?Math.floor((.08+rnd()*.38)*SIDES):Math.floor((.55+rnd()*.12)*SIDES);
    const w=ring[i][j],len=(big?3+rnd()*11:.4+rnd()*1.4)*(down?1:.7),rad=len*(.10+rnd()*.10);
    q.setFromUnitVectors(up,new THREE.Vector3(0,down?-1:1,0));sc.set(rad,len,rad);pv.copy(w).y+=down?-len*.46:len*.46;
    mm.compose(pv,q,sc);const key=Math.floor(i/chunkSize);if(!runs.has(key))runs.set(key,[]);runs.get(key).push([mm.clone(),colors.setHSL(.085+rnd()*.025,.11+rnd()*.13,.16+rnd()*.13).clone()]);
  }
  for(const items of runs.values()){
    const mesh=new THREE.InstancedMesh(coneG,spireMat,items.length);items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});mesh.computeBoundingSphere();group.add(mesh);
  }
  // ---- the river: a ribbon down the whole cave, narrow stream in tunnels, wide still-looking pools in the cathedrals
  const wPos = [], wUV = [], wIdx = [], WS = 2; let dist = 0;
  for (let i = 0; i <= RINGS; i++) {
    const s = S[i]; if (i) dist += S[i].p.distanceTo(S[i - 1].p);
    const poolK = sstep(0.8, 2.5, s.pool), halfW = lerp(1.35, 0.86 * s.rx, poolK), level = floorLocal(s) - 0.35, c = s.p.clone().addScaledVector(s.B, level);
    for (let k = 0; k < WS; k++) { const side = k ? 1 : -1, w = c.clone().addScaledVector(s.N, side * halfW); wPos.push(w.x, w.y, w.z); wUV.push(k, dist / 18); }
    s.water = { halfW, level, pool: poolK };
  }
  for (let i = 0; i < RINGS; i++) { const a = i * 2; wIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const wGeo = new THREE.BufferGeometry(); wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3)); wGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUV, 2)); wGeo.setIndex(wIdx); wGeo.computeVertexNormals();
  const waterMat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float time;
      void main(){
        vec2 p=vW.xz;
        float dd=distance(cameraPosition,vW), damp=1.-smoothstep(9.,49.,dd);
        float warp=sin(dot(p,vec2(.19,-.26))+time*.24)*.83+sin(dot(p,vec2(.11,.39))-time*.22)*.6;
        float a=sin(dot(p,vec2(2.7,.67))+warp-time*1.8), b=sin(dot(p,vec2(-1.13,4.1))+warp*1.7-time*2.1), c=sin(dot(p,vec2(.52,.24))+time*.9);
        vec3 N=normalize(vec3((a*.044+b*.025)*damp+c*.019,1.,(a*.022-b*.048)*damp+c*.016));
        vec3 V=normalize(cameraPosition-vW);
        float fres=.02+.98*pow(1.-clamp(abs(dot(N,V)),0.,1.),5.);
        float lampGlint=pow(max(dot(reflect(-V,N),V),0.),42.)*.7/(1.+distance(cameraPosition,vW)*.08);
        float wave=.5+(.1*a+.06*b)*damp+.14*c;
        vec3 deep=mix(vec3(.009,.022,.021),vec3(.017,.044,.041),wave);
        vec3 sheen=vec3(.045,.092,.088)*(.82+.36*wave);
        vec3 col=mix(deep,sheen,fres)+vec3(.9,.83,.65)*lampGlint;
        float edge=smoothstep(0.,.035,vUv.x)*smoothstep(0.,.035,1.-vUv.x);
        float haze=1.-exp(-.00001764*pow(distance(cameraPosition,vW),2.));
        gl_FragColor=vec4(mix(col,vec3(.003,.005,.007),haze),(.87+.13*fres)*edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const water = new THREE.Mesh(wGeo, waterMat); group.add(water);
  // Fixed light budget: nearest reachable authored sources, with range
  // falloff. Unselected distant lights do not inflate every fragment shader.
  const crystalMat=new THREE.MeshStandardMaterial({color:0x72b7ad,emissive:0x237f73,emissiveIntensity:.65,roughness:.34,metalness:0});
  const lightSources=[],spotSources=[],crystalGeo=new THREE.CylinderGeometry(.045,.48,1,5,1);
  // Ground the original luminous fantasy crystals on the rendered rock, not
  // the nominal floor (which can be several metres above a carved pool).
  // Prefer the nearest dry bank on the same side; submerged growth is a
  // fallback in narrow, flooded passages. No collision or water changes.
  const rockChunks=group.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&m.material===rockMat);
  for(const m of rockChunks)m.geometry.computeBoundingBox();
  group.updateMatrixWorld(true);
  const rootRay=new THREE.Raycaster(), rootOrigin=new THREE.Vector3(), rootDown=new THREE.Vector3(0,-1,0);
  const root=new THREE.Vector3(), baseOffset=new THREE.Vector3(), lightCenter=new THREE.Vector3();
  const support=(x,z,s,near)=>{
    rootRay.set(rootOrigin.set(x,s.p.y,z),rootDown);
    const rock=rootRay.intersectObjects(near,false)[0];
    if(!rock)return null;
    const waterHit=rootRay.intersectObject(water,false)[0];
    return {y:rock.point.y,dry:!waterHit||rock.point.y>=waterHit.point.y+.08};
  };
  for(const t of [.1,.2,.25,.37,.52,.58,.75,.84,.9]){
    const i=Math.floor(t*RINGS),s=S[i],side=rnd()<.5?-1:1,base=s.p.clone().addScaledVector(s.B,floorLocal(s)+.2).addScaledVector(s.N,side*s.rx*.55);
    const ci=Math.floor(i/chunkSize),near=rockChunks.slice(Math.max(0,ci-2),ci+3);
    const cluster=new THREE.InstancedMesh(crystalGeo,crystalMat,6),z=new THREE.Euler();
    lightCenter.set(0,0,0);
    for(let c=0;c<6;c++){
      pv.copy(base).add(new THREE.Vector3((rnd()-.5)*3,.9,(rnd()-.5)*3));
      z.set((rnd()-.5)*.7,rnd()*6.28,(rnd()-.5)*.7);q.setFromEuler(z);
      sc.set(.7+rnd()*.8,1.6+rnd()*2.4,.7+rnd()*.8);
      // Cylinder cap centre, including the authored lean and axial scale.
      baseOffset.set(0,-sc.y*.5,0).applyQuaternion(q);
      root.copy(pv).add(baseOffset);
      let found=support(root.x,root.z,s,near),dx=0,dz=0;
      if(!found?.dry){
        // Bounded same-bank sweep, keeping the longitudinal scatter.
        for(const f of [.64,.72,.80,.86,.90,.94]){
          const shift=(f-.55)*s.rx*side;
          const x=root.x+s.N.x*shift,zp=root.z+s.N.z*shift;
          const hit=support(x,zp,s,near);
          if(hit&&(!found||hit.dry)){found=hit;dx=x-root.x;dz=zp-root.z;if(hit.dry)break;}
        }
      }
      if(!found){
        // Very tight or custom-resolution passage: try its centreline.
        const hit=support(s.p.x,s.p.z,s,near);
        if(hit){found=hit;dx=s.p.x-root.x;dz=s.p.z-root.z;}
      }
      if(found){pv.x+=dx;pv.z+=dz;pv.y=found.y-.08-baseOffset.y;}
      lightCenter.add(pv);
      mm.compose(pv,q,sc);cluster.setMatrixAt(c,mm);
    }
    cluster.computeBoundingSphere();group.add(cluster);
    lightSources.push({p:lightCenter.multiplyScalar(1/6).clone().add(new THREE.Vector3(0,.8,0)),color:0x7ee0ce,intensity:155,range:Math.max(16,s.rx*1.4)});
  }
  for(const t of [.22,.55,.86]){
    const s=S[Math.floor(t*RINGS)],top=s.p.clone().addScaledVector(s.B,s.ry*.8);
    spotSources.push({p:top,target:s.p.clone().addScaledVector(s.B,floorLocal(s)*.35).addScaledVector(s.N,s.rx*.82).addScaledVector(s.T,12),range:s.ry*2.5,intensity:22000+s.ry*180});
    // restrained translucent shaft, explicitly not volumetric scattering
    const cone=new THREE.Mesh(new THREE.ConeGeometry(s.ry*.38,s.ry*1.25,24,1,true),new THREE.MeshBasicMaterial({color:0xaabfc2,transparent:true,opacity:.018,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));cone.position.copy(top).addScaledVector(s.B,-s.ry*.62);group.add(cone);
  }
  for(const t of [.22,.55,.86,.75]){
    const s=S[Math.floor(t*RINGS)];lightSources.push({p:s.p.clone().addScaledVector(s.B,floorLocal(s)+Math.min(9,s.ry*.24)).addScaledVector(s.N,-s.rx*.3),color:0x86c4cb,intensity:s.rx>15?1650:180,range:s.rx*1.8});
  }
  const slots=Array.from({length:low?2:3},()=>{const l=new THREE.PointLight(0xffffff,0,1,2);group.add(l);return l;});
  const spot=new THREE.SpotLight(0xd2e6ec,0,1,.48,.72,2);group.add(spot,spot.target);
  function prepareView(p){
    const ranked=lightSources.map(s=>({s,d:s.p.distanceToSquared(p)/(s.range*s.range)})).sort((a,b)=>a.d-b.d);
    for(let i=0;i<slots.length;i++){const l=slots[i],s=ranked[i]?.s;if(!s){l.intensity=0;continue;}l.position.copy(s.p);l.color.setHex(s.color);l.distance=s.range;l.intensity=s.intensity;}
    const best=spotSources.reduce((a,b)=>a.p.distanceToSquared(p)<b.p.distanceToSquared(p)?a:b);
    spot.position.copy(best.p);spot.target.position.copy(best.target);spot.distance=best.range;spot.intensity=best.intensity;
  }
  scene.add(group);
  // ---- helpers for the player
  const nearest = (p, from = -1) => { let lo = 0, hi = RINGS; if (from >= 0) { lo = Math.max(0, from - 25); hi = Math.min(RINGS, from + 25); } let best = lo, bd = 1e18; for (let i = lo; i <= hi; i++) { const d = S[i].p.distanceToSquared(p); if (d < bd) { bd = d; best = i; } } return best; };
  const info = (p, hint) => { const i = nearest(p, hint), s = S[i]; return { i, t: s.t, name: sectionName(s.t), rx: s.rx, ry: s.ry }; };
  /** Keep a point inside the cave volume; returns the corrected point and the ring index. */
  function constrain(p, hint = -1, margin = 0.9) {
    const i = nearest(p, hint), s = S[i], d = p.clone().sub(s.p), a = d.dot(s.N), b = d.dot(s.B), fl = floorLocal(s) - (s.pool > 1 ? s.pool : 0.5) - 0.4;
    const ex = (a / (s.rx * margin)) ** 2 + (b > 0 ? (b / (s.ry * margin)) ** 2 : (b / (s.ry * margin)) ** 2);
    let na = a, nb = Math.max(b, fl); if (ex > 1) { const k = 1 / Math.sqrt(ex); na = a * k; nb = Math.max(nb * k, fl); }
    const out = s.p.clone().addScaledVector(s.N, na).addScaledVector(s.B, nb).addScaledVector(s.T, d.dot(s.T)); return { p: out, i };
  }
  const floorAt = (p, i) => { const s = S[i], d = p.clone().sub(s.p), a = d.dot(s.N), hw = 0.87 * s.rx, bx = Math.min(1, Math.abs(a) / hw), bowl = Math.max(0, 1 - bx * bx), depth = Math.max(s.pool * bowl, 0); return s.p.clone().addScaledVector(s.B, floorLocal(s) - depth).dot(up); };
  const waterLevelAt = (i) => S[i].p.clone().addScaledVector(S[i].B, S[i].water.level).dot(up);
  function teleport(t) { const s = S[Math.min(RINGS, Math.floor(t * RINGS))]; return s.p.clone().addScaledVector(s.B, floorLocal(s) + 1.7 + (s.pool > 1 ? 4 : 0) + Math.min(s.ry, 60) * 0.12); }
  function update(dt) { if(!quiet)waterMat.uniforms.time.value += dt; }
  return { group, update, prepareView, teleport, constrain, floorAt, waterLevelAt, info, samples: S, curve, rings: RINGS, length: LEN, sections: SECTIONS };
}
