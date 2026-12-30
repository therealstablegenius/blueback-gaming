// Reader for Blueback's stored ZIPs. Never extracts paths or runs code from an import.
import {makeLine,base,goal,limit} from './surgery-voice-plan.js';
export const ORIGINAL=base, MAXIMUM=goal, SIZE=64, LAST=limit;
export const packStart=n=>1+Math.floor((n-1)/SIZE)*SIZE;
const lengthOf=start=>Math.min(SIZE,LAST-start+1);
const check=(ok,msg='Invalid Blueback voice pack.')=>{if(!ok)throw new Error(msg)};
const utf8=new TextDecoder('utf-8',{fatal:true});
const hex=x=>Array.from(new Uint8Array(x),v=>v.toString(16).padStart(2,'0')).join('');
async function member(file,offset,name,limit){
  const view=new DataView(await file.slice(offset,offset+30).arrayBuffer());
  check(view.byteLength===30 && view.getUint32(0,true)===0x04034b50);
  check(view.getUint16(6,true)===0 && view.getUint16(8,true)===0);
  const size=view.getUint32(18,true),names=view.getUint16(26,true),extra=view.getUint16(28,true);
  check(size>0 && size<=limit && size===view.getUint32(22,true) && names===name.length && extra===0);
  const start=offset+30+names,end=start+size;
  check(end<=file.size && await file.slice(offset+30,start).text()===name);
  return {start,end,size};
}
export async function inspectPack(file,decode){
  check(file.size>0&&file.size<70e6 && globalThis.crypto?.subtle,'Open the original voice ZIP in a current browser, using a local file or HTTPS.');
  const info=await member(file,0,'manifest.json',250000);
  const data=JSON.parse(utf8.decode(await file.slice(info.start,info.end).arrayBuffer()));
  const {first,last,clips}=data;
  check(data.format==='blueback.howard.v1' && Number.isInteger(first) && first>0 && first<=LAST && packStart(first)===first);
  check(Array.isArray(clips)&&clips.length===lengthOf(first)&&last===first+clips.length-1);
  const rows=[],hashes=new Set();
  let offset=info.end;
  for(const [i,item] of clips.entries()){
    const n=first+i,p=makeLine(n);
    check(item.n===n&&item.id===p.id&&item.procedure===p.procedure&&item.step===p.step&&item.voice==='am_eric');
    check(item.text===p.text&&item.speed===p.speed&&item.fire===p.fire);
    const f=await member(file,offset,p.id+'.mp3',1e6);
    const raw=await file.slice(f.start,f.end).arrayBuffer();
    check(f.size===item.bytes&&new Uint8Array(raw,0,3).join() === '73,68,51');
    const digest=hex(await crypto.subtle.digest('SHA-256',raw));
    check(item.sha256===digest&&!hashes.has(digest),'Duplicated or corrupted recording in '+p.id+'.');
    hashes.add(digest);
    const seconds=await decode(raw);
    check(Number.isFinite(item.seconds)&&seconds>1&&seconds<150&&Math.abs(seconds-item.seconds)<.25,'Invalid recording length in '+p.id+'.');
    rows.push({n,id:p.id,text:item.text,sha256:digest,start:f.start,end:f.end});
    offset=f.end;
  }
  const eocd=new DataView(await file.slice(file.size-22).arrayBuffer());
  check(eocd.getUint32(0,true)===0x06054b50 && eocd.getUint32(16,true)===offset &&
    eocd.getUint16(10,true)===clips.length+1 && offset+eocd.getUint32(12,true)+22===file.size);
  return {first,rows,media:file.slice(0,file.size,'application/zip')};
}
function database(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('blueback-howard-audio-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('packs',{keyPath:'first'});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=req.onblocked=()=>reject(new Error('Cannot open local recording storage.'));
  });
}
function query(db,op,arg){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('packs',op==='add'?'readwrite':'readonly');
    const store=tx.objectStore('packs'),req=op==='getAllKeys'?store.getAllKeys():store[op](arg);
    tx.oncomplete=()=>resolve(req.result);
    tx.onabort=tx.onerror=()=>reject(tx.error||new Error('Local recording storage failed.'));
  });
}
export function createCollection(starter,starterAudio){
  const saved=new Set([1]),temp=new Map();
  let db=null,current=null;
  const ready=database().then(async d=>{
    db=d;
    for(const start of await query(d,'getAllKeys')){
      if(Number.isInteger(start)&&start>1&&start<=LAST&&packStart(start)===start)saved.add(start);
    }
  }).catch(()=>{db=null});
  function count(){
    let total=ORIGINAL;
    for(const x of saved)total+=lengthOf(x);
    return total;
  }
  function next(n){
    if(saved.has(packStart(n))&&n<LAST&&packStart(n+1)===packStart(n))return n+1;
    let hit=Infinity;
    for(const x of saved)if(x>n&&x<hit)hit=x;
    return hit===Infinity?1:hit;
  }
  async function get(n){
    if(n<=SIZE){
      const row=starter[n-1];
      return row&&{...row,source:()=>starterAudio(n)};
    }
    const start=packStart(n);
    if(!saved.has(start))return null;
    const pack=current?.first===start?current:temp.get(start)||await query(db,'get',start);
    const item=pack?.rows?.[n-start];
    check(item?.n===n,'Reopen this recording pack to play it.');
    current=pack;
    return {...item,source:()=>URL.createObjectURL(pack.media.slice(item.start,item.end,'audio/mpeg'))};
  }
  async function add(file,decode){
    await ready;
    const pack=await inspectPack(file,decode);
    if(saved.has(pack.first))return 'duplicate';
    if(db){
      try{await query(db,'add',pack)}
      catch(e){
        if(e.name==='ConstraintError'){saved.add(pack.first);return 'duplicate'}
        throw new Error('Browser storage is full or unavailable. Keep the ZIP and try another browser profile.');
      }
    }else temp.set(pack.first,pack);
    saved.add(pack.first);
    return db?'saved':'temporary';
  }
  return {ready,count,next,get,add,has:n=>n>=1&&n<=LAST&&saved.has(packStart(n))};
}
