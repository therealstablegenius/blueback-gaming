import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { siteRedirect, sitePagePolicy } from '../../src/site-assets.ts';
import { SOURCE_ROADS } from '../../public/genine/routes-data.js';
import { lines } from '../../axiom0-casino/floor/kc-centerlines.js';
import { localCityWays } from '../../axiom0-casino/floor/local-city-streets.js';
test('all selected centerlines are exact subsets of existing Blueback map files',()=>{
 for(const [id,name,coords] of SOURCE_ROADS.kc){
  assert.ok(lines[name].some(([sourceId,...v])=>sourceId===id&&JSON.stringify(Array.from({length:v.length/2},(_,i)=>[-94.564+v[i*2]/1e6,39.088+v[i*2+1]/1e6]))===JSON.stringify(coords)));
 }
 for(const road of SOURCE_ROADS.stl)assert.ok(localCityWays.stl.some(x=>JSON.stringify(x)===JSON.stringify(road)));
 assert.equal(SOURCE_ROADS.kc.length,50);assert.equal(SOURCE_ROADS.stl.length,50);
 for(const roads of Object.values(SOURCE_ROADS))assert.equal(new Set(roads.map(x=>x[1].trim().toUpperCase())).size,50);
});
test('short URL, chapter query, gallery and page security are additive',()=>{
 assert.equal(siteRedirect('/genine','?chapter=81'),'/genine/index.html?chapter=81');
 assert.equal(siteRedirect('/genine/'),'/genine/index.html');
 assert.equal(siteRedirect('/the-don'),'/the-don/index.html');
 assert.equal(siteRedirect('/slaughterhouse9'),'/slaughterhouse9/index.html');
 assert.match(sitePagePolicy('/genine/index.html'),/script-src 'self'/);
 const lobby=readFileSync(new URL('../../public/index.html',import.meta.url),'utf8');
 assert.match(lobby,/href="\/genine"/);assert.match(lobby,/href="\/the-don"/);
});
