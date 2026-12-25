import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allRoutes } from '../../public/genine/routes.js';
import { makeRun,step } from '../../public/genine/core.js';
import { SCENES } from '../../public/genine/scenes.js';
import { beginScene,currentBeat,playScene,shiftActor,cutToRoad,freezeFrame,resumeFrame,recordings } from '../../public/genine/direction.js';

test('each road starts in an interactive performance and enters a moving car without another click',()=>{
 assert.equal(SCENES.length,81);
 assert.equal(new Set(SCENES.map(s=>s.place)).size,13);
 assert.equal(SCENES.flatMap(s=>s.beats).length,293);
 for(const route of allRoutes()){
  const r=makeRun(route.chapterId,route.routeNumber);
  beginScene(r);assert.equal(r.phase,'scene');
  shiftActor(r,1);playScene(r,.08);
  assert.ok(r.stageTime>0&&r.stageX>0);
  const seen=new Set();
  for(let i=0;i<200&&r.phase==='scene';i++){
   const b=currentBeat(r);seen.add(b.index);
   assert.ok(b.speaker&&b.text&&b.action&&b.role);
   assert.ok(b.progress>=0&&b.progress<=1);
   playScene(r,.25);
  }
  assert.equal(seen.size,r.scene.beats.length);assert.equal(r.phase,'drive');
  assert.ok(r.speed>0);step(r,.05);assert.ok(r.z>0);assert.equal(r.route.key,route.key);
 }
});
test('pause preserves motion and line, skip advances once, brake cannot stay down',()=>{
 const r=makeRun(1);beginScene(r);
 for(let i=0;i<12;i++)playScene(r,.5);
 const live=currentBeat(r);assert.equal(live.action,'bid');
 freezeFrame(r);playScene(r,.5);assert.deepEqual(currentBeat(r),live);
 assert.equal(cutToRoad(r),false);resumeFrame(r);assert.deepEqual(currentBeat(r),live);
 assert.ok(cutToRoad(r));assert.equal(cutToRoad(r),false);
 r.braking=true;freezeFrame(r);assert.equal(r.braking,false);resumeFrame(r);assert.equal(r.phase,'drive');
});
test('auction voice files and preview are shipped without automatic playback before the warning',()=>{
 const bytes=name=>readFileSync(new URL('../../public/genine/'+name,import.meta.url));
 assert.deepEqual(SCENES[0].beats.map(b=>b.action),['warn','bid','hammer','recoil']);
 for(const clip of recordings)assert.ok(bytes('voices/'+clip+'.mp3').length>25000);
 assert.equal(bytes('the-auction.mp4').toString('ascii',4,8),'ftyp');
 const html=bytes('index.html').toString();
 assert.match(html,/id="withVoice"> Play with sound/);
 assert.match(html,/href="\.\/the-auction\.mp4"/);
 assert.doesNotMatch(html,/<(video|audio)\b/i);
});

test('a slow frame cannot skip the first syllable of a recorded line',()=>{
 const r=makeRun(1);beginScene(r);
 const shots=new Set([0]);
 for(let i=0;i<70&&r.phase==='scene';i++){
  const b=playScene(r,.47);
  if(b&&!shots.has(b.index)){
   assert.equal(b.t,0);assert.equal(b.progress,0);shots.add(b.index);
  }
 }
 assert.equal(shots.size,4);assert.equal(r.phase,'drive');
});
