// Focused offline tests: source assets only, never fetch or play external music.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const floor='axiom0-casino/floor/',dir=mkdtempSync(join(tmpdir(),'bb-dock-'));
writeFileSync(join(dir,'package.json'),'{"type":"module"}');
for(const file of ['sexchun8.js','sexchun8-lines.js','bb-music.js'])writeFileSync(join(dir,file),readFileSync(floor+file));
const {Station}=await import(pathToFileURL(join(dir,'sexchun8.js')).href);
const {Jukebox}=await import(pathToFileURL(join(dir,'bb-music.js')).href);
test.after(()=>rmSync(dir,{recursive:true,force:true}));
test('closing a boombox clears deferred video playback, pauses provider and continues the local wave',()=>{
  const oldDoc=globalThis.document,oldDispatch=globalThis.dispatchEvent;
  const cmd=[],event=[],s={expanded:true,ready:false,queue:[['playVideo',[]]],live:true,allowed:true,held:false,
    wave:{start(){s.local=true}},cmd(f){cmd.push(f)},level(){s.levelled=true},draw(){s.drawn=true},tick(){s.ticked=true}};
  try{
    globalThis.document={hidden:false};globalThis.dispatchEvent=e=>event.push(e.detail);
    Station.prototype.setExpanded.call(s,false);
    assert.equal(s.expanded,false);assert.deepEqual(s.queue,[]);assert.deepEqual(cmd,['mute','pauseVideo']);assert.equal(s.local,true);assert.equal(s.gap,true);assert.equal(s.drawn,true);
    Station.prototype.setExpanded.call(s,true);
    assert.equal(s.expanded,true);assert.equal(s.ticked,true);assert.deepEqual(event,[{expanded:false},{expanded:true}]);
  }finally{if(oldDoc===undefined)delete globalThis.document;else globalThis.document=oldDoc;if(oldDispatch===undefined)delete globalThis.dispatchEvent;else globalThis.dispatchEvent=oldDispatch;}
});
test('collapsed music never loads a provider iframe and preserves audio while radio is on',()=>{
  const old=globalThis.document,now=Date.now;let loaded=false,started=0;
  try{
    globalThis.document={hidden:false};Date.now=()=>Date.parse('2026-12-26T18:00:55Z');
    const s={live:true,allowed:true,held:false,expanded:false,n:-1,this:0,youtube:true,dead:new Set(),
      wave:{start(){started++},stop(){throw Error('no stop')}},draw(){},level(){},frameUp(){loaded=true;throw Error('must not create iframe')},cmd(){throw Error('must not send playback command')}};
    Station.prototype.tick.call(s);
    assert.equal(loaded,false);assert.ok(started>=1);assert.equal(s.gap,true);assert.equal(s.begun,true);
  }finally{Date.now=now;if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});
test('legacy location jukebox waits behind the same Music button',()=>{
  const old=globalThis.BBStation;
  try{
    globalThis.BBStation={on:false,expanded:false};
    const j=new Jukebox({classList:{contains:()=>true}});j.warmUp=()=>{throw Error('no hidden media creation')};
    const artist=j.play('amy',50);assert.ok(artist);assert.equal(j.pending,'amy');assert.equal(j.lastVol,50);assert.equal(j.frame,null);
    j.stop();assert.equal(j.pending,null);assert.equal(j.artist,null);
  }finally{if(old===undefined)delete globalThis.BBStation;else globalThis.BBStation=old;}
});
test('phone adopts the shared boombox into the Music tab; no radio-imposed layout changes',()=>{
  const js=readFileSync(floor+'sexchun8.js','utf8'),css=readFileSync(floor+'sexchun8.css','utf8'),phone=readFileSync(floor+'phone-hud.js','utf8');
  assert.match(js,/anchor\.setAttribute\('aria-controls','sx8-boombox'\)/);
  assert.match(js,/box\.hidden=!this\.expanded/);
  assert.doesNotMatch(js,/p\.style\.maxHeight|this\.dock\(Q|this\.scan\(W/);
  assert.match(css,/\.sx8\[hidden\]\{display:none!important/);
  assert.match(phone,/'MUSIC', '#car-radio,\.bb-jukebox,\.sx8-dock'/);
  assert.match(phone,/setExpanded\(false\)/);
});

test('KC3D shares the existing Music panel and follows its visibility',()=>{
  const states=[],host={hidden:true,append(node){node.parentElement=this}},dock={parentElement:null};
  const station={dockEl:dock,kcMusicHost:host,setExpanded(value){states.push(value)}};
  Station.prototype.place.call(station);
  assert.equal(dock.parentElement,host);assert.equal(states.at(-1),false);
  host.hidden=false;Station.prototype.place.call(station);assert.equal(states.at(-1),true);
  host.hidden=true;Station.prototype.place.call(station);assert.equal(states.at(-1),false);
  dock.parentElement={};Station.prototype.place.call(station);assert.equal(dock.parentElement,host);
});
