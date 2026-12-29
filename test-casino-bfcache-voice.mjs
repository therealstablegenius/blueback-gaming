// Exact source replay; no external requests, actual device, or production state.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
async function restore(source){
 const result={cases:0,masterMismatches:0,hostMismatches:0,recordingMismatches:0,noPersistedChanges:0,storageDeniedCases:0};
 const noop=()=>{};
 async function exercise(a,b,c,d,{persisted=true,deny=false}={}){
  let starts=0,requests=[],writes=0,denied=false;const listeners={},store=new Map([['blueback-sound-v1',a],['blueback-host-v1',b]]);
  const button=()=>({attrs:{},addEventListener:noop,setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]??null}});
  const win={addEventListener:(n,fn)=>listeners[n]=fn,dispatchEvent:noop,
   AudioContext:class{state='running';currentTime=0;createGain(){return{gain:{},connect:noop,disconnect:noop}}
    decodeAudioData(){return {duration:0.15}}
    createBufferSource(){return{playbackRate:{},connect:noop,stop:noop,start(){starts++}}}
   }};
  const doc={hidden:false,addEventListener:noop,querySelectorAll:()=>[]};
  const storage={getItem:k=>{if(denied)throw Error('blocked');return store.get(k)??null;},setItem:(k,v)=>{writes++;store.set(k,v)}};
  Function('window','document','navigator','localStorage','CustomEvent','fetch',source)(win,doc,{},storage,class{},async path=>{requests.push(path);return{arrayBuffer:()=>new ArrayBuffer(8)}});
  const audio=win.BBAudio,m=button(),h=button();audio.bind(m);audio.bindVoice(h);audio.unlock();
  listeners.pagehide({persisted});
  store.set('blueback-sound-v1',c);store.set('blueback-host-v1',d);denied=deny;
  listeners.pageshow({persisted});
  audio.unlock();audio.speak('fixture welcome','welcome');for(let i=0;i<8;i++)await Promise.resolve();
  const master=deny&&persisted?a:persisted?c:a,voice=deny&&persisted?b:persisted?d:b;
  const expectedHost=voice==='off'?'Voice off':master==='off'?'Voice muted':'Voice on';
  return {masterCorrect:audio.enabled===(master==='on')&&m.getAttribute('aria-pressed')===String(master==='on'),
   hostCorrect:h.textContent===expectedHost&&h.getAttribute('aria-pressed')===String(master==='on'&&voice==='on'),
   recordingCorrect:starts===(master==='on'&&voice==='on'?1:0)&&requests.length===(master==='on'&&voice==='on'?1:0),writes};
 }
 for(const a of ['on','off'])for(const b of ['on','off'])for(const c of ['on','off'])for(const d of ['on','off']){
  const t=await exercise(a,b,c,d);result.cases++;
  if(!t.masterCorrect)result.masterMismatches++;
  if(!t.hostCorrect)result.hostMismatches++;
  if(!t.recordingCorrect)result.recordingMismatches++;
  if(t.writes)throw Error('unexpected preference write');
  const fresh=await exercise(a,b,c,d,{persisted:false});
  if(!fresh.masterCorrect||!fresh.hostCorrect||!fresh.recordingCorrect||fresh.writes)throw Error('nonpersisted event changed original preferences');
  result.noPersistedChanges++;
 }
 for(const a of ['on','off'])for(const b of ['on','off']){
  const t=await exercise(a,b,'off','off',{deny:true});
  if(t.masterCorrect&&t.hostCorrect&&t.recordingCorrect&&!t.writes)result.storageDeniedCases++;
 }
 return result;
}
const source=readFileSync(process.argv[2]||'public/casino-audio.js','utf8');
const result=await restore(source);console.log(JSON.stringify(result));
assert.deepEqual(result,{cases:16,masterMismatches:0,hostMismatches:0,recordingMismatches:0,noPersistedChanges:16,storageDeniedCases:4});
