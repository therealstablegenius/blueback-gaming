import { drawMirror } from './mirror.js';
import { echoFor, rememberRun, testimony, witness, omenFor } from './memory.js';
import { SERIES, CHAPTERS, getChapter, finalLine } from './catalog.js';
import { makeRun, start, pause, steer, step, choose, nextId, sanitizeSave, markComplete, SAVE_KEY } from './core.js';
import { createView } from './render.js';
import { routeOptions, allRoutes, TOTAL_STREETS } from './routes.js';
const $=id=>document.getElementById(id),show=(id,on)=>{$(id).hidden=!on},write=(id,v)=>{$(id).textContent=v};
let save=sanitizeSave(null),run,view,prev=0,brake=false,sound=false,ctx=null,inspecting=false,storageOK=true;
try{save=sanitizeSave(JSON.parse(localStorage.getItem(SAVE_KEY)));}catch{storageOK=false}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch{storageOK=false}}
const params=new URLSearchParams(location.search),requested=params.get('chapter'),requestedRoute=params.get('route');
function narrate(text){if(!sound||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;try{speechSynthesis.cancel();const line=new SpeechSynthesisUtterance(text);line.lang='en-US';line.rate=.89;line.pitch=.83;speechSynthesis.speak(line);}catch{}}
function cue(kind){
 if(!sound)return;try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state!=='running')ctx.resume().catch(()=>{});const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=kind==='hit'?'sawtooth':'sine';o.frequency.setValueAtTime(kind==='hit'?145:310,t);o.frequency.exponentialRampToValueAtTime(kind==='hit'?34:89,t+.26);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.085,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.3);}catch{}
}
function soundOn(on){sound=on;$('sound').setAttribute('aria-pressed',String(sound));write('sound',sound?'Sound on':'Sound off');if(sound){cue('clue');narrate(run.chapter.title+'. '+run.chapter.story);}else{window.speechSynthesis?.cancel();ctx?.suspend().catch(()=>{});}}
function selectChapter(id,number=1){
 const ch=getChapter(id);if(!ch)return;run=makeRun(ch.id,number);run.reduced=$('soft').checked;run.memory=save.memory;write('echo',echoFor(run.memory));show('echo',!!run.memory);view?.reset(run);save.last=ch.id;save.lastRoute=run.route.routeNumber;persist();show('library',false);
 write('seriesTag',SERIES[ch.series-1].title.toUpperCase()+' · '+ch.era);write('chapterTitle',ch.title);write('premise',ch.story);write('routeLabel',run.route.cityName+' · '+run.route.street);write('chapterCounter','SERIES '+ch.series+'/9 · CHAPTER '+ch.chapter+'/9 · '+ch.id+'/81');
 const choices=routeOptions(ch);$('routeChoice').replaceChildren(...choices.map(r=>{const opt=document.createElement('option');opt.value=r.routeNumber;opt.textContent=r.street+(r.routeNumber>1?' · Alternate':' · Main route');return opt;}));$('routeChoice').value=String(run.route.routeNumber);
 sync();focusStory();narrate(ch.title+'. '+ch.story+' '+echoFor(run.memory));
}
function focusStory(){
 window.scrollTo(0,0);
 $('story').focus({preventScroll:true});
}
function sync(){
 const driving=run.phase==='drive',paused=run.phase==='paused',ready=run.phase==='ready',
   choicePhase=run.phase==='choice',ended=['complete','failed'].includes(run.phase);
 const question=choicePhase&&run.statement===undefined;
 document.body.dataset.phase=inspecting?'inspect':run.phase;
 show('showroom',inspecting);
 show('intro',ready||paused);
 show('inspect',!!view?.inspectable&&ready);
 show('routeChoices',ready&&routeOptions(run.chapter).length>1);
 show('outcome',choicePhase||ended);
 show('testimony',question);show('choice',choicePhase&&!question);show('finish',ended);
 show('hud',driving);show('controls',driving);show('reflection',driving);
 show('mirror',driving&&!run.reduced);
 $('pause').disabled=!driving&&!paused;
 write('pause',paused?'Resume':'Pause');write('start',paused?'Resume':'Start chapter');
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
 if(!view||inspecting)return;
 const starting=run.phase==='ready';
 show('library',false);start(run);sync();window.scrollTo(0,0);
 if(sound&&starting){cue('clue');narrate(run.chapter.story);}
}
function halt(){
 pause(run);brake=false;run.braking=false;window.speechSynthesis?.cancel();sync();focusStory();
}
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
 if(run.phase==='drive')halt();
 show('library',true);show('story',false);window.scrollTo(0,0);$('close').focus();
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
$('pause').onclick=()=>run.phase==='drive'?halt():drive();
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
 if(run.phase==='drive'){
  if(['ArrowLeft','a','A','ArrowRight','d','D','ArrowDown',' ','Escape','p','P'].includes(e.key))e.preventDefault();
  if(!e.repeat&&['ArrowLeft','a','A'].includes(e.key))steer(run,-1);
  if(!e.repeat&&['ArrowRight','d','D'].includes(e.key))steer(run,1);
  if(e.key==='ArrowDown'||(e.key===' '&&!(e.target instanceof HTMLButtonElement)))brake=true;
  if(!e.repeat&&['Escape','p','P'].includes(e.key))halt();
 }else if(run.phase==='paused'&&e.key==='Escape')drive();
});
window.addEventListener('keyup',e=>{if(['ArrowDown',' '].includes(e.key))brake=false;});
window.addEventListener('pagehide',()=>{window.speechSynthesis?.cancel();ctx?.suspend().catch(()=>{});});
window.addEventListener('blur',()=>{if(run?.phase==='drive')halt();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run?.phase==='drive')halt();});
function loop(t){
 try{
  const dt=(t-prev)/1000;prev=t;
  if(run.phase==='drive'){
   const events=step(run,dt,{brake});for(const e of events){if(e.type==='clue'){cue('clue');write('objective','Recovered: '+e.name);}else if(e.type==='miss'){write('objective','Missed: '+e.name+' · follow amber markers.');}else{cue('hit');write('objective','The Passenger struck. Stay away from red apparitions.');}}
   updateHud();
   run.braking=brake;
   const progress=run.z/run.length;
   if(!run.sawOmen&&progress>=.32){
     run.sawOmen=true;write('omen',omenFor(run));narrate(omenFor(run));
   }else if(progress>=.75&&$('omen').textContent)write('omen','');
   if(!run.reduced)drawMirror($('mirror'),run);
   if(run.phase!=='drive'){brake=false;sync();focusStory();narrate($('result').textContent);}
  }
  if(inspecting||run.phase==='drive'||run.phase==='paused')view.draw(run);
 }catch(e){console.error('Genine render',e);if(run.phase==='drive')halt();write('renderStatus','Graphics interrupted');return;}
 requestAnimationFrame(loop);
}
export function enter(){
 selectChapter(getChapter(requested)?.id??save.last,requestedRoute!==null?Number(requestedRoute):(requested!==null?1:save.lastRoute));
$('start').disabled=true;
createView($('view'),s=>write('renderStatus',s)).then(v=>{view=v;view.reset(run);$('start').disabled=false;sync();requestAnimationFrame(loop);}).catch(error=>{console.error(error);write('renderStatus','Graphics unavailable');write('premise','Couldn’t start graphics. Reload to retry.');});
}
