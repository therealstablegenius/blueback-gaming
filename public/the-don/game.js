import {EPISODES,OPENING,SOURCES} from './campaign.js';
import {createRun,step,interact,triggerShield,progressOf,goalOf,getSave,putSave,SIZE,EXIT} from './game-core.js';
import {WorldRenderer} from './render.js';
import {createAtlas} from './atlas.js';
import {NarrationPlayer} from './narration-player.js';
import {CaptionTimeline} from './caption-timeline.js';
import {companionRecoveryPresentation,updateRecoveryHud,drawCompanionRadar} from './companion-presentation.js';
import {readMemory,writeMemory,createCharacterSession,observeCharacter,openingLine,nextCharacterLine,recordCompletion,characterSnapshot,completionBanter,HISTORICAL_QUOTES} from './character-runtime.js';
const $=id=>document.getElementById(id),save=getSave(localStorage);
let current=0,screen='home',state=null,world=null,atlas=null,pausedByMap=false,playingBeforePause=false,raf=0,last=performance.now();
const captions=new CaptionTimeline();
let memory=readMemory(localStorage),character=null,inspecting=false;
let narrationEnabled=save.narration,input={x:0,z:0,fire:false,aim:null},keys=new Set(),pad=null,difficulty='runner';
const panels=['home','briefing','catalog','result'], hud=$('hud'),touch=$('touch');
const stage=$('stage'), radar=$('radar'), rc=radar.getContext('2d');
const narration=new NarrationPlayer({enabled:narrationEnabled,makeAudio:file=>{const a=new Audio(new URL('./narration/'+file,import.meta.url));a.volume=.75;return a},onStatus:soundLabel});
function soundLabel(status=narration.status()){
 const b=$('sound');b.textContent=status.oneShot?'Stop replay':status.loading?'Loading narration…':!status.available?'Narration unavailable':status.enabled?(status.problem?'Narration needs attention':status.captionOnly?'Text-only cue':'Narration on'):'Narration off';
 b.title=status.oneShot?'Stop this one-time recording. Automatic narration remains off.':status.loading?'Checking for installed recordings. Written dialogue remains available.':status.problem||(!status.available?'Recorded audio has not been installed. Written dialogue is still available.':status.enabled?(status.captionOnly?'This cue has no recording. Narration remains enabled; select to disable narration.':'Disable narration'):'Enable narration');
 b.setAttribute('aria-busy',String(status.loading));
 // A temporary stop action is not a preference toggle. Restore toggle semantics once it ends.
 if(status.oneShot)b.removeAttribute('aria-pressed');
 else b.setAttribute('aria-pressed',String(status.enabled&&!status.loading&&status.available>0));
}
function stopAudio(){narration.stop()}
function narrate(id,force=false,includeOpening=false){
 const queued=narration.sequence(id===0?['opening']:includeOpening?['opening','episode-'+id]:['episode-'+id],{force});
 if(force&&!queued)alert('The recording has not been installed. The story is still available as text.');
 return queued;
}
async function loadNarration(){
 narration.beginLoad();
 try{const r=await fetch(new URL('./narration/manifest.json',import.meta.url));if(r.ok){narration.install(await r.json());return}}catch{}
 narration.install(null);
}
function openPanel(id){clearShieldFeedback();stopAudio();captions.clear();paintCaption(null);closeInspection();$('inspect-character').hidden=true;$('pause').textContent='Pause';screen=id;for(const x of panels)$(x).hidden=x!==id;const play=id==='playing';hud.hidden=!play;touch.hidden=!play;$('pause').hidden=!play;$('gameplay-camera').hidden=!play;document.body.toggleAttribute('playing',play);keys.clear();input.fire=false}
function setMode(mode){save.mode=mode;putSave(localStorage,save);$('play-don').setAttribute('aria-pressed',String(mode==='don'));$('play-ally').setAttribute('aria-pressed',String(mode==='ally'));if(screen==='home'&&world&&!world.contextLost){state=createRun(EPISODES[0],save.mode,difficulty);world.setup(EPISODES[0],state)}}
function updateContinue(){$('continue').textContent=save.completed.length?'Continue campaign':'Start campaign';if(save.completed.length===9)$('continue').textContent='Replay campaign'}
function showHome(){stopAudio();character=null;openPanel('home');updateContinue();setMode(save.mode)}
function showBrief(i,includeOpening=false){character=null;current=i;const ep=EPISODES[i];$('episode-num').textContent='EPISODE '+ep.id+' / 9';$('ep-title').textContent=ep.name;$('region').textContent=ep.region;$('narrative').textContent=ep.narrative;$('objective').textContent=ep.brief;$('historical').textContent='Historical record: '+ep.history+' All gameplay and dialogue are fictional.';openPanel('briefing');if(world&&!world.contextLost){state=createRun(ep,save.mode,difficulty);world.setup(ep,state)}narrate(ep.id,false,includeOpening)}
function menu(){openPanel('catalog');$('episode-grid').replaceChildren();for(const [i,ep] of EPISODES.entries()){const b=document.createElement('button'),s=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small');s.textContent='EPISODE '+ep.id+(save.completed.includes(ep.id)?' · COMPLETED':'');n.textContent=ep.name;d.textContent=ep.region;b.append(s,n,d);b.addEventListener('click',()=>showBrief(i));$('episode-grid').append(b)}}
function paintCaption(active){$('caption').textContent=active?.text||'';world?.setDialogueContext(active?.context??null)}
let shieldFeedbackTimer=0;
function clearShieldFeedback(){
 clearTimeout(shieldFeedbackTimer);shieldFeedbackTimer=0;
 $('shield-feedback').textContent='';
}
function caption(msg,dur=4,context=null){
 // Keep a verified spoken caption visible for its measured recording length.
 // Mission/recovery events can still replace it immediately under the existing priority.
 const voiced=screen==='playing'&&narrationEnabled?narration.captionPlaybackDuration(msg):0;
 const now=performance.now();
 // An identical new occurrence can arrive in the expiry frame, before
 // updateGameplayCaption clears the previous owner. Release only an expired,
 // unheld occurrence; never restart audible speech or a natural clip handoff.
 if(screen==='playing'&&captions.active?.text===msg&&captions.expired(now)&&!narration.holdsGameplayCaption(msg))
  narration.clearGameplayCaption();
 paintCaption(captions.show(msg,Math.max(dur,voiced?voiced+.15:0),context,now));
 if(screen==='playing')narration.presentGameplayCaption(msg)
}
// Enabling narration is a fresh opt-in for the still-visible cue. Replay an
// installed recording from its start, keep the existing facial context and
// extend only the spoken cue's deadline to its measured duration.
function startVisibleNarration(active,now=performance.now()){
 if(!narrationEnabled||!active||now>=active.until)return;
 const voiced=narration.captionPlaybackDuration(active.text);
 if(voiced)active.until=Math.max(active.until,now+(voiced+.15)*1000);
 narration.presentGameplayCaption(active.text);
}
function restorePlayingCaption(){
 const now=performance.now(),restored=captions.restore(now);
 // Normal pause/resume retains the media owner. Muting clears that owner;
 // an opt-in made while paused may start the restored cue only on resume.
 if(!restored)narration.clearGameplayCaption();
 else if(narration.gameplayCaption===null)startVisibleNarration(restored,now);
 paintCaption(restored||captions.show('Resumed.',1,null,now));
}
function launch(){if(!world||world.contextLost)return;stopAudio();const ep=EPISODES[current];state=createRun(ep,save.mode,difficulty);character=createCharacterSession(ep,save.mode,memory,save.completed);world.setup(ep,state);openPanel('playing');$('ally-name').textContent=save.mode==='ally'?'THE DON':'ALLY';$('mission-label').textContent='EPISODE '+ep.id+' · '+ep.name;caption(openingLine(character,ep),6,character.lastContext);last=performance.now();refreshHUD()}
// Results can remain on screen while the listener changes their narration
// preference. Replay the existing outcome sequence, never the completion/save
// transition itself, and use the already displayed fictional debrief text.
function narrateResult(){
 if(screen!=='result'||!state||!state.episode)return false;
 const banter=$('result-banter').textContent;
 const outcome=state.status==='complete'?['caption:Mission complete.','ending-'+state.episode.id]:['failure'];
 return narration.sequence([...outcome,...(banter?['caption:'+banter]:[])]);
}
function end(){const won=state.status==='complete',ep=state.episode;if(won){memory=recordCompletion(memory,character,state);writeMemory(localStorage,memory);save.completed=Array.from(new Set([...save.completed,ep.id]));save.best[ep.id]=Math.max(save.best[ep.id]||0,state.score);putSave(localStorage,save)}$('result-tag').textContent=won?'MISSION COMPLETE':'MISSION FAILED';$('result-title').textContent=won?ep.name:'Regroup and try again';$('result-story').textContent=won?ep.ending:'Your coalition can still regroup. Replay the episode and stay near your companion.';const banter=completionBanter(character,state);$('result-banter').textContent=banter||'';$('result-banter').hidden=!banter;const spirit=characterSnapshot(character).spirit;$('result-spirit').textContent='Simulated spirit · '+spirit.stance+' · Conviction '+spirit.conviction+' · Courage '+spirit.courage+' · Hope '+spirit.hope;$('result-stats').textContent='Score '+state.score+' · Machine encounters '+state.kills+' · '+Math.floor(state.time)+' seconds';$('next').hidden=!won;$('next').textContent=current===8?'Return to campaign':'Next episode';openPanel('result');narrateResult()}
function refreshHUD(){if(character){const c=characterSnapshot(character);$('character-status').textContent='Simulated team\nMorale '+c.morale+' · trust '+c.trust;$('character-status').title=c.goal;const spirit=c.spirit;$('spirit-status').textContent='Spirit · '+spirit.stance+'\nConviction '+spirit.conviction+' · Courage '+spirit.courage+' · Hope '+spirit.hope;}$('health').value=state.player.hp;$('ally-health').value=state.ally.hp;const recovery=companionRecoveryPresentation(state);updateRecoveryHud($('recovery-status'),recovery);$('shield').value=state.shield;$('score').textContent='Score '+state.score;$('goal').textContent=goalOf(state);$('progress').value=progressOf(state);const w=radar.width,h=radar.height,pt=(p)=>[w/2+p.x/SIZE*(w*.44),h/2+p.z/SIZE*(h*.44)];rc.clearRect(0,0,w,h);rc.strokeStyle='#839b87';rc.lineWidth=.6;for(let i=1;i<5;i++){rc.beginPath();rc.arc(w/2,h/2,i*w/10,0,Math.PI*2);rc.stroke()}const dot=(p,c,r)=>{const [x,y]=pt(p);rc.beginPath();rc.arc(x,y,r,0,Math.PI*2);rc.fillStyle=c;rc.fill()};dot(EXIT,'#7cdbe9',5);dot(state.player,'#d5f5db',4);drawCompanionRadar(rc,...pt(state.ally),recovery);for(const d of state.drones)if(d.hp>0)dot(d,'#e78b66',2);for(const o of state.objects)if(o.state!=='secured')dot(o,'#f4d27b',3);if(state.boss?.hp>0)dot(state.boss,'#f27d52',5);if(state.episode.mode==='defend')dot(state.beacon,'#92e2b3',4)}
function keyInput(){return {x:(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+input.x,z:(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+input.z,fire:keys.has('Space')||input.fire,aim:input.aim}}
function closeInspection(){inspecting=false;document.body.removeAttribute('data-inspecting');world?.endInspection();$('inspect-character').setAttribute('aria-pressed','false');$('inspect-character').textContent='Character view';}
function toggleInspection(){if(screen!=='paused'||!state||!world||world.contextLost)return;if(inspecting){closeInspection();world.renderGameplay();caption('Paused. Select Resume to continue.',120);return}if(!world.inspectDon(state)){caption('Character view is unavailable while the companion is down.',120);return}inspecting=true;document.body.setAttribute('data-inspecting','');$('inspect-character').setAttribute('aria-pressed','true');$('inspect-character').textContent='Arena view';caption('THE DON · Original fictional character design. Campaign paused.',120)}
function toggleGameplayCamera(){if(!['playing','paused'].includes(screen)||inspecting||!world||world.contextLost||!state)return;
 const view=world.gameplayView==='close'?'wide':'close';input.fire=false;input.aim=null;world.setGameplayView(view,state);
 const b=$('gameplay-camera');b.textContent=view==='close'?'Wide view':'Close view';b.setAttribute('aria-pressed',String(view==='wide'));
}
function togglePause(){if(screen==='playing'){clearShieldFeedback();playingBeforePause=true;captions.suspend(performance.now(),{keepActive:narration.holdsGameplayCaption(captions.active?.text)});screen='paused';narration.pause();world?.freezeNarrationPose?.();keys.clear();input.fire=false;$('pause').textContent='Resume';$('inspect-character').hidden=false;caption('Paused. Select Resume to continue.',120)}else if(screen==='paused'){if(world?.contextLost)return;closeInspection();$('inspect-character').hidden=true;screen='playing';narration.resume();$('pause').textContent='Pause';last=performance.now();restorePlayingCaption()}}
function doInteraction(){
 if(screen!=='playing'||interact(state))return;
 // An ordinary repeat check-in must not cut off the current recorded reply.
 // Core objectives above and urgent/downed/distant context retain priority;
 // no extra cooldown is consumed, and silent/blocked/ended media never locks input.
 if(state.player.hp>=35&&state.ally.hp>=35&&Math.hypot(state.player.x-state.ally.x,state.player.z-state.ally.z)<=5
   &&captions.active?.context==='checkin'&&narration.isSpeakingCaption(captions.active.text))return;
 const line=nextCharacterLine(character,state,{manual:true});
 if(line){
  caption(line,5,character.lastContext);
  world.beginCheckIn(state);
 }else if(state.ally.hp<=0)caption(companionRecoveryPresentation(state).hint,3);
 else if(Math.hypot(state.player.x-state.ally.x,state.player.z-state.ally.z)>5)caption('Move near a gold objective or your companion.',2);
}
function doShield(){
 if(screen!=='playing')return;
 if(triggerShield(state)){clearShieldFeedback();return;}
 // A rejected command is UI feedback, not a new spoken story event.
 // Keep the exact advancing recording (or its bounded natural handoff).
 if(narration.holdsGameplayCaption(captions.active?.text)){
  const feedback=$('shield-feedback');
  if(!feedback.textContent)feedback.textContent='Protective field is recharging.';
  clearTimeout(shieldFeedbackTimer);
  shieldFeedbackTimer=setTimeout(clearShieldFeedback,2500);
 }else{
  clearShieldFeedback();caption('Protective field is recharging.',2);
 }
}
window.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||'')&&e.code!=='Escape')return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&['playing','paused'].includes(screen))e.preventDefault();if(e.code==='Escape'&&!e.repeat&&['playing','paused'].includes(screen))togglePause();if(e.code==='KeyE'&&!e.repeat)doInteraction();if(e.code==='KeyQ'&&!e.repeat)doShield();keys.add(e.code)});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();input.fire=false;if(screen==='playing')togglePause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='playing')togglePause()});
stage.addEventListener('pointerdown',e=>{if(screen!=='playing')return;e.preventDefault();input.aim=world.groundPoint(e.clientX,e.clientY);input.fire=true;stage.setPointerCapture?.(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(screen==='playing'&&input.fire)input.aim=world.groundPoint(e.clientX,e.clientY)});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,()=>{input.fire=false;input.aim=null});
for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(b.dataset.key);b.setPointerCapture?.(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key))}
$('touch-fire').addEventListener('pointerdown',e=>{e.preventDefault();input.fire=true;input.aim=null;$('touch-fire').setPointerCapture?.(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('touch-fire').addEventListener(ev,()=>input.fire=false);
$('touch-interact').addEventListener('click',doInteraction);$('touch-shield').addEventListener('click',doShield);
$('play-don').onclick=()=>setMode('don');$('play-ally').onclick=()=>setMode('ally');$('continue').onclick=()=>{const i=EPISODES.findIndex(e=>!save.completed.includes(e.id));showBrief(i<0?0:i,!save.completed.length)};$('choose').onclick=menu;$('catalog-back').onclick=showHome;$('brief-back').onclick=showHome;$('launch').onclick=launch;$('retry').onclick=()=>showBrief(current);$('return-home').onclick=showHome;$('next').onclick=()=>current<8?showBrief(current+1):showHome();$('pause').onclick=togglePause;$('gameplay-camera').onclick=toggleGameplayCamera;$('inspect-character').onclick=toggleInspection;$('brief-narrate').onclick=()=>narrate(EPISODES[current].id,true);$('home-narrate').onclick=()=>narrate(0,true);
$('sound').onclick=()=>{if(narration.status().oneShot){stopAudio();return;}narrationEnabled=!narrationEnabled;save.narration=narrationEnabled;putSave(localStorage,save);narration.setEnabled(narrationEnabled);if(narrationEnabled&&screen==='home')narrate(0,true);else if(narrationEnabled&&screen==='briefing')narrate(EPISODES[current].id,true);else if(narrationEnabled&&screen==='playing')startVisibleNarration(captions.active);else if(narrationEnabled&&screen==='result')narrateResult()};
for(const link of SOURCES){const li=document.createElement('li'),a=document.createElement('a');a.textContent=link.label;a.href=link.href;a.target='_blank';a.rel='noopener';li.append(a);$('sources').append(li)}
for(const q of HISTORICAL_QUOTES){const li=document.createElement('li'),a=document.createElement('a');li.append('Historical quotation (not gameplay): “'+q.text+'” — Donald Trump, '+q.date+' · ');a.textContent=q.context+' (archived transcript)';a.href=q.href;a.target='_blank';a.rel='noopener';li.append(a);$('sources').append(li)}
for(const [i,ep] of EPISODES.entries()){const o=document.createElement('option');o.value=i;o.textContent=ep.id+' · '+ep.region;$('map-select').append(o)}
$('atlas').onclick=async()=>{if(screen==='playing'){togglePause();pausedByMap=true}else pausedByMap=false;$('map-panel').hidden=false;$('map-select').value=current;if(!atlas)atlas=await createAtlas($('map'),EPISODES);atlas.select(current);atlas.zoom(false)};
$('map-close').onclick=()=>{$('map-panel').hidden=true;if(pausedByMap&&screen==='paused')togglePause();pausedByMap=false};$('map-overview').onclick=()=>atlas?.zoom(false);$('map-zoom').onclick=()=>atlas?.zoom(true);$('map-select').onchange=e=>atlas?.select(Number(e.target.value));window.addEventListener('resize',()=>{if(!$('map-panel').hidden)atlas?.draw();if(screen==='paused')requestAnimationFrame(()=>{if(screen==='paused'&&world&&!world.contextLost&&state){if(inspecting)world.inspectDon(state);else world.renderGameplay()}})});
window.addEventListener('pagehide',stopAudio);
// The renderer emits this non-bubbling event on document, not window.
// Latch the loss for this page: even if the browser restores the context,
// don't advance simulation or silently resume original narration without a reload.
document.addEventListener('don-context-lost',()=>{
 if(screen==='playing')togglePause();
 $('graphics-loss').hidden=false;
 $('launch').disabled=true;
 if(screen==='paused'){
  closeInspection();
  $('pause').disabled=true;
  $('pause').textContent='Paused';
  $('inspect-character').disabled=true;
  $('gameplay-camera').disabled=true;
  // The persistent alert owns the recovery message; remove the ordinary
  // Resume caption so it cannot contradict the disabled control.
  caption('',0);
 }
});
async function adaptBlueback(){try{const m=await import('../casino-floor/game-input.js');const settings=m.loadSettings();difficulty=settings.difficulty; m.installRemap([{id:'fire',label:'Pulse',code:'Space'},{id:'interact',label:'Interact',code:'KeyE'},{id:'reload',label:'Shield',code:'KeyQ'}],()=>settings); // Reuse Blueback controls where available.
 if(m.GamepadInput){pad=new m.GamepadInput({move(x,y){input.x=x;input.z=-y},look(){},fire(v){input.fire=v;input.aim=null},aim(){},press(code,down){if(!down)return;if(code==='KeyE')doInteraction();if(code==='KeyQ')doShield();if(code==='Escape')togglePause()},active:()=>screen==='playing'}, {0:'KeyE',1:'KeyQ',7:'fire',9:'Escape'},()=>settings)}}catch{/* standalone fallback: keyboard and touch remain functional */}}
// A repeating damage advisory must not replace a speaking companion each second.
// Objective, recovery and outcome notifications retain their immediate priority.
// A recurring advisory is eligible only after the previous caption expires and
// the character has had a chance to respond to the current simulation context.
function updateGameplayCaption(t){
 const advisory='Stay near your partner. Use your protective field.';
 const events=state.events.splice(0),important=events.filter(message=>message!==advisory);
 if(important.length){caption(important.join(' · '));return}
 if(!captions.expired(t)||narration.holdsGameplayCaption(captions.active?.text))return;
 const line=nextCharacterLine(character,state);
 if(line){caption(line,5,character.lastContext);return}
 if(events.includes(advisory)){caption(advisory);return}
 if(captions.active){narration.clearGameplayCaption();captions.clear();paintCaption(null)}
}
let hudTime=0;
function tick(t){raf=requestAnimationFrame(tick);const dt=Math.min(.06,(t-last)/1000||.016);last=t;if(pad?.poll)try{pad.poll(dt)}catch{pad=null}if(screen==='playing'&&state){step(state,dt,keyInput());observeCharacter(character,state);
 // The result panel immediately replaces terminal gameplay captions.
 // Its outcome sequence owns the recording instead of starting and cancelling it here.
 if(state.status==='playing')updateGameplayCaption(t);else state.events.splice(0);
 hudTime+=dt;if(hudTime>.08){refreshHUD();hudTime=0}if(state.status!=='playing'){refreshHUD();end()}}if(world&&state&&!world.contextLost&&screen!=='paused'){world.update(state,dt,false,screen==='playing'?narration.speechLevel(captions.active?.text):0)}}
try{world=new WorldRenderer(stage);state=createRun(EPISODES[0],save.mode,difficulty);world.setup(EPISODES[0],state);soundLabel();showHome();loadNarration();adaptBlueback();raf=requestAnimationFrame(tick);document.body.dataset.ready='true'}catch(e){document.body.dataset.ready='error';$('continue').disabled=true;$('choose').disabled=true;const p=document.createElement('p');p.className='fiction';p.textContent='3D rendering is unavailable on this device. Try a modern WebGL-capable browser.';$('home').querySelector('.intro').append(p);console.warn('THE DON setup:',e.message)}
// Local regression harness can inspect non-sensitive simulation state. No server, location or account data.
window.TheDon={snapshot:()=>state?{screen,episode:current+1,mode:state.mode,player:{...state.player},ally:{...state.ally},status:state.status,progress:state.progress,score:state.score,drones:state.drones.length,character:characterSnapshot(character),rig:world?.characterSnapshot(),objectives:world?.objectiveSnapshot(),camera:world?.cameraSnapshot(),inspecting,ready:document.body.dataset.ready}:null};

