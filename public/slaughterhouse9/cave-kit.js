// Shared scenery, articulated animals and controls for the Kansas City underground.
import * as T from '/casino-floor/three.module.js';

export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const lanes=['LEFT','CENTER','RIGHT'];
export const move=(i,c)=>clamp(i+Number(!!c.pressRight)-Number(!!c.pressLeft),0,2);
export const aqua=0x49fff0, red=0xff4938, gold=0xffb539, steel=0x435466;

function floorMaterial(accent,water) {
  return new T.ShaderMaterial({
    uniforms:{clock:{value:0},accent:{value:new T.Color(accent)},flood:{value:water?1:0}},
    vertexShader:`varying vec3 wp;
    void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`varying vec3 wp; uniform vec3 accent; uniform float clock,flood;
    float hash(vec2 p){ vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
    void main(){
      vec2 p=wp.xz;float t=clock*.75;
      float ripple=noise(p*vec2(2.4,25.)+vec2(0.,t));
      float ink=noise(p*vec2(1.,5.)+vec2(t*.3,.3));
      float a=noise(p*2.)*.52+noise(p*17.)*.26+noise(p*65.)*.22;
      float x=abs(p.x+(ripple+ink-1.)*(.6+.55*flood));
      float spec=.4/(.12+pow(abs(x-4.8),2.))+.24/(.4+x*x);
      vec3 rock=vec3(.018,.03,.045)*(.25+a*a*2.);
      float stripe=(1.-smoothstep(.04,.06,abs(abs(p.x)-4.45)))*step(.34,a);
      rock+=vec3(.44,.26,.08)*stripe*(1.-flood);
      vec3 c=rock+vec3(.005,.045,.075)*flood+accent*spec*(.08+ripple*ink)*(.65+.4*flood);
      c+=vec3(.12,.31,.34)*pow(ripple,7.)*flood;
      gl_FragColor=vec4(mix(c,vec3(.005,.011,.019),smoothstep(4.,42.,-p.y)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
}

export function cavern(index,accent=gold,opts={}) {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,94);
  scene.background=new T.Color(0x08131e);
  scene.fog=new T.FogExp2(0x0b1a26,.032);
  let seed=index*437;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const meshes=new Set(),mats=new Set(),textures=new Set(),palette=new Map();
  const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(.5,0),pipe=new T.CylinderGeometry(.5,.5,1,14);
  const round=new T.SphereGeometry(.5,12,8);
  const group=(host=scene,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);host.add(g);return g;
  };
  function material(color,lit=false){
    if(color?.isMaterial){mats.add(color);return color;}
    const key=String(color)+lit;
    if(!palette.has(key)){
      const m=lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color,flatShading:true});
      palette.set(key,m);mats.add(m);
    }
    return palette.get(key);
  }
  function mesh(host,geo,col,x,y,z,w=1,h=1,d=1,lit=false) {
    const obj=new T.Mesh(geo,material(col,lit));
    obj.position.set(x,y,z);obj.scale.set(w,h,d);host.add(obj);meshes.add(geo);return obj;
  }
  const box=(host,col,...args)=>mesh(host,cube,col,...args);
  const cylinder=(host,col,...args)=>mesh(host,pipe,col,...args);
  const stone=(host,col,...args)=>mesh(host,rock,col,...args);
  const ball=(host,col,...args)=>mesh(host,round,col,...args);
  function rod(host,col,a,b,diameter,lit=false) {
    const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start);
    const at=start.addScaledVector(v,.5);
    const obj=cylinder(host,col,at.x,at.y,at.z,diameter,v.length(),diameter,lit);
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return obj;
  }
  const ring=(host,col,x,y,z,r,t=.055,lit=false)=>mesh(host,new T.TorusGeometry(r,t,7,36),col,x,y,z,1,1,1,lit);
  function canvas(w,h,paint) {
    if(typeof document==='undefined')return null;
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'));const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.add(tex);return tex;
  }
  function label(host,str,x,y,z,w,h,color='#fff1cc',bg='#15212c') {
    const tex=canvas(768,192,c=>{
      c.fillStyle=bg;c.fillRect(0,0,768,192);c.strokeStyle=color;c.lineWidth=5;c.strokeRect(9,9,750,174);
      c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='900 117px monospace';c.fillText(str,384,102,698);
    });
    return mesh(host,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z);
  }
  const halo=canvas(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'#fff');g.addColorStop(.16,'#ffffff90');
    g.addColorStop(.44,'#ffffff38');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,96,96);
  });
  function glow(host,col,x,y,z,size,alpha=.5) {
    const m=new T.SpriteMaterial({color:col,map:halo,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:alpha});
    const sprite=new T.Sprite(m);mats.add(m);sprite.scale.setScalar(size);sprite.position.set(x,y,z);host.add(sprite);return sprite;
  }
  function shadow(host,x,z,w=2,d=1) {
    const m=new T.MeshBasicMaterial({color:0x020409,transparent:true,opacity:.72,map:halo,depthWrite:false});
    const o=mesh(host,new T.PlaneGeometry(w*1.75,d*1.9),m,x,.017,z);o.rotation.x=-Math.PI/2;return o;
  }
  // Freeze repeated details into vertex-colored batches to limit mobile draw calls.
  function pack(host){
    const arrays=[{p:[],n:[],c:[]},{p:[],n:[],c:[]}];
    const v=new T.Vector3(),normal=new T.Matrix3();
    for(const obj of [...host.children]){
      const m=obj.material;
      if(!obj.isMesh||m.map||m.transparent||(!m.isMeshLambertMaterial&&!m.isMeshBasicMaterial))continue;
      const out=arrays[+!!m.isMeshBasicMaterial],geo=obj.geometry;
      obj.updateMatrix();normal.getNormalMatrix(obj.matrix);
      const count=geo.index?geo.index.count:geo.attributes.position.count;
      for(let j=0;j<count;j++){
        const k=geo.index?geo.index.getX(j):j;
        v.fromBufferAttribute(geo.attributes.position,k).applyMatrix4(obj.matrix);out.p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(geo.attributes.normal,k).applyNormalMatrix(normal);out.n.push(v.x,v.y,v.z);
        out.c.push(m.color.r,m.color.g,m.color.b);
      }
      host.remove(obj);
    }
    arrays.forEach(({p,n,c},i)=>{
      if(!p.length)return;
      const g=new T.BufferGeometry();for(const [key,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(a,3));
      mesh(host,g,i?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true}),0,0,0);
    });
    return host;
  }
  const ground=mesh(scene,new T.PlaneGeometry(36,72),floorMaterial(accent,opts.water),0,0,-12);
  ground.rotation.x=-Math.PI/2;
  const tunnel=group();
  for(let z=9;z>=-46;z-=3){
    for(let i=0;i<=12;i++){
      const a=Math.PI*i/12,r=8.7+random();
      const o=stone(tunnel,[0x554f4c,0x514c49,0x61616a,0x7a736b][Math.floor(random()*4)],
        Math.cos(a)*r,Math.sin(a)*r*.94+.36,z,5+random(),5+random(),5.5+random());
      o.rotation.set(random()*.4,random()*.45,random()*.7);
    }
    if(z%6!==-3&&z!==3)continue;
    for(const side of [-1,1]){
      box(tunnel,0x192d3a,side*6,2.2,z,.51,4.4,.6);
      box(tunnel,steel,side*4.6,5.35,z,.52,4.06,.58).rotation.z=side*.83;
      box(tunnel,0x443d35,side*6,1.1,z,1.3,2.2,1);
      box(tunnel,accent,side*5.62,3.3,z+.33,.12,1.52,.13,true);
      glow(tunnel,accent,side*5.55,3.25,z+.44,4.65,.6);
      box(tunnel,0xffdb88,side*5.27,.59,z,.26,.13,.25,true);
    }
    box(tunnel,0x162535,0,6.59,z,6.9,.6,.55);
    box(tunnel,0xa7e3fa,0,6.26,z,2.9,.08,.22,true);
  }
  for(const side of [-1,1]){
    for(let j=0;j<3;j++)rod(tunnel,j===0?0xb75028:steel,[side*(5.96+.17*j),2.4+.33*j,9],[side*(5.96+.17*j),2.4+.33*j,-46],.21);
    box(tunnel,steel,side*5.4,.23,-16,.62,.46,52);
    for(let j=0;j<65;j++){
      const s=.08+random()*.32;
      stone(tunnel,0x736452,side*(3.95+random()*1.45),s*.2,6-random()*32,s*1.5,s,s);
    }
  }
  pack(tunnel);
  const sign=group(scene,0,0,-10);
  label(sign,'KC  /  0'+index,0,5.2,.26,5.5,1.2,'#ffda89','#271c12');
  box(sign,0x291e18,0,5.2,0,5.74,1.43,.43);
  for(const s of [-1,1])rod(sign,steel,[s*2.25,5.7,0],[s*2.25,8,0],.09);
  if(opts.travel||index===3||index===7)sign.visible=false;
  const light=new T.DirectionalLight(0xffdbb3,2.05);light.position.set(5,9,3);
  const back=new T.DirectionalLight(0x489fd9,2.8);back.position.set(-5,2,-5);
  const pulse=new T.PointLight(accent,44,21);pulse.position.set(-3,3,-3);
  const fill=new T.PointLight(0x61c6ff,56,24);fill.position.set(4,3.5,-8);
  scene.add(new T.HemisphereLight(0xb1c9e4,0x565771,1.05),light,back,pulse,fill);
  const motes=new T.BufferGeometry();
  motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:170},()=>[random()*13-6.5,random()*7-1,random()*24-21]).flat(),3));
  const dust=new T.Points(motes,new T.PointsMaterial({color:0xffebc0,transparent:true,opacity:.65,size:.044,depthWrite:false}));
  scene.add(dust);meshes.add(motes);mats.add(dust.material);

  function render(renderer,aspect,bass,time,scroll=0) {
    const halfWidth=opts.halfWidth||5.4,dist=opts.dist||10;
    camera.aspect=aspect;
    camera.fov=2*Math.atan(Math.max(.4,halfWidth/(dist*aspect)))*180/Math.PI;
    camera.fov=Math.min(camera.fov,92);
    const extra=Math.max(0,halfWidth/(Math.tan(camera.fov*Math.PI/360)*aspect)-dist);
    const aim=opts.aim??1.6;
    camera.position.set(0,(opts.y??4.25)+extra*.17,dist+extra);
    camera.lookAt(0,aim,-.65);
    camera.updateProjectionMatrix();
    pulse.intensity=46+Math.sin(time*2)*5+clamp(bass||0,0,1)*55;
    dust.position.y=Math.sin(time*.52)*.5;
    dust.position.x=.45*Math.sin(time*.25);
    ground.material.uniforms.clock.value=time;
    tunnel.position.z=scroll%6;
    renderer.render(scene,camera);
  }
  function dispose(){for(const s of [meshes,mats,textures])for(const item of s)item.dispose();scene.clear();}
  const feedback={serial:0,event:''};
  function cue(event){feedback.event=event;feedback.serial++;}
  return {scene,group,box,cylinder,rod,ring,ball,stone,material,label,glow,shadow,pack,ground,render,dispose,cue,feedback};
}

