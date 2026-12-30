// Lazy, static asset turntable. Only one context and one asset are retained
// during an inspection session; this never starts another animation loop.
import * as T from '../casino-floor/three.module.js';
import {itemFor} from './arsenal.js';
import {createDisplayModel} from './arsenal-display-model.js';
import {frameDisplayModel} from './arsenal-preview-frame.js';

// One discrete rotation per 36 CSS pixels, independent of device pixel ratio.
// Dragging keeps the existing static render and eight pose detents; no RAF,
// extra geometry, texture, or graphics context is needed.
const DRAG_STEP=36,TURN_STEP=Math.PI/4,INTENT_SLOP=8,TURN_DOMINANCE=1.25;
const defaultRenderer=()=>new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
export function createAssetPreview({panel,host,title,turn,quality,stats,close},{rendererFactory=defaultRenderer}={}){
  let renderer=null,scene=null,model=null,heading=0,low=false,lost=false,opener=null,drag=null;
  const doc=panel.ownerDocument,win=doc?.defaultView;
  // A selected model has exactly eight deterministic poses at fixed aspect.
  // Cache CPU-only cameras lazily by detent: a revisit avoids traversing both
  // tiers of geometry again. Never share a camera between model selections.
  const frames=new Array(8).fill(null);
  // Both the locker and hangar provide the same explicit pose controls.
  // Older host markup can omit the added buttons without losing keyboard turns.
  const reverse=panel.ownerDocument?.getElementById?.(turn.id+'-reverse');
  const reset=panel.ownerDocument?.getElementById?.(turn.id+'-reset');
  const poseControls=[turn,reverse,reset,quality].filter(Boolean);
  const controls=enabled=>{for(const button of poseControls)button.disabled=!enabled};
  const clearMetrics=()=>{for(const key of ['modelId','triangles','draws','lod','rotation','previewState'])delete panel.dataset[key]};
  stats.setAttribute('aria-live','polite');
  // Nonmodal inspection region: name the target, enter it on an explicit
  // open, and give the player a direct keyboard route back to the source.
  title.setAttribute('tabindex','-1');
  panel.setAttribute('aria-labelledby',title.id);
  const focusTitle=()=>title.focus({preventScroll:true});
  const focusedControls=()=>poseControls.includes(panel.ownerDocument?.activeElement);
  function setOpener(trigger){
    if(opener===trigger)return;
    opener?.setAttribute('aria-expanded','false');
    opener=trigger;
    opener?.setAttribute('aria-expanded','true');
  }
  controls(false);
  function endDrag(event){
    if(!drag||(event&&event.pointerId!==drag.id))return;
    const {canvas,id}=drag;drag=null;
    // Clearing first also makes lostpointercapture reentrancy harmless.
    // Release best-effort even if querying capture failed. Never release
    // another pointer: only this preview's recorded ID belongs to us.
    try{canvas.releasePointerCapture?.(id);}catch{/* pointer may already have ended */}
  }
  const interruptDrag=()=>endDrag();
  const visibilityChanged=()=>{if(doc?.hidden)endDrag()};
  // A second finger can start outside this canvas. Yield the owned touch
  // before the browser recognizes a pinch/scroll or delivers pointercancel.
  // Do not suppress default gestures or interfere with other input devices.
  const secondTouch=event=>{
    if(drag?.type==='touch'&&event.pointerType==='touch'&&event.pointerId!==drag.id)endDrag();
  };
  const captureOptions={capture:true,passive:true};
  function rotate(steps){
    if(!model||lost||!steps)return;
    const next=((heading+steps)%8+8)%8;
    if(next===heading)return;
    heading=next;render();
  }
  // Pointerup is emitted when the last button is released, not necessarily
  // when primary contact ends during a mouse/pen button chord. Touch and pen
  // tip contact also set the primary bit. Never keep turning without it.
  const primaryHeld=event=>(event.buttons&1)!==0;
  function pointerDown(event){
    if(!model||lost||doc?.hidden||drag||event.isPrimary===false||event.button!==0||!primaryHeld(event)||!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return;
    const canvas=renderer?.domElement;
    if(!canvas)return;
    // Like course motion, arm a drag only after positively acquiring capture.
    // A rejected or interrupted press may never deliver pointerup/cancel.
    if(typeof canvas.setPointerCapture!=='function'||typeof canvas.hasPointerCapture!=='function')return;
    try{
      canvas.setPointerCapture(event.pointerId);
      if(!canvas.hasPointerCapture(event.pointerId))return;
    }catch{
      // A failed state check may follow successful acquisition. Release
      // best-effort without installing a drag or depending on another event.
      try{canvas.releasePointerCapture?.(event.pointerId);}catch{}
      return;
    }
    drag={canvas,id:event.pointerId,type:event.pointerType,x:event.clientX,y:event.clientY,horizontal:false};
  }
  function pointerMove(event){
    if(!drag||drag.id!==event.pointerId)return;
    if(!primaryHeld(event)){endDrag(event);return;}
    if(!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return;
    // A browser or operating-system interruption can revoke capture before
    // the corresponding event is delivered. Do not turn from stale input.
    try{if(doc?.hidden||!drag.canvas.hasPointerCapture?.(drag.id)){endDrag();return}}
    catch{endDrag();return}
    // Distinguish a deliberate horizontal turn from a vertical page scroll.
    // A vertical gesture releases capture; an ambiguous diagonal waits.
    // Once horizontal intent locks, preserve the exact detent behavior.
    if(!drag.horizontal){
      const dx=Math.abs(event.clientX-drag.x),dy=Math.abs(event.clientY-drag.y);
      if(dy>=INTENT_SLOP&&dy>=dx){endDrag(event);return;}
      if(dx<INTENT_SLOP||dx<dy*TURN_DOMINANCE)return;
      drag.horizontal=true;
    }
    const steps=Math.trunc((event.clientX-drag.x)/DRAG_STEP);
    if(!steps)return;
    drag.x+=steps*DRAG_STEP;
    rotate(steps);
  }
  const pointerEvents=[
    ['pointerdown',pointerDown],['pointermove',pointerMove],
    ['pointerup',endDrag],['pointercancel',endDrag],['lostpointercapture',endDrag]
  ];
  // A failed driver/context can throw even during shutdown. Abandon each
  // owned resource once, then attempt the remaining cleanup independently.
  // A dead context must never strand its canvas, metrics or keyboard focus.
  const cleanup=fn=>{try{fn()}catch{/* best-effort teardown of an unusable preview */}};
  function releaseModel(){
    endDrag();
    const previous=model;model=null;scene=null;frames.fill(null);
    previous?.dispose();
  }
  function resetGraphics(){
    cleanup(releaseModel);
    const previous=renderer;renderer=null;
    if(previous){
      cleanup(()=>win?.removeEventListener?.('blur',interruptDrag));
      cleanup(()=>win?.removeEventListener?.('pagehide',interruptDrag));
      cleanup(()=>doc?.removeEventListener?.('freeze',interruptDrag));
      cleanup(()=>doc?.removeEventListener?.('visibilitychange',visibilityChanged));
      cleanup(()=>doc?.removeEventListener?.('pointerdown',secondTouch,captureOptions));
      const canvas=previous.domElement;
      if(canvas){
        for(const [type,handler] of pointerEvents)cleanup(()=>canvas.removeEventListener(type,handler));
        cleanup(()=>canvas.removeEventListener('webglcontextlost',contextLost));
        cleanup(()=>canvas.removeEventListener('webglcontextrestored',contextRestored));
      }
      cleanup(()=>previous.dispose());
      cleanup(()=>previous.forceContextLoss());
      if(canvas)cleanup(()=>canvas.remove());
    }
    lost=false;controls(false);clearMetrics();panel.hidden=true;
  }
  function release(){resetGraphics();setOpener(null);}
  function dismiss(){
    const trigger=opener;
    release();
    // Programmatic closes from filters, chapter changes and launch never
    // restore focus. Only an explicit dismissal can return to its opener.
    if(trigger?.isConnected&&!trigger.disabled&&!trigger.closest('[hidden]'))trigger.focus();
  }
  function unavailable(){
    const returnToHeading=focusedControls();
    resetGraphics();
    title.textContent='Model preview unavailable';
    stats.textContent='3D preview could not render on this device. Close and select a model to retry.';
    panel.dataset.previewState='unavailable';panel.hidden=false;
    if(returnToHeading)focusTitle();
  }
  function contextLost(event){
    event?.preventDefault();
    if(!renderer||!model)return;
    if(focusedControls())focusTitle();
    endDrag();lost=true;controls(false);clearMetrics();
    panel.dataset.previewState='context-lost';
    stats.textContent='Graphics context interrupted. Waiting for recovery. You can close and reopen the preview.';
  }
  function contextRestored(){
    if(!renderer||!model||!lost)return;
    lost=false;render();
  }
  function render(){
    if(!model||!renderer||lost)return;
    try{
      if(renderer.getContext().isContextLost()){contextLost();return;}
      const angle=heading*TURN_STEP;
      const camera=frames[heading]??(frames[heading]=frameDisplayModel(model,angle));
      model.pose(angle,low);
      renderer.render(scene,camera);
      if(renderer.getContext().isContextLost()){contextLost();return;}
      const b=model.budget(low);
      stats.textContent=(low?'Reduced':'Detailed')+' · '+b.triangles+' model triangles · '+renderer.info.render.calls+' rendered draws · View '+(heading*45)+'° · Rotate either way or drag sideways. Reset view returns to 0°.';
      panel.dataset.modelId=model.id;panel.dataset.triangles=String(renderer.info.render.triangles);
      panel.dataset.draws=String(renderer.info.render.calls);panel.dataset.lod=low?'low':'high';panel.dataset.rotation=String(heading*45);panel.dataset.previewState='ready';
      quality.textContent=low?'Detailed model':'Reduced model';
      controls(true);
    }catch(e){unavailable();}
  }
  function initRenderer(){
    renderer=rendererFactory();
    renderer.setPixelRatio(1);renderer.setSize(320,190,false);renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.4;
    const canvas=renderer.domElement;
    canvas.setAttribute('aria-label','3D equipment model. Rotate left or right, drag sideways or use the arrow keys. Reset view or Home returns to the initial angle.');
    for(const [type,handler] of pointerEvents)canvas.addEventListener(type,handler);
    // Three.js registers its own handlers during construction. Restore our
    // static draw only after the renderer has re-created its internal state.
    canvas.addEventListener('webglcontextlost',contextLost);
    canvas.addEventListener('webglcontextrestored',contextRestored);
    host.append(canvas);
    // The retained static preview owns these only for its renderer's lifetime.
    // App switches, back/forward cache entry, or a frozen page must not
    // leave a drag armed on return. Keep the pose and renderer in place.
    win?.addEventListener?.('blur',interruptDrag);
    win?.addEventListener?.('pagehide',interruptDrag);
    doc?.addEventListener?.('freeze',interruptDrag);
    doc?.addEventListener?.('visibilitychange',visibilityChanged);
    doc?.addEventListener?.('pointerdown',secondTouch,captureOptions);
  }
  function reveal(trigger){
    if(!panel.hidden){
      if(trigger)focusTitle();
      panel.scrollIntoView({block:'nearest'});
    }
  }
  function show(id,trigger=null){
    setOpener(trigger);
    // The locker and briefing both offer inspection of an equipped asset.
    // A second open of the *same* live model only transfers the opener.
    // Keep the player's chosen detail/heading and all cached camera frames,
    // without disposing resources, scanning vertices or touching the GPU.
    // A closed/unavailable preview still builds afresh on the next open.
    if(model?.id===id&&renderer&&!panel.hidden){
      endDrag();
      try{if(!lost&&renderer.getContext().isContextLost())contextLost();}
      catch{unavailable();}
      reveal(trigger);return;
    }
    try{
      releaseModel();clearMetrics();controls(false);
      model=createDisplayModel(id);if(!model){release();return;}
      if(!renderer)initRenderer();
      scene=new T.Scene();scene.background=new T.Color(0x263637);
      const hemi=new T.HemisphereLight(0xdce8e8,0x7d7157,2.8);
      const sun=new T.DirectionalLight(0xffefd6,3.9);sun.position.set(6,9,7);
      const rim=new T.DirectionalLight(0x79d3ec,2.5);rim.position.set(-4,2,-5);
      scene.add(hemi,sun,rim,model.root);
      heading=0;low=false;quality.textContent='Reduced model';title.textContent=itemFor(id).name;panel.hidden=false;
      if(lost)contextLost();else render();
    }catch(e){unavailable();}
    reveal(trigger);
  }
  turn.addEventListener('click',()=>{endDrag();rotate(1)});
  reverse?.addEventListener('click',()=>{endDrag();rotate(-1)});
  reset?.addEventListener('click',()=>{endDrag();rotate(-heading)});
  quality.addEventListener('click',()=>{endDrag();if(!model||lost)return;low=!low;render()});
  close.addEventListener('click',dismiss);
  panel.addEventListener('keydown',event=>{
    if(panel.hidden)return;
    if(event.key==='Escape'){
      event.preventDefault();event.stopPropagation();dismiss();return;
    }
    if(!model||lost||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const steps=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:event.key==='Home'?-heading:null;
    if(steps===null)return;
    // Only a focused inspection handles these keys, not the campaign or
    // vehicle controls. Repeats do not trigger extra static draws.
    event.preventDefault();event.stopPropagation();
    if(!event.repeat){endDrag();rotate(steps);}

  });
  return {show,close:release};
}
