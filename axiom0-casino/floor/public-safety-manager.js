import {SERVICES,eligibleUnit,onSafetyDuty,units,staff,ageFor} from './kc-living-core.js';
import {MunicipalDocket} from './kc-municipal-justice.js';
const sessionKey=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
// Read-only public listening links. No scanner ingestion, scraping, audio proxy, or live incident geocoding.
// "reviewedAt" records a catalog-link review, not a data-as-of timestamp.
// A catalog link is never an ingestion authorization or replay input.
const linkOnly=Object.freeze({access:'LINK_ONLY',replayEligible:false,liveFeedAuthorized:false});
const radio=(service,label,id,note)=>Object.freeze({...linkOnly,service,label,url:'https://status.broadcastify.com/listen/feed/'+id,kind:'EXTERNAL_AUDIO',listeningSourceId:'broadcastify-listening-'+id,sourceTag:null,sourceVintage:null,reviewedAt:null,availability:'UNVERIFIED',listeningAuthorization:'UNVERIFIED',coverageStatus:'UNVERIFIED',coverageEstimate:null,license:'Commercial/programmatic use not authorized',note});
const CITY_DATA_TERMS='https://data.kcmo.org/terms';
const resource=(entry)=>{
 const cityDataset=entry.kind==='STATIC_GIS'||entry.kind==='HISTORICAL';
 // A publisher's description of temporal scope is not a verified observation window.
 // A static facility catalog or historical police dataset cannot measure service coverage.
 const coverage=cityDataset?{publisherDeclaredRecordStartMonth:entry.publisherDeclaredRecordStartMonth??null,latestRecordDate:null,coverageStatus:'UNVERIFIED',coverageEstimate:null}:{};
 return Object.freeze({...entry,...coverage,...linkOnly,license:cityDataset?'Open Data KC general terms reviewed; dataset-specific reuse not verified':'Public resource link only; no data reuse authorized here',reviewedAt:entry.reviewedAt??'2026-12-26',sourceVintage:entry.sourceVintage??null,sourceVintageKind:entry.sourceVintage?'PUBLISHER_DATA_LAST_UPDATED':null,metadataEvidence:entry.sourceVintage?'INDEXED_PUBLIC_CATALOG':null,termsUrl:cityDataset?CITY_DATA_TERMS:null,termsReviewedAt:cityDataset?'2026-12-26':null});
};
// Published reports are historical context, not Open Data KC datasets or
// approved aggregate call waves. A report year is not a latest-record date.
const historicalContext=entry=>Object.freeze({
 ...entry,...linkOnly,kind:'HISTORICAL_CONTEXT',sourceTag:'HISTORICAL',
 license:'Public document link only; reuse not verified',reviewedAt:entry.reviewedAt??'2026-12-27',
 metadataEvidence:entry.metadataEvidence??'PUBLISHER_DOCUMENT',updateFrequency:'FIXED_PUBLICATION',
 termsUrl:null,termsReviewedAt:null
});
export function historicalContextLabel(source){
 if(source.kind!=='HISTORICAL_CONTEXT')return null;
 const dateLabels={REPORT_YEAR:'Report year',DOCUMENT_ADOPTION_DATE:'Document adoption date',FISCAL_ACTUAL_YEAR:'Fiscal year of reported actuals'};
 const dateLabel=dateLabels[source.sourceVintageKind]??'Reference period (not verified)';
 return 'HISTORICAL context · '+dateLabel+': '+source.sourceVintage+' · Not a current record date or replay input. Reuse not verified; no records imported.';
}
export const PUBLIC_SAFETY_SOURCES=Object.freeze([
 resource({service:'CROSS_SERVICE',label:'MARC regional 911 call-taking statistics',url:'https://www.marc.org/safety-security/public-safety-communications/911-statistics-and-maintenance',kind:'OFFICIAL_RESOURCE',sourceTag:null,sourceScope:'MARC_REGIONAL_CALL_INTAKE_OVERVIEW',reviewedAt:'2026-12-29',reportingPeriod:null,latestRecordDate:null,coverageStatus:'UNVERIFIED',coverageEstimate:null,qualificationStatus:'NOT_QUALIFIED',note:'Regional 911 and non-emergency incoming call volumes, answer/ring time and queue time information. Call intake is not dispatched incidents, EMS-only demand, field response time or service coverage. Local reporting period and reuse terms unverified; no records or figures imported.'}),
 resource({service:'POLICE',label:'KCPD official services',url:'https://www.kcpolice.org/',kind:'OFFICIAL_RESOURCE',sourceTag:null,note:'Police department services and public information.'}),
 resource({service:'FIRE',label:'KCFD official services',url:'https://www.kcmo.gov/city-hall/departments/fire',kind:'OFFICIAL_RESOURCE',sourceTag:null,note:'Fire prevention, department information and public resources.'}),
 resource({service:'FIRE',label:'USFA NERIS Public — fire and EMS reporting overview',url:'https://www.usfa.fema.gov/neris/public/',kind:'OFFICIAL_RESOURCE',sourceTag:null,sourceScope:'USFA_NERIS_PUBLIC_OVERVIEW',reviewedAt:'2026-12-28',publisherDeclaredLagDays:60,latestRecordDate:null,coverageStatus:'UNVERIFIED',coverageEstimate:null,qualificationStatus:'NOT_QUALIFIED',note:'Federal reporting information only. Incident Basics has a publisher-declared 60-day lag, not a verified local record date. KC reporting identity, coverage and governing reuse terms unverified; no incident data imported, no EMS-only or replay input.'}),
 resource({service:'EMS',label:'KCMO EMS Medical Director',url:'https://www.kcmo.gov/city-hall/departments/city-manager-s-office/emergency-medical-services-ems',kind:'OFFICIAL_RESOURCE',sourceTag:null,note:'Official clinical oversight, public education and EMS information; not a patient or dispatch feed.'}),
 resource({service:'EMS',label:'Missouri Bureau of EMS',url:'https://health.mo.gov/providers/emergency-medical-services',kind:'OFFICIAL_RESOURCE',sourceTag:null,sourceScope:'MO_EMS_STATEWIDE_OVERSIGHT',reviewedAt:'2026-12-28',note:'Statewide EMS standards and oversight information, distinct from KC demand, coverage and dispatch data.'}),
 resource({service:'EMS',label:'Missouri public health data release guidance',url:'https://health.mo.gov/guidelines-requests/data-release-policies-procedures-guidelines/surveillance-data-release-policies-procedures-guidelines',kind:'OFFICIAL_RESOURCE',sourceTag:null,sourceScope:'MO_GENERAL_PUBLIC_HEALTH_DATA_REQUEST_GUIDANCE',reviewedAt:'2026-12-28',note:'General state data request procedure, not an EMS dataset or request submission. It does not establish availability or reuse permission for KC EMS aggregates.'}),
 resource({service:'EMS',label:'Missouri aggregate data and privacy definitions',url:'https://health.mo.gov/guidelines-requests/data-release-policies-procedures-guidelines/data-definitions',kind:'OFFICIAL_RESOURCE',sourceTag:null,sourceScope:'MO_AGGREGATE_PRIVACY_DEFINITIONS',reviewedAt:'2026-12-28',note:'Official general definitions of aggregate data and small-cell suppression; not a KC EMS dataset or authorization to import health records.'}),
 radio('POLICE','Regional law enforcement radio','23630','Regional agencies; KCPD dispatch coverage and live status not verified.'),
 radio('FIRE','Kansas City Fire radio','36219','Shared KCFD fire/EMS audio; live status not verified.'),
 radio('EMS','Kansas City EMS / ambulance radio','36219','Same KCFD fire/EMS feed, not a vehicle-position API.'),
 resource({service:'FIRE',label:'KCFD station locations',url:'https://data.kcmo.org/Public-Safety/Fire-Stations/h3f8-cpr4',kind:'STATIC_GIS',sourceTag:'HISTORICAL',sourceVintage:'2026-11-02',sourceScope:'KCFD_STATIC_STATION_FACILITIES',updateFrequency:'AS_NEEDED',note:'Official static GIS facilities, not live incidents.'}),
 resource({service:'POLICE',label:'KCPD calls for service',url:'https://data.kcmo.org/dataset/911-Calls-For-Service/4cef-rqti',kind:'HISTORICAL',sourceTag:'HISTORICAL',sourceVintage:'2026-12-07',sourceScope:'KCPD_DISPATCHED_POLICE_ONLY',publisherDeclaredRecordStartMonth:'2024-06',updateFrequency:'MONTHLY',note:'Monthly KCPD-dispatched records, not EMS demand or live calls.'}),
 historicalContext({service:'FIRE',label:'KCFD 2021 annual report',url:'https://cdn.mediavalet.com/usil/kansascity/7OYrQRKKX0O2ixH5qbgcRQ/hLSbvusYoEWelzs-0u7gMA/Original/KCFD%20annual%20report%202021.pdf#page=18',sourceVintage:'2021',sourceVintageKind:'REPORT_YEAR',sourceScope:'MIXED_RESCUE_EMS_ANNUAL',note:'Official historical annual service statistics. The Rescue & EMS category combines rescue and medical calls; not an EMS-only wave, incident feed or current coverage measure.'}),
 historicalContext({service:'EMS',label:'Council Resolution 220405 — EMS Week',url:'https://clerk.kcmo.gov/LegislationDetail.aspx?GUID=04FB9C96-5A4D-425D-9072-83D13B058453&ID=5650100&Options=&Search=',sourceVintage:'2022-05-12',sourceVintageKind:'DOCUMENT_ADOPTION_DATE',sourceScope:'ANNUAL_MEDICAL_CALL_CONTEXT',note:'Historical city council statement about annual medical call volume, without a defined observation year or hourly/cell counts. Not a measured replay series or live service feed.'}),
 historicalContext({service:'EMS',label:'KCFD Technical Services Bureau — budget performance context',url:'https://stories.opengov.com/kansascitymo/published/d8ySkOYI4',sourceVintage:'2022',sourceVintageKind:'FISCAL_ACTUAL_YEAR',sourceScope:'AMBULANCE_BILLABLE_TRANSPORT_KPI',metadataEvidence:'INDEXED_PUBLIC_KPI',publicationPeriod:'FY 2023–24',publisherTableUpdated:'2023-03-08',note:'City budget performance reference: indexed KPI distinguishes FY 2022 actual billable ambulance transports from FY 2023 adopted and FY 2024 submitted figures. Not EMS-only dispatched calls, measured response coverage or an approved replay input; data values not imported.'}),
 historicalContext({service:'POLICE',label:'KCPD 2023 annual report — call-center statistics',url:'https://kcpolice.org/media/5846/2023-annual-report.pdf#page=35',sourceVintage:'2023',sourceVintageKind:'REPORT_YEAR',sourceScope:'KCPD_CALL_CENTER_ANNUAL_CONTEXT',reviewedAt:'2026-12-28',coverageStatus:'UNVERIFIED',coverageEstimate:null,note:'Historical call-center context: KCPD reports answering calls for Kansas City and Claycomo, distinguishing police calls for service from ambulance and fire intake categories. Not verified KCFD-dispatched incidents, unique patient counts, EMS demand or replay input; no values imported.'})
]);
// Render the source category and actual permission status independently of the label.
// This is a description of the catalog, not a network health probe.
export function sourceAccessLabel(source){
 switch(source.kind){
  case 'EXTERNAL_AUDIO': return 'External listening link only · Availability unverified · Listening authorization and coverage unverified · Commercial/programmatic access not authorized.';
  case 'OFFICIAL_RESOURCE': return 'Official information link only · Not a telemetry feed.';
  case 'STATIC_GIS': return 'HISTORICAL reference · Static facilities · Service coverage not verified · Link only, no records imported.';
  case 'HISTORICAL': {
   const start=source.publisherDeclaredRecordStartMonth;
   const hasStart=typeof start==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(start);
   const scope=hasStart?'Publisher describes records since '+new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(start+'-01T00:00:00Z'))+'; ':'Record start not verified; ';
   return 'HISTORICAL reference · Police-dispatched records · '+scope+'latest record date and completeness not verified · Service coverage not verified · Link only, no records imported.';
  }
  case 'HISTORICAL_CONTEXT': return historicalContextLabel(source);
  default:return 'Source not authorized for ingestion or replay.';
 }
}
const TYPES=Object.freeze({POLICE:'Community assistance exercise',FIRE:'Fire-service readiness exercise',EMS:'Medical-service readiness exercise'});
const STAGES=Object.freeze(['QUEUED','ASSIGNED_SIM','COMPLETE_SIM']);
export class PublicSafetyCallManager{
 constructor(clock=()=>480,onAutoChange=()=>{}){this.calls=[];this.sequence=0;this.clock=clock;this.session=sessionKey();this.auto=false;this.elapsed=0;this.cadence=0;this.onAutoChange=onAutoChange;}
 reserve(call){const u=eligibleUnit(call.service,this.clock(),new Set(this.calls.filter(c=>c!==call&&c.status!=='COMPLETE_SIM').map(c=>c.unit)));call.unit=u?.id||null;call.crew=u?[...u.crew]:[];return !!u;}
 add(service){
  if(!Object.hasOwn(TYPES,service)||this.calls.length>=30)return null;
  const call={id:'SIM-'+String(++this.sequence).padStart(3,'0'),service,exerciseKey:this.session+':'+this.sequence,description:TYPES[service],source:'SIM',status:STAGES[0],asset:SERVICES[service].asset,age:0};
  this.reserve(call);this.calls.push(call);return {...call,crew:[...call.crew]};
 }
 advance(){
  const active=this.calls.find(c=>c.status!==STAGES[2]);if(!active)return null;
  if(active.status==='QUEUED'){const u=units.find(u=>u.id===active.unit);if((!u||!onSafetyDuty(u.shift,this.clock()))&&!this.reserve(active))return {...active,waiting:true,crew:[]};active.status='ASSIGNED_SIM';active.age=0;}
  else{active.status='COMPLETE_SIM';active.age=0;}
  return {...active,crew:[...active.crew]};
 }
 activeVehicles(){return this.calls.filter(c=>c.status==='ASSIGNED_SIM').map(c=>({id:c.id,asset:c.asset,unit:c.unit,source:'SIM'}));}
 tick(dt){
  if(!this.auto||!Number.isFinite(dt)||dt<=0)return;
  this.cadence+=dt;for(const c of this.calls)c.age+=dt;
  const previousLength=this.calls.length;
  this.calls=this.calls.filter(c=>c.status!=='COMPLETE_SIM'||c.age<8);
  const removed=this.calls.length!==previousLength;
  let latest=null;
  if(this.cadence>=35){this.cadence=0;latest=this.add(['EMS','POLICE','FIRE'][this.sequence%3]);}
  const active=this.calls.find(c=>c.status!=='COMPLETE_SIM');
  if(active&&active.age>=(active.status==='QUEUED'?3:25)){
   const oldStatus=active.status,oldUnit=active.unit;
   const next=this.advance();
   if(next&&(active.status!==oldStatus||active.unit!==oldUnit))latest=next;
  }
  // Notify only on visible queue changes, never on idle frames or repeated waiting.
  if(latest||removed)this.onAutoChange(latest);
 }
 reset(){this.session=sessionKey();this.calls=[];this.sequence=0;this.cadence=0;}
 snapshot(){return this.calls.map(c=>({...c,crew:[...c.crew]}));}
}
export function connectPublicSafetyPanel(dialog,launcher,{clock=()=>480,onOpen=()=>{},onClose=()=>{}}={}){
 const municipal=new MunicipalDocket({eligibleResident:id=>!staff.has(id)&&ageFor(id)>=21});
 const manager=new PublicSafetyCallManager(clock,onAutoChange),links=dialog.querySelector('[data-safety-sources]'),board=dialog.querySelector('[data-safety-queue]');
 for(const source of PUBLIC_SAFETY_SOURCES){
  const item=document.createElement('li'),a=document.createElement('a'),note=document.createElement('small');
  a.textContent=source.label;a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';note.textContent=source.note;
  const access=document.createElement('small');access.textContent=sourceAccessLabel(source);
  item.append(a,note,access);
  if(source.termsUrl){
   const terms=document.createElement('a');terms.href=source.termsUrl;terms.target='_blank';terms.rel='noopener noreferrer';terms.textContent='Open Data KC terms (link only)';
   const meta=document.createElement('small');meta.textContent='Publisher-reported data update (indexed catalog): '+(source.sourceVintage??'unverified')+'; not the latest record date. Update cadence: '+(source.updateFrequency==='MONTHLY'?'monthly':'as needed')+'. Dataset-specific reuse not verified. No records imported. ';
   meta.append(terms);item.append(meta);
  }
  links.append(item);
 }
 const status=dialog.querySelector('[data-safety-status]'),read=dialog.querySelector('[data-safety-read]');
 let recent=null;
 function render(){
  board.replaceChildren();
  for(const c of manager.snapshot()){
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
 function report(call,renderBoard=true){recent=call;if(call){status.textContent=call.id+' · '+call.status+' (simulation only)';}else status.textContent='No active simulated call.';if(renderBoard)render();}
 // Keep the opt-in automatic queue and read-aloud state current without rebuilding
 // the DOM every animation frame. A closed dialog refreshes when reopened.
 function onAutoChange(call){
  if(call)report(call,dialog.open);
  else if(recent&&!manager.calls.some(c=>c.exerciseKey===recent.exerciseKey))report(null,dialog.open);
  else if(dialog.open)render();
 }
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

