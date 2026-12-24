import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun} from '../public/the-don/game-core.js';
import {createCharacterSession,observeCharacter,openingLine,nextCharacterLine,recordCompletion,readMemory,writeMemory,sanitizeMemory,characterSnapshot,FICTIONAL_LINE_COUNT,HISTORICAL_QUOTES} from '../public/the-don/character-runtime.js';

const empty={version:1,episodes:{}};
const fakeStorage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)}};
test('all 9 episodes and both playable roles have named speakers, goals and fictional dialogue',()=>{
  assert.equal(FICTIONAL_LINE_COUNT,36);
  for(const ep of EPISODES)for(const mode of ['don','ally']){
    const run=createRun(ep,mode), c=createCharacterSession(ep,mode,empty);
    const speaker=mode==='don'?'COALITION PARTNER':'THE DON';
    assert.equal(characterSnapshot(c).speaker,speaker);
    assert.ok(c.goal);
    assert.match(openingLine(c,ep),new RegExp('^'+speaker+':'));
    assert.match(c.lastLine,/\S/);
    run.time=10;
    const line=nextCharacterLine(c,run);
    assert.match(line,/\[fictional dialogue\]$/);
    assert.match(line,new RegExp('^'+speaker+':'));
  }
});
test('manual dialogue rotates, respects proximity/cooldown, and never speaks for a downed companion',()=>{
  const ep=EPISODES[0],s=createRun(ep),c=createCharacterSession(ep,'ally',empty);
  const a=nextCharacterLine(c,s,{manual:true});assert.ok(a);
  assert.equal(nextCharacterLine(c,s,{manual:true}),null);
  s.time=4;const b=nextCharacterLine(c,s,{manual:true});assert.ok(b);assert.notEqual(a,b);
  s.time=8;assert.equal(nextCharacterLine(c,s,{manual:true}),a);
  s.player.x=30;s.time=13;assert.equal(nextCharacterLine(c,s,{manual:true}),null);
  s.player.x=s.ally.x;s.ally.hp=0;s.time=40;assert.equal(nextCharacterLine(c,s),null);
});
test('contextual dialogue responds to injury, distance, objective progress, extraction and morale',()=>{
  const e=EPISODES[2], cases=[
    ['wounded',s=>s.player.hp=20],['injured',s=>s.ally.hp=20],['distant',s=>s.player.x=25],
    ['progress',s=>s.progress=1],['ready',s=>s.extraction=true],
    ['low',(s,c)=>c.morale=30],['trust',(s,c)=>c.trust=75]
  ];
  for(const [key,change] of cases){
    const s=createRun(e),c=createCharacterSession(e,'don',empty);
    change(s,c);s.time=10;observeCharacter(c,s);
    assert.ok(nextCharacterLine(c,s));
    assert.equal(c.lastContext,key);
  }
});
test('trust and morale follow observed state and remain bounded',()=>{
  const e=EPISODES[0],s=createRun(e),c=createCharacterSession(e,'ally',empty);
  for(let i=1;i<=600;i++){s.time=i*.05;observeCharacter(c,s)}
  assert.ok(c.trust>50&&c.morale>60);
  s.player.x=30;s.player.hp=10;
  for(let i=601;i<=1200;i++){s.time=i*.05;observeCharacter(c,s)}
  assert.ok(c.trust<56&&c.morale<60);
  c.morale=99;c.trust=99;s.player.x=s.ally.x;s.player.z=s.ally.z;s.player.hp=100;s.progress=3;
  for(let i=1201;i<=1600;i++){s.time=i*.05;observeCharacter(c,s)}
  assert.ok(c.morale<=100&&c.trust<=100);
});
test('completion persistence is one record per chapter and filters out future/replayed history',()=>{
  const s=createRun(EPISODES[0]),c=createCharacterSession(EPISODES[0],'ally',empty);
  c.morale=78;c.trust=66;
  s.status='failed';assert.deepEqual(recordCompletion(empty,c,s),empty);
  s.status='complete';const won=recordCompletion(empty,c,s);
  c.morale=100;assert.deepEqual(recordCompletion(won,c,s),won);
  const store=fakeStorage();assert.ok(writeMemory(store,won));assert.deepEqual(readMemory(store),won);
  const sequel=createCharacterSession(EPISODES[1],'don',readMemory(store),[1,9]);
  assert.deepEqual(sequel.priorEpisodes,[1]);assert.equal(sequel.trust,66);assert.equal(sequel.morale,78);
  assert.match(openingLine(sequel,EPISODES[1]),/\[fictional dialogue\]$/);
  assert.equal(sequel.lastContext,'memory');
  const replay=createCharacterSession(EPISODES[0],'ally',won,[1,9]);assert.deepEqual(replay.priorEpisodes,[]);assert.equal(replay.trust,50);
});
test('malformed or unavailable storage cannot inject dialogue or corrupt continuity',()=>{
  assert.deepEqual(sanitizeMemory({version:7,episodes:{1:{complete:true}}}),empty);
  const dirty={version:1,episodes:{0:{complete:true},1:{complete:true,trust:500,morale:'bad',text:'fake'},2:{complete:false},10:{complete:true}}};
  assert.deepEqual(sanitizeMemory(dirty),{version:1,episodes:{1:{complete:true,trust:100,morale:60}}});
  assert.deepEqual(readMemory({getItem(){return '{'}}),empty);
  assert.deepEqual(readMemory({getItem(){throw Error('blocked')}}),empty);
  assert.equal(writeMemory({setItem(){throw Error('blocked')}},empty),false);
});
test('historical archive quotes are separated from role dialogue and carry official transcript links',()=>{
  assert.equal(HISTORICAL_QUOTES.length,2);
  for(const q of HISTORICAL_QUOTES){assert.ok(q.date&&q.context&&q.text);assert.match(q.href,/^https:\/\/trumpwhitehouse\.archives\.gov\//);assert.ok(!q.text.includes('[fictional dialogue]'));}
});

test('all nine chapter outcomes survive a reload and continue across role switches',()=>{
  const store=fakeStorage();
  let completed=[];
  for (const ep of EPISODES) {
    const mode=ep.id%2?'ally':'don';
    const run=createRun(ep,mode), memory=readMemory(store);
    const c=createCharacterSession(ep,mode,memory,completed);
    assert.deepEqual(c.priorEpisodes,completed);
    if(ep.id>1)assert.equal(c.trust,50+ep.id-1);
    c.trust=50+ep.id;run.status='complete';
    assert.ok(writeMemory(store,recordCompletion(memory,c,run)));
    completed.push(ep.id);
  }
  assert.equal(Object.keys(readMemory(store).episodes).length,9);
});
