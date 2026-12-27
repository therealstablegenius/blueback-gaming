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

test('auto SIM publishes changes only for created, advanced or cleared calls',()=>{
 const events=[],q=new PublicSafetyCallManager(()=>480,{onAutoChange:e=>events.push(e)});
 q.add('EMS');q.tick(4);assert.equal(events.length,0);
 q.auto=true;q.tick(1);assert.equal(events.length,0);
 q.tick(3);assert.equal(events.length,1);assert.equal(events[0].advanced.status,'ASSIGNED_SIM');
 q.tick(25);assert.equal(events.length,2);assert.equal(events[1].advanced.status,'COMPLETE_SIM');
 const oldKey=events[1].advanced.exerciseKey;
 q.tick(9);assert.equal(events.length,3);assert.deepEqual(events[2].removed,[oldKey]);assert.equal(events[2].created.source,'SIM');
 q.tick(.01);assert.equal(events.length,3);
 const waiting=new PublicSafetyCallManager(()=>480,{onAutoChange:e=>events.push(e)});
 waiting.reserve=c=>{c.unit=null;c.crew=[];return false;};waiting.auto=true;waiting.add('FIRE');
 waiting.tick(4);waiting.tick(1);assert.equal(events.length,3,'no repeated notifications for unchanged waiting calls');
});

test('public safety panel reopens with current auto status, queue and simulated speech',()=>{
 // Minimal offline DOM fixture. No external URL is opened or audio fetched.
 class Element {
  constructor(){this.children=[];this.listeners={};this.dataset={};this.textContent='';this.open=false;this.rebuilds=0;}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;this.rebuilds++;}
  addEventListener(type,fn){this.listeners[type]=fn;}
  click(){this.listeners.click?.();}
  setAttribute(){}
  showModal(){this.open=true;}
 }
 const selectors=new Map(), dialog=new Element(),launcher=new Element();
 for(const s of ['sources','queue','status','read','advance','auto','reset'])selectors.set('[data-safety-'+s+']',new Element());
 const ems=new Element();ems.dataset.safetyService='EMS';
 dialog.querySelector=s=>selectors.get(s);dialog.querySelectorAll=()=>[ems];
 const originalDoc=globalThis.document,originalSynth=globalThis.speechSynthesis,originalUtterance=globalThis.SpeechSynthesisUtterance;
 const spoken=[];globalThis.document={createElement:()=>new Element()};
 globalThis.speechSynthesis={speak:line=>spoken.push(line.text)};
 globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 try{
  let minute=480;
  const manager=connectPublicSafetyPanel(dialog,launcher,{clock:()=>minute}),board=selectors.get('[data-safety-queue]'),status=selectors.get('[data-safety-status]'),read=selectors.get('[data-safety-read]');
  launcher.click();ems.click();assert.match(status.textContent,/QUEUED/);selectors.get('[data-safety-auto]').click();assert.match(status.textContent,/close this panel/);
  dialog.open=false;const initialRebuilds=board.rebuilds;
  manager.tick(4);assert.equal(board.rebuilds,initialRebuilds);assert.match(status.textContent,/ASSIGNED_SIM/);assert.equal(spoken.length,0);
  launcher.click();assert.match(board.children[0].textContent,/ASSIGNED_SIM/);read.click();assert.match(spoken[0],/ASSIGNED SIM/);
  dialog.open=false;manager.tick(25);assert.match(status.textContent,/COMPLETE_SIM/);
  launcher.click();assert.match(board.children[0].textContent,/COMPLETE_SIM/);read.click();assert.match(spoken[1],/COMPLETE SIM/);
  dialog.open=false;manager.tick(9);
  launcher.click();assert.ok(board.children.every(row=>!row.textContent.includes('COMPLETE_SIM')));assert.match(status.textContent,/QUEUED/);
  read.click();assert.match(spoken[2],/QUEUED/);assert.equal(spoken.length,3);
  selectors.get('[data-safety-reset]').click();assert.equal(read.disabled,true);read.click();assert.equal(spoken.length,3);
  // A clearance without an automatic replacement must invalidate old speech.
  ems.click();selectors.get('[data-safety-advance]').click();selectors.get('[data-safety-advance]').click();
  dialog.open=false;manager.tick(8);launcher.click();
  assert.match(status.textContent,/Completed simulated calls cleared/);
  assert.match(board.children[0].textContent,/No simulated calls queued/);assert.equal(read.disabled,true);
  read.click();assert.equal(spoken.length,3);
  // Manual mode: the city clock advances while the dialog is closed.
  selectors.get('[data-safety-auto]').click();assert.equal(manager.auto,false);
  ems.click();ems.click();ems.click();selectors.get('[data-safety-advance]').click();
  const [assigned,...queued]=manager.snapshot();
  assert.equal(assigned.status,'ASSIGNED_SIM');
  assert.ok(queued.every(c=>c.status==='QUEUED'&&c.crew.every(id=>onDuty(id,minute))));
  dialog.open=false;minute=1080;
  launcher.click();
  const [stillAssigned,...updated]=manager.snapshot();
  assert.deepEqual(stillAssigned,assigned,'in-progress exercise retains its original unit and crew');
  assert.equal(updated.length,2);
  assert.ok(updated.every((c,i)=>c.status==='QUEUED'&&c.id===queued[i].id&&c.unit!==queued[i].unit&&c.crew.length===2&&c.crew.every(id=>onDuty(id,minute))));
  assert.equal(new Set(manager.snapshot().map(c=>c.unit)).size,3);
  assert.ok(updated.every((c,i)=>board.children[i+1].textContent.includes(c.unit)&&board.children[i+1].textContent.includes(c.crew.join(', '))));
  assert.equal(spoken.length,3,'reopening must not auto-play speech');
  // Manual queue and readback must agree about unit availability after
  // a provisional reservation is refreshed. No actual service is contacted.
  selectors.get('[data-safety-reset]').click();
  const originalReserve=manager.reserve.bind(manager);
  let available=false;
  manager.reserve=(call,m)=>{if(available)return originalReserve(call,m);call.unit=null;call.crew=[];return false;};
  ems.click();
  assert.match(board.children[0].textContent,/waiting for on-duty unit/);
  assert.match(status.textContent,/QUEUED · waiting for on-duty unit/);
  read.click();assert.match(spoken.at(-1),/waiting for on-duty unit/i);
  selectors.get('[data-safety-advance]').click();
  assert.equal(manager.snapshot()[0].status,'QUEUED');
  assert.match(status.textContent,/QUEUED · waiting for on-duty unit/);
  dialog.open=false;available=true;launcher.click();
  assert.equal(manager.snapshot()[0].status,'QUEUED');
  assert.ok(manager.snapshot()[0].unit);
  assert.doesNotMatch(board.children[0].textContent,/waiting for on-duty unit/);
  assert.doesNotMatch(status.textContent,/waiting for on-duty unit/);
  assert.equal(spoken.length,4,'no spontaneous speech after reservation changes');
  read.click();assert.doesNotMatch(spoken.at(-1),/waiting for on-duty unit/i);
  dialog.open=false;available=false;launcher.click();
  assert.match(status.textContent,/QUEUED · waiting for on-duty unit/);
  assert.match(board.children[0].textContent,/waiting for on-duty unit/);
  available=true;selectors.get('[data-safety-advance]').click();
  assert.match(status.textContent,/ASSIGNED_SIM/);
  assert.equal(manager.activeVehicles().length,1);
  // Reopening must not replace a newer explicit Auto SIM instruction.
  selectors.get('[data-safety-auto]').click();
  dialog.open=false;launcher.click();
  assert.match(status.textContent,/close this panel/);
  assert.match(board.children[0].textContent,/ASSIGNED_SIM/);

 }finally{
  for(const [key,value] of [['document',originalDoc],['speechSynthesis',originalSynth],['SpeechSynthesisUtterance',originalUtterance]]){
   if(value===undefined)delete globalThis[key];else globalThis[key]=value;
  }
 }
});

