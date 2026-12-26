import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PUBLIC_SAFETY_SOURCES,PublicSafetyCallManager} from './axiom0-casino/floor/public-safety-manager.js';
import {POPULATION,ageFor,occupation,staff,units,onDuty,onSafetyDuty,congregation,populationStats,churchEvent,PLACES,isOpen,PlayWallet} from './axiom0-casino/floor/kc-living-core.js';
test('police fire and EMS all have external listening sources, not live incident feeds',()=>{
 for(const service of ['POLICE','FIRE','EMS']){
  const row=PUBLIC_SAFETY_SOURCES.find(x=>x.service===service&&x.kind==='EXTERNAL_AUDIO');assert.ok(row);assert.match(row.url,/^https:\/\/status\.broadcastify\.com\/listen\/feed\//);
 }
 assert.ok(PUBLIC_SAFETY_SOURCES.every(x=>['EXTERNAL_AUDIO','HISTORICAL'].includes(x.kind)));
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
