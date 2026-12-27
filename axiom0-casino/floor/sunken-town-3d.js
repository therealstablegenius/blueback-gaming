// The Sunken Town — REAL 3D dive mode (Howard, 2026-12-20: "make this into that").
// A first-person Three.js swim on the Sunken Town page: descend the line to the
// town at 390 ft, enter the cave behind the church, collect the 8 golden ciphers
// in the water — not on cards — and surface before your air does. The story mode
// stays on the same page; this module only wakes when the diver taps DIVE IN 3D,
// and three.module.js loads lazily at that moment. Fail-safe: any error leaves
// the story mode exactly as it was.
const $ = (id) => document.getElementById(id);
const FT = 3.25; // world units -> feet (town floor at y=-120 = 390 ft)

let running = false, loading = false, cleanup = null;

$('dive3dBtn')?.addEventListener('click', async () => {
  if (running || loading) return;
  loading = true;
  try {
    const THREE = await import('./three.module.js');
    startDive(THREE);
  } catch (e) {
    cleanup?.();
    const log = $('log'); if (log) log.textContent = 'The 3D dive could not start on this device — the story dive still works.';
  } finally { loading = false; }
});

function startDive(THREE) {
  const wrap = $('gl');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const quality = new URLSearchParams(location.search).get('quality');
  let high = quality === 'high' || (quality !== 'low' && !matchMedia('(pointer: coarse)').matches && innerWidth >= 1200);
  const controller = new AbortController(), { signal } = controller;
  const on = (target, event, fn, options = {}) => target.addEventListener(event, fn, { ...options, signal });
  const renderer = new THREE.WebGLRenderer({ antialias: quality === 'high', powerPreference: high ? 'high-performance' : 'default' });
  const scene = new THREE.Scene();
  const textures = new Set();
  let raf = 0, flashTimer = 0, badge = null;
  cleanup = () => {
    controller.abort(); cancelAnimationFrame(raf); clearTimeout(flashTimer);
    running = false; $('d3').style.display = 'none'; $('stage').inert = false;
    document.body.classList.remove('d3-active');
    $('d3banner').style.display = 'none'; $('d3banner').replaceChildren();
    $('d3flash')?.remove(); badge?.remove();
    const geometries = new Set(), materials = new Set();
    scene.traverse(o => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => materials.add(m));
      if (o.isInstancedMesh) o.dispose();
    });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
    textures.forEach(t => t.dispose());
    renderer.dispose(); renderer.domElement.remove(); cleanup = null;
    $('dive3dBtn').focus({ preventScroll: true });
  };
  running = true;
  $('d3').style.display = 'block'; $('stage').inert = true;
  document.body.classList.add('d3-active');
  wrap.appendChild(renderer.domElement);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const gl = renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
  const software = debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  if(software&&quality!=='high')high=false;
  const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 160);
  function resize() {
    const w = Math.max(1, wrap.clientWidth), h = Math.max(1, wrap.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, software ? (high ? .85 : h<=360 ? .55 : .65) : high ? 1.5 : 1.15, Math.sqrt((high ? 2500000 : 1100000)/(w*h))));
    renderer.setSize(w, h); camera.aspect = w/h; camera.updateProjectionMatrix();
  }
  resize(); on(window, 'resize', resize);
  camera.position.set(0, -2, -14);
  scene.background = new THREE.Color(0x082e40);
  scene.fog = new THREE.FogExp2(0x082e40, 0.016);
  const wetColor = new THREE.Color(0x082e40), dryColor = new THREE.Color(0x100d0a), mudColor = new THREE.Color(0x34291c);
  const hemi = new THREE.HemisphereLight(0xa8d6de, 0x494235, 1.75); scene.add(hemi);
  const directional = new THREE.DirectionalLight(0x82bed2, 1.15); directional.position.set(-22, 38, -18); scene.add(directional);
  const headlamp = new THREE.SpotLight(0xffe5bc, 175, 80, 0.67, 0.65, 2);
  camera.add(headlamp); headlamp.position.set(0, 0, 0.2);
  headlamp.target.position.set(0, 0, -6); camera.add(headlamp.target);
  if(high){const fill = new THREE.PointLight(0xc7e6f6, 12, 13, 2); camera.add(fill);}
  scene.add(camera);

  // Original deterministic surface art; no external assets, no effect on gameplay RNG.
  let seed = 0x5f31bc7;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  // High uses metal/rough PBR; low uses a cheaper per-pixel diffuse/specular approximation.
  const M=(c,o={})=>{
    if(high)return new THREE.MeshStandardMaterial({color:c,roughness:.85,...o});
    const {roughness=.85,metalness=0,bumpScale,bumpMap,...rest}=o;
    return new THREE.MeshPhongMaterial({color:c,shininess:Math.max(3,Math.pow(1-roughness,2)*90),specular:new THREE.Color().setScalar(.025+metalness*.21),...rest});
  };
  function surface(kind, base, roughness = .9) {
    const size = high ? 512 : 256;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
    const bump = document.createElement('canvas'); bump.width = bump.height = size;
    const c = canvas.getContext('2d'), b = bump.getContext('2d');
    c.fillStyle = base; c.fillRect(0,0,size,size); b.fillStyle = '#999'; b.fillRect(0,0,size,size);
    if (kind === 'brick' || kind === 'stone' || kind === 'roof') {
      const rows = kind === 'brick' ? 12 : kind === 'roof' ? 10 : 5, cols = kind === 'brick' ? 6 : 4;
      const w = size/cols, h = size/rows;
      c.fillStyle='#524c43'; c.fillRect(0,0,size,size); b.fillStyle='#444'; b.fillRect(0,0,size,size);
      for(let j=0;j<rows;j++)for(let i=-1;i<=cols;i++){
        const x=i*w+(j%2)*w*.5, y=j*h, v=Math.floor(rand()*35);
        c.fillStyle = base; c.fillRect(x+1.5,y+1.5,w-3,h-3);
        c.fillStyle = 'rgba(0,0,0,' + v/150 + ')'; c.fillRect(x+1.5,y+1.5,w-3,h-3);
        c.fillStyle='rgba(255,255,255,.15)'; c.fillRect(x+2,y+2,w-4,1.5);
        b.fillStyle='rgb('+[150+v,150+v,150+v].join(',')+')'; b.fillRect(x+1.5,y+1.5,w-3,h-3);
      }
    } else if (kind === 'wood') {
      for(let i=0;i<8;i++){const x=i*size/8; c.fillStyle='#3b352b';c.fillRect(x,0,2,size);b.fillStyle='#444';b.fillRect(x,0,2,size);}
      for(let i=0;i<size*2;i++){c.globalAlpha=.08+rand()*.17;c.strokeStyle=rand()>.5?'#dad0b2':'#211b16';c.beginPath();const x=rand()*size,y=rand()*size;c.moveTo(x,y);c.lineTo(x+rand()*3-1.5,y+rand()*90);c.stroke();}c.globalAlpha=1;
    }
    const im=c.getImageData(0,0,size,size), bm=b.getImageData(0,0,size,size);
    for(let i=0;i<im.data.length;i+=4){
      const x=(i/4)%size,y=Math.floor(i/(4*size)), noise=(rand()-.5)*36+Math.sin(x*.075+y*.043)*10+Math.cos(x*.021-y*.1)*7;
      for(let k=0;k<3;k++){im.data[i+k]+=noise;bm.data[i+k]+=noise*1.1;}
    }
    c.putImageData(im,0,0); b.putImageData(bm,0,0);
    for(let i=0;i<35;i++){const x=rand()*size,y=rand()*size,r=3+rand()*30;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(35,49,28,.29)');g.addColorStop(1,'rgba(35,49,28,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
    const map=new THREE.CanvasTexture(canvas), bumpMap=new THREE.CanvasTexture(bump);
    map.colorSpace=THREE.SRGBColorSpace;
    for(const t of (high?[map,bumpMap]:[map])){t.wrapS=t.wrapT=THREE.RepeatWrapping;textures.add(t);t.anisotropy=high?Math.min(4,renderer.capabilities.getMaxAnisotropy()):1;}
    if(!high)bumpMap.dispose();
    return M(0xffffff,{map,bumpMap:high?bumpMap:null,bumpScale:kind==='stone'?.12:kind==='roof'?.05:.045,roughness});
  }
  const silt=surface('silt','#716652'), darkWood=surface('wood','#685747'), paleStone=surface('stone','#a8a394'), roofM=surface('roof','#766052'), brick=surface('brick','#936c5b'), rock=surface('limestone','#5e5b50');
  for(const mat of [paleStone,brick,darkWood,roofM]){mat.map.repeat.set(3,3);if(mat.bumpMap)mat.bumpMap.repeat.set(3,3);}
  const ground=surface('silt','#665f4c'); ground.map.repeat.set(64,64); if(ground.bumpMap)ground.bumpMap.repeat.set(64,64);
  const trim=M(0x8b806d), glass=M(0x273f42,{roughness:.28,metalness:.18}), iron=M(0x655e4e,{roughness:.66,metalness:.55}), opening=M(0x191c19);
  const batch = new Map(), dummy=new THREE.Object3D(), unitBox=new THREE.BoxGeometry(1,1,1), unitRock=new THREE.IcosahedronGeometry(1,1), debrisGeo=high?unitRock:new THREE.IcosahedronGeometry(1,0), unitBeam=new THREE.CylinderGeometry(.78,1,1,7);
  function part(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    if(!batch.has(mat))batch.set(mat,new Map());const byGeo=batch.get(mat);
    if(!byGeo.has(geo))byGeo.set(geo,[]);
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();byGeo.get(geo).push(dummy.matrix.clone());
  }
  const box = (w,h,d,mat,x,y,z,rx=0,ry=0,rz=0) => part(unitBox,mat,x,y,z,w,h,d,rx,ry,rz);
  function beam(a,b,r,mat) {
    const av=new THREE.Vector3(...a), bv=new THREE.Vector3(...b), dir=bv.clone().sub(av);
    dummy.position.copy(av.addScaledVector(dir,.5)); dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());dummy.scale.set(r,dir.length(),r);dummy.updateMatrix();
    if(!batch.has(mat))batch.set(mat,new Map());const m=batch.get(mat);if(!m.has(unitBeam))m.set(unitBeam,[]);m.get(unitBeam).push(dummy.matrix.clone());
  }
  function flush() {
    // Spatial bins let the frustum reject whole groups of town/rock details.
    for(const [mat,gs] of batch)for(const [geo,matrices] of gs){
      const cells=new Map();for(const matrix of matrices){
        const key=matrices.length<8?'small':Math.floor(matrix.elements[12]/40)+':'+Math.floor(matrix.elements[14]/40);
        if(!cells.has(key))cells.set(key,[]);cells.get(key).push(matrix);
      }
      for(const ms of cells.values()){
        const mesh=new THREE.InstancedMesh(geo,mat,ms.length);ms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();scene.add(mesh);
      }
    }batch.clear();
  }
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShaderMaterial({
    side:THREE.DoubleSide, transparent:true,depthWrite:false,uniforms:{time:{value:0},opacity:{value:1}},
    vertexShader:'varying vec2 v; void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'varying vec2 v; uniform float time; uniform float opacity; void main(){float a=sin(v.x*.31+sin(v.y*.18+time*.19)*2.0)+cos(v.y*.28-v.x*.09+sin(v.x*.13)*2.0+time*.14)+.5*sin(v.y*.71+v.x*.46); float r=smoothstep(.5,2.3,a);gl_FragColor=vec4(mix(vec3(.15,.33,.40),vec3(.40,.62,.70),r*.30),opacity);}'
  }));
  surf.rotation.x = Math.PI / 2; surf.position.y = 0.5; scene.add(surf);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 122, 8), M(0xd6b563,{emissive:0x85672e,emissiveIntensity:.45})); line.position.set(0,-60,0);scene.add(line);
  const buoy = new THREE.Mesh(new THREE.SphereGeometry(.9,16,12),M(0xd65731));buoy.scale.set(1,.8,1);buoy.position.set(0,1,0);scene.add(buoy);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600,600),ground);floor.rotation.x=-Math.PI/2;floor.position.y=-120;scene.add(floor);
  // Original local contact-occlusion decals: soft sediment darkening around
  // foundations only, not simulated global illumination or a cast shadow.
  // One bounded instanced draw and a 64x64 alpha texture at both quality tiers.
  const contacts=[];
  function contact(x,z,w,d,pad=2.4){contacts.push([x,z,w+pad,d+pad]);}
  function flushContacts(){
    const n=64,data=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=Math.max(0,Math.abs((x+.5)/n-.5)-.38),v=Math.max(0,Math.abs((y+.5)/n-.5)-.38);
      const edge=Math.min(1,Math.hypot(u,v)/.112),a=1-edge*edge*(3-2*edge),i=4*(y*n+x);
      data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*a);
    }
    const map=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
    map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;textures.add(map);
    const material=new THREE.MeshBasicMaterial({color:0x101918,map,opacity:.48,transparent:true,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material,contacts.length);
    mesh.name='town-contact-occlusion';
    contacts.forEach(([x,z,w,d],i)=>{
      dummy.position.set(x,-119.975,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(w,d,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.computeBoundingSphere();scene.add(mesh);
  }

  // Main street and raised stone footpaths.
  box(9,.12,95,silt,0,-119.96,34);
  box(.8,.25,92,paleStone,-5,-119.86,34);box(.8,.25,92,paleStone,5,-119.86,34);
  const gableShape=new THREE.Shape();gableShape.moveTo(-.5,0);gableShape.lineTo(.5,0);gableShape.lineTo(0,1);gableShape.closePath();
  const gableGeo=new THREE.ExtrudeGeometry(gableShape,{depth:1,bevelEnabled:false});gableGeo.translate(0,0,-.5);
  function roof(w,d,x,y,z,rise,mat) {
    const half=(w+.6)/2, angle=Math.atan2(rise,half),len=Math.hypot(half,rise);
    part(gableGeo,mat,x,y,z,w,rise,d);
    for(const side of [-1,1])box(len,.20,d+.7,roofM,x+side*half/2,y+rise/2,z,0,0,-side*angle);
    box(.22,.23,d+.8,trim,x,y+rise,z);
  }
  function windowAt(x,y,z,w,h,alongSide=false) {
    const a=alongSide?Math.PI/2:0;
    box(w+.25,h+.28,.16,trim,x,y,z,0,a);box(w,h,.18,opening,x,y,z,0,a);
    box(w-.17,h-.17,.2,glass,x,y,z,0,a);
    // Glazing bars and weathered sill.
    box(.10,h,.25,darkWood,x,y,z,0,a);box(w,.10,.25,darkWood,x,y,z,0,a);
    box(w+.36,.16,.39,trim,x,y-h*.5-.08,z,0,a);
  }
  function sign(label,x,y,z,w) {
    const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');
    ctx.fillStyle='#302e25';ctx.fillRect(0,0,256,64);ctx.strokeStyle='#aa9471';ctx.lineWidth=3;ctx.strokeRect(5,5,246,54);
    ctx.fillStyle='#c7b99b';ctx.font='bold 30px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,128,33,238);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;textures.add(map);
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,w/4),M(0xffffff,{map,side:THREE.DoubleSide}));mesh.rotation.y=Math.PI;mesh.position.set(x,y,z);scene.add(mesh);
  }
  function building(x,z,w,d,h,mat,name) {
    const y=-120+h/2, front=z-d/2-.10;
    contact(x,z,w+.25,d+.25);
    box(w,h,d,mat,x,y,z);box(w+.25,.33,d+.25,paleStone,x,-119.84,z);
    roof(w,d,x,-120+h,z,h*.38,mat);
    box(1.25,2.65,.24,trim,x,-118.55,front);box(.97,2.36,.32,darkWood,x,-118.57,front-.12);
    for(const side of [-1,1]) {
      windowAt(x+side*w*.29,-117.45,front,1.1,1.6);
      windowAt(x+side*(w*.5+.10),-117.4,z-d*.21,1.25,1.65,true);
      windowAt(x+side*(w*.5+.10),-117.4,z+d*.21,1.25,1.65,true);
      box(.27,h,.27,trim,x+side*w*.49,y,z-d*.49);
    }
    box(w+.25,.25,d+.24,trim,x,-120+h-.16,z);
    if(name)sign(name,x,-120+h-.8,front-.22,Math.min(w*.72,4.9));
    box(.8,1.8,.75,brick,x+w*.28,-120+h+1.2,z+d*.2);
  }
  // Sites are deliberately separated where the original generic houses overlapped landmarks.
  const sites=[[-14,28,10,8,6,paleStone,'BANK'],[15,45,10,8,5.5,brick,'SCHOOL'],[11,15,8,7,4.5,darkWood,'PRESS'],[-13,-6,9,9,5,darkWood,'DEPOT']];
  for(let i=0;i<6;i++)for(const side of [-1,1]){
    const x=side*13,z=2+i*11;
    if(sites.some(([sx,sz,w,d])=>Math.abs(sx-x)<(w+8)/2+.5&&Math.abs(sz-z)<(d+7)/2+.5))continue;
    building(x,z,8,7,4.8+i%3*.55,i%2?darkWood:brick);
  }
  for(const site of sites)building(...site);
  // Church nave, open belfry (the cipher remains in its original position).
  contact(0,72,11,17); contact(0,62.5,3.7,3.7,1.5);
  box(11,7,17,paleStone,0,-116.5,72);roof(11,17,0,-113,72,3.6,paleStone);
  for(const side of [-1,1]) {
    for(const z of [67,73,79]){windowAt(side*5.6,-115.8,z,1.45,3.1,true);box(.38,6.4,.75,trim,side*5.65,-116.8,z+2.6);}
    box(1.6,8.2,3.4,paleStone,side*1.0,-115.9,62.5);
    for(const z of [61.05,63.95])box(.42,4.2,.42,paleStone,side*1.45,-109.7,z);
  }
  box(2.8,.45,3.4,trim,0,-112.1,62.5);box(3.7,.6,3.7,trim,0,-107.2,62.5);
  const spire=new THREE.Mesh(new THREE.ConeGeometry(2.8,5,4),roofM);spire.rotation.y=Math.PI/4;spire.position.set(0,-104.5,62.5);scene.add(spire);
  const bell=new THREE.Mesh(new THREE.CylinderGeometry(.40,.74,.9,14),iron);bell.position.set(0,-108.35,62.5);scene.add(bell);
  box(1.7,3.6,.34,darkWood,0,-118.1,60.68);
  // Water tower with actual cross braces and hoops.
  for(const x of [-28,-22])for(const z of [52,58]){beam([x,-120,z],[x,-103,z],.19,iron);contact(x,z,.45,.45,.8);}
  for(const z of [52,58])for(const y of [-120,-111.5]){beam([-28,y,z],[-22,y+8.5,z],.13,iron);beam([-22,y,z],[-28,y+8.5,z],.13,iron);}
  for(const x of [-28,-22]){beam([x,-120,52],[x,-111.5,58],.12,iron);beam([x,-111.5,52],[x,-103,58],.12,iron);}
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(4.25,4.25,6,24),iron);tank.position.set(-25,-100,55);scene.add(tank);
  for(const y of [-102.7,-100,-97.3]){const ring=new THREE.Mesh(new THREE.TorusGeometry(4.28,.12,5,24),trim);ring.rotation.x=Math.PI/2;ring.position.set(-25,y,55);scene.add(ring);}
  const capTank=new THREE.Mesh(new THREE.ConeGeometry(4.5,1.5,24),iron);capTank.position.set(-25,-96.3,55);scene.add(capTank);
  // Rooted trunks and scattered sediment/rubble, rather than floating poles.
  for(let i=0;i<24;i++){
    const a=i/24*Math.PI*2,r=22+i*37%60,x=Math.cos(a)*r,z=Math.sin(a)*r-10;
    if(z>80||Math.abs(x)<19&&z>-15&&z<85)continue;
    const h=8+rand()*14,dx=rand()*2-1,dz=rand()*2-1;
    beam([x,-120,z],[x+dx,-120+h,z+dz],.42,darkWood);
    beam([x+dx*.65,-120+h*.65,z+dz*.65],[x+dx+2,-120+h*.83,z+dz-1],.17,darkWood);
    for(const k of [-1,1])beam([x,-119.3,z],[x+k*2,-119.9,z+rand()*2],.28,darkWood);
  }
  for(let i=0;i<(high?240:100);i++){
    const x=(rand()-.5)*130,z=rand()*135-22;if(Math.abs(x)<4.8||z>90&&Math.abs(x)<8)continue;
    const size=.13+rand()*.68;part(debrisGeo,silt,x,-119.92,z,size,size*.6,size*(.7+rand()),rand(),rand()*6,rand());
  }
  // Cave has a real visible gap. Rock strata and arch retain the original playable route.
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){const x=side*(9+i*6.2);part(unitRock,rock,x,-108.6-rand()*2,100+rand()*3,6.8,15,8,rand()*.12,rand(),rand()*.1);}
    for(let z=103;z<=129;z+=6){part(unitRock,rock,side*12.3,-109.5,z,5.2,12.6,5.6,.1,rand(),.14);}
    for(let z=96;z<=128;z+=6){part(unitRock,rock,side*5.5,-102.4,z,7.1,5.0,6.5,.1,rand(),.12);}
    for(let i=0;i<15;i++){part(unitRock,rock,side*(7.8+rand()*4),-118.9,94+rand()*35,.6+rand()*1.8,1+rand()*1.8,1+rand()*1.8,rand(),rand(),rand());}
  }
  for(let i=0;i<4;i++)part(unitRock,rock,(i-1.5)*5,-112,135,7,12,6,.2,rand(),.1);
  // Exact squeeze and altar dimensions/positions retained.
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(3.4,4,1.2,18),paleStone);altar.position.set(0,-119.4,120);scene.add(altar);
  const squeezeSlab = new THREE.Mesh(new THREE.BoxGeometry(13,1.4,6,10),rock);squeezeSlab.position.set(0,-114.4,107.5);scene.add(squeezeSlab);
  flush(); flushContacts();

  // The 8 golden ciphers — swim to them
  const cipherGeo = new THREE.TorusGeometry(0.85, 0.3, 10, 22);
  const spots = [
    ['the Bell', 0, -110.5, 62.5], ['the Vault', -14, -117, 24], ['the Press', 11, -117.5, 12],
    ['the School', 15, -117, 41], ['the Depot', -13, -117.5, -9], ['the Threshold', 0, -117.5, 99],
    ['the Salamander', 5.5, -116.5, 110], ['the Altar', 0, -117.6, 120],
  ];
  const ciphers = spots.map(([name, x, y, z]) => {
    const m = new THREE.Mesh(cipherGeo, new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25, emissive: 0x664d00, emissiveIntensity: 0.7 }));
    m.position.set(x, y, z); m.userData = { name, taken: false, baseY: y }; scene.add(m); return m;
  });
  // THE DRY CAVE: past z=102 the water ends. Monsters, the squeeze, the Golden Sauce.
  const sauce = new THREE.Group();
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.1, 10), new THREE.MeshStandardMaterial({ color: 0xffc21f, metalness: 0.6, roughness: 0.2, emissive: 0xa86e00, emissiveIntensity: 1.4 }));
  bottle.position.y = 0.55; sauce.add(bottle);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), bottle.material); cap.position.y = 1.25; sauce.add(cap);
  const sauceLight = new THREE.PointLight(0xffbf2e, 1.6, 14); sauceLight.position.y = 1.4; sauce.add(sauceLight);
  sauce.position.set(0, -120, 126); scene.add(sauce);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 1, 10), paleStone); pedestal.position.set(0, -119.5, 126); scene.add(pedestal);
  // Cave monsters: two hunters and the big one — the Oovermob.
  const ellipsoidGeo=new THREE.SphereGeometry(1,high?20:10,high?12:6);
  // Keep individual joint transforms but submit shared anatomical surfaces in a few instanced draws.
  const dynamic=new Map(), dynamicMeshes=[];
  function animatedPart(parent,geo,mat){
    const marker=new THREE.Object3D();parent.add(marker);
    if(!dynamic.has(mat))dynamic.set(mat,new Map());
    const byGeo=dynamic.get(mat);if(!byGeo.has(geo))byGeo.set(geo,[]);
    byGeo.get(geo).push(marker);return marker;
  }
  function finalizeAnimated(){
    for(const [mat,geos] of dynamic)for(const [geo,markers] of geos){
      const mesh=new THREE.InstancedMesh(geo,mat,markers.length);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);dynamicMeshes.push({mesh,markers});
    }
  }
  const animFrustum=new THREE.Frustum(), animProjection=new THREE.Matrix4(), animSphere=new THREE.Sphere(), animScale=new THREE.Vector3();
  function updateAnimated(){
    scene.updateMatrixWorld(true);
    animProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    animFrustum.setFromProjectionMatrix(animProjection);
    for(const {mesh,markers} of dynamicMeshes){
      let count=0;
      for(const marker of markers){
        animSphere.center.setFromMatrixPosition(marker.matrixWorld);
        animScale.setFromMatrixScale(marker.matrixWorld);animSphere.radius=Math.max(animScale.x,animScale.y,animScale.z)*1.5;
        if(animSphere.center.distanceToSquared(camera.position)> (S.dry?45:85)**2||!animFrustum.intersectsSphere(animSphere))continue;
        mesh.setMatrixAt(count++,marker.matrixWorld);
      }
      mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
    }
  }
  function ell(parent,mat,x,y,z,sx,sy,sz) {
    const m=animatedPart(parent,ellipsoidGeo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);return m;
  }
  function makeMonster(scale, tint) {
    // Original stylised quadruped: independent articulated limbs, long tapering muzzle.
    const g=new THREE.Group();g.scale.setScalar(scale);
    const skin=M(tint,{map:rock.map,bumpMap:high?rock.bumpMap:null,bumpScale:.035,roughness:.92}), under=M(0x4e4035),
      claw=M(0xb1aa94), eye=new THREE.MeshBasicMaterial({color:0xc77643});
    ell(g,skin,-.15,1.04,0,1.04,.48,.48);
    ell(g,skin,.62,1.30,0,.57,.54,.46);
    ell(g,skin,1.06,1.28,0,.42,.30,.32);
    ell(g,under,1.42,1.14,0,.43,.17,.26);
    ell(g,skin,1.44,1.36,0,.42,.20,.27);
    ell(g,opening,1.72,1.36,0,.12,.10,.20);
    const legs=[];
    for(const side of [-1,1]){
      ell(g,eye,1.19,1.46,side*.30,.065,.065,.045);
      const ear=ell(g,skin,.78,1.74,side*.29,.16,.26,.12);ear.rotation.z=.29;
      for(const x of [-.75,.55]){
        const upper=new THREE.Group();upper.position.set(x,1.05,side*.34);g.add(upper);
        ell(upper,skin,0,-.26,0,.19,.37,.16);
        const lower=new THREE.Group();lower.position.y=-.5;upper.add(lower);
        ell(lower,under,0,-.24,0,.105,.28,.12);ell(lower,skin,.12,-.48,0,.24,.09,.15);
        for(let j=-1;j<=1;j++)ell(lower,claw,.29,-.48,j*.078,.073,.04,.032);
        legs.push({upper,lower,phase:(x>0?0:Math.PI)+(side>0?Math.PI:0)});
      }
    }
    const tail=new THREE.Group();tail.position.set(-.98,1.1,0);g.add(tail);const tailMesh=ell(tail,skin,-.45,.17,0,.6,.15,.14);tailMesh.rotation.z=-.33;
    g.userData={legs,tail};scene.add(g);return g;
  }
  const monsters = [
    { m: makeMonster(1, 0x241d18), speed: 4.4, bite: 12, big: false, x: -6, z: 117 },
    { m: makeMonster(1, 0x2b2118), speed: 4.1, bite: 12, big: false, x: 6.5, z: 121 },
    { m: makeMonster(1.8, 0x191210), speed: 3.7, bite: 18, big: true, x: 0, z: 124 },
  ];
  for (const mo of monsters) { mo.m.position.set(mo.x, -120, mo.z); mo.cool = 0; }

  // Spare tank at the depot (+25% air)
  const spare = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.1, 4, 8), M(0xc0c6cc, { metalness: 0.7, roughness: 0.3 }));
  spare.position.set(-10, -118.6, -3); spare.rotation.z = 1.2; scene.add(spare); let spareUsed = false;

  // Creatures: pale fish circling, a catfish on patrol, the Old Pale One asleep
  const fishMat=M(0xb7c4bc,{roughness:.38,metalness:.12,emissive:0x2a3f35,emissiveIntensity:.2}), finMat=M(0x647f79,{roughness:.7,side:THREE.DoubleSide}), eyeMat=M(0x171e1c,{roughness:.15});
  const tip=new THREE.Shape();tip.moveTo(0,0);tip.lineTo(-.45,.30);tip.lineTo(-.33,0);tip.lineTo(-.45,-.30);tip.closePath();
  const tailGeo=new THREE.ShapeGeometry(tip);
  const dorsal=new THREE.Shape();dorsal.moveTo(-.30,.10);dorsal.lineTo(.04,.51);dorsal.lineTo(.28,.16);dorsal.closePath();
  const dorsalGeo=new THREE.ShapeGeometry(dorsal);
  function fish(size,mat,catfish=false) {
    const g=new THREE.Group();g.scale.setScalar(size);
    ell(g,mat,0,0,0,.72,.26,.19);ell(g,mat,.55,0,0,.28,.20,.16);
    const tail=new THREE.Group();tail.position.x=-.52;g.add(tail);
    ell(tail,mat,-.22,0,0,.32,.1,.09);
    const fin=animatedPart(tail,tailGeo,finMat);fin.position.x=-.38;animatedPart(g,dorsalGeo,finMat);
    for(const side of [-1,1]){
      ell(g,eyeMat,.62,.055,side*.145,.054,.056,.032);
      const f=ell(g,finMat,.13,-.11,side*.22,.23,.035,.18);f.rotation.y=side*.45;
      if(catfish){const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(.64,-.05,side*.12),new THREE.Vector3(.86,-.09,side*.41),new THREE.Vector3(.39,-.14,side*.7));g.add(new THREE.Mesh(new THREE.TubeGeometry(curve,6,.018,5,false),finMat));}
    }
    g.userData.tail=tail;scene.add(g);return g;
  }
  const fishes = [];
  for(let i=0;i<9;i++){
    const f=fish(.72,fishMat);
    fishes.push({m:f,c:i<5?[0,-116,108]:[8-i*3,-112,30+i*6],r:3+i%4,s:.25+i%3*.12,p:i*1.3});
  }
  const cat=fish(2.1,M(0x55585a,{roughness:.52}),true);
  const sal=new THREE.Group(), salMat=M(0xc8bd9d,{roughness:.65,emissive:0x333026,emissiveIntensity:.2});
  ell(sal,salMat,0,0,0,1.22,.27,.32);ell(sal,salMat,1.04,.035,0,.46,.25,.39);ell(sal,salMat,-1.18,-.05,0,.85,.15,.18);
  for(const side of [-1,1]){
    ell(sal,eyeMat,1.24,.16,side*.3,.06,.055,.06);
    for(const x of [-.73,.62]){const limb=ell(sal,salMat,x,-.1,side*.39,.15,.11,.36);limb.rotation.y=side*.5;ell(sal,salMat,x+.2,-.2,side*.63,.25,.09,.14);}
  }
  sal.position.set(5.5,-118.6,112);scene.add(sal);finalizeAnimated();
  // Marine snow
  const snowGeo = new THREE.BufferGeometry(); const N = 900; const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 220; pos[i * 3 + 1] = -Math.random() * 125; pos[i * 3 + 2] = (Math.random() - 0.5) * 220 + 40; }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xcfe4ee, size: 0.14, transparent: true, opacity: 0.7 }));
  scene.add(snow);

  // 3D HUD is independent of the persistent story state.
  const S = { air: 100, got: 0, over: false, won: false, health: 100, sauce: false, legOff: 0, legTimer: 0, bigBites: 0, screamT: 4, dry: false, mudWarned: false };
  let record = null;
  import('./run-record.js').then((R) => {
    if(signal.aborted)return;
    const previous=$('run-record');
    record=R.createRecord({game:'Sunken Town',state:()=>[{x:camera.position.x,y:camera.position.y,z:camera.position.z},S],playing:()=>!S.over});
    if(!previous)badge=$('run-record');
  }).catch(()=>{});
  const flash=document.createElement('div');flash.id='d3flash';flash.style.cssText='position:absolute;inset:0;border:0 solid rgba(210,58,37,0);pointer-events:none;z-index:1';
  $('d3').appendChild(flash);
  const biteFlash=()=>{if(reduced)return;flash.style.border='12px solid rgba(210,58,37,.6)';clearTimeout(flashTimer);flashTimer=setTimeout(()=>flash.style.border='0 solid transparent',180);};
  const scream = () => { try { const u = new SpeechSynthesisUtterance("When I get you, I'm gonna eat you!"); u.pitch = 0.3; u.rate = 0.92; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} };
  const logEl=$('d3status');
  const say3=(t,cls)=>{if(logEl.textContent!==t)logEl.textContent=t;logEl.className=cls||'';};
  say3('Follow the gold line down — the town is at 390 ft.','good');
  const setText=(id,value)=>{const e=$(id);if(e.textContent!==value)e.textContent=value;};
  function hud() {
    const ft=Math.max(0,Math.round(-camera.position.y*FT));
    setText('d3depth',ft+' ft');setText('d3air',Math.max(0,Math.round(S.air))+'%');
    setText('d3dots',S.got+' / 8');setText('d3health',Math.max(0,Math.round(S.health))+'%'+(S.legTimer>0?' · limp '+Math.ceil(S.legTimer)+'s':''));
    return ft;
  }
  function endBanner(html) {
    record?.end(S.won ? 'won' : 'lost');
    const b=$('d3banner');b.innerHTML=html+'<br><button id="d3again" class="d3btn">Dive again</button> <button id="d3exit2" class="d3btn">Story mode</button>';
    b.style.display='block';$('d3again').onclick=()=>location.reload();$('d3exit2').onclick=()=>exitDive();$('d3again').focus();
  }
  function exitDive() { releaseAll();cleanup?.(); }
  on($('d3exit'),'click',exitDive);

  // Pointer ownership and one listener lifetime per dive; keyboard and touch share movement state.
  let yaw=Math.PI,pitch=0,dragging=false,lx=0,ly=0,dragPointer=null;
  const keys={},hold={fwd:false,up:false,down:false};
  const el=renderer.domElement;el.style.touchAction='none';
  el.setAttribute('aria-label','Underwater scene. Drag to look; use W A S D to move, R to rise, F to sink or crouch.');
  on(el,'pointerdown',e=>{if(dragPointer!==null)return;dragging=true;dragPointer=e.pointerId;lx=e.clientX;ly=e.clientY;el.setPointerCapture(e.pointerId);});
  const endDrag=e=>{if(e.pointerId===dragPointer){dragPointer=null;dragging=false;}};
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(el,event,endDrag);
  on(el,'pointermove',e=>{if(!dragging||e.pointerId!==dragPointer)return;yaw-=(e.clientX-lx)*.005;pitch=Math.max(-1.2,Math.min(1.2,pitch-(e.clientY-ly)*.005));lx=e.clientX;ly=e.clientY;});
  const controls=new Set(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyF','Space','ArrowUp','ArrowDown']);
  on(window,'keydown',e=>{if(!controls.has(e.code)||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return;e.preventDefault();keys[e.code]=true;});
  on(window,'keyup',e=>{if(controls.has(e.code))keys[e.code]=false;});
  const releaseAll=()=>{hold.fwd=hold.up=hold.down=false;for(const k in keys)keys[k]=false;dragging=false;dragPointer=null;};
  function bindHold(id,k){
    const b=$(id);let pointer=null;
    on(b,'pointerdown',e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;b.setPointerCapture(pointer);hold[k]=true;});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])on(b,event,e=>{if(pointer===e.pointerId){pointer=null;hold[k]=false;}});
    on(b,'keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();hold[k]=true;}});
    on(b,'keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();hold[k]=false;}});
    on(b,'blur',()=>{pointer=null;hold[k]=false;});
    on(window,'blur',()=>{pointer=null;});
    on(document,'visibilitychange',()=>{if(document.hidden)pointer=null;});
  }
  on(window,'pointercancel',releaseAll);on(window,'blur',releaseAll);
  on(document,'visibilitychange',()=>{if(document.hidden)releaseAll();});
  bindHold('d3fwd','fwd');bindHold('d3up','up');bindHold('d3down','down');
  $('d3exit').focus({preventScroll:true});

  const clock = new THREE.Clock();
  let hudT = 0;
  function tick() {
    raf = requestAnimationFrame(tick);
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05), t = clock.elapsedTime; record?.frame(raw, dt);
    camera.rotation.set(0, 0, 0); camera.rotateY(yaw); camera.rotateX(pitch);
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const v = new THREE.Vector3();
    const moving = hold.fwd || keys.KeyW || keys.ArrowUp, back = keys.KeyS || keys.ArrowDown;
    if (moving) v.add(fwd); if (back) v.sub(fwd);
    if (keys.KeyA) v.sub(right); if (keys.KeyD) v.add(right);
    if (hold.up || keys.KeyR || keys.Space) v.y += 0.8;
    if (hold.down || keys.KeyF) v.y -= 0.8;
    const isMoving = v.lengthSq() > 0;
    const crouch = hold.down || keys.KeyF;
    const legMul = S.legTimer > 0 ? 0.45 : 1;
    if (isMoving) camera.position.addScaledVector(v.normalize(), 7.5 * legMul * (S.dry ? 1.25 : 1) * dt);
    camera.position.y = Math.max(-119.4, Math.min(-0.5, camera.position.y));
    camera.position.x = Math.max(-140, Math.min(140, camera.position.x));
    camera.position.z = Math.max(-60, Math.min(128, camera.position.z));

    // DRY CAVE phase: past the waterline (z > 102) you are on your feet.
    const wasDry = S.dry;
    S.dry = camera.position.z > 102;
    if (S.dry && !wasDry) say3('The cave is DRY in here — you\'re on your feet. Something in the dark is breathing.', 'bad');
    if (S.dry) {
      const eyeY = crouch ? -118.35 : -116.85;
      camera.position.y += (eyeY - camera.position.y) * Math.min(1, dt * 9);
      scene.fog.color.lerp(dryColor, 0.06); scene.fog.density += (0.03 - scene.fog.density) * 0.05;
      // The squeeze: z 103–111 under the low slab. No crouch, no pass.
      if (camera.position.z > 103 && camera.position.z < 111.5 && !crouch) {
        camera.position.z = Math.min(camera.position.z, 104.1);
        if (!S.sqWarned || t - S.sqWarned > 5) { S.sqWarned = t; say3('Too tight — hold ▼ Sink to crouch and squeeze through.', 'bad'); }
      }
    } else {
      scene.fog.color.lerp(wetColor, 0.06); scene.fog.density += (0.016 - scene.fog.density) * 0.05;
      // THE MUD: the tunnel current shoves you back toward the cave.
      if (camera.position.z > 92 && camera.position.z <= 102) {
        camera.position.z += 3.1 * dt;
        scene.fog.color.lerp(mudColor, 0.12);
        if (!S.mudWarned) { S.mudWarned = true; say3('The mud pushes back — kick hard to get out!', 'bad'); }
      } else if (camera.position.z <= 92) S.mudWarned = false;
    }
    scene.background.copy(scene.fog.color);
    const depthFactor=Math.min(1,Math.max(0,-camera.position.y/120));
    hemi.intensity+=( (S.dry?.85:1.85-depthFactor*.62)-hemi.intensity)*.08;
    directional.intensity+=((S.dry?.08:1.2-depthFactor*.85)-directional.intensity)*.08;
    // Leg regrowth
    if (S.legTimer > 0) { S.legTimer -= dt; if (S.legTimer <= 0) { S.bigBites = 0; say3('Your leg has grown back. The cave provides.', 'good'); } }

    // Air: burns faster with depth, faster while kicking — like the story dive
    if (!S.over) {
      const depthFt = Math.max(0, -camera.position.y * FT);
      S.air -= dt * 0.055 * (1 + 12 * (depthFt / 390)) * (isMoving ? 1.3 : 1);
      if (S.air <= 0) { S.air = 0; S.over = true; endBanner('Out of air. The line hauls you up, and the town keeps its ciphers — this time. You found ' + S.got + ' of 8.'); }
    }
    hudT += dt; if (hudT > 0.12) { hudT = 0; hud(); }

    // Ciphers: bob, spin, collect on approach
    for (const c of ciphers) {
      if (c.userData.taken) continue;
      c.position.y = c.userData.baseY + Math.sin(t * 1.4 + c.position.x) * 0.25;
      if(!reduced)c.rotation.y += dt * 1.2;
      if (camera.position.distanceTo(c.position) < 3.4) {
        c.userData.taken = true; c.visible = false; S.got++;
        say3('Cipher of ' + c.userData.name + ' — ' + S.got + ' of 8.', 'good'); hud();
        if (S.got === 8) say3('8 of 8 ciphers! Now the Golden Sauce — deep in the DRY cave, past the squeeze. It is the way home.', 'good');
      }
    }
    if (!spareUsed && camera.position.distanceTo(spare.position) < 3) { spareUsed = true; spare.visible = false; S.air = Math.min(100, S.air + 25); say3('Spare tank at the depot: +25% air.', 'good'); }
    // MONSTERS: they hunt only in the dry. In the water they will not follow.
    S.screamT -= dt;
    for (const mo of monsters) {
      mo.cool -= dt;
      const mp = mo.m.position, dx = camera.position.x - mp.x, dz = camera.position.z - mp.z;
      const dist = Math.hypot(dx, dz);
      if (S.dry && !S.over && dist < 46) {
        mp.x += (dx / (dist || 1)) * mo.speed * dt; mp.z += (dz / (dist || 1)) * mo.speed * dt;
        mp.z = Math.max(103, Math.min(127.5, mp.z)); mp.x = Math.max(-7.5, Math.min(7.5, mp.x));
        mo.m.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
        mo.m.position.y = -120 + Math.abs(Math.sin(t * 6 + mo.z)) * 0.12;
        for(const leg of mo.m.userData.legs){const phase=t*8+leg.phase;leg.upper.rotation.z=Math.sin(phase)*.42;leg.lower.rotation.z=-Math.max(0,Math.cos(phase))*.65;}
        mo.m.userData.tail.rotation.y=Math.sin(t*4)*.18;
        if (S.screamT <= 0) { S.screamT = 7 + Math.random() * 4; say3('🗣 "WHEN I GET YOU, I\'M GONNA EAT YOU!"', 'bad'); scream(); }
        if (dist < 1.9 && mo.cool <= 0) {
          mo.cool = 1.4; S.health -= mo.bite; biteFlash();
          camera.position.x -= (dx / (dist || 1)) * 2.2; camera.position.z -= (dz / (dist || 1)) * 2.2;
          if (mo.big) { S.bigBites++; if (S.bigBites >= 2 && S.legTimer <= 0) { S.legTimer = 20; say3('THE OOVERMOB BIT YOUR LEG OFF! It will grow back — 20 seconds. Limp!', 'bad'); } else say3('The Oovermob bit you! −' + mo.bite + ' health.', 'bad'); }
          else say3('Bitten! −' + mo.bite + ' health. Run!', 'bad');
          hud();
          if (S.health <= 0 && !S.over) { S.over = true; endBanner('Eaten. The monsters keep the cave, the ciphers, and the sauce. You found ' + S.got + ' of 8 ciphers.'); }
        }
      }
    }
    // THE GOLDEN SAUCE: on the pedestal at the back of the dry cave.
    if (!S.sauce && camera.position.distanceTo(new THREE.Vector3(0, -118.6, 126)) < 2.6) {
      S.sauce = true; sauce.visible = false;
      say3('🧂 You found the GOLDEN SAUCE! Now — 8 ciphers and the sauce, back through the mud, up the line. That\'s the way home.', 'good');
    }
    if (!S.over && S.got === 8 && !S.sauce && camera.position.y > -4 && !S.sauceWarned) { S.sauceWarned = true; say3('The gate stays shut — you need the Golden Sauce from the dry cave to get home.', 'bad'); }
    if (!S.over && S.got === 8 && S.sauce && camera.position.y > -4) { S.over = true; S.won = true; endBanner('☀️ You surface with all 8 golden ciphers AND the Golden Sauce — air left: ' + Math.round(S.air) + '%, health: ' + Math.max(0, Math.round(S.health)) + '%. The sauce was the way home all along.'); }

    // Creatures move
    for (const f of fishes) { const a = (reduced?0:t) * f.s + f.p; f.m.position.set(f.c[0] + Math.cos(a) * f.r, f.c[1] + Math.sin((reduced?0:t) * 0.7 + f.p) * 0.7, f.c[2] + Math.sin(a) * f.r); f.m.rotation.y = -a-Math.PI/2; if(!reduced)f.m.userData.tail.rotation.y=Math.sin(t*6+f.p)*.44; }
    cat.position.set(-14 + Math.sin(t * .22) * (reduced?0:6), -116.5, 21 + (reduced?0:Math.cos(t * .22)*3));
    if(!reduced){cat.rotation.y=Math.cos(t*.22)>0?0:Math.PI;cat.userData.tail.rotation.y=Math.sin(t*4)*.35;sal.rotation.y=Math.sin(t*.5)*.15;snow.rotation.y=t*.004;buoy.position.y=1+Math.sin(t*.9)*.2;surf.material.uniforms.time.value=t;}
    surf.material.uniforms.opacity.value=Math.max(0,Math.min(1,(camera.position.y+38)/22));
    surf.visible=!S.dry&&surf.material.uniforms.opacity.value>0;
    updateAnimated();renderer.render(scene, camera);
  }
  hud(); tick();
}
