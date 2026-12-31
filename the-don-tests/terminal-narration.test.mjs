import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step,EXIT} from '../public/the-don/game-core.js';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
const read=p=>readFileSync(new URL('../public/the-don/'+p,import.meta.url),'utf8');
const game=read('game.js'),manifest=JSON.parse(read('narration/manifest.json'));
const section=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
function fixture(episode,role,enabled,success){
 const state=createRun(episode,role,'runner');
 // Deterministic terminal-frame fixture, not a completed playthrough.
 // Set final objective conditions and remove unrelated NPC pressure only locally.
 state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=99;
 if(success){
  state.progress=episode.count;
  Object.assign(state.player,episode.mode==='defend'?state.beacon:EXIT);
  if(state.boss)state.boss.hp=0;
 }else state.player.hp=0;
 const made=[],events=[];
 const narration=new NarrationPlayer({enabled,makeAudio(file){
  const a={file,readyState:4,currentTime:0,paused:true,ended:false,
   play(){this.paused=false;events.push('play:'+file)},
   pause(){this.paused=true;events.push('pause:'+file)},
   finish(){this.paused=true;this.ended=true;this.onended?.()}};
  made.push(a);return a;
 }});
 narration.install(manifest);
 const context=new Function('state','step','CaptionTimeline','narration','enabled',`
  const captions=new CaptionTimeline(),performance={now:()=>1000};
  const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)};
  let screen='playing',current=state.episode.id-1,narrationEnabled=enabled,
   character={},memory={},save={completed:[],best:{},narration:enabled},last=984,raf=0,pad=null,
   localStorage={},writes=0,completions=0,memoryWrites=0,huds=0;
  const world={setDialogueContext(){},update(){}},requestAnimationFrame=()=>1;
  const keyInput=()=>({}),observeCharacter=()=>{},nextCharacterLine=()=>null;
  const recordCompletion=(m,c,s)=>{completions++;return m},writeMemory=()=>memoryWrites++,putSave=()=>writes++;
  const completionBanter=()=>'',characterSnapshot=()=>({spirit:{stance:'steady',conviction:50,courage:50,hope:50}});
  const openPanel=id=>{narration.stop();captions.clear();screen=id};
  const refreshHUD=()=>huds++;
  const narrate=()=>{},startVisibleNarration=()=>{};
  ${section('function paintCaption','function startVisibleNarration')}
  ${section('function narrateResult','function refreshHUD')}
  ${section(" $('sound').onclick=".trim(),'for(const link of SOURCES)')}
  ${section('function updateGameplayCaption','try{world=new WorldRenderer')}
  return {run:()=>tick(1000),toggle:()=>$('sound').onclick(),
   snapshot:()=>({screen,status:state.status,score:state.score,events:[...state.events],
    completed:[...save.completed],completions,memoryWrites,writes,huds,tag:$('result-tag').textContent,
    title:$('result-title').textContent,story:$('result-story').textContent})};
 `)(state,step,CaptionTimeline,narration,enabled);
 return {...context,made,events,narration};
}
const drain=f=>{for(let i=0;i<f.made.length;i++){assert.ok(i<5,'bounded outcome sequence');f.made[i].currentTime=1;f.made[i].finish()}};
test('actual terminal frame: every successful episode and both roles play the existing completion cue once without preempting it, then the ending',t=>{
 const summary=[];
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const f=fixture(ep,role,true,true);f.run();
  const before=f.snapshot();assert.equal(before.status,'complete');assert.equal(before.screen,'result');
  assert.equal(before.completions,1);assert.equal(before.memoryWrites,1);assert.equal(before.writes,1);
  assert.deepEqual(before.completed,[ep.id]);assert.deepEqual(before.events,[]);
  const first=f.made[0];const preempted=first?.paused===true;drain(f);
  summary.push({episode:ep.id,role,files:f.made.map(a=>a.file),preempted});
  assert.deepEqual(f.snapshot(),before);
 }
 t.diagnostic(JSON.stringify(summary));
 assert.equal(summary.filter(x=>!x.preempted&&x.files.join(',')==='cue-0217.mp3,ending-'+x.episode+'.mp3').length,18);
});
test('muted successful result opt-in plays the same complete two-clip sequence and never completes again',t=>{
 const summary=[];
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const f=fixture(ep,role,false,true);f.run();const before=f.snapshot();
  assert.equal(f.made.length,0);f.toggle();drain(f);const after=f.snapshot();
  assert.deepEqual({...after,writes:before.writes},before);
  summary.push({episode:ep.id,role,files:f.made.map(a=>a.file)});
 }
 t.diagnostic(JSON.stringify(summary));
 assert.equal(summary.filter(x=>x.files.join(',')==='cue-0217.mp3,ending-'+x.episode+'.mp3').length,18);
});
test('failed results never play a success cue, never unlock a chapter, and retain failure narration',()=>{
 for(const ep of EPISODES)for(const role of ['don','ally'])for(const enabled of [true,false]){
  const f=fixture(ep,role,enabled,false);f.run();assert.equal(f.snapshot().status,'failed');
  assert.equal(f.snapshot().completions,0);assert.deepEqual(f.snapshot().completed,[]);
  if(!enabled)f.toggle();drain(f);assert.deepEqual(f.made.map(a=>a.file),['failure.mp3']);
 }
});
