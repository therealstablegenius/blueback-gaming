// Real Three.js model construction and disposal, fake canvas/context renderer.
// This verifies lifecycle and UI contracts, not WebGL draw calls or GPU recovery.
import test from 'node:test';
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {ARSENAL,itemFor} from '../public/the-don/arsenal.js';
import {createAssetPreview} from '../public/the-don/arsenal-preview.js';

class Element extends EventTarget{
  constructor(){super();this.hidden=true;this.disabled=false;this.dataset={};this.children=[];this.attrs={};this.textContent='';}
  setAttribute(key,value){this.attrs[key]=String(value)}
  get isConnected(){return !!this.ownerDocument&&!this.detached}
  closest(q){if(q!=='[hidden]')throw Error('unexpected selector');for(let n=this;n;n=n.parent)if(n.hidden)return n;return null}
  focus(){if(this.isConnected&&!this.disabled&&!this.closest('[hidden]'))this.ownerDocument.activeElement=this}
  append(el){this.children.push(el);el.parent=this}
  remove(){if(this.parent){const list=this.parent.children;list.splice(list.indexOf(this),1);this.parent=null}}
  scrollIntoView(){}
  setPointerCapture(id){this.captured=id}
  hasPointerCapture(id){return this.captured===id}
  releasePointerCapture(id){if(this.captured===id){this.captured=null;this.dispatchEvent(pointer('lostpointercapture',id,0))}}
  click(){if(!this.disabled)this.dispatchEvent(new Event('click'))}
}
function harness(){
  const view=Object.fromEntries(['panel','host','title','turn','reverse','reset','quality','stats','close'].map(k=>[k,new Element()]));
  const doc=Object.assign(new EventTarget(),{activeElement:null,hidden:false,defaultView:new EventTarget(),getElementById:id=>Object.values(view).find(el=>el.id===id)??null});
  for(const el of Object.values(view)){el.ownerDocument=doc;el.hidden=false;}
  view.title.id='preview-title';view.turn.id='preview-turn';view.reverse.id='preview-turn-reverse';view.reset.id='preview-turn-reset';view.panel.hidden=true;
  view.panel.append(view.title,view.host,view.turn,view.reverse,view.reset,view.quality,view.stats,view.close);
  const trigger=()=>{const e=new Element();e.ownerDocument=doc;e.hidden=false;e.setAttribute('aria-expanded','false');return e};
  const renderers=[];
  let failFactory=false,failNextSetup=false;
  const preview=createAssetPreview(view,{rendererFactory:()=>{
    if(failFactory)throw Error('fixture initialization failure');
    const canvas=new Element(),r={
      domElement:canvas,draws:0,disposals:0,losses:0,lost:false,failDraw:false,failDispose:failNextSetup,failLoss:failNextSetup,scene:null,
      info:{render:{triangles:0,calls:0}},setPixelRatio(v){this.ratio=v},setSize(w,h){this.size=[w,h];if(failNextSetup){failNextSetup=false;throw Error('fixture size failure')}},
      getContext(){return {isContextLost:()=>this.lost}},
      render(scene,camera){this.camera=camera;if(this.failDraw)throw Error('fixture draw failure');
        this.draws++;this.scene=scene;
        // CPU estimate from actual visible indexed/non-indexed geometry.
        let triangles=0,calls=0;
        scene.traverseVisible(n=>{if(!n.isMesh)return;calls++;
          triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);
        });
        this.info.render={triangles,calls};
      },
      dispose(){this.disposals++;if(this.failDispose)throw Error('fixture disposal failure')},
      forceContextLoss(){this.losses++;if(this.failLoss)throw Error('fixture loss failure');this.lost=true;canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))},
      lose(){this.lost=true;const e=new Event('webglcontextlost',{cancelable:true});canvas.dispatchEvent(e);return e.defaultPrevented},
      restore(){this.lost=false;canvas.dispatchEvent(new Event('webglcontextrestored'))}
    };
    renderers.push(r);return r;
  }});
  return {view,preview,renderers,doc,trigger,failFactory:()=>{failFactory=true},allowFactory:()=>{failFactory=false},failNextSetup:()=>{failNextSetup=true}};
}
function watchResources(root){
  const counts=new Map();
  root.traverse(n=>{
    for(const asset of [n.geometry,...[].concat(n.material??[])]){
      if(!asset||counts.has(asset))continue;
      counts.set(asset,0);asset.addEventListener('dispose',()=>counts.set(asset,counts.get(asset)+1));
    }
  });
  assert.ok(counts.size>0);
  return ()=>assert.ok([...counts.values()].every(n=>n===1),'each geometry/material must be released exactly once');
}
function ready(h,id){
  const {panel,host,title,turn,quality}=h.view;
  assert.equal(panel.hidden,false);
  assert.equal(panel.dataset.previewState,'ready');
  assert.equal(panel.dataset.modelId,id);
  assert.equal(panel.dataset.lod,'high');
  assert.ok(Number(panel.dataset.triangles)>0);
  assert.equal(title.textContent,itemFor(id).name);
  assert.equal(host.children.length,1);
  assert.equal(turn.disabled,false);
  assert.equal(quality.disabled,false);
}
test('all 58 entries switch in one lazy context; outgoing actual Three resources are disposed once',()=>{
  const h=harness();assert.equal(h.renderers.length,0);assert.ok(h.view.turn.disabled);
  let disposed=null,previousRoot=null;
  for(const item of ARSENAL){
    h.preview.show(item.id);ready(h,item.id);
    assert.equal(h.renderers.length,1);
    const r=h.renderers[0],root=r.scene.children.at(-1);
    assert.equal(h.view.host.children[0],r.domElement);
    if(disposed){disposed();assert.equal(previousRoot.parent,null);}
    previousRoot=root;disposed=watchResources(root);
    const high=Number(h.view.panel.dataset.triangles);
    h.view.turn.click();h.view.quality.click();
    assert.equal(h.view.panel.dataset.lod,'low');
    assert.ok(Number(h.view.panel.dataset.triangles)<high,item.id);
    assert.equal(r.disposals,0);assert.equal(r.losses,0);
  }
  h.view.close.click();disposed();assert.equal(previousRoot.parent,null);
  const r=h.renderers[0];assert.equal(r.disposals,1);assert.equal(r.losses,1);
  assert.equal(h.view.host.children.length,0);assert.equal(h.view.panel.hidden,true);
  assert.deepEqual(h.view.panel.dataset,{});assert.ok(h.view.quality.disabled);
  h.preview.close();assert.equal(r.disposals,1);
  h.preview.show('iris');ready(h,'iris');assert.equal(h.renderers.length,2);
  h.preview.close();assert.equal(h.renderers[1].disposals,1);
});
test('context interruption removes stale metrics, blocks controls and redraws the newest selection on restore',()=>{
  const h=harness();h.preview.show('glyph');const r=h.renderers[0];
  h.view.quality.click();const draws=r.draws;
  assert.equal(r.lose(),true);
  assert.deepEqual(h.view.panel.dataset,{previewState:'context-lost'});
  assert.ok(h.view.turn.disabled&&h.view.quality.disabled);
  h.view.turn.click();h.view.quality.click();assert.equal(r.draws,draws);
  r.restore();assert.equal(h.view.panel.dataset.lod,'low');assert.equal(r.draws,draws+1);
  assert.equal(r.lose(),true);
  const disposed=watchResources(r.scene.children.at(-1));
  h.preview.show('cairn');disposed();
  assert.equal(h.view.title.textContent,itemFor('cairn').name);
  assert.deepEqual(h.view.panel.dataset,{previewState:'context-lost'});
  assert.equal(h.renderers.length,1);
  r.restore();ready(h,'cairn');assert.equal(h.view.host.children[0],r.domElement);
  r.lose();h.preview.close();const before=r.draws;r.restore();
  assert.equal(r.draws,before);assert.equal(h.view.panel.hidden,true);
  assert.deepEqual(h.view.panel.dataset,{});
});
test('initialization and render failures release resources, clear stale stats, and permit a fresh inspection',()=>{
  const h=harness();h.failFactory();h.preview.show('iris');
  assert.deepEqual(h.view.panel.dataset,{previewState:'unavailable'});
  assert.equal(h.view.panel.hidden,false);assert.equal(h.view.host.children.length,0);
  assert.ok(h.view.turn.disabled&&h.view.quality.disabled);
  h.allowFactory();h.preview.show('mender');ready(h,'mender');
  const r=h.renderers[0],disposed=watchResources(r.scene.children.at(-1));
  r.failDraw=true;h.view.turn.click();disposed();
  assert.deepEqual(h.view.panel.dataset,{previewState:'unavailable'});assert.equal(h.view.host.children.length,0);
  assert.equal(r.losses,1);assert.equal(r.disposals,1);
  assert.match(h.view.stats.textContent,/retry/);
  h.preview.show('harbor');ready(h,'harbor');assert.equal(h.renderers.length,2);
  h.preview.show('invalid');assert.ok(h.view.panel.hidden);
  assert.deepEqual(h.view.panel.dataset,{});assert.equal(h.view.host.children.length,0);
});
test('context loss detected during a static draw cannot publish stale ready metrics',()=>{
  const h=harness();h.preview.show('iris');const r=h.renderers[0],render=r.render.bind(r);
  r.render=(s,c)=>{render(s,c);r.lost=true};
  h.view.quality.click();
  assert.deepEqual(h.view.panel.dataset,{previewState:'context-lost'});
  assert.ok(h.view.quality.disabled);
  r.render=render;r.restore();assert.equal(h.view.panel.dataset.lod,'low');
  assert.equal(h.view.panel.dataset.previewState,'ready');h.preview.close();
});

