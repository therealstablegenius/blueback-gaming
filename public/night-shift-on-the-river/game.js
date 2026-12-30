// Night Shift on the River — original Misfits Theatre preview. Story, names and places are invented; public places are settings only.
const W=960,H=540,GROUND=470,SPEED=3.4,JUMP=-12.5,GRAV=0.62;
const cv=document.getElementById('c'),ctx=cv.getContext('2d');cv.width=W;cv.height=H;
if(matchMedia('(pointer: coarse)').matches)document.body.classList.add('touch');

// ---------- input ----------
const held={},touch={};
const KEYMAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump',KeyF:'fire',KeyJ:'fire'};
let advance=false,choiceKey=0,clickP=null,prevJump=false;
addEventListener('keydown',e=>{
  const k=KEYMAP[e.code];if(k){held[k]=true;e.preventDefault();}
  if(e.code==='Enter'||e.code==='Space')advance=true;
  if(e.code==='Digit1')choiceKey=1;if(e.code==='Digit2')choiceKey=2;if(e.code==='Digit3')choiceKey=3;
});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k)held[k]=false;});
addEventListener('blur',()=>{for(const k in held)held[k]=false;});
document.querySelectorAll('#touch [data-k]').forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{e.preventDefault();touch[k]=true;advance=true;b.setPointerCapture?.(e.pointerId);});
  for(const t of ['pointerup','pointercancel','pointerleave'])b.addEventListener(t,()=>{touch[k]=false;});
});
function toLogical(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
cv.addEventListener('pointerdown',e=>{clickP=toLogical(e);advance=true;});
const isHeld=k=>!!(held[k]||touch[k]);

// ---------- helpers ----------
const blk=(x,y,w)=>({x,y,w,h:H-y});
const over=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function moveEnt(e,solids){
  e.x+=e.vx;
  for(const s of solids)if(over(e,s)){if(e.vx>0)e.x=s.x-e.w;else if(e.vx<0)e.x=s.x+s.w;}
  e.y+=e.vy;e.ground=false;
  for(const s of solids)if(over(e,s)){
    if(e.vy>0){e.y=s.y-e.h;e.ground=true;}else if(e.vy<0){e.y=s.y+s.h;}
    e.vy=0;
  }
}
function wrap(t,x,y,mw,lh){
  const words=t.split(' ');let line='';
  for(const w of words){const test=line?line+' '+w:w;
    if(ctx.measureText(test).width>mw&&line){ctx.fillText(line,x,y);y+=lh;line=w;}else line=test;}
  if(line)ctx.fillText(line,x,y);return y;
}
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};

// ---------- story ----------
const INTRO='Rell Cordova finishes his last set at The Lantern Room. Dorsey wants a signature by dawn. Rell has other plans.';

