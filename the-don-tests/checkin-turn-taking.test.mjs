import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,interact} from '../public/the-don/game-core.js';
import {createCharacterSession,openingLine,nextCharacterLine} from '../public/the-don/character-runtime.js';

const game=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../public/the-don/narration/manifest.json',import.meta.url),'utf8'));
const section=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
// Actual source handlers + real core/session with controlled simulation and media clocks.
function run(role='ally',enabled=true){
 let now=1000;
 const state=createRun(EPISODES[0],role),character=createCharacterSession(EPISODES[0],role,{});
 const made=[],narration=new NarrationPlayer({enabled,now:()=>now,makeAudio(file) {
  const a={file,currentTime:0,paused:true,ended:false,readyState:4,
   play(){this.paused=false},pause(){this.paused=true},
   finish(t){this.currentTime=t;this.paused=true;this.ended=true;this.onended?.()}};
  made.push(a);return a;
 }});
 narration.install(manifest);
 const f=new Function('CaptionTimeline','narration','state','character','openingLine','nextCharacterLine','interact','clock','enabled',`
 let screen='playing',narrationEnabled=enabled,gestures=0;
 const captions=new CaptionTimeline(),performance={now:clock},element={textContent:''},$=()=>element;
 const world={setDialogueContext(){},beginCheckIn(){gestures++}};
 const companionRecoveryPresentation=()=>({hint:'Recover companion.'});
 ${section('function paintCaption','function launch')}
 ${section('function doInteraction','function doShield')}
 ${section('function updateGameplayCaption','let hudTime')}
 caption(openingLine(character,state.episode),6,character.lastContext);
 return {doInteraction,caption,updateGameplayCaption,snap:()=>({text:element.textContent,until:captions.active?.until,context:captions.active?.context,gestures,trust:character.trust,nextTalk:character.nextTalk,nextAuto:character.nextAuto,counters:{...character.counters}})};
 `)(CaptionTimeline,narration,state,character,openingLine,nextCharacterLine,interact,()=>now,enabled);
 return {...f,state,character,narration,made,at(t){state.time=t;now=1000+t*1000}};
}
test('both original recorded check-ins finish before another conversational request can replace them',()=>{
 const f=run();f.doInteraction();
 for (const [index,base,duration] of [[0,0,6.68],[1,7,6.66]]) {
  const a=f.made[index];assert.equal(a.file,index?'line-0021.mp3':'line-0020.mp3');
  const snap=f.snap();f.at(base+4.5);a.currentTime=4.5;
  assert.equal(f.narration.isSpeakingCaption(snap.text),true);
  f.doInteraction();
  assert.deepEqual(f.snap(),snap,'no new fictional line, gesture, trust or cooldown until current media ends');
  assert.equal(f.made.length,index+1);assert.equal(a.paused,false);
  a.finish(duration);f.at(base+7);f.doInteraction();
  assert.equal(f.made.length,index+2);
  assert.equal(f.snap().gestures,snap.gestures+1);assert.equal(f.snap().trust,snap.trust+1);
 }
});
test('the real objective interaction still wins even during a recorded conversational turn',()=>{
 const f=run();f.doInteraction();f.at(4.5);f.made[0].currentTime=4.5;
 const obj=f.state.objects[0];obj.x=f.state.player.x;obj.z=f.state.player.z;
 const before=f.snap();f.doInteraction();assert.equal(obj.state,'following');assert.equal(f.snap().gestures,before.gestures);
 f.updateGameplayCaption(5500);assert.equal(f.snap().text,'Survivor located. Lead them to the blue evacuation zone.');
 assert.equal(f.made[0].paused,true);assert.equal(f.made.at(-1).file,'cue-0215.mp3');
});
test('text-only, muted, or stalled speech never locks the ordinary interaction',()=>{
 for(const kind of ['text-only','muted','stalled']){
  const f=run(kind==='text-only'?'don':'ally',kind!=='muted');f.doInteraction();const initial=f.snap();f.at(4.5);
  if(kind==='stalled'){f.made[0].currentTime=4.5;f.made[0].readyState=2}
  f.doInteraction();assert.equal(f.snap().gestures,initial.gestures+1,kind);assert.notEqual(f.snap().text,initial.text,kind);
 }
});
test('downed, wounded and out-of-range companions retain existing contextual interaction behavior',()=>{
 for(const kind of ['downed','wounded','distant']){
  const f=run();f.doInteraction();f.at(4.5);f.made[0].currentTime=4.5;const initial=f.snap();
  if(kind==='downed')f.state.ally.hp=0;
  else if(kind==='wounded')f.state.ally.hp=20;
  else f.state.ally.x=f.state.player.x+8;
  f.doInteraction();
  assert.notEqual(f.snap().text,initial.text,kind);
  if(kind==='downed')assert.equal(f.snap().text,'Recover companion.');
  if(kind==='distant')assert.equal(f.snap().text,'Move near a gold objective or your companion.');
  if(kind==='wounded')assert.equal(f.snap().context,'injured');
 }
});

test('a wounded player gets the existing urgent fictional reply despite a recorded check-in',()=>{
 for(const [playerHp,allyHp] of [[34,100],[20,35]]){
  const f=run();f.doInteraction();f.at(4.5);
  const speech=f.made[0];speech.currentTime=4.5;
  const initial=f.snap();f.state.player.hp=playerHp;f.state.ally.hp=allyHp;
  f.doInteraction();const after=f.snap();
  assert.equal(after.context,'wounded');
  assert.equal(after.text,'THE DON: You look hurt. We can regroup. [fictional dialogue]');
  assert.equal(after.gestures,initial.gestures+1);
  assert.equal(after.trust,initial.trust+1);
  assert.equal(after.nextTalk,8.5);
  assert.equal(speech.paused,true);
  assert.equal(f.narration.status().captionOnly,true);
  assert.equal(f.narration.status().problem,'');
  assert.equal(f.narration.speechLevel(initial.text),0);
  assert.equal(f.made.length,1,'do not invent missing audio');
 }
});
test('the health boundary and pre-existing cooldown still protect a healthy turn and prevent spam',()=>{
 for(const [playerHp,t] of [[35,4.5],[34,3.5]]){
  const f=run();f.doInteraction();f.at(t);
  const speech=f.made[0];speech.currentTime=t;
  f.state.player.hp=playerHp;const before=f.snap();
  f.doInteraction();assert.deepEqual(f.snap(),before);
  assert.equal(speech.paused,false);assert.equal(f.made.length,1);
 }
});
