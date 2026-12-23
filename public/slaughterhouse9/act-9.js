import {helicopter} from './cinema.js';
import {T,TAU,smooth,ivory,orange,aqua,scarlet,steel,iron,black,group,light,workshop} from './hangar-kit.js';
import {createFlight,beacons,STRIDE} from './hangar-flight.js';

export default {
  title:'Eight at Dawn',location:'95th Street · Howard’s mansion',
  brief:'Tap left or right to change lanes. Tap Altitude to switch between low and high flight. Fly through at least six of eight beacons before a third miss.',
  radio:'You have the lead. Seven more birds are spinning up. Follow those rings across the moat.',
  goal:'Clear six beacons',keys:['Left','Altitude','Right'],create:airlift
};

// Sky color and the water's reflection share one sun direction. Both are
// generated in world space so swells pass under the aircraft as they fly.
const vertexShader=`
  varying vec3 vWorld;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    vWorld=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`;
const shared=`
  varying vec3 vWorld;
  uniform float uTime;
  uniform float uBass;
  float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*.1031);
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
    vec2 f=fract(p),g=f*f*(3.-2.*f),i=floor(p);
    return mix(mix(hash(i),hash(i+vec2(1,0)),g.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1)),g.x),g.y);
  }
  vec3 dawn(vec3 ray){
    vec3 sun=normalize(vec3(.248,.127,-1.));
    float d=length(ray-sun);
    float y=max(0.,ray.y);
    vec3 horizon=vec3(.99,.455,.187);
    vec3 sky=mix(horizon,vec3(.323,.133,.205),smoothstep(.0,.25,y));
    sky=mix(sky,vec3(.026,.078,.159),smoothstep(.18,.55,y));
    vec2 p=ray.xz/max(.045,y)*vec2(1.4,3.1)+vec2(.011*uTime,0.);
    float cloud=noise(p)*.62+noise(p*2.3)*.26+noise(p*6.2)*.12;
    float veil=smoothstep(.42,.75,cloud)*smoothstep(.05,.28,y);
    sky=mix(sky,vec3(.065,.066,.114),veil*.76);
    sky+=vec3(.96,.21,.05)*exp(-d*6.);
    sky+=vec3(1.,.82,.375)*(1.-smoothstep(.044,.047,d));
    return sky;
  }`;
const skyShader=shared+`
  void main(){
    gl_FragColor=vec4(dawn(normalize(vWorld-cameraPosition)),1.);
    #include <colorspace_fragment>
  }`;
const seaShader=shared+`
  uniform vec3 uLead;
  uniform vec3 uBeacon;
  void main(){
    vec3 view=normalize(vWorld-cameraPosition);
    vec2 p=vWorld.xz*vec2(.43,1.86);
    float wash=distance(vWorld.xz,uLead.xz);
    float ripple=sin(wash*3.8-uTime*8.)*exp(-wash*.112)*(.55+.21*uBass);
    float wave=noise(p+vec2(.4,.37)*uTime)*.64+noise(p*2.26-uTime*.54)*.36-.5+ripple;
    vec3 reflected=normalize(vec3(view.x+.23*wave,-view.y+.32*wave,view.z));
    vec3 water=mix(vec3(.007,.044,.064),dawn(reflected),.028+.31*pow(1.+view.y,4.));
    water+=vec3(.15,.29,.32)*smoothstep(.26,.66,wave);
    float mark=length((vWorld.xz-uBeacon.xz)*vec2(1.,.34));
    water+=vec3(.02,.39,.35)*exp(-.21*mark)*(.6+wave);
    float haze=smoothstep(100.,450.,distance(cameraPosition,vWorld));
    gl_FragColor=vec4(mix(water,vec3(.71,.32,.18),haze),1.);
    #include <colorspace_fragment>
  }`;
