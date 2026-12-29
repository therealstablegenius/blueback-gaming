// Native controller/simulation regression; no browser or renderer required.
// Reuse the actual event loop, substituting only DOM, storage and the draw sink.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as core from '../public/the-don/mobility-core.js';
import {MobilityInput,MobilityMotion,menuDirection} from '../public/the-don/mobility-input.js';
import {suspendMobilityForGraphics} from '../public/the-don/mobility-graphics.js';
import {createMobilityRecords} from '../public/the-don/mobility-records.js';
import {GARDEN_KEY} from '../public/the-don/garden-profile.js';
import {browseFleet,FLEET_PROGRESS_LABELS,fleetSelection,renderFleetList,fleetComparison,renderFleetComparison} from '../public/the-don/mobility-hangar.js';

const virtualPad=(buttons=[],axes=[0,0])=>[{index:0,id:'virtual',connected:true,mapping:'standard',axes,buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i),value:+buttons.includes(i)}))}];

test('resume neutral gate preserves identity and discards held axes, shoulders and action edges in every vehicle context',()=>{
 let checked=0;
 for(const craft of core.FLEET)for(const role of ['don','ally'])for(let chapter=1;chapter<=9;chapter++){
  const input=new MobilityInput(),s=core.begin(core.createMobility(craft.id,role,chapter));
  input.poll(virtualPad());
  core.stepMobility(s,.06,input.poll(virtualPad([5],[1,-1])));
  core.toggleMobilityPause(s);core.toggleMobilityPause(s);
  input.requireNeutral();
  const before={x:s.player.x,y:s.player.y,power:s.throttle,uses:s.auxUses};
  for(let i=0;i<3;i++){
   const pad=input.poll(virtualPad([0,5],[1,-1]));
   assert.equal(pad.armed,false);assert.deepEqual(pad.edges,[]);
   assert.deepEqual([pad.x,pad.y,pad.power],[0,0,0]);
   core.stepMobility(s,.06,pad);
  }
  assert.deepEqual({x:s.player.x,y:s.player.y,power:s.throttle,uses:s.auxUses},before);
  assert.equal(input.poll(virtualPad()).armed,true);
  const fresh=input.poll(virtualPad([0,5],[1,-1]));
  assert.deepEqual(fresh.edges,[0,5]);assert.equal(fresh.power,1);
  core.stepMobility(s,.06,fresh);assert.ok(s.player.x>before.x&&s.throttle>before.power);
  input.requireNeutral();assert.equal(input.poll([]).lost,true);
  assert.equal(input.poll(virtualPad([9])).armed,false);
  checked++;
 }
 assert.equal(checked,core.FLEET.length*18);
});

