import {SERVICES,eligibleUnit,onSafetyDuty,units} from './kc-living-core.js';
// Read-only public listening links. No scanner ingestion, scraping, audio proxy, or live incident geocoding.
export const PUBLIC_SAFETY_SOURCES=Object.freeze([
 {service:'POLICE',label:'Regional law enforcement radio',url:'https://status.broadcastify.com/listen/feed/23630',kind:'EXTERNAL_AUDIO',note:'Regional agencies; KCPD dispatch coverage not verified.'},
 {service:'FIRE',label:'Kansas City Fire radio',url:'https://status.broadcastify.com/listen/feed/36219',kind:'EXTERNAL_AUDIO',note:'Shared KCFD fire/EMS audio; source may be offline.'},
 {service:'EMS',label:'Kansas City EMS / ambulance radio',url:'https://status.broadcastify.com/listen/feed/36219',kind:'EXTERNAL_AUDIO',note:'Same KCFD fire/EMS feed, not a vehicle-position API.'},
 {service:'FIRE',label:'KCFD station locations',url:'https://data.kcmo.org/Public-Safety/Fire-Stations/h3f8-cpr4',kind:'HISTORICAL',note:'Official GIS facilities, not live incidents.'},
 {service:'POLICE',label:'KCPD calls for service',url:'https://data.kcmo.org/dataset/911-Calls-For-Service/4cef-rqti',kind:'HISTORICAL',note:'Monthly KCPD-dispatched records, not EMS demand or live calls.'}
]);
const TYPES=Object.freeze({POLICE:'Community assistance exercise',FIRE:'Fire-service readiness exercise',EMS:'Medical-service readiness exercise'});
const STAGES=Object.freeze(['QUEUED','ASSIGNED_SIM','COMPLETE_SIM']);
export class PublicSafetyCallManager{
 constructor(clock=()=>480){this.calls=[];this.sequence=0;this.clock=clock;this.auto=false;this.elapsed=0;this.cadence=0;}
 reserve(call){const u=eligibleUnit(call.service,this.clock(),new Set(this.calls.filter(c=>c!==call&&c.status!=='COMPLETE_SIM').map(c=>c.unit)));call.unit=u?.id||null;call.crew=u?[...u.crew]:[];return !!u;}
 add(service){
  if(!Object.hasOwn(TYPES,service)||this.calls.length>=30)return null;
  const call={id:'SIM-'+String(++this.sequence).padStart(3,'0'),service,description:TYPES[service],source:'SIM',status:STAGES[0],asset:SERVICES[service].asset,age:0};
  this.reserve(call);this.calls.push(call);return {...call,crew:[...call.crew]};
 }
 advance(){
  const active=this.calls.find(c=>c.status!==STAGES[2]);if(!active)return null;
  if(active.status==='QUEUED'){const u=units.find(u=>u.id===active.unit);if((!u||!onSafetyDuty(u.shift,this.clock()))&&!this.reserve(active))return {...active,waiting:true,crew:[]};active.status='ASSIGNED_SIM';active.age=0;}
  else{active.status='COMPLETE_SIM';active.age=0;}
  return {...active,crew:[...active.crew]};
 }
 activeVehicles(){return this.calls.filter(c=>c.status==='ASSIGNED_SIM').map(c=>({id:c.id,asset:c.asset,unit:c.unit,source:'SIM'}));}
 tick(dt){if(!this.auto||!Number.isFinite(dt)||dt<=0)return;this.cadence+=dt;for(const c of this.calls)c.age+=dt;this.calls=this.calls.filter(c=>c.status!=='COMPLETE_SIM'||c.age<8);if(this.cadence>=35){this.cadence=0;this.add(['EMS','POLICE','FIRE'][this.sequence%3]);}const active=this.calls.find(c=>c.status!=='COMPLETE_SIM');if(active&&active.age>=(active.status==='QUEUED'?3:25))this.advance();}
 reset(){this.calls=[];this.sequence=0;this.cadence=0;}
 snapshot(){return this.calls.map(c=>({...c,crew:[...c.crew]}));}
}
export function connectPublicSafetyPanel(dialog,launcher,{clock=()=>480,onOpen=()=>{},onClose=()=>{}}={}){
 const manager=new PublicSafetyCallManager(clock),links=dialog.querySelector('[data-safety-sources]'),board=dialog.querySelector('[data-safety-queue]');
 for(const source of PUBLIC_SAFETY_SOURCES){
  const item=document.createElement('li'),a=document.createElement('a'),note=document.createElement('small');
  a.textContent=source.label;a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';note.textContent=source.note;
  item.append(a,note);links.append(item);
 }
 const status=dialog.querySelector('[data-safety-status]'),read=dialog.querySelector('[data-safety-read]');
 let recent=null;
 function render(){
  board.replaceChildren();
  for(const c of manager.snapshot()){
   const row=document.createElement('li');row.textContent=c.id+' · '+c.service+' · '+c.description+' · '+c.status+' · '+c.asset+' · '+(c.unit||'waiting for on-duty unit')+' · crew '+(c.crew.join(', ')||'pending');board.append(row);
  }
  if(!board.children.length){const li=document.createElement('li');li.textContent='No simulated calls queued.';board.append(li);}
  read.disabled=!recent;
 }
 function report(call){recent=call;if(call){status.textContent=call.id+' · '+call.status+' (simulation only)';}else status.textContent='No active simulated call.';render();}
 launcher.addEventListener('click',()=>{if(!dialog.open){onOpen();dialog.showModal();render();}});
 dialog.addEventListener('close',()=>onClose());
 for(const b of dialog.querySelectorAll('[data-safety-service]'))b.addEventListener('click',()=>{const call=manager.add(b.dataset.safetyService);if(call)report(call);else status.textContent='Simulation queue is full or invalid.';});
 dialog.querySelector('[data-safety-advance]').addEventListener('click',()=>report(manager.advance()));
 const auto=dialog.querySelector('[data-safety-auto]');auto?.addEventListener('click',()=>{manager.auto=!manager.auto;auto.setAttribute('aria-pressed',String(manager.auto));auto.textContent='Auto SIM '+(manager.auto?'on':'off');});
 dialog.querySelector('[data-safety-reset]').addEventListener('click',()=>{manager.reset();recent=null;status.textContent='Simulated queue cleared.';render();});
 read.addEventListener('click',()=>{
  if(!recent)return;
  if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance){status.textContent='Simulated radio speech not supported on this device.';return;}
  const line=new SpeechSynthesisUtterance('Simulation only. '+recent.service+'. '+recent.description+'. '+recent.status.replaceAll('_',' ')+'.');
  line.rate=.95;globalThis.speechSynthesis.speak(line);
 });
 render();return manager;
}
