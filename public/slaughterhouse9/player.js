import {WebGLRenderer} from '/casino-floor/three.module.js';
import {crew} from './crew.js';
import {departure} from './cinema.js';
import {soundtrack} from './sound.js';
import {episodes,rescueAside} from './radio.js';
import {corridor} from './corridor.js';
import {loadPeople} from './people.js';

const $=id=>document.getElementById(id), text=(id,s='')=>{if($(id).textContent!==s)$(id).textContent=s};
const show=(id,on)=>$(id).hidden=!on;
const titles=['','Dead Air','Ram Gate','Tiger Echo','The Last Barricade','Pillar Run','Flood Control','The Long Haul','The Last Bulkhead','Eight at Dawn'];
const num=n=>String(n).padStart(2,'0'), audio=soundtrack(), view=$('view');
const requested=Number(new URLSearchParams(location.search).get('act'));
const mem=new Map();
let volatile=false;
function get(k,d){try{return JSON.parse(localStorage.getItem('sh9.'+k)??'null')??mem.get(k)??d}catch{return mem.get(k)??d}}
function save(k,v){mem.set(k,v);try{localStorage.setItem('sh9.'+k,JSON.stringify(v))}catch{volatile=true}}
function wins(){const w=get('wins',[]);return new Set(Array.isArray(w)?w.filter(v=>Number.isInteger(v)&&v>=1&&v<=9):[])}
function restored(){try{return localStorage.getItem('sh9.restored')==='yes'}catch{return false}}
function rescues(){const r=get('rescues',[]);return new Set(Array.isArray(r)?r:[])}
function soul(n=rescues().size){return n===0?'100%':'1/'+(2**n)}
const soulLeft=()=>restored()?'100%':soul();
let team,departureShot,renderer,route,people,game,spec,act,phase='loading',combat=false,open=1,muted=false;
let angle=.28,range=375,map,office,returnTo,quest,prev,clock,seen=0,radioEnd=0,chatter=0,last=0,elapsed=0;
const phaseIs=p=>phase===p, keys=['left','action','right','blade'],held=new Map(),ctrl={};
const keymap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'action',ArrowUp:'action',KeyW:'action',KeyF:'blade',KeyX:'blade'};
const pressed=k=>'press'+k[0].toUpperCase()+k.slice(1);
function release(){held.clear();for(const k of keys){ctrl[k]=ctrl[pressed(k)]=false;$(k).classList.remove('on')}}
function input(id,k){
  if(!phaseIs('play')||!k||held.has(id)||k==='blade'&&!combat)return;
  held.set(id,k);ctrl[k]=true;ctrl[pressed(k)]=true;$(k).classList.add('on');
}
function up(id){const k=held.get(id);held.delete(id);if(k&&![...held.values()].includes(k)){ctrl[k]=false;$(k).classList.remove('on')}}
for(const k of keys){
  const b=$(k);
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);input(e.pointerId,k)};
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>up(e.pointerId);
  b.oncontextmenu=e=>e.preventDefault();
  b.onclick=e=>{if(e.detail===0){input('virtual',k);up('virtual')}};
}
window.addEventListener('keydown',e=>{
  if(phaseIs('estate')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Escape'||e.code==='KeyP'){
    if(e.repeat)return;
    if(phaseIs('map'))closeMap();else if(phaseIs('play'))pause();else if(phaseIs('pause'))play(false);
    else if(phaseIs('confirm'))render(prev);
    return;
  }
  if(phaseIs('play')&&keymap[e.code]){e.preventDefault();if(!e.repeat)input(e.code,keymap[e.code])}
});
window.addEventListener('keyup',e=>up(e.code));
function section(){
  return combat?('Cave '+num(act)+' / Infected'):spec.location;
}
function stage(){return act+'-'+(combat?'den':'route')}
function setPhase(p){
  if(departureShot){departureShot.dispose();departureShot=null}
  phase=p;document.body.dataset.phase=p;release();
  const playing=p==='play',other=p==='map'||p==='estate';
  show('panel',!playing&&!other);show('hud',playing);show('controls',playing);show('pause',playing);
  show('atlas',p==='map');show('radio',false);show('pulse',false);
  text('map',p==='map'?'Back':'3D Map');$('map').disabled=['loading','fault'].includes(p);
  $('answers').replaceChildren();
  for(const id of ['start','next','reset','call','redeem','explore','manorVisit'])show(id,false);
  if(p!=='loading')document.querySelector('footer').hidden=playing||other;
  for(const id of ['note','hints','brief','story'])text(id);
  $('panel').scrollTop=0;
  if(!playing)audio.stop();
}
function askBtn(id,caption,handler){text(id,caption);show(id,true);$(id).onclick=handler}
function releases(){
  const list=$('acts'),done=wins();list.replaceChildren();
  for(let i=1;i<=9;i++){
    const a=document.createElement(i<=open?'a':'div'),b=document.createElement('b'),s=document.createElement('small');
    const name=titles[i],active=act===i,day='Dec '+(22+i);
    if(i<=open){a.href='?act='+i;if(active)a.setAttribute('aria-current','page')}
    a.setAttribute('aria-label','Act '+i+' '+name+' '+(i>open?'opens '+day+' at 7 pm Central':done.has(i)?'completed':'play'));
    b.textContent=num(i)+(done.has(i)?' ✓':'');
    s.textContent=innerWidth<=700?(i>open?String(22+i):active?'ON':'GO'):i<=open?name:day;
    a.append(b,s);list.append(a);
  }
  text('chapter',open+' / 9 LIVE');
  text('schedule',open<9?'NEXT  •  DEC '+(23+open)+'  /  7 PM CT':'All nine acts available');
}
async function check(){
  clearTimeout(clock);
  try{
    const r=await fetch('./release.json',{cache:'no-store'});if(!r.ok)throw Error();
    const info=await r.json();
    if(!Number.isInteger(info.open)||info.open<1||info.open>9)throw Error();
    open=info.open;
    if(info.next)clock=setTimeout(check,Math.max(2000,info.next-info.now+800));
  }catch{clock=setTimeout(check,60000)}
  releases();
}
function subtitle(message,secs=5){
  text('radio',message);show('radio',true);radioEnd=elapsed+secs;
}
function buttons(){
  const labels=combat?['Left','Arrow','Right','Blade']:spec.keys;
  show('blade',combat);
  keys.forEach((k,i)=>{
    const b=$(k),hint=document.createElement('small'),l=document.createElement('span');
    l.textContent=labels[i]||'';hint.textContent=['←  A','SPACE','D  →','F'][i];b.replaceChildren(l,hint);
  });
}
function play(fresh=true){
  setPhase('play');buttons();last=performance.now();
  if(fresh){elapsed=0;seen=0;chatter=12}
  const line=combat?'Clear every lane. Arrows at range, blade up close.':spec.radio;
  audio.play(fresh?line:'');
  if(fresh&&act===1&&!combat)audio.cue('knock');
  if(fresh)subtitle('HOWARD   /   '+line,combat?3.2:5.5);
  view.focus({preventScroll:true});
}
function pause(){if(phaseIs('play'))render('pause')}
function build(fight=false){
  game?.dispose();combat=fight;
  game=fight?makeFight(renderer,act,people):spec.create(renderer);
  game.team?.(team);
  game.setWildlife?.(audio.cue);
  game.setRoute?.(d=>route.point(1,{progress:d/720}));game.setSurface?.(route.surface);
  seen=0;elapsed=0;
}
function offer(){
  if(restored()||wins().has(act))return;
  askBtn('call','Call Howard',()=>{
    prev=phase;setPhase('confirm');text('tag','Howard   /   Mountain relay');text('title','Need a lift?');
    const r=rescues(),paid=r.has(stage());
    text('story',paid?'I already have my share for this crossing. I can get you through.':rescueAside);
    text('brief','Soul '+soulLeft()+' → '+soul(r.size+(paid?0:1))+'. Howard clears this stage and returns to the mountain. Buy back every piece in Act IX for 500 earned credits.');
    askBtn('start',paid?'Accept lift':'Trade half',()=>{
      r.add(stage());save('rescues',[...r]);setPhase('rescue');
      departureShot=departure(renderer);
      text('tag','Mountain relay  /  Soul '+soulLeft());text('title','Signal flare');
      text('story','Howard drops a line through the smoke and hauls you across. His helicopter banks back toward the mountain.');
      text('brief','“I’ll keep your half safe. Come see me on the ninth mission.”');
      audio.play('I’ll keep your half safe. Come see me on the ninth mission.');
      audio.cue('rotor');
      askBtn('start','Continue',()=>advance(true));
    });
    askBtn('reset',prev==='lost'?'Retry free':'Go back',()=>prev==='lost'?retry():render(prev));
  });
}
function buyback(){
  if(act!==9||!rescues().size||restored())return;
  if(!wins().size){text('note','Finish this mission to earn credits for your soul.');return}
  askBtn('redeem','Soul • 500 credits',()=>{
    prev=phase;setPhase('confirm');text('tag','Mission IX  /  The mountain');text('title','Buy back your soul');
    text('story','“I kept every piece. Pay me five hundred and we’re square.”');
    text('brief','Trade 500 earned credits to restore your soul from '+soulLeft()+' to 100%. No real money.');
    askBtn('start','Buy back',async()=>{
      try{
        const {availableCredits,withAccountLock}=await import('./estate-ledger.js');
        await withAccountLock(()=>{
          if(!phaseIs('confirm')||restored())return;
          const balance=availableCredits();
          if(balance===null)throw Error();
          if(balance<500){text('note','Earn 500 credits before buying back your soul.');return}
          localStorage.setItem('sh9.restored','yes');render(prev);text('note','Soul restored • 100% • 500 game credits spent');
        });
      }catch{text('note','Storage unavailable. No credits spent.')}
    });
    askBtn('reset','Cancel',()=>render(prev));
  });
}
let bank=[],makeFight,makeOffice,currentAward='',feedback='',chosen=-1,returnMap='ready';
const short=()=>combat?'Cave '+num(act):titles[act];
function chooseQuestion(){
  const key='asked.'+act,prior=get(key,[]);
  let used=new Set(Array.isArray(prior)?prior:[]);
  let picks=bank.map((_,i)=>i).filter(i=>!used.has(i));
  if(!picks.length){used=new Set();picks=bank.map((_,i)=>i).filter(i=>i!==prior.at(-1))}
  const n=picks[Math.floor(Math.random()*picks.length)]??0;
  used.add(n);save(key,[...used]);quest=bank[n];feedback='';chosen=-1;
}
function radioCheck(){
  text('tag','Howard   /   Radio check '+num(act));text('title','Come in');
  text('story',quest.q);text('brief',feedback||'Choose a reply. You can try again.');
  quest.choices.forEach((label,i)=>{
    const b=document.createElement('button');b.textContent=(i+1)+'   '+label;b.disabled=i===chosen;
    b.onclick=()=>{
      if(i===quest.answer){
        const w=wins(),first=!w.has(act);w.add(act);save('wins',[...w]);
        currentAward=first?'+1,000 game credits':'Already cleared • no duplicate credits';
        releases();render('won');audio.play(episodes[act].outro);audio.cue('won');
      }else{
        chosen=i;feedback='Try again. '+quest.why;render('quiz');audio.play(feedback);
      }
    };
    $('answers').append(b);
  });
}
function render(p){
  setPhase(p);text('title',short());text('tag','Act '+num(act)+'  /  '+section());
  const mission=combat?'Change lanes to aim. Fire arrows at range or strike within 3.6 m with the blade to take a head. Clear the cave before you lose all four HP.':spec.brief;
  const hints=combat?'A D  /  ARROWS   •   SPACE  SHOOT   •   F  BLADE':'← →   /   A D   •   SPACE  '+spec.keys[1]+'   •   P  PAUSE';
  if(p==='ready'||p==='pause'||p==='lost'){
    const lost=p==='lost',paused=p==='pause';
    text('story',lost?game.status().message:paused?'Radio held. Take your time.':combat?'The passage opens. The noise has brought infected animals and walkers. Howard has left you a bow and a blade.':episodes[act].intro);
    text('brief',mission);text('hints',hints);
    if(paused)text('title','Paused');
    if(lost)text('title','Signal lost');
    askBtn('start',lost?'Retry free':paused?'Resume':combat?'Enter cave':'Play act '+num(act),lost?retry:()=>play(!paused));
    if(paused)askBtn('reset','Restart',retry);
    if(lost||paused)offer();
    if(!combat&&!paused&&(lost||p==='ready')&&act<9&&get('checkpoint.'+act,false)){
      askBtn('reset','Cave checkpoint',()=>{build(true);render('ready')});
    }
  }else if(p==='quiz'){radioCheck();return}
  else if(p==='won'){
    text('title',act===9?'Daybreak':'Act clear');text('story',episodes[act].outro);
    text('brief',quest?.why||'');text('hints',currentAward);
    if(act<open)askBtn('next','Next act →',()=>location.assign('?act='+(act+1)));
    askBtn('start','Replay',()=>{build();render('ready')});
  }
  text('note',volatile?'Session only • enable browser storage to save':'Soul '+soulLeft()+'   /   '+wins().size+' acts cleared');
  buyback();
  if(open>=9&&wins().has(9)){
    askBtn('manorVisit',wins().size===9?'Howard’s mansion & farm':'Tour Howard’s estate',()=>visit(true));
    askBtn('explore','Explore KC • Real Estate',()=>visit(false));
  }
}
function retry(){build(combat);play()}
function advance(rescued=false){
  if(!combat&&act<=8){
    save('checkpoint.'+act,true);build(true);render('ready');
    if(rescued)text('note','Rescued   /   Soul '+soulLeft());
  }else{
    chooseQuestion();render('quiz');audio.play(quest.q+' '+quest.choices.join('. '));
  }
}
let makeManor,opening=false;
async function visit(manor=false){
  if(opening||!wins().has(9)||open<9)return;
  opening=true;
  const before=phase;
  try{
    if(manor?!makeManor:!makeOffice){
      const css=document.createElement('link');
      css.rel='stylesheet';css.href=manor?'./manor.css':'./estate.css';
      const ready=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=reject;});
      document.head.append(css);
      try{
        const [module]=await Promise.all([manor?import('./manor.js'):import('./estate.js'),ready]);
        if(manor)makeManor=module.openManor;
        else makeOffice=module.openEstate;
      }catch(e){css.remove();throw e;}
    }
    if(phase!==before||!wins().has(9))return;
    setPhase('estate');
    office=(manor?makeManor:makeOffice)({renderer,route,exit:()=>{office?.dispose();office=null;render(before)}});
  }catch(e){console.warn(e);render(before);text('note','Property offline. Refresh to retry.')}
  finally{opening=false;}
}
function closeMap(){
  map?.dispose();map=null;
  text('map','3D Map');show('atlas',false);
  phase=returnMap;document.body.dataset.phase=phase;
  show('panel',true);document.querySelector('footer').hidden=false;
}
$('map').onclick=async()=>{
  if(phaseIs('map'))return closeMap();
  if(!game||!route||phaseIs('estate'))return;
  pause();returnMap=phase;
  try{
    $('map').disabled=true;
    const {atlas,KC_CREDIT}=await import('./atlas.js');
    const p=route.point(act,combat?{progress:1}:game.status());
    angle=.28;range=365;
    map=atlas(renderer,p,route.height);
    phase='map';document.body.dataset.phase='map';audio.stop();show('atlas',true);
    show('panel',false);document.querySelector('footer').hidden=true;
    text('map','Back');text('place',p.fictional||combat?'Surface above fictional cave '+num(act):act===1?'Independence Avenue':'95th Street');
    text('gps',p.lat.toFixed(5)+'°  '+p.lon.toFixed(5)+'°   /   '+Math.round(p.elevation)+' m ground');
    text('credit',KC_CREDIT+' · Elevation from Mapzen Terrain Tiles via AWS · 5 m contours. Fictional missions.');
    $('city').href='/kc-3d?at='+p.lat.toFixed(6)+','+p.lon.toFixed(6);
  }catch(e){closeMap();text('note','Map failed to load. Retry when connected.');console.warn(e)}
  finally{$('map').disabled=false}
};
let drag=null;
view.onpointerdown=e=>{if(map){drag=e.clientX;view.setPointerCapture(e.pointerId)}};
view.onlostpointercapture=()=>drag=null;
view.onpointermove=e=>{if(map&&drag!==null){angle+=(drag-e.clientX)*.009;drag=e.clientX}};
const zoom=n=>{range=Math.max(125,Math.min(900,range*n))};
view.onwheel=e=>{if(map){e.preventDefault();zoom(e.deltaY>0?1.12:.88)}};
$('east').onclick=()=>angle+=.45;$('west').onclick=()=>angle-=.45;
$('near').onclick=()=>zoom(.72);$('far').onclick=()=>zoom(1.38);
$('pause').onclick=pause;
$('sound').onclick=()=>{
  muted=!muted;audio.mute(muted);
  $('sound').setAttribute('aria-pressed',String(!muted));text('sound',muted?'Sound off':'Sound on');
  if(!muted){audio.play(phaseIs('quiz')?quest.q:'');audio.cue('radio');if(!phaseIs('play'))setTimeout(()=>{if(!phaseIs('play'))audio.stop()},1300)}
};
window.addEventListener('blur',()=>{release();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(open<9)check()});
function update(dt){
  elapsed+=dt;
  game.step(dt,ctrl);
  for(const k of keys)ctrl[pressed(k)]=false;
  const s=game.status();
  people?.step(dt,combat?.35:.1,combat?.64:act===9?.81:.34);
  text('goal',combat?'Clear the infected':spec.goal);text('metric',s.metric);
  text('detail',s.detail||'Act '+num(act));text('signal',s.message);
  $('progress').value=Math.min(1,Math.max(0,s.progress||0));
  if(act===1&&!combat)$('action').firstChild.textContent=s.cool?'Pulse '+s.cool:'Pulse';
  if(s.serial&&s.serial!==seen){
    seen=s.serial;audio.cue(s.event);
    if(s.flash){show('pulse',false);void $('pulse').offsetWidth;show('pulse',true)}
  }
  if(elapsed>=radioEnd)show('radio',false);
  if(people&&elapsed>=chatter&&!combat){const line=people.line(act);if(line)subtitle(line,4.6);chatter=elapsed+24}
  if(s.result==='lost')render('lost');
  else if(s.result==='won')advance();
}
let aspect=1;
function resize(){
  if(!renderer)return;
  aspect=innerWidth/innerHeight;
  const budget=Math.sqrt(1920*1080/Math.max(1,innerWidth*innerHeight));
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.45,budget));
  renderer.setSize(innerWidth,innerHeight,false);releases();
}
function error(e){
  console.error(e);setPhase('fault');text('tag','Connection interrupted');
  text('title','Off air');text('story','The 3D scene could not start. Check your connection and WebGL 2 support, then try again.');
  askBtn('start','Reload',()=>location.reload());
}
let drawn=0;
function loop(now){
  try{
    const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
    if(team){
      const s=game.status();
      const mode=['ready','play','lost','won','quiz'].includes(phase)?phase:'pause';
      team.state({stage:combat?'den':'route',phase:mode,progress:s.progress||0,lane:s.lane??1});
    }
    if(phaseIs('play'))update(dt);
    if(phaseIs('play')||now-drawn>=50||!drawn){
      drawn=now;
      if(office)office.draw(aspect);
      else if(map){map.draw(aspect,angle,range);text('tiles',map.info()+(people?' · '+people.summary(act):''))}
      else if(departureShot)departureShot.draw(aspect);
      else game.draw(aspect,phaseIs('play')?audio.sample():0);
    }
    requestAnimationFrame(loop);
  }catch(e){error(e)}
}
async function init(){
  $('map').disabled=true;
  renderer=new WebGLRenderer({canvas:view,antialias:innerWidth>720,powerPreference:'high-performance'});
  window.addEventListener('resize',resize);resize();
  const getJSON=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()};
  const data=getJSON('./kc-data.json');
  await check();
  act=Number.isInteger(requested)&&requested>=1&&requested<=open?requested:open;
  loadPeople(act).then(p=>people=p).catch(e=>console.warn('Radio pool unavailable',e));
  const mod=await import('./act-'+act+'.js');spec=mod.default;
  if(act!==9)makeFight=(await import('./fight.js')).createFight;
  route=corridor(await data);
  bank=episodes[act].questions.slice();
  const extras=await getJSON('./questions-'+act+'.json');
  for(const [q,right,a,b,why] of extras){
    const choices=[a,b],answer=Math.floor(Math.random()*3);
    choices.splice(answer,0,right);bank.push({q,choices,answer,why});
  }
  document.title=spec.title+' · Slaughterhouse 9 · Blueback Gaming';
  team=crew({act,
    onKill(i,id){
      if(phaseIs('play')&&combat&&game.receiveKill(i,id))subtitle('P'+id+'   /   Infected down',1.2);
    },
    onSignal(i,id){
      if(phaseIs('play')&&!combat&&act===1&&game.receiveSignal(i)){
        audio.cue('radio');subtitle('P'+id+'   /   Shared a radio',1.6);
      }
    },
    onCover(id){
      if(!phaseIs('play'))return;
      const label=game.cover?.();
      if(label){audio.cue('pulse');subtitle('P'+id+'   /   '+label,2.2)}
    }
  });
  build();releases();render('ready');
  if(requested>open&&requested<=9)text('note',titles[requested]+' opens Dec '+(requested+22)+' at 7 PM Central.');
  requestAnimationFrame(loop);
}
view.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();text('note','Graphics interrupted. Waiting for the device.')});
view.addEventListener('webglcontextrestored',()=>{resize();text('note','Graphics restored.')});
init().catch(error);
