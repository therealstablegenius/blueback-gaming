import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';

const game=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../public/the-don/narration/manifest.json',import.meta.url),'utf8'));
const checkin=Object.keys(manifest.clips).find(k=>manifest.clips[k]==='line-0020.mp3').slice(8);
const missing='Unrecorded fictional dialogue.';
const section=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
function fixture({enabled=true}={}){
 let now=1000;
 const made=[],narration=new NarrationPlayer({enabled,now:()=>now,makeAudio(file){
  const a={file,currentTime:0,paused:true,ended:false,readyState:4,plays:0,
    play(){this.plays++;this.paused=false},pause(){this.paused=true},
    finish(){this.ended=true;this.paused=true;this.onended?.()}};
  made.push(a);return a;
 }});
 narration.install(manifest);
 const run=new Function('CaptionTimeline','narration','initial','clock',`
 let screen='playing',narrationEnabled=initial,playingBeforePause=false,last=0,input={},keys=new Set(),current=0;
 let resumeNarrationCue=false;
 const captions=new CaptionTimeline(),performance={now:clock},world={setDialogueContext(){}},save={narration:initial},localStorage={},putSave=()=>{};
 const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{});return els.get(id)},closeInspection=()=>{};
 const state={events:[]},character={},nextCharacterLine=()=>null;
 ${section('function paintCaption','function launch')}
 ${section('function togglePause','function doInteraction')}
 ${section("$('sound').onclick=", 'for(const link of SOURCES)')}
 ${section('function updateGameplayCaption','let hudTime')}
 return {caption,toggle:()=>$('sound').onclick(),togglePause,
  tick:()=>{if(screen==='playing')updateGameplayCaption(clock())},
  snap:()=>({screen,text:captions.active?.text,until:captions.active?.until,enabled:narrationEnabled,saved:save.narration})};
 `)(CaptionTimeline,narration,enabled,()=>now);
 return {...run,advance(ms){now+=ms;run.tick()},narration,made};
}
test('enabling during a still-visible recorded check-in starts exactly one original recording with measured display time',()=>{
 const f=fixture({enabled:false});f.caption(checkin,5);f.advance(4400);
 assert.equal(f.made.length,0);f.toggle();
 assert.equal(f.made.length,1);assert.equal(f.made[0].file,'line-0020.mp3');
 assert.equal(f.snap().until,5400+(6.68+.15)*1000);assert.equal(f.snap().text,checkin);assert.equal(f.snap().saved,true);
 f.made[0].currentTime=.48;assert.ok(f.narration.speechLevel(checkin)>.5);
 f.toggle();assert.equal(f.made[0].paused,true);assert.equal(f.narration.speechLevel(checkin),0);
 f.toggle();assert.equal(f.made.length,2);assert.equal(f.made[1].currentTime,0);
});
test('enabling while paused defers the still-visible recorded check-in until explicit resume',()=>{
 const f=fixture();f.caption(checkin,5);const a=f.made[0];a.currentTime=.5;f.togglePause();
 f.toggle();f.toggle();f.advance(45000);
 assert.equal(f.made.length,1);assert.equal(a.paused,true);assert.equal(f.narration.status().playing,false);
 f.togglePause();assert.equal(f.snap().screen,'playing');assert.equal(f.snap().text,checkin);
 assert.equal(f.made.length,2);assert.equal(f.made[1].file,'line-0020.mp3');assert.equal(f.made[1].currentTime,0);
 assert.ok(f.snap().until>=46000+6830);
 f.togglePause();f.togglePause();assert.equal(f.made.length,2);assert.equal(f.made[1].plays,2);
});
test('restoring audio for a text-only cue accurately reports text-only without inventing media or extending it',()=>{
 const f=fixture({enabled:false});f.caption(missing,5);const until=f.snap().until;f.advance(1000);f.toggle();
 assert.equal(f.narration.status().captionOnly,true);assert.equal(f.narration.status().problem,'');assert.equal(f.snap().until,until);
 assert.equal(f.made.length,0);
});
test('expired cues are never started, and disabling a deferred request before resume cancels it',()=>{
 const expired=fixture({enabled:false});expired.caption(checkin,1);expired.advance(1200);expired.toggle();assert.equal(expired.made.length,0);
 const f=fixture({enabled:false});f.caption(checkin,5);f.togglePause();f.toggle();f.toggle();f.togglePause();
 assert.equal(f.made.length,0);assert.equal(f.narration.status().enabled,false);assert.equal(f.snap().text,checkin);
});
