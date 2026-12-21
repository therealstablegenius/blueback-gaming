// The 3D table: where cards and tiles sit, and that only real changes animate.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync('graphics/table-layout.js','utf8');
const L=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const all=[];for(let i=0;i<=6;i++)for(let j=i;j<=6;j++)all.push([i,j]);
const at=(game,state,selection=[],wpx=360,hpx=200)=>{const need=L.stageHeight(game,(state.hand||[]).length,wpx),H=Math.max(hpx,need||0),size=L.tableSize(game,wpx/H),px=Math.min(wpx/size.w,H/size.h);return {items:L.layout({game,s:state,p:0,selection,size,px}),size,px}};
const inside=({items,size})=>items.every(i=>Math.abs(i.x)+(Math.abs(i.rot||0)>1?i.h:i.w)/2<=size.w/2+.02&&Math.abs(i.y)+(Math.abs(i.rot||0)>1?i.w:i.h)/2<=size.h/2+.02);
test('a new version or a selection never deals again; only real changes animate',()=>{
 const s={hand:[0,25],dealer:[12,null]},a=at('blackjack',s).items,none={deal:[],gone:[],flip:[],move:[],roll:[]};
 assert.deepEqual(L.diff(a,at('blackjack',{...s,message:'x'}).items),none);
 const sel=L.diff(a,at('blackjack',s,[1]).items);assert.deepEqual([sel.deal,sel.flip,sel.move],[[],[],['h25']]);
 assert.deepEqual(L.diff(a,at('blackjack',{hand:[0,25,40],dealer:[12,null]}).items).deal,['h40']);
 const end=L.diff(a,at('blackjack',{hands:[[0,25],[3,4]],dealer:[12,30,7]}).items);assert.deepEqual([end.flip,end.deal],[['d1'],['d2']]);
 const d0=at('craps',{dice:[1,2],rolls:1}).items;assert.deepEqual(L.diff(d0,at('craps',{dice:[1,2],rolls:2}).items).roll,['die0','die1']);
});
test('a played domino is the same tile, moved from your hand to the chain',()=>{
 const a=at('dominoes',{hand:[[1,2],[2,3]],board:[[5,1]]}).items,d=L.diff(a,at('dominoes',{hand:[[2,3]],board:[[5,1],[1,2]]}).items);
 assert.ok(d.move.includes('t12')&&!d.deal.length&&!d.gone.length);
});
test('the chain touches end to end, turns at the edge, and stays on the table up to all 28 tiles',()=>{
 for(const n of [1,2,7,15,28]){const c=L.chain(all.slice(0,n),{w:4.85,y:.6,h:1.2});assert.equal(c.length,n);for(const t of c)assert.ok(Math.abs(t.x)+(t.dbl?t.w:t.h)/2<=4.85/2+.02);
  for(let i=1;i<n;i++)if(c[i].row===c[i-1].row){const g=Math.abs(c[i].x-c[i-1].x)-((c[i].dbl?c[i].w:c[i].h)+(c[i-1].dbl?c[i-1].w:c[i-1].h))/2;assert.ok(g>=-1e-6&&g<.05)}}
});
test('hands stay thumb-sized on a narrow phone and everything stays on the felt',()=>{
 for(const w of [320,360,390,680])for(const n of [1,5,7,10,14,18]){const r=at('dominoes',{hand:all.slice(0,n),board:all.slice(18,24)},[],w);assert.ok(inside(r),`dominoes ${n} at ${w}`);const t=r.items.find(i=>i.pick!==undefined);if(n<=18&&w>=360)assert.ok(t.w*r.px>=40,`${n} tiles at ${w}px: ${(t.w*r.px).toFixed(1)}`)}
 for(const n of [5,7,13]){const r=at('spades',{hand:Array.from({length:n},(_,i)=>i)},[],360);assert.ok(inside(r));assert.ok(r.items[0].step*r.px>=40,`${n} cards: ${(r.items[0].step*r.px).toFixed(1)}`)}
});
test('blackjack shows the dealer and you; only your own cards can be picked, and hidden cards stay hidden',()=>{
 const {items}=at('blackjack',{hand:[0,25],dealer:[12,null]});assert.deepEqual(items.map(i=>[i.key,i.v,i.pick]),[['d0',12,undefined],['d1',null,undefined],['h0',0,0],['h25',25,1]]);assert.ok(items[0].y>0&&items[2].y<0);
 const js=readFileSync('graphics/table.js','utf8');assert.match(js,/webglcontextrestored/);assert.match(js,/reduce\.matches\?0:ms/);assert.match(readFileSync('public/stage.css','utf8'),/\.lost3d \.stage\{display:none\}/);
});