// ---------- levels ----------
const LV=[
 {name:'BACK DOOR',card:"The van door opens on snow. Dorsey's men said the ride would be short. It isn't.",obj:'Reach the gate. Dodge the guard.',w:1500,
  solids:[blk(-100,GROUND,1700)],guards:[{x:820,min:760,max:960,speed:1.2}],items:[],needs:[],exit:{x:1420},sky:['#0a1420','#1b2a36']},
 {name:'PRINTING HALL',card:'The plant has been shut for years. Someone kept the bay door bolted anyway.',obj:'Find the cutter, then reach the bay door.',w:1500,
  solids:[blk(-100,GROUND,1700),blk(420,GROUND-40,80),blk(620,GROUND-60,160)],guards:[{x:900,min:820,max:1100,speed:1.4}],
  items:[{x:500,y:GROUND-30,type:'cutter',label:'cutter'}],needs:['cutter'],exit:{x:1400,label:'BAY DOOR'},sky:['#0c1218','#23303a']},
 {name:'ROOFTOP SIGNAL',card:'A tower blinks red over the river. Every phone on the street is one call from Dorsey.',obj:'Climb to the roof, cut the cable, get back down.',w:1500,
  solids:[blk(-100,GROUND,1700),blk(500,GROUND-40,60),blk(580,GROUND-80,60),blk(660,GROUND-120,60),blk(740,GROUND-160,200)],
  guards:[{x:1100,min:1040,max:1260,speed:1.3}],items:[{x:880,y:GROUND-180,type:'cable',label:'cable'}],needs:['cable'],exit:{x:1400},sky:['#0a1420','#1b2a36']},
 {name:'RAIL YARD',card:'Freight cars block the sightlines. A searchlight sweeps the yard.',obj:'Cross the yard between the cars.',w:1600,
  solids:[blk(-100,GROUND,1800),blk(350,GROUND-70,220),blk(700,GROUND-70,220),blk(1050,GROUND-70,220)],
  guards:[{x:600,min:575,max:690,speed:1.1},{x:1300,min:1280,max:1500,speed:1.3}],items:[],needs:[],exit:{x:1520},sky:['#0d1419','#202c33']},
 {name:'STAIRWELL TEN',card:'The garage power is out. Ten floors of stairs. Footsteps above, then below.',obj:'Climb the stairs to the top.',w:1000,
  solids:[blk(-100,GROUND,1200),blk(200,GROUND-50,120),blk(360,GROUND-100,120),blk(520,GROUND-150,120),blk(680,GROUND-200,120),blk(820,GROUND-250,160)],
  guards:[],items:[],needs:[],exit:{x:900,y:GROUND-340},sky:['#080d14','#15202b']},
 {name:'THE LOT',card:'An unlocked car idles under a sweeping headlight.',obj:'Stay out of the headlight. Reach the car.',w:1500,
  solids:[blk(-100,GROUND,1700)],guards:[{x:520,min:430,max:620,speed:1.2},{x:1020,min:920,max:1120,speed:1.2}],
  items:[],needs:[],light:0.018,exit:{x:1420,label:'CAR'},sky:['#0a1420','#1b2a36']},
 {name:'MARKET STREET',card:'The city plow clears the downtown streets. Concrete barriers block the way.',obj:'Jump the barriers and get past the crews.',w:1600,
  solids:[blk(-100,GROUND,1800),blk(400,GROUND-60,60),blk(700,GROUND-60,60),blk(1000,GROUND-60,60)],
  guards:[{x:540,min:470,max:640,speed:1.2},{x:1200,min:1080,max:1320,speed:1.3}],items:[],needs:[],exit:{x:1520,label:'STATION'},sky:['#0d1419','#202b33']},
 {name:'UNION STATION HALL',card:"The great hall echoes. A ticket gate, a train, and Dorsey's last man.",obj:'Defeat the last man, then take the train doors.',w:1300,
  solids:[blk(-100,GROUND,1500),blk(420,GROUND-150,40),blk(820,GROUND-150,40)],
  guards:[{x:1000,min:900,max:1150,speed:1.6,boss:true,hp:3}],items:[],needs:[],exit:{x:1240,label:'TRAIN DOORS'},sky:['#0b1116','#1f2a30']},
 {name:'DAWN ON THE RIVER',card:'Ice on the water. Dorsey waits with the contract. Rell walks down to the bank.',obj:'Walk to the bank and make the choice.',w:1100,
  solids:[blk(-100,GROUND,1200)],guards:[],items:[],needs:[],exit:null,sky:['#2a3a48','#c8a77a']}
];
const CHOICES=[
 {label:'Walk away',text:'Rell tears the contract in half and drops it in the river. The ice breaks on the current. He walks up the bank toward the lights and does not look back.'},
 {label:'Sign the contract',text:'Rell signs. Dorsey smiles and takes the pen. The bank goes quiet. The debt is still his, and so is the next show.'},
 {label:'Confront Dorsey',text:'Rell takes the contract and walks up to the police waiting on the bridge. The night ends with a statement, not a fight.'}
];

// ---------- state ----------
let state='title',stateT=0,lvlIdx=0,L=null,P=null,guards=[],bullets=[],items=[],bld=[];
let msg='',msgT=0,failMsg='',camX=0,tick=0,lightX=0,endText='';
const snow=Array.from({length:110},()=>({x:rnd()*W,y:rnd()*H,s:0.6+rnd()*1.6}));

