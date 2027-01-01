import {courses,sources,reviewed,grade} from './courses.mjs';
const $ = id => document.getElementById(id);
const node=(tag,txt)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el};
const add=(parent,tag,txt)=>{const el=node(tag,txt);parent.append(el);return el};
const refLink=(key,parent)=>{const [label,url]=sources[key];const a=add(add(parent,'li'),'a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer'};
let active=null,week=0,checked={};
const voiceEnabled='speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const stop=()=>{if(voiceEnabled)window.speechSynthesis.cancel();$('audio-status').textContent=voiceEnabled?'Instructor-style script read by your device’s synthetic voice.':'Audio narration is unavailable on this device. Read the complete transcript below.'};
const btn=(parent,label,fn)=>{const b=add(parent,'button',label);b.type='button';b.addEventListener('click',fn);return b};
function choose(course){stop();active=course;week=0;$('classroom').hidden=false;$('course-code').textContent=course.id;$('class-title').textContent=course.title;$('class-audience').textContent=course.audience;$('project').textContent=course.project;
 $('questions').replaceChildren();$('results').replaceChildren();
 course.quiz.forEach((item,i)=>{const f=add($('questions'),'fieldset');add(f,'legend',`${i+1}. ${item.prompt}`);item.choices.forEach((choice,j)=>{const label=add(f,'label');const r=add(label,'input');r.type='radio';r.name='q'+i;r.value=j;r.required=true;label.append(document.createTextNode(' '+choice))})});
 showWeek(0,false);$('class-title').focus();$('classroom').scrollIntoView({block:'start'});
}
function showWeek(i,focus=true){stop();week=i;const l=active.lessons[i];$('week-number').textContent=`Week ${i+1} of 9`;$('week-title').textContent=l.title;$('lecture').textContent=l.lecture;$('assignment').textContent=l.assignment;$('refs').replaceChildren();l.refs.forEach(ref=>refLink(ref,$('refs')));$('weeks').replaceChildren();const set=checked[active.id]||new Set();active.lessons.forEach((x,j)=>{const b=btn($('weeks'),`${set.has(j)?'✓ ':''}${j+1}. ${x.title}`,()=>showWeek(j));if(j===i)b.setAttribute('aria-current','true')});
 $('done').checked=set.has(i);$('progress').textContent=`${set.size} of 9 assignments reviewed this session`;$('previous').disabled=i===0;$('next').disabled=i===8;if(focus)$('week-title').focus();
}
$('done').addEventListener('change',()=>{const set=checked[active.id]||(checked[active.id]=new Set());if($('done').checked)set.add(week);else set.delete(week);showWeek(week,false)});
$('previous').addEventListener('click',()=>showWeek(week-1));$('next').addEventListener('click',()=>showWeek(week+1));
$('listen').disabled=!voiceEnabled;$('stop').disabled=!voiceEnabled;
$('listen').addEventListener('click',()=>{stop();if(!active||!voiceEnabled)return;const l=active.lessons[week];const u=new SpeechSynthesisUtterance(`Week ${week+1}. ${l.title}. ${l.lecture} Applied assignment. ${l.assignment}`);u.lang='en-US';u.rate=Number($('rate').value);const voices=speechSynthesis.getVoices();const preferred=voices.find(v=>v.lang==='en-US'&&v.localService)||voices.find(v=>v.lang==='en-US');if(preferred)u.voice=preferred;u.onstart=()=>{$('audio-status').textContent='Lecture narration playing.'};u.onend=()=>{$('audio-status').textContent='Lecture narration finished.'};u.onerror=()=>{$('audio-status').textContent='Narration interrupted; the transcript is available.'};speechSynthesis.speak(u)});
$('stop').addEventListener('click',stop);window.addEventListener('pagehide',stop);
$('quiz').addEventListener('submit',e=>{e.preventDefault();const form=new FormData(e.currentTarget),answers=active.quiz.map((_,i)=>Number(form.get('q'+i)));if(active.quiz.some((_,i)=>form.get('q'+i)===null))return;const score=grade(active,answers);const result=$('results');result.replaceChildren();add(result,'h4',`${score.correct}/5 · ${score.percent}% · ${score.passed?'Practice mastery reached':'Review and retry'}`);active.quiz.forEach((q,i)=>add(result,'p',`${i+1}. ${q.answer===answers[i]?'Correct':'Review: '+q.choices[q.answer]+'.'} ${q.why}`))});
for(const c of courses){const item=add($('catalog'),'article');add(item,'p',c.id);add(item,'h3',c.title);add(item,'p',c.audience);add(item,'p','9 lessons · applied capstone · narrated practice');btn(item,'Open course',()=>choose(c)).className='primary'}
Object.keys(sources).forEach(k=>refLink(k,$('resources')));$('date').textContent='Resource review: '+reviewed+'.';stop();
