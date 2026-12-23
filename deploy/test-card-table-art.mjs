import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cardTableLayout,cardPips} from '../graphics/card-table-art.js';
test('all number cards have exactly the printed number of pips',()=>{
 for(let n=1;n<=10;n++){const points=cardPips(n);assert.equal(points.length,n);assert.equal(new Set(points.map(p=>p.join(','))).size,n);}
 for(const n of [11,12,13])assert.deepEqual(cardPips(n),[]);
});
test('Baccarat hands remain separate, ordered and public; initial room has no guessed cards',()=>{
 assert.deepEqual(cardTableLayout('baccarat',{picks:[null,null]},0),[]);
 const state={player:[0,8,14],banker:[26,38,51],totals:[0,1]};
 const prior=JSON.stringify(state),a=cardTableLayout('baccarat',state,0);
 assert.deepEqual(a.map(c=>c.value),[0,8,14,26,38,51]);
 assert(a.slice(0,3).every(c=>c.x<0));assert(a.slice(3).every(c=>c.x>0));
 assert.equal(JSON.stringify(state),prior);
 assert.equal(cardTableLayout('baccarat',undefined,0).length,4);
});
test('poker projection preserves source order and selection index, hides unknown cards',()=>{
 const state={hand:[51,0,26,13,9],opponentCount:5};
 const prior=JSON.stringify(state);const a=cardTableLayout('poker',state,0,[1,4]);
 assert.deepEqual(a.map(c=>c.value),state.hand);assert.deepEqual(a.filter(c=>c.selected).map(c=>c.index),[1,4]);assert.equal(JSON.stringify(state),prior);
 assert.deepEqual(cardTableLayout('poker',{hand:[51,null,26]},0).map(c=>c.index),[0,2]);
 assert.deepEqual(cardTableLayout('poker',{locked:[true,false]},0),[]);
 assert.deepEqual(cardTableLayout('poker',{hands:[[0,1],[26,27]]},1).map(c=>c.value),[26,27]);
});