test('shift turnover keeps FIFO fictional reservations from blocking older queued calls',()=>{
 let minute=480;const q=new PublicSafetyCallManager(()=>minute);
 const older=Array.from({length:12},()=>q.add('EMS'));
 assert.equal(new Set(older.map(c=>c.unit)).size,12);
 minute=1080;
 for(let i=0;i<12;i++)assert.ok(q.add('EMS'));
 const police=q.add('POLICE');
 const first=q.advance();
 assert.equal(first.id,older[0].id);
 assert.equal(first.status,'ASSIGNED_SIM');
 assert.ok(first.crew.every(id=>onDuty(id,minute)));
 const assigned=q.snapshot().filter(c=>c.status!=='COMPLETE_SIM'&&c.unit);
 assert.equal(new Set(assigned.map(c=>c.unit)).size,assigned.length);
 assert.ok(assigned.every(c=>c.source==='SIM'&&c.crew.every(id=>onDuty(id,minute))));
 assert.equal(q.advance().status,'COMPLETE_SIM');
 assert.equal(q.advance().id,older[1].id);
 // Finish every queued call, including a different service behind the old shift.
 for(let i=0;i<49&&q.snapshot().some(c=>c.status!=='COMPLETE_SIM');i++){
  const next=q.advance();assert.ok(next&&!next.waiting);
 }
 assert.equal(q.snapshot().find(c=>c.id===police.id).status,'COMPLETE_SIM');
});

test('an already assigned fictional unit completes unchanged across a shift boundary',()=>{
 let minute=480;const q=new PublicSafetyCallManager(()=>minute);
 q.add('EMS');q.add('EMS');
 const old=q.advance();
 minute=1080;
 const pending=q.add('FIRE');
 assert.deepEqual(q.activeVehicles(),[{id:old.id,asset:old.asset,unit:old.unit,source:'SIM'}]);
 assert.equal(q.snapshot()[0].unit,old.unit);
 assert.ok(q.snapshot()[0].crew.every(id=>!onDuty(id,minute)));
 assert.ok(pending.crew.every(id=>onDuty(id,minute)));
 const completed=q.advance();assert.equal(completed.unit,old.unit);
 const next=q.advance();assert.ok(next.unit!==old.unit);
 assert.ok(next.crew.every(id=>onDuty(id,minute)));
});