function fixture(role,chapter=9,craft="deepwatch",{embedded=false,autoStart=true,recordStorage}={}){
 const ids=new Map(),motionButtons=new Map();
 const doc={hidden:false,activeElement:null,body:{dataset:{},classList:{toggle(){}}},addEventListener(){},querySelectorAll(selector){return selector==='[data-motion]'?[...motionButtons.values()]:[]}};
 class Element {
  constructor(tag,id=''){this.tagName=tag.toUpperCase();this.id=id;this.children=[];this.dataset={};this.style={};this.attrs={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.ownerDocument=doc}
  append(...nodes){for(const e of nodes){e.parent=this;this.children.push(e)}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  descendants(){return this.children.flatMap(e=>[e,...e.descendants()])}
  contains(element){return element===this||this.descendants().includes(element)}
  compareDocumentPosition(other){
   let root=this;while(root.parent)root=root.parent;
   const nodes=[root,...root.descendants()],from=nodes.indexOf(this),to=nodes.indexOf(other);
   if(from<0||to<0)return 1;
   return to<from?2:to>from?4:0;
  }
  querySelectorAll(q){
   return this.descendants().filter(e=>e.tagName==='BUTTON'||q==='button,select'&&e.tagName==='SELECT')
  }
  getClientRects(){return this.hidden||this.parent?.getClientRects().length===0?[]:[{}]}
  querySelector(q){return q==='[aria-pressed=true]'?this.children.find(e=>e.attrs['aria-pressed']==='true'):null}
  addEventListener(type,handler){(this.events??=new Map()).set(type,handler)}
  emit(type,event){this.events?.get(type)?.(event)}
  focus(){doc.activeElement=this}
  blur(){doc.activeElement=null}
  click(){this.onclick?.({preventDefault(){}})}
 }
 const html=readFileSync(new URL('../public/the-don/mobility.html',import.meta.url),'utf8');
 for(const m of html.matchAll(/<([a-z]+)[^>]*?\bid="([^"]+)"[^>]*>/g)){
  const el=new Element(m[1],m[2]);el.hidden=/\bhidden\b/.test(m[0]);ids.set(el.id,el);
 }
 for(const [,motion] of html.matchAll(/<button[^>]*data-motion="([^"]+)"/g)){
  const el=new Element('button');el.dataset.motion=motion;el.captured=new Set();el.captureRequests=[];
  el.setPointerCapture=id=>{el.captureRequests.push(id);el.captured.add(id)};
  el.hasPointerCapture=id=>el.captured.has(id);motionButtons.set(motion,el);
 }
 const $=id=>{assert.ok(ids.has(id),'missing UI element '+id);return ids.get(id)};
 doc.getElementById=$;doc.createElement=tag=>new Element(tag);
 $('role').value='ally';$('quality').value='auto';$('fleet-order').value='catalog';$('fleet-progress').value='all';$('fleet-progress').options=['all','untried','rings','support','complete'].map(value=>({value,textContent:''}));
 $('hangar').append(...['role','episode','quality','categories','fleet-search','fleet-clear','fleet-order','fleet-progress','fleet-reset-filters','fleet-retry-records','fleet','inspect-vehicle','start','vehicle-inspection'].map($));
 $('vehicle-inspection').append(...['vehicle-preview-title','vehicle-preview-close','vehicle-preview-turn','vehicle-preview-quality'].map($));
 $('result').append($('result-retry-records'),$('again'),$('retry'));
 const listeners=new Map(),storage=recordStorage??{getItem:()=>null,setItem(){}},win={localStorage:storage,addEventListener(type,fn){const list=listeners.get(type)??[];list.push(fn);listeners.set(type,list)}};
 const emit=(type,event={})=>{for(const fn of listeners.get(type)??[])fn(event)};
 const exits=[];win.parent=embedded?{postMessage:(message,origin)=>exits.push({message,origin})}:win;
 $('campaign-return').onclick=()=>exits.push({route:'standalone'});
 // Track the same opener contract as the actual static PBR inspector. The
 // fake graphics sink records lifecycle only; it does not render any model.
 let previewOpener=null,previewOpens=0,previewCloses=0;
 const panel=$('vehicle-inspection');
 const preview={show(id,trigger){
  if(previewOpener)previewOpener.setAttribute('aria-expanded','false');
  previewOpener=trigger;trigger.setAttribute('aria-expanded','true');
  panel.hidden=false;panel.dataset.modelId=id;previewOpens++;$('vehicle-preview-title').focus();
 },close(){
  if(previewOpener){previewOpener.setAttribute('aria-expanded','false');previewOpener=null;previewCloses++;}
  panel.hidden=true;delete panel.dataset.modelId;
 }};
 $('vehicle-preview-close').onclick=()=>{const opener=previewOpener;preview.close();if(opener&&!opener.disabled&&!opener.hidden)opener.focus()};
 let now=0,callback,pads=virtualPad(),raf=fn=>{callback=fn;return 1},draws=0,graphicsReady=true;
 const renderer=class {canRender(){return graphicsReady}setup(){}render(){draws++}close(){}telemetry(){return {}}};
 // This test-only wrapper binds the real imported logic and runs the exact
 // mobility.js top-level code with a fake DOM instead of a browser.
 const bindings={...core,MobilityInput,MobilityMotion,menuDirection,suspendMobilityForGraphics,createMobilityRecords,browseFleet,FLEET_PROGRESS_LABELS,fleetSelection,renderFleetList,fleetComparison,renderFleetComparison,
  GARDEN_KEY,MobilityRenderer:renderer,createAssetPreview:()=>preview,
  document:doc,window:win,localStorage:storage,location:{origin:'https://example.test',search:'?vehicle='+craft+'&episode='+chapter+'&role='+role+(embedded?'&embedded=1':'')},
  navigator:{getGamepads:()=>pads},performance:{now:()=>now},requestAnimationFrame:raf,cancelAnimationFrame(){}};
 const source=readFileSync(new URL('../public/the-don/mobility.js',import.meta.url),'utf8').replace(/^import .*$/gm,'');
 Function(...Object.keys(bindings),source)(...Object.values(bindings));
 const tick=(n=1)=>{for(let i=0;i<n;i++){now+=16;callback(now)}};
 const set=(buttons=[],axes=[0,0])=>{pads=virtualPad(buttons,axes)};
 const snap=()=>win.TheDonMobility.snapshot();
 if(autoStart){$('start').click();tick(2);assert.equal(snap().status,'playing');assert.equal(snap().role,role);assert.equal(snap().episode,chapter);assert.equal(snap().id,craft)}
 return {$,tick,set,snap,exits,emit,storage,motionButtons,previewCounts:()=>[previewOpens,previewCloses],draws:()=>draws,graphics:ready=>{graphicsReady=ready},disconnect:()=>{pads=[]},setPads:next=>{pads=next}};
}
const controls=s=>[s.player.x,s.player.y,s.throttle,s.auxUses];
test('real vehicle event loop requires neutral after pause-button and controller-menu resume, without blocking normal fresh controls',()=>{
 for(const [role,method] of [['don','button'],['ally','menu']]){
  const f=fixture(role);
  f.set([0,5],[1,-1]);f.tick(3);
  f.$('pause').click();assert.equal(f.snap().status,'paused');
  const frozen=f.snap();f.tick(4);assert.deepEqual(f.snap(),frozen);
  if(method==='menu'){f.set([0,5,9],[1,-1]);f.tick();f.set([0,5],[1,-1])}
  else f.$('pause').click();
  assert.equal(f.snap().status,'playing');
  f.tick(3);assert.deepEqual(controls(f.snap()),controls(frozen));
  assert.ok(f.snap().player.z<frozen.player.z,'course clock resumes without stale steering');
  assert.equal(f.$('controller-status').textContent,'Release controller controls to continue');
  f.set();f.tick();assert.equal(f.$('controller-status').textContent,'Controller ready');
  f.set([5],[1,-1]);f.tick(3);
  assert.ok(f.snap().player.x>frozen.player.x&&f.snap().player.y>frozen.player.y&&f.snap().throttle>frozen.throttle);
  // Disconnect during the neutral-required interval must still pause.
  f.$('pause').click();f.$('pause').click();
  f.tick();f.disconnect();f.tick();assert.equal(f.snap().status,'paused');
 }
});

