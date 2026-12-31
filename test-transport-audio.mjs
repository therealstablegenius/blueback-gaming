import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {TransportAudio}=await import('data:text/javascript;base64,'+(await readFile(new URL('./axiom0-casino/floor/transport-audio.js',import.meta.url))).toString('base64'));
function param(){return {value:0,setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}};}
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