// Keep the tiger's legacy movement. Ram Gate's goat uses articulated legs
// with a distance-driven contact cycle; all dimensions are model metres.
export function animal(k,tiger=false) {
  const {group,box,stone,ball,rod,glow,shadow,pack}=k;
  const root=group(),body=group(root),head=group(body,0,tiger?.96:1.28,.81),legs=[];
  const coat=tiger?0xe38b36:0xaaa694,dark=tiger?0x1b1511:0x373538;
  shadow(root,0,0,1.9,2.8);
  stone(body,coat,0,tiger?.83:1.02,0,.9,.9,1.96);
  stone(body,dark,0,tiger?.86:1.19,.48,.82,.86,.76);
  stone(head,coat,0,0,0,.76,.65,.74);
  stone(head,0xf3d4a3,0,-.15,.29,.56,.32,.34);
  stone(head,0x131114,0,-.074,.47,.19,.15,.12);
  for(const side of [-1,1]){
    ball(head,red,side*.19,.03,.32,.13,.073,.075,true);
    glow(head,red,side*.19,.026,.39,.41,.76);
    stone(head,dark,side*.28,.22,-.04,.24,.29,.16);
    if(!tiger){
      rod(head,0xeace9d,[side*.17,.16,-.12],[side*.52,.58,-.19],.18);
      rod(head,0xcda46f,[side*.52,.58,-.19],[side*.76,.29,-.31],.118);
      rod(head,0xcda46f,[side*.76,.29,-.31],[side*.7,-.09,-.12],.071);
      stone(head,0x3b3933,0,-.39,.29,.12,.31,.13);
    }else{
      for(let j=0;j<5;j++)box(body,dark,side*.32,.94,-.6+.24*j,.19,.61,.085).rotation.z=side*.26;
      for(let j=0;j<2;j++)box(head,dark,side*.28,.13+j*.11,.16,.16,.065,.14);
    }
    for(const end of [-1,1]){
      if(tiger){
        const leg=group(root,side*.25,.81,end*.54);
        stone(leg,coat,0,-.13,0,.32,.63,.35);
        rod(leg,dark,[0,-.23,0],[0,-.69,end*.1],.135);
        stone(leg,dark,0,-.74,.056+end*.1,.25,.15,.32);
        legs.push(pack(leg));
        continue;
      }
      // Separate shoulder/hip, knee/hock and hoof. The two flat-bottomed
      // toes sit 10.5 cm below the ankle, with a visible cloven seam.
      const leg=group(root,side*.25,.742,end*.54);
      leg.name=`ram-leg-${side}-${end}`;
      const shin=group(leg,0,-.354,0),hoof=group(shin,0,-.36,0);
      hoof.name='ram-hoof';
      stone(leg,coat,0,-.123,0,end<0?.29:.23,.34,end<0?.33:.25);
      rod(leg,coat,[0,-.13,0],[0,-.354,0],.142);
      ball(shin,dark,0,0,0,.142,.142,.142);
      rod(shin,dark,[0,-.025,0],[0,-.36,0],.105);
      for(const toe of [-1,1])box(hoof,dark,toe*.048,-.0525,.035,.081,.105,.168);
      pack(leg);pack(shin);pack(hoof);
      legs.push({leg,shin,hoof,side,end});
    }
  }
  if(tiger) {
    rod(body,coat,[0,.91,-.55],[0,.48,-1.5],.105);
    rod(body,dark,[0,.48,-1.5],[.22,.78,-1.85],.088);
  }
  pack(body);pack(head);
  const strideLength=.94,stance=.56,upper=.354,lower=.36,hoofHeight=.105;
  function poseCharge(worldDistance){
    // Animate from the same distance that positions the charging goat.
    // In stance the hoof moves backwards in the root at exactly the
    // root's forward speed. Swing's endpoint slopes match stance, so
    // contact neither snaps nor drifts, even at a different charge speed.
    const distance=Math.max(0,worldDistance)/root.scale.x;
    const cycles=distance/strideLength,half=stance*strideLength/2;
    const bob=.012*Math.sin(cycles*Math.PI*4);
    body.position.y=bob;
    head.rotation.x=.16+.065*Math.sin(cycles*Math.PI*4+.65);
    for(const {leg,shin,hoof,side,end} of legs){
      const p=(cycles+(side*end>0?0:.5))%1;
      const q=clamp((p-stance)/(1-stance),0,1);
      const lift=.18*Math.sin(Math.PI*q)**2;
      const reach=p<=stance?half-p*strideLength:
        -half-(p-stance)*strideLength+strideLength*q*q*(3-2*q);
      const vertical=.742+bob-hoofHeight-lift;
      const len2=vertical*vertical+reach*reach;
      const knee=(end>0?1:-1)*Math.acos(clamp((len2-upper*upper-lower*lower)/(2*upper*lower),-1,1));
      const hip=-Math.atan2(reach,vertical)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee));
      leg.position.y=.742+bob;
      leg.rotation.x=hip;shin.rotation.x=knee;hoof.rotation.x=-hip-knee;
    }
  }
  function pose(stride){
    if(!tiger){poseCharge(stride/(Math.PI*2)*strideLength*root.scale.x);return;}
    legs.forEach((leg,i)=>leg.rotation.x=Math.sin(stride+(i===0||i===3?0:Math.PI))*.59);
    body.position.y=.055*Math.abs(Math.sin(stride));
    head.rotation.x=.11*Math.sin(stride+.65);
  }
  return tiger?{root,pose}:{root,pose,poseCharge};
}
