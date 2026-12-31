import {guide} from './guide.js';
import {COURSES,TRACKS} from './expanded-catalog.js';
import {TESTS,formCount,BANK_VERSION} from './question-bank.js';
import {Howard,historyFor,saveAssessment} from './howard.js';

const $=id=>document.getElementById(id);
function row(parent,text,tag='p'){const n=document.createElement(tag);n.textContent=text;$(parent).append(n);return n;}
const howard=new Howard(COURSES,TESTS);
const {courses,questions,issues,choices}=howard.audit;
const chosen=COURSES.find(c=>c.id===new URLSearchParams(location.search).get('course'))||COURSES.find(c=>c.id==='MED-140');
let run=null, selection=null, question=null, mode='home', speaking=false, serial=0;
function stop(){serial++;globalThis.speechSynthesis?.cancel();}
function play(){
  stop();const token=serial;$('voiceStatus').textContent='';
  const fallback=()=>{$('voiceStatus').textContent='Speech is unavailable. Read the text above.';};
  if(!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance){fallback();return;}
  const sentences=$('voice').textContent.replace(/\b(EKG|AV|PR|CPR|QRS)\b/g,s=>s.split('').join(' ')).split(/(?<=[.!?])\s+/);
  function next(){
    if(serial!==token||document.hidden||!sentences.length)return;
    const part=new SpeechSynthesisUtterance(sentences.shift());
    part.lang='en-US';part.onend=next;part.onerror=()=>{if(token===serial)fallback();};
    const local=speechSynthesis.getVoices().find(v=>v.localService && /^en/.test(v.lang));if(local)part.voice=local;
    speechSynthesis.speak(part);
  }
  next();
}
function say(t){stop();$('voice').textContent=t;if(speaking)play();}
$('aloud').onclick=()=>{speaking=!speaking;$('aloud').setAttribute('aria-pressed',String(speaking));$('aloud').textContent=speaking?'Narrator on':'Narrator off';if(speaking)play();else stop();};
$('stop').onclick=stop;$('repeat').onclick=play;addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
$('intro').textContent=courses+' courses · '+(TRACKS.length-1)+' tracks + extra credit · '+questions.toLocaleString('en-US')+' practice questions';
$('audit').textContent=questions.toLocaleString('en-US')+' questions and '+choices.toLocaleString('en-US')+' answer choices checked for structure, key range, source labels and explanations. The bank includes 154 original items and 9,846 generated items across 1,000 test forms. '+issues.length+' issues. A subject instructor still needs to verify the content.';
for(const c of COURSES)row('checks',c.id+' · '+c.title+' · '+(TESTS[c.id]?.length||0)+' items · '+(issues.some(x=>x.id===c.id)?'Review needed':'Checks passed'));
for(const t of TRACKS)$('track').add(new Option(t.name,t.id,false,t.id===chosen.track));
function screen(which){
  mode=which;$('ask').hidden=which==='exam';for(const id of ['home','exam','done'])$(id).hidden=id!==which;
  $('download').disabled=which==='exam';$('history').hidden=which==='exam';
}
function history(){
  const all=historyFor(), classes=all.filter(a=>!a.lab), full=classes.filter(a=>!a.targeted&&!a.assisted&&!a.review?.length);
  $('independent').textContent=full.length;$('passed').textContent=new Set(full.filter(a=>a.qualified).map(a=>a.id)).size;
  $('assisted').textContent=classes.filter(a=>a.assisted||a.targeted).length;
  $('flagged').textContent=all.filter(a=>a.review?.length||a.needsReview).length;
  $('history').replaceChildren();
  for(const a of all.slice(-4).reverse())row('history',(a.lab?a.lab.toUpperCase()+' · ':'')+a.id+' · '+(a.score==null?'Pending':a.score+'%')+' · '+a.status);
  $('download').disabled=!all.length||mode==='exam';
}
const prior=()=>historyFor().filter(a=>!a.lab&&a.id===$('course').value&&a.form===+$('form').value);
const focus=()=>prior().findLast(a=>!a.targeted)?.focus||[];
function display(){
  screen('home');history();
  const id=$('course').value,c=howard.catalog.get(id),bank=TESTS[id],past=prior(),n=bank?.filter(q=>q.form===+$('form').value).length||0;
  const review=issues.some(i=>i.id===id), missed=focus().length;
  $('start').disabled=review;$('target').hidden=!missed||review;
  $('code').textContent=id+' · '+n+' questions from '+bank.length;$('title').textContent=c.title;
  $('description').textContent=review?'Instructor review required.':'Answer at least '+Math.ceil(.8*n)+' of '+n+' correctly without revealing an answer to reach 80%.';
  $('prior').textContent=past.length?'Last attempt · '+past.at(-1).score+'% · '+past.at(-1).status:'No attempts on this device yet.';
  say('I’m Howard. Let’s work through '+c.title+'. '+(missed?'Your last full test left '+missed+' items to revisit.':'Choose an answer and tell me how sure you are. I’ll explain the result and help you choose what to practice next.')+' Showing an answer makes the whole attempt guided practice.');
}
function forms(){
  const id=$('course').value, rec=historyFor().filter(a=>a.id===id&&!a.targeted&&!a.assisted&&!a.review?.length);
  $('form').replaceChildren();
  const FORMS=formCount(id);const nums=Array.from({length:FORMS},(_,n)=>n+1);
  const next=nums.find(n=>!rec.some(a=>a.form===n))||1;
  for(const n of nums){
    const last=rec.findLast(a=>a.form===n);
    $('form').add(new Option('Form '+n+' of '+FORMS+(last?' · '+last.score+'%':''),n,false,n===next));
  }
  display();
}
function fill(){ $('course').replaceChildren();for(const c of COURSES.filter(c=>c.track===$('track').value))$('course').add(new Option(c.title,c.id,false,c.id===chosen.id)); forms(); }
$('track').onchange=fill;$('course').onchange=forms;$('form').onchange=display;
function start(targeted){run=howard.start($('course').value,focus(),targeted,+$('form').value);screen('exam');ask();}
function ask(){
  question=run.item;selection=null;const {number,total,prompt,choices}=question;
  $('progress').textContent=$('course').value+' · '+number+' of '+total;
  const bar=document.querySelector('progress');bar.max=total;bar.value=number-1;
  $('question').textContent=prompt;$('options').replaceChildren();
  $('after').hidden=true;$('commit').hidden=false;$('cause').value='';
  $('flag').disabled=false;$('flag').textContent='Flag for review';
  $('sure').disabled=$('unsure').disabled=true;
  for(const [n,option] of choices.entries()){
    const b=row('options',String.fromCharCode(65+n)+'   ·   '+option.text,'button');b.setAttribute('aria-pressed','false');
    b.dataset.value=option.value;b.onclick=()=>{selection=option.value;
      for(const el of $('options').children)el.setAttribute('aria-pressed',String(el===b));
      $('sure').disabled=$('unsure').disabled=false;};
  }
  $('question').focus();say('Question '+number+' of '+total+'. '+prompt+' '+choices.map((c,i)=>'Choice '+(i+1)+'. '+c.text+'.').join(' '));
}
function submit(confidence){
  const a=confidence?run.answer(selection,confidence):run.showAnswer();if(!a)return;
  $('after').hidden=false;$('commit').hidden=true;$('causeBox').hidden=a.correct||a.assisted;
  for(const b of $('options').children){
    b.disabled=true;
    if(TESTS[$('course').value][a.item].choices[+b.dataset.value]===a.answer){b.classList.add('correct');b.textContent+='  ✓';}
    else if(+b.dataset.value===a.choice){b.classList.add('wrong');b.textContent+='  ✕';}
  }
  document.querySelector('progress').value=question.number;
  $('verdict').textContent=a.correct?'Correct':a.assisted?'Answer shown · Guided practice':'Review this answer';
  $('why').textContent=a.answer+'. '+a.why;$('source').textContent='Reference · '+a.source+' · '+a.origin+' · '+a.id;
  $('next').textContent=question.number===question.total?'See my assessment →':'Continue →';
  $('verdict').focus();say($('verdict').textContent+'. '+$('why').textContent+(a.confidence==='sure'&&!a.correct?' You felt confident about this one. I’ll bring it back for review.':''));
}
$('flag').onclick=()=>{run.flag();$('flag').textContent='Flagged locally';$('flag').disabled=true;say('I’ve marked this assessment for instructor review. You can save the report after the test.');};
$('start').onclick=()=>start(false);$('target').onclick=$('redo').onclick=()=>start(true);
$('sure').onclick=()=>submit('sure');$('unsure').onclick=()=>submit('unsure');$('answer').onclick=()=>submit(null);
$('next').onclick=()=>{
  run.reason($('cause').value);
  if(!run.next())return;
  if(run.item){ask();return;}
  const r=run.finish();if(!r)return;
  const saved=saveAssessment(r);screen('done');history();
  $('saved').textContent=saved?'Saved locally.':'Storage unavailable. Save the report before leaving.';
  $('label').textContent=r.id+' · '+r.status;$('result').textContent=r.right+' of '+r.count+' correct · '+r.score+'%';
  $('coaching').textContent=r.next;$('corrections').replaceChildren();
  for(const a of r.answers){
    const el=row('corrections','','details'),s=document.createElement('summary'),p=document.createElement('p');
    s.textContent=(a.disputed?'Flagged':a.assisted?'Revealed':a.correct?'Correct':'Missed')+' · '+a.prompt;
    p.textContent=a.answer+'. '+a.why+' ('+a.source+')';el.append(s,p);
  }
  $('redo').hidden=!focus().length;$('result').focus();say($('result').textContent+'. '+r.status+'. '+r.next);
};
$('leave').onclick=()=>{if(confirm('End this attempt without a score?')){run=null;display();}};
$('again').onclick=()=>{forms();$('start').focus();};
$('download').onclick=()=>{
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({bank:BANK_VERSION,practiceOnly:true,assessments:historyFor()},null,2)],{type:'application/json'}));
  link.download='Howard-review.json';link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
};
if(document.documentElement.hasAttribute('data-suite')){
  $('labs').hidden=false;
  for(const [label,path] of [['EKG monitor','ekg.html#monitor'],['3D anatomy','anatomy.html'],['Operating Room','operating-room.html']])row('labs',label+'','a').href='./'+path;
}
fill();

function askHoward(message){
  if(mode==='exam')return;
  const id=$('course').value;say(guide(id,message,historyFor().filter(a=>a.id===id),COURSES));
}
$('ask').onsubmit=e=>{e.preventDefault();askHoward($('request').value);};
$('plan').onclick=()=>askHoward('What should I study next?');
