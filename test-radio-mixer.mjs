import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EQ_FREQUENCIES,mixLevels,volumeGain,bandGain,meterFromSamples,createSignalGraph} from './public/radio-mixer-core.js';
test('crossfader is equal-power and cue solos one deck',()=>{
 for(let p=0;p<=100;p++){const [a,b]=mixLevels(p);assert.ok(Math.abs(a*a+b*b-1)<1e-12);}
 assert.deepEqual(mixLevels(0),[1,0]);assert.ok(mixLevels(100)[0]<1e-12);
 assert.deepEqual(mixLevels(50,'a'),[1,0]);assert.deepEqual(mixLevels(50,'b'),[0,1]);assert.ok(mixLevels(NaN).every(Number.isFinite));
});
test('volume and ten-band controls are bounded',()=>{
 assert.equal(EQ_FREQUENCIES.length,10);assert.equal(volumeGain(-1),0);assert.equal(volumeGain(101),1);assert.equal(bandGain(-100),-12);assert.equal(bandGain(100),12);assert.equal(bandGain(NaN),0);
});
test('meter calculation reports silence and measures supplied signal arrays',()=>{
 assert.deepEqual(meterFromSamples([]),{peak:0,rms:0});assert.deepEqual(meterFromSamples([0,0,0]),{peak:0,rms:0});assert.deepEqual(meterFromSamples([.5,-.5,.5,-.5]),{peak:.5,rms:.5});assert.deepEqual(meterFromSamples([NaN,Infinity,0]),{peak:0,rms:0});
});
test('mock signal graph connects two media decks through EQ, pan, compressor and actual analyser',()=>{
 const nodes=[];function node(type){const n={type,frequency:{value:0},gain:{value:1},Q:{value:0},pan:{value:0},threshold:{value:0},knee:{value:0},ratio:{value:0},attack:{value:0},release:{value:0},links:[],connect(to){this.links.push(to)}};nodes.push(n);return n;}
 const c={sampleRate:48000,destination:node('output'),createMediaElementSource:()=>node('source'),createGain:()=>node('gain'),createBiquadFilter:()=>node('eq'),createStereoPanner:()=>node('pan'),createDynamicsCompressor:()=>node('compressor'),createAnalyser:()=>node('analyser')};
 const graph=createSignalGraph(c,[{},{}]);assert.equal(graph.channels.length,2);assert.equal(graph.bands.length,10);assert.equal(graph.bands[0].type,'lowshelf');assert.equal(graph.bands.at(-1).type,'highshelf');assert.equal(graph.limiter.ratio.value,12);assert.equal(graph.analyser.fftSize,1024);assert.equal(graph.analyser.links[0],c.destination);assert.equal(graph.master.links[0],graph.analyser);assert.equal(graph.limiter.links[0],graph.master);
});
test('local deck UI is explicit and does not generate, fetch or automatically play music',()=>{
 const html=readFileSync('public/sexchun8-radio.html','utf8'),js=readFileSync('public/radio-mixer.js','utf8'),core=readFileSync('public/radio-mixer-core.js','utf8');
 for(const k of ['deck-a-file','deck-b-file','enable-mixer','crossfader','master-volume','cue-select','eq-bands','real-spectrum','artist-search','favorites-only'])assert.match(html,new RegExp('id="'+k+'"'));
 assert.doesNotMatch(html,/<iframe|autoplay/);assert.doesNotMatch(js,/\.play\(|\bfetch\(/);assert.doesNotMatch(core,/createOscillator|createBufferSource|\bfetch\(/);assert.match(js,/URL\.createObjectURL\(file\)/);assert.match(js,/getFloatTimeDomainData/);assert.match(js,/getByteFrequencyData/);
});