function landscape(w){
  const {scene,box,drum,peak,tube,orb,glow,batch}=w;
  const uniforms={uTime:{value:0},uBass:{value:0},
    uLead:{value:new T.Vector3()},uBeacon:{value:new T.Vector3()}};
  const sky=new T.Mesh(new T.SphereGeometry(950,28,14),
    new T.ShaderMaterial({vertexShader,fragmentShader:skyShader,uniforms,side:T.BackSide,depthWrite:false}));
  const water=new T.Mesh(new T.PlaneGeometry(1300,1650),
    new T.ShaderMaterial({vertexShader,fragmentShader:seaShader,uniforms}));
  water.rotation.x=-Math.PI/2;water.position.set(0,-.16,-338);scene.add(water,sky);
  // Dedicated seeded stream, so all mobile and desktop replays see the same shoreline.
  let seed=950809;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const world=group(scene);
  for(const side of [-1,1]){
    box(world,steel,side*97,-2,-298,48,9,744);
    box(world,iron,side*73,3,-298,1,.5,744);
    for(let j=0;j<80;j++){
      const z=19-j*8.5;
      const x=side*(74+random()*3);
      box(world,iron,x,1.48,z,2,6,1.7);
      box(world,orange,x,4.54,z,1,.18,1,true);
      // Pine silhouettes line the high bank beyond the house.
      const height=5+random()*16;
      const pine=(px,pz,h)=>{
        const radius=.33*h;
        for(let layer=0;layer<3;layer++){
          peak(world,[0x102627,0x193131,0x214342][layer],px,2+h*(.38+layer*.19),pz,
            radius*(.98-layer*.195),h*(.56-layer*.028));
        }
      };
      pine(side*(91+random()*22),z,height);
      if(j%2===0) {
        const y=4+random()*7;
        const n=side*(78+random()*4);
        if(side>0 || z<-178 || z>-70) pine(n,z,y);
      }
    }
    // Channel markers pass closer to the player, for a reliable sense of speed.
    for(let j=0;j<27;j++){
      const z=-54-j*22, x=side*20;
      drum(world,iron,x,.37,z,.62,1.1);
      drum(world,side<0?scarlet:aqua,x,.94,z,.38,.3,true);
      drum(world,steel,x,1.36,z,.07,.68);
    }
  }
  // The mansion faces the flood channel. A lit porch and mansard roof mark
  // the last occupied building before the dead zone.
  const house=group(world,-81,2.6,-116);
  house.rotation.y=Math.PI/2;
  box(house,0x654642,0,8,0,68,16,24);
  box(house,0xad8370,0,15.4,0,70,1.4,25);
  box(house,iron,0,18,0,71,5,26);
  for(let i=-7;i<=7;i++){
    for(const y of [4.9,11.5]){
      box(house,iron,i*4.25,y,12.12,2.75,4.9,.42);
      box(house,i%3?0xffbe72:orange,i*4.25,y,12.4,2.3,4.2,.13,true);
      box(house,steel,i*4.25,y,12.56,.15,4.23,.13);
      box(house,steel,i*4.25,y,12.56,2.3,.14,.13);
    }
    drum(house,0xcfaa8a,i*4.25,7.6,15,.45,15);
  }
  box(house,0xa0856b,0,15.7,14,70,1.1,5);
  for(const i of [-1,0,1]){
    const x=i*32;
    drum(house,0x7f605e,x,9,4,7.1,18);
    drum(house,0x462d2c,x,20,4,6.4,5);
    peak(house,black,x,28.4,4,8,12);
    drum(house,black,x,36,4,.12,4);
    orb(house,scarlet,x,38,4,.33,.33,.33,true);
    glow(house,scarlet,x,38,4,6);
    for(let j=0;j<12;j++){
      const ang=j*TAU/12;
      box(house,orange,x+Math.cos(ang)*6.4,20,4+Math.sin(ang)*6.4,1,3,1,true);
    }
  }
  // Iron lattice suspension bridge over the supply route, beyond beacon 8.
  const bridge=group(world,0,0,-593);
  for(const x of [-50,50]){
    for(const z of [-7,7]){
      box(bridge,0x402c34,x,40,z,4.3,80,4.1);
      box(bridge,scarlet,x,80,z,1.2,1,1.2,true);
      for(let j=0;j<8;j++)
        tube(bridge,iron,[x,j*10,z],[x,(j+1)*10,-z],.68);
    }
  }
  box(bridge,iron,0,40,0,260,5,18);
  for(let i=-24;i<24;i++){
    const x=i*5, y=49+29*Math.pow(Math.sin(x*Math.PI/100),2);
    const y2=49+29*Math.pow(Math.sin((x+5)*Math.PI/100),2);
    tube(bridge,black,[x,y,7],[x+5,y2,7],.64);
    box(bridge,iron,x,(y+41)/2,7,.32,y-41,.32);
    box(bridge,ivory,x,42.6,7,.6,.6,.6,true);
  }
  for(let i=-26;i<27;i++){
    const x=i*10,z=-665-random()*68,h=14+random()*59;
    box(world,iron,x,h/2,z,9+random()*8,h,17);
    if(i%4===0){
      drum(world,black,x,h+6,z,.35,15);
      orb(world,scarlet,x,h+13,z,.57,.55,.55,true);
    }
    for(let k=0;k<h/4;k++)
      box(world,orange,x+random()*4,1+4*k,z+8.6,random()*3+.6,.53,.2,true);
  }
  batch(world);
  return (camera,f,bass)=>{
    const s=f.kernel.state, b=beacons[Math.min(7,f.passed)];
    uniforms.uTime.value=f.t;
    uniforms.uBass.value=bass;
    uniforms.uLead.value.set(s[0],s[1],s[2]);
    uniforms.uBeacon.value.set(b.x,b.y,b.z);
    sky.position.copy(camera.position);
  };
}

