import {T,TAU,smooth,ivory,orange,aqua,scarlet,steel,iron,black,group,light,fixture,workshop} from './hangar-kit.js';

export default {
  title:'The Last Bulkhead',location:'Cave 8 · Freight ascent',
  brief:'Turn the cyan needle into the moving amber window and tap Lock when the rim turns cyan. Clear five seals in 45 seconds before three misses jam the lift.',
  radio:'That crate goes with you. Lock each seal and ride the lift to the moat.',
  goal:'Open five seals',keys:['Left','Lock','Right'],create:freight
};

// The amber indexing window moves independently from the cyan pointer.
// Shortest angular distance keeps the active window continuous across noon.
export function createLock() {
  const s={angle:0,target:1.4,time:45,level:0,misses:0,flash:0,ride:0,elapsed:0,result:''};
  const drift=[.20,-.32,.42,-.50,.62];
  const error=()=>Math.atan2(Math.sin(s.target-s.angle),Math.cos(s.target-s.angle));
  const aligned=()=>Math.abs(error())<=.36-.027*Math.min(s.level,4);
  s.aligned=aligned;
  s.step=(dt,c)=>{
    if(s.result) return;
    s.elapsed+=dt;
    s.time=Math.max(0,s.time-dt);
    s.flash=Math.max(0,s.flash-dt);
    if(s.ride>0){
      s.ride=Math.max(0,s.ride-dt);
      if(!s.ride && s.level===5) s.result='won';
      return;
    }
    if(!s.time){s.result='lost';return;}
    s.target+=dt*drift[s.level];
    const dir=(c.right||c.pressRight?1:0)-(c.left||c.pressLeft?1:0);
    if(dir) s.angle+=dir*((c.pressRight||c.pressLeft)?Math.max(.095,dt*2.24):dt*2.24);
    if(c.pressAction && s.flash===0){
      if(aligned()){
        s.last='radio';s.level++;
        s.ride=.9;
        if(s.level<5) s.target=s.angle+[0,-2.15,2.7,-1.94,2.29][s.level];
      }else{
        s.last='hit';s.flash=.64;
        if(++s.misses>=3) s.result='lost';
      }
    }
  };
  s.status=()=>{
    const hint=s.result==='won'?'Freight lift clear. Head for the moat.':
      s.result==='lost'?(s.misses===3?'Lock jammed.':'The shaft flooded.'):
      s.ride?'Lift rising':s.flash?'Miss • '+(3-s.misses)+' strikes left':
      aligned()?'Aligned • Lock now':error()>0?'Turn right':'Turn left';
    return {progress:s.level/5, metric:s.level+' / 5',
      message:s.result?hint:hint+' · '+Math.ceil(s.time)+' s',result:s.result,
      serial:s.level+s.misses,event:s.last||'',hit:s.flash,flash:s.ride*.4,detail:(3-s.misses)+' tries left'};
  };
  return s;
}

