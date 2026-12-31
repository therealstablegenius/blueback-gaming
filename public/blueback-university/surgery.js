import {cases,rooms,clips,voicePacks} from './surgery-data.js';
import {charts,types,pointNumber,pointByNumber,count} from './surgery-catalog.js';
import {ProcedureSim,RUNNER_TOOLS as tools,TP_FRAMINGS,TP_STATES,composePoint} from './surgery-engine.js';
import {recordSkillEvent} from './blueback-sim-addon.js';

import {starter,starterAudio} from './surgery-howard.js';
import {createCollection,ORIGINAL} from './surgery-packs.js';
const $=id=>document.getElementById(id);
const put=(id,text)=>$(id).textContent=text;
const add=(p,tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;p.append(n);return n;};
const label=s=>s.replaceAll('-',' ').replace(/^\w/,c=>c.toUpperCase()).replace(/^Obgyn$/,'OB/GYN').replace(/^Ent$/,'ENT');
const fill=(id,list)=>$(id).replaceChildren(...list.map(x=>new Option(x.name||label(x.id),x.id)));
const on=(id,fn)=>$(id).addEventListener('click',fn);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const seed=()=>clamp(Math.floor(+$('seed').value)||1989,1,999999999);
const params=new URLSearchParams(location.search);
if(params.has('seed'))$('seed').value=params.get('seed');
let noteTimer,playing=0;
function note(msg){
 put('status',msg);clearTimeout(noteTimer);noteTimer=setTimeout(()=>put('status',''),5000);
}
function silence(){
 ++playing; $('playback').pause(); $('howardPlayer').pause(); globalThis.speechSynthesis?.cancel();
 $('listen').setAttribute('aria-pressed','false');
}
function say(words,btn){
 silence();
 if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance){note('Voice unavailable here. Follow the text on screen.');return;}
 const n=playing;
 const line=new SpeechSynthesisUtterance(words);line.lang='en-US';line.rate=.95;
 if(btn)btn.setAttribute('aria-pressed','true');
 line.onend=()=>{if(n===playing)btn?.setAttribute('aria-pressed','false')};
 line.onerror=()=>{if(n===playing){note('Use the on-screen transcript on this browser.');line.onend()}};
 speechSynthesis.speak(line);
}
on('listen',()=>{if($('listen').getAttribute('aria-pressed')==='true'){silence();return;}
 say('Welcome to Blueback University. I’m Howard, your practice instructor. Search by procedure or specialty. Choose 3 D room for hands-on instrument controls or chart drills to practice timing and precision. Use the same seed to repeat a scenario. You can look up a teaching point or review practice results from the navigation bar. The settings are educational estimates. This simulator does not award clinical credit.',$('listen'));});
addEventListener('pagehide',silence);
let selection='rooms',page=0,results=[];
function choose(mode){
 selection=mode;
 for(const id of ['charts','rooms'])$(id).setAttribute('aria-pressed',String(id===mode));
 const specs=[...new Set((mode==='rooms'?rooms:charts).map(x=>x.specialty))].sort();
 fill('specialty',[{name:'All specialties',id:''},...specs.map(id=>({id}))]);list();
}
function list(){
 const q=$('query').value.trim().toLowerCase(),spec=$('specialty').value;
 results=(selection==='rooms'?rooms:charts).filter(c=>(!spec||spec===c.specialty)&&
   [c.name,c.specialty,c.id,c.approach,c.summary].join(' ').toLowerCase().includes(q));
 page=0;cards();
}
function cards(){
 const size=9,pages=Math.ceil(results.length/size),host=$('results');
 host.replaceChildren();
 put('matches',results.length?results.length+' matches · '+(selection==='charts'?'Practice timing and instrument selection in 2D.':'Use WebGL 2 for the 3D training rooms.'):'No matching procedure. Clear the search or choose another specialty.');
 for(const c of results.slice(page*size,(page+1)*size)){
  const a=add(host,'a','');a.href=selection==='rooms'?'./surgery-3d.html?procedure='+c.id+'&seed='+seed():'#chart/'+c.id;
  add(a,'i',selection==='rooms'?'↗':'→');add(a,'span',label(c.specialty),'over');
  add(a,'span',c.name);add(a,'small',selection==='rooms'?(c.steps?c.steps+' checkpoints':'Cranial variant')+' · 3D room':c.steps.length+' steps · '+label(c.approach));
 }
 $('prev').disabled=!page;$('next').disabled=page>=pages-1;put('page',pages?(page+1)+' of '+pages:'0 matches');
}
for(const k of ['rooms','charts'])on(k,()=>choose(k));
$('query').oninput=list;$('specialty').onchange=list;$('seed').onchange=()=>{$('seed').value=seed();cards()};
for(const [id,n]of [['prev',-1],['next',1]])on(id,()=>{page+=n;cards();$('results').firstChild?.focus();$('libraryHeading').scrollIntoView({block:'start'});});
choose('rooms');

