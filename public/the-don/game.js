import {EPISODES,OPENING,SOURCES} from './campaign.js';
import {createRun,step,interact,triggerShield,progressOf,goalOf,getSave,putSave,SIZE,EXIT} from './game-core.js';
import {WorldRenderer} from './render.js';
import {recordRescue} from './garden-profile.js';
import {addCaveEntrance,caveEntrance,nearCave} from './cave-entrance.js';
import {createAtlas} from './atlas.js';
import {createAssetPreview} from './arsenal-preview.js';
import {createArsenalUI,renderUtilityDebrief} from './arsenal-ui.js';
import {utilityStatus} from './arsenal.js';
import {createCampaignMenuPad} from './arsenal-menu-pad.js';
import {mobilityOperationHref} from './mobility-core.js';
import {readMemory,writeMemory,createCharacterSession,observeCharacter,openingLine,nextCharacterLine,recordCompletion,characterSnapshot,HISTORICAL_QUOTES} from './character-runtime.js';
const $=id=>document.getElementById(id),save=getSave(localStorage);
let current=0,screen='home',state=null,world=null,atlas=null,pausedByMap=false,playingBeforePause=false,raf=0,last=performance.now(),captionUntil=0;
let memory=readMemory(localStorage),character=null;
let narration=null,narrationEnabled=save.narration,availableNarration=new Set(),input={x:0,z:0,fire:false,aim:null},keys=new Set(),pad=null,difficulty='runner';
const panels=['home','briefing','catalog','result'], hud=$('hud'),touch=$('touch');
const stage=$('stage'), radar=$('radar'), rc=radar.getContext('2d');
const preview=createAssetPreview({panel:$('asset-preview'),host:$('preview-canvas'),title:$('preview-title'),turn:$('preview-turn'),quality:$('preview-quality'),stats:$('preview-stats'),close:$('preview-close')});
const arsenal=createArsenalUI({select:$('utility-select'),description:$('utility-description'),catalogToggle:$('equipment-toggle'),catalog:$('equipment-catalog'),status:$('utility-status'),guide:$('utility-guide'),action:$('utility-action'),storage:localStorage,onMessage:msg=>caption(msg,3),onPreview:preview.show,onClosePreview:preview.close,previewButton:$('utility-preview')});
// Menu controls are deliberately scoped away from live gameplay, the cave
// iframe, and the background behind an open inspection or atlas.
const menuPad=createCampaignMenuPad({doc:document,getPads:()=>navigator.getGamepads?.()||[],getScope:()=>{
 const scope=(id,back)=>({root:$(id),back});
 if(!$('map-panel').hidden)return scope('map-panel',()=>$('map-close').click());
 if(screen==='briefing'){
  if(!$('asset-preview').hidden)return scope('asset-preview',()=>$('preview-close').click());
  return scope('briefing',()=>{const toggle=$('equipment-toggle');if(toggle.getAttribute('aria-expanded')==='true'){toggle.click();toggle.focus()}else $('brief-back').click()});
 }
 if(screen==='home')return scope('home');
 if(screen==='catalog')return scope('catalog',()=>$('catalog-back').click());
 if(screen==='result')return scope('result',()=>$('return-home').click());
 return null;
}});
window.addEventListener('blur',menuPad.reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden)menuPad.reset()});
const runFor=ep=>createRun(ep,save.mode,difficulty,arsenal.selection(save.mode));
function setupWorld(ep){world.setup(ep,state);addCaveEntrance(world,ep.id)}
function cavePrompt(){
 const e=caveEntrance(state.episode.id),distance=Math.hypot(state.player.x-e.x,state.player.z-e.z);
 $('cave-guide').textContent=e.sector.name+' · '+Math.ceil(distance)+' units '+(state.player.x<e.x-2?'east':state.player.x>e.x+2?'west':'');
 $('cave-enter').hidden=!nearCave(state.player,e);
}
function enterCave(){
 if(screen!=='playing'||!state||!nearCave(state.player,caveEntrance(state.episode.id)))return false;
 screen='cave';keys.clear();input={x:0,z:0,fire:false,aim:null};hud.hidden=true;touch.hidden=true;$('pause').hidden=true;
 const e=caveEntrance(state.episode.id),frame=document.createElement('iframe');
 frame.title=e.sector.name+' vehicle operation';frame.id='cave-frame';frame.src=mobilityOperationHref({vehicle:'dustkart',role:state.mode,episode:state.episode.id,embedded:true});
 $('cave-title').textContent=e.sector.name;$('cave-content').replaceChildren(frame);$('cave-overlay').hidden=false;
 return true;
}
function leaveCave(){
 if(screen!=='cave')return;
 $('cave-content').replaceChildren();$('cave-overlay').hidden=true;screen='playing';hud.hidden=false;touch.hidden=false;$('pause').hidden=false;
 keys.clear();input={x:0,z:0,fire:false,aim:null};last=performance.now();refreshHUD();caption('Returned to the surface mission.',3);$('cave-enter').focus();
}
$('cave-enter').onclick=enterCave;$('cave-close').onclick=leaveCave;
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===$('cave-frame')?.contentWindow&&e.data==='the-don-return-to-mission')leaveCave()});
function doUtility(){if(screen==='playing'&&state)arsenal.activate(state)}
$('utility-action').addEventListener('click',doUtility);
function soundLabel(){const b=$('sound');b.textContent=narrationEnabled?'Narration on':'Narration off';b.setAttribute('aria-pressed',String(narrationEnabled))}
function stopAudio(){if(narration){narration.pause();narration.currentTime=0;narration=null}}
function narrate(id,force=false){if(!force&&!narrationEnabled)return;stopAudio();const file=id===0?'opening.mp3':'episode-'+id+'.mp3';if(!availableNarration.has(file)){if(force){alert('Recorded narration is not installed in this development build. The complete narration script is shown in the briefing.')}return}narration=new Audio(new URL('./narration/'+file,import.meta.url));narration.play().catch(()=>{if(force)alert('Narration playback could not start. The story remains available as text.')})}
async function loadNarration(){try{const r=await fetch(new URL('./narration/manifest.json',import.meta.url));if(r.ok){const j=await r.json();availableNarration=new Set(j.files||[])}}catch{}}
function openPanel(id){if(id!=='briefing')preview.close();screen=id;for(const x of panels)$(x).hidden=x!==id;const play=id==='playing';hud.hidden=!play;touch.hidden=!play;$('pause').hidden=!play;document.body.toggleAttribute('playing',play);keys.clear();input.fire=false}
function setMode(mode){save.mode=mode;putSave(localStorage,save);$('mobility-home').href=mobilityOperationHref({role:mode});$('play-don').setAttribute('aria-pressed',String(mode==='don'));$('play-ally').setAttribute('aria-pressed',String(mode==='ally'));if(screen==='home'&&world){state=runFor(EPISODES[0]);setupWorld(EPISODES[0])}}
function updateContinue(){$('continue').textContent=save.completed.length?'Continue campaign':'Start campaign';if(save.completed.length===9)$('continue').textContent='Replay campaign'}
function showHome(){stopAudio();character=null;openPanel('home');updateContinue();setMode(save.mode)}
function showBrief(i){character=null;current=i;const ep=EPISODES[i];$('mobility-brief').href=mobilityOperationHref({role:save.mode,episode:ep.id});$('cave-brief').href=mobilityOperationHref({vehicle:'dustkart',role:save.mode,episode:ep.id});arsenal.setRole(save.mode,ep.id);$('episode-num').textContent='EPISODE '+ep.id+' / 9';$('ep-title').textContent=ep.name;$('region').textContent=ep.region;$('narrative').textContent=ep.narrative;$('objective').textContent=ep.brief;$('historical').textContent='Historical record: '+ep.history+' All gameplay and dialogue are fictional.';openPanel('briefing');if(world){state=runFor(ep);setupWorld(ep)}narrate(ep.id)}
function menu(){openPanel('catalog');$('episode-grid').replaceChildren();for(const [i,ep] of EPISODES.entries()){const b=document.createElement('button'),s=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small');s.textContent='EPISODE '+ep.id+(save.completed.includes(ep.id)?' · COMPLETED':'');n.textContent=ep.name;d.textContent=ep.region;b.append(s,n,d);b.addEventListener('click',()=>showBrief(i));$('episode-grid').append(b)}}
function caption(msg,dur=4){$('caption').textContent=msg;captionUntil=performance.now()+dur*1000}
function launch(){if(!world)return;stopAudio();const ep=EPISODES[current];state=runFor(ep);character=createCharacterSession(ep,save.mode,memory,save.completed);setupWorld(ep);openPanel('playing');$('ally-name').textContent=save.mode==='ally'?'THE DON':'ALLY';$('mission-label').textContent='EPISODE '+ep.id+' · '+ep.name;caption(openingLine(character,ep),6);last=performance.now();refreshHUD()}
function end(){const won=state.status==='complete',ep=state.episode;if(won){memory=recordCompletion(memory,character,state);writeMemory(localStorage,memory);save.completed=Array.from(new Set([...save.completed,ep.id]));save.best[ep.id]=Math.max(save.best[ep.id]||0,state.score);putSave(localStorage,save);recordRescue(localStorage,ep.id,state.objects.filter(o=>o.kind==='civilian'&&o.state==='secured').length)}$('result-tag').textContent=won?'MISSION COMPLETE':'MISSION FAILED';$('result-title').textContent=won?ep.name:'Regroup and try again';$('result-story').textContent=won?ep.ending:'Your coalition can still regroup. Replay the episode and stay near your companion.';$('result-stats').textContent='Score '+state.score+' · Machine encounters '+state.kills+' · '+Math.floor(state.time)+' seconds';renderUtilityDebrief($('result-utility'),state);$('next').hidden=!won;$('next').textContent=current===8?'Return to campaign':'Next episode';openPanel('result')}
function refreshHUD(){cavePrompt();arsenal.update(state);if(character){const c=characterSnapshot(character);$('character-status').textContent='Simulated team\nMorale '+c.morale+' · trust '+c.trust;$('character-status').title=c.goal;}$('health').value=state.player.hp;$('ally-health').value=state.ally.hp;$('shield').value=state.shield;$('score').textContent='Score '+state.score;$('goal').textContent=goalOf(state);$('progress').value=progressOf(state);const w=radar.width,h=radar.height,pt=(p)=>[w/2+p.x/SIZE*(w*.44),h/2+p.z/SIZE*(h*.44)];rc.clearRect(0,0,w,h);rc.strokeStyle='#839b87';rc.lineWidth=.6;for(let i=1;i<5;i++){rc.beginPath();rc.arc(w/2,h/2,i*w/10,0,Math.PI*2);rc.stroke()}const dot=(p,c,r)=>{const [x,y]=pt(p);rc.beginPath();rc.arc(x,y,r,0,Math.PI*2);rc.fillStyle=c;rc.fill()};dot(EXIT,'#7cdbe9',5);dot(caveEntrance(state.episode.id),'#9be6ca',3.5);dot(state.player,'#d5f5db',4);dot(state.ally,'#e8bd6d',3);for(const d of state.drones)if(d.hp>0)dot(d,'#e78b66',2);for(const o of state.objects)if(o.state!=='secured')dot(o,'#f4d27b',3);if(state.boss?.hp>0)dot(state.boss,'#f27d52',5);if(state.episode.mode==='defend')dot(state.beacon,'#92e2b3',4)}
function keyInput(){return {x:(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+input.x,z:(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+input.z,fire:keys.has('Space')||input.fire,aim:input.aim}}
function togglePause(){if(screen==='playing'){playingBeforePause=true;screen='paused';keys.clear();input.fire=false;$('pause').textContent='Resume';caption('Paused. Select Resume to continue.',120)}else if(screen==='paused'){screen='playing';$('pause').textContent='Pause';last=performance.now();caption('Resumed.',1)}}
function doInteraction(){if(screen!=='playing'||enterCave()||interact(state))return;const line=nextCharacterLine(character,state,{manual:true});if(line)caption(line,5);else if(Math.hypot(state.player.x-state.ally.x,state.player.z-state.ally.z)>5)caption('Move near a gold objective or your companion.',2);else if(state.ally.hp<=0)caption('Your companion needs you nearby to recover.',2)}
function doShield(){if(screen==='playing'&&!triggerShield(state))caption('Protective field is recharging.',2)}
window.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||'')&&e.code!=='Escape')return;if((e.target===$('utility-action')||e.target===$('cave-enter'))&&['Space','Enter'].includes(e.code))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&['playing','paused'].includes(screen))e.preventDefault();if(e.code==='Escape'&&!e.repeat&&['playing','paused'].includes(screen))togglePause();if(e.code==='KeyE'&&!e.repeat)doInteraction();if(e.code==='KeyQ'&&!e.repeat)doShield();if(e.code==='KeyV'&&!e.repeat)doUtility();keys.add(e.code)});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();input.fire=false;if(screen==='playing')togglePause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='playing')togglePause()});
stage.addEventListener('pointerdown',e=>{if(screen!=='playing')return;e.preventDefault();input.aim=world.groundPoint(e.clientX,e.clientY);input.fire=true;stage.setPointerCapture?.(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(screen==='playing'&&input.fire)input.aim=world.groundPoint(e.clientX,e.clientY)});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,()=>{input.fire=false;input.aim=null});
for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(b.dataset.key);b.setPointerCapture?.(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key))}
$('touch-fire').addEventListener('pointerdown',e=>{e.preventDefault();input.fire=true;input.aim=null;$('touch-fire').setPointerCapture?.(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('touch-fire').addEventListener(ev,()=>input.fire=false);
$('touch-interact').addEventListener('click',doInteraction);$('touch-shield').addEventListener('click',doShield);
$('play-don').onclick=()=>setMode('don');$('play-ally').onclick=()=>setMode('ally');$('continue').onclick=()=>{const i=EPISODES.findIndex(e=>!save.completed.includes(e.id));showBrief(i<0?0:i)};$('choose').onclick=menu;$('catalog-back').onclick=showHome;$('brief-back').onclick=showHome;$('launch').onclick=launch;$('retry').onclick=()=>showBrief(current);$('return-home').onclick=showHome;$('next').onclick=()=>current<8?showBrief(current+1):showHome();$('pause').onclick=togglePause;$('brief-narrate').onclick=()=>narrate(EPISODES[current].id,true);
$('sound').onclick=()=>{narrationEnabled=!narrationEnabled;save.narration=narrationEnabled;putSave(localStorage,save);soundLabel();if(!narrationEnabled)stopAudio();else if(screen==='home')narrate(0,true);else if(screen==='briefing')narrate(EPISODES[current].id,true)};
for(const link of SOURCES){const li=document.createElement('li'),a=document.createElement('a');a.textContent=link.label;a.href=link.href;a.target='_blank';a.rel='noopener';li.append(a);$('sources').append(li)}
for(const q of HISTORICAL_QUOTES){const li=document.createElement('li'),a=document.createElement('a');li.append('Historical quotation (not gameplay): “'+q.text+'” — Donald Trump, '+q.date+' · ');a.textContent=q.context+' (archived transcript)';a.href=q.href;a.target='_blank';a.rel='noopener';li.append(a);$('sources').append(li)}
for(const [i,ep] of EPISODES.entries()){const o=document.createElement('option');o.value=i;o.textContent=ep.id+' · '+ep.region;$('map-select').append(o)}
$('atlas').onclick=async()=>{if(screen==='playing'){togglePause();pausedByMap=true}else pausedByMap=false;$('map-panel').hidden=false;$('map-select').value=current;if(!atlas)atlas=await createAtlas($('map'),EPISODES);atlas.select(current);atlas.zoom(false)};
$('map-close').onclick=()=>{$('map-panel').hidden=true;if(pausedByMap&&screen==='paused')togglePause();pausedByMap=false};$('map-overview').onclick=()=>atlas?.zoom(false);$('map-zoom').onclick=()=>atlas?.zoom(true);$('map-select').onchange=e=>atlas?.select(Number(e.target.value));window.addEventListener('resize',()=>{if(!$('map-panel').hidden)atlas?.draw()});
window.addEventListener('don-context-lost',()=>{if(screen==='playing')togglePause();caption('3D context lost. Reload this page to recover.',120)});
async function adaptBlueback(){try{const m=await import('../casino-floor/game-input.js');const settings=m.loadSettings();difficulty=settings.difficulty; m.installRemap([{id:'fire',label:'Pulse',code:'Space'},{id:'interact',label:'Interact',code:'KeyE'},{id:'reload',label:'Shield',code:'KeyQ'},{id:'utility',label:'Utility',code:'KeyV'}],()=>settings); // Reuse Blueback controls where available.
 if(m.GamepadInput){pad=new m.GamepadInput({move(x,y){input.x=x;input.z=-y},look(){},fire(v){input.fire=v;input.aim=null},aim(){},press(code,down){if(!down)return;if(code==='KeyE')doInteraction();if(code==='KeyQ')doShield();if(code==='KeyV')doUtility();if(code==='Escape')togglePause()},active:()=>screen==='playing'}, {0:'KeyE',1:'KeyQ',2:'KeyV',7:'fire',9:'Escape'},()=>settings)}}catch{/* standalone fallback: keyboard and touch remain functional */}}
let hudTime=0;
function tick(t){raf=requestAnimationFrame(tick);const dt=Math.min(.06,(t-last)/1000||.016);last=t;if(pad?.poll)try{pad.poll(dt)}catch{pad=null}menuPad.poll();if(screen==='playing'&&state){step(state,dt,keyInput());observeCharacter(character,state);if(state.events.length){caption(state.events.splice(0).join(' · '));}else if(!captionUntil||t>captionUntil){const line=nextCharacterLine(character,state);if(line)caption(line,5);else if(captionUntil){$('caption').textContent='';captionUntil=0}}hudTime+=dt;if(hudTime>.08){refreshHUD();hudTime=0}if(state.status!=='playing'){refreshHUD();end()}}if(world&&state&&screen!=='paused'&&screen!=='cave'){world.update(state,dt)}}
try{world=new WorldRenderer(stage);state=runFor(EPISODES[0]);setupWorld(EPISODES[0]);soundLabel();showHome();loadNarration();adaptBlueback();raf=requestAnimationFrame(tick);document.body.dataset.ready='true'}catch(e){document.body.dataset.ready='error';$('continue').disabled=true;$('choose').disabled=true;const p=document.createElement('p');p.className='fiction';p.textContent='3D rendering is unavailable on this device. Try a modern WebGL-capable browser.';$('home').querySelector('.intro').append(p);console.warn('THE DON setup:',e.message)}
// Local regression harness can inspect non-sensitive simulation state. No server, location or account data.
window.TheDon={snapshot:()=>state?{screen,episode:current+1,mode:state.mode,player:{...state.player},ally:{...state.ally},status:state.status,progress:state.progress,score:state.score,drones:state.drones.length,character:characterSnapshot(character),utility:utilityStatus(state),ready:document.body.dataset.ready}:null};