test('paused controller inspection redraws once per fresh edge without advancing course in every role/chapter/craft context',()=>{
 let checked=0;
 for(const craft of core.FLEET)for(const role of ['don','ally'])for(let chapter=1;chapter<=9;chapter++){
  const f=fixture(role,chapter,craft.id);
  f.set([9]);f.tick();f.set();f.tick();
  const frozen=f.snap(),baseline=f.draws();assert.equal(frozen.status,'paused');
  // A/auxiliary, axes and power must not leak into the paused inspection.
  f.set([0,2,3,5],[1,-1]);f.tick();
  const inspected=f.snap();
  assert.notEqual(inspected.view,frozen.view);
  assert.notEqual(inspected.lights,frozen.lights);
  assert.deepEqual({...inspected,view:frozen.view,lights:frozen.lights},frozen);
  assert.equal(f.draws(),baseline+1,'camera and light coalesce');
  f.tick(5);assert.deepEqual(f.snap(),inspected);assert.equal(f.draws(),baseline+1,'held buttons must not toggle again');
  f.set();f.tick();
  // Unavailable graphics must not change presentation or queue a frame.
  f.graphics(false);f.set([2,3]);f.tick();
  assert.deepEqual(f.snap(),inspected);assert.equal(f.draws(),baseline+1);
  f.set();f.tick();f.graphics(true);f.tick();
  assert.deepEqual(f.snap(),inspected);assert.equal(f.draws(),baseline+1);
  f.set([2,3]);f.tick();f.set();f.tick();
  assert.deepEqual(f.snap(),frozen);assert.equal(f.draws(),baseline+2);
  // Menu has precedence over simultaneously pressed inspection/action buttons.
  f.set([0,2,3,9],[1,-1]);f.tick();
  const resumed=f.snap();assert.equal(resumed.status,'playing');
  assert.equal(resumed.view,frozen.view);assert.equal(resumed.lights,frozen.lights);
  assert.deepEqual(controls(resumed),controls(frozen));
  f.tick(3);assert.deepEqual(controls(f.snap()),controls(frozen));
  f.set();f.tick();f.set([9]);f.tick();f.set();f.tick();
  f.set([1,2,3]);f.tick();assert.equal(f.snap(),null,'B exits paused course without inspection or rescue');
  checked++;
 }
 assert.equal(checked,core.FLEET.length*18);
});

test('fresh controller Back dismisses inspection then exits the hangar via the existing standalone or embedded return route',()=>{
 for(const embedded of [false,true])for(const chapter of [1,5,9]){
  const f=fixture('ally',chapter,embedded?'dustkart':'deepwatch',{embedded,autoStart:false});
  // Initial connection with Back held must not navigate.
  f.set([1]);f.tick(4);assert.deepEqual(f.exits,[]);
  f.set();f.tick();
  f.$('inspect-vehicle').click();assert.equal(f.$('vehicle-inspection').hidden,false);
  f.set([0,1,13]);f.tick();assert.equal(f.$('vehicle-inspection').hidden,true);
  f.tick(5);assert.deepEqual(f.exits,[]);assert.equal(f.snap(),null);
  f.set();f.tick();f.set([1]);f.tick(5);
  const expected=embedded?{message:'the-don-return-to-mission',origin:'https://example.test'}:{route:'standalone'};
  assert.deepEqual(f.exits,[expected]);
 }
});

test('paused course Back returns only to hangar until the controller releases and presses it again',()=>{
 const f=fixture('don');
 f.set([9]);f.tick();f.set();f.tick();assert.equal(f.snap().status,'paused');
 f.set([1]);f.tick(5);assert.equal(f.snap(),null);assert.deepEqual(f.exits,[]);
 f.set();f.tick();f.set([1]);f.tick(3);assert.deepEqual(f.exits,[{route:'standalone'}]);
});

test('debrief Back has priority over a simultaneous replay selection and does not cascade to campaign',()=>{
 const f=fixture('ally',1,'zephyr');
 for(let i=0;i<10000&&f.snap()?.status==='playing';i++)f.tick();
 assert.equal(f.snap().status,'complete');
 f.$('retry').focus();
 f.set([0,1]);f.tick(5);assert.equal(f.snap(),null);assert.deepEqual(f.exits,[]);
 f.set();f.tick();f.set([1]);f.tick();assert.deepEqual(f.exits,[{route:'standalone'}]);
});

test('controller inspection navigation stays within the open turntable and never starts a course from stale background focus',()=>{
 for(const embedded of [false,true])for(const role of ['don','ally'])for(const chapter of [1,5,9]){
  const f=fixture(role,chapter,embedded?'dustkart':'deepwatch',{embedded,autoStart:false});
  f.tick();const tap=button=>{f.set([button]);f.tick();f.set();f.tick()};
  const active=()=>f.$('hangar').ownerDocument.activeElement?.id;
  f.$('inspect-vehicle').click();
  tap(13);assert.equal(active(),'vehicle-preview-close');
  tap(12);assert.equal(active(),'vehicle-preview-quality','up wraps within inspection, never to Start');
  tap(13);assert.equal(active(),'vehicle-preview-close');
  tap(13);assert.equal(active(),'vehicle-preview-turn');
  tap(13);assert.equal(active(),'vehicle-preview-quality');
  tap(13);assert.equal(active(),'vehicle-preview-close','down wraps within inspection, never to role fields');
  // A mouse/keyboard focus change or graphics interruption can move focus
  // outside the currently available controller menu.
  f.$('start').focus();tap(0);
  assert.equal(f.snap(),null,'stale background A must not launch the course');
  assert.equal(active(),'vehicle-preview-close');
  f.$('vehicle-preview-turn').disabled=true;f.$('vehicle-preview-quality').disabled=true;
  f.$('vehicle-preview-quality').focus();tap(0);
  assert.equal(active(),'vehicle-preview-close');
  assert.equal(f.$('vehicle-inspection').hidden,false,'recover focus without activating Close');
  tap(13);assert.equal(active(),'vehicle-preview-close');
  tap(1);assert.equal(f.$('vehicle-inspection').hidden,true);
  assert.equal(active(),'inspect-vehicle');assert.equal(f.snap(),null);
 }
});

