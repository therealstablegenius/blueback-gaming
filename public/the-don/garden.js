import {STATIONS,MENU,TOPICS,createGarden,stepGarden,nearestStation,enterStation,leaveStation,eatMeal,tableConversation,youtubeId,bulletins,gardenSnapshot} from './garden-core.js';
import {readGarden,visitGarden,updateGarden,gardenStats} from './garden-profile.js';
import {dutyTotals} from './action-group.js';
import {GardenRenderer} from './garden-render.js';
const $=id=>document.getElementById(id),held=new Set();let role='ally',completed=0;
try{const v=JSON.parse(localStorage.getItem('bb-the-don-v1')||'{}');role=v.mode==='don'?'don':'ally';completed=Array.isArray(v.completed)?new Set(v.completed.filter(x=>Number.isInteger(x)&&x>=1&&x<=9)).size:0}catch{}
$('role').value=role;const s=createGarden(role,Date.now()/1000);let renderer=null,raf=0,last=performance.now(),destination=null,clock=-1,bulletinIndex=0,puzzle=[];
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const btn=(text,fn,cls)=>{const b=el('button',text,cls);b.onclick=fn;return b};
function link(text,href){const a=el('a',text,'button-link');a.href=href;return a}
for(const st of STATIONS){const o=el('option',st.name);o.value=st.id;$('dest').append(o)}
$('role').onchange=()=>{s.role=$('role').value};
function openStation(id){
 if(!enterStation(s,id))return false;destination=null;held.clear();const a=STATIONS.find(x=>x.id===id),profile=visitGarden(localStorage,id);
 $('station').hidden=false;$('station-name').textContent=a.name;$('station-tag').textContent='THE LIVING GARDEN';$('station-desc').textContent=a.desc;
 const host=$('station-body');host.replaceChildren();
 if(a.href)host.append(link(a.id==='skyshield'?'Enter action group':'Open operation',a.href));
 if(id==='skyshield')host.append(link('Pilot a drone','./skyshield.html?mode=pilot'));
 if(id==='globe'||id==='conservatory'||id==='clinic'){const stats=gardenStats(profile);host.append(el('div',stats.rescued+' campaign residents · '+stats.protected+' side-operation residents · '+stats.showcase+' fleet showcases','line'));if(id==='clinic')host.append(btn('Rest and recover morale',()=>{const p=updateGarden(localStorage,p=>p.morale=Math.min(100,p.morale+5));host.querySelector('.line').textContent='Team morale: '+p.morale+' / 100'}))}
 if(id==='mess'){
  const info=el('div','Select a meal and join the conversation.','line');info.id='meal-status';host.append(info);
  const menu=el('div','','menu');for(const m of MENU){const b=btn(m.name,()=>{const p=eatMeal(s,localStorage,m.id);if(p){info.textContent='Enjoying '+m.name+' · morale '+p.morale+' / 100 · '+p.meals+' shared meals';b.dataset.eaten='true'}},'food');b.dataset.meal=m.id;b.append(el('small',m.description));menu.append(b)}host.append(menu);
  const talk=el('div','[Fictional dialogue] The table is open.','line');talk.id='conversation';host.append(talk);
  const topics=el('div','','topics');for(const t of TOPICS){const b=btn({mission:'Talk about the mission',team:'Ask about the team',future:'Talk about the future',meal:'Talk about the food'}[t],()=>{const dialogue=tableConversation(t,readGarden(localStorage),completed,s.role);talk.textContent='[Fictional dialogue] '+dialogue.speaker+': '+dialogue.text});b.dataset.topic=t;topics.append(b)}host.append(topics)
 }
 if(id==='entertainment'){
  const b=el('div','','bulletin');b.append(el('small','ALWAYS-ON GARDEN BULLETIN'));const text=el('span','');text.id='tent-bulletin';b.append(text);host.append(b);
  const form=el('div','','video'),input=el('input');input.id='video-url';input.placeholder='https://www.youtube.com/watch?v=…';input.type='url';input.setAttribute('aria-label','Authorized YouTube video URL');const confirm=el('label');const check=el('input');check.id='video-consent';check.type='checkbox';confirm.append(check,document.createTextNode(' I have permission to embed this nonmusical video.'));
  const message=el('span','The local bulletin runs without an external connection. Video requires a supported, permitted URL.');message.className='fine';const player=el('div');player.id='video-player';
  form.append(el('b','YouTube screen'),input,confirm,btn('Play authorized video',()=>{const id=youtubeId(input.value);if(!check.checked||!id){message.textContent='Confirm permission and enter a valid HTTPS YouTube video URL.';return}const f=el('iframe');f.title='Authorized nonmusical YouTube video';f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&mute=1&loop=1&playlist='+id;f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';f.referrerPolicy='strict-origin-when-cross-origin';player.replaceChildren(f);message.textContent='Video opened in a loop. Playback depends on the provider and browser.'}),btn('Stop video',()=>player.replaceChildren()),message,player);host.append(form)
 }
 if(id==='workshop'){puzzle=[];const line=el('div','Match the pattern: ◇ ○ △ ◇','line');host.append(line);const group=el('div','','puzzle');for(const symbol of ['◇','○','△','□'])group.append(btn(symbol,()=>{puzzle.push(symbol);if(puzzle.length===4){if(puzzle.join('')==='◇○△◇'){updateGarden(localStorage,p=>p.commendations.push('cipher'));line.textContent='Cipher commendation earned.'}else line.textContent='Try again: ◇ ○ △ ◇';puzzle=[]}else line.textContent='Match the pattern: ◇ ○ △ ◇ · '+puzzle.join(' ')}));host.append(group)}
 refresh();return true
}
function close(){leaveStation(s);$('station').hidden=true;$('station-body').replaceChildren();held.clear();last=performance.now()}
$('leave').onclick=close;$('enter').onclick=()=>openStation(nearestStation(s).id);$('tour').onclick=()=>{destination=STATIONS.find(x=>x.id===$('dest').value)};
function refresh(){const profile=readGarden(localStorage),stats=gardenStats(profile),a=nearestStation(s),d=Math.hypot(s.player.x-a.x,s.player.z-a.z);$('near-name').textContent=a.name;$('near-distance').textContent=Math.ceil(d)+' game units';$('enter').hidden=d>5.4||!!s.station;$('progress').textContent=completed+'/9 episodes · '+stats.visits+'/'+STATIONS.length+' stations · morale '+profile.morale;$('prompt').hidden=!!s.station;
 const now=Math.floor(Date.now()/5000);if(now!==clock){clock=now;bulletinIndex=now;const duty=dutyTotals(Date.now()/1000);$('personnel').textContent=duty['Patrol simulation']+' on simulated patrol · '+s.people.length+' present nearby'}
 const messages=bulletins(profile,completed),m=messages[bulletinIndex%messages.length];$('ticker').textContent=m;renderer?.setBulletin(m);const nearby=s.people.reduce((a,b)=>Math.hypot(s.player.x-a.x,s.player.z-a.z)<Math.hypot(s.player.x-b.x,s.player.z-b.z)?a:b);$('near-person').textContent='Nearby: '+nearby.name+' · '+nearby.tag;if($('tent-bulletin'))$('tent-bulletin').textContent=m;
}
let prevA=false;
function motion(){let x=Number(held.has('right'))-Number(held.has('left')),z=Number(held.has('down'))-Number(held.has('up'));try{const p=[...navigator.getGamepads()].find(x=>x?.connected);if(p){const dead=v=>Math.abs(v||0)>.18?v:0;x+=dead(p.axes[0]);z+=dead(p.axes[1]);const a=!!p.buttons[0]?.pressed;if(a&&!prevA){if(s.station)close();else openStation(nearestStation(s).id)}prevA=a}}catch{}
 if(x||z)destination=null;
 if(destination&&!s.station){const dx=destination.x-s.player.x,dz=destination.z-s.player.z,d=Math.hypot(dx,dz);if(d<=2){const id=destination.id;destination=null;openStation(id)}else{x=dx/d;z=dz/d}}
 return {x,z}
}
const key={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
window.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName))return;if(key[e.code]){e.preventDefault();held.add(key[e.code])}if(!e.repeat&&e.code==='KeyE'&&!s.station)openStation(nearestStation(s).id);if(!e.repeat&&e.code==='Escape'&&s.station)close()});
window.addEventListener('keyup',e=>held.delete(key[e.code]));window.addEventListener('blur',()=>held.clear());
for(const b of document.querySelectorAll('[data-motion]')){b.addEventListener('pointerdown',e=>{e.preventDefault();held.add(b.dataset.motion);b.setPointerCapture(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>held.delete(b.dataset.motion))}
let hudTime=0;function frame(t){raf=requestAnimationFrame(frame);const dt=Math.min(.06,(t-last)/1000);last=t;stepGarden(s,dt,motion());renderer?.render(s);hudTime+=dt;if(hudTime>.15){hudTime=0;refresh()}}
try{renderer=new GardenRenderer($('scene'))}catch(e){$('error').hidden=false;console.warn('Garden:',e)}refresh();frame(last);window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);renderer?.close()});
window.TheDonGarden={snapshot:()=>gardenSnapshot(s,localStorage)};document.body.dataset.ready='true';