test('quality toggles reuse exact camera framing; turns and asset selections refit it',()=>{
  const h=harness();h.preview.show('cloudline');const r=h.renderers[0],first=r.camera;
  const matrix=first.matrixWorld.toArray();h.view.quality.click();
  assert.equal(r.camera,first);assert.deepEqual(r.camera.matrixWorld.toArray(),matrix);
  h.view.turn.click();const rotated=r.camera;assert.notEqual(rotated,first);
  h.view.quality.click();assert.equal(r.camera,rotated);
  r.lose();r.restore();assert.equal(r.camera,rotated);
  h.preview.show('float');assert.notEqual(r.camera,rotated);
  assert.equal(h.renderers.length,1);h.preview.close();
});


test('explicit inspection dismissal returns keyboard focus to its latest visible opener, while scripted closure never steals focus',()=>{
  const h=harness(),{view,doc}=h,a=h.trigger(),b=h.trigger(),other=h.trigger();
  a.focus();h.preview.show('iris',a);
  assert.equal(doc.activeElement,view.title);
  assert.equal(view.panel.attrs['aria-labelledby'],'preview-title');
  assert.equal(view.title.attrs.tabindex,'-1');
  assert.equal(a.attrs['aria-expanded'],'true');
  h.preview.show('cairn',b);
  assert.equal(doc.activeElement,view.title);
  assert.equal(a.attrs['aria-expanded'],'false');
  assert.equal(b.attrs['aria-expanded'],'true');
  view.turn.focus();
  const e=new Event('keydown',{cancelable:true});
  Object.defineProperty(e,'key',{value:'Escape'});
  view.panel.dispatchEvent(e);
  assert.ok(e.defaultPrevented);assert.ok(view.panel.hidden);
  assert.equal(b.attrs['aria-expanded'],'false');assert.equal(doc.activeElement,b);
  h.preview.show('iris',a);view.close.click();
  assert.equal(doc.activeElement,a);assert.equal(a.attrs['aria-expanded'],'false');
  h.preview.show('iris',a);other.focus();h.preview.close();
  assert.equal(doc.activeElement,other);assert.equal(a.attrs['aria-expanded'],'false');
  h.preview.show('iris',a);a.hidden=true;other.focus();view.close.click();
  assert.equal(doc.activeElement,other);assert.equal(a.attrs['aria-expanded'],'false');
  h.preview.show('iris',b);b.detached=true;other.focus();view.close.click();
  assert.equal(doc.activeElement,other);assert.equal(b.attrs['aria-expanded'],'false');
});