test('embedded hangar reset restores only cave vehicles, preserving the campaign handoff and controller focus',()=>{
 for(const [role,episode] of [['ally',1],['don',9]]){
  const f=fixture(role,episode,'shieldkart',{embedded:true,autoStart:false}),$=f.$;
  assert.deepEqual($('fleet').children.map(e=>e.dataset.craft),['dustkart','shieldkart']);
  assert.deepEqual($('fleet-progress').options.map(o=>o.textContent.slice(-3)),['(2)','(2)','(0)','(0)','(0)']);
  $('fleet-progress').value='complete';$('fleet-search').value='absent';$('categories').children[0].click();
  assert.equal($('fleet').children.length,0);assert.equal($('start').disabled,true);assert.equal($('fleet-reset-filters').disabled,false);
  $('fleet-reset-filters').focus();f.tick();f.set([0]);f.tick();f.set();f.tick();
  assert.deepEqual($('fleet').children.map(e=>e.dataset.craft),['dustkart','shieldkart']);
  assert.equal($('fleet-progress').value,'all');assert.equal($('fleet-search').value,'');
  assert.equal($('fleet-reset-filters').disabled,true);assert.equal($('categories').children.length,1);
  assert.equal($('categories').children[0].dataset.group,'land');assert.equal($('role').value,role);assert.equal($('episode').value,String(episode));
  assert.equal($('role').disabled,true);assert.equal($('episode').disabled,true);assert.equal(f.snap(),null);
  $('start').click();f.tick();assert.equal(f.snap().id,'shieldkart');assert.equal(f.snap().role,role);assert.equal(f.snap().episode,episode);
 }
});

test('controller can retry a failed debrief save without replaying or changing the final simulation',()=>{
 const key='bb-the-don-living-garden-v1';
 let raw=JSON.stringify({courses:{zephyr:2},visited:['mess']}),blocked=true,writes=0;
 const storage={getItem:k=>k===key?raw:null,setItem:(k,v)=>{assert.equal(k,key);if(blocked)throw Error('QuotaExceededError');writes++;raw=v}};
 const f=fixture('don',9,'cairn',{recordStorage:storage}),$=f.$;
 for(let i=0;i<10000&&f.snap()?.status==='playing';i++)f.tick();
 assert.equal(f.snap().status,'complete');
 const frozen=f.snap(),rows=$('result-checkpoints').children, retry=$('result-retry-records');
 assert.equal(retry.hidden,false);
 assert.match($('result-best').textContent,/local save unavailable/);
 retry.focus();f.set([0]);f.tick(5);assert.equal(writes,0);
 assert.deepEqual(f.snap(),frozen);assert.equal(retry.hidden,false);
 f.set();f.tick();blocked=false;
 raw=JSON.stringify({courses:{zephyr:5},visited:['clinic'],meals:6});
 f.set([0]);f.tick(5);
 assert.equal(writes,1);assert.equal(retry.hidden,true);
 assert.equal($('again').ownerDocument.activeElement,$('again'));
 assert.match($('result-best').textContent,/Local course best/);
 assert.match($('result-score').textContent,/Local best/);
 assert.deepEqual(f.snap(),frozen);assert.equal($('result-checkpoints').children,rows);
 assert.equal(JSON.parse(raw).courses.cairn,frozen.cleared);
 assert.deepEqual(JSON.parse(raw).visited,['clinic']);assert.equal(JSON.parse(raw).meals,6);
 assert.equal(JSON.parse(raw).courses.zephyr,5);
});

test('hangar retry refreshes record facets from authoritative storage and retains filters, role, chapter and comparison',()=>{
 const key='bb-the-don-living-garden-v1';let raw=JSON.stringify({courses:{zephyr:0}}),blocked=false,writes=0;
 const storage={getItem:k=>{if(blocked)throw Error('SecurityError');return k===key?raw:null},setItem:(k,v)=>{writes++;raw=v}};
 const f=fixture('ally',5,'zephyr',{autoStart:false,recordStorage:storage}),$=f.$;
 $('fleet-pin').click();blocked=true;
 $('fleet-progress').value='untried';$('categories').children[1].click();
 const retry=$('fleet-retry-records');
 assert.equal(retry.hidden,false);
 assert.equal($('fleet').children.some(e=>e.dataset.craft==='zephyr'),false);
 blocked=false;raw=JSON.stringify({courses:{deepwatch:5}});
 retry.click();
 assert.equal(writes,0,'no session score to recover');
 assert.equal(retry.hidden,true);
 assert.equal($('fleet-progress').ownerDocument.activeElement,$('fleet-progress'));
 assert.equal($('fleet-record-source').hidden,false);assert.match($('fleet-record-source').textContent,/available and saved/);
 assert.equal($('fleet').children.some(e=>e.dataset.craft==='zephyr'),true);
 assert.equal($('fleet-progress').value,'untried');assert.equal($('episode').value,'5');assert.equal($('role').value,'ally');
 assert.equal($('comparison-reference').textContent,'Zephyr Escort Jet (reference)');
 assert.equal(f.snap(),null);
});

test('external Garden changes update only vehicle records, retaining the selected craft, focus and pinned comparison',()=>{
 let raw=JSON.stringify({courses:{zephyr:0}}),writes=0;
 const storage={getItem:k=>k===GARDEN_KEY?raw:null,setItem:()=>writes++};
 const f=fixture('don',5,'zephyr',{autoStart:false,recordStorage:storage}),$=f.$;
 $('fleet-pin').click();
 $('fleet-order').value='untried';$('fleet-progress').value='all';$('categories').children[0].click();
 const choose=id=>$('fleet').children.find(e=>e.dataset.craft===id);
 choose('cairn').click();choose('cairn').focus();
 const untouched=$('fleet').children;
 raw=JSON.stringify({courses:{zephyr:0},meals:5});
 f.emit('storage',{key:GARDEN_KEY,storageArea:storage});
 assert.equal($('fleet').children,untouched,'unrelated Garden fields do not rebuild the list');
 raw=JSON.stringify({courses:{zephyr:5,cairn:3},support:{cairn:2}});
 f.emit('storage',{key:'other',storageArea:storage});
 f.emit('storage',{key:GARDEN_KEY,storageArea:{}});
 assert.equal($('fleet').children,untouched,'ignore other local keys and session storage');
 f.emit('storage',{key:GARDEN_KEY,storageArea:storage,newValue:'ignored'});
 assert.match($('selected-record').textContent,/3\/5 rings · 2\/5 support/);
 assert.equal($('fleet').ownerDocument.activeElement,choose('cairn'));
 assert.match($('comparison-reference').textContent,/Zephyr/);
 assert.match($('comparison-selected').textContent,/Cairn/);
 assert.equal($('role').value,'don');assert.equal($('episode').value,'5');
 $('fleet-progress').value='rings';$('categories').children[0].click();
 choose('cairn').focus();
 raw=JSON.stringify({courses:{zephyr:5,cairn:5},support:{cairn:5}});
 f.emit('storage',{key:GARDEN_KEY,storageArea:storage});
 assert.equal($('fleet').children.length,0);
 assert.equal($('start').disabled,true);
 assert.equal($('fleet').ownerDocument.activeElement,$('fleet-progress'));
 assert.match($('comparison-reference').textContent,/Zephyr/);
 raw=null;f.emit('storage',{key:null,storageArea:storage});
 assert.equal($('fleet').children.length,0);
 assert.match($('fleet-progress').options[1].textContent,/33/);
 assert.equal(writes,0);assert.equal(f.snap(),null);
});