const alphabet=[...cases].sort((a,b)=>a.name.localeCompare(b.name));
fill('pCase',alphabet);fill('type',types.map(id=>({id})));fill('state',TP_STATES.map(id=>({id})));
fill('framing',TP_FRAMINGS.map(id=>({id})));fill('variant',Array.from({length:10},(_,i)=>({id:String(i),name:'Version '+(i+1)})));
const track=$('playback');
let point,trackRequest=0;
const recorded=[...new Set(clips.map(c=>c.proc))];
fill('voiceCase',alphabet.filter(c=>recorded.includes(c.id)));
function clipText(){
 ++trackRequest;silence();track.removeAttribute('src');track.load();
 const c=clips[+$('clip').value];put('words',c.text.startsWith('rendered:')?'Introduction to the guided craniotomy room.':c.text);
}
function recordingList(){
 const subset=clips.filter(c=>c.proc===$('voiceCase').value);
 fill('clip',subset.map(c=>({id:String(clips.indexOf(c)),name:label(c.kind)+(c.step?' · '+label(c.step):'')})));
 clipText();
}
$('voiceCase').onchange=recordingList;$('clip').onchange=clipText;recordingList();
on('playClip',async()=>{
 silence();const id=++trackRequest,token=playing,c=clips[+$('clip').value];
 try{
  const pack=await voicePacks[c.pack-1]();
  if(id!==trackRequest||token!==playing)return;
  track.src=pack.default[c.file];await track.play();
 }catch{if(id===trackRequest){note('Recording unavailable. Trying your device voice.');say($('words').textContent);}}
});
track.onplay=()=>{globalThis.speechSynthesis?.cancel();$('howardPlayer').pause()};
function stepList(){
 const c=cases.find(c=>c.id===$('pCase').value);fill('pStep',c.steps);
}
function showPoint(n){
 refreshHoward(n);
 const p=point=pointByNumber(n);$('serial').value=n;$('pCase').value=p.procedure;stepList();$('pStep').value=p.step;
 const j=Math.floor((n-1)/804);$('state').value=TP_STATES[j%4];$('framing').value=TP_FRAMINGS[Math.floor(j/4)%4];
 $('type').value=types[Math.floor(j/16)%8];$('variant').value=String(Math.floor(j/128));
 put('pointId',p.id+' · '+p.domain);put('pointTitle',$('pStep').selectedOptions[0].text);put('pointText',p.point);
 $('pointPlay').href=p.procedure==='craniotomy'?'./surgery-focus.html':'#chart/'+p.procedure;
 $('earlier').disabled=n===1;$('later').disabled=n===count;
 if(recorded.includes(p.procedure)){$('voiceCase').value=p.procedure;recordingList()}
}
function move(n){silence();showPoint(n);try{history.replaceState(null,'','#points/'+n)}catch{}}
function adapt(){
 const args=['pCase','pStep','type','state','framing'].map(k=>$(k).value);
 let n=pointNumber(...args,+$('variant').value);
 if(!n){note('This combination ends before version 10. Showing the first version.');n=pointNumber(...args)}
 move(n);
}
$('jump').onsubmit=e=>{e.preventDefault();move(+$('serial').value)};
$('pCase').onchange=()=>{stepList();adapt()};
for(const k of ['pStep','type','state','framing','variant'])$(k).onchange=adapt;
on('earlier',()=>move(+$('serial').value-1));on('later',()=>move(+$('serial').value+1));
on('random',()=>move(1+Math.floor(Math.random()*count)));
const collection=createCollection(starter,starterAudio);
const howard=$('howardPlayer');
let objectURL=null,recordingId=0,selectedAudio=0;
howard.onplay=()=>{track.pause();globalThis.speechSynthesis?.cancel()};
function updateTotal(){
 const total=collection.count();
 put('voiceCount',total.toLocaleString('en-US'));
 put('voiceBreakdown',ORIGINAL+' original clips and '+(total-ORIGINAL).toLocaleString('en-US')+' Howard recordings available in this browser.');
}
function clearPlayer(){
  howard.pause();howard.removeAttribute('src');howard.load();
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}
  $('howardSound').hidden=true;
}
function refreshHoward(n){
 selectedAudio=n;recordingId++;clearPlayer();
 const available=collection.has(n);
 put('audioSource',available?'Recorded by the Blueback voice engine · Instructor Howard':'Device voice · No recording loaded for this point.');
 put('speakPoint',available?'Play Howard':'Read aloud');
}
collection.ready.then(()=>{
 updateTotal();
 if(selectedAudio&&!howard.currentSrc)refreshHoward(selectedAudio);
});
on('nextVoice',()=>move(collection.next(selectedAudio)));
on('speakPoint',async()=>{
 const n=selectedAudio;
 if(!collection.has(n)){say(point.narration);return}
 silence();
 const session=playing,ticket=++recordingId;
 try{
  const item=await collection.get(n);
  if(ticket!==recordingId||session!==playing)return;
  const src=await item.source();
  if(ticket!==recordingId||session!==playing){if(src.startsWith('blob:'))URL.revokeObjectURL(src);return}
  clearPlayer();
  if(src.startsWith('blob:'))objectURL=src;
  howard.src=src;
  put('spokenText',item.text);
  $('howardSound').hidden=false;await howard.play();
 }catch(e){
  if(ticket!==recordingId||session!==playing)return;
  if(e.name==='NotAllowedError'){note('Press play on the audio controls.');return}
  clearPlayer();note('Recording unavailable. Using device speech for this point.');say(point.narration);
 }
});
on('importVoice',()=>$('voiceImports').click());
$('voiceImports').onchange=async()=>{
 const files=[...$('voiceImports').files];
 $('voiceImports').value='';if(!files.length)return;
 $('importVoice').disabled=true;
 let added=0,reused=0,temporary=0;
 try{
  const decoder=new OfflineAudioContext(1,1,24000);
  for(const [i,file] of files.entries()){
   put('voiceNotice','Checking pack '+(i+1)+' of '+files.length+'…');
   const result=await collection.add(file,async raw=>{
    const decoded=await decoder.decodeAudioData(raw);
    if(decoded.numberOfChannels!==1||!decoded.getChannelData(0).some(x=>Math.abs(x)>.01))throw Error('Missing or silent audio.');
    return decoded.duration;
   });
   if(result==='duplicate')reused++;else added++;
   if(result==='temporary')temporary++;
   updateTotal();
  }
  put('voiceNotice','Added '+added+' packs. Already available '+reused+'. '+(temporary?'Storage unavailable. Reload the ZIP next session.':''));
 }catch(e){put('voiceNotice','Stopped after adding '+added+' packs. '+e.message)}
 finally{
  $('importVoice').disabled=false;
  if(selectedAudio&&howard.paused)refreshHoward(selectedAudio);
 }
};


