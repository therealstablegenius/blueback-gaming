import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {stageMisfitsVox} from '../deploy/stage-misfits-vox.mjs';
import {createVoxDirector} from '../public/misfits-vox/bridge.mjs';
import {siteVoxIsolation,siteVoxPagePolicy,siteRedirect} from '../src/site-assets.ts';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
test('stage canonical speech package and serialize host and narrator through its real conversation layer',async()=>{
 // temp folder within repository so canonical .js modules inherit package type.
 const folder=mkdtempSync(resolve('.vox-test-'));
 try{
 stageMisfitsVox(resolve('.'),folder);
 const core=await import(pathToFileURL(join(folder,'misfits-vox/ezmerelda/ezmerelda-host-core.js')));
 await import(pathToFileURL(join(folder,'misfits-vox/ezmerelda/ezmerelda-stack.js')));
 let calls=[],active=0,closed=0;
 class Suite{
  constructor(){this.listeners=[];this.channels=Array.from({length:8},()=>({ctrl:new Int32Array(new SharedArrayBuffer(32))}));this.ctx={state:'running',resume:async()=>{},close:async()=>{closed++}}}
  setVoiceDNA(){} addUtteranceDoneListener(fn){this.listeners.push(fn)}
  async init(){this.initialized=true}
  getChannelOwner(){return 0}
  speak(id,text,opts){assert.equal(active,0);assert.equal(opts.preempt,false);active++;calls.push([id,text]);const c=this.channels[id].ctrl;Atomics.store(c,0,10);setTimeout(()=>this.listeners.forEach(fn=>fn(id)),5);setTimeout(()=>{active--;Atomics.store(c,1,10)},15);return true}
 }
 const vox=createVoxDirector({env:{crossOriginIsolated:true,SharedArrayBuffer},loadStack:async()=>[core,{AerospaceSpeechSuite:Suite}]});
 vox.start('Test Game','First chapter.');
 vox.narrate('Recorded line',{recorded:true});
 vox.narrate('Second chapter.');
 await sleep(240);
 assert.equal(vox.mode,'engine');assert.deepEqual(calls.map(c=>c[0]),[3,4,4]);assert.equal(calls[1][1],'First chapter.');assert.equal(calls[2][1],'Second chapter.');
 vox.setEnabled(false);assert.equal(closed,1);vox.narrate('Muted line');assert.equal(calls.length,3);
 }finally{rmSync(folder,{recursive:true,force:true})}
});
test('without isolation, use ordered fallback and preserve recorded primary',async()=>{
 const calls=[];const vox=createVoxDirector({env:{},fallback:(item,done)=>{calls.push(item.voice);done()}});
 vox.start('Fallback','First line');vox.narrate('Recorded',{recorded:true});vox.guide('Guide');
 assert.deepEqual(calls,['ezmerelda','ziggy','ziggy']);
 vox.stop();vox.setEnabled(false);vox.narrate('Muted');assert.equal(calls.length,3);
});
test('isolation and blob permission only on exact launch pages, not KC map',()=>{
 const path='/misfits/number-one-fan/index.html';
 assert.equal(siteRedirect('/misfits/number-one-fan/'),path);assert.ok(siteVoxIsolation(path));
 assert.match(siteVoxPagePolicy(path,undefined),/worker-src 'self' blob:/);
 for(const route of ['/casino-floor/kc-3d.html','/casino-floor/truth-ave.html','/index.html','/casino-floor/index.html','/misfits-vox/bridge.mjs']){
  assert.equal(siteVoxIsolation(route),false);assert.equal(siteVoxPagePolicy(route,'original'),'original');
 }
});