test('lost context and rendering errors move focus off disabled preview controls without stealing external focus',()=>{
  const h=harness(),{view,doc}=h,a=h.trigger(),outside=h.trigger();
  h.preview.show('glyph',a);view.quality.focus();
  const r=h.renderers[0];r.lose();
  assert.equal(doc.activeElement,view.title);assert.ok(view.quality.disabled);
  assert.equal(a.attrs['aria-expanded'],'true');
  outside.focus();r.restore();
  assert.equal(doc.activeElement,outside);
  r.lose();assert.equal(doc.activeElement,outside);r.restore();
  view.turn.focus();r.failDraw=true;view.turn.click();
  assert.equal(doc.activeElement,view.title);
  assert.equal(view.panel.dataset.previewState,'unavailable');
  assert.equal(a.attrs['aria-expanded'],'true');view.close.click();
  assert.equal(doc.activeElement,a);assert.equal(a.attrs['aria-expanded'],'false');
  h.failFactory();h.preview.show('cairn',a);
  assert.equal(doc.activeElement,view.title);
  assert.equal(a.attrs['aria-expanded'],'true');view.close.click();
  assert.equal(doc.activeElement,a);
});

// The preview uses real model and camera construction; this fixture delivers
// synthetic pointer events, not browser/device input or GPU readback.
function pointer(type,pointerId,clientX,extras={}){
 const event=new Event(type,{cancelable:true});
 for(const [key,value] of Object.entries({pointerId,clientX,clientY:0,button:0,buttons:['pointerdown','pointermove'].includes(type)?1:0,isPrimary:true,...extras}))
   Object.defineProperty(event,key,{value});
 return event;
}
const send=(canvas,type,id,x,extra)=>canvas.dispatchEvent(pointer(type,id,x,extra));

test('direct horizontal drag shares the existing eight turntable detents without redraws for taps, jitter or a second pointer',()=>{
 const h=harness();
 for(const {id} of ARSENAL){
  h.preview.show(id,h.trigger());
  const r=h.renderers.at(-1),c=r.domElement,p=h.view.panel;
  const first=r.camera,draws=r.draws;
  send(c,'pointerdown',7,100,{button:2});send(c,'pointermove',7,160);
  assert.equal(r.draws,draws);
  send(c,'pointerdown',7,100);assert.ok(c.hasPointerCapture(7));
  assert.equal(p.dataset.rotation,'0');
  send(c,'pointermove',7,121);assert.equal(r.draws,draws);
  send(c,'pointerdown',8,100,{isPrimary:false});send(c,'pointermove',8,200);
  assert.equal(r.draws,draws);
  send(c,'pointermove',7,136);
  assert.equal(p.dataset.rotation,'45');assert.equal(r.draws,draws+1);
  assert.notEqual(r.camera,first);
  const rotated=r.camera;
  send(c,'pointermove',7,137);assert.equal(r.camera,rotated);assert.equal(r.draws,draws+1);
  send(c,'pointermove',7,208);
  assert.equal(p.dataset.rotation,'135');assert.equal(r.draws,draws+2);
  send(c,'pointermove',7,100);
  assert.equal(p.dataset.rotation,'0');assert.equal(r.draws,draws+3);
  send(c,'pointermove',7,64);
  assert.equal(p.dataset.rotation,'315');
  const detent=r.draws;send(c,'pointermove',7,64-8*36);
  assert.equal(p.dataset.rotation,'315');assert.equal(r.draws,detent);
  send(c,'pointerup',7,64);assert.equal(c.hasPointerCapture(7),false);
  const stopped=r.draws;send(c,'pointermove',7,160);assert.equal(r.draws,stopped);
  h.view.turn.click();assert.equal(p.dataset.rotation,'0');
  const framing=r.camera;h.view.quality.click();assert.equal(p.dataset.rotation,'0');assert.equal(r.camera,framing);
  assert.equal(p.dataset.lod,'low');assert.equal(h.view.host.children.length,1);
  h.preview.close();
 }
});