function freight(renderer){
  const w=workshop(renderer),s=createLock();
  const {scene,camera,box,tube,drum,ring,orb,glow,batch,style}=w;
  scene.background=new T.Color(0x0a131d);
  scene.fog=new T.FogExp2(0x152632,.022);
  scene.add(new T.HemisphereLight(0xcbe8ff,0x353947,1.34));
  light(scene,0xc3dbff,1.9,5,8,6);
  const redLight=fixture(scene,0xff4726,38,-3,2,3,11);
  const rim=fixture(scene,0x35deff,40,3,-2,3,14);
  const lift=group(scene),shaft=group(scene);
  for(const side of [-1,1]){
    const c=side<0?orange:aqua;
    for(let i=0;i<4;i++){
      const x=side*(4.7+i*.53);
      drum(shaft,i%2?steel:iron,x,0,-.25,i%2?.17:.27,74);
      for(let j=0;j<18;j++) drum(shaft,i%2?iron:steel,x,-10+j*3.5,-.25,i%2?.22:.31,.15);
    }
    for(let i=0;i<15;i++){
      const y=-9+3*i;
      box(shaft,iron,side*5.5,y,-1.1,5,.23,.5);
      box(shaft,c,side*4.95,y,0,.12,1.8,.14,true);
      tube(shaft,steel,[side*4.9,y,-.6],[side*7,y+3,-.6],.15);
    }
    box(lift,black,side*3.76,0,0,.35,10,.6);
    box(lift,steel,side*3.78,0,.33,.17,10,.08);
    for(let i=-2;i<=2;i++){
      box(lift,iron,side*3.8,i*1.8,.35,.56,1.54,.22);
      box(lift,c,side*3.8,i*1.8,.5,.095,1.1,.06,true);
      glow(lift,c,side*3.8,i*1.8,.65,2,3.2);
    }
    box(lift,steel,side*3.25,0,-.23,.5,8.8,.33);
    for(let i=0;i<20;i++)
      box(lift,i%2?0xf2b85c:iron,side*3.25,(i-9.5)*.42,0,.42,.42,.05).rotation.z=.28;
  }
  box(lift,iron,0,0,-.65,7.9,12,.74);
  for(let i=-5;i<=5;i++){
    box(lift,i%2?0x283b48:0x263745,0,i,-.22,6,.94,.13);
    for(const side of [-1,1]) orb(lift,steel,side*2.93,i,-.10,.045);
  }
  for(const sign of [1,-1]){
    box(lift,black,0,sign*3.6,.1,8,.37,.62);
    for(const x of [-2,0,2]) {
      box(lift,sign<0?orange:ivory,x,sign*3.6,.44,1.55,.06,.03,true);
      glow(lift,sign<0?orange:ivory,x,sign*3.6,.52,3,1.2);
    }
  }
  function disc(p,c,r,z,d=.12,on=false){
    const v=drum(p,c,0,0,z,r,d,on);v.rotation.x=Math.PI/2;return v;
  }
  disc(lift,black,3.05,-.02,.18);
  disc(lift,steel,2.9,.08,.17);
  disc(lift,iron,2.68,.19,.15);
  disc(lift,black,2.4,.26,.16);
  disc(lift,0x344b59,1.78,.34);
  for(let i=0;i<72;i++){
    const a=i*TAU/72, x=Math.sin(a), y=Math.cos(a);
    box(lift,i%6===0?ivory:0x718a94,x*2.51,y*2.51,.33,i%6===0?.05:.025,i%6===0?.22:.115,.035,true).rotation.z=-a;
    if(i%2===0) tube(lift,0x14222b,[x*2.79,y*2.79,.2],[x*2.79,y*2.79,.33],.067);
    if(i%6===0){
      box(lift,iron,x*1.36,y*1.36,.43,.53,.73,.09).rotation.z=-a+.22;
      box(lift,steel,x*1.42,y*1.42,.50,.09,.57,.08).rotation.z=-a+.22;
    }
  }
  for(const [r,z,c,b] of [[3,.07,iron,.09],[2.69,.22,black,.035],[2.37,.37,steel,.045],[1.81,.4,iron,.07],[1.12,.5,black,.065],[.85,.55,steel,.12]]) ring(lift,c,0,0,z,r,b);
  disc(lift,black,.78,.53,.12);
  batch(lift);batch(shaft);
  const lamps=Array.from({length:5},(_,i)=>orb(scene,steel,(i-2)*.239,0,.68,.085));
  const pointer=group(scene,0,0,.64),target=group(scene,0,0,.46);
  box(pointer,aqua,0,1.98,0,.058,.96,.055,true);
  tube(pointer,ivory,[0,1.63,0],[0,2.02,0],.135,true,true);
  orb(pointer,ivory,0,2.16,.02,.08,.08,.08,true);
  glow(pointer,aqua,0,2.12,.12,1.2);
  const windowParts=[];
  for(let i=0;i<5;i++){
    const half=.36-.027*i;
    const sector=new T.Mesh(new T.RingGeometry(1.87,2.32,24,1,Math.PI/2-half,half*2),style(orange,true));
    target.add(sector);windowParts.push(sector);
  }
  const halo=ring(scene,iron,0,0,.38,2.951,.027,true);
  const pulse=glow(scene,aqua,0,0,.87,5,5,.4);
  const dust=group(scene);
  for(let i=0;i<70;i++){
    const x=Math.sin(i*6.91)*(3.6+(i%8)*.45);
    box(dust,i%3?0x9f7557:orange,x,Math.sin(i*5.1)*6,1+(i%6)*.6,.012,.01+i%5*.014,.01,true);
  }
  batch(dust);
  return {step:s.step,status:s.status,
    cover(){s.time=Math.min(45,s.time+3);return 'Lift held • up to 3 s added'},dispose:w.dispose,draw(aspect,bass=0){
    const moving=s.ride>0, aligned=s.aligned(), velocity=moving?Math.sin(s.ride/.9*Math.PI):0;
    const signal=s.flash?scarlet:moving||aligned?aqua:orange;
    redLight.intensity=38+5*bass+100*s.flash;
    rim.intensity=42+velocity*125+bass*7;
    shaft.position.y=-(s.level-smooth(s.ride/.9))*4.8;
    dust.position.y=1.2*Math.sin(s.elapsed*.95)-velocity*.5;
    for(let i=0;i<5;i++){
      lamps[i].material=style(i<s.level?aqua:0x415764,true);
      windowParts[i].visible=i===s.level&&!moving;
      windowParts[i].material=style(signal,true);
    }
    target.rotation.z=-s.target;
    pointer.rotation.z=-s.angle;
    halo.material=style(signal,true);
    pulse.visible=moving||aligned||!!s.flash;
    pulse.material.color.setHex(signal);
    // Fit the whole timing dial even on narrow portrait displays.
    camera.position.set(.035*Math.sin(s.elapsed*1.2),velocity*.06,
      Math.max(9.2,7.32/aspect)+velocity*.3+s.flash*.25);
    camera.lookAt(0,0,0);
    w.render(aspect);
  }};
}
