import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun} from '../public/the-don/game-core.js';
import {createCharacterSession,observeCharacter,openingLine,nextCharacterLine,recordCompletion,characterSnapshot,sanitizeMemory,readMemory,writeMemory} from '../public/the-don/character-runtime.js';
import {SPIRIT_LINE_COUNT,spiritCandidates,spiritStance} from '../public/the-don/character-spirit.js';

const empty={version:1,episodes:{}};
function quiet(ep,mode='ally',memory=empty){
  const s=createRun(ep,mode),c=createCharacterSession(ep,mode,memory);
  s.drones=[];if(s.boss)s.boss.hp=0;s.time=20;
  openingLine(c,ep);
  // Just after the permitted joke window; the spirit reflection gets the next quiet check-in.
  c.nextJoke=40;
  return {s,c};
}

test('30 distinct original spirit lines cover the nine purposes and three stances in both roles',()=>{
  const unique=new Set();
  for(const ep of EPISODES)for(const mode of ['ally','don'])for(const stance of ['Steadfast','Strained','Resolute']){
    const lines=spiritCandidates(ep.id,mode,stance);
    assert.equal(lines.length,3);
    for(const line of lines){assert.ok(line.text);unique.add(line.text);}
    const {s,c}=quiet(ep,mode);
    if(stance==='Strained')c.spirit.hope=20;
    if(stance==='Resolute')Object.assign(c.spirit,{conviction:80,courage:75,hope:85});
    assert.equal(spiritStance(c.spirit),stance);
    const chosen=nextCharacterLine(c,s,{manual:true});
    assert.equal(c.lastContext,'spirit');
    assert.equal(chosen,`${c.speaker}: ${lines[0].text} [fictional dialogue]`);
  }
  assert.equal(unique.size,SPIRIT_LINE_COUNT);
  assert.equal(SPIRIT_LINE_COUNT,30);
});

test('purpose, courage and hope respond to progress, strain and recovery without altering the arena',()=>{
  const ep=EPISODES[0],s=createRun(ep),c=createCharacterSession(ep,'ally',empty);
  const first=characterSnapshot(c).spirit;
  assert.equal(first.stance,'Steadfast');
  s.player.hp=25;
  for(let i=1;i<=400;i++){s.time=i*.1;observeCharacter(c,s)}
  const strained=characterSnapshot(c).spirit;
  assert.ok(strained.hope<first.hope);assert.ok(strained.courage>first.courage);
  assert.equal(strained.stance,'Strained');
  s.player.hp=100;s.ally.hp=0;s.time+=.1;observeCharacter(c,s);
  const before=characterSnapshot(c).spirit;
  s.ally.hp=40;s.progress=2;s.time+=.1;
  const arena=JSON.stringify(s);
  observeCharacter(c,s);
  const recovered=characterSnapshot(c).spirit;
  assert.ok(recovered.hope>before.hope+9);
  assert.ok(recovered.courage>=before.courage+5);
  assert.ok(recovered.conviction>=before.conviction+5);
  assert.equal(recovered.stance,'Steadfast');
  assert.equal(JSON.stringify(s),arena);
  const fixed=JSON.stringify(c.spirit);
  observeCharacter(c,s);
  assert.equal(JSON.stringify(c.spirit),fixed);
  // Values remain bounded even during long campaigns.
  s.progress=100;s.player.hp=100;s.ally.hp=100;
  for(let i=0;i<1000;i++){s.time+=.1;observeCharacter(c,s);}
  for(const value of Object.values(c.spirit))assert.ok(value>=0&&value<=100);
});

test('reflection cooldown, rotation, emergency priority and quiet-state gate coexist with humor',()=>{
  const {s,c}=quiet(EPISODES[0]);
  const first=nextCharacterLine(c,s,{manual:true});
  s.time=24;nextCharacterLine(c,s,{manual:true});assert.notEqual(c.lastContext,'spirit');
  s.time=46;c.nextJoke=1000;
  const second=nextCharacterLine(c,s,{manual:true});
  assert.equal(c.lastContext,'spirit');assert.notEqual(first,second);
  s.time=72;
  const third=nextCharacterLine(c,s,{manual:true});
  assert.equal(c.lastContext,'spirit');assert.notEqual(first,third);assert.notEqual(second,third);
  s.time=98;nextCharacterLine(c,s,{manual:true});assert.notEqual(c.lastContext,'spirit');
  assert.equal(characterSnapshot(c).reflectionCount,3);
  for(const change of [
    s=>s.player.hp=20,s=>s.ally.hp=20,s=>s.extraction=true,
    s=>s.drones=[{x:s.player.x,z:s.player.z,hp:50}],
    s=>s.enemyShots=[{x:s.player.x,z:s.player.z}],
    s=>s.events=['Urgent mission update'],s=>s.shieldActive=1
  ]){
    const {s,c}=quiet(EPISODES[0]);
    change(s);nextCharacterLine(c,s,{manual:true});
    assert.notEqual(c.lastContext,'spirit');assert.equal(c.reflections.size,0);
  }
  const active=quiet(EPISODES[1]);active.s.time=28;active.c.nextJoke=0;
  nextCharacterLine(active.c,active.s,{manual:true});assert.equal(active.c.lastContext,'humor');
});

test('each completed chapter carries its spirit through reload and role changes, with safe legacy defaults',()=>{
  const map=new Map(),store={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
  for(const ep of EPISODES){
    const mode=ep.id%2?'ally':'don';
    const memory=readMemory(store),s=createRun(ep,mode),c=createCharacterSession(ep,mode,memory);
    if(ep.id>1)assert.equal(c.spirit.conviction,60+ep.id-1);
    c.spirit.conviction=60+ep.id;c.spirit.courage=70+ep.id;c.spirit.hope=80+ep.id;
    s.status='failed';assert.deepEqual(recordCompletion(memory,c,s),memory);
    s.status='complete';const won=recordCompletion(memory,c,s);
    assert.ok(writeMemory(store,won));
    c.spirit.conviction=100;assert.deepEqual(recordCompletion(won,c,s),won);
  }
  assert.equal(Object.keys(readMemory(store).episodes).length,9);
  const replay=createCharacterSession(EPISODES[0],'ally',readMemory(store));
  assert.deepEqual(replay.spirit,{conviction:65,courage:60,hope:60});
  const legacy={version:1,episodes:{1:{complete:true,morale:50,trust:65},2:{complete:true,spirit:{conviction:500,courage:'invalid',hope:-20,rawText:'untrusted'}},3:{complete:true,morale:75}}};
  const clean=sanitizeMemory(legacy);
  assert.equal(clean.episodes[1].spirit,undefined);
  assert.deepEqual(clean.episodes[2].spirit,{conviction:100,courage:60,hope:0});
  assert.deepEqual(createCharacterSession(EPISODES[2],'don',legacy).spirit,clean.episodes[2].spirit);
  assert.deepEqual(createCharacterSession(EPISODES[3],'ally',legacy).spirit,clean.episodes[2].spirit);
});
