import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {measureYoke} from './flight-workshop-yoke-geometry.mjs';
const root=resolve(process.env.FW_TEST_ROOT||'dist-school-preview/casino-floor');
const THREE=await import(pathToFileURL(resolve(root,'three.module.js')));
const source=readFileSync(resolve(root,'flight-workshop.js'),'utf8');
const from=source.indexOf('function material('),to=source.indexOf('function paintPanel(');
assert.ok(from>=0&&to>from);
const doc={createElement:()=>({getContext:()=>({})})};
const {panel,yoke,camera}=new Function('THREE','document',`let panel,yoke,lever,displayCtx,displayTexture,statusLamp,camera=new THREE.PerspectiveCamera();${source.slice(from,to)} makePanel();return {panel,yoke,camera}`)(THREE,doc);
const results=measureYoke(THREE,panel,yoke);console.log('YOKE GEOMETRY',JSON.stringify(results));
test('existing original panel and moving hub positions remain unchanged',()=>{
 assert.deepEqual(yoke.position.toArray(),[-.15,-1.02,-1.28]);
 assert.equal(yoke.children.length,4);
 assert.ok(Math.abs(results.neutral-.275)<1e-7);
 assert.equal(results.samples,81);
});
test('stationary original-material shaft is connected to both actual body and hub through all authored poses',()=>{
 assert.ok(results.shaft?.parent,'missing stationary yoke support');
 assert.ok(Math.abs(results.shaft.length-.395)<1e-7);
 assert.equal(results.shaft.radius,.028);assert.equal(results.contact,81);assert.equal(results.boxContact,81);
 assert.ok(results.minContain>=.012-1e-7);
});
test('shaft does not intrude into attitude screen or outer yoke grips',()=>{
 assert.ok(results.minScreen>.046);assert.ok(results.gripGap>.16);
 assert.equal(results.meshes,17);
});
test('geometry probe leaves original yoke orientation untouched with arbitrary transformed camera',()=>{
 yoke.rotation.set(.13,-.05,.12);const orig=yoke.rotation.toArray();camera.rotation.set(.2,.3,-.1);camera.position.set(7,13,-20);
 const second=measureYoke(THREE,panel,yoke);
 assert.deepEqual(yoke.rotation.toArray(),orig);
 assert.equal(second.contact,results.contact);
 assert.ok(Math.abs(second.neutral-results.neutral)<1e-7);
});
