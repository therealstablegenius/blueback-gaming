// The campaign pack, its sign worker, the 3rd District boundary, sign placement and the music player, without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, existsSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const F = 'axiom0-casino/floor/', dir = mkdtempSync(join(tmpdir(), 'camp-')), three = pathToFileURL('node_modules/three/build/three.module.js').href;
for (const f of ['bb-campaign', 'kc-signs', 'kc-district', 'bb-player', 'bb-music', 'kc-grid', 'kc-centerlines']) writeFileSync(join(dir, f + '.mjs'), readFileSync(F + f + '.js', 'utf8').replaceAll('./three.module.js', three).replace(/from '\.\/([a-z-]+)\.js'/g, "from './$1.mjs'"));
const load = (f) => import(pathToFileURL(join(dir, f + '.mjs')).href), pack = JSON.parse(readFileSync(F + 'campaign/pack.json', 'utf8'));
test('the pack: every file is there, small enough to serve, and names who paid', () => {
  assert.equal(pack.paidFor, 'Paid for by Howard Rice for 3rd District In District, Mark Hall, Treasurer');
  for (const f of [...pack.signs, ...pack.banners, ...pack.videos, pack.film.file, pack.film.poster]) { assert.ok(existsSync(F + 'campaign/' + f), f); assert.ok(statSync(F + 'campaign/' + f).size < 24e6, f + ' fits the 25 MB file limit'); }
  assert.ok(!/clerk/i.test(JSON.stringify(pack)), 'the City Clerk\u2019s Office seal is not campaign material');
});
test('the sign worker: everyone sees the same line-up, and every picture gets its turn in every slot', async () => {
  const C = await load('bb-campaign'); assert.equal(C.turnOf(90_000, 45), 2); assert.equal(C.turnOf(90_000, 0), 2, 'a missing pace falls back to 45 s');
  const n = pack.signs.length; for (let k = 0; k < 6; k++) assert.equal(new Set(Array.from({length: n}, (_, t) => C.showing(k, t, n))).size, n); assert.equal(C.showing(3, 9, 0), 0);
});
test('roadside spots keep apart, off the road, and respect what is already standing', async () => {
  const C = await load('bb-campaign'), seg = [{x1: 0, z1: 0, x2: 1000, z2: 0, width: 14}], s = C.roadside(seg, {every: 150, max: 50}); assert.ok(s.length >= 5);
  for (const a of s) { assert.ok(Math.abs(a.z) > 12, 'beside the road'); for (const b of s) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 150); } assert.equal(C.roadside(seg, {clear: () => false}).length, 0);
});
test('the 3rd District: known corners fall on the right side of the line', async () => {
  const D = await load('kc-district'); for (const [n, lat, lon] of [['18th & Vine', 39.091232, -94.563359], ['27th & Prospect', 39.077094, -94.55248], ['Ivanhoe', 39.0585, -94.559]]) assert.ok(D.inThird(lat, lon), n);
  for (const [n, lat, lon] of [['City Hall', 39.0998, -94.5783], ['Westport', 39.054, -94.594], ['the Plaza', 39.042, -94.593], ['Brookside', 39.0225, -94.588]]) assert.ok(!D.inThird(lat, lon), n);
  const o = D.outline((lat, lon) => ({x: lon * 86400, z: -lat * 111000}), 45); assert.ok(o.length > 700); for (let i = 1; i < o.length; i++) assert.ok(Math.hypot(o[i].x - o[i - 1].x, o[i].z - o[i - 1].z) < 90);
});
test('city signs: commercial walls only, never beside a public building, never inside anything', async () => {
  const S = await load('kc-signs'), G = await load('kc-grid'), box = (x, z, w, d, kind, h = 12) => ({kind, h, pts: [{x: x - w / 2, z: z - d / 2}, {x: x + w / 2, z: z - d / 2}, {x: x + w / 2, z: z + d / 2}, {x: x - w / 2, z: z + d / 2}]});
  const street = (name, pts) => ({name, cls: 3, width: 14, arterial: true, pts}), tile = (buildings) => { const streets = [street('A', [-300, 0, 300].map((x) => ({x, z: 0}))), street('B', [-300, 0, 300].map((z) => ({x: 0, z})))]; return {streets, buildings, corners: G.streetCorners(streets), colliders: []}; };
  let walls = 0, boards = 0; for (let i = 0; i < 40; i++) { const x = 60 + i * 5, t = tile([box(x, 22, 26, 20, 3)]), s = S.signSpots(t); walls += s.filter((q) => q.kind === 'screen').length; boards += s.filter((q) => q.kind === 'board').length; for (const q of s) if (q.kind !== 'screen') assert.ok(!(Math.abs(q.x - x) < 13 && Math.abs(q.z - 22) < 10), 'not inside the store'); } assert.ok(walls > 5 && boards > 10, walls + ' ' + boards);
  for (let i = 0; i < 40; i++) assert.equal(S.signSpots(tile([box(60 + i * 5, 22, 26, 20, 5), box(60 + i * 5, -22, 26, 20, 1)])).filter((q) => q.kind === 'screen').length, 0, 'no screens on schools, churches, offices or homes');
  for (const q of S.signSpots(tile([box(20, 20, 20, 20, 5)]))) assert.ok(Math.hypot(q.x - 10, q.z - 10) > 45, 'nothing beside a public building');
});
test('the playlist: songs by name, and the next one skips what will not play', async () => {
  const P = await load('bb-player'), t = P.tracks(); assert.ok(t.length > 30); assert.ok(t.every((x) => x.artist && (x.title || x.n))); assert.equal(t.filter((x) => !x.title).length, 0, 'every song has its title'); assert.equal(new Set(t.map((x) => x.id || x.list)).size, t.length, 'no repeats');
  assert.equal(P.nextTrack(0, 1, [1, 2, 3], new Set([1]), false), 2); assert.equal(P.nextTrack(0, -1, [1, 2, 3], new Set(), false), 2); assert.equal(P.nextTrack(0, 1, [1, 2], new Set([0, 1]), false), -1); for (let i = 0; i < 20; i++) assert.notEqual(P.nextTrack(1, 1, [1, 2, 3], new Set(), true), 1);
});

