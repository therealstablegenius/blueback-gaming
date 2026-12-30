import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {TransportAudio}=await import('data:text/javascript;base64,'+(await readFile(new URL('./axiom0-casino/floor/transport-audio.js',import.meta.url))).toString('base64'));
function param(){return {value:0,setValueAtTime(v){this.value=v;},setTargetAtTime(v){if(!Number.isFinite(v))throw new TypeError("test AudioParam: non-finite target");this.value=v;}};}
function node(){return {gain:param(),frequency:param(),positionX:param(),positionY:param(),positionZ:param(),connect(){},disconnect(){},start(){this.started=true;},stop(){this.stopped=true;}};}
function context(){return {state:'suspended',sampleRate:100,currentTime:0,destination:{},listener:{positionX:param(),positionY:param(),positionZ:param(),forwardX:param(),forwardY:param(),forwardZ:param(),upX:param(),upY:param(),upZ:param()},createBuffer:(_n,len)=>({getChannelData:()=>new Float32Array(len)}),createGain:node,createOscillator:node,createBufferSource:node,createBiquadFilter:node,createPanner:node,async resume(){this.state='running';}};}
test('audio context is not created until opt-in; spatial sounds follow only visible nearby transport and stop on mute',async()=>{
 let created=0;const a=new TransportAudio({contextFactory:()=>{created++;return context();}});
 assert.equal(created,0);assert.equal(await a.toggle(),true);assert.equal(created,1);
 const camera={position:{x:0,y:0,z:0},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}};
 const layer={group:{visible:true},models:new Map([['a',{object:{position:{x:12,y:0,z:30}},speed:30}],['far',{object:{position:{x:5000,y:0,z:30}}}]])};
 const rail={group:{visible:true},models:new Map([['b',{object:{position:{x:6,y:0,z:9}},speed:5}]])};
 a.update(camera,layer,rail);assert.equal(a.voices.size,2);assert.equal(a.voices.get('aircraft:a').pan.positionX.value,12);
 const voice=a.voices.get('streetcar:b');assert.equal(await a.toggle(),false);assert.equal(a.voices.size,0);assert.ok(voice.osc.stopped&&voice.noise.stopped);
});

// Existing transport is optional but its update runs before the next KC frame is queued.
// Inject malformed in-memory speed only; no provider response or live records.
test('malformed speed cannot interrupt the next frame or leave a stale transport voice', async()=>{
 const a=new TransportAudio({contextFactory:context});
 assert.equal(await a.toggle(),true);
 const camera={position:{x:0,y:0,z:0},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}};
 const air={group:{visible:true},models:new Map([['test-air',{object:{position:{x:12,y:0,z:30}},speed:30}]])};
 const rail={group:{visible:true},models:new Map([['test-rail',{object:{position:{x:6,y:0,z:9}},speed:5}]])};
 let frames=0;const frame=()=>{a.update(camera,air,rail);frames++;};
 frame();assert.equal(a.voices.size,2);
 const initial=a.voices.get('streetcar:test-rail');
 for(const invalid of ["unavailable",{},NaN,Infinity,-Infinity]){
  rail.models.get('test-rail').speed=invalid;
  frame();
  assert.equal(a.voices.has('streetcar:test-rail'),false);
  assert.equal(a.voices.get('aircraft:test-air').osc.frequency.value,67);
 }
 assert.ok(initial.osc.stopped&&initial.noise.stopped);
 rail.models.get('test-rail').speed=8;frame();assert.equal(a.voices.get('streetcar:test-rail').osc.frequency.value,78.6);
 rail.models.get('test-rail').speed=null;frame();assert.equal(a.voices.get('streetcar:test-rail').osc.frequency.value,65);
 rail.group.visible=false;frame();assert.equal(a.voices.size,1);
 assert.equal(frames,9);
});
