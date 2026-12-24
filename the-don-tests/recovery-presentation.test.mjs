import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step,COMPANION_RECOVERY_RANGE,COMPANION_RECOVERY_TARGET} from '../public/the-don/game-core.js';
import {companionRecoveryPresentation,updateRecoveryHud,drawCompanionRadar} from '../public/the-don/companion-presentation.js';

const fixture=(episode,mode)=>{
  const s=createRun(episode,mode);
  s.drones=[];s.spawnCd=1e9;
  if(s.boss){s.boss.cool=1e9;s.boss.hp=0;}
  Object.assign(s.player,{x:s.ally.x,z:s.ally.z});
  return s;
};

test('recovery feedback follows actual core HP and progress in all nine episodes and both roles',()=>{
  for(const episode of EPISODES)for(const mode of ['ally','don']){
    const s=fixture(episode,mode);
    assert.deepEqual(companionRecoveryPresentation(s),{state:'active',percent:0,text:'',hint:''});
    s.ally.hp=0;
    const before=JSON.stringify(s);
    assert.deepEqual(companionRecoveryPresentation(s),{
      state:'recovering',percent:0,text:'Recovering · 0%',
      hint:'Stay close to your companion until recovery completes.'
    });
    assert.equal(JSON.stringify(s),before);
    for(let i=0;i<50;i++)step(s,.02);
    assert.equal(s.ally.hp,0);
    assert.equal(companionRecoveryPresentation(s).percent,27);
    // Exact distance boundary is not within recovery range.
    s.player.x=s.ally.x+COMPANION_RECOVERY_RANGE;
    for(let i=0;i<20;i++)step(s,.02);
    const separated=companionRecoveryPresentation(s);
    assert.equal(separated.state,'separated');
    assert.equal(separated.percent,27);
    assert.match(separated.text,/Move closer/);
    assert.match(separated.hint,/hollow companion marker/);
    s.player.x=s.ally.x+COMPANION_RECOVERY_RANGE-.01;
    for(let i=0;i<131;i++)step(s,.02);
    assert.equal(s.ally.hp,0);
    assert.equal(companionRecoveryPresentation(s).percent,99);
    step(s,.02);
    assert.equal(s.ally.hp,COMPANION_RECOVERY_TARGET);
    assert.equal(companionRecoveryPresentation(s).state,'active');
  }
});

test('HUD transition stays separate from the health value and clears when the companion recovers',()=>{
  const s=fixture(EPISODES[0],'ally');
  const row={hidden:true,textContent:''};
  updateRecoveryHud(row,companionRecoveryPresentation(s));
  assert.deepEqual(row,{hidden:true,textContent:''});
  s.ally.hp=0;s.ally.reviveProgress=20;
  updateRecoveryHud(row,companionRecoveryPresentation(s));
  assert.deepEqual(row,{hidden:false,textContent:'Recovering · 50%'});
  s.player.x=s.ally.x+4;
  updateRecoveryHud(row,companionRecoveryPresentation(s));
  assert.deepEqual(row,{hidden:false,textContent:'Move closer · 50%'});
  assert.equal(s.ally.hp,0);
  s.ally.hp=40;s.ally.reviveProgress=0;
  updateRecoveryHud(row,companionRecoveryPresentation(s));
  assert.deepEqual(row,{hidden:true,textContent:''});
  s.ally.hp=0;s.ally.reviveProgress=Number.NaN;
  assert.equal(companionRecoveryPresentation(s).percent,0);
  s.ally.reviveProgress=40;
  assert.equal(companionRecoveryPresentation(s).percent,99);
});

test('companion radar preserves the active dot and distinguishes downed companions by a hollow marker',()=>{
  const s=fixture(EPISODES[0],'don');
  const draw=()=>{
    const calls=[];
    const ctx={
      save(){calls.push('save')},restore(){calls.push('restore')},beginPath(){calls.push('begin')},
      arc(...args){calls.push(['arc',...args])},
      fill(){calls.push(['fill',this.fillStyle])},stroke(){calls.push(['stroke',this.strokeStyle,this.lineWidth])}
    };
    drawCompanionRadar(ctx,22,39,companionRecoveryPresentation(s));
    return calls;
  };
  assert.deepEqual(draw(),['save','begin',['arc',22,39,3,0,Math.PI*2],['fill','#e8bd6d'],'restore']);
  s.ally.hp=0;
  const hollow=['save','begin',['arc',22,39,5,0,Math.PI*2],['stroke','#ff9977',1.5],'restore'];
  assert.deepEqual(draw(),hollow);
  s.player.x+=6;
  assert.deepEqual(draw(),hollow);
  s.ally.hp=40;
  assert.deepEqual(draw(),['save','begin',['arc',22,39,3,0,Math.PI*2],['fill','#e8bd6d'],'restore']);
});
