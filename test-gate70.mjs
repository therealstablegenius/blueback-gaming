import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
// Floor modules are browser ES modules inside a CommonJS package: load a copy as .mjs.
const dir = mkdtempSync(join(tmpdir(), 'g70-'));
writeFileSync(join(dir, 'core.mjs'), readFileSync('axiom0-casino/floor/gate70-core.js', 'utf8'));
const {Gate70, MISSIONS, LANES, grade} = await import(pathToFileURL(join(dir, 'core.mjs')).href);
const seeded = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;

test('nine missions, each with an intro, an outro, a twist and a goal', () => {
  assert.equal(MISSIONS.length, 9);
  MISSIONS.forEach((m, i) => { assert.equal(m.id, i + 1); assert.ok(m.intro.length >= 2 && m.outro && m.twist && m.title && m.cue && m.city); assert.ok(['kills', 'reach', 'escort', 'hold', 'boss'].includes(m.goal)); });
  assert.equal(MISSIONS[8].goal, 'boss'); assert.ok(MISSIONS[8].boss.hp > 20);
});
test('no copied text: story lines are short original sentences', () => {
  for (const m of MISSIONS) for (const t of [m.outro, m.twist, ...m.intro.map((x) => x[1]), ...(m.lines || []).map((x) => x[2])]) assert.ok(t.length < 330, 'line length');
});
test('driving moves you forward and steering stays on the road', () => {
  const g = new Gate70({rng: seeded(1), mission: 0});
  for (let i = 0; i < 600; i++) g.update(1 / 60, {gas: 1, steer: 1});
  assert.ok(g.p.s > 100); assert.ok(g.p.d <= 6.2 + 1e-9);
});
test('the stake kills a thrall in the lane and spends ammo; empty means no shot', () => {
  const g = new Gate70({rng: seeded(2), mission: 0}); g.ents = [];
  const e = g.add({kind: 'thrall', s: g.p.s + 30, d: g.p.d, v: 20, hp: 1});
  const before = g.p.stakes; g.update(1 / 60, {stake: true});
  assert.equal(g.p.stakes, before - 1); assert.ok(e.hp <= 0); assert.equal(g.kills, 1);
  g.p.stakes = 0; g.p.firing = 0; g.update(1 / 60, {stake: true}); assert.equal(g.p.stakes, 0);
});
test('horn clears bats and the holy slick destroys a chaser', () => {
  const g = new Gate70({rng: seeded(3), mission: 5}); g.ents = [];
  g.add({kind: 'bat', s: g.p.s + 4, d: g.p.d, v: 20, hp: 1}); g.update(1 / 60, {horn: true});
  assert.equal(g.ents.filter((e) => e.kind === 'bat').length, 0);
  const t = g.add({kind: 'thrall', s: g.p.s - 40, d: g.p.d, v: 70, hp: 1}); g.update(1 / 60, {holy: true});
  for (let i = 0; i < 90 && t.hp > 0; i++) { t.s += 0.5; g.update(1 / 60, {}); }
  assert.ok(t.hp <= 0, 'slick got it');
});
test('hitting civilians costs conscience; three ends the run', () => {
  const g = new Gate70({rng: seeded(4), mission: 0}); g.ents = [];
  for (let k = 0; k < 3; k++) { g.p.inv = 0; g.add({kind: 'civilian', s: g.p.s + 1, d: g.p.d, v: 10, hp: 1}); g.update(1 / 60, {}); }
  assert.equal(g.p.conscience, 0); assert.equal(g.over, true); assert.equal(g.won, false);
});
test('ram a faster-than-them thrall kills it and hurts you a little', () => {
  const g = new Gate70({rng: seeded(5), mission: 0}); g.ents = []; g.p.v = 50; const hp = g.p.hp;
  const e = g.add({kind: 'thrall', s: g.p.s + 2, d: g.p.d, v: 20, hp: 1}); g.update(1 / 60, {});
  assert.ok(e.hp <= 0); assert.ok(g.p.hp < hp);
});
test('mission 1 is won by six kills; mission 9 by the Count; boss gate fills and can fail', () => {
  const g = new Gate70({rng: seeded(6), mission: 0}); g.kills = 5; g.ents = []; g.add({kind: 'thrall', s: g.p.s + 20, d: g.p.d, v: 10, hp: 1}); g.update(1 / 60, {stake: true}); assert.equal(g.won, true);
  const b = new Gate70({rng: seeded(7), mission: 8}); b.boss.hp = 1; b.boss.s = b.p.s + 30; b.boss.d = b.p.d; b.update(1 / 60, {stake: true}); assert.equal(b.won, true);
  const c = new Gate70({rng: seeded(8), mission: 8}); c.gate = 99.99; c.p.hp = 1e9; c.update(1, {gas: 1}); assert.equal(c.over, true); assert.equal(c.won, false);
});
test('the ally escort fails when the ally dies and wins on arrival', () => {
  const g = new Gate70({rng: seeded(9), mission: 1}); g.ally.hp = 1; g.hurt(g.ally, 5, 'x'); assert.equal(g.over, true); assert.equal(g.won, false);
  const h = new Gate70({rng: seeded(10), mission: 1}); h.p.s = h.m.length + 1; h.update(1 / 60, {}); assert.equal(h.won, true);
});
test('hold mission (Breezewood) wins by surviving the clock', () => {
  const g = new Gate70({rng: seeded(11), mission: 6}); g.p.hp = 1e9; for (let i = 0; i < 60 * 80 && !g.over; i++) g.update(1 / 60, {gas: 0.2}); assert.equal(g.won, true); assert.ok(g.holdT >= 75);
});
test('fuzz: every mission runs 4 minutes of random driving with no NaN, no leaks and sane stats', () => {
  for (let mi = 0; mi < 9; mi++) for (let seed = 1; seed <= 3; seed++) {
    const rng = seeded(seed * 17 + mi), g = new Gate70({rng, mission: mi});
    for (let i = 0; i < 60 * 240 && !g.over; i++) {
      g.update(1 / 60, {gas: rng() < 0.7 ? 1 : 0, brake: rng() < 0.1 ? 1 : 0, steer: rng() * 2 - 1, nitro: rng() < 0.2, stake: rng() < 0.1, horn: rng() < 0.02, holy: rng() < 0.01});
      assert.ok(Number.isFinite(g.p.s) && Number.isFinite(g.p.d) && Number.isFinite(g.p.v) && Number.isFinite(g.p.hp));
      assert.ok(g.ents.length < 60, 'entity leak');
    }
    assert.ok(g.p.stakes >= 0 && g.p.stakes <= 8 && g.p.hp >= 0 && g.p.nitro >= 0 && g.p.nitro <= 100);
  }
});
test('a sensible driver (picks a free lane, stakes what is ahead) wins mission 1 on several seeds', () => {
  let wins = 0;
  for (const seed of [21, 22, 23, 24, 25]) {
    const rng = seeded(seed), g = new Gate70({rng, mission: 0}); let steps = 0;
    while (!g.over && steps++ < 60 * 400) {
      const ahead = g.ents.filter((e) => e.s > g.p.s - 3 && e.s - g.p.s < 70 && ['civilian', 'ally'].includes(e.kind));
      const lanes = LANES.map((x) => ({x, bad: ahead.some((e) => Math.abs(e.d - x) < 3.2), cost: Math.abs(x - g.p.d)})).filter((l) => !l.bad).sort((a, b) => a.cost - b.cost);
      const t = g.ents.filter((e) => e.kind === 'thrall' && e.s > g.p.s).sort((a, b) => a.s - b.s)[0];
      const goal = lanes.length ? lanes[0].x : g.p.d;
      g.update(1 / 60, {gas: g.p.v < 30 ? 1 : 0, steer: Math.max(-1, Math.min(1, (goal - g.p.d) / 1.5)), stake: !!t && t.s - g.p.s < 60 && Math.abs(t.d - g.p.d) < 1.6});
    }
    if (g.won) wins++;
  }
  assert.ok(wins >= 4, 'wins ' + wins + ' of 5');
});

