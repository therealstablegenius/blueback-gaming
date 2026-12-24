// Independence Ave. Coordinates use metres, -Z forward. The street is recycled
// in 144 m sections. Pool actors by kind so a retry never builds a new scene.
import * as T from '/casino-floor/three.module.js';
import {roadside} from './fauna.js';

export function createStreet(renderer) {
  const scene = new T.Scene(), streetRoot=new T.Group(), cam = new T.PerspectiveCamera(65,1,.12,370);
  scene.add(streetRoot);
  scene.background = new T.Color(0x553948);
  scene.fog = new T.FogExp2(0x995068,.0145);
  const assets = new Set();
  const keep = item => (assets.add(item),item);
  let seed=12517;
  function rand() { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; }
  function group(parent=streetRoot,x=0,y=0,z=0) {
    const g = new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
  }
  function paint(w,h,fn){
    const b=document.createElement('canvas'); b.width=w; b.height=h; fn(b.getContext('2d'),w,h);
    const tex=keep(new T.CanvasTexture(b)); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4; return tex;
  }
  const box=keep(new T.BoxGeometry()), plane=keep(new T.PlaneGeometry()), orb=keep(new T.SphereGeometry(.5,10,7));
  const materials=new Map();
  function mat(hex,lit=false) {
    if (hex.isMaterial) return hex;
    const k=hex+':'+lit;
    if (!materials.has(k)) materials.set(k,keep(lit?new T.MeshLambertMaterial({color:hex}):new T.MeshBasicMaterial({color:hex})));
    return materials.get(k);
  }
  function obj(parent,geom,material,x,y,z,w=1,h=1,d=1){
    const m=new T.Mesh(geom,material); m.position.set(x,y,z); m.scale.set(w,h,d); parent.add(m); return m;
  }
  function cube(p,x,y,z,w,h,d,c){ return obj(p,box,mat(c,true),x,y,z,w,h,d); }
  function face(p,x,y,z,w,h,c,rot=0){ const a=obj(p,plane,mat(c),x,y,z,w,h); a.rotation.y=rot; return a; }
  const dark=0x151524, gold=0xffae47, cyan=0x43fff1, red=0xff4236;
  const key=new T.DirectionalLight(0xffac77,2.7);key.position.set(-6,8,-6);scene.add(key,new T.HemisphereLight(0xb6e6ff,0x93728f,1.75));
  const fill=new T.DirectionalLight(0x77dafa,1.3);fill.position.set(5,2,3);scene.add(fill);

  const halo=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [p,a] of [[0,1],[.075,.62],[.23,.26],[.55,.07],[1,0]]) g.addColorStop(p,'rgba(255,255,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  function glow(p,x,y,z,w,h,c,opacity=.7){
    const m=keep(new T.SpriteMaterial({map:halo,color:c,opacity,blending:T.AdditiveBlending,depthWrite:false,fog:true}));
    const s=new T.Sprite(m); s.position.set(x,y,z); s.scale.set(w,h,1); p.add(s); return s;
  }
  function sign(label,fg='#f9e4aa',bg='#172333',vertical=false) {
    const tex=paint(vertical?104:768,vertical?512:128,(ctx,w,h)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
      ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(6,6,w-12,h-12);
      ctx.font='900 '+(vertical?78:76)+'px Arial,sans-serif'; ctx.fillStyle=fg;
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor=fg;ctx.shadowBlur=10;
      if(vertical) Array.from(label).forEach((ch,i)=>ctx.fillText(ch,w/2,16+(i+.5)*(h-32)/label.length,w-23));
      else ctx.fillText(label,w/2,h*.53,w-52);
    });
    return keep(new T.MeshBasicMaterial({map:tex}));
  }
  // Layered, backlit downtown skyline. Distant towers stay at the horizon.
  const skyMap=paint(2048,1024,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,650);
    ['#060d20','#101c39','#3f314c','#b84158','#ff7e46','#f4b959','#98546b'].forEach((c,i)=>g.addColorStop(i/6,c));
    ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
    const sun=ctx.createRadialGradient(1010,432,12,1010,432,352);
    sun.addColorStop(0,'#ffc865');sun.addColorStop(.38,'#ff814983');sun.addColorStop(1,'#e6394600');
    ctx.fillStyle=sun;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#fff49a';ctx.beginPath();ctx.arc(1010,432,49,0,7);ctx.fill();
    for(let i=0;i<470;i++){
      const y=rand()*466,x=rand()*w;
      ctx.fillStyle=y<390?'#20183528':'#b743412b';ctx.beginPath();ctx.ellipse(x,y,rand()*200,rand()*9*(1-y/500),-.02,0,7);ctx.fill();
    }
    for(let layer=0;layer<3;layer++){
      for(let x=0;x<w;){
        const bw=Math.floor(7+rand()*28),y=Math.floor(525+layer*18-rand()*68-(rand()<.12?rand()*79:0)+40*Math.exp(-Math.pow((x-1000)/69,2)));
        ctx.fillStyle=['#b85456','#7b4055','#533349'][layer];ctx.fillRect(x,y,bw,630-y);
        ctx.fillRect(x+bw*.2,y-6,bw*.55,7);if(rand()<.34)ctx.fillRect(x+bw*.4,y-26,1,26);
        for(let j=x+2;j<x+bw-2;j+=4)for(let k=y+3;k<550;k+=6)if(rand()<.18){ctx.fillStyle=rand()<.6?'#ffb456':'#ed7961';ctx.fillRect(j,k,2,2);}
        x+=bw;
      }
    }
  });
  const sky=face(scene,0,0,-190,940,470,keep(new T.MeshBasicMaterial({map:skyMap,fog:false})));
  const noise=paint(256,256,c=>{
    const image=c.createImageData(256,256);
    for(let i=0;i<image.data.length;i+=4){ image.data[i]=image.data[i+1]=image.data[i+2]=rand()*255; image.data[i+3]=255; }
    c.putImageData(image,0,0);
  });
  noise.colorSpace=T.NoColorSpace; noise.wrapS=noise.wrapT=T.RepeatWrapping;
  const wet=keep(new T.ShaderMaterial({
    uniforms:{noiseMap:{value:noise},travel:{value:0},uTime:{value:0},pulse:{value:0},markings:{value:new T.Vector4(-100,-100,-100,-100)}},
    vertexShader:'varying vec3 v; void main(){vec4 p=modelMatrix*vec4(position,1.);v=vec3(p.x,p.y,-position.y*165.-60.);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`
      uniform sampler2D noiseMap; uniform float travel,uTime,pulse; uniform vec4 markings; varying vec3 v;
      float glow(float n,float k){return 1./(1.+k*n*n);}
      void main(){
        float x=v.x, z=travel-v.z, d=max(0.,-v.z);
        vec2 uv=vec2(x,z);
        float grain=texture2D(noiseMap,uv*.245).r;
        float rough=texture2D(noiseMap,uv*vec2(.062,.114)).r;
        float pool=texture2D(noiseMap,uv*vec2(.004,.009)).r;
        float wave=texture2D(noiseMap,uv*vec2(.013,.26)+vec2(0.,.052*uTime)).r;
        float textureLevel=.5*pool+.28*rough+.22*grain;
        float streak=(wave-.5)*.86+(grain-.5)*.59+(rough-.5)*.72;
        float xx=x+streak;
        vec3 col=vec3(.009,.013,.027)*(.36+textureLevel);
        col+=vec3(.26,.05,.023)*glow(xx,1.3)*(.23+smoothstep(3.,22.,d));
        col+=vec3(.025,.035,.057)*smoothstep(.37,.68,textureLevel);
        float marker=abs(abs(x)-1.5);
        float stripes=(1.-smoothstep(.039,.071,marker))*step(mod(z+3.,6.),2.9);
        col+=stripes*vec3(.64,.65,.54)*(.39+.45*grain);
        col+=vec3(.98,.54,.1)*.65*(1.-smoothstep(.036,.063,abs(abs(x)-4.43)));
        vec4 offsets=abs(markings-vec4(z));
        float crossDist=min(min(offsets.x,offsets.y),min(offsets.z,offsets.w));
        float crosswalk=step(crossDist,1.7)*step(mod(x+.2,.81),.42)*step(abs(x),4.);
        col=mix(col,vec3(.28,.29,.3),crosswalk*(.46+rough*.46));
        float a=mod(z+6.,18.)-9.;
        float b=mod(z-2.,18.)-9.;
        vec3 copper=vec3(1.,.27,.043),ice=vec3(.015,.48,.63);
        vec3 gloss=copper*glow(xx+3.76,5.)*(.22+glow(a+1.5,.084));
        gloss+=ice*glow(xx-3.76,5.)*(.15+glow(b+1.5,.093));
        gloss+=vec3(1.,.126,.06)*glow(xx+2.3,10.)*glow(a+3.,.041);
        gloss+=vec3(1.,.44,.14)*glow(xx,8.)*(.15+smoothstep(0.,18.,d));
        col+=gloss*(.17+1.6*smoothstep(.37,.7,textureLevel))*max(.12,.7+streak*1.17);
        col+=.09*(copper*glow(x+3.8,.75)*glow(a,.28)+ice*glow(x-3.8,.75)*glow(b,.28));
        col+=vec3(.035,.021,.018)*pulse;
        col=mix(col,vec3(.32,.080,.133),1.-exp(-.00021*d*d));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  obj(streetRoot,plane,wet,0,0,-60,10.5,165).rotation.x=-Math.PI/2;
  for (const side of [-1,1]) cube(streetRoot,side*7.5,.02,-64,5,.24,160,0x292632);
  // Bake rows of brickwork, boarded windows and storefronts into texture atlases.
  const names=['BLUEBACK  AM','MIDTOWN AUTO','EAST SIDE  RX','KANSAS CITY','95TH STORAGE','JAZZ  ROOM','NIGHT  OWL','KC MARKET'];
  const fronts=names.map((name,i)=>keep(new T.MeshBasicMaterial({map:paint(512,512,(c,w,h)=>{
    c.fillStyle=['#332535','#1e2534','#332b38','#262431'][i%4];c.fillRect(0,0,w,h);
    for(let y=0;y<512;y+=7)for(let x=-(y%2)*11;x<512;x+=22){
      c.fillStyle=rand()<.43?'#dda8820e':'#0a071c27';c.fillRect(x,y,21,6);
    }
    for(let y=25;y<320;y+=111)for(let x=18;x<490;x+=82){
      c.fillStyle='#121120';c.fillRect(x-3,y-2,65,88);
      c.fillStyle=rand()<.22?(i%2?'#ef9360':'#4f9fa8'):'#182231';c.fillRect(x+2,y+3,54,78);
      c.fillStyle='#140f1f';c.fillRect(x+26,y,4,83);c.fillRect(x,y+28,57,4);
      c.fillStyle='#6d4c4e';c.fillRect(x-6,y+83,71,5);
    }
    c.fillStyle='#090e1d';c.fillRect(0,344,w,168);
    c.fillStyle=i%2?'#e95230':'#188d98';c.fillRect(0,350,w,4);
    c.fillStyle=i%2?'#ffbf77':'#84e1e0';c.font='900 38px sans-serif';c.textAlign='center';c.fillText(name,256,390,464);
    for(let x=12;x<480;x+=99){
      c.fillStyle=rand()>.6?(i%2?'#ac6143':'#2f626f'):'#26263b';c.fillRect(x,405,90,90);
      c.fillStyle='#111420';for(let y=405;y<490;y+=10)c.fillRect(x,y,90,2);
    }
  })})));
  const marquees=[sign('MOTEL','#ff6253','#3b1628',true),sign('RADIO','#57ffe6','#0a2330',true),sign('DINER','#ffc552','#382235',true),sign('OPEN','#7cdefa','#171a38',true)];
  const streetName=sign('Independence Ave   W','#f7f4d8','#104540');
  const civil=sign('CAVE  01    ↑','#ffe37a','#2b2030');
  const destination=sign('Independence   W','#f7f4d8','#104540');
  const row=group(),pieces=[],tmp=new T.Object3D();
  function block(x,y,z,w,h,d,c) {pieces.push([x,y,z,w,h,d,c]);}
  function batch(p,lit=true) {
    const m=new T.InstancedMesh(box,mat(0xffffff,lit),pieces.length);
    pieces.forEach(([x,y,z,w,h,d,c],i)=>{
      tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);m.setColorAt(i,new T.Color(c));
    });p.add(m);keep(m);pieces.length=0;
  }
  const linePoints=[];
  function wire(ax,ay,az,bx,by,bz,sag){
    for(let j=0;j<12;j++)for(const k of [j,j+1]){const a=k/12;linePoints.push(new T.Vector3(ax+(bx-ax)*a,ay+(by-ay)*a-4*a*(1-a)*sag,az+(bz-az)*a));}
  }
  for(let i=-1;i<=6;i++)for(const side of [-1,1]){
    const z=-18*i, x=side*8.55,h=7+rand()*10;
    const idx=((i+8)*3+(side<0?0:5))%8;
    for(let j=0;j<9;j++){
      block(side*5.1,.145,z+j*2-8,.17,.034,1.975,0x59515b);
      block(side*6.84,.143,z+j*2-7,3.39,.013,.018,0x161422);
    }
    if((i+side)%3===0){
      block(side*7.9,.63,z+2,1.15,1.1,2,0x263b3e);
      block(side*7.9,1.22,z+2,1.28,.125,2.15,dark);
      block(side*7.9,.78,z+3.015,.49,.18,.042,0xe4a055);
    }
    block(x+side*4,h/2,z,8,h,17.8,0x241b2a);
    face(row,x-side*.03,h/2,z,17.8,h,fronts[idx],-side*Math.PI/2);
    block(x,h,z,.5,.33,18,0x181422);
    block(x-side*.15,h*.33,z,1,.3,17.8,0x171928);
    if(i%2===0){
      block(x-side*.9,5.5,z-5,1.9,.11,.12,dark);
      face(row,x-side*1.39,4,z-4.8,.88,3.36,marquees[((i/2)+(side===1?1:0)+4)%4]);
    }
    const lz=z-(side<0?3:11), lx=side*5.48;
    block(lx,3.49,lz,.115,7,.115,dark);block(lx,.54,lz,.29,1,.29,dark);
    block(side*4.68,6.97,lz,1.72,.1,.11,dark);block(side*3.78,6.92,lz,.83,.21,.35,dark);
    const light=side<0?0xff8c37:0x51e2ff;
    face(row,side*3.78,6.835,lz+.2,.72,.13,side<0?0xffefae:0xb3fdff);
    glow(row,side*3.78,6.81,lz+.3,5.9,5.9,light,.8);
    glow(row,side*3.78,6.81,lz+.31,5,.52,light,.58);
    block(side*6.1,4.45,lz-3,.19,9,.19,0x1c1822);
    block(side*6.1,8.5,lz-3,2,.15,.17,dark);
    for(const dx of [-.8,0,.8])wire(side*6.1+dx,8.58,lz-3,side*6.1+dx,8.58,lz-21,.74+dx*.2);
    if(side===1&&i%2===1)wire(6.1,8.5,lz-3,-6.1,8.5,lz-1.5,1.52);
    if(side===1&&i%4===1){
      block(4.99,3.6,z,.16,7.2,.16,dark);block(2.8,6.13,z,4.45,.15,.16,dark);
      face(row,2.47,5.69,z+.16,4.29,.76,i===1?streetName:civil);
      for(const j of [-1,1]){
        block(j*4.89,4.2,z,.38,1.2,.44,dark);
        face(row,j*4.89,4.55,z+.23,.24,.24,red);glow(row,j*4.89,4.55,z+.29,1.94,1.94,red);
      }
    }
  }
  batch(row);
  row.add(new T.LineSegments(keep(new T.BufferGeometry().setFromPoints(linePoints)),keep(new T.LineBasicMaterial({color:0x191421}))));
  const row2=row.clone(); streetRoot.add(row2);row2.traverse(o=>{if(o.isInstancedMesh)keep(o);});
  const rows=[row,row2];
  const routeLabels=rows.map(section=>section.children.find(o=>o.material===streetName));
  // Render local tangent frames relative to the runner. Uphill slopes raise
  // the road towards -Z, while the sky stays level. The camera follows part
  // of the grade so the change remains visible without hiding the next lane.
  const xAxis=new T.Vector3(1,0,0);
  let grade=0,headingDelta=0,relativeHeight=0,initialHeading=null,initialHeight=null;
  const bounded=(x,max)=>Math.min(max,Math.max(-max,x));
  function terrain(s,delta){
    const alpha=delta>0?1-Math.exp(-delta*5):0;
    if(initialHeading===null&&Number.isFinite(s.bearing))initialHeading=s.bearing;
    if(initialHeight===null&&Number.isFinite(s.elevation))initialHeight=s.elevation;
    const heading=Number.isFinite(s.bearing)?(s.bearing-initialHeading)*Math.PI/180:0;
    const rise=Number.isFinite(s.grade)?bounded(s.grade,.13):0;
    const height=Number.isFinite(s.elevation)?s.elevation-initialHeight:0;
    const k=s.distance===0?1:alpha;
    grade+=(rise-grade)*k;
    headingDelta+=(bounded(Math.atan2(Math.sin(heading),Math.cos(heading)),.48)-headingDelta)*k;
    relativeHeight+=(height-relativeHeight)*k;
    streetRoot.rotation.x=Math.atan(grade);
    cam.position.applyAxisAngle(xAxis,streetRoot.rotation.x);
    cam.rotation.x+=streetRoot.rotation.x*.63;
    sky.position.x=cam.position.x*.8-190*Math.tan(headingDelta);
    sky.position.y=-190*bounded(relativeHeight/1550,.16);
    for(let i=0;i<routeLabels.length;i++)routeLabels[i].material=(i===0&&s.distance<144)?streetName:destination;
  }
  // Optional survey markers, positioned only from supplied course distances.
  const crossings=[];
  let previousCrossings=null;
  function updateCrossings(s){
    const marks=wet.uniforms.markings.value;
    marks.set(-100,-100,-100,-100);
    if(!Array.isArray(s.crossings)||s.crossings.length===0){
      marks.x=72*Math.floor(s.distance/72)+2.7;marks.y=marks.x+72;return;
    }
    if(previousCrossings!==s.crossings){
      previousCrossings=s.crossings;
      for(const survey of s.crossings){
        if(!Number.isFinite(survey.at)||!survey.name||survey.at<0||survey.at>720)continue;
        if(crossings.some(tag=>tag.at===survey.at))continue;
        const post=group(streetRoot,5.12,0,0);
        cube(post,0,1.72,0,.082,3.44,.082,0x535562);
        cube(post,-.95,3.44,0,1.96,.085,.082,0x535562);
        face(post,-1.43,3.12,.064,3.18,.62,sign(String(survey.name),'#f5f4da','#0a4f41'));
        crossings.push({at:survey.at,post});
      }
    }
    let index=0;
    for(const c of crossings){
      c.post.position.z=s.distance-c.at;
      c.post.visible=c.post.position.z<4&&c.post.position.z>-65;
      if(c.post.position.z<9&&c.post.position.z>-120&&index<4)marks.setComponent(index++,c.at-2.8);
    }
  }
  // Rain follows the camera. Track streaks in a single dynamic line mesh.
  const drops=new Float32Array(600*6),rainGeom=keep(new T.BufferGeometry());
  for(let j=0;j<drops.length;j+=6){
    drops[j]=rand()*18-9; drops[j+3]=drops[j]+.034;
    drops[j+1]=rand()*11; drops[j+2]=rand()*-20+3;drops[j+5]=drops[j+2]+.04;
  }
  const rainPos=new T.BufferAttribute(drops,3).setUsage(T.DynamicDrawUsage);rainGeom.setAttribute('position',rainPos);
  const rain=new T.LineSegments(rainGeom,keep(new T.LineBasicMaterial({color:0xcde6ff,transparent:true,opacity:.18,depthWrite:false})));
  rain.frustumCulled=false;scene.add(rain);
  // Rock cut and a receding series of tunnel ribs at the extraction point.
  const gate=group();
  for(let i=0;i<5;i++){
    const z=-i*4;
    for(const side of [-1,1]){
      block(side*5.57,2.3,z,1.28,5,.69,0x57505b);
      block(side*5.54,1,z+.4,.66,2,.3,0xe3a440);
      for(let j=0;j<4;j++)block(side*5.54,.28+.47*j,z+.6,.67,.18,.12,0x121320);
      face(gate,side*4.85,4.1,z+.43,.21,.45,gold);
      glow(gate,side*4.85,4.1,z+.5,3.4,3.4,gold);
    }
    block(0,4.94,z,12,.78,.68,0x373643);
    face(gate,0,4.6,z+.37,2.5,.13,0xd4f3ff);
    glow(gate,0,4.55,z+.5,5.6,1.3,cyan,.53);
  }
  for(let i=0;i<11;i++)block(rand()-.5,5.9+i*.91,-rand()*2,18,1.01,4,rand()<.55?0x514651:0x675254);
  block(0,3,-17.6,19,10,1,0x070914);block(0,5.6,-8,13,1,17,0x0e111b);
  for(const side of [-1,1])block(side*7.5,2.95,-8,4.3,6,18,0x201e2b);
  batch(gate);
  face(gate,0,5.76,2.17,6.5,1.12,sign('CAVE  01   ↓','#ffdf8a','#291e27'));
  const torus=keep(new T.TorusGeometry(1,.044,5,40)),tire=keep(new T.CylinderGeometry(.32,.32,.21,12));
  // Birds share two instanced meshes, with articulated wing pivots.
  const flockBox=keep(new T.InstancedMesh(box,mat(0x100d17),144));
  const flockOrb=keep(new T.InstancedMesh(orb,mat(0x100d17),72));
  scene.add(flockBox,flockOrb);
  for(const mesh of [flockBox,flockOrb]){mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);}
  function makeBird(parent,x,y,z,size) {
    const f=group(parent,x,y,z); f.scale.setScalar(size);
    obj(f,orb,mat(0x170f1c),0,0,0,.21,.22,.67);
    obj(f,orb,mat(0x14101c),0,.115,.31,.17,.17,.25);
    cube(f,0,.12,.46,.075,.048,.16,0xe69855);
    const wings=[];
    for(const k of [-1,1]){
      const wing=group(f,k*.06,0,0);
      cube(wing,k*.22,0,0,.48,.043,.32,dark);
      const tip=cube(wing,k*.617,-.032,-.077,.42,.04,.255,dark);
      tip.rotation.z=-k*.26;tip.rotation.y=k*.28;
      wings.push(wing);
    }
    const parts=[];
    f.traverse(part=>{if(part.isMesh)parts.push(part)});
    f.visible=false;
    return t=>{
      const a=Math.sin(t*12+x*3);
      wings[0].rotation.z=-a*.73;wings[1].rotation.z=a*.73;f.position.y=y+.15*Math.sin(t*4+z);
      f.updateWorldMatrix(true,true);
      for(const part of parts){
        const m=part.geometry===box ? flockBox : flockOrb;
        if(m.count<m.instanceMatrix.count)m.setMatrixAt(m.count++,part.matrixWorld);
      }
    };
  }
  const flight=group(),flock=[];
  for(let n=0;n<7;n++)flock.push(makeBird(flight,rand()*7-3.5,rand()*3+5,-rand()*6,rand()*.5+.58));
  // Red hazard pointer, cyan animated transmitters. Both share ground rings.
  function createActor(kind) {
    const root=group(), body=group(root), anim=[];
    const pickup=kind==='radio', c=pickup?cyan:red;
    obj(root,torus,mat(c),0,.025,0,1.04,1.04,.65).rotation.x=-Math.PI/2;
    const shine=face(root,0,.016,1,2.35,6.8,keep(new T.MeshBasicMaterial({color:c,map:halo,opacity:.8,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
    shine.rotation.x=-Math.PI/2;
    if (pickup) {
      const shell=group(body);shell.position.y=1.18;
      cube(shell,0,0,0,.91,.87,.28,0x113343);
      cube(shell,.32,.62,0,.053,.57,.053,0x77e1e5);
      cube(shell,-.32,.47,0,.15,.12,.19,0x197788);
      face(shell,0,.23,.15,.75,.19,cyan);
      for(let i=0;i<5;i++)face(shell,0,.048-i*.084,.158,.64,.036,0x20aabe);
      const pulse=obj(body,torus,mat(cyan),0,1.25,-.18,.95,.95,.58);
      glow(body,0,1.33,-.28,4.6,5,cyan,.86);
      glow(body,0,1.56,-.23,.6,7.7,cyan,.69);
      for(let i=0;i<3;i++)face(body,(i-1)*.18,2.76,-.05,.101,i===1?.6:.3,cyan);
      anim.push(t=>{body.position.y=.105*Math.sin(3*t);shell.rotation.y=.33*Math.sin(2.4*t);pulse.scale.x=pulse.scale.y=.95+.037*Math.sin(6*t);});
    } else {
      const marker=group(root,0,2.58,0);
      for(const k of [-1,1])face(marker,k*.24,0,0,.648,.159,red).rotation.z=k*.64;
      glow(marker,0,0,0,1.79,1.4,red,.79);anim.push(t=>{marker.position.y=2.6+.08*Math.sin(t*6);});
      if(kind==='walker') {
        const torso=group(body,0,.96,0);
        obj(torso,orb,mat(0x65323c,true),0,.41,0,.62,.81,.42);
        cube(torso,0,.23,0,.448,.61,.336,0x542633);torso.rotation.x=.23;
        cube(torso,.023,.749,0,.203,.188,.207,0x8c675f);
        cube(torso,-.098,.38,.179,.039,.427,.024,0x99372c).rotation.z=-.23;
        obj(torso,orb,mat(0x98746a,true),.04,.92,.08,.37,.46,.375);
        obj(torso,orb,mat(dark,true),.045,1.047,.065,.387,.25,.389);
        cube(torso,.045,.808,.18,.209,.049,.122,0x2d1920);
        for(const k of [-1,1]){
          face(torso,.04+k*.075,.94,.266,.064,.045,red);glow(torso,.04+k*.074,.94,.272,.31,.31,red,.78);
          const hip=group(body,k*.14,1,0);
          cube(hip,0,-.248,0,.223,.51,.267,0x232739);
          const knee=group(hip,0,-.48,0);
          cube(knee,0,-.214,0,.185,.48,.21,0x1f2537);
          cube(knee,0,-.428,.05,.234,.14,.38,dark);
          const arm=group(torso,k*.318,.587,0);
          obj(arm,orb,mat(0x532734,true),0,-.037,0,.23,.237,.249);
          arm.rotation.z=k*.218;
          cube(arm,0,-.28,.03,.174,.58,.226,0x532734);
          cube(arm,0,-.599,.207,.153,.142,.46,0x88645a);
          obj(arm,orb,mat(0x86665f,true),0,-.6,.48,.15,.149,.225);
          anim.push(t=>{
            hip.rotation.x=k*.43*Math.sin(4*t);
            knee.rotation.x=.43*Math.max(0,k*Math.cos(4*t));
            arm.rotation.x=-.8-k*.32*Math.sin(4*t);
          });
        }
        anim.push(t=>{torso.rotation.z=.18*Math.sin(2*t);});
      } else if(kind==='wreck') {
        body.rotation.y=.2;
        cube(body,0,.64,0,2.01,.7,3.62,0x702337);
        cube(body,0,1.19,-.3,1.77,.76,1.93,0x551d2f);
        cube(body,0,1.23,.71,1.67,.57,.11,0x163249).rotation.x=-.41;
        for(let j=0;j<4;j++)cube(body,0,.566+j*.052,1.884,.78,.015,.025,0x89858a);
        cube(body,0,.43,1.903,.409,.134,.046,0xf4c173);
        cube(body,0,.63,1.82,.86,.24,.09,dark);cube(body,0,.36,1.8,2.03,.16,.17,0x554451);
        for(const k of [-1,1]){
          for(const z of [-1.2,1.15])obj(body,tire,mat(0x101019,true),k*.96,.32,z).rotation.z=Math.PI/2;
          cube(body,.89*k,1.24,-.26,.033,.44,1.52,0x1a243a);
          cube(body,.918*k,1.24,-.268,.037,.475,.08,0x501b33);
          cube(body,k*1.005,1.145,.481,.271,.124,.185,0x501b33);
          face(body,.72*k,.73,1.845,.42,.18,0xff6c36);
          glow(body,.72*k,.73,1.88,1.93,1.25,red,.88);
        }
      } else {
        anim.push(makeBird(body,0,1.8,.33,.87),makeBird(body,.6,1.12,-.17,.7),makeBird(body,-.48,.8,.08,.72));
        glow(body,0,1.23,-.45,3.8,3.8,red,.59);
      }
    }
    return {root,anim};
  }
  const fauna=roadside(T,streetRoot);
  const avatar=group();
  for(const k of [-1,1]){
    const mark=face(avatar,k*.24,.008,.04,.65,.114,0xffecac);
    mark.rotation.set(-Math.PI/2,0,-k*.5);
  }
  const pools={radio:[],walker:[],wreck:[],birds:[]};
  const used={radio:0,walker:0,wreck:0,birds:0};
  let last=0;
  const previewStart=performance.now();
  const animatePreview=!(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return {
    draw(s,aspect){
      const t=s.phase==='ready'&&animatePreview?(performance.now()-previewStart)/1000:s.time;
      const d=s.distance, hit=animatePreview?(s.hit||0):0,pulse=s.bass||0, run=s.phase==='play';
      avatar.visible=run;avatar.position.set(s.x,.02,-1.7);
      const dt=Math.min(.1,Math.max(0,t-last));last=t;
      const narrow=Math.max(0,Math.min(1,(1.17-aspect)/.75));
      if(cam.aspect!==aspect||cam.fov===65){
        cam.aspect=aspect;cam.fov=64+23*narrow;cam.updateProjectionMatrix();
      }
      cam.position.set(s.x*(.87-.37*narrow)+hit*.12*Math.sin(t*50),2.05+narrow*.78+(run&&animatePreview ? .043*Math.cos(d*1.9) : 0),3.15+narrow*2.75);
      cam.rotation.set(-.114-narrow*.084+hit*.033*Math.sin(57*t),-.012*s.x,hit*.042*Math.sin(t*35));
      terrain(s,dt);updateCrossings(s);fauna.update(s,dt);
      wet.uniforms.travel.value=d;wet.uniforms.uTime.value=t;wet.uniforms.pulse.value=pulse;
      row.position.z=d%144;row2.position.z=d%144-144;
      row2.visible=row.position.z>13;
      // Cull distant shop fronts and lamp flares once swallowed by fog.
      for(const street of rows)if(street.visible)for(const child of street.children){
        if(child.isInstancedMesh||child.isLineSegments)continue;
        const z=street.position.z+child.position.z;
        child.visible=z<8&&z>(child.isSprite?-66:-89);
      }
      gate.position.z=d-720;gate.visible=gate.position.z>-105;
      flight.position.set((t*2.4+10)%30-15,0,-23+6*Math.sin(t*.72));flight.visible=d<700;
      flockBox.count=flockOrb.count=0;
      if(flight.visible)for(const flap of flock)flap(t);
      flockBox.instanceMatrix.needsUpdate=flockOrb.instanceMatrix.needsUpdate=true;
      for(let j=0;j<drops.length;j+=6){
        drops[j+1]=(drops[j+1]+11-17*dt)%11; drops[j+4]=drops[j+1]+.23;
      }
      rainPos.needsUpdate=true;
      for(const k in pools)used[k]=0;
      for(const it of s.items) {
        const z=d-it.at,k=it.kind;
        if(it.taken||z>1.1||z< -62||!pools[k]) continue;
        const n=used[k]++,a=pools[k][n]??(pools[k][n]=createActor(k));
        a.root.visible=true; a.root.position.set(it.x,0,z);
        for(const fn of a.anim)fn(t+.11*it.at);
      }
      for(const k in pools)for(let i=used[k];i<pools[k].length;i++)pools[k][i].root.visible=false;
      renderer.render(scene,cam);
    },
    dispose(){fauna.dispose();scene.clear();for(const asset of assets)asset.dispose();assets.clear();}
  };
}
