import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {action, rank} from '../src/table-games.ts';

// Exercise the exact control expressions drawn by public/room.js without a server.
function controls(source) {
  const start=source.indexOf(" else{",source.indexOf("add('Meld selected'"));
  const end=source.indexOf("\n else if(game==='dominoes')",start);
  assert(start>0 && end>start);
  const render=Function('s','selection','turn','add','const selected=()=>selection[0]; if(false){}'+source.slice(start,end-1));
  return (s,selection=[],turn=true)=>{
    const enabled={};
    render(s,selection,turn,(label,move,disabled)=>{enabled[move.type]=!disabled});
    return enabled;
  };
}
const draw={phase:'draw',upcard:0,hand:[12,13,40]};
const old=controls("add('Meld selected',{type:'meld',cards:selection.map(i=>s.hand[i])},!turn||s.phase!=='discard'||selection.length<3);add('Discard',{type:'discard',index:selected()},!turn||s.phase!=='discard'||selection.length!==1,'gold-button')}\n else{add('Match selected rank',{type:'pair',index:selected()},!turn||s.phase==='finish-pair'||selection.length!==1,'gold-button');add('Discard second card',{type:'discard',index:selected()},!turn||s.phase!=='finish-pair'||selection.length!==1);add('Turn stock card',{type:'turn'},!turn||s.phase!=='draw')}}\n else if(game==='dominoes'){con");
const candidate=controls(readFileSync('public/room.js','utf8'));
assert.equal(old(draw).turn,true);
const state={game:'pitty-pat',hands:[draw.hand.slice(),[4,5]],discard:[0],stock:[7,8],turn:0,phase:'draw',finished:false};
assert.throws(()=>action(structuredClone(state),0,{type:'turn'}),/matching rank first/);
assert.deepEqual(candidate(draw),{pair:false,discard:false,turn:false});
assert.equal(candidate(draw,[0]).pair,false);
assert.equal(candidate(draw,[1]).pair,true);
action(state,0,{type:'pair',index:1});
assert.equal(state.phase,'finish-pair');
assert.deepEqual(candidate({phase:state.phase,upcard:13,hand:state.hands[0]},[0]),{pair:false,discard:true,turn:false});
action(state,0,{type:'discard',index:0});
assert.equal(state.turn,1);
for(let upcard=0;upcard<52;upcard++)for(let c=0;c<52;c++){
  const s={phase:'draw',upcard,hand:[c]},match=rank(c)===rank(upcard);
  assert.deepEqual(candidate(s,[0]),{pair:match,discard:false,turn:!match});
  assert.deepEqual(candidate(s,[0],false),{pair:false,discard:false,turn:false});
  assert.equal(candidate({...s,phase:'match-new'},[0]).turn,false);
}
assert.equal(candidate({phase:'draw',upcard:null,hand:[0]}).turn,true);
console.log('PITTY_CONTROL_PASS 2704 rank combinations, turn ownership, zero upcard, match-new, server rejection and pair/discard');
