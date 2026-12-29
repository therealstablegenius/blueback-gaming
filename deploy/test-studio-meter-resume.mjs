import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Exercise the Studio's actual monitor with a deterministic frame queue and
// analyser samples. This test is independent of provider audio and Web Audio.
function run(source) {
 const start=source.indexOf('  function monitor(){');
 const end=source.indexOf('  function ensureAudio()',start);
 if(start<0||end<0)throw Error('Studio monitor source missing');
 const create=Function('env',`
  const {BBAudio, document, status, performance, inStudio, requestAnimationFrame, $}=env;
  const reducedMotion=env.reducedMotion;
  let meter=env.meter, output=BBAudio.output, samples=new Float32Array(4), frame=0, until=550;
  let studioPlaying=false;
  ${source.slice(start,end)}
  return { monitor, clearMeter:()=>{meter=null}, setPlaying:()=>{studioPlaying=true} };
 `);
 function rig(reducedMotion=false){
  const bars={meterL:{style:{width:'0%'}},meterR:{style:{width:'0%'}}};
  const env={time:0,inRoom:true,next:0,frames:[],reads:0,BBAudio:{enabled:true,running:false,output:{}},document:{hidden:false},status:{textContent:'Tap Enable sound to resume.'},reducedMotion};
  Object.assign(env,{performance:{now:()=>env.time},inStudio:()=>env.inRoom,requestAnimationFrame:cb=>{env.frames.push(cb);return ++env.next},$:id=>bars[id],meter:{getFloatTimeDomainData(out){env.reads++;out.set([0,.5,-.25,0])}}});
  const ctx=create(env);
  return {env,ctx,bars,step(time){env.time=time;env.frames.shift()?.()}};
 }
 const delayed=rig();delayed.ctx.monitor();delayed.step(100);delayed.env.BBAudio.running=true;delayed.step(116);
 const firstPad={reads:delayed.env.reads,status:delayed.env.status.textContent,left:delayed.bars.meterL.style.width};
 const delayedPattern=rig();delayedPattern.ctx.setPlaying();delayedPattern.ctx.monitor();delayedPattern.env.BBAudio.running=true;delayedPattern.step(16);
 const immediate=rig();immediate.env.BBAudio.running=true;immediate.ctx.monitor();
 const stopped={};
 for(const [name,change] of Object.entries({
  mute:r=>{r.env.BBAudio.enabled=false},hide:r=>{r.env.document.hidden=true},exit:r=>{r.env.inRoom=false},
  replacement:r=>{r.env.BBAudio.output={}},stop:r=>{r.ctx.clearMeter()},timeout:()=>{},
 })) {
  const r=rig();r.ctx.monitor();change(r);r.step(name==='timeout'?551:16);
  stopped[name]=r.env.frames.length===0&&r.env.reads===0&&r.bars.meterL.style.width==='0%';
 }
 const reduced=rig(true);reduced.ctx.monitor();
 return {firstPad,pattern:delayedPattern.env.status.textContent,immediate:immediate.env.reads,stopped,reducedQueued:reduced.env.frames.length};
}

const result=run(readFileSync('axiom0-casino/floor/rooms.js','utf8'));
assert.deepEqual(result.firstPad,{reads:1,status:'Signal detected',left:'80%'});
assert.equal(result.pattern,'Playing · 92 BPM');
assert.equal(result.immediate,1);
assert(Object.values(result.stopped).every(Boolean),'Stop, mute, hide, exit, output replacement and timeout must terminate monitoring');
assert.equal(result.reducedQueued,0);
console.log(JSON.stringify(result));
