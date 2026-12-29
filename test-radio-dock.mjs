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
test('fold and unfold preserve the current radio playback and save the panel preference',()=>{
  const oldDispatch=globalThis.dispatchEvent;
  const event=[],queue=[['playVideo',[]]],s={expanded:true,queue,live:true,allowed:true,held:false,set:{},
    keep(){s.saved=(s.saved||[]).concat(s.set.open)},cmd(){throw Error('fold must not send playback commands')},
    draw(){s.drawn=true},tick(){s.ticked=true}};
  try{
    globalThis.dispatchEvent=e=>event.push(e.detail);
    Station.prototype.setExpanded.call(s,false);
    assert.equal(s.expanded,false);
    assert.equal(s.queue,queue);
    assert.equal(s.ticked,undefined);
    assert.equal(s.drawn,true);
    Station.prototype.setExpanded.call(s,true);
    assert.equal(s.expanded,true);
    assert.equal(s.ticked,true);
    assert.deepEqual(s.saved,[false,true]);
    assert.deepEqual(event,[{expanded:false},{expanded:true}]);
  }finally{if(oldDispatch===undefined)delete globalThis.dispatchEvent;else globalThis.dispatchEvent=oldDispatch;}
});
test('folded music starts only when enabled and keeps using the current song',()=>{
  const old=globalThis.document,now=Date.now;
  const commands=[];
  let frames=0;
  try{
    globalThis.document={hidden:false};
    Date.now=()=>Date.parse('2026-12-26T18:00:55Z');
    const s={live:true,allowed:false,held:false,expanded:false,n:-1,youtube:true,dead:new Set(),
      wave:{start(){},stop(){}},draw(){},level(){},frameUp(){frames++},cmd(name){commands.push(name)}};
    Station.prototype.tick.call(s);
    assert.equal(frames,0);
    assert.deepEqual(commands,[]);
    s.allowed=true;
    Station.prototype.tick.call(s);
    assert.equal(frames,1);
    assert.deepEqual(commands,['loadVideoById','unMute','playVideo']);
    assert.equal(s.begun,true);
  }finally{Date.now=now;if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});
test('provider readiness cannot replay a pending start after hold, power off, master mute, or page hide',()=>{
  const old=globalThis.document,now=Date.now;
  try{
    globalThis.document={hidden:false};
    Date.now=()=>Date.parse('2026-12-26T18:00:55Z');
    for(const mode of ['hold','power-off','master-mute','hidden','active']){
      const sent=[],frame={contentWindow:{}};
      const s={live:mode!=='power-off'&&mode!=='master-mute',allowed:mode!=='power-off'&&mode!=='master-mute',
        held:mode==='hold',begun:true,gap:false,air:{},frame,ready:false,
        voice:{pause(){}},wave:{stop(){}},level(){},draw(){},
        queue:[['loadVideoById',[]],['unMute',[]],['playVideo',[]]],
        cmd(name,args=[]){if(this.ready)sent.push(name);else this.queue.push([name,args]);}};
      globalThis.document.hidden=mode==='hidden';
      if(mode==='hold'||mode==='power-off'||mode==='master-mute'){
        Station.prototype.rest.call(s,mode==='master-mute');
        assert.equal(s.voice,null,mode);
        assert.ok(s.queue.every(([name])=>['mute','pauseVideo'].includes(name)),mode);
      }
      Station.prototype.heard.call(s,{origin:'https://www.youtube-nocookie.com',source:frame.contentWindow,data:{event:'onReady'}});
      if(mode==='active')assert.deepEqual(sent.slice(-3),['loadVideoById','unMute','playVideo']);
      else assert.ok(sent.every(name=>['mute','pauseVideo'].includes(name)),mode+': '+sent);
      assert.equal(s.ready,true,mode);
    }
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
  assert.match(js,/this\.expanded \? '' : ' sx8-fold'/);
  assert.doesNotMatch(js,/p\.style\.maxHeight|this\.dock\(Q|this\.scan\(W/);
  assert.match(css,/\.sx8\.sx8-fold\{[^}]*pointer-events:none/);
  assert.match(css,/\.sx8-fold \.sx8-h,\.sx8-fold \.sx8-c,\.sx8-fold \.sx8-close\{display:none/);
  assert.match(phone,/'MUSIC', '#car-radio,\.bb-jukebox,\.sx8-dock'/);
  assert.match(phone,/setExpanded\(false\)/);
});
