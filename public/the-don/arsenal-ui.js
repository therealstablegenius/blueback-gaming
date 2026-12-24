import {MODEL_IDS} from './arsenal-models.js';
import {ARSENAL,UTILITY,itemFor,readLoadout,writeLoadout,utilityStatus,utilityGuide,useUtility,vehicleOperationHref} from './arsenal.js';
export function createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onMessage,onPreview,onClosePreview,previewButton}) {
  const loadout=readLoadout(storage);
  let role='ally',episode=1;
  const labels={baseline:'Standard issue',utility:'Playable utility',concept:'Design concept only',vehicle:'Playable in vehicle operations'};
  for(const item of UTILITY){const option=document.createElement('option');option.value=item.id;option.textContent=item.name+' · '+item.domain;select.append(option)}
  const describe=()=>{const item=itemFor(select.value);description.textContent=item.description+' '+item.charges+' charges · '+item.cooldown+'s recharge.';};
  select.addEventListener('change',()=>{loadout[role]=select.value;writeLoadout(storage,loadout);onClosePreview();describe()});
  const controls=document.createElement('div'),filterLabel=document.createElement('label'),filter=document.createElement('select');
  controls.className='equipment-filter';filter.id='equipment-filter';filterLabel.htmlFor=filter.id;filterLabel.textContent='Show equipment';
  for(const [value,label] of [['all','All'],['vehicle','Playable vehicles'],['utility','Playable utilities'],['baseline','Standard issue'],['concept','Concepts']]){
    const opt=document.createElement('option');opt.value=value;opt.textContent=label;filter.append(opt);
  }
  controls.append(filterLabel,filter);catalog.append(controls);
  const categories=new Map();
  for(const item of ARSENAL){if(!categories.has(item.domain))categories.set(item.domain,[]);categories.get(item.domain).push(item)}
  for(const [domain,items] of categories){
    const section=document.createElement('section'),title=document.createElement('h4'),list=document.createElement('ul');title.textContent=domain;
    for(const item of items){
      const row=document.createElement('li'),name=document.createElement('b'),tag=document.createElement('span'),details=document.createElement('small');
      row.dataset.assetId=item.id;row.dataset.readiness=item.ready;
      name.textContent=item.name;tag.textContent=labels[item.ready];details.textContent=item.description;
      row.append(name,tag,details);
      if(item.ready==='vehicle'){
        const link=document.createElement('a');link.textContent='Open vehicle operations';link.dataset.vehicle=item.id;
        link.href=vehicleOperationHref(item.id,role,episode);row.append(link);
      }
      if(item.ready==='vehicle'||MODEL_IDS.includes(item.id)){
        if(item.ready==='concept')tag.textContent='3D prototype · not drivable';
        const b=document.createElement('button');b.type='button';b.textContent=item.ready==='vehicle'?'Inspect vehicle model':'Inspect 3D model';b.dataset.preview=item.id;b.addEventListener('click',()=>onPreview(item.id));row.append(b);
      }list.append(row);
    }
    section.append(title,list);catalog.append(section);
  }
  const applyFilter=()=>{
    for(const section of catalog.querySelectorAll('section')){
      let visible=false;
      for(const row of section.querySelectorAll('[data-asset-id]')){
        row.hidden=filter.value!=='all'&&row.dataset.readiness!==filter.value;
        visible ||= !row.hidden;
      }
      section.hidden=!visible;
    }
  };
  filter.addEventListener('change',()=>{onClosePreview();applyFilter();});
  catalogToggle.textContent='Equipment catalog ('+ARSENAL.length+')';
  catalogToggle.addEventListener('click',()=>{catalog.hidden=!catalog.hidden;catalogToggle.setAttribute('aria-expanded',String(!catalog.hidden))});
  previewButton.addEventListener('click',()=>onPreview(select.value));
  const setRole=(mode,chapter=1)=>{onClosePreview();role=mode==='don'?'don':'ally';episode=chapter;for(const link of catalog.querySelectorAll('[data-vehicle]'))link.href=vehicleOperationHref(link.dataset.vehicle,role,episode);filter.value='all';applyFilter();select.value=loadout[role];describe();catalog.hidden=true;catalogToggle.setAttribute('aria-expanded','false')};
  function update(s){
    const u=utilityStatus(s);
    if(!u)return;
    const item=itemFor(u.id),cool=Math.ceil(u.cooldown);
    const label=item.name+' · '+u.charges+'/'+item.charges+(cool?' · '+cool+'s':'');
    if(status.textContent!==label)status.textContent=label;
    const text=utilityGuide(s);if(guide.textContent!==text)guide.textContent=text;
    const matching=!!u.glyph;
    const actionLabel=matching?'Match glyph · V':u.supply?'Deliver supplies · V':'Utility · V';
    if(action.textContent!==actionLabel)action.textContent=actionLabel;
    action.setAttribute('aria-label',matching?'Match the displayed symbol when it equals the target':u.supply?'Deliver relief supplies at the guided arena landmark':'Activate selected utility');
    action.setAttribute('aria-disabled',String(!matching&&(!u.charges||cool>0||(!!u.supply&&!u.supply.inRange))));
  }
  function activate(s){
    const result=useUtility(s);onMessage(result.reason);update(s);return result;
  }
  setRole(role);
  return {setRole,selection:mode=>loadout[mode==='don'?'don':'ally'],update,activate};
}

