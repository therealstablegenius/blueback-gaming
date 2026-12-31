import * as THREE from './three.module.js';
import { missions, circulationLesson, scoreCirculationPractice, gasExchangeLesson, scoreGasExchangePractice } from './doctor-academy-data.js';
import { anatomyParts, circulationNodes, circulationEdges, circulationParts, circulationSnapshot, circulationMove, gasExchangeSnapshot, gasExchangeMove, gasExchangeParts } from './doctor-academy-model.js';
const $=id=>document.getElementById(id);
const key='blueback-doctor-academy-v1';
let circuitOpen=false,circuitStep=0,circuitToken=null,gasOpen=false,gasMask=0;
let passed=new Set(),inspected={},index=0,mode='explore',storage=true;
try {const saved=JSON.parse(localStorage.getItem(key)||'{}');passed=new Set((Array.isArray(saved.passed)?saved.passed:[]).filter(id=>missions.some(m=>m.id===id)));}catch{storage=false;}
function save(){if(storage)try{localStorage.setItem(key,JSON.stringify({passed:[...passed]}));}catch{storage=false;}}
function progress(){ $('progress').value=passed.size;$('mastery').textContent=passed.size+' of 50 practice checks passed'+(storage?'':' (this session only)');}
function option(label,value){const o=document.createElement('option');o.value=value;o.textContent=label;return o;}
missions.forEach((m,i)=>$('mission').append(option((i+1)+'. '+m.title,i)));
let renderer,scene,camera,group,parts=[],meshes=[],angle=.25,elevation=.10,distance=5.8,center=new THREE.Vector3(),available=false;
const sphere=new THREE.SphereGeometry(1,24,16),cylinder=new THREE.CylinderGeometry(1,1,1,10),arrowCone=new THREE.ConeGeometry(1,1,12);
function init(){try{renderer=new THREE.WebGLRenderer({canvas:$('model'),antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,1,.05,100);scene.add(new THREE.HemisphereLight(0xe6f5ff,0x65809b,2));const light=new THREE.DirectionalLight(0xffffff,2.4);light.position.set(4,6,8);scene.add(light);group=new THREE.Group();scene.add(group);available=true;}catch{$('renderStatus').textContent='3D unavailable. Use the structure list and transcript instead.';}}
function draw(){if(!available||$('room').hidden)return;try{const c=$('model');const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();camera.position.set(center.x+distance*Math.sin(angle)*Math.cos(elevation),center.y+distance*Math.sin(elevation),center.z+distance*Math.cos(angle)*Math.cos(elevation));camera.lookAt(center);renderer.render(scene,camera);}catch{available=false;$('renderStatus').textContent='3D unavailable. Structure list remains available.';}}
$('model').addEventListener('webglcontextlost',e=>{e.preventDefault();available=false;$('renderStatus').textContent='3D connection lost. Continue with text or reload to retry.';});
$('model').addEventListener('webglcontextrestored',()=>{available=true;build();});
function build(resetCamera=true){parts=gasOpen?gasExchangeParts(gasMask):circuitOpen?circulationParts():anatomyParts(missions[index].type);if(!available)return;
 for(const o of meshes){group.remove(o);o.material.dispose();}meshes=[];if(circuitToken){group.remove(circuitToken);circuitToken.material.dispose();circuitToken=null;}
 const internal=['Whole body','Nervous','Endocrine'].includes(missions[index].type);
 for(const p of parts){const shell=internal&&['#2c5263','#b9876b'].includes(p.c);const material=new THREE.MeshStandardMaterial({color:p.c,roughness:.66,transparent:shell,opacity:shell?.22:1,depthWrite:!shell});const mesh=new THREE.Mesh(p.arrow?arrowCone:p.line?cylinder:sphere,material);
 if(p.line){const a=new THREE.Vector3(...p.a),b=new THREE.Vector3(...p.b),delta=b.clone().sub(a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.set(p.w*.009,delta.length(),p.w*.009);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());}
 else {mesh.position.set(p.x,p.y,p.z);mesh.scale.set(p.rx,p.ry,p.rz);}
 mesh.userData.label=p.label;meshes.push(mesh);group.add(mesh);}
 if(circuitOpen){circuitToken=new THREE.Mesh(sphere,new THREE.MeshStandardMaterial({color:0xffdf89,emissive:0x5c360c}));circuitToken.scale.setScalar(.14);group.add(circuitToken);updateCircuitToken();}
 const bounds=new THREE.Box3().setFromObject(group);bounds.getCenter(center);const size=bounds.getSize(new THREE.Vector3());if(resetCamera){distance=Math.max(size.x,size.y,size.z)*1.85;angle=.25;elevation=.1;}
 $('renderStatus').textContent='Interactive schematic model · select or inspect a structure.';draw();}
function highlight(label){for(const mesh of meshes)mesh.material.emissive.set(mesh.userData.label===label?0x385f52:0x000000);draw();}
let speechGeneration=0;
function stop(){speechGeneration++;if('speechSynthesis' in window)window.speechSynthesis.cancel();$('speech').textContent='';$('circulationSpeech').textContent='';$('gasSpeech').textContent='';}
function load(i){stop();circuitOpen=false;circuitStep=0;gasOpen=false;gasMask=0;index=Math.min(missions.length-1,Math.max(0,i));const m=missions[index];$('mission').value=index;$('title').textContent=m.id+' · '+m.title;$('fact').textContent=m.lesson;$('transcript').textContent=m.transcript;$('prev').disabled=index===0;$('next').disabled=index===missions.length-1;build();refreshParts();
 const expanded=m.id==='DA-09';$('circulationLesson').hidden=!expanded;$('circulationControls').hidden=!expanded;$('circulationPractice').hidden=!expanded;resetExtended();syncCircuitControls();const gasExpanded=m.id==='DA-13';$('gasLesson').hidden=!gasExpanded;$('gasControls').hidden=!gasExpanded;$('gasPractice').hidden=!gasExpanded;resetGasPractice();syncGasControls();
 $('question').textContent=m.question;$('feedback').textContent='';$('choices').replaceChildren();
 const answers=[...m.distractors];answers.splice(index%3,0,m.correct);for(const a of answers){const l=document.createElement('label'),r=document.createElement('input');r.type='radio';r.name='answer';r.value=a;l.append(r,document.createTextNode(a));$('choices').append(l);}progress();}
function refreshParts(){const m=missions[index];const labels=[...new Set(parts.map(p=>p.label).filter(Boolean))];$('part').replaceChildren(...labels.map(s=>option(s,s)));$('parts').replaceChildren(...labels.map(s=>{const li=document.createElement('li');li.textContent=s;return li;}));$('result').textContent='';$('coverage').textContent=(inspected[inspectionKey()]?.size||0)+' of '+labels.length+' labeled structures inspected in this session';$('inspect').disabled=!labels.length;highlight('');}
function inspectionKey(){return missions[index].id+(gasOpen?':gas-exchange':circuitOpen?':circulation':'');}
function inspect(label){if(!label)return;const m=missions[index];$('part').value=label;highlight(label);(inspected[inspectionKey()]??=new Set()).add(label);$('result').textContent='Inspected: '+label+'. Compare its location with the other labeled structures.';$('coverage').textContent=inspected[inspectionKey()].size+' of '+$('part').options.length+' labeled structures inspected in this session';}
$('inspect').onclick=() =>inspect($('part').value);$('part').onchange=()=>highlight($('part').value);
$('mission').onchange=()=>load(Number($('mission').value));$('prev').onclick=()=>load(index-1);$('next').onclick=()=>load(index+1);
function cameraAction(view){if(view==='front'){angle=0;elevation=0;}else if(view==='side'){angle=Math.PI/2;elevation=0;}else if(view==='back'){angle=Math.PI;elevation=0;}else if(view==='left')angle-=.30;else if(view==='right')angle+=.30;else if(view==='in')distance=Math.max(1.5,distance*.85);else if(view==='out')distance=Math.min(14,distance*1.18);draw();}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>cameraAction(b.dataset.view));
let drag=null;
$('model').addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;drag={x:e.clientX,y:e.clientY,moved:false};$('model').setPointerCapture(e.pointerId);});
$('model').addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>2)drag.moved=true;angle-=dx*.008;elevation=Math.max(-1.2,Math.min(1.2,elevation+dy*.008));drag.x=e.clientX;drag.y=e.clientY;draw();});
$('model').addEventListener('pointerup',e=>{if(!drag)return;if(!drag.moved&&available){const r=$('model').getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const hit=ray.intersectObjects(meshes).find(x=>x.object.userData.label&&x.object.material.opacity>.5);if(hit)inspect(hit.object.userData.label);}drag=null;});
$('model').addEventListener('pointercancel',()=>{drag=null;});$('model').addEventListener('keydown',e=>{const mapping={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'in',ArrowDown:'out'};if(mapping[e.key]){e.preventDefault();cameraAction(mapping[e.key]);}});
function switchMode(next){mode=next;$('room').hidden=mode!=='explore';$('assessment').hidden=mode!=='practice';$('explore').setAttribute('aria-pressed',String(mode==='explore'));$('practice').setAttribute('aria-pressed',String(mode==='practice'));draw();}
$('explore').onclick=()=>switchMode('explore');$('practice').onclick=()=>switchMode('practice');
$('check').onclick=()=>{const chosen=$('choices').querySelector('input:checked'),m=missions[index];if(!chosen){$('feedback').textContent='Choose an answer first.';return;}if(chosen.value===m.correct){passed.add(m.id);save();progress();$('feedback').textContent='Correct! '+m.lesson;}else{$('feedback').textContent='Not quite. Review this idea and retry: '+m.lesson;}};
$('reset').onclick=()=>{if(!confirm('Reset this browser’s Doctor Academy practice checks?'))return;passed.clear();inspected={};save();load(index);};
function narrateText(text,status='speech',localOnly=false){stop();const generation=speechGeneration,report=value=>{if(generation===speechGeneration)$(status).textContent=value;};if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){report('Speech unavailable. Read the transcript below.');return;}const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.92;if(localOnly){const voice=window.speechSynthesis.getVoices().find(v=>v.localService&&/^en(?:-|_)/i.test(v.lang));if(!voice){report('No local English narration voice is available. Read the full transcript below.');return;}u.voice=voice;}u.onstart=()=>report('Narrating lesson…');u.onend=()=>report('Narration finished.');u.onerror=()=>report('Speech unavailable or stopped. The transcript is available.');report('Starting narration…');window.speechSynthesis.speak(u);}
$('narrate').onclick=()=>{const m=missions[index];narrateText(m.title+'. '+m.lesson+' '+m.transcript);};
$('circulationNarrate').onclick=()=>narrateText(circulationLesson.transcript,'circulationSpeech',true);
$('circulationStop').onclick=()=>{stop();$('circulationSpeech').textContent='Narration stopped.';};
$('stop').onclick=()=>{stop();$('speech').textContent='Narration stopped.';};window.addEventListener('pagehide',stop);
function updateCircuitToken(){
 if(!circuitToken)return;
 const state=circulationSnapshot(circuitStep),[x,y,z]=state.node.position;
 circuitToken.position.set(x,y,z+.34);
 circuitToken.material.color.set(state.node.oxygen==='richer'?0xf47a71:0x9d4d55);
}
function syncCircuitControls(){
 $('circulationToggle').setAttribute('aria-pressed',String(circuitOpen));
 $('circulationToggle').textContent=circuitOpen?'Return to original heart model':'Open circulation model';
 $('circulationActions').hidden=!circuitOpen;
 if(!circuitOpen)return;
 const state=circulationSnapshot(circuitStep);
 $('circulationReading').textContent=state.node.label+' · relatively oxygen-'+state.node.oxygen+(['lung','body'].includes(state.node.id)?' after exchange':'')+' · tokens '+state.tokenCount+' · cycles '+state.loops+' / 2'+(state.complete?' · trace complete':'');
 $('circulationMove').disabled=state.complete;
 updateCircuitToken();draw();
}
$('circulationToggle').onclick=()=>{if(missions[index].id!=='DA-09')return;circuitOpen=!circuitOpen;if(!circuitOpen)circuitStep=0;build();refreshParts();$('circulationFeedback').textContent='';syncCircuitControls();};
$('circulationMove').onclick=()=>{
 if(!circuitOpen)return;
 const destination=circulationNodes.find(n=>n.label===$('part').value);
 const moved=circulationMove(circuitStep,destination?.id);
 circuitStep=moved.state.step;
 $('circulationFeedback').textContent=moved.message;
 syncCircuitControls();
};
$('circulationReset').onclick=()=>{if(!circuitOpen)return;circuitStep=0;$('circulationFeedback').textContent='Trace reset to the right atrium.';syncCircuitControls();};
const appendText=(parent,tag,value)=>{const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;};
$('circulationLevel').textContent=circulationLesson.level;
circulationLesson.outcomes.forEach(x=>appendText($('circulationOutcomes'),'li',x));
circulationLesson.sections.forEach(x=>appendText($('circulationInstruction'),'p',x));
$('circulationTranscript').textContent=circulationLesson.transcript;
circulationLesson.sources.forEach(([label,url])=>{const li=appendText($('circulationSources'),'li',''),a=appendText(li,'a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';});
circulationNodes.forEach((n,i)=>appendText($('circulationRoute'),'li',n.label+' → '+circulationNodes[(i+1)%circulationNodes.length].label+'. '+circulationEdges[i]));
$('circulationCapstone').textContent=circulationLesson.capstone;
for(const [i,item] of circulationLesson.items.entries()){
 const fs=appendText($('circulationQuestions'),'fieldset','');
 appendText(fs,'legend',(i+1)+'. '+item.q);
 for(const [j,answer] of item.a.entries()){const label=appendText(fs,'label',''),input=document.createElement('input');input.type='radio';input.name='circulation-answer-'+i;input.value=String(j);label.append(input,document.createTextNode(answer));}
 const feedback=appendText(fs,'p','');feedback.id='circulationItemFeedback'+i;fs.setAttribute('aria-describedby',feedback.id);
}
function resetExtended(){
 $('circulationQuestions').querySelectorAll('input').forEach(input=>input.checked=false);
 circulationLesson.items.forEach((_,i)=>$('circulationItemFeedback'+i).textContent='');
 $('circulationScoreStatus').textContent='';
}
$('circulationScore').onclick=()=>{
 const answers=circulationLesson.items.map((_,i)=>{const input=$('circulationQuestions').querySelector('input[name="circulation-answer-'+i+'"]:checked');return input?Number(input.value):null;});
 const result=scoreCirculationPractice(answers);
 if(!result.valid){$('circulationScoreStatus').textContent='Complete all 7 items before scoring.';circulationLesson.items.forEach((_,i)=>$('circulationItemFeedback'+i).textContent='');return;}
 circulationLesson.items.forEach((item,i)=>$('circulationItemFeedback'+i).textContent=(answers[i]===item.key?'Correct. ':'Review. ')+item.why);
 $('circulationScoreStatus').textContent=result.correct+' of 7 correct. '+(result.mastered?'Practice target met.':'Practice target not yet met; review and retry.')+' Item-by-item explanations are shown below each question.';
};
// DA-13 has a distinct action room and separate session-only formative practice.
function syncGasControls(){
 $('gasToggle').setAttribute('aria-pressed',String(gasOpen));
 $('gasToggle').textContent=gasOpen?'Return to original lung model':'Open exchange cutaway';
 $('gasActions').hidden=!gasOpen;
 if(!gasOpen)return;
 const state=gasExchangeSnapshot(gasMask),where=v=>v==='air'?'alveolar air':'capillary blood';
 $('gasReading').textContent='Oxygen: '+where(state.oxygen)+' · Carbon dioxide: '+where(state.carbonDioxide)+' · Markers: 1 oxygen and 1 carbon dioxide'+(state.complete?' · Both net directions demonstrated.':'');
 const done=state.complete;
 $('gasToAir').disabled=done;$('gasToBlood').disabled=done;
}
$('gasToggle').onclick=()=>{if(missions[index].id!=='DA-13')return;gasOpen=!gasOpen;gasMask=0;$('gasMarker').value='oxygen';$('gasFeedback').textContent='';build();refreshParts();syncGasControls();};
function moveGas(destination){
 if(!gasOpen)return;
 const result=gasExchangeMove(gasMask,$('gasMarker').value,destination);gasMask=result.state.mask;
 if(result.accepted){build(false);highlight($('part').value);}
 $('gasFeedback').textContent=result.message;syncGasControls();
 if(result.state.complete)$('gasReset').focus();
}
$('gasToAir').onclick=()=>moveGas('air');$('gasToBlood').onclick=()=>moveGas('blood');
$('gasReset').onclick=()=>{if(!gasOpen)return;gasMask=0;$('gasMarker').value='oxygen';build(false);highlight($('part').value);$('gasFeedback').textContent='Both markers returned to their starting compartments.';syncGasControls();};
$('gasLevel').textContent=gasExchangeLesson.level;
gasExchangeLesson.outcomes.forEach(x=>appendText($('gasOutcomes'),'li',x));
gasExchangeLesson.sections.forEach(x=>appendText($('gasInstruction'),'p',x));
$('gasTranscript').textContent=gasExchangeLesson.transcript;
gasExchangeLesson.sources.forEach(([label,url])=>{const li=appendText($('gasSources'),'li',''),a=appendText(li,'a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';});
$('gasCapstone').textContent=gasExchangeLesson.capstone;
$('gasNarrate').onclick=()=>narrateText(gasExchangeLesson.transcript,'gasSpeech',true);
$('gasStop').onclick=()=>{stop();$('gasSpeech').textContent='Narration stopped.';};
for(const [i,item] of gasExchangeLesson.items.entries()){
 const fs=appendText($('gasQuestions'),'fieldset','');
 appendText(fs,'legend',(i+1)+'. '+item.q);
 for(const [j,answer] of item.a.entries()){const label=appendText(fs,'label',''),input=document.createElement('input');input.type='radio';input.name='gas-answer-'+i;input.value=String(j);label.append(input,document.createTextNode(answer));}
 const feedback=appendText(fs,'p','');feedback.id='gasItemFeedback'+i;fs.setAttribute('aria-describedby',feedback.id);
}
function resetGasPractice(){
 $('gasQuestions').querySelectorAll('input').forEach(input=>input.checked=false);
 gasExchangeLesson.items.forEach((_,i)=>$('gasItemFeedback'+i).textContent='');$('gasScoreStatus').textContent='';
}
$('gasScore').onclick=()=>{
 const answers=gasExchangeLesson.items.map((_,i)=>{const input=$('gasQuestions').querySelector('input[name="gas-answer-'+i+'"]:checked');return input?Number(input.value):null;});
 const result=scoreGasExchangePractice(answers);
 if(!result.valid){$('gasScoreStatus').textContent='Complete all 6 items before scoring.';gasExchangeLesson.items.forEach((_,i)=>$('gasItemFeedback'+i).textContent='');return;}
 gasExchangeLesson.items.forEach((item,i)=>$('gasItemFeedback'+i).textContent=(answers[i]===item.key?'Correct. ':'Review. ')+item.why);
 $('gasScoreStatus').textContent=result.correct+' of 6 correct. '+(result.mastered?'Practice target met.':'Practice target not yet met; review and retry.')+' Item-by-item explanations follow each question.';
};
const requestedMission=Number(new URLSearchParams(location.search).get('mission'));
init();load(Number.isInteger(requestedMission)&&requestedMission>=1&&requestedMission<=missions.length?requestedMission-1:0);if('ResizeObserver' in window)new ResizeObserver(draw).observe($('model'));