function loadLevel(i){
  lvlIdx=i;L=LV[i];
  P={x:60,y:GROUND-40,w:22,h:40,vx:0,vy:0,ground:false,face:1,cool:0};
  guards=L.guards.map(g=>({x:g.x,y:GROUND-40,w:24,h:40,min:g.min,max:g.max,dir:1,speed:g.speed,alive:true,hp:g.hp||1,boss:!!g.boss}));
  items=(L.items||[]).map(it=>({...it,w:20,h:20,got:false}));
  bullets=[];tick=0;msg='';msgT=0;
  bld=[];seed=101+i*37;
  for(let x=-200;x<L.w+400;x+=70+rnd()*70)bld.push({x,w:60+rnd()*70,h:120+rnd()*240});
}
function fail(t){state='fail';stateT=90;failMsg=t;}
function showMsg(t){msg=t;msgT=150;}
function choiceHit(p){for(let i=0;i<3;i++){const x=80+i*280;if(p.x>x&&p.x<x+240&&p.y>360&&p.y<416)return i+1;}return 0;}

// ---------- update ----------
function playUpdate(){
  const jumpNow=isHeld('jump')&&!prevJump;prevJump=isHeld('jump');
  P.vx=(isHeld('right')?SPEED:0)-(isHeld('left')?SPEED:0);
  if(P.vx)P.face=Math.sign(P.vx);
  if(jumpNow&&P.ground)P.vy=JUMP;
  P.vy=Math.min(14,P.vy+GRAV);
  moveEnt(P,L.solids);
  P.x=Math.max(-20,Math.min(L.w,P.x));
  P.cool=Math.max(0,P.cool-1);
  if(isHeld('fire')&&P.cool===0){bullets.push({x:P.x+P.w/2+P.face*14,y:P.y+14,vx:P.face*11,life:70});P.cool=18;}

  bullets=bullets.filter(b=>{
    b.x+=b.vx;b.life--;
    if(b.life<=0)return false;
    if(L.solids.some(s=>b.x>s.x&&b.x<s.x+s.w&&b.y>s.y&&b.y<s.y+s.h))return false;
    for(const g of guards)if(g.alive&&b.x>g.x&&b.x<g.x+g.w&&b.y>g.y&&b.y<g.y+g.h){g.hp--;if(g.hp<=0)g.alive=false;return false;}
    return true;
  });

  for(const g of guards){
    if(!g.alive)continue;
    g.x+=g.dir*g.speed;
    if(g.x<g.min){g.x=g.min;g.dir=1;}
    if(g.x>g.max){g.x=g.max;g.dir=-1;}
    if(over(P,g)){fail('Caught.');return;}
  }
  if(L.light){
    lightX=200+(Math.sin(tick*L.light)*0.5+0.5)*1000;
    if(Math.abs(P.x+P.w/2-lightX)<60){fail('Seen in the headlight.');return;}
  }
  for(const it of items)if(!it.got&&over(P,it)){it.got=true;showMsg('Got the '+it.label+'.');}

  if(lvlIdx===8&&P.x>=740){state='choice';return;}

  if(L.exit){
    const ex=exitRect();
    const bossDown=!guards.some(g=>g.boss&&g.alive);
    const missing=L.needs.find(n=>!items.some(i=>i.type===n&&i.got));
    const ready=!missing&&bossDown;
    if(over(P,ex)){
      if(ready){state='card';stateT=0;lvlIdx=lvlIdx+1;}
      else if(tick%30===0)showMsg(missing?'Locked. You still need the '+missing+'.':'Locked. Deal with the last man first.');
    }
  }
  tick++;
}
function exitRect(){return{x:L.exit.x,y:L.exit.y??GROUND-90,w:60,h:90};}
function update(){
  const adv=advance;advance=false;
  const cp=clickP;clickP=null;
  if(state==='title'){if(adv||cp){lvlIdx=0;state='card';}}
  else if(state==='card'){if(adv||cp){loadLevel(lvlIdx);state='play';}}
  else if(state==='play'){playUpdate();if(msgT>0)msgT--;}
  else if(state==='fail'){stateT--;if(stateT<=0){loadLevel(lvlIdx);state='play';}}
  else if(state==='choice'){
    let c=choiceKey;choiceKey=0;
    if(!c&&cp)c=choiceHit(cp);
    if(c){endText=CHOICES[c-1].text;state='end';}
  }
  else if(state==='end'){if(adv||cp)state='title';}
  if(L&&P)camX=Math.max(0,Math.min(P.x-W*0.4,L.w-W*0.6));
  for(const f of snow){f.y+=f.s;f.x+=Math.sin((f.y+f.s)*0.02)*0.4;if(f.y>H){f.y=-4;f.x=rnd()*W;}}
}