test('dedicated City Hall screen finds one clear, grounded street-side spot and fails closed without map data', async () => {
  const src=readFileSync(F+'kc3d/city-hall-billboard.js','utf8').replace('../three.module.js',three).replace('../kc-grid.js','./kc-grid.mjs');
  writeFileSync(join(dir,'city-hall-billboard.mjs'),src);
  const {selectCityHallSpot,CITY_HALL,SCREEN_WIDTH,SCREEN_HEIGHT}=await load('city-hall-billboard');
  assert.ok(Math.abs(CITY_HALL.lat-39.099814)<1e-6&&Math.abs(CITY_HALL.lon+94.578317)<1e-6);
  assert.ok(Math.abs(SCREEN_WIDTH/SCREEN_HEIGHT-512/1054)<1e-9);
  const pts=[{x:-14,z:-14},{x:14,z:-14},{x:14,z:14},{x:-14,z:14}];
  const tile={buildings:[{pts}],colliders:[{minX:-14,maxX:14,minZ:-14,maxZ:14}],streets:[
    {pts:[{x:-120,z:25},{x:120,z:25}],width:14,cls:3},
    {pts:[{x:25,z:-120},{x:25,z:120}],width:14,cls:3}]};
  const G=await load('kc-grid'),a=selectCityHallSpot({x:0,z:0},[tile],()=>43);
  assert.ok(a);assert.equal(a.y,43);
  assert.ok(Math.hypot(a.x,a.z)<=100);
  assert.ok(Math.max(Math.abs(a.x),Math.abs(a.z))>17.4);
  const r=G.nearestOnStreets(tile.streets,a.x,a.z);
  assert.ok(r.d>=10.4);assert.ok(Math.abs(Math.sin(a.yaw)*(r.x-a.x)+Math.cos(a.yaw)*(r.z-a.z)-r.d)<1e-8);
  assert.deepEqual(selectCityHallSpot({x:0,z:0},[tile],()=>43),a);
  assert.equal(selectCityHallSpot({x:0,z:0},[tile],()=>null),null);
  assert.equal(selectCityHallSpot({x:0,z:0},[],()=>43),null);
});

