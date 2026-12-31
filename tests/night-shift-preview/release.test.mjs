// Night Shift release gate: game-only files, preserved Classic, same production route.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {createHash} from 'node:crypto';
const DIR='public/night-shift-on-the-river/', ASSETS='public/what-the-mind-cannot-3d/';
const read=f=>readFileSync(f,'utf8');
test('game ships playable new edition, legacy edition, soundtrack, and metadata',()=>{
 for(const f of ['index.html','edition.mjs','edition.css','campaign.mjs','audio.mjs','night-ambience.mp3','classic.html','game.js','game.css','game-metadata.json'])assert.ok(existsSync(DIR+f),f);
 const m=JSON.parse(read(DIR+'game-metadata.json'));assert.equal(m.slug,'night-shift-on-the-river');assert.equal(m.campaignSequences,9);assert.equal(m.endings,3);assert.match(m.releaseStage,/preview/i);
 assert.ok(readFileSync(DIR+'night-ambience.mp3').length>10000);
});
test('3D edition and Classic use absolute, CSP-compatible local entry points',()=>{
 const h=read(DIR+'index.html'),c=read(DIR+'classic.html');
 assert.match(h,/<script type="module" src="\/night-shift-on-the-river\/edition.mjs"><\/script>/);assert.match(h,/href="\/night-shift-on-the-river\/edition.css"/);
 assert.match(h,/href="\/night-shift-on-the-river\/classic.html"/);assert.match(c,/src="\/night-shift-on-the-river\/game.js"/);assert.match(c,/href="\/night-shift-on-the-river\/game.css"/);
 assert.doesNotMatch(h+c,/<script\s*>|style="|onclick=/);
});
test('original arcade code still has all nine levels, all three endings and boss gate',()=>{
 const js=read(DIR+'game.js');assert.equal((js.match(/\{name:'/g)||[]).length,9);assert.equal((js.match(/text:'/g)||[]).length,3);assert.match(js,/boss:true/);assert.match(js,/bossDown/);
});
test('the existing Misfits Theatre link and strict route remain intact',()=>{
 assert.match(read('public/index.html'),/href="\/night-shift-on-the-river"[^>]*>[\s\S]*?Night Shift on the River/);
 const sa=read('src/site-assets.ts');assert.match(sa,/'\/night-shift-on-the-river':'\/night-shift-on-the-river\/index\.html'/);assert.match(sa,/path==='\/night-shift-on-the-river\/index\.html'/);
});
test('3D dependencies are present in the same branch, no live-city endpoint or external imports',()=>{
 for(const f of ['vendor/three.module.js','vendor/three.core.js','vendor/GLTFLoader.js','vendor/SkeletonUtils.js','assets/i70-car.mjs','assets/map/scene.json','assets/characters/marcus_vance.glb','assets/characters/devon_brooks.glb','assets/characters/tasha_jenkins.glb'])assert.ok(existsSync(ASSETS+f),f);
 for(const mat of ['asphalt','brick_red','brick_cream','dark_brick','dark_metal'])for(const f of ['basecolor','normal','orm'])assert.ok(existsSync(ASSETS+'assets/materials/'+mat+'/'+f+'.png'));
 const js=read(DIR+'edition.mjs')+read(DIR+'audio.mjs');assert.doesNotMatch(js,/https?:\/\/|api\/kc|from ['"]three['"]|serviceWorker|Cross-Origin-(Opener|Embedder)-Policy/i);
 const map=JSON.parse(read(ASSETS+'assets/map/scene.json'));assert.equal(map.roads.length,1057);assert.equal(map.footprints.length,600);assert.ok(map.anchors.length>=9);
});
