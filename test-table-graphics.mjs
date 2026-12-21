// Display-only layout helpers for the 3D table stage (graphics/table-layout.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {WHEEL,wheelAngle,pocketAtTop,bjTotal,dominoEnds,layoutTray,columnOffsets,snakeChain,crapsSpot,CRAPS} from './graphics/table-layout.js';

test('roulette wheel has all 37 pockets once and every number aligns under the pointer',()=>{
  assert.equal(WHEEL.length,37);
  assert.deepEqual([...WHEEL].sort((a,b)=>a-b),Array.from({length:37},(_,i)=>i));
  for(let n=0;n<=36;n++){
    assert.equal(pocketAtTop(wheelAngle(n)),n,`pocket ${n}`);
    // Extra full spins before landing must not change the pocket shown.
    assert.equal(pocketAtTop(wheelAngle(n)+Math.PI*2*5),n);
    // Small render jitter stays inside the same pocket.
    assert.equal(pocketAtTop(wheelAngle(n)+0.06),n);
  }
});

test('blackjack felt totals count aces soft or hard',()=>{
  assert.deepEqual(bjTotal([0,12]),{total:21,soft:true,natural:true}); // A + K
  assert.deepEqual(bjTotal([0,8,9]),{total:20,soft:false,natural:false}); // A 9 10 -> hard 20
  assert.equal(bjTotal([0,13]).total,12); // A A
  assert.equal(bjTotal([4,5]).total,11);
});

test('large hands keep item size and scroll instead of shrinking',()=>{
  const fit=layoutTray(4,.5,.05,4);
  assert.equal(fit.overflow,false);
  const big=layoutTray(20,.5,.05,4);
  assert.equal(big.overflow,true);
  assert.ok(big.max>0);
  assert.ok(Math.abs((big.xs[1]-big.xs[0])-.55)<1e-9,'step is unchanged');
});

test('solitaire columns tuck face-down cards and compress only when needed',()=>{
  const ys=columnOffsets([true,true,false,false],{down:.1,up:.3,avail:10});
  assert.deepEqual(ys.map(y=>+y.toFixed(3)),[0,.1,.2,.5]);
  const tight=columnOffsets(Array(13).fill(false),{down:.1,up:.3,avail:1.2});
  assert.ok(Math.abs(tight.at(-1)-1.2)<1e-9);
});

test('domino chain keeps both playable ends and joins matching pips',()=>{
  const board=[[6,6],[6,3],[3,1],[1,1],[1,5],[5,2],[2,2],[2,4],[4,0],[0,0],[0,6],[6,5]];
  assert.deepEqual(dominoEnds(board),[6,5]);
  const c=snakeChain(board,{width:3,height:2});
  assert.equal(c.tiles.length,board.length);
  assert.equal(c.left.value,6);
  assert.equal(c.right.value,5);
  assert.ok(c.rows>1,'long chain wraps');
  for(const t of c.tiles)assert.ok(Math.abs(t.x)<=1.5+1e-9,'tile stays in width');
  assert.deepEqual(snakeChain([],{width:3,height:2}).left,null);
});

test('craps puck and bets land in their printed regions',()=>{
  const LW=1,LH=1,inBox=([x0,y0,x1,y1],p)=>p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1;
  assert.ok(inBox(CRAPS.dc,crapsSpot('puck',null,LW,LH)),'OFF puck in dont-come');
  for(const n of CRAPS.points)assert.ok(inBox(CRAPS.numbers,crapsSpot('puck',n,LW,LH)),`puck on ${n}`);
  assert.ok(inBox(CRAPS.pass,crapsSpot('pass',null,LW,LH)));
  assert.ok(inBox(CRAPS.field,crapsSpot('field',null,LW,LH)));
  assert.ok(inBox(CRAPS.props,crapsSpot('hard8',null,LW,LH)));
});