test('the world map screen fits the real block around the Central Library, and stays out of the campaign rotation',async()=>{
  const src=readFileSync(F+'kc3d/world-map-billboard.js','utf8').replace('./city-hall-billboard.js','./city-hall-billboard.mjs');
  writeFileSync(join(dir,'world-map-billboard.mjs'),src);
  const {selectCityHallSpot,inFront}=await load('city-hall-billboard'),{WORLD_MAP,WIDE}=await load('world-map-billboard'),G=await load('kc-grid');
  assert.ok(Math.abs(WIDE.width/WIDE.height-16/9)<1e-9);assert.ok(WIDE.clear>WIDE.width/2);
  const {tiles:raw}=JSON.parse(readFileSync('deploy/fixtures/central-library-block.json','utf8')),k=Math.cos(39.1*Math.PI/180)*111320;
  const M=(lat,lon)=>({x:(lon+94.583889)*k,z:-(lat-39.102682)*111000}),tiles=raw.map(t=>G.decodeTile(t,M));
  for(const t of tiles)t.colliders=G.buildGeometry(t,{triangulate:p=>p.slice(2).map((_,i)=>[0,i+1,i+2]),step:14,lift:.22,detail:true}).colliders;
  const s=selectCityHallSpot(M(WORLD_MAP.lat,WORLD_MAP.lon),tiles,()=>43,WIDE.clear,WIDE.view);assert.equal(inFront(s,tiles.flatMap(t=>t.colliders),WIDE.view),0,'no tree in front');assert.ok(tiles.some(t=>t.colliders.some(c=>c.tree)));
  assert.ok(s,'an open spot');assert.ok(Math.hypot(s.x,s.z)<=100);
  for(const b of tiles.flatMap(t=>t.buildings))assert.ok(!(s.x>Math.min(...b.pts.map(p=>p.x))-4&&s.x<Math.max(...b.pts.map(p=>p.x))+4&&s.z>Math.min(...b.pts.map(p=>p.z))-4&&s.z<Math.max(...b.pts.map(p=>p.z))+4),'clear of buildings');
  const pack=JSON.parse(readFileSync(F+'campaign/pack.json','utf8'));assert.ok(!pack.videos.some(v=>v.includes('world-map')));
  assert.equal(readFileSync(F+'kc3d/world-map-video.mp4').subarray(4,8).toString(),'ftyp');assert.ok(existsSync(F+'kc3d/world-map-video.webp'));
  assert.equal((readFileSync(F+'kc-3d.js','utf8').match(/new WorldMapBillboard\(/g)||[]).length,1);
});

test('new campaign clips are in the shared rotation while the mayor recording is reserved for City Hall',()=>{
  const files=['howard-clip-01.mp4','howard-welcome-01.mp4','howard-final-cut-01.mp4'];
  for(const f of files){assert.equal(pack.videos.filter(x=>x===f).length,1);assert.equal(readFileSync(F+'campaign/'+f).subarray(4,8).toString(),'ftyp');}
  assert.ok(!pack.videos.some(x=>x.includes('city-hall')));
  assert.equal(readFileSync(F+'kc3d/city-hall-video.mp4').subarray(4,8).toString(),'ftyp');
  assert.ok(existsSync(F+'kc3d/city-hall-video.webp'));
  const game=readFileSync(F+'kc-3d.js','utf8');
  assert.equal((game.match(/new CityHallBillboard\(/g)||[]).length,1);
  assert.match(game,/tab'\)==='city-hall-video'/);
  assert.ok(!readFileSync(F+'truth-ave.js','utf8').includes('city-hall-billboard'));
});
