import {FLEET,CAVES,fleetFor,resolveMobilityEntry,createMobility,begin,stepMobility,toggleMobilityPause,useAux,auxiliaryControl,reliefInfo,supportStatus,checkpointGuidance,mobilityDebrief,replayMobility,previousAttemptLabel,partnerName,mobilitySnapshot} from './mobility-core.js';
import {MobilityInput,MobilityMotion,menuDirection} from './mobility-input.js';
import {MobilityRenderer} from './mobility-render.js';
import {suspendMobilityForGraphics} from './mobility-graphics.js';
import {createMobilityRecords} from './mobility-records.js';
import {GARDEN_KEY} from './garden-profile.js';
import {browseFleet,FLEET_PROGRESS_LABELS,fleetSelection,renderFleetList,fleetComparison,renderFleetComparison} from './mobility-hangar.js';
import {createAssetPreview} from './arsenal-preview.js';
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search);
const embedded=query.get('embedded')==='1'&&window.parent!==window;
if(embedded){$('campaign-return').textContent='‹ Surface mission';$('campaign-return').onclick=e=>{e.preventDefault();window.parent.postMessage('the-don-return-to-mission',location.origin)}}
const groups=[['all','All '+FLEET.length],['air','Aircraft'],['personal','Personal flyers'],['surface','Surface fleet'],['ground','Ground relief'],['relief','Support courses'],['land','Cave karts'],['sub','Submarine']];
let chosen=embedded?'dustkart':'zephyr',category=embedded?'land':'all',selectionAvailable=false,visibleCraftIds=new Set(),referenceCraft=null,state=null,renderer=null,last=performance.now(),raf=0;
const held=new MobilityMotion(), padInput=new MobilityInput();
const records=createMobilityRecords(()=>window.localStorage);
// The same PBR/LOD turntable used by the equipment catalog. A separate
// graphics context is created only on explicit inspection, and is disposed
// before acquiring the live operation renderer.
const inspection=createAssetPreview({panel:$('vehicle-inspection'),host:$('vehicle-preview-canvas'),title:$('vehicle-preview-title'),turn:$('vehicle-preview-turn'),quality:$('vehicle-preview-quality'),stats:$('vehicle-preview-stats'),close:$('vehicle-preview-close')});
$('inspect-vehicle').onclick=()=>{if(!state&&selectionAvailable)inspection.show(chosen,$('inspect-vehicle'))};
// Comparison is a read-only inspection route, not an alternate selection.
// Both buttons share the original turntable, and retain their own focus return.
const comparisonControls=[['referenceId','reference',$('inspect-reference')],['selectedId','selected',$('inspect-comparison-selection')]];
let comparisonView=null;
// The fleet rows already suppress unchanged writes. Apply the same rule to
// the surrounding hangar so a score refresh does not rewrite every selected
// label, accessible name or pressed state. These are presentation-only.
function hangarText(el,value){if(el.textContent!==value)el.textContent=value}
function hangarFlag(el,key,value){if(el[key]!==value)el[key]=value}
function hangarAttr(el,key,value){if(el.getAttribute(key)!==value)el.setAttribute(key,value)}

for(const [idKey,,button] of comparisonControls)button.onclick=()=>{
 const id=comparisonView?.[idKey];
 if(!state&&id&&!button.hidden&&!button.disabled)inspection.show(id,button);
};
function updateComparisonInspection(view){
 // If the active comparison changes, release the model before an opener is
 // hidden or relabelled. Unchanged sort/record refreshes preserve the pose.
 // Only invalidate the open model when its own comparison slot changes.
 // A pinned reference remains valid while the other craft is filtered out,
 // replaced or restored; retain its pose, detail and existing GL context.
 if(comparisonControls.some(([idKey,,button])=>button.getAttribute('aria-expanded')==='true'&&comparisonView?.[idKey]!==view?.[idKey]))inspection.close();
 comparisonView=view;
 for(const [idKey,nameKey,button] of comparisonControls){
  const available=Boolean(view?.[idKey]);
  hangarFlag(button,'hidden',!available);hangarFlag(button,'disabled',!available);
  hangarAttr(button,'aria-label',available?'Inspect 3D model: '+view[nameKey]:'Inspect unavailable model');
 }
}