test('return focus refreshes stale reads and complete debrief labels without replay or storage writes',()=>{
 let raw=JSON.stringify({courses:{cairn:0}}),writes=0;
 const storage={getItem:k=>k===GARDEN_KEY?raw:null,setItem:(k,v)=>{writes++;raw=v}};
 const f=fixture('ally',9,'cairn',{recordStorage:storage}),$=f.$;
 const active=f.snap();const draws=f.draws();
 raw=JSON.stringify({courses:{cairn:5},support:{cairn:4}});
 f.emit('storage',{key:GARDEN_KEY,storageArea:storage});
 assert.deepEqual(f.snap(),active);assert.equal(f.draws(),draws);
 for(let i=0;i<10000&&f.snap()?.status==='playing';i++)f.tick();
 assert.equal(f.snap().status,'complete');
 const frozen=f.snap(),rows=$('result-checkpoints').children,before=writes;
 raw=JSON.stringify({courses:{cairn:5},support:{cairn:5}});
 f.emit('focus');
 assert.match($('result-score').textContent,/Local best 5\/5/);
 assert.deepEqual(f.snap(),frozen);assert.equal($('result-checkpoints').children,rows);
 assert.equal(writes,before);
});

const space=(f,type='keydown',repeat=false)=>f.emit(type,{code:'Space',repeat,target:{tagName:'BODY'},preventDefault(){}});
test('relief keyboard taps between frames are deliberate edges, never auto-repeat',()=>{
 for(const craft of core.FLEET.filter(c=>core.reliefInfo(c.id)))for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const f=fixture(role,episode,craft.id);
  const before=f.snap();
  space(f);space(f,'keyup');
  assert.equal(f.snap().auxUses,before.auxUses+1);
  assert.equal(f.snap().energy,before.energy-10);
  f.tick();assert.equal(f.snap().auxUses,1);
  f.tick(130);
  space(f);assert.equal(f.snap().auxUses,2);
  f.tick(130);
  space(f,'keydown',true);f.tick(2);
  assert.equal(f.snap().auxUses,2);
  space(f,'keyup');space(f);space(f,'keyup');
  assert.equal(f.snap().auxUses,3);
 }
});
test('a fresh relief key immediately after resume works, stale repeat does not',()=>{
 for(const craft of core.FLEET.filter(c=>core.reliefInfo(c.id)))for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const f=fixture(role,episode,craft.id);
  space(f);f.tick(135);assert.equal(f.snap().auxUses,1);
  f.$('pause').click();assert.equal(f.snap().status,'paused');
  const frozen=f.snap();
  space(f,'keydown',true);f.tick(3);assert.deepEqual(f.snap(),frozen);
  f.$('pause').click();assert.equal(f.snap().status,'playing');
  space(f,'keydown',true);assert.equal(f.snap().auxUses,1);
  space(f,'keyup');space(f);space(f,'keyup');
  assert.equal(f.snap().auxUses,2);
  f.tick();assert.equal(f.snap().auxUses,2);
 }
});
test('ordinary auxiliary hold behavior is retained outside the relief fleet',()=>{
 for(const id of ['zephyr','deepwatch','dustkart']){
  const f=fixture('don',9,id);
  space(f);space(f,'keyup');assert.equal(f.snap().auxUses,0);
  space(f);f.tick();assert.equal(f.snap().auxUses,1);
  f.tick(135);assert.ok(f.snap().auxUses>=2);
  space(f,'keyup');const uses=f.snap().auxUses;f.tick(135);assert.equal(f.snap().auxUses,uses);
 }
});

test('opposing controller directions never activate Start or Close across every episode and role',()=>{
 for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++)for(const embedded of [false,true]){
  const f=fixture(role,episode,embedded?'dustkart':'zephyr',{embedded,autoStart:false}),$=f.$;
  const tap=(...buttons)=>{f.set(buttons);f.tick();f.set();f.tick()};
  f.tick();$('start').focus();
  for(const chord of [[0,12,13],[0,14,15],[0,12,13,14,15]]){
   tap(...chord);assert.equal(f.snap(),null);assert.equal($('hangar').ownerDocument.activeElement,$('start'));
  }
  $('inspect-vehicle').click();$('vehicle-preview-close').focus();
  tap(0,12,13);assert.equal($('vehicle-inspection').hidden,false);
  tap(0);assert.equal($('vehicle-inspection').hidden,true);
  $('start').focus();tap(0);assert.equal(f.snap()?.status,'playing');
  assert.equal(f.snap().role,role);assert.equal(f.snap().episode,episode);
 }
});
test('hangar selection uses one directional command and never dispatches a no-op change',()=>{
 const f=fixture('don',9,'zephyr',{autoStart:false}),$=f.$;
 const tap=(...buttons)=>{f.set(buttons);f.tick();f.set();f.tick()};
 f.tick();
 const select=$('fleet-progress');select.selectedIndex=2;let changes=0;
 select.dispatchEvent=e=>{assert.equal(e.type,'change');assert.equal(e.bubbles,true);changes++};
 select.focus();
 tap(0,14,15);assert.equal(select.selectedIndex,2);assert.equal(changes,0);
 tap(13,15);assert.notEqual($('hangar').ownerDocument.activeElement,select);assert.equal(select.selectedIndex,2);assert.equal(changes,0);
 select.focus();select.options[3].disabled=true;
 tap(15);assert.equal(select.selectedIndex,4);assert.equal(changes,1);
 tap(15);assert.equal(select.selectedIndex,4);assert.equal(changes,1);
 tap(14);assert.equal(select.selectedIndex,2);assert.equal(changes,2);
});

