import * as THREE from './three.module.js';
import {solo} from './motor-pool.js';
import {buildInspectionRig,articulateInspectionRig,disposeInspectionRig} from './cdl-rig-view.js';
import {EventBus,RigRegistry,ScenarioEngine,AudioEngine,Telemetry,fixedStepper,downloadLog} from './simkit-core.js';
import {yardStart,yardStep,flightStart,flightStep} from './simkit-dynamics.js';
import {FLIGHT_STEPS,ATC_STEPS,ATC_FRAMES} from './simkit-aviation.js';
const $=id=>document.getElementById(id),bus=new EventBus(),audio=new AudioEngine(),telemetry=new Telemetry(bus),registry=new RigRegistry();
audio.enabled=false;
registry.register('aircraft',{stations:()=>FLIGHT_STEPS,build:()=>solo('plane',0x2871ad,{detail:true,shadow:false})});
registry.register('atc',{stations:()=>ATC_STEPS,build:()=>new THREE.Group()});
registry.register('truck',{stations:()=>[],build:k=>buildInspectionRig(k)});
let platform='aircraft',variant='single',scenario=null,rig,units=[],markers=[],cones=[],coneMeshes=[],trail=[],trailLine,renderer,scene,camera,world,exercise=null,running=false,launched=false,keys=new Set(),touch=new Set(),metricAt=0,raf=0,stepper,flaps=0,artLogged=false,coneLogged=0,drillDone=false,peakSpeed=0,drag=null,inspectAngle=-1.1;
const drillText={free:'Explore the marked practice yard; use the controls and stop before the boundary.',offtrack:'Follow the practice lane, keep the entire combination clear of cones and observe the rear axle track.',brake:'Build simulated speed in the virtual lane, then brake to a full stop. This exercise has no real stopping-distance standard.',dock:'Single-trailer practice: use the overhead view to align the entire trailer with the green bay. This is not a real backing test.'};
const enterInput=()=>k=>keys.has(k)||touch.has(k);
function say(t){$('alert').textContent=t;}
function log(type,detail={}){bus.emit(type,detail)}
bus.on('*',e=>{const li=document.createElement('li');li.textContent=e.type+' · '+JSON.stringify(e.detail);$('log').prepend(li);while($('log').children.length>28)$('log').lastChild.remove()});
const clearInput=()=>{keys.clear();touch.clear();};
let contextLost = false;
const graphicsReady = () => Boolean(renderer) && !contextLost;
function syncGraphicsControls() {
  $('start').disabled = !graphicsReady() || platform === 'atc' || launched ||
    (platform === 'aircraft' && !scenario?.complete);
  $('pause').disabled = !graphicsReady() || !launched || Boolean(exercise?.stopped);
}
function sceneStatus() {
  if (contextLost) return '3D paused while graphics recover. Practice decisions and logs remain available.';
  if (!renderer) return '3D unavailable. Aircraft/ATC learning decisions still work; movement is disabled.';
  if (platform === 'truck') return 'Blueback shared highway assets and 3D dolly components. Yard only.';
  if (platform === 'atc') return 'Fictional tower scene with simulated traffic, not live radar.';
  return 'Blueback’s original high-wing fleet asset, not a verified C172S model.';
}
function onGraphicsLost(event) {
  event.preventDefault();
  contextLost = true;
  running = false;
  clearInput();
  drag = null;
  if (launched && !exercise?.stopped) $('pause').textContent = 'Resume';
  $('scene-note').textContent = sceneStatus();
  syncGraphicsControls();
  log('graphics-context-lost', { id: platform });
}
function onGraphicsRestored() {
  contextLost = false;
  $('scene-note').textContent = launched && !exercise?.stopped
    ? '3D restored. Select Resume when ready.'
    : sceneStatus();
  syncGraphicsControls();
  cameraView();
  draw();
  log('graphics-context-restored', { id: platform });
}
function mat(c){return new THREE.MeshStandardMaterial({color:c,roughness:.84})}
function box(group,x,y,z,w,h,l,c){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),mat(c));m.position.set(x,y,z);group.add(m);return m;}
function free(g){g?.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();if(o.material&&!o.material.userData?.keep)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});}
function clearScene(){if(!scene)return;if(rig){scene.remove(rig);if(platform==='truck')disposeInspectionRig(rig);else free(rig);rig=null}if(world){scene.remove(world);free(world)}world=new THREE.Group();scene.add(world);markers=[];units=[];cones=[];coneMeshes=[];trail=[];trailLine=null;}
function init(){try{renderer=new THREE.WebGLRenderer({canvas:$('sim-view'),antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;scene=new THREE.Scene();scene.background=new THREE.Color(0x354b62);camera=new THREE.PerspectiveCamera(52,1,.12,2600);scene.add(new THREE.HemisphereLight(0xe0f2ff,0x536674,2.25));const sun=new THREE.DirectionalLight(0xffefd7,2.3);sun.position.set(-80,140,65);scene.add(sun);new ResizeObserver(()=>draw()).observe($('sim-view'));}catch(e){renderer=null;scene=null;}}
function environment(){if(!world)return;const size=platform==='aircraft'?2300:platform==='atc'?520:220;const floor=box(world,0,-.16,0,size,.23,size,platform==='truck'?0x344451:0x304e46);if(platform!=='truck'){box(world,0,.01,0,24,.13,platform==='aircraft'?700:340,0x414b57);for(let z=-155;z<=155;z+=16)box(world,0,.09,z,.55,.035,7,0xf0f2e8);if(platform==='atc'){box(world,-24,.025,0,9,.10,170,0x435361);box(world,-13,.03,-26,25,.1,8,0x435361);box(world,40,6,54,12,12,10,0x647389);}}else{world.add(new THREE.GridHelper(200,40,0x657789,0x4d5b6a));box(world,0,-.02,40,15,.05,120,0x3c4b57);box(world,26,.015,18,5.5,.035,18,0x467c67);for(let i=0;i<10;i++){const x=i%2===0?-7.3:7.3,z=16+i*6.5;cones.push({x,z});const m=new THREE.Mesh(new THREE.ConeGeometry(.3,.85,12),mat(0xf39a39));m.position.set(x,.425,z);world.add(m);coneMeshes.push(m)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(600*3),3));g.setDrawRange(0,0);trailLine=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x6fe1ff}));trailLine.frustumCulled=false;world.add(trailLine);}}
function draw(){if(!graphicsReady()||!camera)return;const canvas=$('sim-view'),w=Math.max(2,canvas.clientWidth),h=Math.max(2,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}
function setupAir(){if(!scene)return;rig=registry.get('aircraft').build();scene.add(rig);FLIGHT_STEPS.forEach((s,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),new THREE.MeshBasicMaterial({color:0xfac45e,depthTest:false}));m.position.set(...s.pos);m.userData.idx=i;m.renderOrder=20;rig.add(m);markers.push(m);});}
function setupTruck(){if(!scene)return;rig=registry.get('truck').build(variant);scene.add(rig);units=articulateInspectionRig(rig);}
function atcScene(i){if(!world)return;if(rig){scene.remove(rig);free(rig);}rig=new THREE.Group();scene.add(rig);for(const [id,x,z,status] of ATC_FRAMES[i].items){let m;if(id==='M1')m=box(rig,x,.45,z,1.6,.9,3.6,0xeeae43);else{m=registry.get('aircraft').build();m.position.set(x,status==='approach'?18:0,z);m.scale.setScalar(1.15);rig.add(m);}const pin=new THREE.Mesh(new THREE.SphereGeometry(.9,14,10),mat(status==='position uncertain'?0xffb648:0x67c9c5));pin.position.set(x,6+(status==='approach'?18:0),z);rig.add(pin);}}
function cameraView(){if(!camera)return;if(platform==='atc'){camera.position.set(85,175,100);camera.lookAt(0,0,-45);return;}if(platform==='aircraft'&&!launched){const p=FLIGHT_STEPS[scenario.index].pos;camera.position.set(p[0]+Math.sin(inspectAngle)*8,p[1]+3.8,p[2]+Math.cos(inspectAngle)*8);camera.lookAt(...p);return;}const q=platform==='truck'?exercise?.parts[0]:exercise;if(!q)return;const y=platform==='aircraft'?q.y:0,heading=q.yaw,sin=Math.sin(heading),cos=Math.cos(heading),mode=$('camera').value;let back=platform==='truck'?34:18;
 if(mode==='tower'){camera.position.set(q.x+8,y+(platform==='truck'?44:120),q.z-24);camera.lookAt(q.x,y,q.z-10)}
 else if(mode==='cockpit'){camera.position.set(q.x+sin*(platform==='truck'?3.8:1),y+2.8,q.z+cos*(platform==='truck'?3.8:1));camera.lookAt(q.x+sin*35,y+2+Math.sin(q.pitch||0)*18,q.z+cos*35)}
 else if(mode==='coupling'){camera.position.set(q.x+12,y+6,q.z-6);camera.lookAt(q.x,y+1.2,q.z-3)}
 else{camera.position.set(q.x-sin*back,y+(platform==='truck'?13:7),q.z-cos*back);camera.lookAt(q.x+sin*4,y+2,q.z+cos*4)}
}
function metrics(vals){$('metrics').replaceChildren(...vals.map(([label,value])=>{const el=document.createElement('div'),v=document.createElement('strong'),l=document.createElement('small');el.className='sim-metric';v.textContent=value;l.textContent=label;el.append(v,l);return el;}))}
function updateMetrics(){if(platform==='aircraft'){const s=exercise;metrics([['Modeled speed (kt)',s?Math.round(s.speed*1.94384):0],['Virtual AGL (ft)',s?Math.round(s.y*3.28):0],['Heading (sim)',s?((Math.round(s.yaw*180/Math.PI)+360)%360)+'°':'—'],['Throttle',s?Math.round(s.throttle*100)+'%':'—'],['Vertical rate (ft/min)',s?Math.round(s.vertical*196.85):0],['Simulated flap setting',flaps+'°']]);}
 else if(platform==='truck'){const s=exercise;metrics([['MPH',Math.round(Math.abs(s.speed)*2.237)],['Peak articulation',s.maxArt.toFixed(1)+'°'],['Cone contacts',s.collision],['Distance (m)',Math.round(s.distance)],['Illustrative air (psi)',Math.round(s.psi)],['Illustrative brake temp (°F)',Math.round(s.temp)]]);}
 else metrics([['Runway state',ATC_FRAMES[scenario.index].runway],['Traffic strips',ATC_FRAMES[scenario.index].items.length],['Decisions',scenario.score+'/'+scenario.steps.length]]);}