let padStatus='',visible=!document.hidden,previousAttempt=null,staticRedraw=false;
let savedRole='ally';
try{savedRole=JSON.parse(localStorage.getItem('bb-the-don-v1')||'{}').mode}catch{}
const entry=resolveMobilityEntry(query,{embedded,savedRole});
for(const c of CAVES){const opt=document.createElement('option');opt.value=c.id;opt.textContent='Episode '+c.id+' · '+c.name;$('episode').append(opt)}
chosen=entry.vehicle;$('episode').value=String(entry.episode);$('role').value=entry.role;
if(embedded){$('episode').disabled=true;$('role').disabled=true}
function hangarProfile(){return records.read()}
// Only the vehicle score fields and save status affect this screen. A meal,
// visit or other Garden event must not replace focused buttons or preview art.
const recordKey=record=>JSON.stringify([record.persistent,record.profile.courses,record.profile.support]);
let displayedRecordKey=null;
function updateComparison(record=hangarProfile()){
 const pin=$('fleet-pin'),panel=$('fleet-comparison');
 const view=fleetComparison(referenceCraft,selectionAvailable?chosen:null,{...record,embedded});
 updateComparisonInspection(view);
 hangarFlag(pin,'disabled',!selectionAvailable);
 const pinned=selectionAvailable&&referenceCraft===chosen;
 hangarAttr(pin,'aria-pressed',String(pinned));
 hangarText(pin,pinned?'Unpin reference':view?'Replace reference':'Pin for comparison');
 hangarFlag(panel,'hidden',!view);
 renderFleetComparison($('comparison-rows'),view);
 if(!view){
  hangarText($('comparison-reference'),'Reference');hangarText($('comparison-selected'),'Selection');
  hangarText($('fleet-comparison-status'),'');hangarText($('fleet-comparison-note'),'');return;
 }
 hangarText($('comparison-reference'),view.reference+' (reference)');
 hangarText($('comparison-selected'),view.selected??'No other craft');
 const status=view.selected?'Comparing '+view.reference+' with '+view.selected+'.':selectionAvailable?'Reference pinned. Select another craft to compare.':'Reference pinned. No craft match the current filters.';
 hangarText($('fleet-comparison-status'),status);
 hangarText($('fleet-comparison-note'),view.note);
}
$('fleet-pin').onclick=()=>{
 if(state||!visibleCraftIds.has(chosen))return;
 referenceCraft=referenceCraft===chosen?null:chosen;updateComparison();
};
$('fleet-unpin').onclick=()=>{
 if(state||!referenceCraft)return;
 referenceCraft=null;updateComparison();
 (selectionAvailable?$('fleet-pin'):$('fleet-search')).focus();
};
// An ordinary selection inspection follows the selected fleet entry. A
// comparison inspection is validated independently by its own opener and ID.
function closeSelectionInspection(){if($('inspect-vehicle').getAttribute('aria-expanded')==='true')inspection.close()}
function select(id,record=hangarProfile()){
 if(state||!visibleCraftIds.has(id))return;
 if(chosen!==id)closeSelectionInspection();
 chosen=id;const c=fleetFor(id);
 hangarText($('selected-name'),c.name);
 hangarText($('selected-type'),c.kind.toUpperCase()+' · '+c.station.toUpperCase());
 hangarText($('selected-info'),(reliefInfo(c.id)?reliefInfo(c.id)[1]+' Activate the auxiliary near a checkpoint and clear the ring to earn a support completion.':null)??(c.kind==='land'?'Explore the episode cave operations center with fictional rapid pulse effects.':c.kind==='sub'?'Underwater survey, depth control, systems reserve and virtual sonar pulse.':c.kind==='surface'?'Coastal hover course and rescue beacon.':'Pilot a fictional aircraft in formation with your AI partner.'));
 const details=fleetSelection(c,record.profile,record.persistent);
 hangarText($('selected-stats'),details.stats);hangarText($('selected-record'),details.record);
 for(const b of $('fleet').querySelectorAll('button'))hangarAttr(b,'aria-pressed',String(b.dataset.craft===id));
 updateComparison(record);
}
function list(){renderHangar(hangarProfile())}
function renderHangar(record,retried=false){
 displayedRecordKey=recordKey(record);
 const query=$('fleet-search').value,progress=$('fleet-progress');
 const {crafts,counts}=browseFleet({kind:category,order:$('fleet-order').value,embedded,profile:record.profile,query,progress:progress.value});
 for(const option of progress.options){
  const label=FLEET_PROGRESS_LABELS[option.value]+' ('+counts[option.value]+')';
  if(option.textContent!==label)option.textContent=label;
 }
 hangarFlag($('fleet-reset-filters'),'disabled',category===(embedded?'land':'all')&&!query&&progress.value==='all');
 visibleCraftIds=new Set(crafts.map(c=>c.id));
 selectionAvailable=visibleCraftIds.size>0;
 if(!selectionAvailable)closeSelectionInspection();
 else if(!crafts.some(c=>c.id===chosen)){closeSelectionInspection();chosen=crafts[0].id;}
 // The comparison updater invalidates only its own missing/changed opener.
 // In particular, a pinned reference can survive both empty and nonempty
 // result transitions without destroying its independently selected model.
 renderFleetList($('fleet'),crafts,chosen,id=>select(id),record.profile,progress);
 hangarText($('fleet-count'),crafts.length+' craft');
 const notice=$('fleet-record-source');
 hangarFlag(notice,'hidden',record.persistent&&!retried);
 hangarText(notice,record.persistent?'Local course records are available and saved.':
  (retried?'Still unable to read or save local records. ':'Local records could not be read or fully saved. ')+
  'Filters use last readable records and current-session scores where available.');
 hangarFlag($('fleet-retry-records'),'hidden',record.persistent);
 hangarFlag($('fleet-empty'),'hidden',selectionAvailable);
 hangarFlag($('selected-craft'),'hidden',!selectionAvailable);
 hangarFlag($('start'),'disabled',!selectionAvailable);hangarFlag($('inspect-vehicle'),'disabled',!selectionAvailable);
 hangarFlag($('fleet-clear'),'disabled',!query);
 if(selectionAvailable)select(chosen,record);else updateComparison(record);

}
function selectCategory(id){
 category=id;
 for(const button of $('categories').children)hangarAttr(button,'aria-pressed',String(button.dataset.group===id));
}
for(const [id,label] of groups.filter(([id])=>!embedded||id==='land')){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.group=id;b.setAttribute('aria-pressed',String(category===id));b.onclick=()=>{selectCategory(id);list()};$('categories').append(b)}
$('fleet-order').addEventListener('change',list);
$('fleet-progress').addEventListener('change',list);
$('fleet-search').addEventListener('input',list);
$('fleet-clear').onclick=()=>{$('fleet-search').value='';list();$('fleet-search').focus()};
$('fleet-reset-filters').onclick=()=>{
 if(state||$('fleet-reset-filters').disabled)return;
 // Restore discovery only; preserve order, role, chapter, quality and
 // comparison. Embedded cave mode never exposes other domains.
 $('fleet-search').value='';$('fleet-progress').value='all';
 selectCategory(embedded?'land':'all');list();
 // The reset control disables itself. Move focus to a stable, visible
 // category button, which belongs to the standard-controller menu.
 for(const button of $('categories').children)if(button.dataset.group===category){button.focus();break;}
};
$('fleet-retry-records').onclick=()=>{
 if(state||$('fleet-retry-records').hidden)return;
 const record=records.retry();
 renderHangar(record,true);
 if(record.persistent)$('fleet-progress').focus();
};
list();
function clearGraphicsNotice(){
 staticRedraw=false;
 const notice=$('graphics-status');notice.hidden=true;notice.textContent='';delete notice.dataset.phase;
 for(const id of ['pause','camera','lights','retry'])$(id).disabled=false;
}
function graphicsChanged(phase){
 if(!state)return;
 const graphicsLost=phase==='lost';
 // A static scene (pause or debrief) needs one fresh frame after recovery,
 // not a continuous draw loop. Keep the simulation frozen.
 suspendMobilityForGraphics(state,held,padInput);
 staticRedraw=!graphicsLost&&state.status!=='playing';
 last=performance.now();
 const notice=$('graphics-status');
 notice.dataset.phase=phase;
 notice.textContent=graphicsLost?'Graphics interrupted. Course progress is safe. Wait for recovery or return to the hangar.':state.status==='complete'?'Graphics restored. Replay or return to the hangar.':'Graphics restored. Resume when ready.';
 notice.hidden=false;
 for(const id of ['pause','camera','lights','retry'])$(id).disabled=graphicsLost;
 if(state.status!=='complete')hud();
}
function updateAuxButton(button,s,mode='primary'){
 const control=auxiliaryControl(s,mode);
 if(button.textContent!==control.label)button.textContent=control.label;
 if(button.disabled!==control.disabled)button.disabled=control.disabled;
 if(button.title!==control.reason)button.title=control.reason;
}
// HUD contents are still sampled every animation frame. Only mutate the DOM
// when the displayed value changes; immutable identity labels and quiet
// controls must not replace text nodes 60 times a second.
function hudText(id,value){
 const el=$(id),text=String(value);
 if(el.textContent!==text)el.textContent=text;
}
function hudHidden(id,hidden){
 const el=$(id);
 if(el.hidden!==hidden)el.hidden=hidden;
}
function hudMeter(id,value){
 const el=$(id);
 if(el.value!==value)el.value=value;
}
function updateCheckpointGuide(s){
 const guidance=checkpointGuidance(s),scope=$('checkpoint-scope'),dot=$('checkpoint-dot');
 hudHidden('checkpoint-scope',!guidance);hudHidden('alignment-guide',!guidance);
 hudText('guide',guidance?.rangeLabel??'Course ended');
 if(!guidance)return;
 hudText('alignment-guide',guidance.alignmentLabel);
 const aligned=String(guidance.aligned);
 if(scope.dataset.aligned!==aligned)scope.dataset.aligned=aligned;
 const x=guidance.markerX+'%',y=guidance.markerY+'%';
 if(dot.style.left!==x)dot.style.left=x;
 if(dot.style.top!==y)dot.style.top=y;
}
function hud(){
 const s=state,c=s.craft,support=supportStatus(s),flat=['land','surface','ground'].includes(c.kind);
 hudText('type',c.kind.toUpperCase()+' · '+c.station.toUpperCase());
 hudText('vehicle',c.name);hudText('partner','AI partner: '+partnerName(s));
 hudText('sector',s.cave?s.cave.name.toUpperCase():c.kind==='sub'?'UNDERWATER SURVEY':c.kind==='surface'?'COASTAL RELIEF':c.kind==='ground'?'GROUND RELIEF':'SKY FORMATION');
 hudText('route','Gates '+s.cleared+' / '+s.gates.length);
 updateCheckpointGuide(s);
 const supportPanel=$('support-guide');hudHidden('support-guide',!support);
 if(support){
  const cue={approach:'Approach next ring',align:'Align with ring',recharge:'Recharging signal',ready:'Activate auxiliary now',marked:'Signal accepted · clear ring',complete:'Course ended',paused:'Paused',inactive:'Awaiting start'}[support.phase];
  const message=support.label+' '+support.completed+'/'+support.total+' · '+cue;
  hudText('support-guide',message);
  if(supportPanel.dataset.phase!==support.phase)supportPanel.dataset.phase=support.phase;
 }
 hudText('view-label',s.status==='paused'?'PAUSED':s.view==='station'?c.station.toUpperCase():'CHASE VIEW');
 hudText('speed',Math.round(s.speed));hudText('height-label',c.kind==='sub'?'DEPTH':flat?'ROUTE':'ELEVATION');
 hudText('height',flat?Math.round(-s.player.z):Math.round(Math.abs(s.player.y)));
 // Preserve the original unrounded progress-bar values. Numeric precision,
 // cooldown, input sampling and simulation cadence remain unchanged.
 hudText('power',Math.round(s.throttle*100)+'%');hudMeter('power-bar',s.throttle*100);
 hudText('reserve',Math.round(s.energy)+'%');hudMeter('reserve-bar',s.energy);
 updateAuxButton($('aux'),s);hudText('lights',s.lights?'Lights on':'Lights dim');
 hudHidden('rescue',c.kind!=='sub');if(c.kind==='sub')updateAuxButton($('rescue'),s,'rescue');
 hudText('camera',s.view==='station'?'Chase view':'Station view');hudText('pause',s.status==='paused'?'Resume':'Pause');
}
function input(pad){
 return {x:Number(held.has('right'))-Number(held.has('left'))+pad.x,y:Number(held.has('up'))-Number(held.has('down'))+pad.y,power:Number(held.has('more'))-Number(held.has('less'))+pad.power,aux:!state.support&&held.has('aux')};
}
function inspectionOpen(){return !state&&!$('vehicle-inspection').hidden}
function menuRoot(){
 // The open turntable is its own controller menu. Do not let the D-pad
 // wrap onto background controls (including Start) while inspecting art.
 return state?.status==='complete'?$('result'):inspectionOpen()?$('vehicle-inspection'):$('hangar');
}
function menuControls(root){
 return [...root.querySelectorAll('button,select')].filter(e=>!e.disabled&&!e.hidden&&e.getClientRects().length);
}
function menuPad(edges,buttons){
 // Give Back priority over selection or navigation. A fresh edge backs out
 // exactly one level; a held B cannot cascade from pause to hangar to mission.
 // The existing link owns standalone navigation and the same-origin embedded
 // return message, so controller and pointer exits use the identical route.
 if(edges.includes(1)){
  if(state?.status==='complete')hangar();
  else if(!state&&!$('vehicle-inspection').hidden)$('vehicle-preview-close').click();
  else if(!state)$('campaign-return').click();
  return;
 }
 const root=menuRoot(),controls=menuControls(root);if(!controls.length)return;
 const direction=menuDirection(edges,buttons),accept=edges.includes(0);
 if(direction==='cancel'||(!direction&&!accept))return;
 const active=document.activeElement,index=controls.indexOf(active);
 if(index<0){
  // Match the locker: after typing a fleet search or focusing an inspection
  // heading, resume from the nearest enabled action in the intended direction.
  // Outside/detached focus and A-only entry still go to the first control
  // without activating it. Do not cross an inspection/debrief scope boundary.
  if(direction&&active&&root.contains?.(active)&&active.compareDocumentPosition){
   const backwards=direction==='up'||direction==='left',bit=backwards?2:4;
   let nearest;
   for(let i=0;i<controls.length;i++){
    const control=controls[backwards?controls.length-1-i:i];
    if(active.compareDocumentPosition(control)&bit){nearest=control;break;}
   }
   (nearest??controls[backwards?controls.length-1:0]).focus();
  }else controls[0].focus();
  return;
 }
 const target=controls[index],delta=direction==='down'||direction==='right'?1:-1;
 if(direction==='up'||direction==='down'){
  controls[(index+delta+controls.length)%controls.length].focus();return;
 }
 if(direction){
  if(target.tagName==='SELECT'){
   let next=target.selectedIndex+delta;
   while(next>=0&&next<target.options.length&&target.options[next].disabled)next+=delta;
   if(next>=0&&next<target.options.length){
    target.selectedIndex=next;target.dispatchEvent(new Event('change',{bubbles:true}));
   }
  }else controls[(index+delta+controls.length)%controls.length].focus();
  return;
 }
 if(accept&&target.tagName==='BUTTON')target.click();

}
function pollPad(){
 let pads=[];try{pads=navigator.getGamepads?.()||[]}catch{}
 const pad=padInput.poll(pads),status=pad.connected?(pad.armed?'Controller ready':'Release controller controls to continue'):'No standard controller detected';
 if(status!==padStatus){
  padStatus=status;document.body.classList.toggle('controller-connected',pad.connected);$('controller-status').textContent=status;$('pad-help').hidden=!pad.connected;
 }
 if(pad.lost&&state?.status==='playing'){pause();return {...pad,x:0,y:0,power:0,edges:[]}}
 if(!pad.armed)return pad;
 if(!state||state.status==='complete'){if(pad.edges.length)menuPad(pad.edges,pad.buttons);return pad}
 if(pad.edges.includes(9)){pause();return {...pad,x:0,y:0,power:0,edges:[]}}
 if(state.status==='paused'&&pad.edges.includes(1)){hangar();return pad}
 // Match the on-screen camera/light controls even while paused. Both use
 // the same graphics guard and coalesced static redraw; no course actions
 // or movement can pass through the paused branch.
 if(pad.edges.includes(3))camera();
 if(pad.edges.includes(2))lights();
 if(state.status==='paused')return pad;
 if(pad.edges.includes(1)&&state.craft.kind==='sub')useAux(state,'rescue');
 else if(pad.edges.includes(0))useAux(state);
 return pad;
}
function updateDebriefRecord(s,record){
 displayedRecordKey=recordKey(record);
 $('result-score').textContent=s.cleared+' of '+s.gates.length+' gates cleared · '+s.auxUses+' auxiliary activations.'+(s.support?' '+supportStatus(s).label+': '+s.support.completed+'/5'+(record.persistent?' · Local best ':' · Available best ')+(record.profile.support[s.craft.id]||0)+'/5.':'');
 $('result-best').textContent=(record.persistent?'Local course best ':'Course best (local save unavailable) ')+(record.profile.courses[s.craft.id]||0)+' / '+s.gates.length;
 $('result-retry-records').hidden=record.persistent;
}
$('result-retry-records').onclick=()=>{
 if(state?.status!=='complete'||$('result-retry-records').hidden)return;
 const record=records.retry();
 updateDebriefRecord(state,record);
 if(record.persistent)$('again').focus();
};
function showDebrief(s,record){
 const view=mobilityDebrief(s);
 $('result-context').textContent='Episode '+s.episode+' · '+(s.role==='don'?'Play as The Don':'Fly with The Don')+' · '+view.elapsed+' elapsed';
 updateDebriefRecord(s,record);
 const previous=$('result-previous');previous.textContent=previousAttemptLabel(previousAttempt);previous.hidden=!previousAttempt;
 const list=$('result-checkpoints');list.replaceChildren();
 for(const row of view.rows){
  const item=document.createElement('li'),label=document.createElement('strong'),outcome=document.createElement('span');
  label.textContent='Ring '+row.ring;outcome.textContent=row.result;outcome.className='debrief-outcome';item.dataset.outcome=row.cleared?'cleared':'missed';
  item.append(label,outcome);
  if(row.support){const signal=document.createElement('span');signal.textContent=row.support;signal.className='debrief-support';item.append(signal)}
  list.append(item);
 }
}
function frame(t){
 raf=requestAnimationFrame(frame);const dt=Math.min(.06,Math.max(0,(t-last)/1000));last=t;
 if(!visible)return;
 // Check the actual GL flag before polling commands or advancing the clock.
 renderer?.canRender();
 const before=state,pad=pollPad();
 if(!state||!renderer||state!==before||!renderer.canRender())return;
 if(state.status!=='playing'){
  if(staticRedraw){staticRedraw=false;renderer.render(state)}
  return; // no simulation step, repeated HUD update, score write or debrief rebuild
 }
 stepMobility(state,dt,input(pad));renderer.render(state);hud();
 if(state.status==='complete'){const record=records.complete(state.craft.id,state.cleared,state.support?.completed||0);$('hud').hidden=true;$('pause').hidden=true;$('result').hidden=false;$('result-title').textContent=state.craft.name;showDebrief(state,record);$('again').focus()}
}
function clearDebrief(){
 $('result-checkpoints').replaceChildren();$('result-previous').textContent='';$('result-previous').hidden=true;
}
function launch(next,previous=null){
 inspection.close();
 held.clear();padInput.reset();clearGraphicsNotice();$('error').hidden=true;
 state=begin(next);previousAttempt=previous;
 try{
  renderer ||= new MobilityRenderer($('scene'),$('quality').value,graphicsChanged,()=>{
   // A viewport change clears a frozen frame without a context loss.
   // Coalesce resize, recovery, and inspection changes for pause/debrief.
   if(state&&state.status!=='playing')staticRedraw=true;
  });
  renderer.setup(state);
  clearDebrief();$('hangar').hidden=true;$('result').hidden=true;$('hud').hidden=false;$('pause').hidden=false;
  last=performance.now();hud();document.activeElement?.blur?.();
 }catch(e){
  // If the reused renderer cannot rebuild, return to the hangar rather than
  // trapping the player on a completed result screen with an invisible alert.
  hangar();$('error').hidden=false;$('error').textContent='The 3D renderer could not start on this device.';console.warn(e);
 }
}
function start(){if(!state&&selectionAvailable)launch(createMobility(chosen,$('role').value,Number($('episode').value)))}
function retry(){if(!renderer?.canRender())return;const replay=replayMobility(state);if(replay)launch(replay.state,replay.previous)}
function hangar(){
 inspection.close();
 held.clear();state=null;previousAttempt=null;clearDebrief();clearGraphicsNotice();
 $('hud').hidden=true;$('result').hidden=true;$('pause').hidden=true;$('hangar').hidden=false;
 const old=renderer;renderer=null;
 try{old?.close()}catch(e){console.warn('Vehicle renderer close failed',e)}
 $('scene').replaceChildren();
 list();const choice=$('fleet').querySelector('[aria-pressed=true]');
 (choice??$('fleet-reset-filters')).focus();
}
function pause(){if(state){if(state.status==='paused'&&!renderer?.canRender())return;toggleMobilityPause(state);held.clear();last=performance.now();if(state.status==='playing'){padInput.requireNeutral();clearGraphicsNotice()}else if(state.status==='paused')staticRedraw=true;hud()}}
function camera(){if(state&&renderer?.canRender()){state.view=state.view==='station'?'chase':'station';hud();if(state.status==='paused')staticRedraw=true;else renderer.render(state)}}
function lights(){if(state&&renderer?.canRender()){state.lights=!state.lights;hud();if(state.status==='paused')staticRedraw=true}}
$('start').onclick=start;$('reset').onclick=hangar;$('again').onclick=hangar;$('retry').onclick=retry;$('pause').onclick=pause;$('camera').onclick=camera;$('aux').onclick=()=>{if(state&&renderer?.canRender()){useAux(state);hud()}};$('lights').onclick=lights;$('rescue').onclick=()=>{if(state&&renderer?.canRender()){useAux(state,'rescue');hud()}};
window.addEventListener('keydown',e=>{
 if(!state||$('hud').hidden||!renderer?.canRender()||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||''))return;
 // A focused button retains its native Space/Enter activation.
 if(e.code==='Space'&&e.target?.tagName==='BUTTON')return;
 // Relief auxiliaries are discrete presses, including a tap completed
 // between frames. The motion tracker rejects stale repeats after a pause.
 const wasAux=held.has('aux');
 if(held.keydown(e.code,e.repeat,state.status==='playing')){
  e.preventDefault();
  if(state.support&&!wasAux&&held.has('aux')){useAux(state);hud()}
 }
 if(!e.repeat&&e.code==='KeyC')camera();
 if(!e.repeat&&e.code==='Escape')pause();
});
window.addEventListener('keyup',e=>held.keyup(e.code));
for(const b of document.querySelectorAll('[data-motion]')){
 b.addEventListener('pointerdown',e=>{
  // Only acquire deliberate primary-button/touch presses during a visible
  // course. Capture must succeed before latching motion: an interrupted
  // pointer can throw or silently reject capture and never deliver pointerup.
  if(e.button!==0||!visible||state?.status!=='playing'||!renderer?.canRender())return;
  e.preventDefault();
  try{
   if(typeof b.setPointerCapture!=='function'||typeof b.hasPointerCapture!=='function')return;
   b.setPointerCapture(e.pointerId);
   if(!b.hasPointerCapture(e.pointerId))return;
  }catch{return;}
  held.pointerdown(e.pointerId,b.dataset.motion);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>held.pointerup(e.pointerId));
}
function suspendInput(){held.clear();padInput.reset();if(state?.status==='playing')pause()}
window.addEventListener('blur',()=>{visible=false;suspendInput()});
// Local record notifications are presentation-only. Read the current storage,
// not event.newValue (another write may have followed it); never auto-retry a
// pending save or refresh a live/paused operation.
function refreshAvailableRecords(){
 if(state&&state.status!=='complete')return;
 const record=records.read();
 if(recordKey(record)===displayedRecordKey)return;
 const focused=document.activeElement;
 if(state){
  updateDebriefRecord(state,record);
  if(focused===$('result-retry-records')&&focused.hidden)$('again').focus({preventScroll:true});
  return;
 }
 renderHangar(record);
 // The fleet renderer owns row focus. Do not refocus a mounted row or
 // infer ownership from an arbitrary data-craft attribute. Only recover
 // an unavailable control if focus has not already moved somewhere useful
 // (for example, a blur listener or the shared inspection close handler).
 const active=document.activeElement;
 if(focused&&focused!==document.body&&
  (!active||active===document.body||active===focused)&&
  (focused.hidden||focused.disabled||!focused.getClientRects().length)){
  // The selected operation or inspection opener may no longer match a
  // record filter. Recover focus without inadvertently starting a course.
  $('fleet-progress').focus({preventScroll:true});
 }
}
window.addEventListener('storage',event=>{
 if(event.key!==GARDEN_KEY&&event.key!==null)return;
 // Session storage and unrelated keys are not authoritative Garden records.
 try{if(event.storageArea!==window.localStorage)return}catch{return}
 refreshAvailableRecords();
});
window.addEventListener('focus',()=>{visible=!document.hidden;last=performance.now();refreshAvailableRecords()});
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;last=performance.now();if(!visible)suspendInput()});
window.addEventListener('pagehide',()=>{inspection.close();cancelAnimationFrame(raf);raf=0;suspendInput();if(state)hangar()});
window.addEventListener('pageshow',()=>{visible=!document.hidden;last=performance.now();refreshAvailableRecords();if(!raf)raf=requestAnimationFrame(frame)});
raf=requestAnimationFrame(frame);
window.TheDonMobility={snapshot:()=>state?mobilitySnapshot(state):null,graphics:()=>state&&renderer?renderer.telemetry():null};document.body.dataset.ready='true';

