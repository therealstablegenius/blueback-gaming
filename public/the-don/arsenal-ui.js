import {EPISODES} from './campaign.js';
import {utilityComparison,campaignLoadoutPlan,comparisonEquipImpact} from './arsenal-compare.js';
import {MODEL_IDS} from './arsenal-models.js';
import {ARSENAL,UTILITY,itemFor,createLoadoutSession,utilityStatus,utilityGuide,utilityAvailability,useUtility,vehicleOperationHref,browseEquipment,catalogCanInspect,CATALOG_DOMAINS,CATALOG_READINESS_LABELS,validUtility,utilityChapterFit,utilityDebrief} from './arsenal.js';
export function createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onMessage,onPreview,onClosePreview,previewButton}) {
  const loadout=createLoadoutSession(storage);
  let role='ally',episode=1,comparisonOrigin=null;
  let visibleCatalogIds=new Set();
  const labels={baseline:'Standard issue',utility:'Playable utility',concept:'Design concept only',vehicle:'Playable in vehicle operations'};
  for(const item of UTILITY){const option=document.createElement('option');option.value=item.id;option.textContent=item.name+' · '+item.domain;select.append(option)}
  const equipButtons=new Map(),compareButtons=new Map(),utilityDetails=new Map(),inspectButtons=new Map();
  const locate=document.createElement('button');locate.type='button';locate.id='equipment-locate';
  locate.textContent='Find equipped utility';locate.setAttribute('aria-controls','equipment-controls equipment-catalog');
  catalogToggle.before(locate);
  const chapter=()=>EPISODES.find(ep=>ep.id===episode);
  const chapterFit=item=>utilityChapterFit(item,chapter());
  // Native dropdowns also serve touch, keyboard and the menu's D-pad.
  // Put the chapter allowance before the domain so it is visible while
  // browsing, not just after an equip. Incompatible preferences stay
  // selectable for comparison, legacy pins and later chapters.
  function choiceLabel(item,ep){
    const fit=utilityChapterFit(item,ep);
    const noun=item.effect==='care-checkin'?'check-in':'charge';
    const allowance=fit.compatible?fit.capacity+' '+noun+(fit.capacity===1?'':'s'):'Unavailable here';
    return item.name+' · '+allowance+' · '+item.domain;
  }
  function labelChoices(control,ep){
    for(const option of control.children){
      const item=itemFor(option.value);
      if(!item)continue;
      const text=choiceLabel(item,ep);
      if(option.textContent!==text)option.textContent=text;
    }
  }
  function utilityDetail(item){
    const fit=chapterFit(item);
    if(!fit.compatible)return item.description+' '+(fit.note||'Chapter compatibility unavailable.')+' The selection is kept for later chapters.';
    const allowance=item.effect==='care-checkin'
      ?fit.capacity+' available check-in'+(fit.capacity===1?'':'s')
      :fit.capacity+' charges';
    return item.description+' '+allowance+' per attempt · '+item.cooldown+'s cooldown between uses (no refill).'+(fit.note?' '+fit.note:'');
  }
  // The inherited choice, not the currently inspected pin candidate, determines
  // what an explicit reset restores. Keep this read-only until the player acts.
  function fallbackDetail(ep){
    const inherited=itemFor(loadout.selection(role)),fit=utilityChapterFit(inherited,ep);
    return inherited.name+' · '+(fit.compatible?'Role default is chapter-compatible.':fit.note||'Not usable in this episode.');
  }
  function namePreview(button,item){
    button.setAttribute('aria-label','Inspect '+item.name+' 3D model');
    button.setAttribute('aria-controls','asset-preview');
    button.setAttribute('aria-expanded','false');
  }
  description.setAttribute('aria-live','polite');
  action.setAttribute('aria-describedby','utility-status utility-guide');
  // Scope changes are explicit and briefing-only. One utility slot is
  // still active; a pin never unlocks gear or carries charges across runs.
  const scope=document.createElement('div'),scopeText=document.createElement('p'),scopeButton=document.createElement('button'),retrySave=document.createElement('button'),retryChanges=document.createElement('p');
  scope.id='utility-scope';scope.className='loadout-actions';
  scopeText.id='utility-scope-text';scopeText.setAttribute('aria-live','polite');
  scopeButton.type='button';scopeButton.id='utility-scope-button';
  scopeButton.setAttribute('aria-describedby','utility-scope-text');
  retrySave.id='utility-retry-save';retrySave.type='button';retrySave.hidden=true;
  retrySave.textContent='Retry saving loadout';
  retryChanges.id='utility-retry-changes';retryChanges.hidden=true;retryChanges.setAttribute('aria-live','polite');
  retrySave.setAttribute('aria-describedby','utility-description utility-retry-changes');
  scope.append(scopeButton,scopeText,retrySave,retryChanges);description.before(scope);
  retrySave.addEventListener('click',()=>{
    if(retrySave.hidden)return;
    // With explicit edits retry only those slots. Without pending edits,
    // recover the saved snapshot by reading it, never by writing defaults.
    // Neither action invents an equip, consumes a pin draft or starts play.
    if(loadout.hasPending())loadout.retrySave();
    else if(!loadout.saved())loadout.refresh();
    else return;
    onClosePreview();comparisonOrigin=null;
    select.value=loadout.selection(role,episode);
    describe();
    (retrySave.hidden?select:retrySave).focus();
  });
  scopeButton.addEventListener('click',()=>{
    const pinned=loadout.hasOverride(role,episode),selected=loadout.selection(role,episode);
    // Match the comparison Pin and plan editor: keep an incompatible role
    // default for other episodes, but do not create a new unusable pin here.
    // Legacy pins are always removable, including incompatible ones.
    if(!pinned&&!chapterFit(itemFor(selected)).compatible)return;
    onClosePreview();comparisonOrigin=null;
    if(pinned)loadout.clearEpisode(role,episode);
    else loadout.equipEpisode(role,episode,selected);
    select.value=loadout.selection(role,episode);
    describe();
    (scopeButton.disabled?select:scopeButton).focus();
  });
  // Optional overview of the active role's nine briefing slots. Browsing
  // stays read-only; the separately opened editor requires an explicit
  // scoped save or reset. No mission navigation or live inventory changes.
  const planToggle=document.createElement('button'),plan=document.createElement('section');
  const planSummary=document.createElement('p'),planList=document.createElement('ol');
  planToggle.id='utility-plan-toggle';planToggle.type='button';
  planToggle.setAttribute('aria-controls','utility-campaign-plan');
  plan.id='utility-campaign-plan';plan.hidden=true;
  plan.setAttribute('aria-label','Campaign loadout plan');
  planSummary.setAttribute('role','status');planList.id='utility-campaign-list';planList.className='campaign-loadout-list';
  description.before(planToggle);description.before(plan);
  const planEdit=document.createElement('button'),pinEditor=document.createElement('section');
  const pinEpisodeLabel=document.createElement('label'),pinEpisode=document.createElement('select');
  const pinChoiceLabel=document.createElement('label'),pinChoice=document.createElement('select'),pinFilter=document.createElement('button');
  const pinReview=document.createElement('p'),pinActions=document.createElement('div');
  const pinSave=document.createElement('button'),pinReset=document.createElement('button'),pinClose=document.createElement('button'),pinInspect=document.createElement('button'),pinCurrentInspect=document.createElement('button');
  const planEdits=new Map();
  let pinOrigin=null,compatibleOnly=false,pinDraftEdited=false;
  planEdit.id='utility-plan-edit';planEdit.type='button';
  planEdit.setAttribute('aria-controls','utility-plan-editor');
  pinEditor.id='utility-plan-editor';pinEditor.setAttribute('aria-label','Edit one episode pin');
  pinEpisode.id='utility-pin-episode';pinEpisodeLabel.htmlFor=pinEpisode.id;pinEpisodeLabel.textContent='Episode to edit';
  pinChoice.id='utility-pin-choice';pinChoiceLabel.htmlFor=pinChoice.id;pinChoiceLabel.textContent='Utility to pin';
  pinReview.id='utility-pin-review';pinReview.setAttribute('role','status');
  pinChoice.setAttribute('aria-describedby',pinReview.id);
  pinFilter.id='utility-pin-filter';pinFilter.type='button';pinFilter.setAttribute('aria-controls',pinChoice.id);
  for(const ep of EPISODES){
    const option=document.createElement('option');option.value=String(ep.id);option.textContent='Episode '+ep.id+' · '+ep.name;pinEpisode.append(option);
  }
  for(const item of UTILITY){
    const option=document.createElement('option');option.value=item.id;option.textContent=item.name+' · '+item.domain;pinChoice.append(option);
  }
  pinActions.className='loadout-actions';pinSave.id='utility-pin-save';pinReset.id='utility-pin-reset';
  for(const button of [pinSave,pinReset]){button.type='button';button.setAttribute('aria-describedby',pinReview.id)}
  pinClose.id='utility-pin-close';pinClose.type='button';pinClose.textContent='Close editor';
  pinInspect.id='utility-pin-inspect';pinInspect.type='button';pinInspect.textContent='Inspect candidate model';
  pinInspect.setAttribute('aria-controls','asset-preview');
  pinInspect.setAttribute('aria-expanded','false');
  pinCurrentInspect.id='utility-pin-current-inspect';pinCurrentInspect.type='button';pinCurrentInspect.hidden=true;pinCurrentInspect.disabled=true;
  pinCurrentInspect.textContent='Inspect current model';pinCurrentInspect.setAttribute('aria-controls','asset-preview');pinCurrentInspect.setAttribute('aria-expanded','false');
  pinActions.append(pinInspect,pinCurrentInspect,pinSave,pinReset,pinClose);pinEditor.append(pinEpisodeLabel,pinEpisode,pinFilter,pinChoiceLabel,pinChoice,pinReview,pinActions);
  plan.append(planSummary,planEdit,pinEditor,planList);
  const editedChapter=()=>EPISODES.find(ep=>String(ep.id)===pinEpisode.value);
  function closePinInspection(){
    if([pinInspect,pinCurrentInspect].some(button=>button.getAttribute('aria-expanded')==='true'))onClosePreview();
  }
  function pinAllowance(item,fit){
    const noun=item.effect==='care-checkin'?'check-in':'charge';
    return fit.capacity+' '+noun+(fit.capacity===1?'':'s')+' per attempt · '+item.cooldown+'s cooldown.';
  }
  function reviewPin(){
    // Close either source of inspection before its chapter/candidate changes.
    // The same shared turntable never retains two models.
    closePinInspection();
    const ep=editedChapter(),item=itemFor(pinChoice.value);
    pinInspect.disabled=!ep||!validUtility(pinChoice.value)||!catalogCanInspect(item,MODEL_IDS);
    pinInspect.setAttribute('aria-label',pinInspect.disabled?'Inspect candidate model':'Inspect '+item.name+' 3D model · Episode '+ep.id);
    pinCurrentInspect.hidden=true;pinCurrentInspect.disabled=true;
    if(!ep||!validUtility(pinChoice.value)){pinSave.disabled=true;pinReset.disabled=true;pinReview.textContent='Choose an episode and utility.';return;}
    const pinned=loadout.hasOverride(role,ep.id),selected=loadout.selection(role,ep.id),current=itemFor(selected);
    const fit=utilityChapterFit(item,ep),currentFit=utilityChapterFit(current,ep);
    const different=selected!==item.id;
    if(different&&catalogCanInspect(current,MODEL_IDS)){
      pinCurrentInspect.hidden=false;pinCurrentInspect.disabled=false;
      pinCurrentInspect.setAttribute('aria-label','Inspect current '+current.name+' 3D model · Episode '+ep.id);
    }
    const scope=(role==='don'?'The Don':'Companion')+' · Episode '+ep.id;
    pinReview.textContent=scope+' · '+item.name+' · '+(fit.compatible?pinAllowance(item,fit)+' '+(fit.note||'Activation depends on mission conditions.'):fit.note||'Not usable in this episode.')+
      ' Current: '+current.name+(pinned?' (pinned).':' (role default).')+
      (different?' Current allowance: '+(currentFit.compatible?pinAllowance(current,currentFit):currentFit.note||'Not usable in this episode.'):'')+
      (pinned?' Clearing this pin restores '+fallbackDetail(ep):'')+(loadout.saved()?'':' Session only; local saving unavailable.');
    pinSave.textContent='Pin for episode '+ep.id;
    pinReset.textContent='Use role default for episode '+ep.id;
    // Existing incompatible pins remain visible and removable; do not create
    // a new one through this chapter-aware editor or skip disabled options.
    pinSave.disabled=!fit.compatible||(pinned&&selected===item.id);
    pinReset.disabled=!pinned;
  }
  // Filter the edited episode, not the active briefing. Keep the effective
  // saved choice and any pending choice visible even if incompatible. This
  // avoids silently changing the candidate or hiding a removable legacy pin.
  function refreshPinChoices(ep,pending){
    pinFilter.disabled=!ep||!validUtility(pending);
    if(!ep)return;
    const effective=loadout.selection(role,ep.id);
    const choices=UTILITY.filter(item=>utilityChapterFit(item,ep).compatible);
    const usable=new Set(choices.map(item=>item.id));
    const options=UTILITY.filter(item=>!compatibleOnly||usable.has(item.id)||item.id===effective||item.id===pending);
    pinChoice.replaceChildren();
    for(const item of options){
      const option=document.createElement('option');option.value=item.id;option.textContent=choiceLabel(item,ep);pinChoice.append(option);
    }
    pinChoice.value=pending;
    const retained=options.length-usable.size;
    pinFilter.textContent=compatibleOnly?'Show all '+UTILITY.length+' choices'+(retained?' · '+retained+' unavailable kept':''):'Show compatible choices ('+usable.size+')';
    pinFilter.setAttribute('aria-label',pinFilter.textContent+' for episode '+ep.id);
  }
  function syncPinEditor(){
    pinDraftEdited=false;
    const ep=editedChapter();
    if(ep)refreshPinChoices(ep,loadout.selection(role,ep.id));
    reviewPin();
  }
  function showPinEditor(open,targetEpisode=episode,origin=null,returnFocus=false){
    closePinInspection();
    compatibleOnly=false;
    pinDraftEdited=false;
    pinEditor.hidden=!open;
    planEdit.setAttribute('aria-expanded',String(open));
    planEdit.textContent=open?'Close episode pin editor':'Edit episode pins';
    if(open){
      closePlanInspection();
      pinOrigin=origin;pinEpisode.value=String(targetEpisode);syncPinEditor();
      pinClose.textContent=origin===null?'Close editor':'Back to episode '+origin;
      (origin===null?pinEpisode:pinChoice).focus();
    }else{
      // The plan is re-rendered after an explicit write. Resolve the current
      // row by episode instead of retaining a detached button reference.
      if(returnFocus&&!plan.hidden)(planEdits.get(pinOrigin)||planEdit).focus();
      pinOrigin=null;
    }
  }
  function commitPin(clear){
    const ep=editedChapter();
    if(plan.hidden||pinEditor.hidden||!ep)return;
    // Validate again at the explicit mutation boundary. The canonical
    // loadout session merges scoped edits against the latest stored record.
    if(clear){
      if(!loadout.hasOverride(role,ep.id))return;
      loadout.clearEpisode(role,ep.id);
    }else{
      const item=itemFor(pinChoice.value);
      if(!validUtility(pinChoice.value)||!utilityChapterFit(item,ep).compatible||(loadout.hasOverride(role,ep.id)&&loadout.selection(role,ep.id)===item.id))return;
      loadout.equipEpisode(role,ep.id,item.id);
    }
    pinDraftEdited=false; // This editor's explicit Pin or Reset consumes its draft.
    onClosePreview();comparisonOrigin=null;
    select.value=loadout.selection(role,episode);
    describe();
    pinChoice.focus();
  }
  planEdit.addEventListener('click',()=>{
    if(!plan.hidden)showPinEditor(pinEditor.hidden,episode,null,!pinEditor.hidden);
  });
  pinClose.addEventListener('click',()=>{if(!plan.hidden&&!pinEditor.hidden)showPinEditor(false,episode,null,true)});
  pinEpisode.addEventListener('change',syncPinEditor);
  pinChoice.addEventListener('change',()=>{
    const ep=editedChapter();
    if(ep&&validUtility(pinChoice.value)){
      pinDraftEdited=true;
      if(compatibleOnly)refreshPinChoices(ep,pinChoice.value);
    }
    reviewPin();
  });
  pinFilter.addEventListener('click',()=>{
    const ep=editedChapter();
    if(plan.hidden||pinEditor.hidden||!ep||!validUtility(pinChoice.value))return;
    compatibleOnly=!compatibleOnly;refreshPinChoices(ep,pinChoice.value);
    // The same pending selection remains intact, with its preview and
    // save/review state untouched. This is navigation, never an equip.
  });
  pinInspect.addEventListener('click',()=>{
    const ep=editedChapter(),item=itemFor(pinChoice.value);
    // Inspect is read-only, even when the item is chapter-incompatible.
    if(plan.hidden||pinEditor.hidden||pinInspect.disabled||!ep||!validUtility(pinChoice.value)||!catalogCanInspect(item,MODEL_IDS))return;
    onPreview(item.id,pinInspect);
  });
  pinCurrentInspect.addEventListener('click',()=>{
    const ep=editedChapter();
    if(plan.hidden||pinEditor.hidden||pinCurrentInspect.hidden||pinCurrentInspect.disabled||!ep||!validUtility(pinChoice.value))return;
    const current=loadout.selection(role,ep.id);
    if(current===pinChoice.value||!catalogCanInspect(itemFor(current),MODEL_IDS))return;
    onPreview(current,pinCurrentInspect);
  });
  pinSave.addEventListener('click',()=>commitPin(false));
  pinReset.addEventListener('click',()=>commitPin(true));
  showPinEditor(false);
  const planInspections=new Map();
  function closePlanInspection(){
    // Only close an inspection opened by this plan. Other briefing and
    // locker inspections retain their existing independent lifecycle.
    if(![...planInspections.values()].some(button=>button.getAttribute('aria-expanded')==='true'))return false;
    onClosePreview();return true;
  }
  function renderPlan(){
    if(plan.hidden)return;
    // An explicit loadout mutation may replace the row that opened a model.
    // Close before detaching it so dismissal can never focus a stale opener.
    closePlanInspection();planInspections.clear();planEdits.clear();
    const entries=campaignLoadoutPlan(loadout,role,EPISODES);
    const pins=entries.filter(entry=>entry.pinned).length,unavailable=entries.filter(entry=>!entry.compatible).length;
    planSummary.textContent=(role==='don'?'The Don':'Companion')+' · '+pins+' pinned · '+unavailable+' incompatible episode'+(unavailable===1?'':'s')+(loadout.saved()?'':' · Session only; local saving unavailable');
    planList.replaceChildren();
    for(const entry of entries){
      const row=document.createElement('li'),heading=document.createElement('b'),choice=document.createElement('span'),fit=document.createElement('small');
      row.dataset.episode=String(entry.episode);row.dataset.compatible=String(entry.compatible);
      if(entry.episode===episode)row.setAttribute('aria-current','step');
      heading.textContent='Episode '+entry.episode+' · '+entry.chapter+(entry.episode===episode?' (current)':'');
      choice.textContent=entry.name+' · '+(entry.pinned?'Pinned':'Role default');
      fit.textContent=entry.compatible?entry.allowance+' per attempt · '+entry.recharge+' cooldown':entry.note||'Not usable in this episode';
      if(entry.compatible&&entry.note&&entry.note!=='Activation still depends on mission conditions.')fit.textContent+=' · '+entry.note;
      row.append(heading,choice,fit);
      const item=itemFor(entry.id);
      if(catalogCanInspect(item,MODEL_IDS)){
        const inspect=document.createElement('button');inspect.type='button';
        inspect.textContent='Inspect 3D model';inspect.dataset.planPreview=String(entry.episode);
        namePreview(inspect,item);
        inspect.setAttribute('aria-label','Inspect 3D model: '+item.name+' · Episode '+entry.episode);
        planInspections.set(entry.episode,inspect);
        inspect.addEventListener('click',()=>{
          // An obsolete or collapsed plan button cannot open a stale model.
          // Inspection is always read-only, including incompatible saved pins.
          if(plan.hidden||planInspections.get(entry.episode)!==inspect)return;
          onPreview(entry.id,inspect);
        });
        row.append(inspect);
      }
      // Jump directly from any row into the same scoped editor. No loadout
      // writes until its explicit save or reset, even for incompatible pins.
      const edit=document.createElement('button');edit.type='button';
      edit.dataset.planEdit=String(entry.episode);
      edit.textContent=entry.pinned?'Edit pin':'Set episode pin';
      edit.setAttribute('aria-label',(entry.pinned?'Edit pin for ':'Set pin for ')+'Episode '+entry.episode);
      edit.setAttribute('aria-controls',pinEditor.id);
      planEdits.set(entry.episode,edit);
      edit.addEventListener('click',()=>{
        if(plan.hidden||planEdits.get(entry.episode)!==edit)return;
        showPinEditor(true,entry.episode,entry.episode);
      });
      row.append(edit);
      planList.append(row);
    }
    if(!pinEditor.hidden){
      const ep=editedChapter(),draft=pinChoice.value;
      // Refresh inherited/current state after any independent loadout edit.
      // Preserve a deliberately selected candidate, but let an untouched
      // editor follow the effective choice rather than showing stale gear.
      if(pinDraftEdited&&ep&&validUtility(draft)){
        refreshPinChoices(ep,draft);reviewPin();
      }else syncPinEditor();
    }
  }
  function showPlan(open){
    plan.hidden=!open;planToggle.setAttribute('aria-expanded',String(open));
    planToggle.textContent=open?'Hide campaign loadout':'Review 9-episode loadout';
    if(open)renderPlan();else{
      const closed=closePlanInspection();planInspections.clear();planEdits.clear();
      showPinEditor(false);planList.replaceChildren();
      if(closed)planToggle.focus();
    }
  }
  planToggle.addEventListener('click',()=>{
    const editorWasOpen=!pinEditor.hidden;
    showPlan(plan.hidden);
    if(editorWasOpen)planToggle.focus();
  });
  showPlan(false);
  // The comparison is briefing-only. The candidate is never written to the
  // loadout until a player explicitly selects Equip comparison.
  const comparison=document.createElement('section'),compareLabel=document.createElement('label'),compareSelect=document.createElement('select');
  const compareBody=document.createElement('div'),compareCards=document.createElement('div'),compareAction=document.createElement('button'),compareReturn=document.createElement('button');
  const compareScope=document.createElement('p'),comparePin=document.createElement('button');
  comparison.id='utility-compare';compareLabel.htmlFor='utility-compare-select';compareLabel.textContent='Compare with equipped utility';
  compareSelect.id='utility-compare-select';compareSelect.setAttribute('aria-controls','utility-compare-body');
  compareBody.id='utility-compare-body';compareCards.className='utility-compare-cards';compareCards.setAttribute('aria-live','polite');
  compareAction.type='button';compareAction.id='utility-compare-equip';compareAction.textContent='Equip comparison';
  compareReturn.type='button';compareReturn.id='utility-compare-return';compareReturn.textContent='Back to catalog item';compareReturn.hidden=true;
  compareReturn.setAttribute('aria-controls','equipment-catalog');
  compareScope.id='utility-compare-scope';
  compareScope.setAttribute('role','status');
  comparePin.type='button';comparePin.id='utility-compare-pin';comparePin.hidden=true;comparePin.disabled=true;
  for(const button of [compareAction,comparePin])button.setAttribute('aria-describedby',compareScope.id);
  compareBody.append(compareCards,compareScope,compareAction,comparePin,compareReturn);comparison.append(compareLabel,compareSelect,compareBody);catalog.before(comparison);
  function comparisonCard(entry,label){
    const card=document.createElement('article'),heading=document.createElement('b'),ready=document.createElement('small'),stats=document.createElement('p'),detail=document.createElement('small'),note=document.createElement('small');
    card.dataset.utilityId=entry.id;card.dataset.compatible=String(entry.compatible);
    heading.textContent=label+' · '+entry.name;
    ready.textContent=entry.domain+' · '+(entry.compatible?'Chapter-compatible':'Not usable in this episode');
    stats.textContent=entry.allowance+' per attempt · Cooldown: '+entry.recharge;
    detail.textContent=entry.description;note.textContent=entry.note;
    card.append(heading,ready,stats,detail,note);
    // Inspect either candidate without equipping it. Reuse the existing
    // lazy single-model turntable (including its opener/focus lifecycle).
    const item=itemFor(entry.id);
    if(catalogCanInspect(item,MODEL_IDS)){
      const inspect=document.createElement('button');inspect.type='button';
      inspect.textContent='Inspect 3D model';inspect.dataset.comparePreview=entry.id;
      namePreview(inspect,item);
      inspect.addEventListener('click',()=>onPreview(entry.id,inspect));
      card.append(inspect);
    }
    return card;
  }
  // Keep only a live, visible catalog origin. If a filter or a new chapter
  // removes that row, never send keyboard/controller focus to hidden UI.
  function refreshComparisonReturn(){
    const id=comparisonOrigin,button=compareButtons.get(id);
    if(!id||id!==compareSelect.value||catalog.hidden||!visibleCatalogIds.has(id)||!button||button.disabled){
      comparisonOrigin=null;compareReturn.hidden=true;return;
    }
    compareReturn.hidden=false;
    compareReturn.setAttribute('aria-label','Back to '+itemFor(id).name+' in equipment catalog');
  }
  compareReturn.addEventListener('click',()=>{
    refreshComparisonReturn();
    if(compareReturn.hidden)return;
    onClosePreview();
    compareButtons.get(comparisonOrigin).focus();
  });
  function showComparison(){
    const view=utilityComparison(select.value,compareSelect.value,chapter());
    compareBody.hidden=!view;
    compareCards.replaceChildren();
    if(!view){comparePin.hidden=true;comparePin.disabled=true;compareScope.textContent='';refreshComparisonReturn();return;}
    compareCards.append(comparisonCard(view.equipped,'Equipped'),comparisonCard(view.candidate,'Comparison'));
    compareAction.textContent='Equip '+view.candidate.name;
    compareAction.setAttribute('aria-label','Equip '+view.candidate.name+' for '+(role==='don'?'The Don':'ally'));
    const impact=comparisonEquipImpact(loadout,role,episode,view.candidate.id,EPISODES);
    const pinned=impact.pinned,unpinned=impact.affected.length;
    comparePin.hidden=pinned;comparePin.disabled=pinned||!view.candidate.compatible;
    comparePin.textContent='Pin '+view.candidate.name+' to episode '+episode+' only';
    compareScope.textContent=pinned
      ?'Equip replaces the existing episode '+episode+' pin. Other episodes and the other role stay unchanged.'
      :'Equip changes the role default for '+unpinned+' unpinned episode'+(unpinned===1?'':'s')+'. '+(view.candidate.compatible?'Pin changes only episode '+episode+'.':'Pin requires a chapter-compatible utility.');
    const {unavailable,newlyUnavailable,newlyAvailable}=impact;
    compareScope.textContent+=' After Equip: '+(unavailable.length
      ?'Not usable in affected episode'+(unavailable.length===1?' ':'s ')+unavailable.join(', ')+'.'
      :'Usable in all affected episodes.');
    if(newlyUnavailable.length)compareScope.textContent+=' '+newlyUnavailable.length+' newly unavailable.';
    if(newlyAvailable.length)compareScope.textContent+=' '+newlyAvailable.length+' newly compatible.';
    refreshComparisonReturn();
  }
  function updateComparisonOptions(reset=false,preferred){
    const prior=reset?'':(preferred??compareSelect.value);
    const none=document.createElement('option');none.value='';none.textContent='No comparison';
    compareSelect.replaceChildren(none);
    for(const item of UTILITY){
      if(item.id===select.value)continue;
      const option=document.createElement('option');option.value=item.id;option.textContent=choiceLabel(item,chapter());compareSelect.append(option);
    }
    compareSelect.value=prior!==select.value&&validUtility(prior)?prior:'';
    showComparison();
  }
  function chooseComparison(id,fromCatalog=false){
    // Catalog shortcuts and the native select share the same read-only path.
    // Close before removing the previous comparison opener. No detached
    // button can retain aria-expanded or receive focus on a later dismissal.
    onClosePreview();
    compareSelect.value=validUtility(id)&&id!==select.value?id:'';
    comparisonOrigin=fromCatalog?compareSelect.value:null;
    showComparison();
    if(fromCatalog)compareSelect.focus();
  }
  compareSelect.addEventListener('change',()=>chooseComparison(compareSelect.value));
  compareAction.addEventListener('click',()=>{
    const view=utilityComparison(select.value,compareSelect.value,chapter());
    if(!view)return;
    // An explicit comparison equip swaps the two cards. Retain the former
    // item as a read-only candidate so the player can review or revert with
    // a second deliberate equip. Never keep the old catalog-return origin.
    equip(view.candidate.id,view.equipped.id);select.focus();
  });
  comparePin.addEventListener('click',()=>{
    const view=utilityComparison(select.value,compareSelect.value,chapter());
    // An isolated episode choice is deliberate and chapter-compatible.
    // A hidden/stale action must never modify a pin or the role default.
    if(compareBody.hidden||comparePin.hidden||comparePin.disabled||loadout.hasOverride(role,episode)||!view?.candidate.compatible)return;
    equip(view.candidate.id,view.equipped.id,true);select.focus();
  });
  function describe(resetComparison=false,comparisonCandidate){
    labelChoices(select,chapter());
    const item=itemFor(select.value);
    const pinned=loadout.hasOverride(role,episode),compatible=chapterFit(item).compatible;
    scopeButton.textContent=pinned?'Use role default':'Pin to episode '+episode;
    scopeButton.disabled=!pinned&&!compatible;
    scopeText.textContent=pinned
      ?'Episode '+episode+' only · clearing restores '+fallbackDetail(chapter())
      :'Role default · applies to episodes without a pin'+(compatible?'':'. Choose a chapter-compatible utility to pin this episode.');
    namePreview(previewButton,item);
    locate.setAttribute('aria-label','Find equipped utility: '+item.name+' in equipment catalog');
    const pending=loadout.pendingChanges();
    retryChanges.hidden=pending.length===0;
    retrySave.hidden=loadout.saved();
    retrySave.textContent=pending.length?'Retry saving loadout':'Refresh saved loadout';
    const receipt=pending.map(({role,episode,id})=>(role==='don'?'The Don':'Companion')+' · '+(episode===null?'role default':'episode '+episode)+': '+(id===null?'use role default':itemFor(id).name));
    const receiptText=receipt.length?'Unsaved changes ('+receipt.length+'): '+receipt.join('; ')+'.':'';
    if(retryChanges.textContent!==receiptText)retryChanges.textContent=receiptText;
    description.textContent=utilityDetail(item)+(loadout.saved()?'':' Selection is available this session; local saving is unavailable.'+
      (loadout.hasPending()?' Retry saving to keep your pending loadout choices.':' Refresh to read the saved loadout without changing it.'));
    for(const [id,b] of equipButtons){
      const entry=itemFor(id),details=utilityDetails.get(id),next=utilityDetail(entry);
      if(details.textContent!==next)details.textContent=next;
      const equipped=id===select.value;
      b.setAttribute('aria-pressed',String(equipped));
      b.setAttribute('aria-label','Equip '+itemFor(id).name+' for '+(role==='don'?'The Don':'ally'));
      b.textContent=equipped?'Equipped':'Equip utility';
      compareButtons.get(id).disabled=equipped;
    }
    updateComparisonOptions(resetComparison,comparisonCandidate);
    renderPlan();
  }
  function equip(id,comparisonCandidate,episodeOnly=false){
    if(!validUtility(id))return;
    comparisonOrigin=null;
    if(episodeOnly||loadout.hasOverride(role,episode))loadout.equipEpisode(role,episode,id);
    else loadout.equip(role,id);
    select.value=loadout.selection(role,episode);
    onClosePreview();describe(false,comparisonCandidate);
  }
  select.addEventListener('change',()=>equip(select.value));
  const controls=document.createElement('div'),filterLabel=document.createElement('label'),filter=document.createElement('select');
  controls.className='equipment-filter';controls.id='equipment-controls';
  filter.id='equipment-filter';filterLabel.htmlFor=filter.id;filterLabel.textContent='Readiness';
  filter.setAttribute('aria-description','Counts reflect the current search and domain. Readiness groups can overlap.');
  for(const [value,label] of Object.entries(CATALOG_READINESS_LABELS)){
    const opt=document.createElement('option');opt.value=value;opt.textContent=label;filter.append(opt);
  }
  const domainLabel=document.createElement('label'),domainFilter=document.createElement('select');
  domainFilter.id='equipment-domain';domainLabel.htmlFor=domainFilter.id;domainLabel.textContent='Domain';
  domainFilter.setAttribute('aria-description','Counts reflect the current search and readiness.');
  for(const value of ['all',...CATALOG_DOMAINS]){
    const opt=document.createElement('option');opt.value=value;opt.textContent=value==='all'?'All domains':value;domainFilter.append(opt);
  }
  const searchLabel=document.createElement('label'),search=document.createElement('input'),clear=document.createElement('button'),results=document.createElement('p');
  search.id='equipment-search';search.type='search';search.autocomplete='off';search.placeholder='Name, domain or use';
  searchLabel.htmlFor=search.id;searchLabel.textContent='Find equipment';
  clear.type='button';clear.textContent='Clear filters';
  clear.id='equipment-clear';results.id='equipment-results';results.setAttribute('role','status');
  // Keep filter controls outside the results scrollbox so small screens can
  // inspect the first result without a tall sticky header obscuring it.
  controls.append(searchLabel,search,filterLabel,filter,domainLabel,domainFilter,clear,results);catalog.before(controls);
  catalogToggle.setAttribute('aria-controls','equipment-controls equipment-catalog');
  const categories=new Map();
  for(const item of ARSENAL){if(!categories.has(item.domain))categories.set(item.domain,[]);categories.get(item.domain).push(item)}
  for(const [domain,items] of categories){
    const section=document.createElement('section'),title=document.createElement('h4'),list=document.createElement('ul');title.textContent=domain;
    for(const item of items){
      const row=document.createElement('li'),name=document.createElement('b'),tag=document.createElement('span'),details=document.createElement('small');
      row.dataset.assetId=item.id;row.dataset.readiness=item.ready;
      name.textContent=item.name;tag.textContent=labels[item.ready];details.textContent=item.description;
      row.append(name,tag,details);
      if(item.ready==='utility'){
        utilityDetails.set(item.id,details);
        const b=document.createElement('button');b.type='button';b.dataset.equip=item.id;
        b.addEventListener('click',()=>equip(item.id));equipButtons.set(item.id,b);row.append(b);
        const compare=document.createElement('button');compare.type='button';compare.dataset.compareUtility=item.id;
        compare.textContent='Compare utility';
        compare.setAttribute('aria-label','Compare '+item.name+' with equipped utility');
        compare.setAttribute('aria-controls','utility-compare-body');
        compare.addEventListener('click',()=>{if(item.id!==select.value)chooseComparison(item.id,true)});
        compareButtons.set(item.id,compare);row.append(compare);
      }
      if(item.ready==='vehicle'){
        const link=document.createElement('a');link.textContent='Open vehicle operations';link.dataset.vehicle=item.id;
        link.href=vehicleOperationHref(item.id,role,episode);row.append(link);
      }
      if(catalogCanInspect(item,MODEL_IDS)){
        if(item.ready==='concept')tag.textContent='3D prototype · inspection only';
        const b=document.createElement('button');b.type='button';b.textContent=item.ready==='vehicle'?'Inspect vehicle model':'Inspect 3D model';b.dataset.preview=item.id;namePreview(b,item);b.addEventListener('click',()=>onPreview(item.id,b));inspectButtons.set(item.id,b);row.append(b);
      }list.append(row);
    }
    section.append(title,list);catalog.append(section);
  }
  const applyFilter=()=>{
    const {ids,readinessCounts,domainCounts}=browseEquipment({readiness:filter.value,query:search.value,domain:domainFilter.value,modelIds:MODEL_IDS,chapter:chapter()});
    const visibleIds=new Set(ids);visibleCatalogIds=visibleIds;
    // Do not replace options or disable zero-count choices: a player can
    // recover a zero-result view with keyboard, touch or controller as before.
    for(const option of filter.children){
      const label=CATALOG_READINESS_LABELS[option.value]+' ('+readinessCounts[option.value]+')';
      if(option.textContent!==label)option.textContent=label;
    }
    for(const option of domainFilter.children){
      const label=(option.value==='all'?'All domains':option.value)+' ('+domainCounts[option.value]+')';
      if(option.textContent!==label)option.textContent=label;
    }
    let shown=0;
    for(const section of catalog.querySelectorAll('section')){
      let visible=false;
      for(const row of section.querySelectorAll('[data-asset-id]')){
        row.hidden=!visibleIds.has(row.dataset.assetId);
        if(!row.hidden){visible=true;shown++;}
      }
      section.hidden=!visible;
    }
    results.textContent=shown?shown+' of '+ARSENAL.length+' equipment entries':'No equipment matches. Clear filters or try another search.';
    clear.disabled=filter.value==='all'&&domainFilter.value==='all'&&!search.value;
    catalog.hidden=controls.hidden||shown===0;
    refreshComparisonReturn();
    catalog.scrollTop=0;
  };
  const changed=()=>{onClosePreview();applyFilter()};
  filter.addEventListener('change',changed);domainFilter.addEventListener('change',changed);search.addEventListener('input',changed);
  clear.addEventListener('click',()=>{filter.value='all';domainFilter.value='all';search.value='';changed();search.focus()});
  catalogToggle.textContent='Equipment catalog ('+ARSENAL.length+')';
  function expand(open){
    controls.hidden=!open;
    catalogToggle.setAttribute('aria-expanded',String(open));
    if(!open)onClosePreview();
    applyFilter();
  }
  catalogToggle.addEventListener('click',()=>expand(controls.hidden));
  locate.addEventListener('click',()=>{
    // A shortcut to the already equipped briefing choice, never an equip.
    // Keep a matching search and both facets intact. If that choice is
    // excluded, explicitly reopen its utility domain (even for a legacy
    // incompatible pin). Do not search by mutable display name.
    const id=loadout.selection(role,episode),item=itemFor(id),target=inspectButtons.get(id);
    if(!validUtility(id)||!target)return;
    onClosePreview();
    if(!visibleCatalogIds.has(id)){
      filter.value='utility';domainFilter.value=item.domain;search.value='';
      expand(true);
    }else if(controls.hidden)expand(true);
    // Focus the existing read-only inspection action, not Equip. Keyboard,
    // touch and standard controller can now inspect with one further action.
    // Native focus scrolls the actual result into view.
    if(!catalog.hidden&&visibleCatalogIds.has(id))target.focus();
  });
  previewButton.addEventListener('click',()=>onPreview(select.value,previewButton));
  const setRole=(mode,chapter=1)=>{onClosePreview();comparisonOrigin=null;showPlan(false);role=mode==='don'?'don':'ally';episode=chapter;for(const link of catalog.querySelectorAll('[data-vehicle]'))link.href=vehicleOperationHref(link.dataset.vehicle,role,episode);filter.value='all';domainFilter.value='all';search.value='';loadout.refresh();select.value=loadout.selection(role,episode);describe(true);expand(false)};
  function update(s){
    const u=utilityStatus(s);
    if(!u)return;
    const item=itemFor(u.id),cool=Math.ceil(u.cooldown),readiness=utilityAvailability(s);
    // The cooldown is not the lifetime of the current protective/guide
    // effect. Both are measured in simulation time (and freeze on pause).
    // Glyph already displays its own countdown alongside its target.
    const active=u.effect!=='glyph'?Math.ceil(u.effectRemaining):0;
    // Caretaker's capacity depends on whether the episode has escorted
    // survivors. Do not advertise a remaining charge or cooldown after
    // every eligible check-in has already been recorded.
    const fit=utilityChapterFit(item,s.episode);
    const remaining=u.care?Math.max(0,u.care.limit-u.care.checked):u.charges;
    const count=u.care?remaining+' check-in'+(remaining===1?'':'s')+' left':u.charges+'/'+item.charges+' charges left';
    // An incompatible selection is still saved for later episodes, but it
    // has no usable charges here. Once the last charge is spent, an active
    // guide or glyph sequence can finish; cooldown never restores spent capacity.
    const depleted=remaining===0&&!u.care;
    const onCooldown=fit.compatible&&cool&&remaining>0;
    const label=item.name+' · '+(!fit.compatible?'Not usable in this episode':count+
      (depleted?(u.glyph?' · Final sequence':' · Depleted this attempt'):'')+
      (onCooldown?' · '+cool+'s '+(u.glyph?'until next start':'cooldown'):'')+(active?' · '+active+'s active':''));
    if(status.textContent!==label)status.textContent=label;
    const text=utilityGuide(s)||readiness.hint||(readiness.code==='empty'?readiness.reason:'');
    if(guide.textContent!==text)guide.textContent=text;
    const matching=!!u.glyph;
    const rendezvous=item.effect==='rendezvous',reserve=item.effect==='reserve',shelter=item.effect==='shelter',archive=item.effect==='archive',medsling=item.effect==='companion-recovery',care=item.effect==='care-checkin',bridgeGuard=item.effect==='companion-guard',petal=item.effect==='escort-beacon',survey=item.effect==='survey',inspection=item.effect==='module-check',repair=item.effect==='relay-repair',scan=item.effect==='scan',evacGuide=item.effect==='guide';
    const actionLabel=matching?'Match glyph · V':u.supply?'Deliver supplies · V':rendezvous?'Locate companion · V':reserve?'Restore shield · V':shelter?'Rest at shelter · V':archive?'Record milestone · V':medsling?'Recover companion · V':care?'Care check-in · V':bridgeGuard?'Guard companion · V':petal?'Escort beacon · V':survey?'Scene report · V':inspection?'Inspect module · V':repair?'Restore relay · V':scan?'Guide objective · V':evacGuide?'Guide evacuation · V':'Utility · V';
    if(action.textContent!==actionLabel)action.textContent=actionLabel;
    const accessibleLabel=matching?'Match the displayed symbol when it equals the target':u.supply?'Deliver relief supplies at the guided arena landmark':rendezvous?'Activate Relay Crown companion guide':reserve?'Activate Field Grid emergency shield reserve':shelter?'Activate Shelter Arc restorative aid':archive?'Record a completed fictional mission milestone with Storybox':medsling?'Recover downed fictional companion with MedSling':care?'Check in with nearby fictional teammate or escorted survivor':bridgeGuard?'Activate Bridge Guard fictional companion protection':petal?'Activate Float Petal fictional escort-group beacon':survey?'Activate Glimpse Tile fictional scene report':inspection?'Inspect a nearby already-secured fictional data module with Trace Gloves':repair?'Restore game integrity of a nearby damaged relief beacon with Sable Kit':scan?'Activate Iris Compass fictional objective guide':evacGuide?'Activate Lifeline Beacon fictional evacuation guide':'Activate selected utility';
    if(action.getAttribute('aria-label')!==accessibleLabel)action.setAttribute('aria-label',accessibleLabel);
    const disabled=String(!readiness.available);
    if(action.getAttribute('aria-disabled')!==disabled)action.setAttribute('aria-disabled',disabled);
    const title=readiness.available?'':readiness.reason;
    if(action.title!==title)action.title=title;
  }
  function activate(s){
    const result=useUtility(s);onMessage(result.reason);update(s);return result;
  }
  setRole(role);
  return {setRole,selection:(mode,chapter=episode)=>loadout.selection(mode,chapter),update,activate};
}



// Terminal result presentation, intentionally separate from character and
// campaign scoring. Every attempt overwrites both lines including empty detail.
export function renderUtilityDebrief(root,state){
 const report=utilityDebrief(state),summary=root.querySelector('#result-utility-summary'),detail=root.querySelector('#result-utility-detail');
 root.hidden=!report;
 summary.textContent=report?.summary??'';
 detail.textContent=report?.detail??'';
 detail.hidden=!report?.detail;
}
