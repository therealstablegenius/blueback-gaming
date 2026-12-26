import {DonHudExtensions,domainFor} from './DonHudExtensions.js';
import {installDonHudControls} from './DonHudControls.js';
import {FLEET,CAVES,fleetFor,createMobility,begin,stepMobility,toggleMobilityPause,useAux,auxiliaryName,partnerName,mobilitySnapshot} from './mobility-core.js';
import {MobilityInput} from './mobility-input.js';
import {MobilityRenderer} from './mobility-render.js';
import {recordCourse} from './garden-profile.js';
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search);
const {Comms,RankCard}=DonHudExtensions;
const hudControls=installDonHudControls({Comms});
const embedded=query.get('embedded')==='1'&&window.parent!==window;
if(embedded){$('campaign-return').textContent='‹ Surface mission';$('campaign-return').onclick=e=>{e.preventDefault();window.parent.postMessage('the-don-return-to-mission',location.origin)}}
const groups=[['all','All 21'],['air','Aircraft'],['personal','Personal flyers'],['surface','Hovercraft'],['land','Cave karts'],['sub','Submarine']];
let chosen=embedded?'dustkart':'zephyr',category=embedded?'land':'all',state=null,renderer=null,last=performance.now(),raf=0;
const held=new Set(), padInput=new MobilityInput();
let padStatus='',visible=!document.hidden;
try{$('role').value=JSON.parse(localStorage.getItem('bb-the-don-v1')||'{}').mode==='don'?'don':'ally'}catch{}
for(const c of CAVES){const opt=document.createElement('option');opt.value=c.id;opt.textContent='Episode '+c.id+' · '+c.name;$('episode').append(opt)}
$('episode').value=String(Math.min(9,Math.max(1,Number(query.get('episode'))||1)));
if(FLEET.some(c=>c.id===query.get('vehicle')&&(!embedded||c.kind==='land')))chosen=query.get('vehicle');
if(embedded){$('episode').disabled=true;$('role').disabled=true}
const roleDescription=()=>{$('role-description').textContent=$('role').value==='don'?'Take full command of thrust, elevation, and tactical beacons.':'Hold formation, follow the lead craft, and survive the course.'};
$('role').addEventListener('change',roleDescription);roleDescription();
try{$('radio-sound').checked=localStorage.getItem('bb-the-don-radio-sound')!=='off'}catch{}
$('radio-sound').addEventListener('change',()=>{try{localStorage.setItem('bb-the-don-radio-sound',$('radio-sound').checked?'on':'off')}catch{}});
function sectorOf(s){return s.cave?s.cave.name+' · Cave sector':s.craft.kind==='sub'?'Underwater survey':s.craft.kind==='surface'?'Coastal rescue':'Sky formation'}
function parOf(s){return Math.abs(s.gates.at(-1)?.z||500)/(s.craft.speed*.75)}
function commsTelemetry(s){return {pace:s.speed,maxPace:s.craft.speed,reservePct:s.energy,sector:sectorOf(s),vehicleMode:domainFor(s.craft.kind),inCave:!!s.cave,isPaused:s.status==='paused',isComplete:s.status==='complete',elapsedSeconds:s.time}}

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
function input(pad){
 return {x:Number(held.has('right'))-Number(held.has('left'))+pad.x,y:Number(held.has('up'))-Number(held.has('down'))+pad.y,power:Number(held.has('more'))-Number(held.has('less'))+pad.power,aux:held.has('aux')};
}
function menuControls(){return [...(state?.status==='complete'?$('result'):$('hangar')).querySelectorAll('button,select')].filter(e=>!e.disabled&&!e.hidden&&e.getClientRects().length)}
function menuPad(edges){
 const controls=menuControls();if(!controls.length)return;
 let index=controls.indexOf(document.activeElement);
 if(index<0){controls[0].focus();index=0}
 const target=controls[index],back=edges.includes(12)||edges.includes(14),forward=edges.includes(13)||edges.includes(15);
 if(target.tagName==='SELECT'&&(edges.includes(14)||edges.includes(15))){
  const dir=edges.includes(15)?1:-1;target.selectedIndex=Math.max(0,Math.min(target.options.length-1,target.selectedIndex+dir));
  target.dispatchEvent(new Event('change',{bubbles:true}));return;
 }
 if(back!==forward){controls[(index+(forward?1:-1)+controls.length)%controls.length].focus();return}
 if(edges.includes(0)&&target.tagName==='BUTTON')target.click();
 else if(state?.status==='complete'&&edges.includes(1))hangar();
}
function pollPad(){
 let pads=[];try{pads=navigator.getGamepads?.()||[]}catch{}
 const pad=padInput.poll(pads),status=pad.connected?(pad.armed?'Controller ready':'Release controller controls to reconnect'):'No standard controller detected';
 if(status!==padStatus){
  padStatus=status;document.body.classList.toggle('controller-connected',pad.connected);$('controller-status').textContent=status;$('pad-help').hidden=!pad.connected;
 }
 if(pad.lost&&state?.status==='playing'){pause();return {...pad,x:0,y:0,power:0,edges:[]}}
 if(!pad.armed)return pad;
 if(state?.status==='complete'){if(pad.edges.includes(1))hangar();else if(!hudControls.handleRankCard(pad)&&pad.edges.length)menuPad(pad.edges);return pad}
 if(!state){if(pad.edges.length)menuPad(pad.edges);return pad}
 if(pad.edges.includes(9)){pause();return {...pad,x:0,y:0,power:0,edges:[]}}
 if(state.status==='paused'){if(pad.edges.includes(1))hangar();return pad}
 if(pad.edges.includes(3))camera();
 if(pad.edges.includes(2)){state.lights=!state.lights}
 if(pad.edges.includes(1)&&state.craft.kind==='sub')useAux(state,'rescue');
 else if(pad.edges.includes(0))useAux(state);
 return pad;
}
function frame(t){
 raf=requestAnimationFrame(frame);const dt=Math.min(.06,Math.max(0,(t-last)/1000));last=t;
 if(!visible)return;
 const before=state,pad=pollPad();
 if(!state||!renderer||state!==before||state.status==='complete')return;
 stepMobility(state,dt,input(pad));renderer.render(state);hud();Comms.update(commsTelemetry(state));
 if(state.status==='complete'){recordCourse(localStorage,state.craft.id,state.cleared);$('hud').hidden=true;$('pause').hidden=true;$('result').hidden=false;$('result-title').textContent=state.craft.name;$('result-score').textContent=state.cleared+' of '+state.gates.length+' gates cleared · '+state.auxUses+' auxiliary activations.';RankCard.show({role:state.role,craftId:state.craft.id,craftName:state.craft.name,vehicleMode:domainFor(state.craft.kind),sector:sectorOf(state),elapsedSeconds:state.time,parSeconds:parOf(state),reservePct:state.energy,rescueUsed:state.rescueUsed,cleared:state.cleared,totalGates:state.gates.length});hudControls.focusRankCard()}
}
function start(){held.clear();padInput.reset();RankCard.hide();Comms.reset();hudControls.reset();$('error').hidden=true;state=begin(createMobility(chosen,$('role').value,Number($('episode').value)));try{renderer ||= new MobilityRenderer($('scene'),$('quality').value);renderer.setup(state);$('hangar').hidden=true;$('result').hidden=true;$('hud').hidden=false;$('pause').hidden=false;last=performance.now();hud();Comms.init(state.role,domainFor(state.craft.kind));Comms.update(commsTelemetry(state));document.activeElement?.blur?.()}catch(e){state=null;renderer?.close();renderer=null;$('error').hidden=false;$('error').textContent='The 3D renderer could not start on this device.';console.warn(e)}}
function hangar(){held.clear();Comms.reset();RankCard.hide();hudControls.reset();state=null;$('hud').hidden=true;$('result').hidden=true;$('pause').hidden=true;$('hangar').hidden=false;renderer?.close();renderer=null;const choice=$('fleet').querySelector('[aria-pressed=true]');choice?.focus()}
function pause(){if(state){toggleMobilityPause(state);held.clear();last=performance.now();if(state.status==='paused')Comms.suspend();else Comms.resume();hud()}}
function camera(){if(state){state.view=state.view==='station'?'chase':'station';hud();renderer.render(state)}}
$('start').onclick=start;$('reset').onclick=hangar;$('again').onclick=hangar;$('pause').onclick=pause;$('camera').onclick=camera;$('aux').onclick=()=>{if(state){useAux(state);hud()}};$('lights').onclick=()=>{if(state){state.lights=!state.lights;hud()}};$('rescue').onclick=()=>{if(state){useAux(state,'rescue');hud()}};
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',Equal:'more',NumpadAdd:'more',Minus:'less',NumpadSubtract:'less',Space:'aux'};
window.addEventListener('keydown',e=>{if(!state||$('hud').hidden||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||''))return;if(keys[e.code]){e.preventDefault();held.add(keys[e.code])}if(!e.repeat&&e.code==='KeyC')camera();if(!e.repeat&&e.code==='Escape')pause()});
window.addEventListener('keyup',e=>held.delete(keys[e.code]));
for(const b of document.querySelectorAll('[data-motion]')){b.addEventListener('pointerdown',e=>{e.preventDefault();held.add(b.dataset.motion);b.setPointerCapture?.(e.pointerId)});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>held.delete(b.dataset.motion))}
function suspendInput(){held.clear();padInput.reset();if(state?.status==='playing')pause();else if(state?.status==='complete')Comms.suspend()}
window.addEventListener('blur',()=>{visible=false;suspendInput()});
window.addEventListener('focus',()=>{visible=!document.hidden;last=performance.now()});
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;last=performance.now();if(!visible)suspendInput()});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);raf=0;suspendInput();if(state)hangar()});
window.addEventListener('pageshow',()=>{visible=!document.hidden;last=performance.now();if(!raf)raf=requestAnimationFrame(frame)});
raf=requestAnimationFrame(frame);
window.TheDonMobility={snapshot:()=>state?mobilitySnapshot(state):null,graphics:()=>state&&renderer?renderer.telemetry():null,radio:()=>Comms.snapshot(),rank:()=>RankCard.snapshot()};document.body.dataset.ready='true';
