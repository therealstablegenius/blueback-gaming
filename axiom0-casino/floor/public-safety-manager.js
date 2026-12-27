import {SERVICES,eligibleUnit,staff,ageFor} from './kc-living-core.js';
import {MunicipalDocket} from './kc-municipal-justice.js';
const sessionKey=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
// Read-only public listening links. No scanner ingestion, scraping, audio proxy, or live incident geocoding.
// "reviewedAt" records a catalog-link review, not a data-as-of timestamp.
const radio=(service,label,id,note)=>Object.freeze({service,label,url:'https://status.broadcastify.com/listen/feed/'+id,kind:'EXTERNAL_AUDIO',sourceTag:null,sourceVintage:null,reviewedAt:null,access:'LINK_ONLY',license:'Commercial/programmatic use not authorized',note});
const CITY_DATA_TERMS='https://data.kcmo.org/terms';
const resource=(entry)=>{
 const cityDataset=entry.kind==='STATIC_GIS'||entry.kind==='HISTORICAL';
 return Object.freeze({...entry,access:'LINK_ONLY',license:cityDataset?'Open Data KC general terms reviewed; dataset-specific terms and vintage not verified':'Public resource link only; no data reuse authorized here',reviewedAt:'2026-12-26',sourceVintage:null,termsUrl:cityDataset?CITY_DATA_TERMS:null,termsReviewedAt:cityDataset?'2026-12-26':null});
};
export const PUBLIC_SAFETY_SOURCES=Object.freeze([
 resource({service:'POLICE',label:'KCPD official services',url:'https://www.kcpolice.org/',kind:'OFFICIAL_RESOURCE',sourceTag:null,note:'Police department services and public information.'}),
 resource({service:'FIRE',label:'KCFD official services',url:'https://www.kcmo.gov/city-hall/departments/fire',kind:'OFFICIAL_RESOURCE',sourceTag:null,note:'Fire prevention, department information and public resources.'}),
 resource({service:'EMS',label:'KCMO EMS Medical Director',url:'https://www.kcmo.gov/city-hall/departments/city-manager-s-office/emergency-medical-services-ems',kind:'OFFICIAL_RESOURCE',sourceTag:null,note:'Official clinical oversight, public education and EMS information; not a patient or dispatch feed.'}),
 radio('POLICE','Regional law enforcement radio','23630','Regional agencies; KCPD dispatch coverage and live status not verified.'),
 radio('FIRE','Kansas City Fire radio','36219','Shared KCFD fire/EMS audio; live status not verified.'),
 radio('EMS','Kansas City EMS / ambulance radio','36219','Same KCFD fire/EMS feed, not a vehicle-position API.'),
 resource({service:'FIRE',label:'KCFD station locations',url:'https://data.kcmo.org/Public-Safety/Fire-Stations/h3f8-cpr4',kind:'STATIC_GIS',sourceTag:'HISTORICAL',note:'Official GIS facilities, not live incidents. Dataset vintage not verified.'}),
 resource({service:'POLICE',label:'KCPD calls for service',url:'https://data.kcmo.org/dataset/911-Calls-For-Service/4cef-rqti',kind:'HISTORICAL',sourceTag:'HISTORICAL',note:'Monthly KCPD-dispatched records, not EMS demand or live calls. Dataset vintage not verified.'})
]);
const TYPES=Object.freeze({POLICE:'Community assistance exercise',FIRE:'Fire-service readiness exercise',EMS:'Medical-service readiness exercise'});
const STAGES=Object.freeze(['QUEUED','ASSIGNED_SIM','COMPLETE_SIM']);
export class PublicSafetyCallManager{
 constructor(clock=()=>480,{onAutoChange=()=>{}}={}){this.calls=[];this.sequence=0;this.clock=clock;this.session=sessionKey();this.auto=false;this.elapsed=0;this.cadence=0;this.onAutoChange=onAutoChange;}
 reserve(call,minute=this.clock()){const u=eligibleUnit(call.service,minute,new Set(this.calls.filter(c=>c!==call&&c.status!=='COMPLETE_SIM').map(c=>c.unit)));call.unit=u?.id||null;call.crew=u?[...u.crew]:[];return !!u;}
 refreshQueued(){
  const minute=this.clock(),queued=this.calls.filter(c=>c.status==='QUEUED');
  // Reservations are provisional until assignment. Rebuild FIFO for the
  // current fictional shift; keep already assigned units and their crews.
  for(const c of queued){c.unit=null;c.crew=[];}
  for(const c of queued)this.reserve(c,minute);
 }
 add(service){
  if(!Object.hasOwn(TYPES,service)||this.calls.length>=30)return null;
  const call={id:'SIM-'+String(++this.sequence).padStart(3,'0'),service,exerciseKey:this.session+':'+this.sequence,description:TYPES[service],source:'SIM',status:STAGES[0],asset:SERVICES[service].asset,age:0};
  this.calls.push(call);this.refreshQueued();return {...call,crew:[...call.crew]};
 }
 advance(){
  const active=this.calls.find(c=>c.status!==STAGES[2]);if(!active)return null;
  if(active.status==='QUEUED'){this.refreshQueued();if(!active.unit)return {...active,waiting:true,crew:[]};active.status='ASSIGNED_SIM';active.age=0;}
  else{active.status='COMPLETE_SIM';active.age=0;this.refreshQueued();}
  return {...active,crew:[...active.crew]};
 }
 activeVehicles(){return this.calls.filter(c=>c.status==='ASSIGNED_SIM').map(c=>({id:c.id,asset:c.asset,unit:c.unit,source:'SIM'}));}
 tick(dt){
  if(!this.auto||!Number.isFinite(dt)||dt<=0)return;
  this.cadence+=dt;
  for(const c of this.calls)c.age+=dt;
  const removed=this.calls.filter(c=>c.status==='COMPLETE_SIM'&&c.age>=8).map(c=>c.exerciseKey);
  if(removed.length)this.calls=this.calls.filter(c=>c.status!=='COMPLETE_SIM'||c.age<8);
  let created=null,advanced=null;
  if(this.cadence>=35){this.cadence=0;created=this.add(['EMS','POLICE','FIRE'][this.sequence%3]);}
  const active=this.calls.find(c=>c.status!=='COMPLETE_SIM');
  if(active&&active.age>=(active.status==='QUEUED'?3:25)){
   const previousUnit=active.unit;
   const next=this.advance();
   // An unchanged waiting call is not a new event; avoid per-frame UI work.
   if(next&&(!next.waiting||previousUnit!==next.unit))advanced=next;
  }
  if(created||advanced||removed.length)this.onAutoChange({created,advanced,removed});
 }
 reset(){this.session=sessionKey();this.calls=[];this.sequence=0;this.cadence=0;}
 snapshot(){return this.calls.map(c=>({...c,crew:[...c.crew]}));}
}
export function connectPublicSafetyPanel(dialog,launcher,{clock=()=>480,onOpen=()=>{},onClose=()=>{}}={}){
 const municipal=new MunicipalDocket({eligibleResident:id=>!staff.has(id)&&ageFor(id)>=21});
 const manager=new PublicSafetyCallManager(clock,{onAutoChange:syncAuto}),links=dialog.querySelector('[data-safety-sources]'),board=dialog.querySelector('[data-safety-queue]');
 for(const source of PUBLIC_SAFETY_SOURCES){
  const item=document.createElement('li'),a=document.createElement('a'),note=document.createElement('small');
  a.textContent=source.label;a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';note.textContent=source.note;
  item.append(a,note);
  if(source.termsUrl){const terms=document.createElement('a');terms.href=source.termsUrl;terms.target='_blank';terms.rel='noopener noreferrer';terms.textContent='Open Data KC terms (link only)';const meta=document.createElement('small');meta.textContent='General portal terms reviewed; dataset-specific terms and vintage not verified. No records imported. ';meta.append(terms);item.append(meta);}
  links.append(item);
 }
 const status=dialog.querySelector('[data-safety-status]'),read=dialog.querySelector('[data-safety-read]');
 let recent=null;
 const waitingForUnit=call=>call.status==='QUEUED'&&!call.unit;
 const callStatus=call=>call.id+' · '+call.status+(waitingForUnit(call)?' · waiting for on-duty unit':'')+' (simulation only)';
 function render(){
  const calls=manager.snapshot();
  // Reservations can change while the panel is closed, without a stage
  // transition. Keep the last call and voluntary speech current, but do
  // not overwrite a newer control instruction or municipal filing result.
  if(recent){
   const current=calls.find(c=>c.exerciseKey===recent.exerciseKey);
   if(current){
    if(status.textContent===callStatus(recent))status.textContent=callStatus(current);
    recent=current;
   }
  }
  board.replaceChildren();
  for(const c of calls){
   const row=document.createElement('li');row.textContent=c.id+' · '+c.service+' · '+c.description+' · '+c.status+' · '+c.asset+' · '+(c.unit||'waiting for on-duty unit')+' · crew '+(c.crew.join(', ')||'pending');if(c.service==='POLICE'&&c.status==='COMPLETE_SIM'){
    const filed=municipal.list(clock()).find(x=>x.referralKey===c.exerciseKey);
    const target=document.createElement('a');target.textContent='Open municipal courthouse';target.href='/courtroom?municipal='+encodeURIComponent(filed?.id||'');
    if(filed){row.append(' · ',target);}else{
      const submit=document.createElement('button');submit.type='button';submit.textContent='File fictional municipal referral';
      submit.addEventListener('click',()=>{const r=municipal.filePoliceReferral(c,clock());status.textContent=r.ok?r.case.id+' filed — existing courthouse, SIM only':r.reason;render();});row.append(' ',submit);
    }
   }board.append(row);
  }
  if(!board.children.length){const li=document.createElement('li');li.textContent='No simulated calls queued.';board.append(li);}
  read.disabled=!recent;
 }
 function report(call){recent=call;if(call){status.textContent=callStatus(call);}else status.textContent='No active simulated call.';render();}
 // The city clock pauses while the modal is open. Maintain current speech and
 // status during background SIM ticks, but rebuild the board only when visible.
 function syncAuto({created,advanced,removed}){
  const latest=advanced||created;
  if(latest){
   recent=latest;
   status.textContent=callStatus(latest);
  }else if(recent&&removed.includes(recent.exerciseKey)){
   recent=null;status.textContent='Completed simulated calls cleared.';
  }
  read.disabled=!recent;
  if(dialog.open)render();
 }
 // A closed panel does not receive manual-mode clock updates. Refresh only
 // provisional reservations when reopening; assigned crews remain unchanged.
 launcher.addEventListener('click',()=>{if(!dialog.open){onOpen();manager.refreshQueued();dialog.showModal();render();}});
 dialog.addEventListener('close',()=>onClose());
 for(const b of dialog.querySelectorAll('[data-safety-service]'))b.addEventListener('click',()=>{const call=manager.add(b.dataset.safetyService);if(call)report(call);else status.textContent='Simulation queue is full or invalid.';});
 dialog.querySelector('[data-safety-advance]').addEventListener('click',()=>report(manager.advance()));
 const auto=dialog.querySelector('[data-safety-auto]');if(auto)auto.title='Automatic fictional exercises advance while the city view is running. Use Advance SIM queue while this panel is open.';auto?.addEventListener('click',()=>{manager.auto=!manager.auto;auto.setAttribute('aria-pressed',String(manager.auto));auto.textContent='Auto SIM '+(manager.auto?'on':'off');if(manager.auto)status.textContent='Auto SIM on — close this panel to let the fictional city advance.';});
 dialog.querySelector('[data-safety-reset]').addEventListener('click',()=>{manager.reset();recent=null;status.textContent='Simulated queue cleared.';render();});
 read.addEventListener('click',()=>{
  if(!recent)return;
  if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance){status.textContent='Simulated radio speech not supported on this device.';return;}
  const line=new SpeechSynthesisUtterance('Simulation only. '+recent.service+'. '+recent.description+'. '+recent.status.replaceAll('_',' ')+'.'+(waitingForUnit(recent)?' Waiting for on-duty unit.':''));
  line.rate=.95;globalThis.speechSynthesis.speak(line);
 });
 render();return manager;
}