test('every preview rejects unconfirmed pointer capture without latching a drag or blocking a new gesture',()=>{
 const h=harness();
 const modes=['throw-set','silent','missing-set','missing-has','throw-has'];
 for(const {id} of ARSENAL){
  h.preview.show(id,h.trigger());
  const r=h.renderers.at(-1),c=r.domElement,p=h.view.panel;
  const set=c.setPointerCapture,has=c.hasPointerCapture;
  for(const mode of modes){
   c.setPointerCapture=set;c.hasPointerCapture=has;
   if(mode==='throw-set')c.setPointerCapture=()=>{throw Error('Pointer no longer active')};
   if(mode==='silent')c.setPointerCapture=()=>{};
   if(mode==='missing-set')c.setPointerCapture=undefined;
   if(mode==='missing-has')c.hasPointerCapture=undefined;
   if(mode==='throw-has')c.hasPointerCapture=()=>{throw Error('Capture state unavailable')};
   const draws=r.draws,camera=r.camera,rotation=p.dataset.rotation;
   const note=id+' / '+mode;
   send(c,'pointerdown',12,100);
   // The failed press may never deliver pointerup/cancel. Even a subsequent
   // event with that ID must not rotate or permanently occupy the turntable.
   send(c,'pointermove',12,180);
   assert.equal(r.draws,draws,note+' must not draw');
   assert.equal(p.dataset.rotation,rotation,note+' must not turn');
   assert.equal(r.camera,camera,note+' must not change the camera');
   assert.equal(p.dataset.previewState,'ready',note);
   c.setPointerCapture=set;c.hasPointerCapture=has;
   assert.equal(has.call(c,12),false,note+' must not retain capture');
   // A different fresh press can turn immediately, without a synthetic
   // pointerup for the rejected press. Existing context/art stay intact.
   send(c,'pointerdown',13,100);assert.equal(has.call(c,13),true,note);
   send(c,'pointermove',13,136);
   assert.equal(p.dataset.rotation,String((Number(rotation)+45)%360),note);
   assert.equal(r.draws,draws+1,note);
   send(c,'pointercancel',13,136);
   assert.equal(has.call(c,13),false,note);
   assert.equal(h.view.host.children[0],c,note);
  }
  h.view.reset.click();assert.equal(p.dataset.rotation,'0');
  h.preview.close();
 }
});

test('cancel, lost capture, model replacement, context loss and close terminate a drag before any further draw',()=>{
 const h=harness();
 h.preview.show('glyph',h.trigger());const r=h.renderers[0],c=r.domElement,p=h.view.panel;
 for(const type of ['pointercancel','lostpointercapture']){
  send(c,'pointerdown',1,100);send(c,'pointermove',1,136);
  if(type==='lostpointercapture')c.releasePointerCapture(1);else send(c,type,1,136);
  const draws=r.draws;
  assert.equal(c.hasPointerCapture(1),false);
  send(c,'pointermove',1,200);assert.equal(r.draws,draws);
 }
 send(c,'pointerdown',1,100);h.preview.show('cairn',h.trigger());
 assert.equal(c.hasPointerCapture(1),false);assert.equal(p.dataset.rotation,'0');
 const replacement=r.draws;send(c,'pointermove',1,200);assert.equal(r.draws,replacement);
 send(c,'pointerdown',1,100);send(c,'pointermove',1,136);r.lose();
 assert.equal(c.hasPointerCapture(1),false);assert.equal(p.dataset.rotation,undefined);
 const lost=r.draws;send(c,'pointerdown',1,100);send(c,'pointermove',1,200);assert.equal(r.draws,lost);
 r.restore();assert.equal(p.dataset.rotation,'45');
 send(c,'pointermove',1,200);assert.equal(r.draws,lost+1);
 send(c,'pointerdown',1,100);h.preview.close();assert.equal(c.hasPointerCapture(1),false);
 const closed=r.draws;send(c,'pointermove',1,300);assert.equal(r.draws,closed);
 assert.equal(h.view.host.children.length,0);assert.equal(p.dataset.rotation,undefined);
 h.preview.show('iris',h.trigger());assert.equal(p.dataset.rotation,'0');
 h.preview.close();
});

test('each selected model fits at most eight headings; repeated turns skip both LOD vertex sweeps',()=>{
 const h=harness();
 let coldFits=0,revisits=0,skippedSweeps=0;
 for(const {id} of ARSENAL){
  h.preview.show(id);
  const r=h.renderers[0],root=r.scene.children.at(-1),cameras=[r.camera];coldFits++;
  // Instrument the actual model root. Each cold heading traverses both
  // LODs for framing plus one visible traversal in the fake render sink.
  const original=root.traverseVisible.bind(root);let traversals=0;
  root.traverseVisible=callback=>{traversals++;return original(callback)};
  for(let i=1;i<8;i++){
   traversals=0;h.view.turn.click();
   assert.equal(traversals,3,id+' cold heading '+i);
   cameras.push(r.camera);coldFits++;
  }
  assert.equal(new Set(cameras).size,8,id);
  // Switch quality, go around twice, and check exactly one sink traversal
  // and the exact original camera object for every revisited pose.
  const before=r.draws;
  for(let lap=0;lap<2;lap++){
   h.view.quality.click();
   for(let i=0;i<8;i++){
    traversals=0;h.view.turn.click();
    assert.equal(h.view.panel.dataset.rotation,String(i*45),id);
    assert.equal(r.camera,cameras[i],id+' cached camera '+i);
    assert.equal(traversals,1,id+' warm heading must not scan model vertices');
    revisits++;skippedSweeps+=2;
   }
  }
  assert.equal(r.draws-before,18,id+' unchanged draw count');
  // A recovered context can use the cached CPU camera; switching to a
  // different model invalidates every heading, including when we revisit
  // the first model later. Reopening an already visible model is idempotent.
  const last=r.camera;r.lose();traversals=0;r.restore();
  assert.equal(r.camera,last);assert.equal(traversals,1);
  h.preview.show(ARSENAL.find(item=>item.id!==id).id);
  h.preview.show(id);
  assert.notEqual(r.camera,cameras[0],id+' new model camera');
  assert.equal(h.renderers.length,1);
 }
 h.preview.close();
 assert.equal(coldFits,464);
 assert.equal(revisits,928);
 assert.equal(skippedSweeps,1856);
 console.log('turntable cache:',JSON.stringify({models:ARSENAL.length,coldFits,revisits,skippedSweeps}));
});

