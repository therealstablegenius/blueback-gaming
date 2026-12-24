// A mandatory second stage inside Blueback's original Underground tunnel.
// All controls are edge-triggered. Lane indices are independent of rendering.
import * as T from '/casino-floor/three.module.js';
import {createProceduralCave} from '/casino-floor/underground-cave.js';
import {studio,infected} from './infected.js';

const route=[
  'W1 C0 W2 C2 W0',
  'G0 W2 G1 G2 W0 W1',
  'T2 W0 W2 T1 W1 T0 W2',
  'W1 G0 C2 W2 C1 G2 W0 C0',
  'T0 G2 W1 T1 G0 W2 T2 W0 G1',
  'C2 W0 T1 C0 W2 C1 T0 W1 C2 T2',
  'G1 W0 C2 T2 G0 W1 T0 C1 G2 W2 C0',
  'W2 T0 G1 C1 W0 T2 C0 G2 W1 C2 G0 T1'
];
const species={W:'Walker',C:'Crow',G:'Goat',T:'Tiger'};
const lanes=['LEFT','CENTER','RIGHT'], laneX=i=>(i-1)*2.21;
const cyan=0x47ffeb, gold=0xffad3b, red=0xff3933, bone=0xfff3ce,steel=0x34485d;
const reach=3.6;
function wave(act){
  let time=0;
  return route[act-1].split(' ').map(([type,digit],i)=>{
    if(i)time+=i===1?.72:(2.04-act*.083)*(i%4===3?.68:i%4===0?1.32:1);
    const d=i===0?6.4:11+.84*((act+i)%4);
    return {i,kind:species[type],lane:+digit,d,start:time,life:0,death:-1,attack:0};
  });
}
function speed(e,act){
  const extra=(1+(act-1)*.054)*(e.profile?.pace()??1);
  if(e.kind==='Goat')return extra*(e.d>6?1.82:4.46);
  if(e.kind==='Tiger')return extra*(Math.sin(5*e.life)>0?2.1:4.28);
  if(e.kind==='Crow')return extra*(e.d>4.4?3.93:2.78);
  return extra*(1.92+.33*Math.cos(e.life*5));
}

