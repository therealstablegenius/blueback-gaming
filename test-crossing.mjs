import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir = mkdtempSync(join(tmpdir(), 'cx-'));
writeFileSync(join(dir, 'core.mjs'), readFileSync('axiom0-casino/floor/crossing-core.js', 'utf8'));
const C = await import(pathToFileURL(join(dir, 'core.mjs')).href);

function bot(seed, careless) {
  const s = new C.Swim(seed); let rested = false;
  for (let i = 0; i < 40000 && s.state === 'swimming'; i++) {
    const goal = (!rested && s.d < C.SHIP_U + 10) ? C.SHIP_SIDE_X : 0; let steer = careless ? 0 : Math.sign(goal - s.x) * Math.min(1, Math.abs(goal - s.x) / 60), dive = false;
    if (!careless) for (const h of s.hazards) { const dd = h.d - s.d, dx = h.x - s.x; if (dd > 0 && dd < 30) { if (h.kind === 'boat') { if (Math.abs(dx) < 30) dive = true; } else if (Math.abs(dx) < 8) steer = dx > 0 ? -1 : 1; } }
    if (!careless && s.nearShip() && !rested) { s.rest(8); rested = true; }
    s.update(0.05, {stroke: 1, steer, dive, sprint: s.stamina > 50, feed: s.stamina < 40});
  }
  return s;
}
test('a careful swimmer who dodges, dives under boats, feeds and rests aboard can finish', () => {
  let wins = 0; for (let seed = 1; seed <= 8; seed++) if (bot(seed, false).state === 'won') wins++;
  assert.ok(wins >= 7, 'wins ' + wins);
});
test('a careless swimmer who never steers does not finish', () => {
  let wins = 0; for (let seed = 1; seed <= 8; seed++) if (bot(seed, true).state === 'won') wins++;
  assert.ok(wins <= 1, 'wins ' + wins);
});
test('the tide carries a swimmer who never corrects past the landing', () => {
  const s = new C.Swim(3); s.hazards = [];
  for (let i = 0; i < 60000 && s.state === 'swimming'; i++) s.update(0.05, {stroke: 1, sprint: true});
  assert.equal(s.state, 'lost');
});
test('diving passes under a boat; surface contact hurts', () => {
  const a = new C.Swim(1), b = new C.Swim(1);
  for (const s of [a, b]) { s.hazards = [{kind: 'boat', id: 0, dead: false, d: 20, x: 0, r: 4.5, len: 12, dmg: 34, slow: 1, vx: 0, vd: 0}]; s.d = 18; }
  for (let i = 0; i < 40; i++) { a.update(0.05, {stroke: 1, dive: true}); b.update(0.05, {stroke: 1}); }
  assert.equal(a.health, 100); assert.ok(b.health < 100);
});
test('facts arrive in order and the ship can be boarded only near its ladder', () => {
  const s = new C.Swim(1); s.hazards = []; const seen = [];
  for (let i = 0; i < 30000 && s.state === 'swimming'; i++) for (const e of s.update(0.05, {stroke: 1, steer: -Math.sign(s.x)})) if (e.type === 'fact') seen.push(e.fact.km);
  assert.deepEqual(seen, [...seen].sort((x, y) => x - y)); assert.ok(seen.length >= 8);
  const t = new C.Swim(1); assert.equal(t.nearShip(), false); t.d = C.SHIP_U; t.x = C.SHIP_SIDE_X; assert.equal(t.nearShip(), true);
});
test('the 500 lb challenge: nine bars, windows narrow, a perfect lifter clears it, a sloppy one stalls', () => {
  assert.equal(C.LIFT_STEPS.at(-1), 500); assert.ok(C.liftWindow(500) < C.liftWindow(135));
  const good = new C.LiftChallenge(); for (let i = 0; i < 200 && !good.done; i++) good.rep(0.5);
  assert.ok(good.done); assert.equal(good.best, 500);
  const bad = new C.LiftChallenge(); for (let i = 0; i < 50; i++) bad.rep(i % 2 ? 0.1 : 0.9);
  assert.equal(bad.weight, 135);
});
test('the ship: 300 cabins, 600 people with lives, crowds move through the day, three theaters, default queues are real links', () => {
  const ps = C.makePassengers(7, 600);
  assert.equal(ps.length, 600); assert.ok(Math.max(...ps.map((p) => p.cabin)) === 300); assert.ok(ps.every((p) => p.story && p.job && p.home));
  const night = C.crowd(ps, 3), lunch = C.crowd(ps, 12.5), eve = C.crowd(ps, 21);
  assert.ok(night.cabin > 590); assert.ok(lunch.buffet > 200); assert.ok(eve.comedy > 50 && eve.t1 + eve.t2 + eve.t3 > 100);
  assert.equal(C.THEATERS.length, 3); assert.equal(C.STAFF.length, 8);
  for (const [k, list] of Object.entries(C.DEFAULT_LINKS)) { assert.ok(list.length >= 3, k); for (const u of list) assert.match(u, /^https:\/\/www\.youtube\.com\/(watch\?v=[\w-]{11}|playlist\?list=[\w-]+)$/); }
});

