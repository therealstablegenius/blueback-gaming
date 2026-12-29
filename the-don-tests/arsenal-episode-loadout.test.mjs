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

test('all 360 utility / episode / role combinations can pin, launch a fresh slot and unpin without altering role defaults',()=>{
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

test('pin, unpin and other-role equip preserve unrecognized stored defaults until explicitly replaced',()=>{
 for(const role of ['don','ally'])for(const opaque of ['future-utility-v2',null,{id:'future-utility',version:2}]){
  const other=role==='don'?'ally':'don';
  const disk=store({[role]:opaque,[other]:defaultUtility(other),future:{version:2}});
  const locker=createLoadoutSession(disk);
  assert.equal(locker.selection(role),defaultUtility(role));
  assert.ok(locker.equipEpisode(role,2,'float'));
  assert.equal(locker.selection(role,2),'float');
  assert.deepEqual(disk.record[role],opaque);
  assert.ok(locker.clearEpisode(role,2));
  assert.equal(locker.selection(role,2),defaultUtility(role));
  assert.deepEqual(disk.record[role],opaque);
  assert.ok(locker.equip(other,'iris'));
  assert.deepEqual(disk.record[role],opaque);
  assert.equal(disk.record[other],'iris');
  assert.deepEqual(disk.record.future,{version:2});
  const reopened=createLoadoutSession(disk);
  assert.equal(reopened.selection(role),defaultUtility(role));
  assert.ok(reopened.equip(role,'glyph'));
  assert.equal(disk.record[role],'glyph');
  assert.equal(disk.record[other],'iris');
 }
});

test('pending explicit edit after denied write changes only that role and scoped pins on recovery',()=>{
 const disk=store({don:'harbor',ally:'future-ally-v2',episodeOverrides:{ally:{8:'future-pin-v2'}}});
 const locker=createLoadoutSession(disk);
 disk.denyWrite(true);
 assert.equal(locker.equip('don','iris'),false);
 assert.equal(locker.selection('don'),'iris');
 assert.equal(locker.saved(),false);
 disk.replace(JSON.stringify({don:'echo',ally:{id:'future-ally-v3'},episodeOverrides:{ally:{8:'future-pin-v3'}},future:true}));
 disk.denyWrite(false);
 assert.ok(locker.equipEpisode('don',1,'supply'));
 assert.deepEqual(disk.record,{don:'iris',ally:{id:'future-ally-v3'},episodeOverrides:{ally:{8:'future-pin-v3'},don:{1:'supply'}},future:true});
 assert.equal(locker.selection('ally'),defaultUtility('ally'));
 assert.ok(locker.saved());
});

test('explicit retry persists pending edits and deletions without selecting a different utility',()=>{
 const disk=store({don:'whisper',ally:'mender',episodeOverrides:{don:{2:'float'},ally:{8:'iris'}}});
 const locker=createLoadoutSession(disk);
 assert.equal(locker.hasPending(),false);
 assert.equal(locker.retrySave(),false);assert.equal(disk.writes,0);
 disk.denyWrite(true);
 assert.equal(locker.equip('don','glyph'),false);
 assert.equal(locker.clearEpisode('don',2),false);
 assert.equal(locker.equipEpisode('ally',4,'caretaker'),false);
 assert.equal(locker.hasPending(),true);assert.equal(locker.saved(),false);
 assert.equal(locker.retrySave(),false);assert.equal(disk.writes,0);
 assert.equal(locker.selection('don',2),'glyph');
 assert.equal(locker.selection('ally',4),'caretaker');
 disk.replace(JSON.stringify({don:'whisper',ally:'future-ally-v2',episodeOverrides:{don:{2:'float',9:'supply'},ally:{8:'future-pin-v2'}},future:{version:2}}));
 disk.denyWrite(false);disk.denyRead(true);
 assert.equal(locker.retrySave(),false);assert.equal(disk.writes,0);
 assert.equal(locker.hasPending(),true);
 disk.denyRead(false);
 assert.equal(locker.retrySave(),true);
 assert.equal(locker.hasPending(),false);assert.equal(locker.saved(),true);
 assert.equal(disk.writes,1);
 assert.deepEqual(disk.record,{don:'glyph',ally:'future-ally-v2',episodeOverrides:{don:{9:'supply'},ally:{4:'caretaker',8:'future-pin-v2'}},future:{version:2}});
 assert.equal(locker.selection('ally',4),'caretaker');
 assert.equal(locker.retrySave(),false);assert.equal(disk.writes,1);
});

test('retry cannot overwrite malformed storage or materialize defaults without a pending edit',()=>{
 const disk=store(),locker=createLoadoutSession(disk);
 disk.replace('broken record');
 locker.refresh();
 assert.equal(locker.saved(),false);assert.equal(locker.hasPending(),false);
 assert.equal(locker.retrySave(),false);assert.equal(disk.writes,0);
 assert.equal(locker.equipEpisode('don',3,'iris'),false);
 assert.equal(locker.retrySave(),false);assert.equal(disk.writes,0);
 assert.equal(locker.selection('don',3),'iris');
 disk.replace(JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:[],ally:{}}}));
 assert.equal(locker.retrySave(),false);assert.equal(disk.writes,0);
 assert.equal(locker.hasPending(),true);
 disk.replace(JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:{},ally:{1:'supply'}}}));
 assert.equal(locker.retrySave(),true);
 assert.deepEqual(disk.record.episodeOverrides,{don:{3:'iris'},ally:{1:'supply'}});
 assert.equal(disk.writes,1);
});