test('staggered opposing D-pad presses cannot start or dismiss a vehicle preview across all role and episode contexts',()=>{
 for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++)for(const embedded of [false,true]){
  const f=fixture(role,episode,embedded?'dustkart':'zephyr',{embedded,autoStart:false}),$=f.$;
  const press=(...buttons)=>{f.set(buttons);f.tick()};
  const pairs=[[12,13],[13,12],[14,15],[15,14]];
  f.tick();
  for(const [first,second] of pairs){
   press();$('start').focus();press(first);$('start').focus();
   press(first,second);assert.equal($('hangar').ownerDocument.activeElement,$('start'));
   press(first,second,0);assert.equal(f.snap(),null);
   press(first,second);press(first,second,0);assert.equal(f.snap(),null);
   press(0);assert.equal(f.snap(),null,'releasing direction while A is held does not start');
  }
  press();$('inspect-vehicle').click();
  for(const [first,second] of pairs){
   press();$('vehicle-preview-close').focus();press(first);$('vehicle-preview-close').focus();
   press(first,second);assert.equal($('hangar').ownerDocument.activeElement,$('vehicle-preview-close'));
   press(first,second,0);assert.equal($('vehicle-inspection').hidden,false);
  }
  press();press(0);assert.equal($('vehicle-inspection').hidden,true);
  press();$('start').focus();press(0);assert.equal(f.snap()?.status,'playing');
  assert.equal(f.snap().role,role);assert.equal(f.snap().episode,episode);
 }
});

test('a second controller cannot interrupt the active driver in any episode or role, and handoff requires neutral',()=>{
 const standard=(index,id,buttons=[],axes=[0,0])=>({...virtualPad(buttons,axes)[0],index,id});
 for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++)for(const embedded of [false,true]){
  const f=fixture(role,episode,embedded?'dustkart':'zephyr',{embedded,autoStart:false}),$=f.$;
  const owner=(buttons=[],axes=[0,0])=>standard(2,'owner',buttons,axes);
  const guest=(buttons=[],axes=[0,0])=>standard(0,'guest',buttons,axes);
  f.setPads([null,null,owner()]);f.tick();$('start').click();f.tick(2);
  assert.equal(f.snap().status,'playing');
  const before=f.snap();
  f.setPads([guest([0,9],[1,-1]),null,owner([5],[1,-1])]);f.tick(3);
  const driven=f.snap();assert.equal(driven.status,'playing','guest must not cause a spurious course pause');
  assert.ok(driven.player.x>before.player.x);assert.ok(driven.throttle>before.throttle);
  f.setPads([owner(),guest([0,9],[1,-1])]);f.tick();
  assert.equal(f.snap().status,'playing');assert.equal($('controller-status').textContent,'Controller ready');
  // Actual owner loss pauses the course and ignores the guest's held menu/A.
  f.setPads([guest([0,9],[1,-1])]);f.tick();
  const frozen=f.snap();assert.equal(frozen.status,'paused');f.tick(4);assert.deepEqual(f.snap(),frozen);
  f.setPads([guest()]);f.tick();f.setPads([guest([9])]);f.tick();assert.equal(f.snap().status,'playing');
  f.tick();assert.deepEqual(controls(f.snap()),controls(frozen));
  f.setPads([guest()]);f.tick();f.setPads([guest([5],[1,-1])]);f.tick(3);
  assert.ok(f.snap().throttle>frozen.throttle);assert.ok(f.snap().player.x>frozen.player.x);
 }
});

test('live HUD mutates only changed display values while preserving precise meters across all 594 craft/role/episode contexts',()=>{
 let contexts=0,updates=0,totalRedundant=0,firstRedundant=null;
 const fields={
  textContent:['type','vehicle','partner','sector','route','guide','alignment-guide','support-guide','view-label','speed','height-label','height','power','reserve','aux','rescue','lights','camera','pause'],
  hidden:['checkpoint-scope','alignment-guide','support-guide','rescue'],
  value:['power-bar','reserve-bar'],
  disabled:['aux','rescue'],
  title:['aux','rescue']
 };
 for(const craft of core.FLEET)for(const role of ['don','ally'])for(let episode=1;episode<=9;episode++){
  const f=fixture(role,episode,craft.id),$=f.$;
  let redundant=0;
  // Reflect browser textContent strings in the DOM double. Count every
  // assignment, including same-value property writes that may churn nodes.
  for(const [property,names] of Object.entries(fields))for(const id of names){
   const e=$(id);let current=property==='textContent'?String(e[property]):e[property];
   Object.defineProperty(e,property,{configurable:true,get:()=>current,set:value=>{
    if(property==='textContent')value=String(value);
    if(Object.is(current,value))redundant++;
    else updates++;
    current=value;
   }});
  }
  const expectView=()=>{
   const s=f.snap(),flat=['land','surface','ground'].includes(craft.kind);
   assert.equal($('type').textContent,craft.kind.toUpperCase()+' · '+craft.station.toUpperCase());
   assert.equal($('vehicle').textContent,craft.name);
   assert.equal($('partner').textContent,'AI partner: '+s.partner);
   assert.equal($('route').textContent,'Gates '+s.cleared+' / 5');
   assert.equal($('speed').textContent,String(Math.round(s.speed)));
   assert.equal($('height').textContent,String(flat?Math.round(-s.player.z):Math.round(Math.abs(s.player.y))));
   assert.equal($('power').textContent,Math.round(s.throttle*100)+'%');
   assert.equal($('power-bar').value,s.throttle*100);
   assert.equal($('reserve').textContent,Math.round(s.energy)+'%');
   assert.equal($('reserve-bar').value,s.energy);
   assert.equal($('support-guide').hidden,!s.support);
   assert.equal($('rescue').hidden,craft.kind!=='sub');
   assert.equal($('pause').textContent,s.status==='paused'?'Resume':'Pause');
   assert.equal($('camera').textContent,s.view==='station'?'Chase view':'Station view');
   assert.equal($('lights').textContent,s.lights?'Lights on':'Lights dim');
  };
  f.tick(12);expectView();
  f.set([0,5],[.7,-.5]);f.tick(12);expectView();
  assert.equal(f.snap().auxUses,1);
  assert.ok($('aux').disabled);assert.match($('aux').textContent,/2s/);
  f.set();f.tick();$('pause').click();expectView();
  assert.match($('aux').textContent,/Paused/);
  $('camera').click();$('lights').click();f.tick(4);expectView();
  $('pause').click();expectView();f.tick(5);expectView();
  totalRedundant+=redundant;
  if(redundant&&!firstRedundant)firstRedundant=craft.id+'/'+role+'/'+episode;
  contexts++;
 }
 assert.equal(contexts,594);assert.ok(updates>contexts*10,'dynamic fields still update');
 assert.equal(totalRedundant,0,'unchanged writes: '+totalRedundant+' (first context: '+firstRedundant+')');
});

