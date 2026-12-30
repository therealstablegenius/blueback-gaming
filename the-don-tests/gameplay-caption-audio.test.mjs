import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';

const game=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../public/the-don/narration/manifest.json',import.meta.url),'utf8'));
const evidence=JSON.parse(readFileSync(new URL('../public/the-don/narration/reconciliation.json',import.meta.url),'utf8'));
const checkin=evidence.recordings.find(r=>r.file==='line-0020.mp3').key.slice(8);
const data='Data module secured.', field='Protective field active.';
const section=(first,last)=>game.slice(game.indexOf(first),game.indexOf(last,game.indexOf(first)));
function fixture({loading=false}={}){
 const made=[];
 const narration=new NarrationPlayer({makeAudio:file=>{
  const a={file,currentTime:0,readyState:4,paused:true,ended:false,plays:0,pauses:0,
   play(){this.plays++;this.paused=false},pause(){this.pauses++;this.paused=true},
   finish(){this.ended=true;this.paused=true;this.onended?.()}};
  made.push(a);return a;
 }});
 if(loading)narration.beginLoad();else narration.install(manifest);
 const harness=new Function('CaptionTimeline','narration',`
  let now=1000,screen='playing',narrationEnabled=true;
  const captions=new CaptionTimeline(),performance={now:()=>now},state={events:[]},character={};
  const world={setDialogueContext(){}},element={textContent:''},$=()=>element,nextCharacterLine=()=>null;
  ${section('function paintCaption','function launch')}
  ${section('function updateGameplayCaption','let hudTime')}
  return {caption,restorePlayingCaption,advance:ms=>{now+=ms;updateGameplayCaption(now)},
   event:(msg,elapsed=0)=>{now+=elapsed;state.events.push(msg);updateGameplayCaption(now)},
   suspend(){captions.suspend(now,{keepActive:narration.isPlayingGameplayCaption?.(captions.active?.text)});screen='paused';narration.pause()},
   resume(){screen='playing';narration.resume();restorePlayingCaption()},
   snap:()=>({now,text:element.textContent,until:captions.active?.until})};
 `)(CaptionTimeline,narration);
 return {...harness,narration,made};
}
test('urgent mission cue preempts the actual spoken fictional caption, never queuing stale speech',()=>{
 const f=fixture();f.caption(checkin,5);const old=f.made[0];old.currentTime=.48;
 assert.ok(f.narration.speechLevel(checkin)>0);
 const staleEnd=old.onended;
 f.event(data);
 assert.equal(f.snap().text,data);assert.equal(old.paused,true);
 assert.equal(f.narration.activeFile,'cue-0214.mp3');assert.equal(f.narration.speechLevel(checkin),0);
 staleEnd();assert.equal(f.narration.activeFile,'cue-0214.mp3');
 assert.equal(f.made.length,2);
});
test('grouped recorded captions budget the sum of their measured durations and play only those clips in displayed order',()=>{
 const f=fixture(),text=data+' · '+field;
 f.caption(text);assert.equal(f.narration.activeFile,'cue-0214.mp3');
 assert.ok(Math.abs(f.snap().until-(1000+(3.68+3.68+.15)*1000))<.001);
 f.made[0].finish();assert.equal(f.narration.activeFile,'cue-0216.mp3');
 f.advance(4100);assert.equal(f.snap().text,text);
 f.made[1].finish();f.advance(3500);assert.equal(f.snap().text,'');
 assert.deepEqual(f.made.map(a=>a.file),['cue-0214.mp3','cue-0216.mp3']);
});
test('repeated important status does not restart a still displayed recording or queue a duplicate',()=>{
 const f=fixture();f.caption(data);const old=f.made[0];old.currentTime=.8;f.event(data);f.event(data);
 assert.equal(f.made.length,1);assert.equal(f.narration.pending.length,0);assert.equal(old.currentTime,.8);
 old.finish();assert.equal(f.made.length,1);
});
test('an unrecorded caption is still displayed but immediately cancels the old recording and queued group',()=>{
 const f=fixture();f.caption(data+' · '+field);const old=f.made[0];f.caption('Unrecorded fictional text',2);
 assert.equal(f.snap().text,'Unrecorded fictional text');assert.equal(old.paused,true);
 assert.equal(f.narration.active,null);assert.equal(f.narration.pending.length,0);
 f.advance(2010);assert.equal(f.snap().text,'');assert.equal(f.made.length,1);
});
test('late manifest keeps only the latest visible caption; expiration discards deferred audio',()=>{
 const f=fixture({loading:true});f.caption(data);f.caption(field);f.narration.install(manifest);
 assert.deepEqual(f.made.map(a=>a.file),['cue-0216.mp3']);
 assert.equal(f.narration.pending.length,0);
 const expired=fixture({loading:true});expired.caption(data);expired.advance(4200);
 assert.equal(expired.snap().text,'');expired.narration.install(manifest);assert.equal(expired.made.length,0);
});
test('actual media may hold current caption beyond nominal budget, but buffering stops holding it; pause resumes without duplication',()=>{
 const f=fixture();f.caption(data);const a=f.made[0];a.currentTime=2;
 f.advance(4500);assert.equal(f.snap().text,data);
 f.suspend();f.resume();assert.equal(f.snap().text,data);assert.equal(a.plays,2);assert.equal(f.made.length,1);
 a.readyState=1;f.advance(260);assert.equal(f.snap().text,'');assert.equal(a.paused,true);
});
test('gameplay duration metadata exactly matches local original recording reconciliation, including both fictional lines',()=>{
 const f=fixture();
 for(const r of evidence.recordings.filter(r=>r.key.startsWith('caption:'))){
  assert.equal(f.narration.captionPlaybackDuration(r.key.slice(8)),r.durationSeconds,r.file);
 }
 assert.equal(f.narration.captionPlaybackDuration('Unrecorded'),0);
});

// The next occurrence can arrive in the same animation frame that expires its
// predecessor, before the normal caption cleanup removes gameplay ownership.
test('an advisory arriving in its predecessor’s expiry frame replays the original recording once',()=>{
 const f=fixture(),text='Stay near your partner. Use your protective field.';
 f.caption(text);const old=f.made[0];old.finish();
 f.event(text,6000);
 assert.equal(f.snap().text,text);
 assert.equal(f.made.length,2);
 assert.equal(f.narration.activeFile,'cue-0221.mp3');
 f.event(text);assert.equal(f.made.length,2);
});
test('an identical expired check-in starts fresh, but an identical still-visible or audible line does not',()=>{
 const f=fixture();f.caption(checkin,5);const old=f.made[0];
 old.currentTime=.48;f.event(checkin,8000); // elapsed budget, but old media is still advancing
 assert.equal(f.made.length,1);assert.ok(f.narration.speechLevel(checkin)>0);
 old.finish();f.event(checkin,8000);
 assert.equal(f.made.length,2);assert.equal(f.narration.activeFile,'line-0020.mp3');
 f.made[1].currentTime=.48;assert.ok(f.narration.speechLevel(checkin)>0);
 f.event(checkin);assert.equal(f.made.length,2);
});
