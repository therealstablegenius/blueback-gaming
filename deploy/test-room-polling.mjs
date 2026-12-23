// Deterministic regression against the actual room client. No live requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/room.js',import.meta.url),'utf8');
const functions=source.slice(source.indexOf('let listing='),source.indexOf('let autoSolo='));
const interval=source.slice(source.lastIndexOf('setInterval('),source.indexOf('window.EzCheckin?.start'));
async function minute(status,latency,failedUntil=0,hidden=false,retryMs=0){
 let now=0,count=0,active=0,peak=0,tick;
 const replies=[];
 const node=()=>({children:[],append(){},before(){},replaceChildren(){},setAttribute(){}});
 const context={
  user:{},roomId:status?'demo':null,room:status?{status,version:1}:null,
  refreshing:false,pending:null,sending:false,game:'solitaire',document:{hidden},
  Date:{now:()=>now},$:node,
  setInterval(fn,ms){assert.equal(ms,1250);tick=fn},
  BB:{text:node,api(path,method='GET'){
   assert.equal(method,'GET');
   assert.equal(path,status?'/rooms/demo':'/rooms');
   count++;peak=Math.max(peak,++active);
   const fail=now<failedUntil;
   return new Promise((resolve,reject)=>replies.push({when:now+latency,reply(){
    active--;
    if(fail)reject({status:retryMs?503:500,unavailable:true,retryMs});
    else resolve({version:1,rooms:[]});
   }}));
  }}
 };
 runInNewContext(functions+'\n'+interval,context);
 for(let t=1250;t<=60000;t+=1250){
  while(replies.length&&replies[0].when<=t){
   const {when,reply}=replies.shift();
   now=when;reply();await new Promise(r=>setImmediate(r));
  }
  now=t;tick();await new Promise(r=>setImmediate(r));
 }
 return {count,peak};
}
test('visible table list permits one read at a time, backing off through outages',async()=>{
 assert.deepEqual(await minute(null,3900,Infinity),{count:5,peak:1});
 assert.deepEqual(await minute(null,15000,Infinity),{count:3,peak:1});
});
test('healthy gameplay keeps its cadence and returns to it after an outage',async()=>{
 for(const status of ['active','waiting'])assert.deepEqual(await minute(status,50),{count:48,peak:1});
 assert.deepEqual(await minute('active',50,10000),{count:42,peak:1});
 assert.deepEqual(await minute('active',50,Infinity),{count:5,peak:1});
});
test('completed, closed, and hidden games stop background reads',async()=>{
 for(const status of ['finished','closed'])assert.deepEqual(await minute(status,50),{count:0,peak:0});
 assert.deepEqual(await minute('active',50,0,true),{count:0,peak:0});
});

test('a quota response suppresses automatic table and list retries until the server permits',async()=>{
 for(const status of [null,'active']){
  assert.deepEqual(await minute(status,50,Infinity,false,8089000),{count:1,peak:1});
  assert.deepEqual(await minute(status,50,Infinity,false,30000),{count:2,peak:1});
 }
});
