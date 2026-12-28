import {T,TAU,group,workshop,light,clamp} from './hangar-kit.js';
import {createEquine,animateEquine,releaseEquine} from '/casino-floor/estate-equine.js';
import {roads} from './manor-roads.js';

const ink=0x1e242a,brass=0xb38445,stone=0xe4c8a1,wood=0x54321f,bulb=0xffd58a,red=0x914632;
const deg=Math.PI/180;
const v=(...args)=>new T.Vector3(...args);
const poses={
  house:[[-41,10,93],[5,13,3],43],
  farm:[[101,7.4,51],[82,3,16],40],
  horses:[[76,2.05,30.5],[73,1.58,22.3],37],
  cattle:[[58,1.73,32],[55,1.12,24.6],36],
  yard:[[111,1.5,28],[109.9,.77,22.7],39],
  sky:[[53,162,145],[43,0,19],42],
  guide:[[10,17,96],[8,11,9],41]
};
function surface(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}

function backdrop(w){
  // The channel and sky use the same dawn colour ramp.
  const sky=new T.Mesh(new T.SphereGeometry(760,36,26),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
      float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(ray);float y=max(.001,d.y);
        float s=length(d-normalize(vec3(-.047,.195,-1.)));
        vec3 col=mix(vec3(1.,.58,.28),vec3(.61,.29,.34),smoothstep(.02,.27,y));
        col=mix(col,vec3(.052,.12,.225),smoothstep(.20,.61,y));
        vec2 p=d.xz/abs(y+.09)*vec2(1.5,3.);
        float n=noise(p)*.55+noise(2.14*p)*.27+noise(4.1*p)*.13+noise(9.*p)*.05;
        col=mix(col,mix(vec3(.24,.14,.25),vec3(1.,.47,.23),1.-smoothstep(.08,.43,y)),smoothstep(.40,.76,n)*.71);
        col+=vec3(1.,.55,.25)*exp(-s*5.)+vec3(1.5,1.,.8)*(1.-smoothstep(.033,.035,s));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  w.scene.add(sky);
  const water=new T.Mesh(new T.PlaneGeometry(540,34,1,1),new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;uniform float time;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        float f=sin(p.z*7.2+time+sin(p.x*2.))*sin(p.x*1.1+p.z*2.3-time*.7);
        float ripple=sin(p.z*17.4+2.*time+f*5.)*.45+f*.65;
        float sheen=pow(1.-abs(d.y),4.);
        float band=exp(-abs(d.x+.047+ripple*.12)*9.);
        vec3 water=mix(vec3(.034,.085,.099),vec3(.57,.31,.23),sheen*.83+ripple*.17);
        water+=vec3(1.,.52,.19)*band*max(.0,ripple+.26)*sheen;
        gl_FragColor=vec4(water,1.);
        #include <colorspace_fragment>
      }`
  }));
  water.position.set(0,-.86,77);water.rotation.x=-Math.PI/2;w.scene.add(water);
  return (t,cam)=>{water.material.uniforms.time.value=t;sky.position.copy(cam.position);};
}

function facade(w,root){
  // Act IX's 68 m frontage, 15 bays, three towers and lit portico.
  const {box,drum,peak,orb,tube,glow}=w;
  const b=(c,...args)=>box(root,c,...args);
  b(0x844837,0,8.6,0,68,16,24);
  b(0x775745,0,.45,2.3,71,1.14,30.6);
  for(const [y,h,width] of [[1.1,.3,71.3],[8.3,.39,69],[15.8,.68,69.5],[16.42,.4,71]]){
    b(stone,0,y,0,width,h,25);
  }
  for(const sign of [-1,1]){
    b(0x25313b,0,18.23,sign*7,71,.57,15.4).rotation.x=sign*.248;
    for(let i=-34;i<35;i+=2)b(ink,i,18.55,sign*7,.09,.1,15.45).rotation.x=sign*.248;
    b(ink,0,20,0,71,.22,.51);
  }
  for(let i=-7;i<=7;i++){
    const x=i*4.25;
    for(const y of [5,11.88]){
      if(!i&&y===5)continue;
      b(stone,x,y,12.12,2.94,4.72,.4);
      b(ink,x,y,12.4,2.6,4.44,.23);
      b(i%3?0xffc376:0xee8943,x,y,12.55,2.26,4.04,.09,true);
      for(const q of [-1,1])b(wood,x+q*.4,y,12.65,.068,4.25,.12);
      for(let m=-1;m<=1;m++)b(wood,x,y+m*1.02,12.65,2.42,.098,.12);
      b(stone,x,y-2.36,12.62,3.21,.18,.72);
      for(const q of [-1,1])b(0x221c1a,x+q*1.62,y,12.27,.36,4.2,.21);
    }
    if(i===0)continue;
    const col=x-Math.sign(x)*.94;
    for(const [r,h,y] of [[.45,14.45,8.4],[.76,.34,1.46],[.61,.42,1.8],[.57,.24,14.92],[.75,.47,15.27]]){
      drum(root,stone,col,y,15.9,r,h);
    }
    b(stone,col,1.31,15.9,1.62,.4,1.62);
  }
  b(stone,0,15.75,14.9,69,.78,5.34);b(ink,0,16.38,14.9,70,.49,5.8);
  b(brass,0,16.21,17.86,70,.15,.12);
  for(let i=0;i<8;i++)b(stone,0,.08+i*.15,20.5-i*.46,9,.16,.58);
  b(stone,0,4.53,12.77,4.31,6.55,.62);
  for(const q of [-1,1]){
    b(wood,q*.93,4.32,13.18,1.82,6,.44);
    for(const y of [2.65,4.46,6.14]){
      b(brass,q*.93,y,13.42,1.39,1.5,.07);
      b(y===6.14?bulb:0x321f1e,q*.93,y,13.49,1.18,1.34,.07,y===6.14);
    }
    orb(root,brass,q*.24,3.94,13.7,.12);
    for(let j=0;j<25;j++)drum(root,stone,q*(5.4+1.12*j),1.95,17.25,.13,1.31);
    b(stone,q*19,2.64,17.25,28.1,.21,.5);
  }
  for(const x of [-32,0,32]){
    const z=x?4:1;
    drum(root,0x854937,x,9,z,7.24,18.2);
    drum(root,0x703a32,x,20,z,6.57,5.93);
    for(const y of [1.3,8.3,15.7,17.87,22.85,23.68])drum(root,y>17?brass:stone,x,y,z,y>17?6.97:7.48,.35);
    peak(root,0x1c2633,x,29.3,z,7.92,11.8);
    drum(root,brass,x,36,z,.1,4.2);
    orb(root,0xff6752,x,38,z,.25,.25,.25,true);glow(root,0xff634a,x,38,z,4);
    for(let j=0;j<16;j++){
      const a=j*TAU/16;
      for(const y of x?[5,11.8,20.6]:[20.6]){
        const r=y>15?6.52:7.19;
        for(const [dr,width,h,c] of [[0,1.38,3.5,ink],[.12,1.04,3,0xffaf54],[.18,.075,3.1,wood]]){
          b(c,x+Math.sin(a)*(r+dr),y,z+Math.cos(a)*(r+dr),width,h,.19,c===0xffaf54).rotation.y=a;
        }
      }
    }
  }
}

function farm(w,root){
  const {box,peak,drum,orb,tube,glow}=w;
  function barn(x,z,s){
    const p=group(root,x,0,z);p.scale.setScalar(s);
    box(p,red,0,3.4,0,20,6.8,13);
    for(let j=0;j<26;j++)box(p,red,0,6.8+.205*j,0,20-j*.76,.21,13);
    for(const d of [-1,1]){
      box(p,ink,d*5.35,9.5,0,12.47,.42,14.8).rotation.z=-d*.486;
      box(p,stone,d*5.35,9.5,7.39,12.45,.34,.15).rotation.z=-d*.486;
      for(let j=0;j<8;j++){
        box(p,wood,d*(3.4+.9*j),3.32,6.52,.12,6.64,.13);
      }
      box(p,stone,d*9.84,3.45,6.67,.32,6.92,.27);
      box(p,stone,d*3.04,3.25,6.67,.24,6.5,.27);
      box(p,0x7f371c,d*4.66,2.9,6.81,2.89,5.8,.22);
      for(const j of [-1,1])tube(p,stone,[d*3.23,2.9+j*2.82,7],[d*6.09,2.9-j*2.82,7],.105);
      box(p,bulb,d*7.93,4.4,6.62,2.17,1.78,.16,true);
      box(p,ink,d*7.93,4.4,6.75,.14,1.89,.13);
      box(p,ink,d*7.93,4.4,6.75,2.31,.14,.11);
      box(p,bulb,d*3.31,6.18,7.24,.26,.48,.26,true);
      glow(p,0xff9d4b,d*3.3,6.2,7.51,3);
    }
    box(p,stone,0,6.7,6.86,20.81,.31,.36);
    box(p,0x261e1b,0,3,6.57,5.8,6,.22);
    box(p,stone,0,9,6.57,3.36,2.91,.2);
    box(p,0xffb366,0,9,6.74,2.92,2.46,.2,true);
    for(const i of [-1,0,1])box(p,wood,i*.72,9,6.9,.1,2.62,.12);
    box(p,wood,0,9,6.9,3,.12,.12);
    box(p,stone,0,12.9,0,2.72,2.62,2.7);box(p,ink,0,13,1.37,2.16,1.59,.17);
    peak(p,ink,0,15.23,0,2.32,2.5);
  }
  barn(80,-7,1.2);barn(120,10,.36);
  for(const x of [60,66]){
    drum(root,0x899191,x,6,-11,2.93,12);
    for(let i=0;i<10;i++)drum(root,0x647278,x,1.2*i+.51,-11,2.98,.13);
    peak(root,0x3b4b54,x,13.29,-11,3.3,3.1);
  }
  for(const dx of [-1,1])for(const dz of [-1,1]){
    tube(root,wood,[112+dx*2,0,-17+dz*2],[112+dx*.25,15,-17+dz*.25],.18);
    for(let j=1;j<6;j++)tube(root,wood,[112+dx*(2-j*.27),2.4*j,-17+dz*(2-j*.27)],[112-dx*(2-j*.27),2.4*j,-17+dz*(2-j*.27)],.09);
  }
  const rotor=group(w.scene,112,14.8,-16.21);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    box(rotor,i%2?stone:0xa75339,2.77*Math.sin(a),2.77*Math.cos(a),0,.73,3.9,.16).rotation.z=-a;
  }
  orb(rotor,brass,0,0,0,1);w.batch(rotor);
  function rail(ax,az,bx,bz){
    const n=Math.ceil(Math.hypot(bx-ax,bz-az)/3.3);
    for(let i=0;i<=n;i++)box(root,wood,ax+(bx-ax)*i/n,.74,az+(bz-az)*i/n,.19,1.48,.19);
    for(const y of [.41,.85,1.28]){
      box(root,0x734d32,(ax+bx)/2,y,(az+bz)/2,Math.hypot(bx-ax,bz-az),.135,.095).rotation.y=-Math.atan2(bz-az,bx-ax);
    }
  }
  for(const [x,z,right,end] of [[44,8,64,35],[65,9,94,35],[97,7,128,35]]){
    rail(x,z,right,z);rail(x,z,x,end);rail(right,z,right,end);
    rail(x,end,(x+right)*.5-1.6,end);rail((x+right)*.5+1.6,end,right,end);
  }
  for(let i=0;i<7;i++){
    const x=88+i%4*1.72,y=i<4?.71:2.1;
    drum(root,0xd09a46,x,y,3,.72,1.82).rotation.x=Math.PI/2;
    for(const dz of [-.57,.57])drum(root,wood,x,y,3+dz,.74,.06).rotation.x=Math.PI/2;
  }
  for(let i=0;i<21;i++){
    const x=8+i*1.86;
    box(root,0x5c4928,x,.025,-20,1.68,.09,14);
    for(let j=0;j<19;j++)peak(root,i%3?0x728340:0x9c9b43,x,.77,-26+j*.72,.62,1.6);
  }
  return t=>{rotor.rotation.z=t*.21;};
}

function grounds(w,root,resources){
  const {box,orb,peak,drum,glow}=w;
  let seed=1319;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const groundMap=surface(512,512,(c,a,b)=>{
    c.fillStyle='#718442';c.fillRect(0,0,a,b);
    for(let i=0;i<120000;i++){
      c.fillStyle=i%2?'#dbe47748':'#113e243e';
      c.fillRect(rnd()*a,rnd()*b,rnd()*2+1,rnd()*6+.5);
    }
  });
  resources.push(groundMap);
  groundMap.wrapT=groundMap.wrapS=T.RepeatWrapping;groundMap.repeat.set(38,20);
  const grass=new T.MeshLambertMaterial({map:groundMap});
  for(const z of [-90,244])box(w.scene,grass,0,-2.01,z,550,4,300);
  for(const z of [60,94])box(root,0x6c5b46,0,-.93,z,540,1.88,1.1);
  const tree=(x,z,h)=>{
    drum(root,wood,x,h*.29,z,.027*h,.57*h);
    // Low polygon crowns. Keep the silhouette irregular against the dawn.
    for(let i=0;i<10;i++){
      const r=.105+rnd()*.14;
      const leaf=new T.Mesh(leafGeo,w.style([0x243a29,0x384e30,0x465833,0x627138][Math.floor(i*.4)]));
      leaf.position.set(x+Math.cos(2.17*i)*h*.21,(.44+.05*i)*h,z+Math.sin(2.17*i)*h*.22);
      leaf.scale.set(h*r*1.25,h*r*1.49,h*r*1.24);leaf.rotation.y=rnd()*TAU;root.add(leaf);
    }
  };
  const leafGeo=new T.IcosahedronGeometry(1,0),hills=new T.IcosahedronGeometry(1,1);
  for(let i=0;i<80;i++){
    const a=TAU*i/80,x=30+Math.sin(a)*245,z=17+Math.cos(a)*245;
    const hill=new T.Mesh(hills,w.style(i%2?0x465842:0x314842));
    hill.position.set(x,-25,z);hill.scale.set(60+rnd()*53,38+rnd()*47,56);root.add(hill);
  }
  for(let i=0;i<255;i++){
    const x=rnd()*361-142,z=rnd()*213-109;
    if((x<-67||x>150||z<-41||z>50)&&Math.abs(z-77)>18&&(z<50||x<-65||x>147))tree(x,z,6+rnd()*17);
  }
  for(const x of [-41,-32,-23,-14])for(const z of [-23,-15])tree(x,z,5+rnd()*3);
  for(const x of [-43,37,134])for(const z of [0,12,20])tree(x,z,8+4*rnd());
  // Thin grass clumps use two triangles each, with no hidden bases.
  const blade=new T.BufferGeometry();
  blade.setAttribute('position',new T.Float32BufferAttribute([-.6,0,0,.6,0,0,.31,1,0, 0,0,-.5,0,0,.5,0,.88,-.4],3));
  blade.computeVertexNormals();
  for(let i=0;i<19500;i++){
    const x=44+rnd()*84,z=10+rnd()*25;
    const leaf=new T.Mesh(blade,w.style([0x647839,0xaebb5a,0x80964a,0x9a9144][i%4]));
    leaf.position.set(x,0,z);leaf.scale.set(.05,.09+rnd()*.23,.052);leaf.rotation.y=rnd()*TAU;root.add(leaf);
  }
  for(const side of [-1,1]){
    for(let i=0;i<25;i++){
      const x=side*(6+i*1.24);
      orb(root,0x36512b,x,.95,18.25,.93,1.32,.98);
      for(let j=0;j<7;j++)orb(root,j%2?0xe3ae84:0xfff0d2,x+rnd()-.5,1.36+rnd()*.8,19+rnd()*.3,.16,.13,.14);
    }
    for(let k=0;k<3;k++){
      const x=side*(9+k*9.5);
      drum(root,brass,x,.39,22,.85,.8);
      peak(root,0x243c23,x,2.4,22,1.4,4.24);
    }
  }
  function lamp(x,z){
    drum(root,ink,x,1.62,z,.09,3.23);
    drum(root,ink,x,.22,z,.23,.46);
    drum(root,ink,x,3.03,z,.31,.12);
    drum(root,bulb,x,3.49,z,.24,.82,true);
    peak(root,ink,x,4.09,z,.42,.48);
    glow(root,0xffb865,x,3.51,z,3.8,3.8,.82);
  }
  function plaque(name,x,z){
    const map=surface(512,104,(c,width,height)=>{
      c.fillStyle='#122520';c.fillRect(0,0,width,height);
      c.lineWidth=3;c.strokeStyle='#efcb87';c.strokeRect(6,6,width-12,height-12);
      c.fillStyle='#fff4d5';c.font='bold 48px Georgia, serif';c.textAlign='center';c.fillText(name,width/2,69,464);
    });resources.push(map);
    box(root,wood,x,1.34,z,.17,2.68,.17);
    const sign=new T.Mesh(new T.PlaneGeometry(4,.82),new T.MeshBasicMaterial({map}));
    sign.position.set(x,2.41,z+.11);w.scene.add(sign);
    const back=sign.clone();back.rotation.y=Math.PI;back.position.z-=.22;w.scene.add(back);
  }
  for(const [i,r] of roads.entries()){
    const pts=r.points;
    for(let k=0;k<pts.length-1;k++){
      const [x,z]=pts[k], [a,b]=pts[k+1], d=Math.hypot(a-x,b-z);
      for(const [width,y,color] of [[7.9,.033,0xd2ad72],[7.07,.056,0x76675b]]){
        const yy=y+i*.0012+k*.00014;
        box(root,color,(x+a)/2,yy-.057,(z+b)/2,width,.114,d+.18).rotation.y=Math.atan2(a-x,b-z);
        drum(root,color,x,yy-.066,z,width/2,.132);
        drum(root,color,a,yy-.066,b,width/2,.132);
      }
      const n=Math.ceil(d/16);
      for(let j=0;j<n;j++)if(d>11)lamp(x+(a-x)*(j+.5)/n+(b-z)*4.65/d,z+(b-z)*(j+.5)/n-(a-x)*4.65/d);
    }
    const [x,z]=pts[0];plaque(r.name,x+6.1,z-6.6);
  }
  box(root,0xba9867,0,.006,26.5,8,.056,12);
  for(const side of [-1,1]){
    box(root,0x88705a,side*4.11,-.73,77,.85,1.5,36);
    box(root,stone,side*4.12,1.12,77,.46,.23,36);
    for(let j=0;j<=24;j++)drum(root,stone,side*4.11,.62,59+j*1.5,.15,1.22);
    for(let j=0;j<=3;j++)lamp(side*4.15,59+j*12);
    for(const z of [99,103])box(root,0x815037,side*5.74,2.6,z,1.9,5.2,1.9);
  }
  plaque('HOWARD RICE',-5.63,104.1);
}

function herd(w,resources){
  const {scene,orb,drum,tube,peak,batch}=w,move=[],horses=[];
  const shade=surface(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#160c04bd');g.addColorStop(.59,'#2217077a');g.addColorStop(1,'#19150d00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  resources.push(shade);
  const dark=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
  const pad=new T.PlaneGeometry(1,1);
  function contact(parent,width,length,y=.016){
    const flat=new T.Mesh(pad,dark);
    flat.position.y=y;flat.scale.set(width,length,1);flat.rotation.x=-Math.PI/2;parent.add(flat);
  }
  const coats=[
    ['quarter',0x924422,0x321c11,.98],['arabian',0x221c1a,0x0b0a0c,1],['clydesdale',0x63341d,0x160f0e,1.18]
  ];
  for(const [i,[id,coat,mane,scale]] of coats.entries()){
    const h=createEquine(id,{coat,mane,scale,feathers:i===2,blaze:i===2},{low:true});
    scene.add(h);horses.push(h);contact(h,1.69,3.84);
    const [x,z,dir]=[[71.4,23.3,1.25],[75.35,21.48,-.61],[70,17,-1.4]][i];
    h.position.set(x,0,z);h.rotation.y=dir;
    move.push(t=>{
      const phase=t*.133;
      if(i===2){
        h.position.set(x+3.3*Math.sin(phase),0,z+2.8*Math.cos(phase));
        h.rotation.y=Math.atan2(3.3*Math.cos(phase),-2.8*Math.sin(phase));
      }
      animateEquine(h,t+i,i===2?.42:0,{graze:false});
      if(i===1){h.userData.neck.rotation.x=.39+.44*Math.sin(t*.42);h.userData.head.rotation.x=.15;}
    });
  }
  function stock(x,z,dir,goat,coat,size){
    const p=group(scene,x,0,z),body=group(p),neck=group(p,0,1.24,.59);
    p.rotation.y=dir;p.scale.setScalar(size);
    contact(p,1.47,2.88);
    const snout=goat?0x564139:0x302926;
    const width=goat?.28:.46;
    orb(body,coat,0,1.06,0,width,goat?.34:.49,.93);
    for(const d of [-1,1]){
      orb(body,coat,0,1.08,d*.54,width*.96,goat?.34:.47,.43);
      for(const s of [-1,1]){
        const lx=s*width*.59, lz=d*.59;
        orb(body,coat,lx,.76,lz,width*.4,.34,.19);
        tube(body,coat,[lx,.74,lz],[lx,.41,lz-.068],goat?.062:.079);
        tube(body,coat,[lx,.41,lz-.068],[lx,.15,lz+.03],goat?.046:.066);
        orb(body,ink,lx,.081,lz+.067,.093,.095,.138);
      }
    }
    tube(body,coat,[0,1.29,-.89],[0,.66,-.98],.038);
    orb(body,snout,0,.59,-.98,.066,.16,.06);
    const reach=goat?.45:.29;
    tube(neck,coat,[0,-.12,-.09],[0,reach,.46],goat?.18:.293);
    orb(neck,coat,0,reach,.54,.25,.278,.31);
    orb(neck,coat,0,reach-.125,.72,.206,.245,.248);
    orb(neck,snout,0,reach-.25,.89,.207,.133,.126);
    for(const s of [-1,1]){
      orb(neck,0x17110f,s*.085,reach-.235,1,.043,.036,.03);
      orb(neck,0x100c0a,s*.207,reach+.029,.69,.055,.055,.055);
      orb(neck,stone,s*.244,reach+.04,.713,.015,.015,.015);
      orb(neck,coat,s*.325,reach+.13,.49,.18,.077,.067).rotation.z=s*.23;
      if(goat)tube(neck,0xb29b7b,[s*.094,reach+.19,.49],[s*.18,reach+.56,.226],.075,false,true);
      else orb(neck,0xd58323,s*.369,reach+.049,.55,.039,.061,.021);
    }
    if(goat)tube(neck,snout,[0,reach-.29,.76],[0,reach-.55,.64],.062,false,true);
    batch(body);batch(neck);
    move.push(t=>{
      neck.rotation.x=.47+.59*Math.sin(t*.49+z);
      neck.rotation.y=.18*Math.sin(t*.64+x);
      body.scale.y=1+.008*Math.sin(1.85*t+x);
    });
  }
  [[53.3,25,1.04,1],[57,23.9,-.54,1.08],[54.1,21.8,1.52,.67],[59.6,17,-1.13,.93],[51,17,.51,1.1]].forEach(([x,z,a,s],i)=>stock(x,z,a,false,[0x24211e,0x17151a,0x35261e][i%3],s));
  [[108.6,22.9,1.25],[111.9,22.25,-.57],[113.2,18.6,2.3],[108.2,19.5,.28]].forEach(([x,z,a],i)=>stock(x,z,a,true,[0xe9d4b6,0x99603c,0x433026,0xf9e3ce][i],.62));
  for(let i=0;i<7;i++){
    const p=group(scene,0,0,0),head=group(p,0,.35,.16),body=group(p);
    contact(p,.57,.7);
    const c=[0xf4e4c9,0xaf5128,0x67351f][i%3];
    orb(body,c,0,.264,0,.129,.155,.226);
    for(const s of [-1,1]){
      orb(body,c,s*.1,.29,-.03,.057,.106,.146);
      drum(body,brass,s*.046,.108,0,.014,.216);
      orb(body,brass,s*.046,.022,.038,.022,.016,.065);
    }
    for(let j=0;j<3;j++)orb(body,i%2?ink:c,0,.368,-.21,.069,.165,.058).rotation.x=-.45-j*.24;
    orb(head,c,0,.081,.046,.087,.134,.092);orb(head,0xbd301b,0,.218,.058,.034,.044,.066);
    peak(head,0xf4b144,0,.088,.155,.04,.115).rotation.x=Math.PI/2;
    for(const side of [-1,1])orb(head,ink,side*.072,.124,.095,.015);
    batch(body);batch(head);
    const x=108.6+i*.68,z=24.7-(i%3)*.52;
    p.rotation.y=i*.81;
    move.push(t=>{p.position.set(x,0,z);head.rotation.x=.48+.77*Math.sin(t*3.6+i);p.rotation.y=i*.81+.32*Math.cos(t*.9+i);});
  }
  return {update:t=>move.forEach(fn=>fn(t)),dispose(){for(const h of horses){h.userData.lod.removeFromParent();releaseEquine(h);}}};
}

function suite(renderer,room,screen){
  const w=workshop(renderer),{scene,box,drum,orb,peak,glow}=w;
  const p=group(scene),b=(...a)=>box(p,...a);
  const cream=0xf4e1c7,walnut=0x543622,gold=0xb9945b;
  scene.background=new T.Color(0x212b34);
  scene.add(new T.HemisphereLight(0xffeee1,0xe9c9b3,1.5));
  light(scene,0xffdda4,1.62,-5,6,4);light(scene,0xbedfff,1.18,4,2,-5);
  b(room.wall,0,2.4,-4.45,13,5,.3);
  for(const side of [-1,1]){
    b(room.wall,side*6.28,2.4,0,.25,5,9);
    for(const y of [.33,1.03,4.45,4.64])b(y<4?wood:cream,side*6.12,y,0,.13,.13,9);
    // Back-lit inset windows on the gallery walls.
    b(walnut,side*6.04,2.62,-1.18,.13,3.43,3.96);
    b(0xffce8f,side*5.96,2.62,-1.18,.05,3.15,3.64,true);
    for(let i=-2;i<3;i++)b(wood,side*5.91,2.61,-1.18+i*.62,.08,3.26,.046);
    for(let i=-1;i<2;i++)b(wood,side*5.91,2.61+i*.81,-1.18,.08,.046,3.68);
    for(let i=0;i<7;i++)for(const end of [-1,1])drum(p,room.linen,side*(5.76+i%2*.1),2.35,-1.18+end*(1.48+i*.11),.12,4.48);
  }
  for(let i=0;i<26;i++)b(i%2?0x906344:0x825836,0,-.054,-4.29+i*.36,12.6,.11,.358);
  b(cream,0,4.91,0,13,.2,10);
  for(const y of [.2,1.08,4.49,4.72])b(y<4?walnut:cream,0,y,-4.23,12.5,.13,.19);
  for(let i=-5;i<=5;i++){
    b(gold,i*1.1,.62,-4.27,.04,.92,.14);
    b(walnut,i*1.1,2.83,-4.27,.036,3.38,.11);
  }
  for(const [s,c,y] of [[1,room.linen,.026],[.96,gold,.038],[.928,room.linen,.054],[.89,0x392d29,.07]]){
    b(c,0,y,.02,9*s,.02,5*s);
  }
  // King bed with an upholstered channel headboard and folded throw.
  const bx=-2.84;
  b(walnut,bx,1.29,-3.82,3.65,2.55,.33);
  for(let j=-5;j<=5;j++)b(room.linen,bx+j*.301,1.44,-3.56,.282,1.92,.29);
  b(walnut,bx,.34,-1.58,3.67,.53,4.15);b(cream,bx,.77,-1.61,3.52,.49,4.08);
  b(0xfff2da,bx,1.04,-1.4,3.57,.12,3.81);
  b(room.linen,bx,1.14,-.31,3.65,.11,1.33);
  b(gold,bx,1.21,-.79,3.63,.046,.09);
  for(const s of [-1,1]){
    const x=bx+2.36*s;
    orb(p,cream,bx+s*.81,1.29,-2.92,.806,.33,.54).rotation.x=.24;
    b(room.linen,bx+s*.58,1.39,-2.51,.94,.71,.28).rotation.x=-.28;
    b(walnut,x,.48,-3.21,.95,.94,.94);b(gold,x,.69,-2.72,.15,.06,.076);
    drum(p,gold,x,1.34,-3.21,.038,.93);
    orb(p,brass,x,1.16,-3.21,.143,.21,.143);
    drum(p,bulb,x,1.91,-3.21,.3,.51,true);glow(p,bulb,x,1.91,-3.16,2.32);
  }
  b(walnut,bx,.43,1.08,2.94,.38,.68);b(room.linen,bx,.71,1.08,2.96,.23,.69);
  for(const x of [bx-1.28,bx+1.28])for(const z of [.88,1.28])drum(p,gold,x,.23,z,.049,.41);
  for(const side of [-1,1]){
    b(gold,bx,3.41+side*.53,-4.13,2.57,.055,.1);
    b(gold,bx+side*1.28,3.41,-4.13,.056,1.1,.1);
  }
  b(0x213434,bx,3.4,-4.21,2.56,1.07,.05);
  orb(p,0xe5a863,bx+.36,3.55,-4.09,.24,.24,.014,true);
  for(let i=0;i<6;i++)peak(p,i%2?0x455b4c:0x657c68,bx-1+i*.37,3.13,-4.06,.22,.41+.37*Math.sin(i*.68)**2);
  // A wall-mounted receiver, flanked by brass sconces.
  b(walnut,2.58,.59,-3.73,4.67,1.02,1.0);b(gold,2.58,1.11,-3.73,4.77,.055,1.02);
  for(let i=0;i<4;i++){
    b(0x6c4e38,.865+i*1.15,.61,-3.21,1.094,.86,.072);
    b(gold,.865+i*1.15,.63,-3.14,.21,.056,.072);
  }
  for(const x of [.18,5.04]){
    b(gold,x,2.8,-3.97,.23,1.15,.25);drum(p,bulb,x,2.8,-3.78,.1,.89,true);
    glow(p,bulb,x,2.8,-3.77,1.42);
  }
  b(ink,2.58,2.73,-3.99,4.03,2.34,.26);
  b(0x080d0f,2.58,1.27,-3.71,2.49,.21,.22);
  for(let i=0;i<2;i++){
    const x=1.73+i*2.38;
    b(room.linen,x,.51,1.73,1.69,.69,1.65);b(room.linen,x,1.05,2.42,1.69,1.27,.31).rotation.x=.14;
    for(const s of [-1,1])b(walnut,x+s*.75,.87,1.75,.17,.34,1.51);
    b(0xdbc2a2,x,.875,1.58,1.36,.17,1.21);
  }
  drum(p,gold,2.8,.43,-.12,.11,.77);
  drum(p,walnut,2.8,.821,-.12,.88,.116);
  drum(p,cream,2.7,.99,-.12,.124,.229);
  for(const x of [-5.18,5.2]){
    drum(p,walnut,x,.48,.78,.39,.9);
    for(let i=0;i<10;i++){
      const o=orb(p,i%2?0x3d6135:0x577448,x+.34*Math.sin(i*2),1.29+(i%3)*.27,.8+Math.cos(i)*.32,.13,.61,.19);
      o.rotation.z=-Math.sin(i*2)*.86;
    }
  }
  w.batch(p);
  const tv=new T.Mesh(new T.PlaneGeometry(3.86,2.17125),new T.MeshBasicMaterial({map:screen}));
  tv.position.set(2.58,2.73,-3.85);scene.add(tv);
  return {...w,tv};
}

export function manorWorld(renderer){
  const w=workshop(renderer),{scene,camera}=w,resources=[];
  camera.near=.55;
  const outside=group(scene),sky=backdrop(w);
  scene.fog=new T.FogExp2(0xe3b899,.0047);
  scene.add(new T.HemisphereLight(0xffeedc,0xa6a1a0,1.26));
  const sun=light(scene,0xffd193,2.82,-38,45,65);
  light(scene,0xaccbfe,1.04,30,42,-70);
  grounds(w,outside,resources);facade(w,outside);
  const mill=farm(w,outside);
  w.batch(outside);
  const animals=herd(w,resources);
  // One shadow map serves the exterior and all its camera feeds. Return
  // shared renderer settings to the player on leaving the property.
  const wasShadow=renderer.shadowMap.enabled,wasType=renderer.shadowMap.type;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  sun.position.set(-60,94,110);sun.target.position.set(38,0,6);scene.add(sun.target);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(innerWidth>700?2048:1024);
  Object.assign(sun.shadow.camera,{left:-114,right:114,top:90,bottom:-90,near:5,far:316});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00032;sun.shadow.normalBias=.075;
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  scene.traverse(o=>{
    if(o.material?.isMeshPhongMaterial){
      o.material.shininess=5;o.material.specular.setHex(0x151516);
      if(o.isInstancedMesh&&o.count>=10000)o.material.side=T.DoubleSide;
    }
    if(!o.isMesh||o.material.isShaderMaterial||o.material.isMeshBasicMaterial)return;
    o.castShadow=!o.material.map&&(!o.isInstancedMesh||o.count<10000);
    o.receiveShadow=true;
  });
  const feed=new T.WebGLRenderTarget(640,360);
  const guide=surface(960,540,()=>{});resources.push(guide);
  const tvCam=new T.PerspectiveCamera(40,16/9,.07,1200);
  let roomView,roomID,channel='',lastTV=-100,lastShadow=-100,lastGuide='';
  let yaw=0,tilt=0,zoom=1;
  function reset(){yaw=tilt=0;zoom=1;}
  function setPose(cam,id,aspect,isFeed=false){
    const [src,target,fov]=poses[id],aim=v(...target),delta=v(...src).sub(aim);
    const orbit=new T.Spherical().setFromVector3(delta);
    if(!isFeed){
      orbit.theta+=yaw;orbit.phi=clamp(orbit.phi+tilt,.14,1.55);
      orbit.radius*=zoom;
    }
    if(!isFeed&&aspect<.94){
      orbit.radius*=Math.min(1.76,Math.pow(.94/aspect,.62));
      if(id==='house')orbit.phi=Math.max(.12,orbit.phi-.08);
    }
    cam.position.copy(aim).add(delta.setFromSpherical(orbit));
    cam.fov=fov+(isFeed?0:clamp((1.32-aspect)*27,0,25));cam.aspect=aspect;
    cam.lookAt(aim);cam.updateProjectionMatrix();
  }
  function tvImage(id,t,film){
    if(id==='film'&&film)return film;
    if(id==='film')id='guide';
    if(id==='off'||id==='guide'){
      const clock=new Date().toLocaleTimeString('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit'});
      if(lastGuide!==id+clock||channel!==id){
        lastGuide=id+clock;
        const c=guide.image.getContext('2d');
        c.fillStyle=id==='off'?'#070b0e':'#11272d';c.fillRect(0,0,960,540);
        if(id==='guide'){
          c.fillStyle='#f5c180';c.font='bold 32px sans-serif';c.fillText('BLUEBACK   /   CHANNEL 09',60,80);
          c.font='68px Georgia';c.fillStyle='#fff5de';c.fillText('Welcome to the estate',60,184);
          c.fillStyle='#f5c180';c.fillRect(60,216,840,3);
          c.fillStyle='#fff5de';c.font='36px sans-serif';
          ['Stable Lane     /     Horses and barn','Pasture Road   /     Cattle, goats and hens','Rice Drive        /     95th Street gate'].forEach((line,i)=>c.fillText(line,60,284+56*i));
          c.fillStyle='#91d7bc';c.fillText('Kansas City     '+clock+'  CT',60,487);
        }
        guide.needsUpdate=true;
      }
      return guide;
    }
    if(channel!==id||t-lastTV>=.125){
      lastTV=t;
      const prev=renderer.getRenderTarget();
      try{
        renderer.setRenderTarget(feed);
        setPose(tvCam,id,16/9,true);sky(t,tvCam);renderer.render(scene,tvCam);
      }finally{renderer.setRenderTarget(prev);}
    }
    return feed.texture;
  }
  function draw({aspect,place,room,t,air,road,watch,film}){
    animals.update(t);mill(t);
    if(t-lastShadow>.6){lastShadow=t;sun.shadow.needsUpdate=true;}
    if(room){
      if(roomID!==room.id){
        roomView?.dispose();roomView=suite(renderer,room,guide);roomID=room.id;
      }
      scene.fog.density=.0047;
      const nextImage=tvImage(air,t,film);
      const screen=roomView.tv.material;
      if(screen.map!==nextImage){
        screen.map=nextImage;
        screen.needsUpdate=true;
      }
      channel=air;
      const cam=roomView.camera,portrait=aspect<1;
      if(watch){
        cam.position.set(2.58,2.73,-3.85+Math.max(3.53,5.38/aspect));
        cam.lookAt(2.58,2.73,-3.85);cam.fov=43;
        // Forward of the furniture, even on a narrow display.
        if(portrait){cam.position.z=-.3;cam.fov=2*Math.atan(2.08/(aspect*3.55))/deg;}
      }else{
        cam.fov=portrait?75:54;cam.position.set(.4+clamp(yaw*3.4,-4.3,4.3),2.46+clamp(-tilt*3,-1,1.2),3.98);
        cam.lookAt(.08,1.96,-2.38);cam.zoom=clamp(1/zoom,.92,1.5);
      }
      if(watch)cam.zoom=1;
      roomView.render(aspect);return;
    }
    channel='';
    scene.fog.density=place==='sky'?.0014:.0047;
    if(road){
      const {x,z,yaw:heading}=road;
      camera.position.set(x,2.42,z);
      camera.lookAt(x+Math.sin(heading+yaw)*8,2.03-tilt*6,z+Math.cos(heading+yaw)*8);
      camera.fov=68*zoom;camera.aspect=aspect;camera.updateProjectionMatrix();
    }else setPose(camera,place,aspect);
    sky(t,camera);renderer.render(scene,camera);
  }
  return {draw,reset,orbit:(x,y=0)=>{yaw+=x;tilt=clamp(tilt+y,-1.29,1.25);},
    zoom:k=>{zoom=clamp(zoom*k,.6,1.45);},
    dispose(){
      animals.dispose();roomView?.dispose();feed.dispose();sun.shadow.dispose();resources.forEach(t=>t.dispose());w.dispose();
      renderer.shadowMap.enabled=wasShadow;renderer.shadowMap.type=wasType;
    }};
}