function renderStep(n=scenario.index){const s=scenario.focus(n);$('step-select').value=String(scenario.index);$('step-title').textContent=s.name;$('lesson').textContent=s.lesson;$('question').textContent=s.question;$('choices').replaceChildren();s.choices.forEach((v,i)=>{const l=document.createElement('label'),r=document.createElement('input');r.type='radio';r.name='decision';r.value=String(i);r.checked=scenario.answers[s.id]===i;l.append(r,document.createTextNode(v));$('choices').append(l)});$('feedback').textContent=scenario.answers[s.id]===s.answer?'Correct decision saved.':'';updateProgress();$('previous').disabled=scenario.index===0;$('next').disabled=scenario.index===scenario.steps.length-1;
 if(platform==='atc'){$('traffic-strips').replaceChildren(...ATC_FRAMES[scenario.index].items.map(row=>{const p=document.createElement('p');p.textContent=row[0]+' · '+row[3];return p}));atcScene(scenario.index);}else{$('traffic-strips').replaceChildren();markers.forEach((m,i)=>{m.visible=true;m.scale.setScalar(i===scenario.index?1.5:.8);})}
 cameraView();updateMetrics();draw();}
function updateProgress(){$('progress').max=scenario.steps.length;$('progress').value=scenario.score;$('score').textContent=scenario.score+' / '+scenario.steps.length+' correct';syncGraphicsControls();document.querySelectorAll('#step-list button').forEach((b,i)=>{b.setAttribute('aria-current',i===scenario.index?'step':'false');b.lastChild.textContent=scenario.answers[scenario.steps[i].id]===scenario.steps[i].answer?'✓':'Open'});}
function fillSteps(){const sel=$('step-select'),list=$('step-list');sel.replaceChildren();list.replaceChildren();scenario.steps.forEach((s,i)=>{sel.add(new Option((i+1)+'. '+s.name,String(i)));const b=document.createElement('button'),a=document.createElement('span'),c=document.createElement('span');a.textContent=(i+1)+'. '+s.name;b.append(a,c);b.onclick=()=>renderStep(i);list.append(b)});}
function reset(){clearInput();running=false;launched=false;exercise=null;flaps=0;coneLogged=0;drillDone=false;peakSpeed=0;artLogged=false;clearScene();platform=$('platform').value;variant=$('variant').value;scenario=platform==='truck'?null:new ScenarioEngine(registry.get(platform).stations(),bus);
 if(scene){environment();if(platform==='aircraft')setupAir();if(platform==='truck')setupTruck();}
 $('variant-label').hidden=platform!=='truck';$('camera-label').hidden=platform==='atc';$('checklist').hidden=platform==='truck';$('yard').hidden=platform!=='truck';$('op-controls').hidden=true;$('start').hidden=platform==='atc';$('pause').hidden=platform==='atc';$('pause').disabled=true;$('pause').textContent='Pause';$('start').textContent=platform==='truck'?'Start virtual yard':'Start virtual flight';syncGraphicsControls();$('module-title').textContent=platform==='truck'?'Truck maneuvering yard':platform==='atc'?'ATC student exercise':'Aircraft walkaround';
 $('scene-note').textContent = sceneStatus();
 $('drill-desc').textContent=drillText[$('drill').value];$('feedback').textContent='';say('');log('platform',{id:platform,variant});
 if(platform==='truck'){exercise=yardStart(variant);if(units.length){units.forEach((u,i)=>{const p=exercise.parts[i];u.position.set(p.x,0,p.z);u.rotation.y=p.yaw;});}cameraView();updateMetrics();draw()}else{fillSteps();renderStep(0);}
}
function setTrail(s){if(!trailLine||!$('trail').getAttribute('aria-pressed').includes('true'))return;const p=s.parts.at(-1),last=trail.at(-1);if(!last||Math.hypot(p.x-last.x,p.z-last.z)>.35){trail.push({x:p.x,z:p.z});if(trail.length>600)trail.shift();const pos=trailLine.geometry.attributes.position;trail.forEach((a,i)=>pos.setXYZ(i,a.x,.11,a.z));pos.needsUpdate=true;trailLine.geometry.setDrawRange(0,trail.length)}}
function assessment(){const t=$('drill').value,s=exercise;if(drillDone)return;let pass=false;if(t==='brake'){peakSpeed=Math.max(peakSpeed,Math.abs(s.speed));pass=peakSpeed>=6&&Math.abs(s.speed)<.2&&s.collision===0;}else if(t==='offtrack')pass=s.parts[0].z>74&&s.collision===0;else if(t==='dock'){const p=s.parts[1];pass=variant==='single'&&Math.abs(p.x-26)<1.3&&Math.abs(p.z-18)<5&&Math.abs(Math.sin(p.yaw))<.12&&Math.abs(s.speed)<.2&&s.collision===0;}if(pass){drillDone=true;say('Virtual drill target met. Review the practice log.');log('drill-completed',{id:t});}}
function tick(dt){if(!running||!exercise)return;const k=enterInput();
 if(platform==='truck'){const t=(k('KeyW')||k('ArrowUp')?1:0)-(variant==='single'&&(k('KeyS')||k('ArrowDown'))?1:0);yardStep(exercise,{throttle:t,steer:(k('KeyD')||k('ArrowRight')?1:0)-(k('KeyA')||k('ArrowLeft')?1:0),brake:k('Space')},dt,$('drill').value==='offtrack'?cones:[]);units.forEach((u,i)=>{const p=exercise.parts[i];u.position.set(p.x,0,p.z);u.rotation.y=p.yaw});setTrail(exercise);if(exercise.collision>coneLogged){coneLogged=exercise.collision;for(const idx of exercise.hit)coneMeshes[idx].material.color.setHex(0xe74e4d);log('collision',{count:coneLogged});audio.beep(230,.12)}if(exercise.art>45&&!artLogged){artLogged=true;log('warning',{message:'High simulated articulation'})}assessment();}
 else{flightStep(exercise,{power:(k('KeyR')?1:0)-(k('KeyF')?1:0),pitch:(k('KeyS')||k('ArrowDown')?1:0)-(k('KeyW')||k('ArrowUp')?1:0),roll:(k('KeyD')||k('ArrowRight')?1:0)-(k('KeyA')||k('ArrowLeft')?1:0),rudder:(k('KeyE')?1:0)-(k('KeyQ')?1:0)},dt);rig.position.set(exercise.x,exercise.y,exercise.z);rig.rotation.set(-exercise.pitch,exercise.yaw,-exercise.roll,'YXZ');if(rig.userData.prop)rig.userData.prop.rotation.z+=dt*(12+38*exercise.throttle);}
 if(exercise.stopped){running=false;clearInput();say(exercise.reason);log('exercise-stopped',{message:exercise.reason});$('pause').disabled=true}
}
stepper=fixedStepper(tick);let last=performance.now();function animate(now){raf=requestAnimationFrame(animate);const dt=(now-last)/1000;last=now;if(running){stepper(dt);cameraView();draw();if(now-metricAt>220){updateMetrics();metricAt=now;}}}raf=requestAnimationFrame(animate);
function touchButtons(def){$('touch-controls').replaceChildren();def.forEach(([caption,key])=>{const b=document.createElement('button');b.type='button';b.textContent=caption;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch.add(key)});for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,()=>touch.delete(key));b.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();touch.add(key)}});b.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter')touch.delete(key)});$('touch-controls').append(b)})}
$('start').onclick=()=>{if(!graphicsReady()||platform==='atc'||launched||(platform==='aircraft'&&!scenario.complete))return;if(platform==='truck'&&$('drill').value==='dock'&&variant!=='single'){say('Backing drill is single-trailer only. Select a single trailer.');return;}launched=true;running=true;$('start').disabled=true;$('pause').disabled=false;$('op-controls').hidden=false;$('checklist').hidden=platform==='aircraft';$('flaps').hidden=platform!=='aircraft';$('trail').hidden=platform!=='truck';
 if(platform==='truck'){exercise=yardStart(variant);touchButtons([['Forward','KeyW'],['Reverse (single)','KeyS'],['Left','KeyA'],['Right','KeyD'],['Brake','Space']]);$('key-help').textContent='W/S forward/reverse (single only), A/D steering, Space brake. Use touch controls on mobile.';}
 else{exercise=flightStart();markers.forEach(m=>m.visible=false);touchButtons([['Pitch down','KeyW'],['Pitch up','KeyS'],['Roll left','KeyA'],['Roll right','KeyD'],['Power +','KeyR'],['Power −','KeyF'],['Rudder left','KeyQ'],['Rudder right','KeyE']]);$('key-help').textContent='Classroom control-axis drill starts airborne. Use W/S pitch, A/D roll, Q/E yaw, R/F power. No takeoff or landing credit.';}
 log('exercise-start',{id:platform,variant,drill:$('drill').value});cameraView();draw();$('sim-view').focus()};
