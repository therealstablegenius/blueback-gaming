import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {EPISODES} from '../public/the-don/campaign.js';
const manifest=JSON.parse(readFileSync(new URL('../public/the-don/narration/manifest.json',import.meta.url)));
const source=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const from=source.indexOf('function narrateResult(')>=0?'function narrateResult(':'function end()';
const outcomeSource=source.slice(source.indexOf(from),source.indexOf('function refreshHUD()'));
const toggleSource=source.slice(source.indexOf("$('sound').onclick="),source.indexOf('for(const link of SOURCES)'));
function fixture(episode,status,enabled,banter='Unrecorded fictional debrief [fictional dialogue]'){
 const made=[];
 const narration=new NarrationPlayer({enabled,makeAudio(file){
  const a={file,readyState:4,currentTime:0,paused:true,ended:false,
   play(){this.paused=false},pause(){this.paused=true},finish(){this.ended=true;this.paused=true;this.onended?.()}};
  made.push(a);return a;
 }});
 narration.install(manifest);
 const harness=new Function('narration','episode','status','enabled','banter',`
  const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)};
  const state={status,episode,score:25,kills:0,time:12.5},character={},localStorage={};
  const save={completed:[],best:{},narration:enabled};
  let screen='playing',current=episode.id-1,narrationEnabled=enabled,memory={},memoryWrites=0,scoreWrites=0,saveWrites=0;
  const recordCompletion=(m,c,s)=>{scoreWrites++;return {...m,[s.episode.id]:true}};
  const writeMemory=()=>{memoryWrites++},putSave=()=>{saveWrites++};
  const completionBanter=()=>banter;
  const characterSnapshot=()=>({spirit:{stance:'steady',conviction:55,courage:60,hope:65}});
  const openPanel=id=>{narration.stop();screen=id};
  const narrate=()=>{throw new Error('Unexpected home/brief replay')};
  const startVisibleNarration=()=>{throw new Error('Unexpected gameplay replay')};
  const captions={active:null};
  ${outcomeSource}
  ${toggleSource}
  return {finish:end,toggle:()=> $('sound').onclick(),depart:()=>openPanel('catalog'),
   snapshot:()=>({screen,status:state.status,completed:[...save.completed],best:{...save.best},
   scoreWrites,memoryWrites,saveWrites,narration:save.narration,
   title:$('result-title').textContent,story:$('result-story').textContent,
   banter:$('result-banter').textContent,tag:$('result-tag').textContent,stats:$('result-stats').textContent,
   nextHidden:$('next').hidden,nextText:$('next').textContent})};
 `)(narration,episode,status,enabled,banter);
 return {...harness,narration,made};
}
const unchangedOutcome=(before,after)=>assert.deepEqual(
 {...after,narration:before.narration,saveWrites:before.saveWrites},before);
test('all nine completed episodes restore their installed success cue and ending on result-screen opt-in, without completing twice',t=>{
 const evidence=[];
 for(const ep of EPISODES){
  const f=fixture(ep,'complete',false);f.finish();
  const before=f.snapshot();assert.equal(f.made.length,0);
  f.toggle();const after=f.snapshot();unchangedOutcome(before,after);
  assert.equal(after.saveWrites,before.saveWrites+1);assert.equal(after.narration,true);
  const first=f.made[0];first?.finish();
  evidence.push([ep.id,...f.made.map(a=>a.file)]);
 }
 t.diagnostic(JSON.stringify(evidence));assert.deepEqual(evidence,EPISODES.map(e=>[e.id,'cue-0217.mp3','ending-'+e.id+'.mp3']));
});
test('all nine failed episode results replay the original failure clip on opt-in, without inventing unlocks',t=>{
 const evidence=[];
 for(const ep of EPISODES){
  const f=fixture(ep,'failed',false);f.finish();const before=f.snapshot();f.toggle();
  unchangedOutcome(before,f.snapshot());assert.deepEqual(f.snapshot().completed,[]);
  assert.equal(f.snapshot().memoryWrites,0);assert.equal(f.snapshot().scoreWrites,0);
  evidence.push([ep.id,f.made.length,f.made[0]?.file??null]);
 }
 t.diagnostic(JSON.stringify(evidence));assert.deepEqual(evidence,EPISODES.map(e=>[e.id,1,'failure.mp3']));
});
test('a result that initially narrated stops on mute and starts from zero on each explicit opt-in only',()=>{
 const f=fixture(EPISODES[8],'complete',true);f.finish();const first=f.made[0];first.currentTime=2;
 f.toggle();assert.equal(first.paused,true);assert.equal(first.currentTime,0);assert.equal(f.made.length,1);
 f.toggle();assert.equal(f.made.length,2);assert.equal(f.made[1].file,'cue-0217.mp3');
 assert.equal(f.made[1].currentTime,0);assert.equal(f.made[1].paused,false);
 f.made[1].finish();assert.equal(f.made[2].file,'ending-9.mp3');f.made[2].finish();assert.equal(f.made.length,3);assert.equal(f.narration.status().playing,false);
 assert.equal(f.snapshot().scoreWrites,1);assert.equal(f.snapshot().memoryWrites,1);
});
test('outcome playback honors existing exact recording lookup; unrecorded banter remains visible and never generates media',()=>{
 const f=fixture(EPISODES[0],'complete',true);f.finish();
 assert.equal(f.made[0].file,'cue-0217.mp3');assert.equal(f.narration.pending.length,1);
 f.made[0].finish();assert.equal(f.made[1].file,'ending-1.mp3');f.made[1].finish();assert.equal(f.made.length,2);assert.match(f.snapshot().banter,/Unrecorded fictional/);
 f.depart();f.toggle();f.toggle();assert.equal(f.made.length,2);
 assert.equal(f.snapshot().screen,'catalog');
});