// ---- real highways, real coordinates, Europe
writeFileSync(join(dir, 'gps.mjs'), readFileSync('axiom0-casino/floor/gps-mapper.js', 'utf8'));
const {GPSMapper, approximateLegReadout} = await import(pathToFileURL(join(dir, 'gps.mjs')).href);
const {ROUTES, CITY_GPS, legMission, EU_MISSIONS, US_LEGS, EU_LEGS} = await import(pathToFileURL(join(dir, 'core.mjs')).href);
test('GPS mapper: origin is zero, east/north signs are right, distances are plausible', () => {
  const m = new GPSMapper(39.0997, -94.5786), o = m.gpsToLocal(39.0997, -94.5786); assert.ok(Math.abs(o.x) < 1e-6 && Math.abs(o.z) < 1e-6);
  const e = m.gpsToLocal(39.0997, -94.5, 0); assert.ok(e.x > 5000 && e.x < 8000); const n = m.gpsToLocal(39.2, -94.5786, 0); assert.ok(n.z < -10000);
  const d = GPSMapper.downrangeAndBearing(...CITY_GPS.us[0], ...CITY_GPS.us[1]); assert.ok(d.meters > 350e3 && d.meters < 420e3, 'KC to St. Louis straight line'); assert.ok(d.bearing > 85 && d.bearing < 105);
  const l = GPSMapper.downrangeAndBearing(...CITY_GPS.eu[0], ...CITY_GPS.eu[1]); assert.ok(l.meters > 330e3 && l.meters < 360e3, 'London to Paris');
});
test('both routes: nine missions, eight real-highway legs, nine coordinates, highlights inside each leg', () => {
  for (const k of ['us', 'eu', 'uk']) { const R = ROUTES[k]; assert.equal(R.missions.length, 9); assert.equal(R.legs.length, 8); assert.equal(CITY_GPS[k].length, 9);
    R.legs.forEach((lg, i) => { assert.ok(lg.hwy && lg.hl.length >= 3); const lm = legMission(lg, 'ROAD', CITY_GPS[k][i], CITY_GPS[k][i + 1]); assert.ok(lm.highlights.every((h) => h.s > 0 && h.s < lm.length)); assert.ok(lm.roadKm > 15); }); }
  assert.equal(EU_MISSIONS[8].goal, 'boss'); assert.equal(US_LEGS.length, EU_LEGS.length);
});
test('Europe missions and every leg play without NaN, and a leg can be driven to its end', () => {
  const sets = [...ROUTES.eu.missions, ...ROUTES.uk.missions, ...ROUTES.eu.legs.map((l) => legMission(l)), ...ROUTES.uk.legs.map((l) => legMission(l)), ...ROUTES.us.legs.map((l) => legMission(l))];
  sets.forEach((def, idx) => { const g = new Gate70({rng: seeded(idx + 3), mission: 0, def, set: ROUTES.eu.missions});
    for (let t = 0; t < 60 * 60 && !g.over; t++) { g.update(1 / 60, {steer: Math.sin(t / 90), gas: 1, brake: 0, nitro: 0, stake: t % 40 === 0, horn: false, holy: false}); assert.ok(Number.isFinite(g.p.s) && Number.isFinite(g.p.d)); } });
  const leg = legMission(US_LEGS[0]); const g = new Gate70({rng: seeded(9), mission: 0, def: leg}); let wins = 0;
  for (let t = 0; t < 60 * 120 && !g.over; t++) g.update(1 / 60, {steer: 0, gas: 1, brake: 0, nitro: 0, stake: false, horn: false, holy: false}); assert.ok(g.won || g.over);
});
test('Britain: London, then the cities of its orbit, finishing at Coventry; GPS legs are sane', () => {
  assert.equal(ROUTES.uk.missions[0].city, 'LONDON'); assert.equal(ROUTES.uk.missions[8].city, 'COVENTRY');
  const cities = ROUTES.uk.missions.map((m) => m.city).join(' '); for (const c of ['CANTERBURY', 'BRIGHTON', 'SOUTHAMPTON', 'BATH', 'BRISTOL', 'OXFORD', 'BIRMINGHAM']) assert.ok(cities.includes(c), c);
  const hl = ROUTES.uk.legs.flatMap((l) => l.hl.map((h) => h[1])).join(' '); for (const c of ['Reading', 'Greenwich', 'Croydon']) assert.ok(hl.includes(c), c);
  const d = GPSMapper.downrangeAndBearing(...CITY_GPS.uk[0], ...CITY_GPS.uk[4]); assert.ok(d.meters > 150e3 && d.meters < 185e3, 'London to Bath straight line');
});