test('vertical and ambiguous diagonal gestures never turn the model, while horizontal intent keeps control until release',()=>{
 const h=harness();h.preview.show('iris',h.trigger());const r=h.renderers[0],c=r.domElement,p=h.view.panel;
 const at=(type,x,y)=>send(c,type,11,x,{clientY:y});
 const first=r.draws;
 at('pointerdown',100,100);at('pointermove',142,160);
 assert.equal(r.draws,first,'a scroll with horizontal drift must not turn');
 assert.equal(c.hasPointerCapture(11),false);
 at('pointermove',220,164);assert.equal(r.draws,first,'scroll intent cannot turn later');
 // Near-diagonal movement waits until horizontal intent is clear.
 at('pointerdown',100,100);at('pointermove',142,138);
 assert.equal(r.draws,first);assert.equal(c.hasPointerCapture(11),true);
 at('pointermove',172,140);assert.equal(p.dataset.rotation,'90');
 // Once horizontal intent is established, vertical drift cannot reverse it.
 at('pointermove',208,240);assert.equal(p.dataset.rotation,'135');at('pointerup',208,240);
 assert.equal(c.hasPointerCapture(11),false);
 at('pointerdown',100,100);at('pointermove',64,104);assert.equal(p.dataset.rotation,'90');
 at('pointercancel',64,104);assert.equal(c.hasPointerCapture(11),false);h.preview.close();
});

test('focused preview offers reversible keyboard turns and a reset without disturbing LOD, gameplay or opener focus',()=>{
 const h=harness(),{view,doc}=h,trigger=h.trigger();
 h.preview.show('deepwatch',trigger);const r=h.renderers[0],first=r.camera;
 const key=(key,extras={})=>{const event=new Event('keydown',{cancelable:true});
  for(const [k,v] of Object.entries({key,...extras}))Object.defineProperty(event,k,{value:v});
  view.panel.dispatchEvent(event);return event.defaultPrevented;};
 assert.equal(doc.activeElement,view.title);
 assert.equal(key('ArrowLeft'),true);assert.equal(view.panel.dataset.rotation,'315');
 const reverse=r.camera,draws=r.draws;
 assert.equal(key('ArrowLeft',{repeat:true}),true);assert.equal(r.draws,draws);
 assert.equal(key('ArrowRight',{altKey:true}),false);assert.equal(r.draws,draws);
 assert.equal(key('ArrowRight'),true);assert.equal(view.panel.dataset.rotation,'0');assert.equal(r.camera,first);
 view.quality.click();assert.equal(view.panel.dataset.lod,'low');
 assert.equal(key('ArrowLeft'),true);assert.equal(r.camera,reverse);
 assert.equal(key('Home'),true);assert.equal(r.camera,first);
 assert.equal(view.panel.dataset.lod,'low');
 const reset=r.draws;assert.equal(key('Home'),true);assert.equal(r.draws,reset);
 r.lose();assert.equal(key('ArrowRight'),false);assert.equal(r.draws,reset);
 r.restore();assert.equal(view.panel.dataset.rotation,'0');
 assert.equal(key('Escape'),true);assert.equal(view.panel.hidden,true);assert.equal(doc.activeElement,trigger);
 assert.equal(key('ArrowRight'),false);
});

test('reselecting an already open asset from either opener retains its exact pose, LOD, resources and frame cache',()=>{
 const h=harness(),{view,doc}=h,first=h.trigger(),second=h.trigger();
 let avoided=0;
 for(const {id} of ARSENAL){
  h.preview.show(id,first);
  const r=h.renderers[0],root=r.scene.children.at(-1),disposal=watchResources(root);
  view.turn.click();view.quality.click();
  const frame=r.camera,metrics={...view.panel.dataset},draws=r.draws;
  assert.equal(metrics.rotation,'45');assert.equal(metrics.lod,'low');
  for(const opener of [first,second,second]){
   h.preview.show(id,opener);
   assert.ok(r.scene.children.at(-1)===root,id+' should keep the existing Three model');
   assert.ok(r.camera===frame);assert.deepEqual(view.panel.dataset,metrics);
   assert.equal(r.draws,draws,id+' repeat should not draw');
   assert.equal(doc.activeElement,view.title);assert.equal(opener.attrs['aria-expanded'],'true');
   avoided++;
  }
  assert.equal(first.attrs['aria-expanded'],'false');
  assert.equal(view.host.children.length,1);assert.equal(h.renderers.length,1);
  // Retain the previous camera when revisiting that detent.
  view.turn.click();for(let i=0;i<7;i++)view.turn.click();
  assert.equal(r.camera,frame,id);
  // Explicit closing still releases resources and returns focus.
  view.close.click();disposal();
  assert.equal(doc.activeElement,second);
  assert.equal(view.host.children.length,0);assert.equal(second.attrs['aria-expanded'],'false');
  h.renderers.length=0;
 }
 assert.equal(avoided,174);
});

