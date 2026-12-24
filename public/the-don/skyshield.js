import {SCENARIOS,createDefense,startDefense,pauseDefense,stepDefense,recruitResident,dash,shield,pulse,defenseSnapshot} from './skyshield-core.js';
import {SkyshieldRenderer} from './skyshield-render.js';
import {rosterPage} from './action-group.js';
import {recordDefense} from './garden-profile.js';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
let s=null,render=null,raf=0,last=0,view='overview',page=0,rosterTimer=0,previousButtons=[],eventMsg='';
const held=new Set();
for(const a of SCENARIOS){const o=document.createElement('option');o.value=a.id;o.textContent=a.name+' · '+a.theme;$('scenario').append(o)}
try{$('role').value=JSON.parse(localStorage.getItem('bb-the-don-v1')||'{}').mode==='don'?'don':'ally'}catch{}
if(params.get('mode')==='pilot')$('mode').value='pilot';
function brief(){$('brief').textContent=SCENARIOS.find(x=>x.id===$('scenario').value).brief}
$('scenario').onchange=brief;brief();
function hud(){
 $('mission').textContent=s.scenario.name.toUpperCase();$('mode-label').textContent=s.mode==='pilot'?'Remote pilot station':'Ground relief team';$('partner').textContent=s.role==='don'?'AI coalition partner + action group':'Fictional Don + action group';$('safe').textContent=s.safe+' / 6 residents safe';$('timer').textContent=Math.ceil(s.remaining)+'s · '+s.drones.length+' machines active';$('hp').textContent=Math.ceil(s.player.hp);$('shield-value').textContent=Math.ceil(s.player.shield);$('clinic').textContent=Math.round(s.clinic)+'%';$('stress').textContent=Math.round(s.stress)+'%';$('disabled').textContent=s.disabled+' + '+s.squadDisabled+' AI';$('camera').hidden=s.mode!=='pilot';$('camera').textContent=view==='feed'?'Overview':'Remote feed';$('feed').hidden=view!=='feed';$('pause').textContent=s.status==='paused'?'Resume':'Pause';$('dodge').disabled=s.dashCd>0;$('field').disabled=s.shieldCd>0;
 if(s.events.length){eventMsg=s.events[s.events.length-1];s.events.length=0}
 $('message').textContent=s.status==='paused'?'Paused':eventMsg;
}
function inputs(){
 let x=Number(held.has('right'))-Number(held.has('left')),z=Number(held.has('down'))-Number(held.has('up')),fire=held.has('fire'),evade=held.has('dash'),protect=held.has('shield'),interact=held.has('interact');
 try{const p=[...navigator.getGamepads()].find(x=>x?.connected);if(p){const dead=v=>Math.abs(v||0)>.18?v:0;x+=dead(p.axes[0]);z+=dead(p.axes[1]);fire ||= !!p.buttons[0]?.pressed;evade ||= !!p.buttons[1]?.pressed;protect ||= !!p.buttons[2]?.pressed;interact ||= !!p.buttons[3]?.pressed;if(p.buttons[9]?.pressed&&!previousButtons[9])pause();previousButtons=p.buttons.map(b=>b.pressed)}}catch{}
 return {x,z,fire,dash:evade,shield:protect,interact};
}
function tick(t){raf=requestAnimationFrame(tick);if(!s||!render)return;const dt=Math.min(.06,(t-last)/1000);last=t;stepDefense(s,dt,inputs());render.render(s,view);hud();if(s.status==='complete'||s.status==='failed'){
 cancelAnimationFrame(raf);recordDefense(localStorage,s.scenario.id,s.safe);$('hud').hidden=true;$('pause').hidden=true;$('results').hidden=false;$('outcome').textContent=s.safe+' residents reached safety · '+s.disabled+' machines intercepted personally · '+s.squadDisabled+' by AI personnel · '+s.evaded+' arcade warnings evaded · relief capacity '+Math.round(s.clinic)+'%.';
 }}
function start(){held.clear();s=startDefense(createDefense($('scenario').value,$('role').value,$('mode').value));view=s.mode==='pilot'?'feed':'overview';try{render=new SkyshieldRenderer($('scene'),s);$('briefing').hidden=true;$('hud').hidden=false;$('pause').hidden=false;last=performance.now();hud();tick(last)}catch(e){$('error').hidden=false;$('error').textContent='WebGL rendering is unavailable.';console.warn(e)}}
function exit(){cancelAnimationFrame(raf);held.clear();s=null;render?.close();render=null;$('results').hidden=true;$('hud').hidden=true;$('pause').hidden=true;$('briefing').hidden=false}
function pause(){if(s){pauseDefense(s);held.clear();last=performance.now();hud()}}
function camera(){if(s?.mode==='pilot'){view=view==='feed'?'overview':'feed';hud()}}
$('start').onclick=start;$('reset').onclick=exit;$('again').onclick=exit;$('pause').onclick=pause;$('camera').onclick=camera;$('pulse').onclick=()=>s&&pulse(s);$('dodge').onclick=()=>s&&dash(s);$('field').onclick=()=>s&&shield(s);$('interact').onclick=()=>s&&recruitResident(s);
$('scene').addEventListener('pointerdown',e=>{if(s?.status==='playing'&&render){const target=render.aim(e.clientX,e.clientY);pulse(s,target)}});
const keys={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'fire',ShiftLeft:'dash',ShiftRight:'dash',KeyQ:'shield',KeyE:'interact'};
window.addEventListener('keydown',e=>{if(!s||/INPUT|SELECT/.test(e.target?.tagName))return;if(keys[e.code]){e.preventDefault();held.add(keys[e.code])}if(!e.repeat&&e.code==='Escape')pause();if(!e.repeat&&e.code==='KeyC')camera()});
window.addEventListener('keyup',e=>held.delete(keys[e.code]));
for(const b of document.querySelectorAll('[data-motion]')){b.addEventListener('pointerdown',e=>{e.preventDefault();held.add(b.dataset.motion);b.setPointerCapture(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>held.delete(b.dataset.motion))}
window.addEventListener('blur',()=>{held.clear();if(s?.status==='playing')pause()});window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);render?.close()});
function roster(){const r=rosterPage(page,$('search').value,20,Date.now()/1000);$('personnel').replaceChildren(...r.matches.map(m=>{const row=document.createElement('div');row.className='member';for(const [tag,val] of [['b',m.name],['small',m.tag],['span',m.specialty],['span',m.duty]]){const e=document.createElement(tag);e.textContent=val;row.append(e)}return row}));$('page-status').textContent=(r.total?Math.min(page*20+1,r.total):0)+'–'+Math.min((page+1)*20,r.total)+' / '+r.total;$('previous').disabled=page===0;$('next').disabled=(page+1)*20>=r.total}
$('roster').onclick=()=>{$('roster-panel').hidden=false;roster();rosterTimer=setInterval(roster,5000)};$('close-roster').onclick=()=>{$('roster-panel').hidden=true;clearInterval(rosterTimer)};$('search').oninput=()=>{page=0;roster()};$('previous').onclick=()=>{page--;roster()};$('next').onclick=()=>{page++;roster()};
window.TheDonSkyshield={snapshot:()=>s?{...defenseSnapshot(s),view}:null};document.body.dataset.ready='true';
