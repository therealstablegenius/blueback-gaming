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
 constructor(){this.calls=[];this.sequence=0;}
 add(service){
  if(!Object.hasOwn(TYPES,service)||this.calls.length>=30)return null;
  const call={id:'SIM-'+String(++this.sequence).padStart(3,'0'),service,description:TYPES[service],source:'SIM',status:STAGES[0]};
  this.calls.push(call);return {...call};
 }
 advance(){
  const active=this.calls.find(c=>c.status!==STAGES[2]);if(!active)return null;
  active.status=STAGES[STAGES.indexOf(active.status)+1];return {...active};
 }
 reset(){this.calls=[];this.sequence=0;}
 snapshot(){return this.calls.map(c=>({...c}));}
 // No API for real incident records, coordinates, private details or dispatch actions.
}
export function connectPublicSafetyPanel(dialog,launcher,{onOpen=()=>{},onClose=()=>{}}={}){
 const manager=new PublicSafetyCallManager(),links=dialog.querySelector('[data-safety-sources]'),board=dialog.querySelector('[data-safety-queue]');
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
   const row=document.createElement('li');row.textContent=c.id+' · '+c.service+' · '+c.description+' · '+c.status;board.append(row);
  }
  if(!board.children.length){const li=document.createElement('li');li.textContent='No simulated calls queued.';board.append(li);}
  read.disabled=!recent;
 }
 function report(call){recent=call;if(call){status.textContent=call.id+' · '+call.status+' (simulation only)';}else status.textContent='No active simulated call.';render();}
 launcher.addEventListener('click',()=>{if(!dialog.open){onOpen();dialog.showModal();}});
 dialog.addEventListener('close',()=>onClose());
 for(const b of dialog.querySelectorAll('[data-safety-service]'))b.addEventListener('click',()=>{const call=manager.add(b.dataset.safetyService);if(call)report(call);else status.textContent='Simulation queue is full or invalid.';});
 dialog.querySelector('[data-safety-advance]').addEventListener('click',()=>report(manager.advance()));
 dialog.querySelector('[data-safety-reset]').addEventListener('click',()=>{manager.reset();recent=null;status.textContent='Simulated queue cleared.';render();});
 read.addEventListener('click',()=>{
  if(!recent)return;
  if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance){status.textContent='Simulated radio speech not supported on this device.';return;}
  const line=new SpeechSynthesisUtterance('Simulation only. '+recent.service+'. '+recent.description+'. '+recent.status.replaceAll('_',' ')+'.');
  line.rate=.95;globalThis.speechSynthesis.speak(line);
 });
 render();return manager;
}
