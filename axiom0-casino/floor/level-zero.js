// Level Zero uses Heartland-stack's shared Kansas City 3D story engine.
import { run } from './story-engine.js';
import { W, g, keys, snd } from './story-kit.js';
import { BOOK } from './level-zero-book.js';
import { LESSONS, SOURCES } from './level-zero-lessons.js';
import { HOWARD, PROFILE_KEY, RECORD_KEY, normalizeProfile, normalizeRecord, freshRecord, answer, victory, complete, stats } from './level-zero-core.js';
import { bindBuilder, createShowcase, readProfile, fight } from './level-zero-ui.js';
const $ = id => document.getElementById(id);
const load=(key)=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
const store=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* private browsing */}};
let profile=normalizeProfile(load(PROFILE_KEY)), record=normalizeRecord(load(RECORD_KEY)), difficulty=load('level-zero.difficulty.v2')==='assist'?'assist':'standard';
const showcase=createShowcase();
function refresh(){
  const s=stats(record);$('lz-hud-hero').textContent=profile.name;$('lz-hud-progress').textContent=s.completed+'/9 ranks · '+s.mastered+'/18 mastered';$('lz-record').textContent=s.completed+' of 9 ranks · '+s.mastered+' of 18 questions mastered · '+s.first+' first-try correct';$('lz-combat-record').textContent=s.defeated+' of 9 constructs defeated';
  const list=$('lz-rank-list');list.replaceChildren(...LESSONS.map(l=>{const li=document.createElement('li');li.textContent=l.level+'. '+l.degree+(record.completed.includes(l.level)?' — mastered':'');return li;}));
}
function save(){store(RECORD_KEY,record);refresh();}
$('lz-difficulty').value=difficulty;
bindBuilder(showcase,profile);refresh();
$('lz-sources').replaceChildren(...SOURCES.map(s=>{const li=document.createElement('li'),a=document.createElement('a');a.textContent=s.name;a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);return li;}));
// Capture listeners run before the engine starts so that the selected character is in every chapter.
$('enter').addEventListener('click',()=>{profile=readProfile();difficulty=$('lz-difficulty').value==='assist'?'assist':'standard';record=freshRecord();store(PROFILE_KEY,profile);store('level-zero.difficulty.v2',difficulty);save();showcase.pause();},true);
$('resume').addEventListener('click',()=>{profile=normalizeProfile(load(PROFILE_KEY));record=normalizeRecord(load(RECORD_KEY));difficulty=load('level-zero.difficulty.v2')==='assist'?'assist':'standard';refresh();showcase.pause();},true);
const heroSpeaker=()=>profile.mode==='howard'?'HOWARD RICE':profile.name.toUpperCase();
async function handleBeat(b,c,api){
  const l=LESSONS[c.level-1];if(!l)return false;
  switch(b.k){
    case 'lesson':
      $('lz-degree').textContent=l.degree+' · '+l.class;
      await api.line('HISTORICAL ARCHIVE','Degree '+l.level+': '+l.degree+'. '+l.history);
      await api.line('HOWARD RICE (VOICE)',l.fiction);return true;
    case 'hero':
      if(profile.mode==='custom')await api.line('HOWARD RICE (VOICE)',profile.name+', you fight beside me. Let the evidence and the oath guide you.');
      await api.line(heroSpeaker(),b.text);return true;
    case 'combat':{
      if(record.victories.includes(c.level)){await api.line('NARRATOR','Your earlier victory is recorded. The oath seal is already secure.');return true;}
      await api.line('NARRATOR',l.opponent+' blocks the fictional oath seal. Defeat it through the light of truth. Strike, guard, or focus according to its stance.');
      const was=W.held;W.held=true;keys.clear();document.exitPointerLock?.();
      try{await fight({level:c.level,opponent:l.opponent,profile,difficulty,showcase});victory(record,c.level);save();}finally{W.held=was;keys.clear();}
      return true;}
    case 'quiz':
      for(const q of l.questions){
        if(record.answers[q.id]?.mastered)continue;
        await api.line('HISTORICAL ARCHIVE',q.prompt);
        do{const choice=await api.ask('KNOWLEDGE CHECK',q.prompt,q.options);const correct=choice===q.correct;answer(record,q.id,correct);save();await api.line('HISTORICAL ARCHIVE',(correct?'Correct. ':'Not quite. ')+q.feedback+(correct?'':' Try again.'));}while(!record.answers[q.id]?.mastered);
      }
      return true;
    case 'rank':
      complete(record,c.level);save();await api.line('NARRATOR','Degree '+c.level+': '+l.degree+' — mastery recorded. Remember: these are historical educational milestones, not membership in any real society.');
      if(c.level===9){const s=stats(record);BOOK.about.tagline='Oath completed: '+s.completed+'/9 degrees, '+s.mastered+'/18 knowledge checks, '+s.first+'/18 first-try correct. Protect the Hood. Reveal the Truth. Keep the Oath.';}
      return true;
    default:return false;
  }
}
// New save namespace preserves earlier reserve prototype saves without mixing its unchecked chapters into mastery.
run({ id:'level-zero-v2', book:BOOK, home:[39.0771,-94.5525], handleBeat });