test('redundant model open during a context interruption does not restore stale metrics or rebuild before recovery',()=>{
 const h=harness(),{view,doc}=h,first=h.trigger(),second=h.trigger();
 h.preview.show('deepwatch',first);const r=h.renderers[0];
 view.turn.click();view.quality.click();const root=r.scene.children.at(-1),camera=r.camera,draws=r.draws;
 // The GL flag can precede its DOM notification.
 r.lost=true;h.preview.show('deepwatch',second);
 assert.deepEqual(view.panel.dataset,{previewState:'context-lost'});
 assert.ok(r.scene.children.at(-1)===root);assert.equal(r.draws,draws);
 assert.equal(doc.activeElement,view.title);assert.equal(first.attrs['aria-expanded'],'false');
 assert.ok(view.turn.disabled&&view.quality.disabled);
 r.lose();h.preview.show('deepwatch',second);assert.equal(r.draws,draws);
 r.restore();assert.equal(r.draws,draws+1);assert.ok(r.camera===camera);
 assert.equal(view.panel.dataset.rotation,'45');assert.equal(view.panel.dataset.lod,'low');
 view.close.click();assert.equal(doc.activeElement,second);
 h.preview.show('deepwatch',first);ready(h,'deepwatch');
 assert.equal(h.renderers.length,2);assert.equal(view.panel.dataset.rotation,'0');
 h.preview.close();
});


test('explicit reverse and reset buttons preserve pose cache, LOD and focus, including interruption',()=>{
 const h=harness(),{view,doc}=h,opener=h.trigger();
 assert.ok(view.reverse.disabled&&view.reset.disabled);
 for(const {id} of ARSENAL){
  h.preview.show(id,opener);const r=h.renderers[0],start=r.camera,first=r.draws;
  assert.equal(view.reverse.disabled,false);assert.equal(view.reset.disabled,false);
  view.reset.click();assert.equal(r.draws,first,'zero reset must not render');
  view.quality.click();view.reverse.click();assert.equal(view.panel.dataset.rotation,'315');
  assert.equal(view.panel.dataset.lod,'low');const reverse=r.camera;
  view.turn.click();assert.equal(r.camera,start);
  view.reverse.click();assert.equal(r.camera,reverse,'same reverse detent reuses cached view');
  view.reset.click();assert.equal(r.camera,start);assert.equal(view.panel.dataset.rotation,'0');
  assert.equal(view.panel.dataset.lod,'low');
  const draws=r.draws;
  view.reset.focus();r.lose();
  assert.equal(doc.activeElement,view.title);assert.ok(view.reverse.disabled&&view.reset.disabled);
  view.reverse.click();view.reset.click();assert.equal(r.draws,draws);
  r.restore();assert.equal(view.panel.dataset.rotation,'0');assert.ok(!view.reverse.disabled&&!view.reset.disabled);
  view.reverse.focus();r.failDraw=true;view.reverse.click();
  assert.equal(doc.activeElement,view.title);assert.ok(view.reverse.disabled&&view.reset.disabled);
  assert.equal(view.panel.dataset.previewState,'unavailable');
  view.close.click();assert.equal(doc.activeElement,opener);
  assert.equal(view.host.children.length,0);assert.equal(r.disposals,1);
  h.renderers.length=0;
 }
});

for(const [disposeFails,lossFails] of [[true,false],[false,true],[true,true]])test('driver shutdown failure ('+disposeFails+'/'+lossFails+') does not strand a dismissed canvas or opener',()=>{
 const h=harness(),trigger=h.trigger();h.preview.show('glyph',trigger);ready(h,'glyph');
 const r=h.renderers[0],disposed=watchResources(r.scene.children.at(-1));
 r.failDispose=disposeFails;r.failLoss=lossFails;
 h.view.close.click();disposed();
 assert.equal(r.disposals,1);assert.equal(r.losses,1);
 assert.equal(h.view.host.children.length,0);
 assert.equal(h.view.panel.hidden,true);assert.deepEqual(h.view.panel.dataset,{});
 assert.equal(trigger.attrs['aria-expanded'],'false');assert.equal(h.doc.activeElement,trigger);
 const draws=r.draws;
 r.restore();assert.equal(r.draws,draws);assert.equal(h.view.panel.hidden,true);
 h.preview.close();assert.equal(r.disposals,1);assert.equal(r.losses,1);
 h.preview.show('wren',trigger);ready(h,'wren');assert.equal(h.renderers.length,2);
 h.preview.close();
});
test('draw failure combined with shutdown failure still exposes a recoverable inspection status',()=>{
 const h=harness(),trigger=h.trigger();h.preview.show('mender',trigger);ready(h,'mender');
 const r=h.renderers[0],disposed=watchResources(r.scene.children.at(-1));
 r.failDraw=true;r.failDispose=true;r.failLoss=true;
 h.view.turn.focus();h.view.turn.click();disposed();
 assert.deepEqual(h.view.panel.dataset,{previewState:'unavailable'});
 assert.equal(h.view.host.children.length,0);assert.equal(h.view.panel.hidden,false);
 assert.equal(h.doc.activeElement,h.view.title);
 assert.equal(h.view.turn.disabled,true);assert.equal(h.view.quality.disabled,true);
 assert.equal(r.disposals,1);assert.equal(r.losses,1);
 r.restore();assert.deepEqual(h.view.panel.dataset,{previewState:'unavailable'});
 h.preview.show('deepwatch',trigger);ready(h,'deepwatch');assert.equal(h.renderers.length,2);
 h.preview.close();
});
test('partial renderer setup can fail before canvas attachment without preventing another inspection',()=>{
 const h=harness(),trigger=h.trigger();h.failNextSetup();
 h.preview.show('iris',trigger);const r=h.renderers[0];
 assert.deepEqual(h.view.panel.dataset,{previewState:'unavailable'});
 assert.equal(h.view.host.children.length,0);assert.equal(h.view.panel.hidden,false);
 assert.equal(r.disposals,1);assert.equal(r.losses,1);
 assert.equal(h.view.quality.disabled,true);
 r.restore();assert.deepEqual(h.view.panel.dataset,{previewState:'unavailable'});
 h.preview.show('cairn',trigger);ready(h,'cairn');assert.equal(h.renderers.length,2);
 h.preview.close();
});