// ---------- render ----------
function drawSky(sky){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function drawCity(){
  ctx.fillStyle='#10171d';
  for(const b of bld){const x=b.x-camX*0.4;if(x>W||x+b.w<0)continue;ctx.fillRect(x,GROUND-b.h,b.w,b.h);}
  ctx.fillStyle='rgba(255,220,140,0.35)';
  for(const b of bld){const x=b.x-camX*0.4;if(x>W||x+b.w<0)continue;for(let wy=GROUND-b.h+14;wy<GROUND-20;wy+=28)if(((b.x*7+wy)|0)%3===0)ctx.fillRect(x+8,wy,4,6);}
}
function drawSnow(){
  ctx.fillStyle='rgba(230,240,250,0.7)';
  for(const f of snow)ctx.fillRect(f.x,f.y,2,2);
}
// Classic-only original silhouette treatment. Render state is not part of the
// collision box, campaign state or input. One stance shoe follows a fixed
// world contact as the actor advances; the other swings above the ground.
const classicActorMotion=new WeakMap();
const CLASSIC_STRIDE=28; // logical pixels per two steps, not metres
const CLASSIC_PALETTE={
  rell:{skin:'#855035',light:'#b87950',hair:'#211918',coat:'#b28b42',rim:'#e6bc69',trousers:'#303943',shoe:'#202227'},
  guard:{skin:'#69402d',light:'#a87050',hair:'#191718',coat:'#34434f',rim:'#6d8390',trousers:'#26313b',shoe:'#161a20'},
  boss:{skin:'#784629',light:'#af7753',hair:'#231b1b',coat:'#813b39',rim:'#b07162',trousers:'#3c3038',shoe:'#211b21'},
  dorsey:{skin:'#74472f',light:'#b37d57',hair:'#211a19',coat:'#545f6b',rim:'#8e9aa2',trousers:'#303842',shoe:'#222329'}
};
function classicFoot(phase){
  const p=((phase%1)+1)%1;
  if(p<.5)return {x:7-CLASSIC_STRIDE*p,lift:0,stance:true};
  const t=(p-.5)*2;
  return {x:-7+14*t,lift:4*Math.sin(Math.PI*t),stance:false};
}
function classicPose(actor,face,grounded){
  const last=classicActorMotion.get(actor);
  const dx=last?actor.x-last.x:0;
  const moving=grounded&&Math.abs(dx)>.01&&Math.abs(dx)<=8;
  let phase=last&&last.face===face?last.phase:0;
  if(moving)phase=(phase+Math.abs(dx)/CLASSIC_STRIDE)%1;
  classicActorMotion.set(actor,{x:actor.x,face,phase});
  if(!grounded)return [{x:-5,lift:5,stance:false},{x:4,lift:2.5,stance:false}];
  if(!moving)return [{x:-2.8,lift:0,stance:true},{x:2.8,lift:0,stance:true}];
  return [classicFoot(phase),classicFoot(phase+.5)];
}
function drawClassicActor(actor,role,face=1,grounded=true){
  const m=CLASSIC_PALETTE[role],feet=classicPose(actor,face,grounded);
  ctx.save();ctx.translate(actor.x+actor.w/2,actor.y);ctx.scale(face,1);
  // Legs: jointed trousers and separate flat soles. Feet end at the
  // unchanged collision bottom when planted, never below it.
  function limb(x1,y1,kx,ky,x2,y2,width,color){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(kx,ky);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function leg(f,far){
    const y=37-f.lift,hip=far?-2:2,knee=(hip+f.x)*.5+(f.stance?0:2);
    limb(hip,23,knee,30-f.lift*.4,f.x,y,4.2,far?'#232a32':m.trousers);
    ctx.fillStyle=m.shoe;ctx.fillRect(f.x-1.8,37-f.lift,5.2,3);
    ctx.fillStyle=far?'#41464a':'#697075';ctx.fillRect(f.x-1.8,39-f.lift,5.2,1);
  }
  function arm(f,far){
    const sx=far?-4.8:4.8,reach=-f.x*.55,handX=sx+reach,handY=23-(f.lift*.45);
    limb(sx,12,sx+reach*.65,18,handX,handY,3.8,far?m.trousers:m.coat);
    ctx.fillStyle=far?m.skin:m.light;ctx.fillRect(handX-1.4,handY-1,2.8,2.6);
  }
  arm(feet[1],true);leg(feet[1],true);leg(feet[0],false);
  ctx.fillStyle=m.skin;ctx.fillRect(-2.1,7.5,4.2,4);
  ctx.fillStyle=m.coat;ctx.beginPath();ctx.moveTo(-5.5,10.2);ctx.lineTo(5.5,10.2);ctx.lineTo(6.3,23.5);ctx.lineTo(-5.7,23.5);ctx.closePath();ctx.fill();
  ctx.fillStyle=m.rim;ctx.fillRect(-4.8,10.3,9.6,1.2);ctx.fillRect(-.6,12,1.2,10.7);
  ctx.fillStyle=m.trousers;ctx.fillRect(-5.5,23,11,2);
  arm(feet[0],false);
  // Distinct skin and hair, a readable face plane and small highlight;
  // stylized original Black fictional characters, not a likeness asset.
  ctx.fillStyle=m.skin;ctx.beginPath();ctx.ellipse(0,4.8,4.1,4.8,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=m.light;ctx.fillRect(.6,3.4,2.1,4.1);
  ctx.fillStyle=m.hair;ctx.beginPath();ctx.ellipse(-.7,2.1,3.7,1.9,0,Math.PI,Math.PI*2);ctx.fill();
  ctx.fillRect(-3.8,1.8,2,3.6);ctx.fillRect(1.6,3.6,1.1,1);
  ctx.restore();
}
const classicDorsey={x:800,y:GROUND-40,w:24,h:40};
function drawWorld(){
  ctx.save();ctx.translate(-camX,0);
  for(const s of L.solids){
    ctx.fillStyle=s.y===GROUND?'#171c21':'#2a3239';ctx.fillRect(s.x,s.y,s.w,s.h);
    ctx.strokeStyle='#4a5a64';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+s.w,s.y);ctx.stroke();
  }
  if(L.light){
    ctx.fillStyle='rgba(255,230,160,0.12)';ctx.fillRect(lightX-60,0,120,GROUND);
    ctx.fillStyle='rgba(255,230,160,0.35)';ctx.fillRect(lightX-30,0,60,GROUND);
  }
  for(const it of items){if(it.got)continue;ctx.fillStyle='#7fd6ff';ctx.shadowColor='#7fd6ff';ctx.shadowBlur=12;ctx.fillRect(it.x,it.y,it.w,it.h);ctx.shadowBlur=0;}
  if(L.exit){
    const ex=exitRect();
    const ready=L.needs.every(n=>items.some(i=>i.type===n&&i.got))&&!guards.some(g=>g.boss&&g.alive);
    ctx.fillStyle=ready?'#3c8f5a':'#7a2b2b';ctx.fillRect(ex.x,ex.y,ex.w,ex.h);
    ctx.fillStyle='#e8eef2';ctx.font='12px system-ui';ctx.textAlign='center';
    ctx.fillText(L.exit.label||'EXIT',ex.x+30,ex.y-8);
  }
  for(const g of guards){
    if(!g.alive)continue;
    drawClassicActor(g,g.boss?'boss':'guard',g.dir);
  }
  if(lvlIdx===8){
    drawClassicActor(classicDorsey,'dorsey',-1);
    ctx.fillStyle='#e8eef2';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText('DORSEY',812,GROUND-60);
  }
  ctx.fillStyle='#ffd66b';for(const b of bullets)ctx.fillRect(b.x,b.y,8,2);
  if(P){
    drawClassicActor(P,'rell',P.face,P.ground);
  }
  ctx.restore();
}
function panel(y,h){ctx.fillStyle='rgba(5,8,12,0.82)';ctx.fillRect(60,y,W-120,h);ctx.strokeStyle='#5c7480';ctx.lineWidth=2;ctx.strokeRect(60,y,W-120,h);}

function render(){
  ctx.setTransform(1,0,0,1,0,0);
  if(state==='title'){
    drawSky(['#070b10','#1b2a36']);drawSnow();
    ctx.fillStyle='#e8eef2';ctx.textAlign='center';
    ctx.font='bold 44px system-ui';ctx.fillText('NIGHT SHIFT ON THE RIVER',W/2,200);
    ctx.font='18px system-ui';ctx.fillStyle='#a9bcc6';ctx.fillText('An original run-and-gun. Nine levels, one night.',W/2,240);
    ctx.font='16px system-ui';ctx.fillText('Arrows or A/D to move · W or Space to jump · F to fire',W/2,300);
    ctx.fillStyle='#e8eef2';ctx.font='20px system-ui';
    ctx.fillText('Press Enter or tap to start',W/2,380);
    return;
  }
  if(state==='card'){
    const lv=LV[lvlIdx];drawSky(lv.sky);drawSnow();
    ctx.fillStyle='rgba(0,0,0,0.5)';ctx.fillRect(0,0,W,H);
    panel(120,300);
    ctx.textAlign='left';ctx.fillStyle='#d9b45a';ctx.font='bold 14px system-ui';ctx.fillText('LEVEL '+(lvlIdx+1)+' OF 9',100,160);
    ctx.fillStyle='#e8eef2';ctx.font='bold 30px system-ui';ctx.fillText(lv.name,100,200);
    ctx.font='18px system-ui';ctx.fillStyle='#c8d6de';
    const body=(lvlIdx===0?INTRO+'\n\n':'')+lv.card;
    let yy=240;for(const para of body.split('\n\n')){yy=wrap(para,100,yy,W-200,26)+26;}
    ctx.fillStyle='#a9bcc6';ctx.font='16px system-ui';ctx.fillText('Objective: '+lv.obj,100,380);
    ctx.fillStyle='#e8eef2';ctx.font='16px system-ui';ctx.textAlign='center';ctx.fillText('Press Enter or tap to continue',W/2,440);
    return;
  }
  if(state==='play'||state==='fail'){
    drawSky(L.sky);drawCity();drawWorld();drawSnow();
    ctx.textAlign='left';ctx.fillStyle='#e8eef2';ctx.font='bold 16px system-ui';
    ctx.fillText('LEVEL '+(lvlIdx+1)+' OF 9 · '+L.name,16,26);
    ctx.font='14px system-ui';ctx.fillStyle='#a9bcc6';ctx.fillText(L.obj,16,46);
    if(L.needs.length){ctx.fillText('Items: '+L.needs.map(n=>(items.some(i=>i.type===n&&i.got)?'[x] ':'[ ] ')+n).join('   '),16,66);}
    if(msgT>0&&msg){ctx.textAlign='center';ctx.fillStyle='#e8eef2';ctx.font='16px system-ui';ctx.fillText(msg,W/2,H-30);}
    if(state==='fail'){
      ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';ctx.fillStyle='#e8eef2';ctx.font='bold 28px system-ui';ctx.fillText(failMsg,W/2,H/2);
      ctx.font='14px system-ui';ctx.fillStyle='#a9bcc6';ctx.fillText('Back to the start of the level.',W/2,H/2+30);
    }
    return;
  }
  if(state==='choice'){
    drawSky(LV[8].sky);drawSnow();
    ctx.fillStyle='rgba(0,0,0,0.35)';ctx.fillRect(0,0,W,H);
    panel(60,280);
    ctx.textAlign='center';ctx.fillStyle='#e8eef2';ctx.font='bold 26px system-ui';ctx.fillText('What does Rell do with the contract?',W/2,120);
    ctx.font='16px system-ui';ctx.fillStyle='#a9bcc6';ctx.fillText('Press 1, 2 or 3, or tap a choice.',W/2,150);
    CHOICES.forEach((c,i)=>{
      const x=80+i*280;ctx.fillStyle='rgba(20,30,36,0.95)';ctx.fillRect(x,360,240,56);
      ctx.strokeStyle='#5c7480';ctx.strokeRect(x,360,240,56);
      ctx.fillStyle='#e8eef2';ctx.font='18px system-ui';ctx.fillText((i+1)+'. '+c.label,x+120,394);
    });
    return;
  }
  if(state==='end'){
    drawSky(LV[8].sky);drawSnow();
    ctx.fillStyle='rgba(0,0,0,0.5)';ctx.fillRect(0,0,W,H);
    panel(140,260);
    ctx.textAlign='left';ctx.fillStyle='#e8eef2';ctx.font='bold 26px system-ui';ctx.fillText('THE END',100,190);
    ctx.font='18px system-ui';ctx.fillStyle='#c8d6de';wrap(endText,100,230,W-200,28);
    ctx.textAlign='center';ctx.fillStyle='#a9bcc6';ctx.font='16px system-ui';ctx.fillText('Press Enter or tap to return to the title',W/2,460);
  }
}
function frame(){update();render();requestAnimationFrame(frame);}
frame();
