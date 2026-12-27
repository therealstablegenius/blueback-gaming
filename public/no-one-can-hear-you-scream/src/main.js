import * as THREE from '../vendor/three.module.js';
import {LEVELS} from './levels.js';
import {AxiomResourceTracker} from './graphics/AxiomResourceTracker.js';
import {createLevelSurreal} from './graphics/SceneSurreal.js';
import {SCENARIOS,createScenario,stepScenario,hazardZones} from './systems/Scenario.js';
import {CHAPTERS,ENDING} from './story.js';
import {createAirState,stepAirExposure,replaceFilter} from './systems/AirSimulation.js';
import {createRun,objectivePositions,activate,move,distance,enemyDecision,clamp,getCipher,checkCipher} from './systems/Adventure.js';
import {SurgicalPanel} from './systems/SurgicalPanel.js';
import {GameAudio} from './systems/Audio.js';
import {makeWorld,makeActor,animateActor,disposeWorld} from './world.js';
const params=new URLSearchParams(location.search),continuous=params.get('action')==='1',requestedChapter=Math.max(0,Math.min(8,Number(params.get('chapter'))||0));
const $=id=>document.getElementById(id),audio=new GameAudio();
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,100);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(err){$('overlayTitle').textContent='3D rendering unavailable';$('overlayText').textContent='Enable WebGL 2 in your browser and reload. Your checkpoint is preserved.';$('primary').disabled=true;$('explore').disabled=true;throw err;}
renderer.setClearColor(0x101010);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;$('game').append(renderer.domElement);
const ambient=new THREE.HemisphereLight(0xb8ceed,0x42352d,1.6);scene.add(ambient);
const key=new THREE.DirectionalLight(0xffcfab,1.7);key.position.set(4,9,6);scene.add(key);
const torch=new THREE.SpotLight(0xffe3bc,75,22,.52,.7,1.3);scene.add(torch,torch.target);
const player=makeActor(),enemy=makeActor({enemy:true}),rescue=makeActor({rescue:true});scene.add(player.group,enemy.group,rescue.group);
const surrealOwner=new AxiomResourceTracker();let surrealScene;
let scenario,scenarioMeshes=[];
const keys=new Set();let world,run,air,positions,index=0,body={x:0,y:0,z:15},foe={x:7,y:0,z:-10},rescued={x:0,y:0,z:0},yaw=0,pitch=.24,vertical=0,velocity=0,started=false,paused=true,menuMode='start',last=performance.now(),time=0,subtitleUntil=0,noticeUntil=0,cooldown=0,enemyStun=0,hitCooldown=0,strike=0,dodge=0,stepTimer=0,climbTime=0,climbBase=0,escapeTrial=false,cipherOpen=false,cipherInput=[],drag=null,latestTarget=0,raf=0;
function stopSimulationSpeech(){try{window.speechSynthesis?.cancel();}catch{}}
const surgical=new SurgicalPanel({
 onSound:ok=>audio.effect(ok?'collect':'hit',.55),
 onNarration:text=>{
  $('subtitle').textContent=text;
  if(!audio.enabled||!audio.narration)return;
  try{if(window.speechSynthesis&&window.SpeechSynthesisUtterance){stopSimulationSpeech();const utterance=new SpeechSynthesisUtterance(text);utterance.rate=.89;window.speechSynthesis.speak(utterance);}}catch{}
 },
 onExit:(result,state)=>{
  stopSimulationSpeech();keys.clear();$('subtitle').textContent='';
  if(state.mode==='lab'){audio.pause(true);return;}
  escapeTrial=false;
  if(result==='complete'&&state.status==='complete'){
   run.health=Math.max(35,run.health-state.wrong*8);enemyStun=7;
   activate(run,1);notice('Tanya is free. Marcus is free. Get out!');
   say('Marcus: Tanya, I can walk. Do not leave me here.');audio.effect('door');
  }else{
   run.phase='dead';screen('dead','THE ROOM GOES DARK','Tanya’s escape failed. Restart this chapter and try the examination again.','Retry chapter');
  }
 }
});
$('surgicalPractice').onclick=async()=>{if(surgical.active)return;await audio.unlock();audio.stopVoice();keys.clear();surgical.open('lab');};
const readSave=()=>{try{const n=JSON.parse(localStorage.getItem('blueback-scream-v2')||'null');return Number.isInteger(n?.chapter)&&n.chapter>=0&&n.chapter<9?n.chapter:null;}catch{return null;}};
const save=()=>{try{localStorage.setItem('blueback-scream-v2',JSON.stringify({chapter:index}));}catch{}};
let cinematic=null;
async function selectGraphics(){
 if($('quality').value!=='cinematic'){cinematic?.dispose();cinematic=null;size();return;}
 try{
  const {AxiomHighFidelityPipeline}=await import('./graphics/Cinematic.js');
  if($('quality').value!=='cinematic'||cinematic)return;
  cinematic=new AxiomHighFidelityPipeline({renderer,scene,camera},new AxiomResourceTracker()).init();
  size();
 }catch(error){console.warn('Cinematic renderer unavailable',error);cinematic?.dispose();cinematic=null;$('quality').value='auto';size();}
}
function size(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio($('quality').value==='high'?Math.min(devicePixelRatio,1.7):$('quality').value==='low'?1:Math.min(devicePixelRatio,1.35));renderer.setSize(innerWidth,innerHeight);cinematic?.resize(innerWidth,innerHeight);}
window.addEventListener('resize',size);$('quality').onchange=selectGraphics;size();
function say(txt,voice){$('subtitle').textContent=txt;subtitleUntil=time+Math.max(8,txt.length/12);if(voice!==undefined)audio.playVoice(voice);}
function notice(txt){$('prompt').textContent=txt;noticeUntil=time+2.4;}
function screen(mode,title,desc,primary){menuMode=mode;paused=true;keys.clear();audio.pause(true);$('overlay').hidden=false;$('hud').hidden=true;$('eyebrow').textContent=mode==='start'?'KANSAS CITY, MISSOURI':CHAPTERS[index].title.toUpperCase();$('overlayTitle').textContent=title;$('overlayText').textContent=desc;$('primary').textContent=primary;$('primary').disabled=false;$('continue').hidden=mode!=='start'||readSave()===null;$('explore').hidden=mode!=='start'&&mode!=='pause';$('chapters').hidden=true;$('warning').hidden=mode!=='start';$('surgicalPractice').hidden=mode!=='start'&&mode!=='pause';}
$('cityEntry').onclick=()=>{location.href='./city.html';};
function load(i,play=true){
 index=clamp(i,0,8);const lvl=LEVELS[index];if(surrealScene){surrealScene.dispose();surrealScene=null;}if(world){scene.remove(world.group);disposeWorld(world);}
 positions=objectivePositions(index);world=makeWorld(lvl,positions);scene.add(world.group);surrealScene=createLevelSurreal(surrealOwner,index);scene.add(surrealScene.bank.group);scene.background=new THREE.Color(lvl.bg);scene.fog=new THREE.FogExp2(lvl.fogColor,lvl.fogDensity*.72);ambient.color.setHex(lvl.fillLight).lerp(new THREE.Color(0xb8ceed),.65);key.color.setHex(lvl.keyLight).lerp(new THREE.Color(0xffe3c8),.65);
 scenario=createScenario(index);scenarioMeshes=[];if(continuous){for(const zone of hazardZones(index,0)){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(zone.w,zone.d),new THREE.MeshBasicMaterial({color:0xf9aa42,transparent:true,opacity:.2,depthWrite:false}));mesh.rotation.x=-Math.PI/2;mesh.position.set(zone.x,.12,zone.z);world.group.add(mesh);scenarioMeshes.push(mesh);}}run=createRun(index);air=createAirState(lvl.valves);body={x:0,y:0,z:15};foe={x:7,y:0,z:-10};rescued={x:positions[1].x,y:0,z:positions[1].z};yaw=0;pitch=.23;vertical=velocity=cooldown=enemyStun=hitCooldown=strike=dodge=climbTime=0;climbBase=0;escapeTrial=false;cipherOpen=false;cipherInput=[];$('cipherPanel').hidden=true;enemy.group.visible=CHAPTERS[index].enemy;rescue.group.visible=index===8;player.group.position.set(body.x,body.y,body.z);player.group.rotation.y=Math.PI;enemy.group.position.set(foe.x,0,foe.z);rescue.group.position.set(rescued.x,0,rescued.z);camera.position.set(0,3.8,19);camera.lookAt(0,1.1,15);$('chapter').textContent='CHAPTER '+String(index+1).padStart(2,'0')+' / 09 · '+CHAPTERS[index].title.toUpperCase();$('location').textContent=lvl.name;$('goal').textContent=continuous?SCENARIOS[index].tip:CHAPTERS[index].goal;
 $('subtitle').textContent='';$('prompt').textContent='';noticeUntil=0;subtitleUntil=0;keys.clear();
 renderer.compile(scene,camera);
 const gl=renderer.getContext();
 if(renderer.info.programs.some(p=>p.program&&!gl.getProgramParameter(p.program,gl.LINK_STATUS))){
  screen('pause','GRAPHICS ERROR','Reload to retry this scene. Your checkpoint is preserved.','Resume');$('primary').disabled=true;return;
 }
 if(play){started=true;paused=false;audio.pause(false);$('overlay').hidden=true;$('hud').hidden=false;save();say(CHAPTERS[index].voice,index+1);}updateHUD();
}
function pause(){if(!started||paused)return;if(cipherOpen)closeCipher();screen('pause','PAUSED','Take a breath. Your current chapter remains active.','Resume');}
function resume(){paused=false;$('overlay').hidden=true;$('hud').hidden=false;audio.pause(false);}
$('primary').onclick=async()=>{await audio.unlock();if(menuMode==='pause')resume();else if(menuMode==='complete')load(index+1);else if(menuMode==='dead')load(index);else if(menuMode==='won')load(0);else load(continuous?requestedChapter:0);};
$('continue').onclick=async()=>{await audio.unlock();load(readSave()??0);};
$('explore').onclick=()=>{$('chapters').hidden=!$('chapters').hidden;};
CHAPTERS.forEach((c,i)=>{const b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0')+' · '+c.title;b.onclick=async()=>{await audio.unlock();load(i);};$('chapters').append(b);});
$('continue').hidden=readSave()===null;
$('pause').onclick=pause;$('mute').onclick=()=>{audio.setMuted(audio.enabled);$('mute').textContent=audio.enabled?'Sound on':'Sound off';$('mute').setAttribute('aria-pressed',String(!audio.enabled));};$('narration').onchange=()=>audio.setNarration($('narration').checked);$('replay').onclick=()=>say(CHAPTERS[index].voice,index+1);
function action(k){
 if(!started||paused||cipherOpen||surgical.active)return;
 if(k===' '&&body.y<=.03&&climbTime<=0){vertical=6.6;audio.effect('jump');}
 if(k==='f'&&cooldown<=0&&run.stamina>=18){run.stamina-=18;cooldown=.65;strike=.3;audio.effect('door',.5);if(enemy.group.visible&&distance(body,foe)<2.25){enemyStun=3.4;run.enemyMemory=0;const d=Math.max(.2,distance(body,foe));move(foe,(foe.x-body.x)/d*1.1,(foe.z-body.z)/d*1.1,world.obstacles);notice('The shadow recoils. Run!');}}
 if(k==='q'&&cooldown<=0&&run.stamina>=22){run.stamina-=22;dodge=.34;cooldown=.55;hitCooldown=.55;audio.effect('jump');}
 if(k==='r'){notice(replaceFilter(air)?'Filter replaced':air.cartridges===0?'No filters remaining':'Filter still fresh');}
 if(k==='e')interact();
}
function closeCipher(){cipherOpen=false;cipherInput=[];$('cipherPanel').hidden=true;renderer.domElement.focus?.();}
$('cipherCancel').onclick=closeCipher;
document.querySelectorAll('[data-symbol]').forEach(b=>b.onclick=()=>{if(!cipherOpen)return;cipherInput.push(b.dataset.symbol);$('cipherResult').textContent=cipherInput.join(' · ');if(cipherInput.length!==3)return;if(checkCipher(index,cipherInput)){closeCipher();activate(run,1,!!CHAPTERS[index].climb);audio.effect('door');notice('Cipher accepted. Passage unlocked.');}else{cipherInput=[];audio.effect('hit',.35);$('cipherResult').textContent='Wrong sequence. Check the clue and retry.';}});
function interact(){
 if(surgical.active)return;
 const i=positions.findIndex(p=>distance(body,p)<2.05);if(i<0){notice('Move closer to the objective');return;}
 if(i===1&&index===8&&run.collected[0]&&!run.puzzle){escapeTrial=true;keys.clear();audio.stopVoice();notice('The Choker restrains Tanya. Answer the examination to disable his machine.');surgical.open('story');return;}
 if(i===2&&index===8&&run.puzzle&&distance(body,rescued)>3.1){notice('Wait for Marcus to reach the exit');return;}
 if(i===1&&[4,6,7].includes(index)&&run.collected[0]&&!run.puzzle){cipherOpen=true;cipherInput=[];$('cipherPanel').hidden=false;$('cipherHint').textContent='Evidence inscription: '+getCipher(index).join(' → ');$('cipherResult').textContent='Select the three symbols in order.';return;}
 const was=run.collected[i];const result=activate(run,i,!!CHAPTERS[index].climb);notice(result);
 if(i===0&&!was&&run.collected[0]){audio.effect('collect');say(CHAPTERS[index].clue+([4,6,7].includes(index)?' Inscription: '+getCipher(index).join(', ')+'.':''));}
 if(i===1&&!was&&run.puzzle){audio.effect('door');if(CHAPTERS[index].climb){climbTime=1.5;climbBase=body.y;notice('Climbing to the service landing');}}
 if(run.phase==='complete'){audio.stopVoice();try{localStorage.setItem('blueback-scream-city-progress',String(Math.max(index+1,Number(localStorage.getItem('blueback-scream-city-progress'))||0)));}catch{}if(continuous){load(index+1);notice('New location · '+LEVELS[index].name);}else screen('complete','CHAPTER COMPLETE',CHAPTERS[index].clue,'Continue to chapter '+(index+2));}
 if(run.phase==='won'){audio.stopVoice();screen('won','DAWN.',ENDING,'Start another run');audio.pause(false);audio.playVoice('ending');}
}
window.addEventListener('keydown',e=>{if(surgical.active)return;const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&e.target.tagName!=='INPUT'&&e.target.tagName!=='SELECT')e.preventDefault();if(['INPUT','SELECT','BUTTON'].includes(e.target.tagName)&&paused)return;if(k==='escape'||k==='p'){if(!e.repeat){paused&&menuMode==='pause'?resume():pause();}return;}keys.add(k);if(!e.repeat)action(k);});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();if(started&&!paused&&!surgical.active)pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started&&!paused&&!surgical.active)pause();});
renderer.domElement.addEventListener('pointerdown',e=>{if(paused)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture?.(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(paused||!drag||drag.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.006;pitch=clamp(pitch+(e.clientY-drag.y)*.004,.08,.65);drag.x=e.clientX;drag.y=e.clientY;});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(ev,()=>{drag=null;});
document.querySelectorAll('[data-hold]').forEach(b=>{const k=b.dataset.hold;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(k));});
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>action(b.dataset.action)));
function updateHUD(){
 if(!run)return;const vals=[['health',run.health],['stamina',run.stamina],['tox',air.toxicity*100]];for(const [id,value] of vals){$(id).style.width=clamp(value,0,100)+'%';$(id+'Text').textContent=Math.round(value)+'%';}
 $('filter').textContent='FILTER '+Math.round(air.filterIntegrity*100)+'% · '+air.cartridges+' SPARE';$('enemyStatus').textContent=escapeTrial?'TRAPPED':enemy.group.visible?(enemyStun>0?'STAGGERED':run.enemyMode.toUpperCase()):'';
 $('tasks').textContent=(run.collected[0]?'✓ ':'○ ')+CHAPTERS[index].props[0]+' · '+(run.collected[1]?'✓ ':'○ ')+CHAPTERS[index].props[1]+' · '+(run.puzzle?'→ Exit':'○ Exit');
 latestTarget=run.collected[0]?(run.collected[1]?2:1):0;const p=positions[latestTarget];const angle=Math.atan2(-(p.x-body.x),-(p.z-body.z));$('arrow').style.transform='rotate('+(-(angle-yaw)*180/Math.PI)+'deg)';$('distance').textContent=Math.round(distance(body,p))+' m';
 world.markers.forEach((m,i)=>{m.visible=i===2||!run.collected[i];if(i===2)m.userData.panel.position.y=run.puzzle?3.8:1.25;});
 $('vignette').style.boxShadow='inset 0 0 125px rgba(95,8,12,'+Math.max(.22,(100-run.health)/100*.9,air.toxicity*.65)+')';
}
function lineClear(a,b){return !world.obstacles.some(o=>{for(let i=1;i<10;i++){const t=i/10,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(x>o.x-o.w/2&&x<o.x+o.w/2&&z>o.z-o.d/2&&z<o.z+o.d/2&&o.h>1)return true;}return false;});}
function update(dt){
 run.elapsed+=dt;time+=dt;cooldown=Math.max(0,cooldown-dt);dodge=Math.max(0,dodge-dt);strike=Math.max(0,strike-dt);enemyStun=Math.max(0,enemyStun-dt);hitCooldown=Math.max(0,hitCooldown-dt);
 if(keys.has('arrowleft'))yaw+=dt*1.8;if(keys.has('arrowright'))yaw-=dt*1.8;
 let forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),side=(keys.has('d')?1:0)-(keys.has('a')?1:0);const moving=!!(forward||side);if(escapeTrial||climbTime>0||cipherOpen){forward=side=0;}
 let norm=Math.hypot(forward,side)||1;forward/=norm;side/=norm;air.isCrouching=keys.has('c');air.isSprinting=keys.has('shift')&&run.stamina>3&&!air.isCrouching&&moving;let speed=air.isCrouching?2.1:air.isSprinting?6.5:4.1;
 if(air.isSprinting)run.stamina=Math.max(0,run.stamina-dt*16);else run.stamina=Math.min(100,run.stamina+dt*13);if(dodge>0){speed=10;if(!forward&&!side)forward=1;}
 const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed*dt,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed*dt;move(body,dx,dz,world.obstacles);velocity=Math.hypot(dx,dz)/dt;
 if(climbTime>0){climbTime=Math.max(0,climbTime-dt);body.y=climbBase+Math.sin((1-climbTime/1.5)*Math.PI)*2.65;vertical=0;}
 else{body.y+=vertical*dt;vertical-=15*dt;if(body.y<0){body.y=0;vertical=0;}}
 if(velocity>.5){player.group.rotation.y=Math.atan2(dx,dz);stepTimer-=dt;if(stepTimer<=0&&body.y===0){audio.effect('step',air.isCrouching?.3:.8);stepTimer=air.isSprinting?.28:.45;}}
 player.group.position.set(body.x,body.y,body.z);animateActor(player,time,velocity,strike>0?'strike':air.isCrouching?'crouch':'stand');
 if(enemy.group.visible&&!escapeTrial&&!cipherOpen){const mode=enemyDecision(run,foe,body,dt,{hidden:air.isCrouching,sprinting:air.isSprinting,visible:lineClear(foe,body)});let target=mode==='patrol'?{x:Math.sin(time*.24)*7,z:-4+Math.cos(time*.24)*8}:body;const d=Math.max(.01,distance(foe,target));if(enemyStun<=0){const s=mode==='pursuit'?3.3+index*.095:mode==='search'?2.1:1.3;move(foe,(target.x-foe.x)/d*s*dt,(target.z-foe.z)/d*s*dt,world.obstacles);enemy.group.rotation.y=Math.atan2(target.x-foe.x,target.z-foe.z);animateActor(enemy,time,s);if(distance(body,foe)<1.25&&hitCooldown<=0){run.health=Math.max(0,run.health-12);hitCooldown=1.5;audio.effect('hit');notice('Fight back or evade!');}}}
 enemy.group.position.set(foe.x,0,foe.z);
 if(index===8&&run.puzzle){const d=distance(rescued,body);if(d>1.45){move(rescued,(body.x-rescued.x)/d*5.4*dt,(body.z-rescued.z)/d*5.4*dt,world.obstacles.filter(o=>o.h>1.2));rescue.group.rotation.y=Math.atan2(body.x-rescued.x,body.z-rescued.z);animateActor(rescue,time,4);}rescue.group.position.set(rescued.x,0,rescued.z);}
 if(continuous){const hazard=stepScenario(scenario,dt,body,run.stamina);run.stamina=hazard.stamina;run.health=Math.max(0,run.health-hazard.damage);ambient.intensity=hazard.dark?.35:1.6;key.intensity=hazard.dark?.3:1.7;for(let i=0;i<hazard.zones.length;i++){const z=hazard.zones[i],m=scenarioMeshes[i];m.material.opacity=z.active?.65:z.warning?.4:.08;m.material.color.setHex(z.active?0xff3b35:0xffbc4b);}}
 const sanctuary=body.z>13||run.puzzle;stepAirExposure(air,dt,sanctuary);if(air.toxicity>.85)run.health=Math.max(0,run.health-dt*5);if(run.health<=0){run.phase='dead';screen('dead','LOST IN THE DARK','You can retry this chapter from its checkpoint.','Retry chapter');}
 if(time>noticeUntil){if(escapeTrial)$('prompt').textContent='The Choker’s examination';else{const i=positions.findIndex((p,i)=>distance(body,p)<2.05&&(i===2||!run.collected[i]));$('prompt').textContent=i>=0?'E / Use · '+(i===2?'Exit':CHAPTERS[index].props[i]):'';}}
 if(time>subtitleUntil)$('subtitle').textContent='';
 const targetCam=new THREE.Vector3(body.x+Math.sin(yaw)*4.7,body.y+2.3+pitch*2.1,body.z+Math.cos(yaw)*4.7);targetCam.x=clamp(targetCam.x,-11.4,11.4);targetCam.z=clamp(targetCam.z,-19.1,19.1);camera.position.lerp(targetCam,$('reduced').checked?1:Math.min(1,dt*9));camera.lookAt(body.x-Math.sin(yaw)*3.2,body.y+1.1+pitch*.6,body.z-Math.cos(yaw)*3.2);
 torch.position.set(body.x,body.y+1.5,body.z);torch.target.position.set(body.x-Math.sin(yaw)*8,body.y+0.6,body.z-Math.cos(yaw)*8);
 if(!$('reduced').checked){world.moving.forEach((o,i)=>o.position.y=4+Math.sin(time*1.7+i)*.28);world.gas.rotation.y=Math.sin(time*.035)*.025;}
 surrealScene?.update(dt,$('reduced').checked,run.puzzle ? 1 : run.collected[0] ? .55 : 0);
 updateHUD();
}
function tick(now){raf=requestAnimationFrame(tick);const realDt=Math.max(.001,(now-last)/1000),dt=Math.min(.05,realDt);last=now;if(surgical.active){surgical.tick(realDt);}else{if(!paused)update(dt);if(cinematic)cinematic.render(paused?0:dt,$('reduced').checked?0:time);else renderer.render(scene,camera);}}
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();screen('pause','GRAPHICS INTERRUPTED','Reload the page to restore graphics. Your checkpoint is preserved.','Resume');$('primary').disabled=true;cancelAnimationFrame(raf);});
renderer.domElement.addEventListener('webglcontextrestored',()=>location.reload());
load(continuous?requestedChapter:0,false);if(continuous){$('primary').textContent='Enter '+CHAPTERS[requestedChapter].title;$('overlayText').textContent=CHAPTERS[requestedChapter].voice;}raf=requestAnimationFrame(tick);
// Read-only snapshot for diagnostic automation.
window.bluebackDiagnostics=()=>({chapter:index+1,scenario:continuous?SCENARIOS[index].name:null,phase:run.phase,paused,health:run.health,player:{...body},enemyMode:run.enemyMode,objectives:[...run.collected],escapeTrial,escapeProgress:surgical.diagnostics()?.correct??(run.puzzle?6:0),simulation:surgical.diagnostics(),rescue:{...rescued},frameCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,surreal:surrealScene?.bank.diagnostics,trackedSurrealResources:surrealOwner.trackedResourceCount,gpuObjects:{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??0},contextLost:renderer.getContext().isContextLost()});