test('interrupted model disposal on a selection change abandons the shared context before recovery',()=>{
 const h=harness(),trigger=h.trigger();h.preview.show('glyph',trigger);ready(h,'glyph');
 const r=h.renderers[0],root=r.scene.children.at(-1);
 let firstGeometry;
 root.traverse(n=>{if(n.geometry&&!firstGeometry)firstGeometry=n.geometry});
 assert.ok(firstGeometry);firstGeometry.addEventListener('dispose',()=>{throw Error('fixture resource release failure')});
 h.preview.show('cairn',trigger);
 assert.deepEqual(h.view.panel.dataset,{previewState:'unavailable'});
 assert.equal(h.view.host.children.length,0);assert.equal(h.view.panel.hidden,false);
 assert.equal(r.disposals,1);assert.equal(r.losses,1);
 h.preview.show('cairn',trigger);ready(h,'cairn');assert.equal(h.renderers.length,2);
 h.preview.close();
});


test('all equipment and fleet previews cancel interrupted drags, reject stale movement and release lifecycle listeners',()=>{
 const h=harness(),doc=h.doc,win=doc.defaultView;
 const modes=['blur','hidden','pagehide','freeze','capture-reassigned','capture-query-threw','capture-query-missing'];
 for(const {id} of ARSENAL){
  h.preview.show(id,h.trigger());ready(h,id);
  const r=h.renderers.at(-1),c=r.domElement,p=h.view.panel;
  const has=c.hasPointerCapture;
  for(const mode of modes){
   const note=id+' / '+mode;
   send(c,'pointerdown',21,100);assert.equal(has.call(c,21),true,note);
   send(c,'pointermove',21,136);
   const draws=r.draws,camera=r.camera,heading=p.dataset.rotation;
   if(mode==='blur')win.dispatchEvent(new Event('blur'));
   if(mode==='pagehide')win.dispatchEvent(new Event('pagehide'));
   if(mode==='freeze')doc.dispatchEvent(new Event('freeze'));
   if(mode==='hidden'){doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));}
   // The platform can revoke capture without delivering its cancellation
   // event yet, or throw while answering the capture query.
   if(mode==='capture-reassigned')c.captured=22;
   if(mode==='capture-query-threw')c.hasPointerCapture=()=>{throw Error('Capture query interrupted')};
   if(mode==='capture-query-missing')c.hasPointerCapture=undefined;
   send(c,'pointermove',21,272);
   assert.equal(r.draws,draws,note+' stale movement must not draw');
   assert.equal(r.camera,camera,note+' stale movement must not change framing');
   assert.equal(p.dataset.rotation,heading,note+' stale movement must not turn');
   c.hasPointerCapture=has;
   assert.equal(has.call(c,21),false,note+' must release the interrupted press');
   if(mode==='hidden'){
    send(c,'pointerdown',23,100);
    assert.equal(has.call(c,23),false,note+' must not acquire a new hidden press');
    doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
   }
   // A fresh independent press can turn without waiting for a late cancel.
   send(c,'pointerdown',23,100);assert.equal(has.call(c,23),true,note);
   send(c,'pointermove',23,136);assert.equal(r.draws,draws+1,note);
   assert.equal(p.dataset.rotation,String((Number(heading)+45)%360),note);
   send(c,'pointercancel',23,136);assert.equal(has.call(c,23),false,note);
   assert.equal(h.view.host.children[0],c,note);
   assert.equal(p.dataset.previewState,'ready',note);
  }
  // Only the currently retained preview context owns these listeners.
  assert.equal(getEventListeners(win,'blur').length,1,id);
  assert.equal(getEventListeners(win,'pagehide').length,1,id);
  assert.equal(getEventListeners(doc,'freeze').length,1,id);
  assert.equal(getEventListeners(doc,'visibilitychange').length,1,id);
  h.preview.close();
  assert.equal(getEventListeners(win,'blur').length,0,id);
  assert.equal(getEventListeners(win,'pagehide').length,0,id);
  assert.equal(getEventListeners(doc,'freeze').length,0,id);
  assert.equal(getEventListeners(doc,'visibilitychange').length,0,id);
  assert.equal(r.disposals,1,id);assert.equal(r.losses,1,id);
 }
});


