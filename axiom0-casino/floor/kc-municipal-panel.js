// Detached accessible standalone KC3D candidate. Host supplies simulated minute, storage and open/close hooks.
// Deliberately never imported by Truth Ave. No global listeners or scene control.
import { Municipal } from './kc-municipal-core.js';
import { loadTours, saveTours, tourView } from './kc-municipal-view-model.js';
export function mountMunicipalPanel({button,panel,storage,getMinute,reminderHost=null,onOpen=()=>{}}) {
  let state=loadTours(storage), department=Municipal.catalog[0].id, moving=null;
  const el=(tag,txt)=>{const n=panel.ownerDocument.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
  const action=(label,fn)=>{const n=el('button',label);n.type='button';n.style.minHeight='48px';n.addEventListener('click',fn);return n};
  const heading=el('h2','KCMO Departments — Schedule a Tour');
  const notice=el('p','Fictional in-game tours only. No appointment with the City. No fees or external messages.');
  const label=el('label','Department '), select=el('select'); select.setAttribute('aria-label','Department');
  for(const d of Municipal.catalog){const opt=el('option',d.name);opt.value=d.id;select.append(opt)}
  label.append(select);
  const detail=el('p'), time=el('p'), route=el('p'), civic=el('p'), reminder=el('p'), status=el('p');
  status.setAttribute('role','status');reminder.setAttribute('aria-live','polite');
  const choices=el('select');choices.setAttribute('aria-label','Simulated departure');
  const reserve=action('Reserve simulated tour',()=>perform(moving?Municipal.reschedule(state,moving,Number(choices.value),getMinute()):Municipal.reserve(state,department,Number(choices.value),getMinute())));
  const bookings=el('div'); bookings.setAttribute('aria-label','Your simulated reservations');
  const stopMove=action('Keep original reservation',()=>{moving=null;status.textContent='Reschedule cancelled.';refresh()});
  const close=action('Close departmental tours',()=>show(false));
  panel.replaceChildren(heading,notice,time,label,detail,civic,route,choices,reserve,stopMove,reminder,bookings,status,close);
  panel.setAttribute('aria-label','KCMO departmental tours');panel.hidden=true;
  button.setAttribute('aria-expanded','false'); if(panel.id)button.setAttribute('aria-controls',panel.id);
  function perform(result){if(!result.ok){status.textContent='Reservation unchanged: '+result.reason;return}
    state=result.state; moving=null;const persisted=saveTours(storage,state);
    status.textContent=persisted?'Simulated reservation updated.':'Updated for this session only; browser storage unavailable.';refresh();lastMinute=-1;tick()}
  function refresh(){if(panel.hidden)return;const now=getMinute(),v=tourView(state,department,now);
    time.textContent=v.now;detail.textContent=v.department.guide+' — fictional guide · '+v.department.vehicle+' · '+v.department.duration+' minutes. Topics: '+v.department.topics.join(', ');
    civic.textContent=v.civicNotice?'Historical civic context (fictional replay; not current dispatch): '+v.civicNotice.fact:''; civic.hidden=!v.civicNotice; route.textContent=v.routeStatus;const prior=choices.value;choices.replaceChildren();
    for(const s of v.sessions.filter(x=>x.available)){const o=el('option',s.label);o.value=String(s.start);choices.append(o)}
    if([...choices.options].some(o=>o.value===prior))choices.value=prior;
    reserve.disabled=!choices.options.length;reserve.textContent=moving?'Confirm new departure':'Reserve simulated tour';stopMove.hidden=!moving;
    reminder.textContent=v.reminders.map(r=>'In-game reminder: '+r.guide+' — '+r.minutes+' simulated minutes until departure.').join(' ');
    bookings.replaceChildren(el('h3','Your reservations'));
    for(const b of v.bookings){const row=el('div');row.append(el('p',Municipal.catalog.find(d=>d.id===b.department).name+' — '+b.label));
      const cancel=action('Cancel '+b.label,()=>perform(Municipal.cancel(state,b.id,getMinute())));
      cancel.disabled=b.status!=='reserved';const reschedule=action('Reschedule '+b.label,()=>{moving=b.id;department=b.department;select.value=department;refresh();choices.focus()});
      reschedule.disabled=b.status!=='reserved'||now>=b.start;
      row.append(cancel,reschedule);bookings.append(row)}
  }
  let lastMinute=-1;
  function tick(){const now=getMinute();if(now===lastMinute)return;lastMinute=now;
    const v=tourView(state,department,now), msg=v.reminders.map(r=>'In-game reminder: '+r.guide+' — '+r.minutes+' simulated minutes until departure.').join(' ');
    if(reminderHost){if(reminderHost.textContent!==msg)reminderHost.textContent=msg;reminderHost.hidden=!msg||!panel.hidden;}
    if(!panel.hidden){time.textContent=v.now;const notice=v.civicNotice?'Historical civic context (fictional replay; not current dispatch): '+v.civicNotice.fact:'';if(civic.textContent!==notice)civic.textContent=notice;civic.hidden=!notice;reminder.textContent=msg;}
  }
  function show(on){panel.hidden=!on;button.setAttribute('aria-expanded',String(on));if(on){onOpen();refresh();select.focus()}else button.focus();lastMinute=-1;tick()}
  const toggle=()=>show(panel.hidden); const change=()=>{department=select.value;moving=null;refresh()};
  button.addEventListener('click',toggle);select.addEventListener('change',change);
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();show(false)}};panel.addEventListener('keydown',key);
  return {refresh,show,tick,hide(){if(!panel.hidden){panel.hidden=true;button.setAttribute('aria-expanded','false');lastMinute=-1;tick()}},destroy(){button.removeEventListener('click',toggle);select.removeEventListener('change',change);panel.removeEventListener('keydown',key);panel.replaceChildren();panel.hidden=true;button.setAttribute('aria-expanded','false')}};
}