$('pause').onclick=()=>{if(!graphicsReady()||!launched||exercise?.stopped)return;running=!running;clearInput();$('scene-note').textContent=sceneStatus();$('pause').textContent=running?'Pause':'Resume';log(running?'resume':'pause');};
$('reset-sim').onclick=reset;const academyLinks={'dump': '/casino-floor/dump-school.html', 'law': '/casino-floor/law-school.html', 'swim': '/casino-floor/swim-school.html', 'broker': '/casino-floor/broker-school.html', 'barber': '/casino-floor/barber-school.html','specialty':'/casino-floor/specialty-school.html','blockchain':'/casino-floor/blockchain-school.html'};$('platform').onchange=()=>{const v=$('platform').value;if(academyLinks[v])location.assign(academyLinks[v]);else reset()};$('variant').onchange=reset;$('drill').onchange=reset;$('camera').onchange=()=>{cameraView();draw()};$('step-select').onchange=()=>renderStep(Number($('step-select').value));$('previous').onclick=()=>renderStep(scenario.index-1);$('next').onclick=()=>renderStep(scenario.index+1);
$('submit').onclick=()=>{const r=$('choices').querySelector('input:checked');if(!r){$('feedback').textContent='Choose a decision.';return;}const correct=scenario.submit(Number(r.value));$('feedback').textContent=correct?'Correct decision.':'Review: '+scenario.steps[scenario.index].lesson;updateProgress();audio.beep(correct?740:260,.08);if(platform==='atc'&&scenario.complete)say('All six simulated ATC decisions correct. Export the practice log.')};
$('voice').onclick = () => {
  const step = scenario?.steps[scenario.index];
  const text = platform === 'truck'
    ? drillText[$('drill').value]
    : [step.name, step.lesson, step.question].join(' ');
  const showTranscriptNotice = () => say('Device narration unavailable; read the displayed transcript.');
  const started = audio.speak(text, {
    onerror(event) {
      if (event.error !== 'canceled' && event.error !== 'interrupted') showTranscriptNotice();
    }
  });
  if (!started) showTranscriptNotice();
};
$('sfx').onclick=()=>{audio.enabled=!audio.enabled;$('sfx').textContent=audio.enabled?'Sound effects on':'Sound effects off';$('sfx').setAttribute('aria-pressed',String(audio.enabled));if(audio.enabled)audio.beep()};
$('trail').onclick=()=>{const on=$('trail').getAttribute('aria-pressed')!=='true';$('trail').setAttribute('aria-pressed',String(on));$('trail').textContent=on?'Off-track trail on':'Off-track trail off';if(trailLine)trailLine.visible=on;draw()};
$('flaps').onclick=()=>{if(platform!=='aircraft'||!exercise)return;flaps=(flaps+10)%40;exercise.flaps=flaps;$('flaps').textContent='Flaps: '+flaps+'°';log('virtual-flaps',{value:flaps});updateMetrics()};
for(const type of ['keydown','keyup'])addEventListener(type,e=>{if(/^(INPUT|SELECT|BUTTON|TEXTAREA)$/.test(e.target.tagName))return;if(!launched)return;if(['KeyW','KeyS','KeyA','KeyD','KeyR','KeyF','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)){e.preventDefault();if(type==='keydown')keys.add(e.code);else keys.delete(e.code)}});
addEventListener('blur',()=>{clearInput();if(running){running=false;$('pause').textContent='Resume';log('pause',{message:'Window lost focus'})}});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();running=false;$('pause').textContent='Resume';}});
const c=$('sim-view'),ray=new THREE.Raycaster(),ptr=new THREE.Vector2();c.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};c.setPointerCapture(e.pointerId)});c.addEventListener('pointerup',e=>{if(platform!=='aircraft'||launched||!renderer||!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;if(Math.hypot(dx,dy)>8){inspectAngle+=dx*.012;cameraView();draw();return;}const rect=c.getBoundingClientRect();ptr.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(ptr,camera);const hit=ray.intersectObjects(markers)[0];if(hit)renderStep(hit.object.userData.idx)});
function meta(){return {platform,variant,score:scenario?.score??null,total:scenario?.steps.length??null,exercise:exercise?{distance:exercise.distance??null,collisions:exercise.collision??null,maxArt:exercise.maxArt??null,elapsed:exercise.elapsed??null,drillCompleted:drillDone}:null}}
$('json').onclick=()=>downloadLog(telemetry.json(meta()),'json','blueback-simkit-practice');$('csv').onclick=()=>downloadLog(telemetry.csv(meta()),'csv','blueback-simkit-practice');addEventListener('pagehide',()=>{clearInput();audio.stop();cancelAnimationFrame(raf)});
const initial=new URLSearchParams(location.search).get('lab');if(academyLinks[initial])location.replace(academyLinks[initial]);else {
  if (registry.list().includes(initial)) $('platform').value = initial;
  init();
  // Three.js registers its own restoration listener in init(). Draw after it
  // has recreated renderer state, and keep the learner paused until Resume.
  c.addEventListener('webglcontextlost', onGraphicsLost);
  c.addEventListener('webglcontextrestored', onGraphicsRestored);
  reset();
}