test('turntable releases on primary-contact loss even while another button keeps the pointer captured',()=>{
 const h=harness();
 const modes=[
  {pointerType:'mouse',buttons:2,note:'secondary-only chord'},
  {pointerType:'mouse',buttons:4,note:'middle-only chord'},
  {pointerType:'mouse',buttons:0,note:'missed mouse release'},
  {pointerType:'pen',buttons:2,note:'pen barrel without tip'},
  {pointerType:'touch',buttons:0,note:'expired touch contact'},
 ];
 for(const {id} of ARSENAL){
  h.preview.show(id,h.trigger());ready(h,id);
  const r=h.renderers.at(-1),c=r.domElement,p=h.view.panel;
  // Preserve primary drag across a legitimate chord (left and right).
  send(c,'pointerdown',40,100,{pointerType:'mouse'});
  send(c,'pointermove',40,136,{pointerType:'mouse',buttons:3});
  assert.equal(p.dataset.rotation,'45',id);
  send(c,'pointerup',40,136);
  for(const {pointerType,buttons,note} of modes){
   const label=id+' / '+note;
   const draws=r.draws,camera=r.camera,heading=p.dataset.rotation;
   // Capture is still present as the other button keeps the pointer active.
   send(c,'pointerdown',42,100,{pointerType,buttons:1});
   assert.equal(c.hasPointerCapture(42),true,label);
   send(c,'pointermove',42,172,{pointerType,buttons});
   assert.equal(c.hasPointerCapture(42),false,label+' must release stale capture');
   assert.equal(p.dataset.rotation,heading,label+' must not rotate');
   assert.equal(r.draws,draws,label+' must not draw');
   assert.equal(r.camera,camera,label+' must retain the camera');
   // A delayed move with primary contact cannot resurrect the old drag.
   send(c,'pointermove',42,244,{pointerType,buttons:1});
   assert.equal(r.draws,draws,label);
   // Inactive contact must never arm a new gesture, even with button=0.
   send(c,'pointerdown',41,100,{pointerType,buttons});
   assert.equal(c.hasPointerCapture(41),false,label);
   send(c,'pointerdown',43,100,{pointerType,buttons:1});
   send(c,'pointermove',43,136,{pointerType,buttons:1});
   assert.equal(r.draws,draws+1,label+' fresh press must work');
   assert.equal(p.dataset.rotation,String((Number(heading)+45)%360),label+' check');
   send(c,'pointercancel',43,136,{pointerType});
   assert.equal(c.hasPointerCapture(43),false,label);
  }
  h.preview.close();assert.equal(h.view.host.children.length,0);
 }
});

test('a second touch anywhere on the page cancels an active preview turn before pinch or scroll can change the pose',()=>{
 const h=harness();
 for(const {id} of ARSENAL){
  h.preview.show(id,h.trigger());ready(h,id);
  const r=h.renderers.at(-1),c=r.domElement,p=h.view.panel;
  // Keep a detailed-to-reduced transition and an already changed heading.
  h.view.quality.click();
  send(c,'pointerdown',80,100,{pointerType:'touch'});
  assert.ok(c.hasPointerCapture(80),id);
  send(c,'pointermove',80,136,{pointerType:'touch'});
  const before={draws:r.draws,angle:p.dataset.rotation,camera:r.camera};
  // The second contact may be outside the preview or target another
  // control, so receive it in the document's capture phase.
  const second=pointer('pointerdown',81,200,{pointerType:'touch',isPrimary:false});
  h.doc.dispatchEvent(second);
  assert.equal(second.defaultPrevented,false,id+' preserve browser gestures');
  assert.equal(c.hasPointerCapture(80),false,id+' relinquish the original capture');
  send(c,'pointermove',80,244,{pointerType:'touch'});
  send(c,'pointermove',81,280,{pointerType:'touch',isPrimary:false});
  assert.equal(r.draws,before.draws,id+' no accidental pinch render');
  assert.equal(p.dataset.rotation,before.angle,id);
  assert.equal(r.camera,before.camera,id);
  assert.equal(p.dataset.lod,'low',id);
  // A secondary touch cannot re-arm; a new primary starts normally.
  send(c,'pointerdown',81,200,{pointerType:'touch',isPrimary:false});
  assert.equal(c.hasPointerCapture(81),false,id);
  send(c,'pointerdown',82,100,{pointerType:'touch'});
  send(c,'pointermove',82,64,{pointerType:'touch'});
  assert.equal(p.dataset.rotation,String((Number(before.angle)+315)%360),id);
  send(c,'pointerup',82,64,{pointerType:'touch'});
  // Other input devices must not interrupt a single touch or be hijacked.
  send(c,'pointerdown',83,100,{pointerType:'touch'});
  h.doc.dispatchEvent(pointer('pointerdown',91,100,{pointerType:'mouse'}));
  assert.ok(c.hasPointerCapture(83),id+' different device is not a pinch');
  send(c,'pointercancel',83,100,{pointerType:'touch'});
  send(c,'pointerdown',90,100,{pointerType:'mouse'});
  h.doc.dispatchEvent(pointer('pointerdown',84,100,{pointerType:'touch'}));
  assert.ok(c.hasPointerCapture(90),id+' do not cancel mouse drag');
  send(c,'pointerup',90,100,{pointerType:'mouse'});
  assert.equal(getEventListeners(h.doc,'pointerdown').length,1,id);
  h.preview.close();
  assert.equal(getEventListeners(h.doc,'pointerdown').length,0,id+' listener cleanup');
 }
});
