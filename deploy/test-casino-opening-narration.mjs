import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const mixer=readFileSync('public/casino-audio.js','utf8');
const opening=readFileSync(process.env.OPENING_SOURCE||'axiom0-casino/floor/opening.js','utf8');
const welcome='/voice/welcome.mp3';
function fixture(mixer,opening,hash='#/hallway',prefs={}){
 const nodes=new Map(),fetches=[],pending=[],starts=[],stops=[],events=[];
 class Target{
  constructor(){this.handlers=new Map();this.attrs=new Map();this.style={setProperty(){}};this.hidden=false;this.paused=true;this.muted=true}
  addEventListener(ev,fn){if(!this.handlers.has(ev))this.handlers.set(ev,[]);this.handlers.get(ev).push(fn)}
  dispatchEvent(e){for(const fn of this.handlers.get(e.type)||[])fn(e);}
  setAttribute(k,v){this.attrs.set(k,String(v))}
  getAttribute(k){return this.attrs.get(k)}
  removeAttribute(k){this.attrs.delete(k)}
  play(){this.paused=false;return Promise.resolve()}
  pause(){this.paused=true}
 }
 const el=id=>{if(!nodes.has(id))nodes.set(id,new Target());return nodes.get(id)}
 const doc=new Target();Object.assign(doc,{body:el('body'),getElementById:el,querySelectorAll:()=>[],hidden:false});
 const win=new Target();win.location={hash};win.matchMedia=()=>({matches:true});win.scrollTo=()=>{};
 win.speechSynthesis={cancel(){},getVoices(){return []},speak(){throw new Error('unexpected speech fallback')}};
 class AudioContext{
  constructor(){this.state='running';this.currentTime=0;this.destination={}}
  resume(){this.state='running';return Promise.resolve()}
  createGain(){return {gain:{value:1},connect(){},disconnect(){}}}
  decodeAudioData(bytes){return Promise.resolve({id:bytes.id,duration:1})}
  createBufferSource(){return {playbackRate:{value:1},connect(){},start(){starts.push(this.buffer.id)},stop(){stops.push(this.buffer.id)}}}
 }
 win.AudioContext=AudioContext;
 const storage=new Map(Object.entries(prefs));const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 class E{constructor(type,opts={}){this.type=type;this.detail=opts.detail}}
 const request=url=>{fetches.push(url);return new Promise(resolve=>pending.push(()=>resolve({arrayBuffer:()=>Promise.resolve({id:url})})))};
 const run=(source,more={})=>{const env={window:win,document:doc,navigator:{},localStorage,Event:E,CustomEvent:E,fetch:request,setInterval:()=>1,clearInterval:()=>{},...more};Function(...Object.keys(env),source)(...Object.values(env))};
 run(mixer);run(opening,{BBAudio:win.BBAudio});
 const f={win,doc,el,fetches,starts,stops,events,audio:win.BBAudio,route(hash){win.location.hash=hash;win.dispatchEvent(new E('hashchange'))},async finish(){for(const done of pending.splice(0))done();for(let i=0;i<20;i++)await Promise.resolve()}};
 return f;
}

test('return to the HRM opening before first gesture cannot start the hallway greeting',async()=>{
 const f=fixture(mixer,opening);f.route('');f.audio.unlock();await f.finish();
 assert.equal(f.doc.body.getAttribute('data-view'),'opening');
 assert.deepEqual(f.fetches,[]);assert.deepEqual(f.starts,[]);
});
test('return to the opening cancels delayed hallway decode',async()=>{
 const f=fixture(mixer,opening);f.audio.unlock();assert.deepEqual(f.fetches,[welcome]);
 f.route('');await f.finish();assert.deepEqual(f.starts,[]);
});
test('master mute and unmute at opening cannot replay previous hallway narration',async()=>{
 const f=fixture(mixer,opening);f.audio.unlock();await f.finish();assert.deepEqual(f.starts,[welcome]);
 f.route('');assert.deepEqual(f.stops,[welcome]);
 f.audio.set(false);f.audio.set(true);await f.finish();
 assert.deepEqual(f.fetches,[welcome]);assert.deepEqual(f.starts,[welcome]);
});
test('a fresh hallway entry still requests and starts its welcome',async()=>{
 const f=fixture(mixer,opening,'');f.audio.unlock();f.route('#/hallway');await f.finish();
 assert.equal(f.doc.body.getAttribute('data-view'),'hallway');
 assert.deepEqual(f.fetches,[welcome]);assert.deepEqual(f.starts,[welcome]);
});
