// Local regression test. Requires Node only and never opens a device.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const binary=readFileSync(new URL('../public/blueback-university/axiom0.wasm',import.meta.url));
const code=readFileSync(new URL('../public/blueback-university/axiom0-worklet.js',import.meta.url),'utf8');
const module=new WebAssembly.Module(binary);

test('AXIOM0 is self-contained and the microphone and speaker graphs have independent buffers',()=>{
  assert.deepEqual(WebAssembly.Module.imports(module),[]);
  let Processor;
  class ProcessorBase { port={messages:[],postMessage(record){this.messages.push(record)},close(){}} }
  vm.runInNewContext(code,{AudioWorkletProcessor:ProcessorBase,registerProcessor(name,p){
    assert.equal(name,'blueback-axiom0');Processor=p;
  },sampleRate:48000,WebAssembly});
  const make=input=>new Processor({processorOptions:{input,module}});
  const speaker=make(false),mic=make(true);
  const signal=Float32Array.from({length:128},(_,i)=>.1*Math.sin(i/7));
  signal[32]=NaN;
  const silence=new Float32Array(128);
  for(let i=0;i<40;i++){
    const l=new Float32Array(128),r=new Float32Array(128),mono=new Float32Array(128);
    assert.equal(speaker.process([[signal,silence]],[[l,r]]),true);
    assert.equal(mic.process([[silence]],[[mono]]),true);
    assert.ok(l.every(Number.isFinite) && l.some(x=>Math.abs(x)>.05));
    assert.ok(mono.every(x=>x===0) && r.every(x=>x===0));
  }
  assert.ok(speaker.port.messages[0].repaired>0);
  assert.equal(mic.port.messages[0].peak,0);
  mic.port.onmessage({data:'close'});
  assert.equal(mic.process([[silence]],[[silence]]),false);
});
