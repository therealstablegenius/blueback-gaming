import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
// Browser ES modules live under an older CommonJS package. Use a disposable
// ESM boundary without changing production module format or dropping tests.
const moduleDir=await mkdtemp(join(tmpdir(),'blueback-kc-safety-'));
const names=['public-safety-manager','kc-living-core','kc-community-core','kc-municipal-justice','underground-store','underground-core','kc-souls','kc-mind','kc-grid','kc-society','kc-home'];
try {
 await writeFile(join(moduleDir,'package.json'),JSON.stringify({type:'module'}));
 for(const name of names)await copyFile(new URL('./axiom0-casino/floor/'+name+'.js',import.meta.url),join(moduleDir,name+'.js'));
} catch(err){await rm(moduleDir,{recursive:true,force:true});throw err;}
test.after(async()=>{await rm(moduleDir,{recursive:true,force:true});});
const floor=name=>import(pathToFileURL(join(moduleDir,name+'.js')).href);

const {PUBLIC_SAFETY_SOURCES,PublicSafetyCallManager,historicalContextLabel,sourceAccessLabel,connectPublicSafetyPanel}=await floor('public-safety-manager');
const {POPULATION,ageFor,occupation,staff,units,onDuty,onSafetyDuty,congregation,populationStats,churchEvent,PLACES,isOpen,PlayWallet}=await floor('kc-living-core');
test('police fire and EMS all have external listening sources, not live incident feeds',()=>{
 for(const service of ['POLICE','FIRE','EMS']){
  const row=PUBLIC_SAFETY_SOURCES.find(x=>x.service===service&&x.kind==='EXTERNAL_AUDIO');assert.ok(row);assert.match(row.url,/^https:\/\/status\.broadcastify\.com\/listen\/feed\//);
 }
 assert.ok(PUBLIC_SAFETY_SOURCES.every(x=>['EXTERNAL_AUDIO','HISTORICAL','STATIC_GIS','OFFICIAL_RESOURCE','HISTORICAL_CONTEXT'].includes(x.kind)));
});
test('shared external listening links are not independent or verified coverage',()=>{
 const links=PUBLIC_SAFETY_SOURCES.filter(s=>s.kind==='EXTERNAL_AUDIO');
 assert.equal(links.length,3);
 assert.equal(new Set(links.map(s=>s.listeningSourceId)).size,2);
 assert.equal(links.find(s=>s.service==='FIRE').listeningSourceId,links.find(s=>s.service==='EMS').listeningSourceId);
 assert.notEqual(links.find(s=>s.service==='POLICE').listeningSourceId,links.find(s=>s.service==='EMS').listeningSourceId);
 for(const s of links){
  assert.equal(s.listeningAuthorization,'UNVERIFIED');
  assert.equal(s.coverageStatus,'UNVERIFIED');assert.equal(s.coverageEstimate,null);
  assert.equal(s.liveFeedAuthorized,false);assert.equal(s.replayEligible,false);
  assert.match(sourceAccessLabel(s),/Listening authorization and coverage unverified/);
 }
});
test('Missouri EMS oversight and general data request guidance are information only',()=>{
 const oversight=PUBLIC_SAFETY_SOURCES.find(s=>s.sourceScope==='MO_EMS_STATEWIDE_OVERSIGHT');
 const guidance=PUBLIC_SAFETY_SOURCES.find(s=>s.sourceScope==='MO_GENERAL_PUBLIC_HEALTH_DATA_REQUEST_GUIDANCE');
 assert.ok(oversight);assert.ok(guidance);
 assert.equal(oversight.url,'https://health.mo.gov/providers/emergency-medical-services');
 assert.equal(guidance.url,'https://health.mo.gov/guidelines-requests/data-release-policies-procedures-guidelines/surveillance-data-release-policies-procedures-guidelines');
 for(const s of [oversight,guidance]){
  assert.equal(s.service,'EMS');assert.equal(s.kind,'OFFICIAL_RESOURCE');
  assert.equal(s.sourceTag,null);assert.equal(s.sourceVintage,null);assert.equal(s.reviewedAt,'2026-12-28');
  assert.equal(s.access,'LINK_ONLY');assert.equal(s.liveFeedAuthorized,false);assert.equal(s.replayEligible,false);
  assert.match(sourceAccessLabel(s),/Not a telemetry feed/);
 }
 assert.match(guidance.note,/does not establish availability or reuse permission/);
});
test('SIM calls progress deterministically, reject arbitrary service and do not expose GPS',()=>{
 const q=new PublicSafetyCallManager();assert.equal(q.add('LIVE'),null);
 for(const service of ['POLICE','FIRE','EMS']){const c=q.add(service);assert.equal(c.source,'SIM');assert.equal(c.status,'QUEUED');assert.ok(!Object.hasOwn(c,'lat')&&!Object.hasOwn(c,'address'));}
 assert.equal(q.advance().status,'ASSIGNED_SIM');assert.equal(q.advance().status,'COMPLETE_SIM');assert.equal(q.advance().service,'FIRE');
 q.reset();assert.deepEqual(q.snapshot(),[]);assert.equal(q.advance(),null);
});

test('every fictional resident has a stable occupation, including 408 safety staff',()=>{for(let i=0;i<POPULATION;i++){assert.ok(occupation(i)?.job);assert.deepEqual(occupation(i),occupation(i));}assert.equal(staff.size,408);assert.equal(units.length,216);const stats=populationStats(480);assert.equal(stats.working+stats.off,50000);assert.equal(Object.values(stats.counts).reduce((a,b)=>a+b,0),50000);for(const [id] of staff)assert.ok(ageFor(id)>=21&&ageFor(id)<=65);});
test('rotating crews provide day and night coverage; calls have appropriate assets and unique units',()=>{for(let m=0;m<1440*8;m+=60){for(const svc of ['EMS','POLICE','FIRE'])assert.ok(units.some(u=>u.service===svc&&onSafetyDuty(u.shift,m)));}const q=new PublicSafetyCallManager(()=>480);const a=q.add('EMS'),b=q.add('EMS');assert.equal(a.asset,'ambulance');assert.notEqual(a.unit,b.unit);assert.equal(a.crew.length,2);assert.ok(a.crew.every(id=>onDuty(id,480)));q.advance();assert.equal(q.activeVehicles().length,1);q.advance();assert.equal(q.activeVehicles().length,0);q.reset();assert.equal(q.snapshot().length,0);});
test('church capacity, shifts, and simulated purchases respect hours',()=>{assert.equal(churchEvent(6*1440+600),'Sunday service');assert.equal(churchEvent(1440+1140),'Tuesday Bible study');assert.equal(churchEvent(0),null);const attendance=congregation(6*1440+630,()=>100);assert.equal(attendance.length,399);assert.equal(new Set(attendance).size,399);assert.ok(attendance.every(id=>!onDuty(id,6*1440+630)));const wallet=new PlayWallet();assert.equal(wallet.buy('market',0,0),null);assert.ok(wallet.buy('market',0,600));assert.equal(wallet.balance,88);assert.equal(wallet.buy('bank',0,600),null);assert.equal(isOpen(PLACES.find(p=>p.id==='bank'),5*1440+750),false);});
test('opt-in auto exercises complete and clear',()=>{const q=new PublicSafetyCallManager(()=>480);q.auto=true;q.add('FIRE');q.tick(4);assert.equal(q.activeVehicles().length,1);q.tick(26);assert.equal(q.snapshot()[0].status,'COMPLETE_SIM');q.tick(9);assert.ok(q.snapshot().every(c=>c.status!=='COMPLETE_SIM'));});

const {STATIONS,stationRoster,buildDirectory,TEAMS,SportsMatch,HowardLeague}=await floor('kc-community-core');
test('all 50,000 residents have one searchable employer and occupation; every SIM responder has a station',()=>{const d=buildDirectory(480);assert.equal(d.residents.length,50000);assert.equal(d.employers.reduce((sum,e)=>sum+e.employeeIds.length,0),50000);assert.equal(d.jobs.reduce((sum,e)=>sum+e.count,0),50000);const ids=d.employers.flatMap(e=>e.employeeIds);assert.equal(new Set(ids).size,50000);assert.equal(STATIONS.length,8);for(const m of [480,1200,1920,2640]){const rosters=STATIONS.map(s=>stationRoster(s.id,m));assert.equal(rosters.reduce((sum,s)=>sum+s.personnel.length,0),408);assert.ok(rosters.every(s=>s.working.length>0&&s.working.every(p=>onDuty(p.id,m))));}});
test('Howard League uses 6 original teams, playable seeded challenges and separate one-on-one/team stats',()=>{assert.equal(TEAMS.length,6);const league=new HowardLeague();for(const sport of ['basketball','soccer'])for(const mode of ['solo','team']){const m=new SportsMatch({sport,mode,seed:25});for(let i=0;i<5;i++){const t=m.target();assert.ok(m.shoot(t.power,t.aim));}assert.equal(m.made,5);assert.equal(m.shoot(.5,.5),null);assert.ok(league.record(m));assert.equal(league.record(m),false);}assert.equal(league.solo('basketball').played,1);assert.equal(league.standings('basketball').find(t=>t.id==='team-5').played,1);const copy=new HowardLeague(league.snapshot());assert.deepEqual(copy.standings('soccer'),league.standings('soccer'));});

test('source catalog keeps official stations and monthly police records separate, with no authorized live claims',()=>{
 const police=PUBLIC_SAFETY_SOURCES.find(s=>s.kind==='HISTORICAL'),fire=PUBLIC_SAFETY_SOURCES.find(s=>s.kind==='STATIC_GIS');
 assert.equal(police.service,'POLICE');assert.equal(police.sourceVintage,'2026-12-07');assert.equal(police.updateFrequency,'MONTHLY');assert.match(police.note,/not EMS demand/);
 assert.equal(fire.service,'FIRE');assert.equal(fire.sourceVintage,'2026-11-02');assert.equal(fire.updateFrequency,'AS_NEEDED');assert.match(fire.note,/not live incidents/);
 for(const source of PUBLIC_SAFETY_SOURCES){
  assert.equal(source.access,'LINK_ONLY');assert.ok(source.license);assert.notEqual(source.sourceTag,'AUTHORIZED_LIVE');
  if(source.kind==='STATIC_GIS'||source.kind==='HISTORICAL'){
   assert.equal(source.sourceTag,'HISTORICAL');assert.equal(source.sourceVintageKind,'PUBLISHER_DATA_LAST_UPDATED');assert.equal(source.metadataEvidence,'INDEXED_PUBLIC_CATALOG');
   assert.equal(source.termsUrl,'https://data.kcmo.org/terms');assert.equal(source.termsReviewedAt,'2026-12-26');assert.match(source.license,/dataset-specific reuse not verified/);
  }else if(source.kind==='HISTORICAL_CONTEXT'){
   assert.equal(source.sourceTag,'HISTORICAL');assert.equal(source.replayEligible,false);
   assert.ok(['PUBLISHER_DOCUMENT','INDEXED_PUBLIC_KPI'].includes(source.metadataEvidence));assert.equal(source.updateFrequency,'FIXED_PUBLICATION');
   assert.match(source.license,/reuse not verified/);assert.ok(!source.termsUrl);assert.ok(!source.termsReviewedAt);
  }else{assert.equal(source.sourceVintage,null);assert.ok(!source.termsUrl);assert.ok(!source.termsReviewedAt);}
  assert.equal(source.reviewedAt,source.sourceScope==='MARC_REGIONAL_CALL_INTAKE_OVERVIEW'?'2026-12-29':source.kind==='EXTERNAL_AUDIO'?null:source.kind==='HISTORICAL_CONTEXT'?(source.sourceScope==='KCPD_CALL_CENTER_ANNUAL_CONTEXT'?'2026-12-28':'2026-12-27'):(source.sourceScope?.startsWith('MO_')||source.sourceScope==='USFA_NERIS_PUBLIC_OVERVIEW')?'2026-12-28':'2026-12-26');
 }
 for(const service of ['POLICE','FIRE','EMS'])assert.ok(PUBLIC_SAFETY_SOURCES.some(s=>s.kind==='OFFICIAL_RESOURCE'&&s.service===service));
 const ems=PUBLIC_SAFETY_SOURCES.find(s=>s.service==='EMS'&&s.kind==='OFFICIAL_RESOURCE'),fireAgency=PUBLIC_SAFETY_SOURCES.find(s=>s.service==='FIRE'&&s.kind==='OFFICIAL_RESOURCE');
 assert.notEqual(ems.url,fireAgency.url);assert.match(ems.url,/emergency-medical-services-ems$/);
});


test('publisher-declared police record window is not the catalog vintage or verified service coverage',()=>{
 const police=PUBLIC_SAFETY_SOURCES.find(s=>s.kind==='HISTORICAL'),fire=PUBLIC_SAFETY_SOURCES.find(s=>s.kind==='STATIC_GIS');
 assert.equal(police.sourceScope,'KCPD_DISPATCHED_POLICE_ONLY');
 assert.equal(fire.sourceScope,'KCFD_STATIC_STATION_FACILITIES');
 assert.equal(police.publisherDeclaredRecordStartMonth,'2024-06');
 assert.equal(police.latestRecordDate,null);
 assert.equal(police.sourceVintage,'2026-12-07');
 assert.equal(fire.publisherDeclaredRecordStartMonth,null);
 assert.equal(fire.latestRecordDate,null);
 for(const s of [police,fire]){
  assert.equal(s.coverageStatus,'UNVERIFIED');
  assert.equal(s.coverageEstimate,null);
  assert.equal(s.replayEligible,false);
  assert.match(sourceAccessLabel(s),/coverage not verified/);
 }
 assert.match(sourceAccessLabel(police),/Publisher describes records since June 2024/);
 assert.match(sourceAccessLabel(police),/latest record date and completeness not verified/);
 assert.match(sourceAccessLabel({...police,publisherDeclaredRecordStartMonth:'2025-02'}),/since February 2025/);
 for(const missing of [null,'2024-99','not-a-date'])assert.match(sourceAccessLabel({...police,publisherDeclaredRecordStartMonth:missing}),/Record start not verified/);
 assert.doesNotMatch(sourceAccessLabel(fire),/June 2024/);
 const privacy=PUBLIC_SAFETY_SOURCES.find(s=>s.sourceScope==='MO_AGGREGATE_PRIVACY_DEFINITIONS');
 assert.ok(privacy);assert.equal(privacy.kind,'OFFICIAL_RESOURCE');
 assert.equal(privacy.sourceTag,null);assert.equal(privacy.replayEligible,false);
 assert.equal(privacy.liveFeedAuthorized,false);
 assert.match(privacy.note,/not a KC EMS dataset/);
});

test('NERIS overview is an unqualified official link, not a local dataset or replay feed',()=>{
 const s=PUBLIC_SAFETY_SOURCES.find(x=>x.sourceScope==='USFA_NERIS_PUBLIC_OVERVIEW');
 assert.ok(s);assert.equal(s.service,'FIRE');assert.equal(s.kind,'OFFICIAL_RESOURCE');
 assert.equal(s.url,'https://www.usfa.fema.gov/neris/public/');
 assert.equal(s.sourceTag,null);assert.equal(s.sourceVintage,null);assert.equal(s.latestRecordDate,null);
 assert.equal(s.publisherDeclaredLagDays,60);assert.equal(s.qualificationStatus,'NOT_QUALIFIED');
 assert.equal(s.coverageStatus,'UNVERIFIED');assert.equal(s.coverageEstimate,null);
 assert.equal(s.access,'LINK_ONLY');assert.equal(s.replayEligible,false);assert.equal(s.liveFeedAuthorized,false);
 assert.match(s.license,/no data reuse authorized here/);
 assert.match(s.note,/not a verified local record date/);
 assert.match(s.note,/governing reuse terms unverified/);
 assert.match(s.note,/no EMS-only or replay input/);
 assert.match(sourceAccessLabel(s),/Not a telemetry feed/);
});


test('regional MARC call-taking is cross-service information, not EMS demand or a dispatchable service',()=>{
 const s=PUBLIC_SAFETY_SOURCES.find(x=>x.sourceScope==='MARC_REGIONAL_CALL_INTAKE_OVERVIEW');
 assert.ok(s);assert.equal(s.service,'CROSS_SERVICE');assert.equal(s.kind,'OFFICIAL_RESOURCE');
 assert.equal(s.url,'https://www.marc.org/safety-security/public-safety-communications/911-statistics-and-maintenance');
 assert.equal(s.reviewedAt,'2026-12-29');assert.equal(s.reportingPeriod,null);assert.equal(s.latestRecordDate,null);
 assert.equal(s.sourceVintage,null);assert.equal(s.sourceTag,null);assert.equal(s.qualificationStatus,'NOT_QUALIFIED');
 assert.equal(s.coverageStatus,'UNVERIFIED');assert.equal(s.coverageEstimate,null);
 assert.equal(s.access,'LINK_ONLY');assert.equal(s.liveFeedAuthorized,false);assert.equal(s.replayEligible,false);
 assert.match(s.license,/no data reuse authorized here/);
 assert.match(s.note,/911 and non-emergency incoming call volumes/);
 assert.match(s.note,/Call intake is not dispatched incidents, EMS-only demand, field response time or service coverage/);
 assert.match(s.note,/Local reporting period and reuse terms unverified; no records or figures imported/);
 assert.match(sourceAccessLabel(s),/Not a telemetry feed/);
 const q=new PublicSafetyCallManager();assert.equal(q.add(s.service),null);assert.deepEqual(q.snapshot(),[]);
});

test('all catalog entries are link-only, with explicit non-ingestion and visible access labels',()=>{
 const previous=globalThis.document;
 class Element extends EventTarget {
  constructor(){super();this.children=[];this.textContent='';}
  append(...children){this.children.push(...children);}
  replaceChildren(){this.children=[];}
 }
 const parts=Object.fromEntries(['sources','queue','status','read','advance','auto','reset'].map(k=>[k,new Element()]));
 const dialog=new Element(),launcher=new Element();
 dialog.querySelector=sel=>parts[sel.match(/^\[data-safety-(.+)\]$/)?.[1]]??null;
 dialog.querySelectorAll=()=>[];
 globalThis.document={createElement:()=>new Element()};
 try{
  const manager=connectPublicSafetyPanel(dialog,launcher);
  assert.deepEqual(manager.snapshot(),[]);
  assert.equal(parts.sources.children.length,PUBLIC_SAFETY_SOURCES.length);
  for(const [i,source] of PUBLIC_SAFETY_SOURCES.entries()){
   assert.equal(source.access,'LINK_ONLY');assert.equal(source.liveFeedAuthorized,false);
   assert.equal(source.replayEligible,false);
   const [link,note,access]=parts.sources.children[i].children;
   assert.equal(link.textContent,source.label);assert.equal(link.href,source.url);
   assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');
   assert.equal(note.textContent,source.note);assert.equal(access.textContent,sourceAccessLabel(source));
   if(source.kind==='EXTERNAL_AUDIO'){
    assert.equal(source.availability,'UNVERIFIED');
    assert.match(access.textContent,/Availability unverified/);
    assert.match(access.textContent,/Commercial\/programmatic access not authorized/);
    assert.equal(parts.sources.children[i].children.length,3);
   }else if(source.kind==='OFFICIAL_RESOURCE')assert.match(access.textContent,/Not a telemetry feed/);
   else assert.match(access.textContent,/HISTORICAL/);
  }
  assert.match(sourceAccessLabel({kind:'UNREVIEWED'}),/not authorized/);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('historical municipal publications are dated link-only context, not EMS replay or live inputs',()=>{
 const context=PUBLIC_SAFETY_SOURCES.filter(s=>s.kind==='HISTORICAL_CONTEXT');
 assert.equal(context.length,4);
 const [report,resolution,budget,policeReport]=context;
 assert.equal(report.service,'FIRE');assert.equal(report.sourceScope,'MIXED_RESCUE_EMS_ANNUAL');
 assert.equal(report.sourceVintage,'2021');assert.equal(report.sourceVintageKind,'REPORT_YEAR');
 assert.match(report.note,/not an EMS-only wave/);
 assert.equal(resolution.service,'EMS');assert.equal(resolution.sourceScope,'ANNUAL_MEDICAL_CALL_CONTEXT');
 assert.equal(resolution.sourceVintage,'2022-05-12');assert.equal(resolution.sourceVintageKind,'DOCUMENT_ADOPTION_DATE');
 assert.match(resolution.note,/without a defined observation year/);
 assert.match(historicalContextLabel(report),/Report year: 2021/);
 assert.match(historicalContextLabel(resolution),/Document adoption date: 2022-05-12/);
 assert.equal(budget.service,'EMS');assert.equal(budget.sourceScope,'AMBULANCE_BILLABLE_TRANSPORT_KPI');
 assert.equal(budget.sourceVintage,'2022');assert.equal(budget.sourceVintageKind,'FISCAL_ACTUAL_YEAR');
 assert.equal(budget.metadataEvidence,'INDEXED_PUBLIC_KPI');
 assert.equal(budget.publicationPeriod,'FY 2023–24');assert.equal(budget.publisherTableUpdated,'2023-03-08');
 assert.match(budget.note,/actual billable ambulance transports from FY 2023 adopted and FY 2024 submitted/);
 assert.match(budget.note,/Not EMS-only dispatched calls/);
 assert.match(historicalContextLabel(budget),/Fiscal year of reported actuals: 2022/);
 assert.notEqual(budget.sourceVintage,budget.publisherTableUpdated);
 assert.ok(!Object.hasOwn(budget,'count'));
 assert.equal(policeReport.service,'POLICE');assert.equal(policeReport.sourceScope,'KCPD_CALL_CENTER_ANNUAL_CONTEXT');
 assert.equal(policeReport.sourceVintage,'2023');assert.equal(policeReport.sourceVintageKind,'REPORT_YEAR');
 assert.equal(policeReport.reviewedAt,'2026-12-28');assert.equal(policeReport.metadataEvidence,'PUBLISHER_DOCUMENT');
 assert.equal(policeReport.coverageStatus,'UNVERIFIED');assert.equal(policeReport.coverageEstimate,null);
 assert.match(policeReport.note,/distinguishing police calls for service from ambulance and fire intake categories/);
 assert.match(policeReport.note,/Not verified KCFD-dispatched incidents, unique patient counts, EMS demand or replay input/);
 assert.match(historicalContextLabel(policeReport),/Report year: 2023/);
 assert.ok(!Object.hasOwn(policeReport,'count'));
 assert.match(historicalContextLabel({...budget,sourceVintageKind:'UNKNOWN'}),/Reference period \(not verified\)/);
 for(const s of context){assert.equal(s.replayEligible,false);assert.match(historicalContextLabel(s),/Not a current record date or replay input/);assert.equal(s.access,'LINK_ONLY');assert.equal(s.termsUrl,null);}
 assert.equal(historicalContextLabel(PUBLIC_SAFETY_SOURCES.find(s=>s.kind==='STATIC_GIS')),null);
});

const {MunicipalDocket,municipalDocket,municipalCustody,isMunicipalHeld}=await floor('kc-municipal-justice');
const {admitMunicipalCase,cells}=await floor('underground-store');
const {soul,whereNow}=await floor('kc-souls');
const {CitizenWorld}=await floor('kc-mind');
function completedPolice(q){q.add('POLICE');q.advance();return q.advance();}
test('fictional municipal referral uses the current call manager, rejects live/EMS/uncompleted and duplicate referrals',()=>{
 let data;const d=new MunicipalDocket({load:()=>data,save:s=>data=s,eligibleResident:id=>!staff.has(id)}),q=new PublicSafetyCallManager(()=>480);
 const queued=q.add('POLICE');assert.equal(d.filePoliceReferral(queued,480).ok,false);q.advance();const call=q.advance();
 assert.equal(d.filePoliceReferral({...call,source:'AUTHORIZED_LIVE'},480).ok,false);
 assert.equal(d.filePoliceReferral({...call,service:'EMS'},480).ok,false);
 const r=d.filePoliceReferral(call,480);assert.ok(r.ok);assert.equal(r.case.source,'SIM');assert.equal(r.case.status,'FILED_SIM');assert.equal(d.filePoliceReferral(call,480).ok,false);
 assert.equal(d.admit(r.case.id,{minute:480,hasCell:true}).ok,false);assert.equal(d.adjudicate(r.case.id).ok,false);
 q.reset();const next=completedPolice(q);assert.notEqual(call.exerciseKey,next.exerciseKey);assert.ok(d.filePoliceReferral(next,480).ok);
});
test('court findings require direct evidence, bar conflicted jurors, and preserve capacity and term limits',()=>{
 let data;const d=new MunicipalDocket({load:()=>data,save:s=>data=s}),q=new PublicSafetyCallManager(()=>480);
 const referrals=Array.from({length:3},()=>d.filePoliceReferral(completedPolice(q),480).case);
 const c=referrals[0];assert.ok(d.begin(c.id).ok);const result=d.adjudicate(c.id,{struck:true,minute:480,conflicts:[(c.npcId+7919)%50000]});assert.equal(result.case.verdict,'GUILTY_SIM');assert.ok(result.case.panel.every(id=>!result.case.recusals.includes(id)));
 assert.equal(d.admit(c.id,{minute:480,hasCell:false}).ok,false);assert.ok(d.admit(c.id,{minute:480,hasCell:true}).ok);
 assert.equal(d.admit(c.id,{minute:480,hasCell:true}).ok,false);assert.equal(d.parole(c.id,{minute:500}).ok,false);assert.ok(d.parole(c.id,{minute:1920}).ok);assert.equal(municipalCustody(1920,d).length,0);
 const term=referrals[1];d.begin(term.id);d.adjudicate(term.id,{minute:480});d.admit(term.id,{minute:480,hasCell:true});assert.equal(d.list(480+4*1440).find(x=>x.id===term.id).status,'RELEASED_SIM');
 const rumor=referrals[2];d.begin(rumor.id);assert.equal(d.adjudicate(rumor.id).case.verdict,'NOT_GUILTY_SIM');assert.equal(d.admit(rumor.id,{minute:480,hasCell:true}).ok,false);
});
test('existing jail cells, NPC work and release use the same municipal docket',()=>{
 const previous=globalThis.localStorage,entries=new Map();globalThis.localStorage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};
 try{
 const q=new PublicSafetyCallManager(()=>480);const d=new MunicipalDocket({eligibleResident:id=>!staff.has(id)&&ageFor(id)>=21});
 const c=d.filePoliceReferral(completedPolice(q),480).case;assert.ok(c);assert.equal(cells().jail.some(p=>p?.municipalCaseId===c.id),false);
 d.begin(c.id);d.adjudicate(c.id,{minute:480});assert.ok(admitMunicipalCase(c.id).ok);
 const held=cells().jail.find(p=>p?.municipalCaseId===c.id);assert.ok(held);assert.equal(held.name,soul(c.npcId).name);assert.equal(held.residentId,c.npcId);
 assert.equal(cells().prison.some(p=>p?.municipalCaseId===c.id),false);assert.ok(isMunicipalHeld(c.npcId,480));assert.equal(whereNow(soul(c.npcId),8,1),'in simulated custody');
 const directory=buildDirectory(480);assert.equal(directory.residents[c.npcId].onDuty,false);assert.equal(directory.residents[c.npcId].inCustody,true);
 const world=new CitizenWorld(()=>null,()=>{},480);world.minds[c.npcId] ||=world.newMind(c.npcId);assert.equal(world.plan(c.npcId).mode,'none');
 localStorage.setItem('kc-world-v1',JSON.stringify({minute:480+2*1440}));assert.equal(cells().jail.some(p=>p?.municipalCaseId===c.id),false);assert.equal(municipalDocket.list().find(x=>x.id===c.id).status,'RELEASED_SIM');
 assert.equal(isMunicipalHeld(c.npcId,480+2*1440),false);
 }finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});

test('Auto SIM refreshes an open panel only when the fictional queue changes, and clears expired speech',()=>{
 const previous=globalThis.document;
 function node(dataset={}){
  return {dataset,children:[],textContent:'',disabled:false,handlers:new Map(),attributes:new Map(),renders:0,
   addEventListener(name,fn){this.handlers.set(name,fn);},
   click(){this.handlers.get('click')?.();},
   append(...items){this.children.push(...items);},
   replaceChildren(...items){this.children=items;this.renders++;},
   setAttribute(k,v){this.attributes.set(k,v);}
  };
 }
 const fields=Object.fromEntries(['sources','queue','status','read','advance','auto','reset'].map(k=>[k,node()]));
 const dialog=node(),launcher=node(),services=['POLICE','FIRE','EMS'].map(safetyService=>node({safetyService}));
 dialog.open=false;dialog.showModal=()=>{dialog.open=true;};
 dialog.querySelector=sel=>fields[sel.slice('[data-safety-'.length,-1)];
 dialog.querySelectorAll=()=>services;
 const lines=()=>fields.queue.children.map(c=>c.textContent).join(' ');
 globalThis.document={createElement:()=>node()};
 try{
  const q=connectPublicSafetyPanel(dialog,launcher,{clock:()=>480});
  launcher.click();assert.equal(dialog.open,true);
  services[2].click();fields.advance.click();fields.advance.click();
  assert.match(lines(),/COMPLETE_SIM/);assert.equal(fields.read.disabled,false);
  fields.auto.click();q.tick(8);
  assert.match(lines(),/No simulated calls queued/);assert.equal(fields.read.disabled,true);assert.match(fields.status.textContent,/No active simulated call/);
  const afterExpiry=fields.queue.renders;
  q.tick(1);assert.equal(fields.queue.renders,afterExpiry);
  q.tick(26);assert.match(lines(),/QUEUED/);assert.match(fields.status.textContent,/QUEUED.*simulation only/);
  const afterQueued=fields.queue.renders;
  q.tick(1);assert.equal(fields.queue.renders,afterQueued);
  q.tick(3);assert.match(lines(),/ASSIGNED_SIM/);assert.match(fields.status.textContent,/ASSIGNED_SIM/);assert.equal(q.activeVehicles().length,1);
  dialog.open=false;const closedRenders=fields.queue.renders;
  q.tick(26);assert.equal(fields.queue.renders,closedRenders);
  launcher.click();assert.match(lines(),/COMPLETE_SIM/);assert.match(fields.status.textContent,/COMPLETE_SIM/);
  fields.reset.click();assert.match(lines(),/No simulated calls queued/);assert.equal(fields.read.disabled,true);
  // Clear preserves the user's auto opt-in but resets its cadence.
  assert.equal(fields.auto.attributes.get('aria-pressed'),'true');
  q.tick(1);assert.equal(q.snapshot().length,0);
  fields.auto.click();q.tick(100);assert.equal(q.snapshot().length,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
