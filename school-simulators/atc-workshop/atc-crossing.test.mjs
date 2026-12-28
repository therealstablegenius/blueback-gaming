import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initial,command,advance,step,status,position,finished,IDS,START,GATE,CLEAR,END,STALE} from './atc-crossing-core.js';
import {createBoard} from './atc-crossing-model.js';
import * as THREE from '../../dist-school-preview/casino-floor/three.module.js';
import {solo} from '../../dist-school-preview/casino-floor/motor-pool.js';
import {LABS} from '../../axiom0-casino/floor/practice3d-specs.js';
import {createRun,moveTo,completeGoal} from '../../axiom0-casino/floor/practice3d-core.js';
const run=(s,n)=>{while(n>0){const k=Math.min(60,n);advance(s,k);n-=k;}return s;};
const req=(s,id)=>assert(command(s,id,'request'));
const inside=t=>t.p>GATE&&t.p<CLEAR;
function invariant(s){
 assert(IDS.every(id=>Number.isInteger(s.tracks[id].p)&&s.tracks[id].p>=START&&s.tracks[id].p<=END));
 assert(!(inside(s.tracks.amber)&&inside(s.tracks.azure)));
 for(const id of IDS)if(inside(s.tracks[id]))assert.equal(s.owner,id);
}
test('baseline reproduction: generic placement permits overlapping model aircraft and credits occupied target',()=>{
 const spec=LABS.atc,s=createRun(spec);assert(moveTo(s,'a',0,7,spec).ok);assert.deepEqual([s.objects.a.x,s.objects.a.z],[s.objects.b.x,s.objects.b.z]);assert.equal(s.collisions,0);
 assert(moveTo(s,'a',-8,-5,spec).ok);assert(moveTo(s,'b',-8,-5,spec).ok);s.selected='b';assert(completeGoal(s,spec).ok);assert.equal(s.step,1);assert.equal(s.collisions,0);
});
test('simultaneous requests reserve exactly one crossing; complete both; bounded ticks',()=>{
 const s=initial();req(s,'amber');req(s,'azure');run(s,48);assert.equal(s.tracks.amber.p,GATE);assert.equal(s.tracks.azure.p,GATE);
 step(s);assert.equal(s.owner,'amber');assert.equal(s.tracks.azure.p,GATE);let completed;
 for(let i=0;i<400;i++){step(s);invariant(s);if(finished(s)){completed=s.tick;break;}}
 assert(completed);assert.equal(s.tracks.amber.p,END);assert.equal(s.tracks.azure.p,END);advance(s,60);assert.equal(s.tick,completed);
});
test('first request wins simultaneous arrivals; later hold retains ownership',()=>{
 const s=initial();req(s,'azure');req(s,'amber');run(s,49);assert.equal(s.owner,'azure');command(s,'azure','hold');let p=s.tracks.azure.p;run(s,60);assert.equal(s.owner,'azure');assert.equal(s.tracks.azure.p,p);assert.equal(s.tracks.amber.p,GATE);req(s,'azure');run(s,200);assert(finished(s));
});
test('synthetic link loss freezes occupied marker, retains owner, rejects phantom restart',()=>{
 const s=initial();req(s,'amber');req(s,'azure');run(s,67);const p=s.tracks.amber.p,seen=s.tracks.amber.seen;assert.equal(s.owner,'amber');command(s,'amber','drop');assert(!command(s,'amber','request'));run(s,STALE+1);assert.equal(status(s,'amber'),'Observation stale · held');assert.equal(s.tracks.amber.seen,seen);assert.equal(s.tracks.amber.p,p);assert.equal(s.tracks.azure.p,GATE);assert.equal(s.owner,'amber');
 command(s,'amber','restore');run(s,60);assert.equal(s.tracks.amber.p,p);assert.equal(s.tracks.amber.requested,false);req(s,'amber');run(s,250);assert(finished(s));
});
test('exact tick replay across arbitrary batch sizes and deterministic faults',()=>{
 const a=initial(),b=initial();for(const s of [a,b]){req(s,'amber');req(s,'azure');}
 for(let i=0;i<49;i++)step(a);advance(b,49);assert.deepEqual(a,b);
 for(const s of [a,b])command(s,'amber','drop');run(a,37);for(let i=0;i<37;i++)step(b);assert.deepEqual(a,b);
 for(const s of [a,b]){command(s,'amber','restore');req(s,'amber');}
 run(a,250);for(let i=0;i<250;i++)step(b);assert.deepEqual(a,b);
});
test('fuzz deterministic crossing invariant over 32 action seeds, 800 ticks each',()=>{
 for(let seed=1;seed<=32;seed++){let n=seed,s=initial();for(let i=0;i<800;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;if((n&7)===0)command(s,IDS[(n>>>4)&1],['request','hold','drop','restore'][(n>>>8)&3]);step(s);invariant(s);}}
});
test('invalid inputs fail before mutating; reset is exact',()=>{
 const s=initial(),original=structuredClone(s);assert(!command(s,'unknown','request'));assert(!command(s,'amber','foo'));for(const x of [-1,61,1.1,Infinity,NaN])assert.throws(()=>advance(s,x));assert.deepEqual(s,original);req(s,'amber');step(s);assert.deepEqual(initial(),original);
});
test('actual original Three geometry follows discrete state, levers, observation and gate; no intersecting AABBs for every successful scenario tick',()=>{
 const board=createBoard(THREE,solo),s=initial(),boxA=new THREE.Box3(),boxB=new THREE.Box3();
 req(s,'amber');req(s,'azure');let maxSpan=0;for(let i=0;i<250&&!finished(s);i++){step(s);board.update(s);board.root.updateMatrixWorld(true);const a=board.tracks.amber,b=board.tracks.azure;
 assert.deepEqual([a.group.position.x,a.group.position.z],position('amber',s.tracks.amber));assert.deepEqual([b.group.position.x,b.group.position.z],position('azure',s.tracks.azure));
 boxA.setFromObject(a.plane);boxB.setFromObject(b.plane);assert(!boxA.intersectsBox(boxB),'model AABB contact at '+s.tick);
 maxSpan=Math.max(maxSpan,boxA.max.x-boxA.min.x,boxA.max.z-boxA.min.z,boxB.max.x-boxB.min.x,boxB.max.z-boxB.min.z);
 if(s.owner)assert(board.tracks[s.owner].arm.rotation.z>1);
 }
 assert(finished(s));assert(maxSpan<6);const f=initial();req(f,'azure');board.update(f);assert(board.tracks.azure.lever.rotation.x<0);command(f,'azure','drop');board.update(f);assert.equal(board.tracks.azure.marker.visible,false);assert(board.tracks.azure.plane.visible);board.dispose();board.dispose();assert(!board.root.parent);
 console.log('actual model maximum axis span',maxSpan);
});
test('school preview links new room without replacing prior entry or Q&A/course content',()=>{
 const base='../../dist-school-preview/casino-floor/',read=p=>readFileSync(new URL(base+p,import.meta.url),'utf8');
 assert(read('index.html').includes('/simulation-lab/atc-crossing.html'));
 const html=read('atc-crossing.html');assert(html.includes('practice3d.html?lab=atc'));assert(html.includes('simkit-atc-replay.html'));assert(!html.includes('data-answer'));assert(html.includes('aria-live="polite"'));assert(html.includes('tabindex="0"'));
});
test('all admissible discrete marker pairs have separated actual geometry envelopes',()=>{
 const board=createBoard(THREE,solo),s=initial();s.tracks.amber.p=0;s.tracks.azure.p=0;board.update(s);board.root.updateMatrixWorld(true);
 const a=new THREE.Box3().setFromObject(board.tracks.amber.plane),b=new THREE.Box3().setFromObject(board.tracks.azure.plane);
 let checked=0,min=Infinity;
 for(let i=START;i<=END;i++)for(let j=START;j<=END;j++){
  if(i>GATE&&i<CLEAR&&j>GATE&&j<CLEAR)continue;
  const dx=Math.max(0,a.min.x+i/4-b.max.x,b.min.x-(a.max.x+i/4)),dz=Math.max(0,a.min.z-(b.max.z+j/4),b.min.z+j/4-a.max.z);
  const gap=Math.hypot(dx,dz);assert(gap>0);min=Math.min(min,gap);checked++;
 }
 board.dispose();console.log('admissible discrete AABB pairs',checked,'minimum horizontal gap',min);
});
test('idle and fault scenarios have a fixed time budget and require reset',()=>{
 const s=initial();for(let i=0;i<400;i++)advance(s,60);assert.equal(s.tick,18000);assert(!command(s,'amber','request'));assert.equal(s.tracks.amber.p,START);assert.equal(initial().tick,0);
});