test('pending review is an isolated, deterministic receipt of explicit role edits, pins and unpins',()=>{
 const disk=store({don:'harbor',ally:'mender',episodeOverrides:{don:{3:'float'},ally:{6:'iris'}},future:'opaque'});
 const locker=createLoadoutSession(disk);
 assert.deepEqual(locker.pendingChanges(),[]);
 disk.denyWrite(true);
 assert.equal(locker.equipEpisode('ally',9,'glyph'),false);
 assert.equal(locker.equipEpisode('don',8,'supply'),false);
 assert.equal(locker.clearEpisode('don',3),false);
 assert.equal(locker.equip('ally','echo'),false);
 assert.equal(locker.equip('don','iris'),false);
 assert.equal(locker.equipEpisode('ally',9,'whisper'),false);
 const expected=[
  {role:'don',episode:null,id:'iris'},{role:'don',episode:3,id:null},{role:'don',episode:8,id:'supply'},
  {role:'ally',episode:null,id:'echo'},{role:'ally',episode:9,id:'whisper'}
 ];
 const receipt=locker.pendingChanges();
 assert.deepEqual(receipt,expected);
 receipt[0].id='glyph';receipt.pop();
 assert.deepEqual(locker.pendingChanges(),expected);
 assert.equal(disk.writes,0);
 assert.equal(locker.retrySave(),false);
 assert.deepEqual(locker.pendingChanges(),expected);
 disk.replace(JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:{3:'float',5:'glyph'},ally:{6:'future-pin'}},future:'newer'}));
 disk.denyWrite(false);
 assert.equal(locker.retrySave(),true);
 assert.deepEqual(locker.pendingChanges(),[]);
 assert.deepEqual(disk.record,{don:'iris',ally:'echo',episodeOverrides:{don:{5:'glyph',8:'supply'},ally:{6:'future-pin',9:'whisper'}},future:'newer'});
 assert.equal(disk.writes,1);
});

test('malformed pin containers cannot partly replace a prior coherent snapshot during refresh or retry',()=>{
 for(const malformed of [[],null,{don:[]},{ally:'bad shape'}]){
  const disk=store({don:'harbor',ally:'mender',episodeOverrides:{don:{4:'float'},ally:{5:'iris'}}});
  const locker=createLoadoutSession(disk);
  disk.replace(JSON.stringify({don:'glyph',ally:'echo',episodeOverrides:malformed}));
  assert.equal(locker.refresh(),null);
  assert.equal(locker.saved(),false);
  assert.equal(locker.selection('don'),'harbor','retain coherent role default');
  assert.equal(locker.selection('ally'),'mender');
  assert.equal(locker.selection('don',4),'float');
  assert.equal(locker.selection('ally',5),'iris');
  assert.deepEqual(locker.pendingChanges(),[]);
  assert.equal(locker.equipEpisode('don',7,'supply'),false);
  assert.equal(locker.clearEpisode('ally',5),false);
  assert.equal(locker.selection('ally',5),'mender','pending reset inherits the coherent default');
  assert.equal(locker.retrySave(),false);
  assert.equal(locker.selection('don',7),'supply');
  assert.deepEqual(locker.pendingChanges(),[{role:'don',episode:7,id:'supply'},{role:'ally',episode:5,id:null}]);
  assert.deepEqual(disk.record.episodeOverrides,malformed);
  assert.equal(disk.writes,0);
  disk.replace(JSON.stringify({don:'glyph',ally:'echo',episodeOverrides:{don:{4:'mender'},ally:{5:'iris',8:'future-pin'}},future:true}));
  assert.equal(locker.retrySave(),true);
  assert.equal(locker.selection('don'),'glyph');
  assert.equal(locker.selection('don',4),'mender');
  assert.equal(locker.selection('ally',5),'echo');
  assert.deepEqual(disk.record,{don:'glyph',ally:'echo',episodeOverrides:{don:{4:'mender',7:'supply'},ally:{8:'future-pin'}},future:true});
  assert.equal(disk.writes,1);
  assert.deepEqual(locker.pendingChanges(),[]);
 }
 // First open with an invalid optional container still exposes known
 // legacy root defaults and never rewrites it without a healthy record.
 const disk=store({don:'iris',ally:'whisper',episodeOverrides:[]});
 const locker=createLoadoutSession(disk);
 assert.equal(locker.selection('don'),'iris');assert.equal(locker.selection('ally'),'whisper');
 assert.equal(locker.saved(),false);assert.equal(disk.writes,0);
});
