import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun} from '../public/the-don/game-core.js';
import {createCharacterSession,openingLine,nextCharacterLine,observeCharacter} from '../public/the-don/character-runtime.js';

const game=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const ADVISORY='Stay near your partner. Use your protective field.';
// Execute the actual game's caption handlers and animation-loop decision, with
// a controlled frame clock, simulated state/events and DOM/media/renderer doubles.
// This is not a browser or a physical audio test.
function fixture(ep,role){
 const section=(first,last)=>game.slice(game.indexOf(first),game.indexOf(last,game.indexOf(first)));
 const schedulerStart=game.includes('function updateGameplayCaption')?'function updateGameplayCaption':'let hudTime=0;';
 const handlers=section('function paintCaption','function launch')+section(schedulerStart,'try{world=new WorldRenderer');
 return new Function('CaptionTimeline','createRun','createCharacterSession','openingLine','nextCharacterLine','observeCharacter','episode','role',`
  let narrationEnabled=true,now=1000,last=1000,raf=0,pad=null,screen='playing',nextEvents=[];
  const state=createRun(episode,role),character=createCharacterSession(episode,role,{version:1,episodes:{}});
  const captions=new CaptionTimeline(),media=[],element={textContent:''},$=()=>element,performance={now:()=>now};
  let context=null;
  const narration={captionPlaybackDuration:()=>0,clearGameplayCaption:()=>{},isPlayingGameplayCaption:()=>false,holdsGameplayCaption:()=>false,speechLevel:()=>0,presentGameplayCaption:text=>media.push(text)};
  const world={setDialogueContext:value=>{context=value},update(){}};
  const requestAnimationFrame=()=>1,keyInput=()=>({}),refreshHUD=()=>{},end=()=>{};
  const step=()=>{state.time=(now-1000)/1000;state.events.push(...nextEvents);nextEvents=[]};
  ${handlers}
  return {
   start(){const line=openingLine(character,episode);caption(line,6,character.lastContext);return line},
   frame(ms,events=[]){now=1000+ms;nextEvents=events;tick(now)},
   hurt(){state.player.hp=30},
   talk(text){caption(text,5,'checkin')},
   snapshot:()=>({text:element.textContent,context,active:captions.active,media:[...media],remainingEvents:state.events.length})
  };
 `)(CaptionTimeline,createRun,createCharacterSession,openingLine,nextCharacterLine,observeCharacter,ep,role);
}

test('recurring advice cannot cut off opening dialogue or starve context-aware responses in all nine episodes and both roles',()=>{
 for(const ep of EPISODES)for(const role of ['ally','don']){
  const f=fixture(ep,role),opening=f.start(),original=f.snapshot();
  f.hurt();
  for(let second=1;second<=5;second++){
   f.frame(second*1000,[ADVISORY]);
   const snap=f.snapshot();
   assert.equal(snap.text,opening,role+' chapter '+ep.id);
   assert.equal(snap.context,original.context);assert.equal(snap.active.until,original.active.until);
   assert.deepEqual(snap.media,[opening]);assert.equal(snap.remainingEvents,0);
  }
  for(let second=6;second<=9;second++)f.frame(second*1000,[ADVISORY]);
  assert.deepEqual(f.snapshot().media,[opening,ADVISORY]);
  f.frame(10000,[ADVISORY]);
  const snap=f.snapshot();
  assert.equal(snap.context,'wounded');
  assert.ok(snap.text.startsWith(role==='ally'?'THE DON:':'COALITION PARTNER:'));
  assert.ok(snap.text.endsWith('[fictional dialogue]'));
  assert.deepEqual(snap.media,[opening,ADVISORY,snap.text]);
  for(let second=11;second<=14;second++)f.frame(second*1000,[ADVISORY]);
  assert.equal(f.snapshot().text,snap.text);assert.deepEqual(f.snapshot().media,snap.media);
 }
});

test('objective and recovery events still immediately supersede dialogue, even alongside a repeated advisory',()=>{
 for(const role of ['ally','don']){
  const f=fixture(EPISODES[0],role),opening=f.start();
  f.frame(1000,[ADVISORY,'Survivor safe.','Companion recovered.']);
  const snap=f.snapshot();
  assert.equal(snap.text,'Survivor safe. · Companion recovered.');
  assert.equal(snap.context,null);assert.equal(snap.remainingEvents,0);
  assert.deepEqual(snap.media,[opening,snap.text]);
  f.frame(2000,['Mission complete.']);
  assert.equal(f.snapshot().text,'Mission complete.');
 }
});

test('an isolated advice remains visible at idle; repeat advice cannot prolong it or interrupt a manual check-in',()=>{
 for(const role of ['ally','don']){
  const f=fixture(EPISODES[0],role);
  f.frame(1000,[ADVISORY]);assert.equal(f.snapshot().text,ADVISORY);
  const until=f.snapshot().active.until;
  f.frame(2000,[ADVISORY]);f.frame(3000,[ADVISORY]);
  assert.equal(f.snapshot().active.until,until);assert.deepEqual(f.snapshot().media,[ADVISORY]);
  f.frame(5000);assert.equal(f.snapshot().text,'');assert.equal(f.snapshot().context,null);
  const checkin=(role==='ally'?'THE DON:':'COALITION PARTNER:')+' Check-in. [fictional dialogue]';
  f.talk(checkin);f.frame(6000,[ADVISORY]);f.frame(7000,[ADVISORY]);
  assert.equal(f.snapshot().text,checkin);assert.equal(f.snapshot().context,'checkin');
  assert.deepEqual(f.snapshot().media,[ADVISORY,checkin]);
 }
});