test('vehicle controller resumes beside mixed-input fleet search or inspection heading, never activates on entry',()=>{
 let contexts=0;
 for(const role of ['don','ally'])for(let chapter=1;chapter<=9;chapter++)for(const embedded of [false,true]){
  const f=fixture(role,chapter,embedded?'dustkart':'zephyr',{embedded,autoStart:false}),$=f.$;
  const active=()=> $('hangar').ownerDocument.activeElement;
  const search=$('fleet-search'),clear=$('fleet-clear'),order=$('fleet-order');
  const lastCategory=$('categories').children.at(-1),first=embedded?$('quality'):$('role');
  const tap=(...buttons)=>{f.set(buttons);f.tick();f.set();f.tick()};
  f.tick();
  // Empty search: Clear is disabled, so down/right skip to the order field.
  assert.equal(clear.disabled,true);
  for(const [buttons,expected] of [[[13],order],[[15,0],order],[[12],lastCategory],[[14,0],lastCategory]]){
   search.focus();tap(...buttons);assert.equal(active(),expected,'empty search direction '+buttons);
  }
  search.focus();tap(0);assert.equal(active(),first,'A-only entry is focus only');
  search.focus();tap(0,12,13);assert.equal(active(),search,'opposing directions leave text-input focus untouched');
  search.value=embedded?'cave':'air';$('categories').children[0].click();
  assert.equal(clear.disabled,false);
  const list=$('fleet').children,chosen=$('selected-name').textContent;
  search.focus();tap(13,0);assert.equal(active(),clear);
  assert.equal(search.value,embedded?'cave':'air','direction plus A did not clear search');
  assert.equal($('fleet').children,list);assert.equal($('selected-name').textContent,chosen);
  search.focus();tap(12);assert.equal(active(),lastCategory);
  // A fresh Back after opening a preview still wins over directional input.
  // An in-scope heading is before the first control: Up wraps to quality.
  $('inspect-vehicle').click();const title=$('vehicle-preview-title'),close=$('vehicle-preview-close'),quality=$('vehicle-preview-quality');
  assert.equal(active(),title);
  tap(12);assert.equal(active(),quality,'up from preview heading wraps within preview');
  title.focus();tap(13);assert.equal(active(),close);
  title.focus();tap(0,14);assert.equal(active(),quality);assert.equal($('vehicle-inspection').hidden,false);
  $('start').focus();tap(12);assert.equal(active(),close,'outside focus cannot navigate background actions');
  $('start').focus();tap(0);assert.equal(active(),close);assert.equal(f.snap(),null);
  title.focus();tap(1,0,13);assert.equal($('vehicle-inspection').hidden,true);
  assert.equal(active(),$('inspect-vehicle'));assert.equal(f.snap(),null);assert.deepEqual(f.exits,[]);
  assert.equal($('episode').value,String(chapter));assert.equal($('role').value,role);
  contexts++;
 }
 assert.equal(contexts,36);
});

