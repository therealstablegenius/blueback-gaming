import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';
const game=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../public/the-don/narration/manifest.json',import.meta.url),'utf8'));
const data='Data module secured.',field='Protective field active.',group=data+' · '+field;
const section=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
const flush=async()=>{await Promise.resolve();await Promise.resolve()};
function fixture({delayFirst=false}={}){
 let now=1000;const made=[];
 const narration=new NarrationPlayer({now:()=>now,makeAudio(file){
  const a={file,readyState:4,paused:true,ended:false,currentTime:0,calls:[],delayed:delayFirst||file==='cue-0216.mp3',
   play(){this.paused=false;if(!this.delayed)return;this.readyState=2;return new Promise((resolve,reject)=>this.calls.push({resolve,reject}))},
   confirm(){this.readyState=4;this.calls.at(-1).resolve()},
   pause(){this.paused=true},
   finish(){this.ended=true;this.paused=true;this.onended?.()}};
  made.push(a);return a;
 }});
 narration.install(manifest);
 const h=new Function('CaptionTimeline','narration','setNow',`
  let now=1000,screen='playing',narrationEnabled=true,playingBeforePause=false,last=0,input={},keys=new Set();
  const captions=new CaptionTimeline(),performance={now:()=>now},state={events:[]},character={};
  const world={setDialogueContext(){}},el={textContent:'',hidden:false},$=()=>el,nextCharacterLine=()=>null,closeInspection=()=>{};
  ${section('function paintCaption','function launch')}
  ${section('function togglePause','function doInteraction')}
  ${section('function updateGameplayCaption','let hudTime')}
  return {caption,advance:ms=>{now+=ms;setNow(now);if(screen==='playing')updateGameplayCaption(now)},
   togglePause, event:msgs=>{state.events.push(...msgs);updateGameplayCaption(now)},
   snap:()=>({caption:captions.active?.text||'',until:captions.active?.until,now,screen})};
 `)(CaptionTimeline,narration,x=>now=x);
 return {...h,narration,made};
}
function lateHandoff(f){
 // Two real installed cues arriving in one gameplay frame. First playback is
 // advancing, but the media clock reaches its end after the display budget.
 f.event([data,field]);const first=f.made[0];assert.equal(f.snap().caption,group);
 first.currentTime=3.55;f.advance(7600);
 assert.equal(f.snap().caption,group);
 first.finish();assert.equal(f.made.length,2);return f.made[1];
}
test('an expired grouped caption preserves a naturally handed-off next recording during a bounded asynchronous start',async t=>{
 const f=fixture(),second=lateHandoff(f);
 f.advance(200);t.diagnostic(JSON.stringify({phase:'pending',caption:f.snap().caption,active:f.narration.activeFile,paused:second.paused,playing:f.narration.status().playing}));
 assert.equal(f.snap().caption,group);assert.equal(f.narration.activeFile,'cue-0216.mp3');
 assert.equal(f.narration.status().playing,false);assert.equal(f.narration.speechLevel(group),0);
 second.confirm();await flush();
 f.advance(250);assert.equal(f.snap().caption,group);assert.equal(f.narration.status().playing,true);
 second.finish();f.advance(16);assert.equal(f.snap().caption,'');assert.equal(f.made.length,2);
});
test('handoff cannot hold the display past one second if the next media never advances',()=>{
 const f=fixture(),second=lateHandoff(f);f.advance(999);
 assert.equal(f.snap().caption,group);assert.equal(f.narration.status().playing,false);
 f.advance(1);assert.equal(f.snap().caption,'');assert.equal(second.paused,true);assert.equal(f.narration.active,null);
});
test('urgent new mission cues own the display during a handoff and a stale media promise cannot steal it',async()=>{
 const f=fixture(),second=lateHandoff(f);f.advance(100);
 f.event(['Survivor safe.']);assert.equal(f.snap().caption,'Survivor safe.');
 assert.equal(second.paused,true);second.confirm();await flush();
 assert.equal(f.narration.activeFile,'cue-0219.mp3');assert.equal(f.made.length,3);
});
test('pausing during handoff freezes the remaining grace rather than discarding the displayed group or restarting a clip',async()=>{
 const f=fixture(),second=lateHandoff(f);f.advance(200);f.togglePause();
 assert.equal(f.snap().screen,'paused');f.advance(30000);
 f.togglePause();assert.equal(f.snap().caption,group);assert.equal(f.made.length,2);
 f.advance(500);assert.equal(f.snap().caption,group);
 second.confirm();await flush();f.advance(16);assert.equal(f.narration.status().playing,true);
});
test('initial unstarted audio cannot extend the caption deadline and an already-started stalled handoff is not called playing',async()=>{
 const initial=fixture({delayFirst:true});initial.event([data]);initial.advance(4100);
 assert.equal(initial.snap().caption,'');assert.equal(initial.made[0].paused,true);
 const f=fixture(),second=lateHandoff(f);second.confirm();await flush();
 second.readyState=2;f.advance(16);
 assert.equal(f.snap().caption,'');assert.equal(f.narration.status().playing,false);
});

test('an identical grouped status at expiry does not restart a protected natural handoff',async()=>{
 const f=fixture(),second=lateHandoff(f);
 f.event([data,field]);
 assert.equal(f.made.length,2);assert.equal(f.narration.active,second);
 assert.equal(f.narration.holdsGameplayCaption(group),true);
 assert.equal(f.narration.status().playing,false);
 second.confirm();await flush();
 assert.equal(f.narration.status().playing,true);assert.equal(f.made.length,2);
});
