import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun} from '../public/the-don/game-core.js';
import {createCharacterSession,openingLine,nextCharacterLine,characterSnapshot,recordCompletion,readMemory,writeMemory,MEMORY_CALLBACK_COUNT} from '../public/the-don/character-runtime.js';

const empty={version:1,episodes:{}};
const outcome=(morale,trust,spirit={conviction:81,courage:82,hope:83})=>({complete:true,morale,trust,spirit});
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)}};

test('a legacy or incomplete character-save gap cannot reset an established fictional bond',()=>{
  for(const mode of ['ally','don'])for(let id=3;id<=9;id++){
    const prior=id-2,gap=id-1,episode=EPISODES[id-1];
    const mem={version:1,episodes:{[prior]:outcome(79,87),[id]:outcome(1,2)}};
    const store=storage();assert.ok(writeMemory(store,mem));
    const c=createCharacterSession(episode,mode,readMemory(store),[gap,prior,gap,id,9]);
    assert.deepEqual(c.priorEpisodes,[prior,gap]);
    assert.equal(c.morale,79);
    assert.equal(c.trust,87);
    assert.deepEqual(characterSnapshot(c).spirit,{conviction:81,courage:82,hope:83,stance:'Resolute'});
    const s=createRun(episode,mode);s.status='failed';
    assert.deepEqual(recordCompletion(mem,c,s),mem);
    const replay=createCharacterSession(EPISODES[prior-1],mode,readMemory(store),[prior,gap,id,9]);
    assert.deepEqual(replay.priorEpisodes,[]);
    assert.equal(replay.trust,50);assert.equal(replay.morale,60);
  }
  const legacy=createCharacterSession(EPISODES[8],'ally',empty,[1,8,9]);
  assert.deepEqual(legacy.priorEpisodes,[1,8]);
  assert.equal(legacy.trust,50);assert.equal(legacy.morale,60);
});

test('all eight possible chapter recollections have distinct, role-aware fictional dialogue',()=>{
  const motifs=[/survivors/i,/beacon/i,/evidence/i,/witness/i,/archiv/i,/volunteers/i,/refuge/i,/restoration modules/i];
  const seen=new Set();
  for(let prior=1;prior<=8;prior++)for(const mode of ['ally','don']){
    const episode=EPISODES[prior],speaker=mode==='ally'?'THE DON':'COALITION PARTNER';
    const c=createCharacterSession(episode,mode,empty,[9,prior,prior]);
    const line=openingLine(c,episode);
    assert.match(line,motifs[prior-1]);
    assert.match(line,new RegExp('^'+speaker+':'));
    assert.match(line,/\[fictional dialogue\]$/);
    assert.equal(c.lastContext,'memory');
    seen.add(c.lastLine);
    const s=createRun(episode,mode);s.time=10;
    assert.ok(nextCharacterLine(c,s));
    assert.notEqual(c.lastContext,'memory');
  }
  assert.equal(seen.size,16);
  assert.equal(MEMORY_CALLBACK_COUNT,16);
});

test('skipped chapters and future saves do not create false recollections',()=>{
  for(const mode of ['ally','don']){
    const memory={version:1,episodes:{1:outcome(74,85),8:outcome(99,99),9:outcome(97,97)}};
    const c=createCharacterSession(EPISODES[5],mode,memory,[4,4,8,9]);
    assert.deepEqual(c.priorEpisodes,[1,4]);
    assert.equal(c.trust,85);
    const s=createRun(EPISODES[5],mode);s.time=10;
    // This also exercises automatic memory recall without the opening call.
    const line=nextCharacterLine(c,s);
    assert.equal(c.lastContext,'memory');
    assert.match(line,/witness/i);
    assert.match(line,/\[fictional dialogue\]$/);
    const fresh=createCharacterSession(EPISODES[0],mode,memory,[1,8,9]);
    assert.deepEqual(fresh.priorEpisodes,[]);
    assert.notEqual(openingLine(fresh,EPISODES[0]),line);
    assert.notEqual(fresh.lastContext,'memory');
  }
});
