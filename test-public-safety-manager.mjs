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

const {PUBLIC_SAFETY_SOURCES,PublicSafetyCallManager,connectPublicSafetyPanel}=await floor('public-safety-manager');
const {POPULATION,ageFor,occupation,staff,units,onDuty,onSafetyDuty,congregation,populationStats,churchEvent,PLACES,isOpen,PlayWallet}=await floor('kc-living-core');
test('police fire and EMS all have external listening sources, not live incident feeds',()=>{
 for(const service of ['POLICE','FIRE','EMS']){
  const row=PUBLIC_SAFETY_SOURCES.find(x=>x.service===service&&x.kind==='EXTERNAL_AUDIO');assert.ok(row);assert.match(row.url,/^https:\/\/status\.broadcastify\.com\/listen\/feed\//);
 }
 assert.ok(PUBLIC_SAFETY_SOURCES.every(x=>['EXTERNAL_AUDIO','HISTORICAL','STATIC_GIS','OFFICIAL_RESOURCE'].includes(x.kind)));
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

test('source catalog keeps official stations and monthly police records separate, with no authorized live claims',()=>{const police=PUBLIC_SAFETY_SOURCES.find(s=>s.kind==='HISTORICAL');const fire=PUBLIC_SAFETY_SOURCES.find(s=>s.kind==='STATIC_GIS');assert.equal(police.service,'POLICE');assert.equal(fire.service,'FIRE');assert.ok(PUBLIC_SAFETY_SOURCES.every(s=>s.access==='LINK_ONLY'&&s.sourceVintage===null&&s.sourceTag!=='AUTHORIZED_LIVE'));for(const service of ['POLICE','FIRE','EMS'])assert.ok(PUBLIC_SAFETY_SOURCES.some(s=>s.kind==='OFFICIAL_RESOURCE'&&s.service===service));});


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
