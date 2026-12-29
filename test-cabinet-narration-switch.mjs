// Offline V8 replay of actual cabinet selection, result dispatch and mixer code.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
async function verifyCabinetSwitch(app,mixer) {
 const modes=['classic','single','five','royale'],awards=[0,2,10,20],clips=['loss','partial','push','win'];
 const output={transitionCases:0,staleReplayRequests:0,staleLateStarts:0,receiptCleared:0,sameSelectionNoResetReplay:0,newSelectionResultRequests:0,initialWelcomeRetained:0};
 const select=app.slice(app.indexOf('function receiptValues'),app.indexOf('const canvas='));
 const announce=app.slice(app.indexOf('function announce('),app.indexOf('async function syncSettings('));
 const namesExpr=app.slice(app.indexOf('const names='),app.indexOf('const colors='));
 const modeExpr=app.slice(app.indexOf('const modeNames='),app.indexOf('const ledgerNames='));
 if(!select.includes('function selectGame(')||!announce.includes('BBAudio.speak'))throw Error('source extraction changed');
 const noop=()=>{};
 function setup(){
   let fetches=[],starts=[],stops=[],currentClip='',nextDecode;
   const nodes=new Map(),gain=()=>({gain:{},frequency:{},connect:noop,disconnect:noop});
   const node=()=>({value:'1',dataset:{},append:noop,replaceChildren:noop,setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]??null},addEventListener:noop});
   const document={addEventListener:noop,querySelectorAll:()=>[],createTextNode:node,createElement:node,getElementById:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)}};
   const window={addEventListener:noop,dispatchEvent:noop,AudioContext:class{
       state='running';currentTime=0;createGain=gain;
       decodeAudioData(){return nextDecode?nextDecode.promise:{duration:.25,clip:currentClip}}
       createBufferSource(){return {playbackRate:{},connect:noop,start(){starts.push(this.buffer.clip??'delayed')},stop(){stops.push(this.buffer.clip??'delayed')}}}
   }};
   Function('window','document','navigator','localStorage','CustomEvent','fetch',mixer)(window,document,{}, {getItem:()=>null,setItem:noop},class{},async path=>{currentClip=path;fetches.push(path);return{arrayBuffer:()=>new ArrayBuffer(8)}});
   const audio=window.BBAudio,host=node(),base={voiceEnabled:true,announcement:'all',soundVolume:65,soundProfile:'mechanical'};
   audio.bindVoice(host);audio.config(base);audio.unlock();
   const rules={},math={};
   for(const g of modes){const cols=g==='classic'||g==='royale'?3:5;rules[g]={cols,rows:1,lines:[Array(cols).fill(0)],symbols:[{id:'WILD',payout3:10,payout4:20,payout5:30}],reelStrips:Array.from({length:cols},()=>['WILD','BAR','BELL'])};math[g]={rtp:.95,lineHitRate:.2}}
   const S={rules,math,settings:base,game:'classic',last:null};
   const api=Function('document','S','BBAudio','$','draw','update','msg','rule',namesExpr+modeExpr+select+announce+';return {selectGame,announce,renderReceipt}')(document,S,audio,document.getElementById,noop,noop,(id,t)=>{document.getElementById(id).textContent=t},()=>S.rules[S.game]);
   return {api,S,audio,host,fetches,starts,stops,document,delayDecode(){let resolve;const promise=new Promise(r=>resolve=r);nextDecode={promise,resolve};return ()=>{nextDecode.resolve({duration:.25,clip:currentClip});nextDecode=null}}}
 }
 const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve()};
 for(const from of modes)for(const to of modes)if(from!==to)for(let i=0;i<awards.length;i++){
   const t=setup(),{api,S,audio,host}=t;api.selectGame(from);const result={totalBet:10,totalAward:awards[i],bonusTriggered:false};S.last={result,commit:{}};api.renderReceipt(result.totalBet,result.totalAward);
   const resolve=t.delayDecode();api.announce(result);await flush();const initial=t.fetches.length;
   if(initial!==1||!t.fetches[0].endsWith('/'+clips[i]+'.mp3'))throw Error('recorded result fixture did not request expected clip');
   api.selectGame(to);resolve();await flush();
   output.staleLateStarts+=t.starts.length;audio.set(false);audio.set(true);host.onclick();host.onclick();await flush();
   output.staleReplayRequests+=t.fetches.length-initial;
   if(S.last===null&&t.document.getElementById('receipt-kind').textContent==='No spin recorded')output.receiptCleared++;
   const before=t.fetches.length;S.last={result,commit:{}};api.announce(result);await flush();output.newSelectionResultRequests+=t.fetches.length-before;
   const prior=t.fetches.length;audio.set(false);audio.set(true);await flush();output.sameSelectionNoResetReplay+=t.fetches.length-prior;
   output.transitionCases++;
 }
 for(const mode of modes){const t=setup();t.audio.speak('Welcome','welcome');await flush();t.api.selectGame(mode);let prior=t.fetches.length;t.audio.set(false);t.audio.set(true);await flush();if(t.fetches.length===prior+1&&t.fetches.at(-1).endsWith('/welcome.mp3'))output.initialWelcomeRetained++}
 return output;
}
const result=await verifyCabinetSwitch(readFileSync(process.argv[2]||'public/app.js','utf8'),readFileSync('public/casino-audio.js','utf8'));
console.log(JSON.stringify(result));
assert.deepEqual(result,{transitionCases:48,staleReplayRequests:0,staleLateStarts:0,receiptCleared:48,sameSelectionNoResetReplay:48,newSelectionResultRequests:48,initialWelcomeRetained:4});
