import { beginScene,currentBeat,shiftActor,cutToRoad,playScene,freezeFrame,resumeFrame,tableau } from './direction.js';
import { createDialogue } from './dialogue.js';
import { drawMirror } from './mirror.js';
import { echoFor, rememberRun, testimony, witness, omenFor } from './memory.js';
import { SERIES, CHAPTERS, getChapter, finalLine } from './catalog.js';
import { makeRun, steer, step, choose, nextId, sanitizeSave, markComplete, SAVE_KEY } from './core.js';
import { createView } from './render.js';
import { routeOptions, allRoutes, TOTAL_STREETS } from './routes.js';
const $=id=>document.getElementById(id),show=(id,on)=>{$(id).hidden=!on},write=(id,v)=>{$(id).textContent=v};
let save=sanitizeSave(null),run,view,prev=0,brake=false,sound=false,audio,inspecting=false,storageOK=true;
try{save=sanitizeSave(JSON.parse(localStorage.getItem(SAVE_KEY)));}catch{storageOK=false}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch{storageOK=false}}
const params=new URLSearchParams(location.search),requested=params.get('chapter'),requestedRoute=params.get('route');
const narrate=text=>audio.narrate(text),cue=kind=>audio.cue(kind);
function soundOn(on){
 sound=on;audio.set(on);
 $('sound').setAttribute('aria-pressed',String(sound));write('sound',sound?'Sound on':'Sound off');
 if(!on||!run)return;
 if(run.phase==='scene')announce(currentBeat(run));
 else if(run.phase==='drive')narrate($('objective').textContent);
 else if(!['paused','ready'].includes(run.phase))narrate($('result').textContent);
}
function announce(beat){
 write('speaker',beat.speaker);write('dialogue',beat.text);
 if(sound)audio.line(run.chapter,beat);
}
function setFocus(id){
 window.scrollTo(0,0);
 $(id).focus({preventScroll:true});
}
function beginMotion(){
 prev=0;
 if(document.hidden){halt();return;}
 setFocus('performance');
}
function selectChapter(id,number=1){
 const ch=getChapter(id);if(!ch)return;audio.stop();brake=false;inspecting=false;
 run=makeRun(ch.id,number);beginScene(run);
 if(ch.id===1&&sound)audio.warm();
 write('sequenceLabel','Series '+ch.series+'  /  '+String(ch.chapter).padStart(2,'0')+'     ·     '+run.route.street);
 write('shotName',ch.title);$('sceneClock').value=0;
 run.reduced=$('soft').checked;run.memory=save.memory;write('echo',echoFor(run.memory));show('echo',!!run.memory);view?.reset(run);save.last=ch.id;save.lastRoute=run.route.routeNumber;persist();show('library',false);
 write('seriesTag',SERIES[ch.series-1].title.toUpperCase()+' · '+ch.era);write('chapterTitle',ch.title);write('premise',ch.story);write('routeLabel',run.route.cityName+' · '+run.route.street);write('chapterCounter','SERIES '+ch.series+'/9 · CHAPTER '+ch.chapter+'/9 · '+ch.id+'/81');
 const choices=routeOptions(ch);$('routeChoice').replaceChildren(...choices.map(r=>{const opt=document.createElement('option');opt.value=r.routeNumber;opt.textContent=r.street+(r.routeNumber>1?' · Alternate':' · Main route');return opt;}));$('routeChoice').value=String(run.route.routeNumber);
 sync();beginMotion();
}
function focusStory(){
 window.scrollTo(0,0);
 $('story').focus({preventScroll:true});
}
function sync(){
 const driving=run.phase==='drive',paused=run.phase==='paused',acting=run.phase==='scene',
   choicePhase=run.phase==='choice',ended=['complete','failed'].includes(run.phase);
 const question=choicePhase&&run.statement===undefined;
 document.body.dataset.phase=inspecting?'inspect':run.phase;
 show('showroom',inspecting);
 show('performance',acting);show('intro',paused);
 show('inspect',!!view?.inspectable&&paused);
 show('routeChoices',paused&&routeOptions(run.chapter).length>1);
 show('outcome',choicePhase||ended);
 show('testimony',question);show('choice',choicePhase&&!question);show('finish',ended);
 show('hud',driving);show('controls',driving);show('reflection',driving);
 show('mirror',driving&&!run.reduced);
 $('pause').disabled=inspecting||!$('library').hidden||(!driving&&!acting&&!paused);
 write('pause',paused?'Resume':'Pause');write('start',run.suspended==='scene'?'Resume scene':'Resume drive');
 if(choicePhase||ended){
   write('recalled',run.sawOmen?omenFor(run):'');
   if(question){
     const q=testimony(run);write('result',q.prompt);
     write('answerA',q.choices[0]);write('answerB',q.choices[1]);
   }else if(choicePhase){
     write('result',run.statement+' Genine offers to take this memory from you.');
   }else{
     const last=run.phase==='complete'&&run.chapter.id===81;
     write('result',run.notice+(last?' The radio whispers, “'+finalLine+'”':''));
   }
 }
 $('next').hidden=run.phase!=='complete'||nextId(run.chapter.id)===null;
 if(driving){
   write('streetSource',run.route.source);
   $('streetSource').href=run.route.sourceUrl;
   write('objective','Recover two amber fragments. Avoid the red figures.');
   write('omen',run.sawOmen&&run.z/run.length<.75?omenFor(run):'');
   updateHud();
 }
}
function updateHud(){
 const gps=run.route.sample(run.z,-run.x);
 write('streetReadout',run.route.street+' · '+gps.lat.toFixed(5)+', '+gps.lon.toFixed(5));
 write('distance',Math.round(run.z)+' / '+run.length+' m');write('health',run.health+'%');
 write('evidence',run.clues.length+' / 3');$('miles').value=100*run.z/run.length;
 const n=run.objects.find(o=>!o.done&&o.kind==='clue');
 write('collected',n?'Next fragment '+Math.max(0,Math.round(n.z-run.z))+' m · '+['LEFT','CENTER','RIGHT'][n.lane]:'Finish the route');
}
function drive(){
 if(!view||inspecting||!$('library').hidden)return;
 if(run.phase==='paused'){
   resumeFrame(run);prev=0;
   if(run.phase==='scene')run.pendingLine=true;
 }else{
   if(!cutToRoad(run))return;
   audio.stop();cue('start');
 }
 sync();setFocus(run.phase==='scene'?'performance':'hud');
}
function halt(){
 freezeFrame(run);brake=false;audio.stop();sync();focusStory();
}
function move(delta){
 if(run.phase==='scene')shiftActor(run,delta);
 else steer(run,delta);
}
$('stepLeft').onclick=()=>move(-1);
$('stepRight').onclick=()=>move(1);
$('skipScene').onclick=drive;
$('restartScene').onclick=()=>selectChapter(run.chapter.id,run.route.routeNumber);
function inspect(enabled){
 inspecting=enabled;
 run.inspectAngle=enabled?Number($('angle').value):null;
 sync();window.scrollTo(0,0);
 if(enabled)$('angle').focus({preventScroll:true});else $('inspect').focus();
}
$('inspect').onclick=()=>inspect(true);
$('backToStory').onclick=()=>inspect(false);
$('angle').oninput=()=>{run.inspectAngle=Number($('angle').value);};
$('soft').onchange=()=>{run.reduced=$('soft').checked;};
for(const id of ['answerA','answerB'])$(id).onclick=()=>{
 if(!witness(run,$(id).textContent))return;
 sync();focusStory();narrate($('result').textContent);
};
function archive(){
 if(['drive','scene'].includes(run.phase))halt();
 audio.stop();show('library',true);$('pause').disabled=true;show('story',false);window.scrollTo(0,0);$('close').focus();
 $('series').value=String(run.chapter.series);populate();
}
function closeLibrary(){show('library',false);show('story',true);sync();focusStory();}
function populate(){
 const scope=$('series').value,series=SERIES[Number(scope)-1];
 write('completion',save.done.length+' of 81 chapters · '+save.routeDone.length+' of '+TOTAL_STREETS+' streets completed'+(storageOK?' · saved on this device':' · session only'));
 const entries=series?series.chapters.flatMap(routeOptions):allRoutes(scope);
 const frag=document.createDocumentFragment();
 for(const r of entries){
   const ch=getChapter(r.chapterId),b=document.createElement('button');b.className='chapterItem';
   const entry=document.createElement('div'),title=document.createElement('strong'),road=document.createElement('span'),flag=document.createElement('span');
   entry.className='entry';road.className='roadName';flag.className='flag';
   title.textContent=String(ch.id).padStart(2,'0')+' · '+ch.title;
   road.textContent=r.street+' · '+(r.city==='kc'?'KCMO':'STL')+(r.routeNumber>1?' · Alternate route':'');
   flag.textContent=save.routeDone.includes(r.key)?'Driven':'Play';entry.append(title,road);b.append(entry,flag);
   b.addEventListener('click',()=>{show('story',true);selectChapter(ch.id,r.routeNumber);});frag.append(b);
 }
 $('chapterList').replaceChildren(frag);
}
for(const s of SERIES){const o=document.createElement('option');o.value=s.id;o.textContent=s.id+' · '+s.title;$('series').append(o);}
for(const [city,label] of [['kc','Kansas City · all 50 streets'],['stl','St. Louis · all 50 streets']]){const o=document.createElement('option');o.value=city;o.textContent=label;$('series').append(o);}
$('series').onchange=populate;
$('routeChoice').onchange=()=>selectChapter(run.chapter.id,Number($('routeChoice').value));
$('start').onclick=drive;$('select').onclick=archive;$('archive').onclick=archive;$('close').onclick=closeLibrary;
$('pause').onclick=()=>run.phase==='paused'?drive():halt();
$('sound').onclick=()=>soundOn(!sound);$('replay').onclick=()=>selectChapter(run.chapter.id,run.route.routeNumber);$('next').onclick=()=>{const id=nextId(run.chapter.id);if(id)selectChapter(id)};
for(const id of ['remember','release'])$(id).onclick=()=>{if(run.statement===undefined||!choose(run,id))return;save=markComplete(save,run.chapter.id,run.route.routeNumber);save.memory=rememberRun(run);persist();sync();focusStory();cue('clue');narrate($('result').textContent);};
$('left').onclick=()=>steer(run,-1);$('right').onclick=()=>steer(run,1);
$('brake').onpointerdown=e=>{brake=true;e.currentTarget.setPointerCapture(e.pointerId);};
$('brake').onpointerup=$('brake').onpointercancel=$('brake').onlostpointercapture=()=>{brake=false;};
$('brake').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){brake=true;e.preventDefault();}};$('brake').onkeyup=()=>{brake=false;};
window.addEventListener('keydown',e=>{
 if(inspecting){if(e.key==='Escape')inspect(false);return;}
 if(!$('library').hidden){if(e.key==='Escape')closeLibrary();return;}
 if(!run||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLSelectElement)return;
 if(['drive','scene'].includes(run.phase)){
  if(e.key===' '&&e.target instanceof HTMLButtonElement)return;
  if(run.phase==='scene'&&[' ','s','S'].includes(e.key)){
    e.preventDefault();if(!e.repeat)drive();return;
  }
  if(['ArrowLeft','a','A','ArrowRight','d','D','ArrowDown',' ','Escape','p','P'].includes(e.key))e.preventDefault();
  if(!e.repeat&&['ArrowLeft','a','A'].includes(e.key))move(-1);
  if(!e.repeat&&['ArrowRight','d','D'].includes(e.key))move(1);
  if(run.phase==='drive'&&['ArrowDown',' '].includes(e.key))brake=true;
  if(!e.repeat&&['Escape','p','P'].includes(e.key))halt();
 }else if(run.phase==='paused'&&e.key==='Escape')drive();
});
window.addEventListener('keyup',e=>{if(['ArrowDown',' '].includes(e.key))brake=false;});
function suspend(){
 if(run&&['drive','scene'].includes(run.phase))halt();
 else audio?.stop();
}
window.addEventListener('pagehide',suspend);
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
function performanceFrame(dt){
 const before=run.line,prior=run.elapsed;
 const b=playScene(run,dt);
 if(!b){
   audio.stop();cue('start');sync();setFocus('hud');
   view.draw(run);return;
 }
 $('sceneClock').value=(b.index+b.progress)/run.sequence.length;
 view.draw(run,b);
 if(run.pendingLine||before!==b.index||!run.spoke){
  run.pendingLine=false;run.spoke=true;announce(b);
 }
 if(b.action==='hammer'&&prior<b.duration*.47&&b.progress>=.47)cue('gavel');
 if(b.index===0&&b.t<(run.chapter.id===1?2.5:1.2)&&Math.floor(prior/.48)!==Math.floor(b.t/.48))cue('step');
}
function loop(t){
 try{
  const dt=prev?Math.min(.5,(t-prev)/1000):0;prev=t;
  if(inspecting)view.draw(run);
  else if(run.phase==='scene')performanceFrame(dt);
  else if(run.phase==='drive'){
   // Keep collision substeps short even when a mobile browser drops frames.
   const events=[];let left=Math.min(.22,dt);
   while(left>0){const sub=Math.min(left,.05);events.push(...step(run,sub,{brake}));left-=sub;}
   for(const e of events){
    if(e.type==='clue'){cue('clue');write('objective','Recovered: '+e.name);}
    else if(e.type==='miss')write('objective','Missed: '+e.name+' · follow amber markers.');
    else{cue('hit');write('objective','The Passenger struck. Stay away from red apparitions.');}
   }
   updateHud();audio.engine(run.speed);
   run.braking=brake;
   const progress=run.z/run.length;
   if(!run.sawOmen&&progress>=.32){
     run.sawOmen=true;write('omen',omenFor(run));narrate(omenFor(run));
   }else if(progress>=.75&&$('omen').textContent)write('omen','');
   if(!run.reduced)drawMirror($('mirror'),run);
   if(run.phase!=='drive'){
    brake=false;audio.stop();sync();focusStory();narrate($('result').textContent);
   }else view.draw(run);
  }else if(run.phase==='paused'){
    if(run.suspended==='scene')view.draw(run,currentBeat(run));
    else view.draw(run);
  }else if($('library').hidden)view.draw(run,tableau(run,dt));
 }catch(e){
  console.error('Genine render',e);suspend();write('renderStatus','Graphics interrupted');return;
 }
 requestAnimationFrame(loop);
}
export async function enter(withVoice=false,context){
 audio=createDialogue(context);
 soundOn(withVoice);
 const id=getChapter(requested)?.id??save.last;
 if(id===1&&sound)audio.warm();
 view=await createView($('view'),s=>write('renderStatus',s));
 $('start').disabled=false;
 selectChapter(id,requestedRoute!==null?Number(requestedRoute):(requested!==null?1:save.lastRoute));
 requestAnimationFrame(t=>{if(run.phase==='scene')beginMotion();loop(t);});
}