let sim,active=false,assisted=false,logged=false,request=0,last=0,acc=0,runSeed=1989,began=false,frozen=false;
const canvas=$('field'),ctx=canvas.getContext('2d');
const key='blueback_chart_history_v1';let memory=[];
try{const h=JSON.parse(localStorage.getItem(key));if(Array.isArray(h))memory=h.filter(x=>x&&charts.some(c=>c.id===x.id)).slice(0,50)}catch{}
function showHistory(){
 const host=$('history');host.replaceChildren();
 if(!memory.length)add(host,'p','Complete a chart drill to see it here.');
 for(const r of memory){
  const row=add(host,'p',''),c=charts.find(c=>c.id===r.id);
  add(row,'a',c.name).href='#chart/'+c.id;
  add(row,'small',' · '+new Date(r.at).toLocaleString()+' · '+(r.done?'Complete':'Incomplete')+' · '+(r.assisted?'Assisted':'Independent')+' · '+r.score+'% · Seed '+r.seed);
 }
}
function release(){if(sim)sim.cmd.engage=false}
function setActive(on){
 release();cancelAnimationFrame(request);active=on&&!sim.done&&!frozen;
 if(active){began=true;last=performance.now();request=requestAnimationFrame(tick)}
 put('run',active?'Pause':began?'Resume':'Begin drill');
 $('run').disabled=sim.done||frozen;$('inject').disabled=!active||!!sim.crisis;
}
function level(){
 const t=tools[sim.tool];$('amount').max=t.max;$('amount').value=sim.cmd.level;
 put('level',Number(sim.cmd.level.toFixed(2))+' '+t.unit);
}
function step(){
 const c=sim.case,s=sim.step;
 put('stepNumber','Step '+(sim.stepIndex+1)+' / '+c.steps.length+' · Seed '+runSeed);
 put('stepName',s.name);put('goal',s.goal);
 put('band','Target · '+tools[s.tool].name+' · '+s.forceBand.join('–')+' '+tools[s.tool].unit);
 $('tool').value=sim.tool;level();put('advice','');
 for(const [i,li] of [...$('sequence').children].entries())li.setAttribute('aria-current',i===sim.stepIndex?'step':'false');
}
function begin(c){
 if(sim)setActive(false);
 if($('review').open)$('review').close();
 runSeed=seed();sim=new ProcedureSim(c,runSeed);active=began=frozen=logged=assisted=false;acc=0;
 put('chartTitle',c.name);put('alert','Select Begin drill when ready. The clock pauses when the window loses focus.');
 fill('tool',[...new Set([...c.instruments,...c.steps.map(s=>s.tool),'suction','cautery'])].map(id=>({id,name:tools[id].name})));
 $('sequence').replaceChildren();for(const s of c.steps)add($('sequence'),'li',s.name+' · '+tools[s.tool].name);
 put('zones','Hazards · '+c.hazards.map(h=>h.label).join(', '));
 sim.on=e=>put('alert',e.text);
 step();setActive(false);draw();
}
function circle(x,y,r,color,stroke,pattern=false){
 ctx.beginPath();ctx.ellipse(x*8,y*5.3,r*8,r*5.3,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();
 if(pattern){ctx.save();ctx.clip();ctx.strokeStyle='#ffa48b66';ctx.beginPath();for(let i=-530;i<800;i+=13){ctx.moveTo(i,0);ctx.lineTo(i+530,530)}ctx.stroke();ctx.restore()}
}
function draw(){
 const {patient:p,step:s,pos,crisis:cr}=sim;
 put('hr',Math.round(p.hr)+' bpm');put('map',Math.round(p.map));put('oxygen',Math.round(p.spo2)+'%');put('loss',Math.round(p.loss)+' mL');put('time',Math.floor(sim.time)+' s');
 $('progress').value=clamp(sim.work[sim.stepIndex]/s.work,0,1);
 $('inject').disabled=!active||!!cr;$('respond').hidden=cr?.kind!=='airway';$('respond').disabled=!active;
 ctx.clearRect(0,0,800,530);ctx.fillStyle='rgba(136,39,36,'+sim.fieldBlood*.48+')';ctx.fillRect(0,0,800,530);
 ctx.strokeStyle='#245061';ctx.lineWidth=1;
 ctx.beginPath();for(let i=0;i<=20;i++){ctx.moveTo(i*40,0);ctx.lineTo(i*40,530);ctx.moveTo(0,26.5*i);ctx.lineTo(800,26.5*i)}ctx.stroke();
 const zone=cr&&cr.kind!=='airway'?{x:cr.x,y:cr.y,r:13}:s.zone;
 circle(zone.x,zone.y,zone.r,'#43f2c323','#63edbc');
 ctx.fillStyle='#bbffed';ctx.font='600 19px system-ui';ctx.textAlign='center';ctx.fillText(cr&&cr.kind!=='airway'?'Event':'Target',zone.x*8,zone.y*5.3+6);
 for(const h of sim.case.hazards){
  circle(h.x,h.y,h.r,'#bb493132','#ffa68a',true);ctx.font='600 16px system-ui';ctx.fillStyle='#ffc5ac';ctx.fillText(h.label,clamp(h.x*8,121,678),clamp((h.y+h.r)*5.3+20,20,518),235);
 }
 circle(pos.x,pos.y,1.7,sim.cmd.engage?'#ffcf79':'white','#1e4356');circle(pos.x,pos.y,3,'transparent','#fffb');
 const str='Tip '+Math.round(pos.x)+', '+Math.round(pos.y)+' · Target '+Math.round(zone.x)+', '+Math.round(zone.y);
 if($('position').textContent!==str)put('position',str);
 if(cr)put('alert',cr.label+' · '+Math.ceil(cr.tLeft)+' s · '+(cr.kind==='airway'?'Use the simulated airway response control.':'Select suction and hold inside the event target.'));
}
function tick(now){
 if(!active)return;
 acc+=clamp((now-last)/1000,0,.25);last=now;
 const before=sim.stepIndex;
 while(acc>=1/60&&!sim.done){sim.step_(1/60);acc-=1/60}
 if(before!==sim.stepIndex){release();step()}
 draw();
 if(sim.done)report();else request=requestAnimationFrame(tick);
}
function aim(e){
 const r=canvas.getBoundingClientRect();sim.cmd.x=clamp((e.clientX-r.left)/r.width*100,0,100);sim.cmd.y=clamp((e.clientY-r.top)/r.height*100,0,100);
}
canvas.onpointermove=e=>{if(active&&e.isPrimary)aim(e)};
canvas.onpointerdown=e=>{if(active&&e.isPrimary&&e.button===0){aim(e);canvas.setPointerCapture(e.pointerId);sim.cmd.engage=true}};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=canvas.onblur=release;
canvas.onkeydown=e=>{
 if(!active)return;
 const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(v){e.preventDefault();const k=e.shiftKey?5:1;sim.cmd.x=clamp(sim.cmd.x+v[0]*k,0,100);sim.cmd.y=clamp(sim.cmd.y+v[1]*k,0,100)}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)sim.cmd.engage=true}
};
canvas.onkeyup=release;
addEventListener('blur',()=>{if(active)setActive(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)setActive(false)});
$('amount').oninput=()=>{sim.cmd.level=+$('amount').value;level()};
$('tool').onchange=()=>{release();sim.pick($('tool').value);level()};
on('run',()=>{setActive(!active);put('alert',active?'Running · Hold only after positioning the tip.':'Paused');if(active)canvas.focus({preventScroll:true})});
on('reset',()=>begin(sim.case));
on('inject',()=>{if(active){sim.injectCrisis(sim.case.crises[0].kind);draw()}});
on('respond',()=>{if(active&&sim.crisis?.kind==='airway')sim.patient.setDepth(.9)});
on('coach',()=>say(sim.step.name+'. '+sim.step.goal+'. '+$('band').textContent));
on('hint',()=>{
 assisted=true;
 const p=composePoint(sim.case,sim.step,{type:'hazard',state:'stable',framing:'teach',variant:0});
 put('advice','Assisted practice · '+p.point);say(p.narration);
});
function report(){
 setActive(false);
 const r=sim.score(),score=Math.round(r.pct),host=$('report');host.replaceChildren();
 add(host,'p',(sim.done?'Completed':'Incomplete')+' · '+score+'% · '+(assisted?'Assisted':'Independent')+' · '+sim.time.toFixed(1)+' s');
 for(const [name,value,why]of r.rows){
  const p=add(host,'p','');add(p,'strong',name+' · '+value.toFixed(1)+' / 5');add(p,'br','');add(p,'span',why,'muted');
 }
 add(host,'p','Practice only. The first five domains contribute to the score. Bleeding control is reported separately.');
 if(!logged&&(sim.done||sim.m.contact>0)){
  logged=frozen=true;
  const record={id:sim.case.id,at:Date.now(),done:sim.done,score,assisted,seed:runSeed};
  memory=[record,...memory].slice(0,50);
  try{localStorage.setItem(key,JSON.stringify(memory))}catch{note('Browser storage unavailable. History is temporary.')}
  recordSkillEvent('or',{id:'chart_'+sim.case.id,score,assisted,firstTryQualified:!assisted&&sim.done&&score>=80&&!sim.m.nofly&&!sim.m.crisisMiss,feedback:sim.case.name,meta:{track:'procedure_charts',seed:runSeed}});
 }
 if(frozen){$('run').disabled=true;put('run','Ended');put('alert','Drill ended. Choose Restart drill to repeat it.')}
 $('review').showModal();
}
on('finish',report);on('dismiss',()=>$('review').close());on('retry',()=>begin(sim.case));
on('save',()=>{
 const meta={schema:'blueback.or.chart.v1',hz:60,session:{procedure:sim.case.id,seed:runSeed,assisted,track:'procedure_charts',done:sim.done},metrics:sim.score(),events:sim.events,tools:Object.keys(tools),fields:['t','x_percent','y_percent','depth_mm','input','shear','speed','tool','step','engaged','hr','map','loss_mL','mode']};
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([sim.rec.ndjson(meta)],{type:'application/x-ndjson'}));a.download=sim.case.id+'-'+runSeed+'.ndjson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
});
function route(){
 silence();if(active)setActive(false);
 const [dest,id]=location.hash.slice(1).split('/');
 const views=['catalogue','points','reviews','labs','chart'];
 const view=views.includes(dest)?dest:'catalogue';
 for(const v of views)$(v).hidden=v!==view;
 for(const a of document.querySelectorAll('nav a')){
  if(a.hash==='#'+(view==='chart'?'catalogue':view))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 if(view==='chart'){const c=charts.find(c=>c.id===id)||charts[0];if(!sim||sim.case.id!==c.id)begin(c);}
 if(view==='reviews')showHistory();
 if(view==='points')showPoint(Number.isInteger(+id)&&+id>0&&+id<=count?+id:1);
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);route();