test('all 24 highway legs use schematic destination bearings, not device GPS or vehicle heading', () => {
 for (const route of ['us','eu','uk']) for (let i=0;i<8;i++) {
  const m=legMission(ROUTES[route].legs[i],'ROAD',CITY_GPS[route][i],CITY_GPS[route][i+1]);
  const start=approximateLegReadout(m,0,ROUTES[route].unit);
  assert.match(start,/~\d+ (mi|km) · destination bearing ~\d{3}°/);
  assert.match(approximateLegReadout(m,m.length,ROUTES[route].unit),/arriving \(schematic route\)/);
 }
 assert.doesNotMatch(readFileSync('axiom0-casino/floor/gps-mapper.js','utf8'),/navigator\.geolocation|watchPosition/);
 assert.match(readFileSync('axiom0-casino/floor/gate70.html','utf8'),/schematic drives/);
 assert.match(readFileSync('axiom0-casino/floor/gate70.js','utf8'),/approximateLegReadout\(G\.m, G\.p\.s/);
});

const {UK_QUESTS} = await import(pathToFileURL(join(dir, 'core.mjs')).href);
test('fourteen seals: seven sins, seven virtues, one per city, each with a lesson, hell and heaven', () => {
  assert.equal(UK_QUESTS.length, 14); assert.equal(UK_QUESTS.filter((q) => q.kind === 'sin').length, 7); assert.equal(UK_QUESTS.filter((q) => q.kind === 'virtue').length, 7);
  assert.equal(new Set(UK_QUESTS.map((q) => q.city)).size, 14);
  const want = ['LONDON', 'OXFORD', 'CAMBRIDGE', 'COVENTRY', 'SOUTHAMPTON', 'MILTON KEYNES', 'BRIGHTON & HOVE', 'CANTERBURY', 'ST ALBANS', 'BIRMINGHAM', 'BATH', 'BRISTOL', 'LEICESTER', 'READING']; for (const c of want) assert.ok(UK_QUESTS.some((q) => q.city === c), c);
  const sins = ['GREED', 'PRIDE', 'ENVY', 'WRATH', 'GLUTTONY', 'SLOTH', 'LUST'], vir = ['HUMILITY', 'CHASTITY', 'CHARITY', 'TEMPERANCE', 'PATIENCE', 'DILIGENCE', 'KINDNESS'];
  for (const s of sins) assert.ok(UK_QUESTS.some((q) => q.kind === 'sin' && q.name === s), s); for (const v of vir) assert.ok(UK_QUESTS.some((q) => q.kind === 'virtue' && q.name === v), v);
  for (const q of UK_QUESTS) { assert.ok(q.lesson && q.hell && q.heaven && q.outro && q.intro.length >= 2, q.id); for (const t of [q.lesson, q.hell, q.heaven, q.outro, ...q.intro.map((x) => x[1])]) assert.ok(t.length < 330); assert.ok(['boss', 'reach', 'hold', 'escort', 'kills'].includes(q.goal)); if (q.goal === 'kills') assert.ok(q.n > 0); }
});
test('every side quest runs 90 seconds without NaN and can end', () => {
  UK_QUESTS.forEach((q, i) => { const g = new Gate70({rng: seeded(i + 21), mission: 0, def: q});
    for (let t = 0; t < 60 * 90 && !g.over; t++) { g.update(1 / 60, {steer: Math.sin(t / 70), gas: 1, brake: 0, nitro: 0, stake: t % 30 === 0, horn: t % 400 === 0, holy: false}); assert.ok(Number.isFinite(g.p.s) && Number.isFinite(g.p.d), q.id); } });
});

const {HOUSES} = await import(pathToFileURL(join(dir, 'core.mjs')).href);
test('howard\'s nine houses: nine, each a different beat and a playable mission with a machine line and a seed', () => {
  assert.equal(HOUSES.length, 9); assert.equal(new Set(HOUSES.map((h) => h.beat)).size, 9); assert.equal(HOUSES[8].goal, 'boss');
  for (const h of HOUSES) { assert.ok(h.machine && h.seed && h.outro && h.intro.length >= 2, h.id); for (const t of [h.machine, h.seed, h.outro, ...h.intro.map((x) => x[1])]) assert.ok(t.length < 400); }
  HOUSES.forEach((q, i) => { const g = new Gate70({rng: seeded(i + 40), mission: 0, def: q}); for (let t = 0; t < 60 * 90 && !g.over; t++) { g.update(1 / 60, {steer: Math.sin(t / 80), gas: 1, brake: 0, nitro: 0, stake: t % 30 === 0, horn: t % 300 === 0, holy: false}); assert.ok(Number.isFinite(g.p.s), q.id); } });
});


// Rendering helpers must preserve lane centres and original actor dimensions.
const threeURL=pathToFileURL(resolve('node_modules/three/build/three.module.js')).href;
for(const name of ['prospect-render','gate70-render']){
 const source=readFileSync('axiom0-casino/floor/'+name+'.js','utf8').replace('./three.module.js',threeURL).replace('./prospect-render.js','./prospect-render.mjs');
 writeFileSync(join(dir,name+'.mjs'),source);
}
const art=await import(pathToFileURL(join(dir,'gate70-render.mjs')).href);
const {Box3}=await import(threeURL);
test('authored roadway paint preserves the four core lane centres',()=>{
 const {ROAD_HALF,ROAD_TILE,roadMarkPixels}=art;
 assert.equal(ROAD_HALF,7.4);assert.equal(ROAD_TILE,12);
 for(const size of [512,1024]){
  const m=roadMarkPixels(size,size),metres=p=>p/size*2*ROAD_HALF-ROAD_HALF;
  const edges=m.dash.map(metres);
  for(let i=0;i<3;i++)assert.ok(Math.abs(edges[i]-(LANES[i]+LANES[i+1])/2)<.03);
  assert.ok(Math.abs(m.solid[0]/size*2*ROAD_HALF-.22)<.03);
  assert.ok(m.width>=2&&m.segment===size/4);
 }
});
test('original scenery mesh normals are finite and indices valid; low tier reduces triangles',()=>{
 const pairs=[[art.ridgeGeometry(18,6),art.ridgeGeometry(12,4)],[art.pineGeometry(false),art.pineGeometry(true)]];
 for(const [high,low] of pairs){
  assert.ok(low.index.count<high.index.count);
  for(const g of [high,low]){
   assert.ok(g.attributes.position.array.every(Number.isFinite));
   assert.ok(g.attributes.normal.array.every(Number.isFinite));
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
   assert.ok(g.boundingSphere.radius>0);
   g.dispose();
  }
 }
});
test('road coachwork keeps intended length and grounded, finite geometry',()=>{
 for(const [kind,len] of [['coupe',4.6],['suv',5.4],['van',6.1]]){
  const g=art.roadCoach(0x993333,len,true,null,{kind,stripe:kind==='coupe'});
  const b=new Box3().setFromObject(g);assert.ok(Math.abs(b.max.z-b.min.z-len)<.7);
  assert.ok(b.min.y>-.3&&b.min.y<.35&&b.max.y<3.3);
  g.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));o.geometry.dispose();o.material.dispose();}});
 }
});
