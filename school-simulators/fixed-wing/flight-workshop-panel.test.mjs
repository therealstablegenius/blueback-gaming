import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {create,start,advance,freeze,restore,attitude,instrument,horizonTransform} from '../../dist-school-preview/casino-floor/flight-workshop-core.js';
const source=readFileSync(new URL('./flight-workshop.js',import.meta.url),'utf8');
// Exercise exact view functions with DOM/Canvas/material stubs, not WebGL.
function view(c){
 const a=source.indexOf('const rad='),b=source.indexOf('function material(',a),p=source.indexOf('function paintPanel()'),q=source.indexOf('const offset=',p);
 if([a,b,p,q].some(x=>x<0))throw Error('view boundaries missing');
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{textContent:''});return nodes.get(id);};
 const draws=[],colors=[],texture={needsUpdate:false},lamp={color:{setHex:x=>colors.push(x)},emissive:{setHex:x=>colors.push(x)}};
 const noop=()=>{},g={fillRect:noop,save:noop,beginPath:noop,rect:noop,clip:noop,translate:noop,rotate:noop,moveTo:noop,lineTo:noop,stroke:noop,restore:noop,strokeRect:noop,fillText:(str,x,y)=>draws.push({str,x,y})};
 const fn=new Function('c','$','attitude','instrument','horizonTransform','ready','displayCtx','displayTexture','statusLamp','clear','controlStatus',
  "let lastRead='',lastPanel='',lastLamp='',pageAway=false;"+source.slice(a,b)+source.slice(p,q)+";return {metrics,paintPanel};");
 return {...fn(c,$,attitude,instrument,horizonTransform,true,g,texture,lamp,noop,noop),nodes,draws,colors,texture,$};
}
const step=c=>advance(c,16667,{pitch:.8,roll:.7});
test('exact view writes matching measurement, delivery, age and sampled label',()=>{
 const c=create();start(c);for(let n=0;n<8;n++)step(c);const v=view(c);v.metrics();v.paintPanel();
 assert.equal(v.$('sample-tick').textContent,'5');assert.equal(v.$('delivery-tick').textContent,'8');assert.equal(v.$('sample-age').textContent,'50 ms');
 assert.ok(v.$('fault').textContent.includes('synthetic 12 Hz'));assert.ok(v.draws.some(x=>x.str==='SIM SAMPLE 5  /  DELIVERY 8'));assert.equal(v.colors.at(-1),0x31c69c);
 const count=v.draws.length;v.paintPanel();assert.equal(v.draws.length,count);
});
test('held and stale states appear as distinct text plus physical lamp state',()=>{
 const c=create();start(c);for(let n=0;n<8;n++)step(c);const v=view(c);freeze(c);v.metrics();v.paintPanel();
 assert.ok(v.$('fault').textContent.includes('SIMULATED FREEZE'));assert.ok(v.draws.some(x=>x.str==='SIM FREEZE'));assert.equal(v.colors.at(-1),0xffbd5e);
 for(let n=0;n<5;n++)step(c);v.metrics();v.paintPanel();assert.equal(v.$('sample-tick').textContent,'5');assert.equal(v.$('delivery-tick').textContent,'8');
 assert.equal(v.$('sample-age').textContent,'133 ms');assert.ok(v.$('fault').textContent.includes('SIMULATED STALE'));assert.ok(v.draws.some(x=>x.str==='SIM STALE'));assert.equal(v.colors.at(-1),0xff775f);
 restore(c);v.metrics();v.paintPanel();assert.equal(v.$('sample-tick').textContent,'10');assert.equal(v.$('delivery-tick').textContent,'13');assert.equal(v.colors.at(-1),0x31c69c);
});

