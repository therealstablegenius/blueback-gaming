// Run from repo root: node --test test-municipal-mount.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('./axiom0-casino/floor/'+p,import.meta.url),'utf8');
test('standalone exposes separate department panel and retains history tour',()=>{const h=read('kc-3d.html'),j=read('kc-3d.js');assert.match(h,/id="municipal-btn"/);assert.match(h,/id="municipal"/);assert.match(h,/id="tour-btn"/);assert.match(j,/new Tour\(/);assert.match(j,/mountMunicipalPanel\(/);assert.match(j,/Math\.floor\(souls\.world\.minute\)/);assert.match(j,/municipal\.tick\(\)/)});
test('Truth Ave has no municipal booking panel',()=>{assert.doesNotMatch(read('truth-ave.html'),/id="municipal-btn"|kc-municipal-panel/)});