// CPU-only regression on the actual original articulated 3D rig.
import {parse} from 'acorn';
import * as THREE from 'three';

const source=readFileSync(new URL('./axiom0-casino/floor/crossing.js',import.meta.url),'utf8');
const ast=parse(source,{ecmaVersion:'latest',sourceType:'module'});
const getFn=name=>{
  const node=ast.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);
  assert.ok(node);return source.slice(node.start,node.end);
};
const begin=source.indexOf('const swimmer=new THREE.Group()'),end=source.indexOf('function poseSwimmer',begin);
assert.ok(begin>=0&&end>begin);
function rig(){
  // Exact scene rig and pose function; no WebGL, renderer or browser simulation.
  const motion={matches:false};
  return new Function('THREE','motion',`
    const mat=(color,roughness,options={})=>new THREE.MeshStandardMaterial({color,roughness,...options});
    const boxGeo=new THREE.BoxGeometry(1,1,1),sphereGeo=new THREE.SphereGeometry(1,10,7),dark=mat(0x253039,.9);
    ${getFn('part')}\n${getFn('pivot')}\n${source.slice(begin,end)}\n${getFn('poseSwimmer')}
    return {swimmer,swimRig,poseSwimmer,motion};
  `)(THREE,motion);
}
function armPoint(r,i){
  r.swimmer.updateMatrixWorld(true);
  const {shoulder,elbow}=r.swimRig.arms[i];
  return r.swimRig.trunk.worldToLocal(elbow.localToWorld(new THREE.Vector3(0,0,.42)))
    .sub(shoulder.position);
}
const angles=r=>[r.swimRig.trunk,r.swimRig.head,...r.swimRig.arms.flatMap(x=>[x.shoulder,x.elbow]),...r.swimRig.legs.flatMap(x=>[x.hip,x.knee])].map(o=>o.quaternion.toArray());
test('both actual hands reach forward, finish aft, pull down and recover above shoulder',t=>{
  const r=rig(),bounds=[0,1].map(()=>({minY:Infinity,maxY:-Infinity,minZ:Infinity,maxZ:-Infinity}));
  let opposed=0;
  for(let i=0;i<240;i++){
    r.poseSwimmer(1/120,1,false,false,0);
    const pts=[0,1].map(a=>armPoint(r,a));
    if(i<40)continue;
    if(pts[0].y*pts[1].y<0)opposed++;
    pts.forEach((p,a)=>{const b=bounds[a];b.minY=Math.min(b.minY,p.y);b.maxY=Math.max(b.maxY,p.y);b.minZ=Math.min(b.minZ,p.z);b.maxZ=Math.max(b.maxZ,p.z);});
  }
  t.diagnostic(JSON.stringify(bounds));
  for(const b of bounds){assert.ok(b.minY<-.58&&b.maxY>.58&&b.minZ<-.65&&b.maxZ>.65,JSON.stringify(b));}
  assert.ok(opposed>150,opposed);
});
test('wrap and stroke/sprint/idle transitions do not snap joints',t=>{
  const r=rig();let previous=new THREE.Quaternion();let max=0;
  for(let i=0;i<480;i++){
    r.poseSwimmer(1/60,i<50||i>430?0:1,i>200&&i<360,false,0);
    const q=r.swimRig.arms[0].shoulder.quaternion;
    max=Math.max(max,previous.angleTo(q));previous.copy(q);
  }
  t.diagnostic('Maximum shoulder quaternion step (radians): '+max);
  assert.ok(max<.8,max);
  assert.ok(r.swimRig.phase>=0&&r.swimRig.phase<2*Math.PI);
});
test('motion preference freezes optional joint movement while retaining steer and dive cues',()=>{
  const r=rig();for(let i=0;i<90;i++)r.poseSwimmer(1/60,1,false,false,0);
  r.motion.matches=true;r.poseSwimmer(1/60,1,true,false,0);
  const before=angles(r);
  for(let i=0;i<120;i++)r.poseSwimmer(1/60,1,true,false,0);
  angles(r).forEach((a,i)=>assert.ok(new THREE.Quaternion(...a).angleTo(new THREE.Quaternion(...before[i]))<1e-6));
  r.poseSwimmer(1/60,1,true,true,1);
  assert.equal(r.swimmer.rotation.y,-.26);assert.equal(r.swimmer.rotation.x,-.12);
});
test('normal and sprint phase progress independent of frame rate',()=>{
  for(const sprint of [false,true]){
    const a=rig(),b=rig();
    for(let i=0;i<60;i++)a.poseSwimmer(1/60,1,sprint,false,0);
    for(let i=0;i<30;i++)b.poseSwimmer(1/30,1,sprint,false,0);
    assert.ok(Math.abs(a.swimRig.phase-b.swimRig.phase)<1e-10);
    assert.ok(a.swimRig.arms[0].shoulder.quaternion.angleTo(b.swimRig.arms[0].shoulder.quaternion)<.16);
  }
});
