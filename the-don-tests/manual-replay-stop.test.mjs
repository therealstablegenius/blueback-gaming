import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {EPISODES} from '../public/the-don/campaign.js';

const source=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../public/the-don/narration/manifest.json',import.meta.url)));
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
function fixture({enabled=false,loading=false,screen='home',episode=1}={}){
 const made=[],elements=new Map(),save={narration:enabled},writes=[];
 const $=id=>{
  if(!elements.has(id))elements.set(id,{attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}});
  return elements.get(id);
 };
 const player=new NarrationPlayer({enabled,makeAudio(file){
  const a={file,readyState:4,currentTime:0,paused:true,ended:false,play(){this.paused=false},pause(){this.paused=true},
   finish(){this.ended=true;this.paused=true;this.onended?.()}};
  made.push(a);return a;
 }});
 const f=new Function('$','narration','save','putSave','screen','current','EPISODES',`
  let narrationEnabled=save.narration;const localStorage={},captions={active:null};
  const startVisibleNarration=()=>{},narrateResult=()=>{};
  const alert=()=>{};
  ${section('function soundLabel','async function loadNarration')}
  ${section("$('sound').onclick=",'for(const link of SOURCES)')}
  return {soundLabel,force:()=>narrate(screen==='home'?0:EPISODES[current].id,true),toggle:()=>$('sound').onclick()};
 `)($,player,save,(_storage,s)=>writes.push(s.narration),screen,episode-1,EPISODES);
 player.onStatus=f.soundLabel;
 if(loading)player.beginLoad();else player.install(manifest);
 return {...f,player,made,save,writes,button:$('sound')};
}

test('stop one-time original opening and all nine briefing replays without opting in or restarting the recording',()=>{
 for(const [screen,episode] of [['home',1],...EPISODES.map(ep=>['briefing',ep.id])]){
  const f=fixture({screen,episode});f.force();
  const original=f.made[0];assert.equal(original.file,screen==='home'?'opening.mp3':'episode-'+episode+'.mp3');
  original.currentTime=1.25;
  assert.equal(f.button.textContent,'Stop replay');
  assert.equal(f.button.attrs['aria-pressed'],undefined);
  f.toggle();
  assert.equal(original.paused,true);assert.equal(original.currentTime,0);
  assert.equal(f.made.length,1);
  assert.equal(f.player.status().playing,false);
  assert.equal(f.save.narration,false);assert.deepEqual(f.writes,[]);
  assert.equal(f.button.textContent,'Narration off');assert.equal(f.button.attrs['aria-pressed'],'false');
  f.force();assert.equal(f.made.length,2);assert.equal(f.made[1].file,original.file);
 }
});

test('a pending one-time replay can be cancelled before the manifest arrives; no delayed audio or preference mutation',()=>{
 const f=fixture({loading:true});f.force();assert.equal(f.player.waiting.length,1);
 assert.equal(f.button.textContent,'Stop replay');f.toggle();assert.equal(f.player.waiting.length,0);
 f.player.install(manifest);assert.equal(f.made.length,0);assert.equal(f.save.narration,false);assert.deepEqual(f.writes,[]);
 assert.equal(f.button.textContent,'Narration off');
});

test('a natural one-time ending restores the preference toggle, and enabled narration continues normal toggle behavior',()=>{
 const f=fixture();f.force();f.made[0].finish();assert.equal(f.button.textContent,'Narration off');assert.equal(f.button.attrs['aria-pressed'],'false');
 f.toggle();assert.equal(f.save.narration,true);assert.deepEqual(f.writes,[true]);assert.equal(f.made.length,2);
 assert.equal(f.button.textContent,'Narration on');f.toggle();assert.equal(f.save.narration,false);
 assert.deepEqual(f.writes,[true,false]);assert.equal(f.made[1].paused,true);
 const g=fixture({enabled:true});g.force();assert.equal(g.button.textContent,'Narration on');g.toggle();
 assert.equal(g.save.narration,false);assert.equal(g.made[0].paused,true);
});
