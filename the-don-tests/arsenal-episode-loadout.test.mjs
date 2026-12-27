import test from 'node:test';
import assert from 'node:assert/strict';
import {createLoadoutSession,readLoadout,writeLoadout,STORE_KEY,UTILITY,defaultUtility} from '../public/the-don/arsenal.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun} from '../public/the-don/game-core.js';

function store(initial=null){
 let raw=initial===null?null:JSON.stringify(initial),writes=0,readDenied=false,writeDenied=false;
 return {getItem(key){assert.equal(key,STORE_KEY);if(readDenied)throw Error('denied');return raw;},
  setItem(key,value){assert.equal(key,STORE_KEY);if(writeDenied)throw Error('quota');raw=value;writes++;},
  get record(){return JSON.parse(raw)},get writes(){return writes},
  replace(value){raw=value},denyRead(value){readDenied=value},denyWrite(value){writeDenied=value}};
}

test('legacy role defaults remain unpinned, and reading any of the nine briefings writes nothing',()=>{
 const disk=store({don:'whisper',ally:'lifeline',future:{epoch:1}}),locker=createLoadoutSession(disk);
 for(const role of ['don','ally'])for(const episode of EPISODES){
  assert.equal(locker.hasOverride(role,episode.id),false);
  assert.equal(locker.selection(role,episode.id),disk.record[role]);
 }
 assert.equal(disk.writes,0);
 assert.ok(locker.equip('don','glyph'));
 assert.deepEqual(disk.record,{don:'glyph',ally:'lifeline',future:{epoch:1}});
});

test('all 342 utility / episode / role combinations can pin, launch a fresh slot and unpin without altering role defaults',()=>{
 for(const role of ['don','ally'])for(const ep of EPISODES)for(const item of UTILITY){
  const disk=store(),locker=createLoadoutSession(disk),other=role==='don'?'ally':'don';
  assert.ok(locker.equipEpisode(role,ep.id,item.id));
  assert.equal(locker.selection(role,ep.id),item.id);
  assert.equal(locker.selection(role),defaultUtility(role));
  for(const otherEp of EPISODES){
   assert.equal(locker.selection(other,otherEp.id),defaultUtility(other));
   if(otherEp!==ep)assert.equal(locker.selection(role,otherEp.id),defaultUtility(role));
  }
  const run=createRun(ep,role,'runner',locker.selection(role,ep.id));
  assert.equal(run.inventory.id,item.id);assert.equal(run.inventory.charges,item.charges);
  const reopened=createLoadoutSession(disk);
  assert.ok(reopened.hasOverride(role,ep.id));
  assert.equal(reopened.selection(role,ep.id),item.id);
  assert.ok(reopened.clearEpisode(role,ep.id));
  assert.equal(reopened.selection(role,ep.id),defaultUtility(role));
  assert.equal(reopened.hasOverride(role,ep.id),false);
  assert.equal(disk.writes,2);
 }
});

test('separate tabs refresh on explicit edit; pinned and other-episode/role changes remain independent',()=>{
 const disk=store({don:'harbor',ally:'mender',future:true}),a=createLoadoutSession(disk),b=createLoadoutSession(disk);
 assert.ok(a.equipEpisode('don',1,'float'));
 assert.ok(b.equipEpisode('don',4,'caretaker'));
 assert.ok(b.equipEpisode('ally',1,'iris'));
 assert.equal(a.selection('ally',1),'mender','no implicit cross-tab change before refresh');
 assert.ok(a.equip('ally','glyph'));
 assert.equal(a.selection('ally',1),'iris');
 assert.equal(a.selection('ally',2),'glyph');
 assert.ok(a.clearEpisode('don',1));
 assert.deepEqual(disk.record.episodeOverrides,{don:{4:'caretaker'},ally:{1:'iris'}});
 assert.equal(disk.record.future,true);
 assert.ok(writeLoadout(disk,{don:'whisper',ally:'mender'}));
 assert.deepEqual(disk.record.episodeOverrides,{don:{4:'caretaker'},ally:{1:'iris'}});
 assert.deepEqual(readLoadout(disk),{don:'whisper',ally:'mender'});
});

test('denied reads and writes preserve pending scoped edits/deletions and merge them with latest healthy data',()=>{
 const disk=store({don:'whisper',ally:'mender',episodeOverrides:{don:{1:'float'},ally:{2:'iris'}}});
 const a=createLoadoutSession(disk);disk.denyWrite(true);
 assert.equal(a.clearEpisode('don',1),false);assert.equal(a.hasOverride('don',1),false);
 assert.equal(a.equipEpisode('ally',3,'caretaker'),false);
 assert.equal(a.saved(),false);assert.equal(disk.writes,0);
 disk.replace(JSON.stringify({don:'echo',ally:'mender',episodeOverrides:{don:{1:'float',4:'mender'},ally:{2:'glyph'}}}));
 disk.denyWrite(false);disk.denyRead(true);
 assert.equal(a.equipEpisode('don',9,'supply'),false);assert.equal(disk.writes,0);
 assert.equal(a.selection('don',9),'supply');
 disk.denyRead(false);
 assert.ok(a.equip('ally','lifeline'));
 assert.equal(a.saved(),true);
 assert.deepEqual(disk.record,{don:'echo',ally:'lifeline',episodeOverrides:{don:{4:'mender',9:'supply'},ally:{2:'glyph',3:'caretaker'}}});
 assert.equal(a.selection('don',1),'echo');
});

test('invalid chapter, unknown role or nonutility never creates a pin; malformed records are not replaced',()=>{
 const disk=store({don:'iris',ally:'glyph',episodeOverrides:[]}),a=createLoadoutSession(disk);
 assert.equal(a.selection('don',1),'iris');assert.equal(a.saved(),false);
 for(const bad of [0,10,-1,1.2,'1',null,NaN])assert.equal(a.equipEpisode('don',bad,'float'),false);
 assert.equal(a.equipEpisode('stranger',1,'float'),false);
 assert.equal(a.equipEpisode('don',1,'cairn'),false);
 assert.equal(a.equipEpisode('don',1,'float'),false);assert.equal(disk.writes,0);
 assert.equal(a.selection('don',1),'float','held only in session');
 assert.deepEqual(disk.record.episodeOverrides,[]);
 disk.replace(JSON.stringify({don:'iris',ally:'glyph',episodeOverrides:{don:{2:'not-a-utility'}}}));
 assert.ok(a.equipEpisode('ally',9,'caretaker'));
 assert.equal(a.selection('don',2),'iris');
 assert.equal(a.selection('don',1),'float');
 assert.equal(a.selection('ally',9),'caretaker');
});
