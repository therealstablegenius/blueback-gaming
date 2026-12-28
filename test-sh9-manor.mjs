import test from 'node:test';
import assert from 'node:assert/strict';
import {account,rooms,buyRoom,roomKey,key} from './public/slaughterhouse9/estate-ledger.js';
import {slot,programming,saveProgram,onAir,tvKey,exportLineup} from './public/slaughterhouse9/manor-tv.js';
import {itinerary,turns,stops,roads,roadGeometry} from './public/slaughterhouse9/manor-roads.js';

const wins=Array.from({length:9},(_,i)=>i+1);
function save(list=wins){
  const data=new Map([['sh9.wins',JSON.stringify(list)]]);
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}

test('Only nine distinct legitimate act numbers qualify for a guest room',async()=>{
  for(const missing of wins){
    const s=save([...wins.filter(v=>v!==missing),0,10,String(missing),null,3.7,false]);
    assert.equal(account(s).complete,false);
    assert.equal(account(s).open,missing!==9);
    assert.equal(await buyRoom('cedar',s),'locked');
    assert.equal(s.getItem(roomKey),null);
  }
  const s=save([...wins,9,3,9]);
  assert.equal(account(s).credits,9000);
  assert.equal(await buyRoom('not-a-room',s),'locked');
  assert.equal(await buyRoom('cedar',s,()=>false),'locked');
  assert.equal(s.getItem(roomKey),null);
});
test('Duplicate confirms, replays and revisits cannot charge or award twice',async()=>{
  const s=save();
  assert.deepEqual(await Promise.all([buyRoom('cedar',s),buyRoom('cedar',s)]),['bought','owned']);
  assert.equal(await buyRoom('cedar',s),'owned');
  assert.equal(account(s).credits,8750);
  assert.deepEqual(account(s).keys,['cedar']);
});
test('A player who bought every original home and ad and restored the soul can afford all keys',async()=>{
  const s=save();
  const previous=JSON.stringify({row:0,loft:0,villa:0,lamp:1,air:2});
  s.setItem(key,previous);s.setItem('sh9.restored','yes');
  assert.equal(account(s).credits,2000);
  for(const r of rooms)assert.equal(await buyRoom(r.id,s),'bought');
  assert.equal(account(s).credits,650);
  assert.equal(s.getItem(key),previous);
  assert.equal(s.getItem('sh9.restored'),'yes');
});
test('Damaged or disabled storage fails closed without rewriting the save',async()=>{
  for(const [field,bad] of [[roomKey,'["cedar","cedar"]'],[roomKey,'{"cedar":true}'],[roomKey,'["unlisted"]'],[key,'{"row":-1}'],['sh9.wins','{']]){
    const s=save();s.setItem(field,bad);
    assert.equal(account(s).error,true);
    assert.equal(await buyRoom('crown',s),'locked');
    assert.equal(s.getItem(field),bad);
  }
  const s=save();s.setItem=()=>{throw Error('quota');};
  await assert.rejects(()=>buyRoom('cedar',s),/quota/);
  assert.equal(account(s).credits,9000);
  assert.equal(account({getItem(){throw Error('disabled');}}).complete,false);
});
test('A pending transaction re-reads all nine victories before writing',async()=>{
  const s=save(),purchase=buyRoom('lantern',s);
  s.setItem('sh9.wins','[9]');
  assert.equal(await purchase,'locked');
  assert.equal(s.getItem(roomKey),null);
});
test('Six roads form one connected network, all routes work in both directions',()=>{
  assert.equal(roads.length,6);
  const seen=new Set(['gate']);
  for(const key of seen)for(const t of turns(key))seen.add(t.to);
  assert.deepEqual([...seen].sort(),Object.keys(stops).sort());
  for(const [i,road] of roads.entries()){
    const [x,z]=stops[road.from].p,[a,b]=stops[road.to].p;
    const forward=itinerary(i),back=itinerary(i,true),route=roadGeometry(road);
    assert.ok(route.length>0);
    assert.deepEqual(route.point(-100),[x,z]);assert.deepEqual(route.point(1e5),[a,b]);
    assert.equal(forward.dest,back.start);
    for(let d=0;d<=route.length;d+=.5){
      const p=forward.sample(d),q=back.sample(route.length-d);
      assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.0001);
      assert.ok(Math.cos(p.yaw-q.yaw)<-.9999);
    }
  }
});
test('Room schedules change at the correct Central hour in winter and summer',()=>{
  const s=save();
  saveProgram(s,'cedar','auto',['yard','house','cattle','off']);
  const config=programming(s,'cedar');
  for(const [day,utc] of [['2027-01-12',6],['2027-07-10',5]]){
    const base=Date.parse(day+'T00:00:00Z')+utc*3600000;
    for(let i=0;i<4;i++){
      const t=base+i*21600000;
      assert.equal(slot(new Date(t)),(i+3)%4);
      assert.equal(onAir(config,new Date(t-1)),['cattle','off','yard','house'][i]);
      assert.equal(onAir(config,new Date(t)),['off','yard','house','cattle'][i]);
    }
  }
});
test('The guest remote overrides only that TV. Exports contain just scheduled stations',async()=>{
  const s=save(),before=programming(s,'lantern');
  saveProgram(s,'crown','off',['yard','film','guide','horses']);
  assert.equal(onAir(programming(s,'crown')),'off');
  assert.deepEqual(programming(s,'lantern'),before);
  const text=exportLineup(s);
  assert.ok(!text.includes('sh9.')&&!text.includes('credits')&&!text.includes('off'));
  const cfg=await import('data:text/javascript,'+encodeURIComponent(text));
  assert.equal(cfg.houseFilm,true);
  assert.deepEqual(cfg.lineup.crown,['yard','film','guide','horses']);
  assert.equal(Object.keys(cfg.lineup).length,3);
});
test('Invalid stations and stale TV data never become script, markup or URLs',()=>{
  const s=save();
  s.setItem(tvKey,JSON.stringify({cedar:{mode:'bad',plan:['<script>','https://invalid/']}}));
  const prefs=programming(s,'cedar');
  assert.equal(prefs.mode,'auto');assert.deepEqual(prefs.plan,['horses','cattle','house','guide']);
  assert.doesNotMatch(exportLineup(s),/<script>|https:/);
  assert.throws(()=>saveProgram(s,'cedar','auto',['house','guide','other','off']));
  assert.throws(()=>saveProgram(s,'unknown','auto',prefs.plan));
});