// A wet rail bed sits just over the original cave floor. Light streaks use
// the same world coordinates as the moveable aim lane and the wall lamps.
function railBed(k,scene,accent){
  const uniforms={clock:{value:0},aimX:{value:0},lightTint:{value:new T.Color(accent)}};
  const mat=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 world;
      void main(){
        vec4 v=modelMatrix*vec4(position,1.);
        world=v.xyz;
        gl_Position=projectionMatrix*viewMatrix*v;
      }`,
    fragmentShader:`varying vec3 world;
      uniform float clock; uniform float aimX; uniform vec3 lightTint;
      float rand(vec2 v){
        vec3 d=fract(v.xyx*.1031);
        d+=dot(d,d.yzx+33.33);
        return fract((d.x+d.y)*d.z);
      }
      float noise(vec2 p){
        vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
        return mix(mix(rand(a),rand(a+vec2(1,0)),b.x),
                   mix(rand(a+vec2(0,1)),rand(a+vec2(1)),b.x),b.y);
      }
      void main(){
        vec2 p=world.xz;
        float n=noise(p*3.)*.6+noise(p*16.)*.4;
        float wet=noise(p*vec2(2.,27.)+vec2(.0,.18*clock))-.5;
        float grain=noise(p*vec2(7.,65.)-clock*.07);
        float x=p.x+wet*.34+n*.13-.065;
        float side=abs(abs(x)-3.58);
        float edge=abs(abs(x-aimX)-.87);
        float joins=step(.986,fract(p.y*.61));
        vec3 c=vec3(.014,.021,.03)*(.34+n*1.59)*(1.-.62*joins);
        c+=lightTint*.097/(.13+side*side)*grain;
        c+=vec3(.002,.044,.043)*(.44+wet+grain)/(.11+edge*edge);
        c+=vec3(.072,.045,.025)*smoothstep(.18,.27,.38-abs(x))*grain;
        c+=vec3(.041,.045,.047)*smoothstep(.5,.88,n+.23*wet);
        gl_FragColor=vec4(mix(c,vec3(.007,.015,.033),smoothstep(5.,19.,-p.y)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const floor=k.mesh(scene,new T.PlaneGeometry(10.5,30),mat,0,.009,-4);
  floor.rotation.x=-Math.PI/2;
  return (t,x)=>{uniforms.clock.value=t;uniforms.aimX.value=x;};
}

export function createFight(renderer,act,people=null){
  if(!Number.isInteger(act)||act<1||act>8) throw new RangeError('Cave 1–8 required');
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(46,1,.075,100);
  const k=studio(scene), {mesh,group,box,lump,rod,batch,paint}=k;
  const cave=createProceduralCave(scene,5+act);
  cave.mesh.position.set(0,3.2,7.8);
  cave.mesh.rotation.y=.312;
  cave.mesh.scale.set(1.18,1,1);
  // Preserve the original geometry and crystals. Lights beyond the turn
  // never reach the encounter and are excluded from the mobile light budget.
  cave.mesh.traverse(child=>{if(child.isPointLight&&child.position.z< -24)child.visible=false;});
  scene.background=new T.Color(0x071119);
  scene.fog=new T.FogExp2(0x132133,.046);
  const accent=[0x5ceac2,0xffae33,0xe095ff,0xf65d4b,0xe2ca78,0x47a7ff,0x9ee34f,0x66ffdc][act-1];
  const water=railBed(k,scene,accent);
  // Position the imported cave's crystals outside the three playable lanes.
  cave.mesh.updateMatrixWorld(true);
  for(const child of cave.mesh.children){
    if(child.isMesh && child.material?.emissiveIntensity===.8){
      const p=child.getWorldPosition(new T.Vector3());
      p.x=Math.sign(p.x)*4.27;
      child.position.copy(cave.mesh.worldToLocal(p));
    }
  }
  const rim=new T.PointLight(accent,110,20), key=new T.PointLight(0xffa365,55,15);
  rim.position.set(-2.4,3.8,-7);key.position.set(3.2,3.4,1);
  const fill=new T.DirectionalLight(0xecd9bb,1.62);fill.position.set(1,6,7);
  scene.add(rim,key,fill,new T.HemisphereLight(0xd4e5ff,0x4a4149,.97));
  const dust=new T.BufferGeometry(),points=[];
  for(let i=0;i<180;i++)points.push(4.26*Math.sin(73.2*i),2.62+Math.sin(i*34.8)*2.32,-7+9*Math.cos(i*6.69));
  dust.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const motes=new T.Points(dust,new T.PointsMaterial({size:.026,color:bone,opacity:.49,transparent:true,depthWrite:false}));
  scene.add(motes);
  const hall=group();
  for(const side of [-1,1]){
    for(let j=0;j<5;j++){
      const z=1.4-j*4.1;
      box(hall,0x203038,side*3.96,1.75,z,.25,3.52,.24);
      box(hall,accent,side*3.8,2.64,z,.13,1.3,.14,true);
      rod(hall,steel,[side*3.96,3.38,z],[side*2.17,5.69,z],.19);
      box(hall,0x292720,side*3.82,.38,z,.7,.8,.72);
      box(hall,gold,side*3.82,.64,z,.73,.1,.75,true);
    }
    for(let j=0;j<44;j++){
      const s=.13+.16*Math.cos(j*4.21)**2;
      lump(hall,0x4b4d54,side*(3.61+.42*Math.sin(j)),.027,2-j*.44,s,s*.79,s*1.08);
    }
    for(let j=0;j<4;j++)box(hall,steel,side*4.1,1.24+j*.31,-7,.11,.1,20);
    box(hall,0x687b87,side*1.1,.03,-6,.049,.016,16);
    for(let j=0;j<18;j++)box(hall,0xfcc571,side*3.17,.053,1.3-j*.84,.11,.04,.36,true);
  }
  for(let j=0;j<5;j++){
    box(hall,steel,0,5.72,1.4-j*4.1,4.5,.42,.35);
    box(hall,0xffd78a,0,5.49,1.4-j*4.1,1.73,.07,.17,true);
  }
  // Delineate the cyan firing lane and the reach of the blade.
  for(let i=0;i<3;i++){
    const x=laneX(i);
    for(const sign of [-1,1]){
      box(hall,gold,x+sign*.66,.058,-reach,.69,.031,.09,true);
      box(hall,steel,x+sign*.85,.048,-6.3,.04,.013,14.6);
    }
  }
  batch(hall);
  const aim=group();
  for(const sign of [-1,1]){
    box(aim,cyan,sign*.87,.072,-6.34,.044,.025,14.2,true);
    rod(aim,cyan,[sign*.4,.08,-.73],[0,.08,-1.04],.047,true);
  }
  for(let i=0;i<3;i++)
    box(aim,cyan,0,.075,-1.4-i*.53,.084,.028,.29,true);
  batch(aim);
  const reticle=group();
  for(let i=0;i<4;i++){
    const tick=group(reticle);tick.rotation.z=i*Math.PI/2;
    box(tick,cyan,0,.41,0,.225,.045,.04,true);
  }
  const shadowGeo=new T.CircleGeometry(.62,16);
  const shadowMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x000000,opacity:.62});
  const ringGeo=new T.TorusGeometry(.64,.034,5,30);
  const enemies=wave(act);
  for(const e of enemies){
    e.profile=people?.pick?.(act,e.kind);
    e.rig=infected(k,e.kind,e.i,e.profile?.entity);
    e.rig.root.userData.entityId=e.profile?.entity.id;
    e.rig.root.visible=false;
    const shade=mesh(e.rig.root,shadowGeo,shadowMat,0,.027,0,.98,e.kind==='Walker'?.88:1.4,1);
    shade.rotation.x=-Math.PI/2;
    e.marker=mesh(scene,ringGeo,gold,0,0,0,1,1,1,true);
    e.marker.rotation.x=-Math.PI/2;
    e.marker.visible=false;
  }

  // Short bow with limb tips, nock and string. The arrow is a separate
  // moving object and retains its lane when aiming changes after release.
  const sparks=group();
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,rad=.4+(i%3)*.15;
    box(sparks,i%3?gold:cyan,rad*Math.cos(a),rad*Math.sin(a),.04*i,
      .14,.038,.05,true).rotation.z=a;
  }
  batch(sparks);
  let sparkAge=0;
  const bow=group(),shaft=group();
  for(const s of [-1,1]){
    rod(bow,0xaa7136,[s*.096,0,0],[s*.56,.12,-.12],.054);
    rod(bow,bone,[s*.56,.12,-.12],[s*.93,.192,.153],.038);
    rod(bow,cyan,[s*.93,.192,.153],[0,0,.51],.012,true);
    box(bow,steel,s*.186,.04,-.029,.096,.111,.137);
    box(shaft,gold,s*.051,0,.47,.065,.053,.21,true).rotation.y=s*.27;
  }
  rod(bow,steel,[-.14,0,0],[.14,0,0],.084);
  rod(shaft,cyan,[0,0,.61],[0,0,-.26],.033,true);
  rod(shaft,bone,[0,0,-.21],[0,0,-.56],.099,true,true);
  batch(bow);batch(shaft);
  const blade=group(),grip=group(blade);
  rod(grip,steel,[0,0,.17],[0,0,-.51],.062);
  box(grip,gold,0,0,-.46,.42,.083,.065,true);
  box(grip,0xc5deff,0,0,-1.49,.158,.059,2.03,true);
  rod(grip,bone,[0,0,-2.47],[0,0,-2.98],.089,true,true);
  box(grip,cyan,.073,.034,-1.52,.031,.028,1.87,true);
  batch(grip);
  const arcMat=paint(new T.MeshBasicMaterial({color:cyan,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false}));
  const arc=mesh(blade,new T.RingGeometry(2.15,2.76,37,1,.78,1.58),arcMat,0,0,-.1);
  arc.rotation.x=-Math.PI/2;

  let t=0,lane=1,hp=4,cleared=0,serial=0,event='',hit=0,flash=0;
  let team;
  let shot=null,arrowCool=0,bladeCool=0,bladeLane=1,bladeHeight=1.19;
  let result='',finish=0,notice='',until=0;
  const active=e=>t>=e.start&&e.death<0;
  function first(track){
    let target=null;
    for(const e of enemies)if(active(e)&&(track===undefined||e.lane===track)&&(!target||e.d<target.d))target=e;
    return target;
  }
  function cue(id,word='',length=.28){event=id;serial++;notice=word;until=t+length;}
  function clear(e,by,share=true){
    if(!active(e))return;
    if(share)team?.kill(e.i);
    e.death=0;cleared++;flash=.4;
    sparkAge=.22;
    sparks.position.set(laneX(e.lane),e.rig.height,-e.d+e.rig.snout);
    const name=e.profile?.entity.name;
    cue('radio',by+' · '+(name&&e.kind==='Walker'?name.replace(/^Infected /,''):e.kind));
    if(cleared===enemies.length)finish=.91;
  }
  function update(dt,c){
    if(result)return;
    sparkAge=Math.max(0,sparkAge-dt);
    t+=dt;hit=Math.max(0,hit-dt*2.18);flash=Math.max(0,flash-dt*1.94);
    arrowCool=Math.max(0,arrowCool-dt);bladeCool=Math.max(0,bladeCool-dt);
    for(const e of enemies)if(e.death>=0)e.death+=dt;
    if(finish>0){
      finish-=dt;
      if(finish<=0)result='won';
      return;
    }
    lane=Math.max(0,Math.min(2,lane+Number(!!c.pressRight)-Number(!!c.pressLeft)));
    const target=first(lane);
    if(c.pressBlade&&!bladeCool){
      bladeCool=.4;bladeLane=lane;
      bladeHeight=target?.rig.height??1.22;
      if(target&&target.d<=reach)clear(target,'Blade');
      else cue('pulse','Blade · Get closer',.31);
    }else if(c.pressAction&&!arrowCool){
      arrowCool=.7;
      shot={lane,d:-.56,height:target?.rig.height??1.35,range:target?.d??14};
      cue('arrow');
    }
    if(shot){
      const from=shot.d;
      shot.d+=dt*30;
      const e=first(shot.lane);
      if(e&&from<=e.d-e.rig.snout+.12&&shot.d>=e.d-e.rig.snout-.35) {
        clear(e,'Arrow');shot=null;
      } else if(shot.d>16.8)shot=null;
    }
    for(const e of enemies){
      if(!active(e))continue;
      if(e.assisted){clear(e,e.assisted,false);continue}
      e.life+=dt;
      e.d=Math.max(1.29,e.d-speed(e,act)*dt);
      if(e.d<=1.29){
        e.attack+=dt;
        if(e.attack>(e.kind==='Walker'?1.04:.83)){
          e.attack=-.47;e.d=2.64;
          hp--;hit=1;
          cue('hit',e.kind+' hit · '+hp+' HP',.32);
          if(!hp){result='lost';break;}
        }
      }
    }
  }
  function step(dt,c={}){
    if(!Number.isFinite(dt)||dt<=0)return;
    const stepSize=1/60;
    let elapsed=0;
    while(elapsed<dt&&!result){
      const h=Math.min(stepSize,dt-elapsed);
      update(h,elapsed===0?c:{});
      elapsed+=h;
    }
  }
  function status(){
    const next=first(),hpText=hp+' HP',ready=arrowCool>0?'Arrow '+(Math.ceil(10*arrowCool)/10).toFixed(1)+'s':'Arrow ready';
    const tip=next?lanes[next.lane]+' · '+next.kind+' · '+(next.d<=reach?'Blade!':Math.ceil(next.d)+' m'):'Next wave';
    const message=result==='lost'?'The line broke. Defend the closest lane first.':
      result==='won'?'Cave '+act+' clear · All infected down':
      finish>0?'Passage clear':t<until&&notice?notice:tip;
    return {progress:cleared/enemies.length,metric:cleared+' / '+enemies.length,
      message,result,serial,event,hit,flash,detail:hpText+' / '+ready,
      hp,lane,arrowCool,bladeCool,targetId:first(lane)?.profile?.entity.id??null};
  }
  function draw(aspect,bass=0){
    const x=laneX(lane),focus=first(lane);
    const narrow=Math.max(0,Math.min(1,(1.23-aspect)*1.25));
    const fov=48+narrow*26;
    const dist=Math.max(5.48,3.48/(aspect*Math.tan(fov*Math.PI/360))+.92);
    camera.position.set(.052*x,2.44+narrow*.56+hit*.2,dist);
    camera.lookAt(0,1.23,-4);
    camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();
    key.intensity=53+hit*39;
    rim.intensity=106+39*bass+13*Math.cos(3*t);
    aim.position.x=x;
    sparks.visible=sparkAge>0;
    sparks.scale.setScalar(1.55-5.6*sparkAge);
    sparks.rotation.z=sparkAge*1.3;
    motes.position.set(.17*Math.sin(t),.23*Math.cos(t*.83),0);
    water(t,x);
    reticle.visible=false;
    for(const e of enemies){
      const shown=t>=e.start&&e.death<1.05;
      e.rig.root.visible=shown;
      e.marker.visible=shown&&e.death<0;
      if(!shown)continue;
      e.rig.root.position.set(laneX(e.lane),0,-e.d);
      const height=e.rig.pose(e.life,e.d,e.death,Math.max(0,e.attack)*1.3);
      if(e.death>=0)continue;
      e.marker.position.set(laneX(e.lane),.094,-e.d);
      e.marker.material=paint(e.d<2.35?red:e.d<=reach?gold:e===focus?cyan:0x7b4642,true);
      e.marker.scale.setScalar(e.d<=reach?1+.15*Math.cos(13*t):1);
      if(e===focus){
        reticle.visible=true;
        reticle.position.set(x,height,-e.d+e.rig.snout+.47);
        reticle.rotation.z=.3*t;
        reticle.scale.setScalar(e.kind==='Walker'?.88:1.16);
      }
    }
    bow.position.set(x,.78-.18*arrowCool,.68);
    bow.rotation.z=.105*Math.sin(1.81*t);
    shaft.visible=!!shot||arrowCool===0;
    if(shot){
      const s=Math.min(1,(shot.d+.56)/(shot.range+.56));
      shaft.position.set(laneX(shot.lane),.84+(shot.height-.84)*s+.245*Math.sin(s*Math.PI),-shot.d);
      shaft.rotation.x=Math.atan2(shot.height-.84+.77*Math.cos(s*Math.PI),shot.range+.56);
    }else{shaft.position.set(x,.84,.62);shaft.rotation.x=.04;}
    const swing=1-bladeCool/.4;
    blade.visible=bladeCool>0;
    blade.position.set(laneX(bladeLane),bladeHeight,.22);
    grip.rotation.y=(swing-.5)*2.7;
    arcMat.opacity=.52*Math.sin(Math.PI*swing);
    renderer.render(scene,camera);
  }
  return {step,status,draw,dispose:k.dispose,
    team(c){team=c},
    receiveKill(i,id){
      const e=enemies[i];
      if(!e||e.death>=0||e.assisted||result)return false;
      e.assisted='P'+id;
      if(active(e))clear(e,e.assisted,false);
      return true;
    },
    cover(){
      const e=first();
      if(e){clear(e,'Cover',false);return 'Cover took down a '+e.kind.toLowerCase()}
      hp=Math.min(4,hp+1);return 'Health • '+hp+' HP';
    }
  };
}
