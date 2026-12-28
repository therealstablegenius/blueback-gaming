import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {initial,step} from './preflight-workshop-core.js';
// Execute exact browser handler source against a minimal renderer/DOM boundary.
const browserSource=readFileSync(new URL('./preflight-workshop.js',import.meta.url),'utf8');
const handlerSource=browserSource.slice(browserSource.indexOf('function graphicsReady(){'),browserSource.indexOf('\ntry{\n renderer='));
function handlers(source,{lost=false,fail=false,ready=true}={}){
 const run=new Function('initial','step','lost','fail','initialReady',`
 let state=initial(),ready=initialReady,reads=0,updates=0,draws=0,labels=0;
 const renderer={getContext(){reads++;if(fail)throw Error('lost context');return {isContextLost:()=>lost}}};
 const elements=Object.fromEntries(['graphics','fallback','camera'].map(k=>[k,{hidden:true,disabled:false}]));
 const buttons=[{disabled:false},{disabled:false}],$=k=>elements[k],text=()=>{labels++};
 const performance={now:()=>0},room={update(){updates++;throw Error('unexpected render path')}};
 ${source}
 return {command,draw,report:()=>({state,ready,reads,updates,labels,elements,buttons})};
 `);
 return run(initial,step,lost,fail,ready);
}
test('all commands fail closed before the DOM context-lost event',()=>{
 const actions=['cw','ccw','raise','lower','aim-left','aim-right','fault','capture','reset'];
 for(const action of actions){const h=handlers(handlerSource,{lost:true});h.command(action);const r=h.report();assert.deepEqual(r.state,initial());assert.equal(r.ready,false);assert.equal(r.updates,0);assert.equal(r.labels,0);assert.equal(r.reads,1);assert.ok(r.buttons.every(b=>b.disabled));assert.equal(r.elements.fallback.hidden,false);}
});
test('draw fails closed before context event; thrown context accessor also blocks',()=>{
 const h=handlers(handlerSource,{lost:true});h.draw();assert.equal(h.report().updates,0);assert.equal(h.report().ready,false);
 const thrown=handlers(handlerSource,{fail:true});thrown.command('capture');assert.deepEqual(thrown.report().state,initial());assert.equal(thrown.report().elements.graphics.textContent,'3D unavailable');
});
test('unavailable renderer never reads context or alters state',()=>{
 const h=handlers(handlerSource,{ready:false});h.command('aim-right');h.draw();assert.deepEqual(h.report().state,initial());assert.equal(h.report().reads,0);assert.equal(h.report().updates,0);
});
test('healthy context passes the guard and changes aim exactly once',()=>{
 // Replace only draw to observe the successful command boundary without WebGL.
 const source=handlerSource.replace(/function draw\(\)\{[\s\S]*?(?=\nfunction command)/,'function draw(){updates++}');
 const h=handlers(source);h.command('aim-right');const r=h.report();assert.equal(r.state.aim,1);assert.equal(r.labels,1);assert.equal(r.updates,1);assert.equal(r.ready,true);
});
