import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step} from '../public/the-don/game-core.js';
import {createCharacterSession,observeCharacter,nextCharacterLine,recordCompletion} from '../public/the-don/character-runtime.js';

const empty={version:1,episodes:{}};
const near=(s)=>Object.assign(s.player,{x:s.ally.x,z:s.ally.z});
const fixture=(episode,mode)=>{
  const s=createRun(episode,mode);
  s.drones=[];s.spawnCd=1e9;
  if(s.boss)s.boss.cool=1e9;
  near(s);
  const c=createCharacterSession(episode,mode,empty);
  return {s,c};
};
const advance=(s,c,count,dt=.02)=>{
  for(let i=0;i<count;i++){step(s,dt);observeCharacter(c,s)}
};
const close=(actual,expected,tolerance=.001)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} differs from ${expected}`);

test('companion recovery completes at 40 HP in all nine episodes, both roles and three frame steps',()=>{
  for(const episode of EPISODES)for(const mode of ['ally','don'])for(const dt of [.02,.05,.08]){
    const {s,c}=fixture(episode,mode);
    s.ally.hp=0;
    const origin={x:s.ally.x,z:s.ally.z,heading:s.ally.heading};
    const frames=Math.ceil(40/(11*dt));
    advance(s,c,frames-1,dt);
    assert.equal(s.ally.hp,0);
    assert.ok(s.ally.reviveProgress>0&&s.ally.reviveProgress<40);
    assert.deepEqual({x:s.ally.x,z:s.ally.z,heading:s.ally.heading},origin);
    assert.equal(nextCharacterLine(c,s,{manual:true}),null);
    assert.equal(c.healed,true);
    const before={trust:c.trust,hope:c.spirit.hope,courage:c.spirit.courage,conviction:c.spirit.conviction};
    advance(s,c,1,dt);
    assert.equal(s.ally.hp,40);
    assert.equal(s.ally.reviveProgress,0);
    close(c.trust-before.trust,6+dt*.20);
    close(c.spirit.hope-before.hope,10+dt*.12);
    close(c.spirit.courage-before.courage,5+dt*.05);
    close(c.spirit.conviction-before.conviction,3);
    assert.equal(c.healed,false);
    assert.equal(s.events.filter(e=>e==='Companion recovered.').length,1);
    assert.match(nextCharacterLine(c,s,{manual:true}),/\[fictional dialogue\]$/);
  }
});

test('recovery pauses on separation, cannot award twice, and carries the restored bond into the next episode',()=>{
  for(const mode of ['ally','don']){
    const {s,c}=fixture(EPISODES[0],mode);
    s.ally.hp=0;
    advance(s,c,50);
    close(s.ally.reviveProgress,11);
    s.player.x+=6;
    advance(s,c,100);
    close(s.ally.reviveProgress,11);
    assert.equal(s.ally.hp,0);
    assert.equal(c.trust,50);
    near(s);
    advance(s,c,132);
    assert.equal(s.ally.hp,40);
    assert.equal(s.ally.reviveProgress,0);
    const recoveredTrust=c.trust;
    advance(s,c,50);
    close(c.trust-recoveredTrust,.20);
    assert.equal(s.events.filter(e=>e==='Companion recovered.').length,1);
    s.ally.hp=0;
    advance(s,c,1);
    close(s.ally.reviveProgress,.22);
    assert.equal(s.ally.hp,0);
    assert.equal(nextCharacterLine(c,s,{manual:true}),null);
    s.status='failed';
    advance(s,c,50);
    close(s.ally.reviveProgress,.22);
    assert.deepEqual(recordCompletion(empty,c,s),empty);
    // Exercise a separate, successfully recovered session's chapter transition.
    const success=fixture(EPISODES[0],mode);
    success.s.ally.hp=0;
    advance(success.s,success.c,182);
    success.s.status='complete';
    const memory=recordCompletion(empty,success.c,success.s);
    const sequel=createCharacterSession(EPISODES[1],mode==='ally'?'don':'ally',memory,[1]);
    assert.equal(sequel.trust,Math.round(success.c.trust));
    assert.equal(sequel.morale,Math.round(success.c.morale));
    assert.deepEqual(sequel.spirit,memory.episodes[1].spirit);
  }
});