// Real elevations are used only outside the fictional moat. At the retaining
// wall blend from the levelled apron to the local terrain. No height samples
// are substituted into the simulation or treated as surveyed pad data.
function terrain(w){
  const banks=group(w.scene);
  const mat=new T.MeshPhongMaterial({color:0x264338,flatShading:true,side:T.DoubleSide});
  const grids=[-1,1].map(side=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(400,820,20,41),mat);
    mesh.geometry.rotateX(-Math.PI/2);
    mesh.position.set(side*303,0,-304);
    banks.add(mesh);
    return mesh;
  });
  banks.visible=false;
  return surface=>{
    banks.visible=false;
    if(typeof surface!=='function') return;
    const origin=surface(0,0);
    if(!Number.isFinite(origin)) return;
    let valid=0;
    for(const grid of grids){
      const p=grid.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)+grid.position.x, z=p.getZ(i)+grid.position.z;
        const sample=surface(x,z);
        if(Number.isFinite(sample)) valid++;
        const relative=Number.isFinite(sample)?sample-origin:2.4;
        p.setY(i,2.4+smooth((Math.abs(x)-103)/40)*(relative-2.4));
      }
      p.needsUpdate=true;
      grid.geometry.computeVertexNormals();
      grid.geometry.computeBoundingSphere();
    }
    banks.visible=valid>0;
  };
}

function airlift(renderer){
  const w=workshop(renderer),f=createFlight();
  const {scene,camera,ring,box,glow,batch,style}=w;
  scene.background=new T.Color(0xe8b086);
  scene.fog=new T.FogExp2(0xc38970,.00385);
  scene.add(new T.HemisphereLight(0xffefe1,0x8fa6c4,1.42));
  light(scene,0xffb366,3.45,2,4,-8);
  light(scene,0xb1daff,1.35,4,7,4);
  const dawn=landscape(w),setSurface=terrain(w);
  const fleet=Array.from({length:8},(_,i)=>helicopter(w,i,f));
  const gates=beacons.map((b,i)=>{
    const g=group(scene,b.x,b.y+1.44,b.z);
    const rim=ring(g,aqua,0,0,0,5.2,.142,true);
    const ticks=group(g);
    for(let j=0;j<16;j++){
      const a=j*TAU/16;
      const l=j%4?.44:.95;
      const x=Math.sin(a)*(5.45+l*.5),y=Math.cos(a)*(5.45+l*.5);
      box(ticks,j%4?ivory:orange,x,y,0,.22,l,.16,true).rotation.z=-a;
      if(j%4===0) glow(ticks,aqua,x,y,.25,4);
    }
    batch(ticks);
    return ()=>{
      const ahead=i-f.passed;
      g.visible=(ahead===0 || ahead===1);
      ticks.visible=ahead===0;
      ticks.rotation.z=.3*f.t;
      const matching=f.high===b.high && f.lane===b.lane;
      rim.material=style(ahead?0x668a96:matching?aqua:orange,true);
      rim.scale.setScalar(1+.011*Math.cos(3.3*f.t));
    };
  });
  return {step:f.step,cover(){
    const gate=beacons[f.passed];if(!gate)return '';
    f.lane=gate.lane;f.high=gate.high;return 'Crew lined up the next beacon';
  },status(){
    const s=f.kernel.state;
    return {...f.status(),lane:f.lane+1,gpsOffset:[s[0],s[1],s[2]],serial:f.passed,
      event:!f.passed?'':f.good?'radio':'hit',hit:f.good?0:f.flash,flash:f.good?f.flash*.5:0,
      detail:(3-f.misses)+' tries  /  '+s[1].toFixed(1)+' m'};
  },setSurface,dispose:w.dispose,draw(aspect,bass=0){
    const s=f.kernel.state;
    for(const move of fleet) move();
    for(const guide of gates) guide();
    const intro=1-smooth(f.t/4), bob=.13*Math.sin(f.t*1.65);
    const portrait=smooth((1.14-aspect)/.68);
    camera.fov=51+portrait*12;
    camera.position.set(s[0]*.64+intro*(8-portrait*5),s[1]+8.25+bob+intro*2,
      s[2]+20+portrait*6+intro*2);
    camera.lookAt(s[0]*.55-intro*(5-portrait*4),s[1]+.65,s[2]-13);
    dawn(camera,f,bass);
    w.render(aspect);
  }};
}