test('pinned vehicle inspection survives independent selection changes and closes only when its own source changes',()=>{
 let contexts=0;
 for(const role of ['don','ally'])for(let chapter=1;chapter<=9;chapter++)for(const embedded of [false,true]){
  const reference=embedded?'dustkart':'zephyr',other=embedded?'shieldkart':'cairn';
  let raw=JSON.stringify({courses:{[reference]:5,[other]:0}}),writes=0;
  const storage={getItem:k=>k===GARDEN_KEY?raw:null,setItem:()=>writes++};
  const f=fixture(role,chapter,reference,{embedded,autoStart:false,recordStorage:storage}),$=f.$;
  const panel=$('vehicle-inspection'),title=$('vehicle-preview-title'),doc=panel.ownerDocument;
  const refButton=$('inspect-reference'),candidateButton=$('inspect-comparison-selection'),ordinary=$('inspect-vehicle');
  const choose=id=>$('fleet').children.find(e=>e.dataset.craft===id).click();
  const progress=value=>{$('fleet-progress').value=value;$('categories').children[0].click()};
  const refresh=(a,b)=>{raw=JSON.stringify({courses:{[reference]:a,[other]:b}});f.emit('storage',{key:GARDEN_KEY,storageArea:storage})};
  const selected=()=>$('fleet').children.find(e=>e.getAttribute('aria-pressed')==='true')?.dataset.craft;
  const isReferenceOpen=()=>{assert.equal(panel.hidden,false);assert.equal(panel.dataset.modelId,reference);assert.equal(refButton.getAttribute('aria-expanded'),'true');assert.deepEqual(f.previewCounts(),[1,0]);};
  $('fleet-pin').click();refButton.click();isReferenceOpen();
  // Explicit selection and a filter cannot retire an independent reference.
  choose(other);assert.equal(selected(),other);isReferenceOpen();
  progress('rings');assert.equal(selected(),other);isReferenceOpen();
  title.focus();
  // A record changes the selected craft, then removes all results, then
  // restores a different comparison target. The pinned preview stays live.
  refresh(0,5);assert.equal(selected(),reference);isReferenceOpen();assert.equal(doc.activeElement,title);
  refresh(5,5);assert.equal(selected(),undefined);assert.equal($('start').disabled,true);isReferenceOpen();assert.equal(doc.activeElement,title);
  refresh(5,2);assert.equal(selected(),other);isReferenceOpen();assert.equal(doc.activeElement,title);
  assert.equal(candidateButton.getAttribute('aria-label'),'Inspect 3D model: '+core.fleetFor(other).name);
  $('fleet-unpin').click();assert.equal(panel.hidden,true);assert.deepEqual(f.previewCounts(),[1,1]);
  assert.equal(refButton.getAttribute('aria-expanded'),'false');
  // The ordinary inspector and comparison candidate really do follow the
  // selected craft. No stale model can remain after an authoritative update.
  ordinary.click();assert.equal(panel.dataset.modelId,other);
  refresh(0,5);assert.equal(selected(),reference);assert.equal(panel.hidden,true);
  assert.deepEqual(f.previewCounts(),[2,2]);assert.equal(doc.activeElement,$('fleet-progress'));
  $('fleet-pin').click();progress('all');choose(other);candidateButton.click();
  assert.equal(panel.dataset.modelId,other);assert.equal(candidateButton.getAttribute('aria-expanded'),'true');
  progress('rings');assert.equal(selected(),reference);assert.equal(panel.hidden,true);
  assert.equal(candidateButton.getAttribute('aria-expanded'),'false');assert.deepEqual(f.previewCounts(),[3,3]);
  // A changed reference itself must still dispose its old inspection.
  refButton.click();progress('all');choose(other);$('fleet-pin').click();
  assert.equal(panel.hidden,true);assert.equal(refButton.getAttribute('aria-expanded'),'false');
  assert.deepEqual(f.previewCounts(),[4,4]);
  assert.equal($('role').value,role);assert.equal($('episode').value,String(chapter));
  assert.equal(f.snap(),null);assert.equal(writes,0);assert.equal(f.draws(),0);
  contexts++;
 }
 assert.equal(contexts,36);
});

// Pointer capture is acquired before motion begins; a failed or silently
// rejected capture must not leave an orphaned steering/power input. Use
// the actual registered page handlers, not only MobilityMotion in isolation.
test('touch controls fail closed on interrupted capture and preserve concurrent deliberate controls',()=>{
 let contexts=0;
 for(const craft of core.FLEET)for(const role of ['don','ally'])for(let chapter=1;chapter<=9;chapter++){
  const f=fixture(role,chapter,craft.id),{motionButtons:b}=f;
  const more=b.get('more'),right=b.get('right');
  const down=(control,pointerId,button=0)=>control.emit('pointerdown',{pointerId,button,preventDefault(){}});
  const up=(control,pointerId,type='pointerup')=>{control.captured.delete(pointerId);control.emit(type,{pointerId})};
  const originalCapture=more.setPointerCapture,initial=f.snap();
  // Browser rejects a pointer that is no longer active. In particular,
  // no later pointerup is required to recover from a rejected capture.
  more.setPointerCapture=()=>{throw Object.assign(new Error('Pointer no longer active'),{name:'NotFoundError'})};
  assert.doesNotThrow(()=>down(more,11));f.tick(3);
  assert.equal(f.snap().throttle,initial.throttle,'failed capture cannot increase power');
  more.setPointerCapture=()=>{};down(more,12);f.tick(3);
  assert.equal(f.snap().throttle,initial.throttle,'silent capture rejection cannot increase power');
  more.setPointerCapture=undefined;down(more,13);f.tick(3);
  assert.equal(f.snap().throttle,initial.throttle,'missing capture cannot increase power');
  more.setPointerCapture=originalCapture;
  const beforeCapture=more.captureRequests.length;down(more,14,2);f.tick(2);
  assert.equal(more.captureRequests.length,beforeCapture,'secondary mouse/pen buttons do not acquire motion');
  assert.equal(f.snap().throttle,initial.throttle);
  // Two different pointer IDs own steering and power independently.
  down(more,15);down(right,16);f.tick(2);const moved=f.snap();
  assert.ok(moved.throttle>initial.throttle&&moved.player.x>initial.player.x);
  up(more,15,'pointercancel');f.tick(2);const steer=f.snap();
  assert.equal(steer.throttle,moved.throttle);assert.ok(steer.player.x>moved.player.x);
  up(right,16,'lostpointercapture');f.tick(2);const neutral=f.snap();
  assert.equal(neutral.throttle,steer.throttle);assert.equal(neutral.player.x,steer.player.x);
  f.$('pause').click();const paused=f.snap(),requests=more.captureRequests.length;
  down(more,17);assert.equal(more.captureRequests.length,requests);
  f.tick(2);assert.deepEqual(f.snap(),paused);
  f.$('pause').click();f.tick(2);assert.equal(f.snap().throttle,neutral.throttle);
  f.graphics(false);down(more,18);assert.equal(more.captureRequests.length,requests);
  f.graphics(true);f.tick(2);assert.equal(f.snap().throttle,neutral.throttle);
  f.emit('blur');down(more,19);assert.equal(more.captureRequests.length,requests);
  contexts++;
 }
 assert.equal(contexts,594);
});
