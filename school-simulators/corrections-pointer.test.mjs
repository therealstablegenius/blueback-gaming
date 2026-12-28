import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as C from './corrections/accountability-core.js';
const source=readFileSync('school-simulators/corrections/accountability.js','utf8');
const e=(x=50,over={})=>({pointerId:1,isPrimary:true,button:0,clientX:x,clientY:50,...over});
const make=()=>C.createStationPress();
test('press is not a model action and valid release is single-use',()=>{
 const p=make(),s=C.create();assert.equal(p.begin(e(),'intake','toReview'),true);
 assert.equal(s.active,null);assert.equal(p.station,'intake');
 assert.equal(p.finish(e(),'intake','toReview'),'toReview');
 assert.equal(p.station,null);assert.equal(p.finish(e(),'intake','toReview'),null);
});
test('orphan, right, secondary, invalid pointer and disabled target rejected',()=>{
 const p=make();assert.equal(p.finish(e(),'intake','toReview'),null);
 for(const over of [{isPrimary:false},{button:2},{pointerId:-1},{clientX:NaN},{clientY:Infinity}])
  assert.equal(p.begin(e(50,over),'intake','toReview'),false);
 assert.equal(p.begin(e(),null,'toReview'),false);assert.equal(p.begin(e(),'intake',undefined),false);
});
test('same pointer, target and action must all match',()=>{
 for(const [target,action] of [['review','inspect'],['intake','repair'],[null,null]]){
  const p=make();p.begin(e(),'intake','toReview');assert.equal(p.finish(e(),target,action),null);assert.equal(p.station,null);
 }
 const p=make();p.begin(e(),'intake','toReview');
 assert.equal(p.finish(e(50,{pointerId:2,isPrimary:false}),'intake','toReview'),null);
 assert.equal(p.station,'intake');assert.equal(p.finish(e(),'intake','toReview'),'toReview');
});
test('10 CSS pixel radial threshold exact, diagonal and far release reject',()=>{
 const p=make();p.begin(e(),'intake','toReview');assert.equal(p.finish(e(60),'intake','toReview'),'toReview');
 p.begin(e(),'intake','toReview');assert.equal(p.finish(e(60.01),'intake','toReview'),null);
 p.begin(e(),'intake','toReview');assert.equal(p.finish(e(58,{clientY:58}),'intake','toReview'),null);
});
test('drag out then back never restores the canceled press',()=>{
 const p=make();p.begin(e(),'intake','toReview');
 assert.equal(p.move(e(100),null),false);assert.equal(p.move(e(),'intake'),false);
 assert.equal(p.finish(e(),'intake','toReview'),null);
 p.begin(e(),'intake','toReview');assert.equal(p.move(e(61),'intake'),false);assert.equal(p.finish(e(),'intake','toReview'),null);
});
test('interrupt owner only, reset, and overlapping pointer down fail closed',()=>{
 const p=make();p.begin(e(),'intake','toReview');p.interrupt(e(50,{pointerId:2}));assert.equal(p.station,'intake');
 p.interrupt(e());assert.equal(p.station,null);assert.equal(p.finish(e(),'intake','toReview'),null);
 p.begin(e(),'intake','toReview');p.cancel();assert.equal(p.station,null);
 p.begin(e(),'intake','toReview');assert.equal(p.begin(e(50,{pointerId:2,isPrimary:false}),'intake','toReview'),false);
 assert.equal(p.finish(e(),'intake','toReview'),null);
});
test('non-primary owner release cancels, not commits',()=>{
 const p=make();p.begin(e(),'intake','toReview');
 assert.equal(p.finish(e(50,{isPrimary:false}),'intake','toReview'),null);assert.equal(p.station,null);
 p.begin(e(),'intake','toReview');assert.equal(p.finish(e(50,{button:2}),'intake','toReview'),null);
});
// Run actual room handler declarations and real core with synthetic DOM/raycast.
// This deliberately does not instantiate Three.js or claim browser verification.
function harness(){
 const stationFn=source.slice(source.indexOf('function stationAction('),source.indexOf('function draw('));
 const runFn=source.slice(source.indexOf('function load('),source.indexOf('function loop('));
 const failFn=source.slice(source.indexOf('function fail('),source.indexOf('for(const a of actions)$(a).addEventListener'));
 const start=source.includes('// Raycast only active gestures')?source.indexOf('// Raycast only active gestures'):source.indexOf("canvas.addEventListener('pointerup'");
 const handlerFns=source.slice(start,source.indexOf('try{make();'));
 return new Function('C',`
 let s=C.create(),ready=true,active=true,last=0,acc=0,frame=0,observer=null,draws=0,rays=0;
 const stationPress=C.createStationPress?.(),instruction='fixture',map={},nodes={},hits=[],camera={};
 const $=id=>nodes[id]??=( {value:'missing',textContent:''} );
 const sync=()=>{},visuals=()=>{},draw=()=>{draws++},cancelAnimationFrame=()=>{};
 const install=where=>(type,fn)=>map[where+':'+type]=fn;
 const canvas={addEventListener:install('canvas'),getBoundingClientRect:()=>({left:0,top:0,right:300,bottom:100,width:300,height:100}),setPointerCapture:()=>{}};
 const window={addEventListener:install('window')},document={hidden:false,addEventListener:install('document')};
 const THREE={Vector2:class {constructor(x,y){this.x=x;this.y=y}},Raycaster:class {setFromCamera(p){this.x=(p.x+1)*150;this.y=(1-p.y)*50}intersectObjects(){rays++;const x=this.x,y=this.y,station=y>=30&&y<=70?(x>=10&&x<=90?'intake':x>=110&&x<=190?'review':x>=210&&x<=290?'response':null):null;return station?[{object:{userData:{station}}}]:[]}}};
 ${stationFn}
 ${runFn}
 ${failFn}
 ${handlerFns}
 return {get s(){return s},get ready(){return ready},get draws(){return draws},get rays(){return rays},fire(type,event={},where='canvas'){map[where+':'+type]?.(event)},run,load,tick(n){for(let i=0;i<n;i++)C.tick(s)},hide(){document.hidden=true;map['document:visibilitychange']?.({})}};
 `)(C);
}
test('actual handler: orphan primary or secondary pointerup does not transfer',()=>{
 for(const over of [{},{isPrimary:false,button:2,pointerId:9}]){
  const h=harness();h.fire('pointerup',e(50,over));assert.equal(h.s.active,null);
 }
});
test('actual handler: normal two-step gesture transfers once, no action on down',()=>{
 const h=harness();h.fire('pointerdown',e());assert.equal(h.s.active,null);
 h.fire('pointerup',e());assert.equal(h.s.active?.item,'packet');assert.equal(h.s.events.length,1);
 h.fire('pointerup',e());assert.equal(h.s.events.length,1);h.tick(120);assert.equal(h.s.packet,'review');
});
test('actual handler: cancel on drag, cancel, capture loss, leave or blur',()=>{
 for(const action of [
  h=>{h.fire('pointermove',e(150));h.fire('pointermove',e())},
  h=>h.fire('pointercancel',e()),h=>h.fire('lostpointercapture',e()),h=>h.fire('pointerleave',e()),
  h=>h.fire('blur',{},'window'),h=>h.hide(),h=>h.load()
 ]){
  const h=harness();h.fire('pointerdown',e());action(h);h.fire('pointerup',e());assert.equal(h.s.active,null);
 }
});
test('actual handler: disabled review on down cannot become legal on release after dock',()=>{
 const h=harness();h.run('toReview');h.fire('pointerdown',e(150));h.tick(120);h.fire('pointerup',e(150));
 assert.equal(h.s.review,'pending');assert.equal(h.s.summary,null);assert.equal(h.s.events.length,2);
});
test('actual handler: native action during press cancels old station action',()=>{
 const h=harness();h.run('toReview');h.tick(120);h.fire('pointerdown',e(150));h.run('inspect');
 h.fire('pointerup',e(150));assert.equal(h.s.review,'rejected');assert.equal(h.s.active,null);
});
test('actual handler: intervening invalid native dispatch clears pending press',()=>{
 const h=harness();h.fire('pointerdown',e());h.run('inspect');h.fire('pointerup',e());assert.equal(h.s.active,null);
});
test('actual handler: context loss prevents completion and export eligibility',()=>{
 const h=harness();h.fire('pointerdown',e());h.fire('webglcontextlost',{preventDefault(){}});
 h.fire('pointerup',e());assert.equal(h.ready,false);assert.equal(h.s.active,null);assert.equal(C.report(h.s),null);
});
test('actual interactive handlers preserve full fictional missing-marker replay',()=>{
 const h=harness();const click=x=>{h.fire('pointerdown',e(x));h.fire('pointerup',e(x))};
 click(50);h.tick(120);click(150);assert.equal(h.s.review,'rejected');click(150);h.tick(120);
 h.run('repair');click(50);h.tick(120);click(150);assert.equal(h.s.review,'verified');
 click(150);h.tick(120);click(250);h.run('record');const r=C.report(h.s);
 assert.equal(r.fixedTicks,480);assert.equal(r.repaired,true);assert.equal(r.privateRecordRemainedAtReview,true);
 assert.equal(r.summaryAcknowledged,true);assert.equal(r.events.at(-1).action,'record');
 assert.equal('pointerId' in r,false);
});
test('no redraw or raycast work from orphan move/release; held feedback clears',()=>{
 const h=harness();let before=h.draws,rays=h.rays;h.fire('pointermove',e());h.fire('pointerup',e());assert.equal(h.draws,before);assert.equal(h.rays,rays);
 h.fire('pointerdown',e());assert.equal(h.draws,before+1);h.fire('pointermove',e(52));assert.equal(h.draws,before+1);
 h.fire('pointermove',e(80));assert.equal(h.draws,before+2);h.fire('pointerup',e());assert.equal(h.draws,before+2);
});
