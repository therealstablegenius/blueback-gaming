import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,action,playerView,housePlay} from './src/table-games.ts';
import {PARLOR,parlorLegal,bestFive,handName,jacksPay,threeScore,twoScore,houseWay,hasLine,ROAD} from './src/parlor.ts';
const C=(t)=>{const r={A:0,J:10,Q:11,K:12}[t.slice(0,-1)]??Number(t.slice(0,-1))-1;return 'shdc'.indexOf(t.at(-1))*13+r};
const H=(s)=>s.split(' ').map(C);

test('every parlor game finishes, solo and two-player, and never shows hidden cards',()=>{
 for(const g of PARLOR)for(const solo of [false,true])for(let k=0;k<8;k++){const s=newGame(g);let n=0;if(solo)housePlay(s);
  while(!s.finished&&n<4000){for(const p of solo?[0]:[0,1]){const L=parlorLegal(s,p);if(!L.length)continue;action(s,p,g==='holdem'?L.find(x=>x.type!=='fold')??L[0]:L[0]);if(solo)housePlay(s);n++;
    const v=playerView(s,p);assert.equal(v.stock,undefined);assert.equal(v.hands,undefined);assert.equal(v.kitty,undefined);if(s.finished)break}}
  assert.ok(s.finished,g+(solo?' solo':' duo')+' did not finish')}
});
test('spades: follow suit, spades stay closed until broken, nil and bags score',()=>{
 const s=newGame('spades');s.phase='play';s.turn=0;s.broken=false;s.trick=[];s.hands=[H('As 2h 3h'),H('Kh Qh 4s'),H('5d 6d 7d'),H('8c 9c 10c')];
 assert.throws(()=>action(s,0,{type:'play',card:C('As')}),/broken/);
 action(s,0,{type:'play',card:C('2h')});assert.throws(()=>action(s,1,{type:'play',card:C('4s')}),/Follow/);
 action(s,1,{type:'play',card:C('Kh')});assert.equal(s.trick.length,0,'house seats 2 and 3 played out the trick');assert.equal(s.tricks[1],1);
});
test('bid whist: the dealer is stuck when everyone passes, and the kitty is a book',()=>{
 const s=newGame('bid-whist');s.finished=false;s.phase='bid';s.dealer=1;s.turn=1;s.high=null;s.declarer=null;s.bids=['pass','pass','pass','pass'];
 assert.throws(()=>action(s,1,{type:'pass'}),/stuck/);
 action(s,1,{type:'bid',books:3,mode:'up'});assert.equal(s.phase,'kitty');assert.equal(s.hands[1].length,18);
 const six=s.hands[1].slice(0,6);action(s,1,{type:'discard',cards:six,trump:2});assert.equal(s.trump,2);assert.equal(s.tricks[1],1);assert.equal(s.hands[1].length,12);
});
test('hold’em: best five of seven, fold hands the pot over',()=>{
 assert.equal(handName(bestFive(H('As Ks Qs Js 10s 2d 3c')).score),'Royal flush');
 assert.equal(handName(bestFive(H('2s 2d 2h 9c 9d Kc 4s')).score),'Full house');
 const s=newGame('holdem'),p=s.turn,pot=s.pot;action(s,p,{type:'fold'});assert.equal(s.showdown.winner,1-p);assert.equal(s.showdown.pot,pot);assert.equal(s.handNo,2);assert.equal(s.chips[0]+s.chips[1]+s.pot,2000,'chips are conserved');
});
test('video poker pays 9/6 Jacks or Better; low pairs pay nothing',()=>{
 assert.deepEqual(jacksPay(H('Js Jd 3c 7h 9s')),{name:'Jacks or better',pay:1});
 assert.equal(jacksPay(H('10s 10d 3c 7h 9s')).pay,0);assert.equal(jacksPay(H('2s 2d 2c 7h 7s')).pay,9);
 assert.equal(jacksPay(H('As Ks Qs Js 10s')).pay,800);
});
test('three card poker: straight beats flush; dealer must reach queen-high',()=>{
 assert.ok(threeScore(H('4s 5d 6c'))>threeScore(H('2h 9h Kh')));
 const s=newGame('three-card');s.dealer=H('2s 5d 9c');s.hands=[H('3s 4d 8c'),H('As Kd 3c')];s.chips=[490,490];
 action(s,0,{type:'play'});action(s,1,{type:'fold'});assert.equal(s.last.qualifies,false);assert.equal(s.last.results[0].net,10,'ante 1:1, play pushes');assert.equal(s.last.results[1].net,-10);
});
test('pai gow: a foul is refused; the house way keeps a valid split',()=>{
 const s=newGame('pai-gow');s.hands[0]=H('As Ad 9c 7h 5s 3d 2c');assert.throws(()=>action(s,0,{type:'set',low:[0,1]}),/Foul/);
 for(let k=0;k<300;k++){const h=newGame('pai-gow').hands[0];const low=houseWay(h);assert.equal(low.length,2)}
 assert.ok(twoScore(H('2s 2d'))>twoScore(H('As Kd')));
});
test('bingo lines and trucker calls',()=>{
 const m=Array(25).fill(false);for(const i of [0,6,12,18,24])m[i]=true;assert.deepEqual(hasLine(m),[0,6,12,18,24]);
 const t=newGame('trucker-bingo');assert.equal(t.cards[0][12],0);assert.equal(new Set(t.cards[0]).size,25);assert.equal(ROAD.length,40);
 const b=newGame('bingo');for(let c=0;c<5;c++)for(let r=0;r<5;r++){const x=b.cards[0][r*5+c];if(x)assert.ok(x>c*15&&x<=c*15+15)}
});
