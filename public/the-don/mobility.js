import {FLEET,CAVES,fleetFor,createMobility,begin,stepMobility,toggleMobilityPause,useAux,auxiliaryName,partnerName,mobilitySnapshot} from './mobility-core.js';
import {MobilityRenderer} from './mobility-render.js';
import {recordCourse} from './garden-profile.js';
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search);
const embedded=query.get('embedded')==='1'&&window.parent!==window;
if(embedded){$('campaign-return').textContent='‹ Surface mission';$('campaign-return').onclick=e=>{e.preventDefault();window.parent.postMessage('the-don-return-to-mission',location.origin)}}
const groups=[['all','All 21'],['air','Aircraft'],['personal','Personal flyers'],['surface','Hovercraft'],['land','Cave karts'],['sub','Submarine']];
let chosen=embedded?'dustkart':'zephyr',category=embedded?'land':'all',state=null,renderer=null,last=performance.now(),raf=0;
const held=new Set();
try{$('role').value=JSON.parse(localStorage.getItem('bb-the-don-v1')||'{}').mode==='don'?'don':'ally'}catch{}
for(const c of CAVES){const opt=document.createElement('option');opt.value=c.id;opt.textContent='Episode '+c.id+' · '+c.name;$('episode').append(opt)}
$('episode').value=String(Math.min(9,Math.max(1,Number(query.get('episode'))||1)));
if(FLEET.some(c=>c.id===query.get('vehicle')&&(!embedded||c.kind==='land')))chosen=query.get('vehicle');
if(embedded){$('episode').disabled=true;$('role').disabled=true}
function select(id){chosen=id;const c=fleetFor(id);$('selected-name').textContent=c.name;$('selected-type').textContent=c.kind.toUpperCase()+' · '+c.station.toUpperCase();$('selected-info').textContent=c.kind==='land'?'Explore the episode cave operations center with fictional rapid pulse effects.':c.kind==='sub'?'Underwater survey, depth control, systems reserve and virtual sonar pulse.':c.kind==='surface'?'Coastal hover course and rescue beacon.':'Pilot a fictional aircraft in formation with your AI partner.';for(const b of $('fleet').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.craft===id))}
function list(){const host=$('fleet');host.replaceChildren();for(const c of FLEET.filter(c=>category==='all'||c.kind===category)){const b=document.createElement('button'),n=document.createElement('strong'),d=document.createElement('small');b.dataset.craft=c.id;n.textContent=c.name;d.textContent=c.station;b.append(n,d);b.onclick=()=>select(c.id);host.append(b)}if(category!=='all'&&fleetFor(chosen).kind!==category)chosen=FLEET.find(c=>c.kind===category).id;select(chosen)}
for(const [id,label] of groups.filter(([id])=>!embedded||id==='land')){const b=document.createElement('button');b.textContent=label;b.dataset.group=id;b.setAttribute('aria-pressed',String(category===id));b.onclick=()=>{category=id;for(const a of $('categories').children)a.setAttribute('aria-pressed',String(a===b));list()};$('categories').append(b)}
list();
function hud(){
 const s=state,c=s.craft,g=s.gates[s.gate];
 $('type').textContent=c.kind.toUpperCase()+' · '+c.station.toUpperCase();$('vehicle').textContent=c.name;$('partner').textContent='AI partner: '+partnerName(s);$('sector').textContent=s.cave?s.cave.name.toUpperCase():c.kind==='sub'?'UNDERWATER SURVEY':c.kind==='surface'?'COASTAL RESCUE':'SKY FORMATION';
 $('route').textContent='Gates '+s.cleared+' / '+s.gates.length;
 $('guide').textContent=g?'Next: '+Math.max(0,Math.round(s.player.z-g.z))+' units · '+(Math.abs(g.x-s.player.x)<5?'centered':g.x>s.player.x?'right':'left'):'Course ended';
 $('view-label').textContent=s.status==='paused'?'PAUSED':s.view==='station'?c.station.toUpperCase():'CHASE VIEW';
 $('speed').textContent=Math.round(s.speed);$('height-label').textContent=c.kind==='sub'?'DEPTH':c.kind==='land'||c.kind==='surface'?'ROUTE':'ELEVATION';$('height').textContent=c.kind==='land'||c.kind==='surface'?Math.round(-s.player.z):Math.round(Math.abs(s.player.y));
 $('power').textContent=Math.round(s.throttle*100)+'%';$('power-bar').value=s.throttle*100;$('reserve').textContent=Math.round(s.energy)+'%';$('reserve-bar').value=s.energy;$('aux').textContent=auxiliaryName(s)+(s.auxCooldown>0?' · '+Math.ceil(s.auxCooldown)+'s':'');$('aux').disabled=s.auxCooldown>0||s.status!=='playing';$('lights').textContent=s.lights?'Lights on':'Lights dim';$('rescue').hidden=c.kind!=='sub';$('rescue').disabled=s.auxCooldown>0||s.status!=='playing';$('camera').textContent=s.view==='station'?'Chase view':'Station view';$('pause').textContent=s.status==='paused'?'Resume':'Pause';
}
function input(){
 let x=Number(held.has('right'))-Number(held.has('left')),y=Number(held.has('up'))-Number(held.has('down')),power=Number(held.has('more'))-Number(held.has('less')),aux=held.has('aux');
 try{const p=[...navigator.getGamepads()].find(p=>p?.connected);if(p){const dz=v=>Math.abs(v||0)>.18?v:0;x+=dz(p.axes[0]);y-=dz(p.axes[1]);power+=Number(!!p.buttons[5]?.pressed)-Number(!!p.buttons[4]?.pressed);aux ||= !!p.buttons[0]?.pressed}}catch{}
 return {x,y,power,aux};
}
function frame(t){raf=requestAnimationFrame(frame);if(!state||!renderer)return;const dt=Math.min(.06,Math.max(0,(t-last)/1000));last=t;stepMobility(state,dt,input());renderer.render(state);hud();if(state.status==='complete'){recordCourse(localStorage,state.craft.id,state.cleared);cancelAnimationFrame(raf);$('hud').hidden=true;$('pause').hidden=true;$('result').hidden=false;$('result-title').textContent=state.craft.name;$('result-score').textContent=state.cleared+' of '+state.gates.length+' gates cleared · '+state.auxUses+' auxiliary activations.'}}
function start(){held.clear();$('error').hidden=true;state=begin(createMobility(chosen,$('role').value,Number($('episode').value)));try{renderer ||= new MobilityRenderer($('scene'),$('quality').value);renderer.setup(state);$('hangar').hidden=true;$('result').hidden=true;$('hud').hidden=false;$('pause').hidden=false;last=performance.now();hud();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}catch(e){$('error').hidden=false;$('error').textContent='The 3D renderer could not start on this device.';console.warn(e)}}
function hangar(){cancelAnimationFrame(raf);held.clear();state=null;$('hud').hidden=true;$('result').hidden=true;$('pause').hidden=true;$('hangar').hidden=false;renderer?.close();renderer=null}
function pause(){if(state){toggleMobilityPause(state);held.clear();last=performance.now();hud()}}
function camera(){if(state){state.view=state.view==='station'?'chase':'station';hud();renderer.render(state)}}
$('start').onclick=start;$('reset').onclick=hangar;$('again').onclick=hangar;$('pause').onclick=pause;$('camera').onclick=camera;$('aux').onclick=()=>{if(state){useAux(state);hud()}};$('lights').onclick=()=>{if(state){state.lights=!state.lights;hud()}};$('rescue').onclick=()=>{if(state){useAux(state,'rescue');hud()}};
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',Equal:'more',NumpadAdd:'more',Minus:'less',NumpadSubtract:'less',Space:'aux'};
window.addEventListener('keydown',e=>{if(!state||$('hud').hidden||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||''))return;if(keys[e.code]){e.preventDefault();held.add(keys[e.code])}if(!e.repeat&&e.code==='KeyC')camera();if(!e.repeat&&e.code==='Escape')pause()});
window.addEventListener('keyup',e=>held.delete(keys[e.code]));
for(const b of document.querySelectorAll('[data-motion]')){b.addEventListener('pointerdown',e=>{e.preventDefault();held.add(b.dataset.motion);b.setPointerCapture?.(e.pointerId)});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>held.delete(b.dataset.motion))}
window.addEventListener('blur',()=>{held.clear();if(state?.status==='playing')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&state?.status==='playing')pause()});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);renderer?.close()});
window.TheDonMobility={snapshot:()=>state?mobilitySnapshot(state):null,graphics:()=>state&&renderer?renderer.telemetry():null};document.body.dataset.ready='true';
