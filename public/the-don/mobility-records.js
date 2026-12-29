// Resilient local-only vehicle records. The existing Garden key and scoring
// contract remain authoritative; unavailable storage must not block debriefs.
import {GARDEN_KEY,normalizeGarden,recordMobility} from './garden-profile.js';

const merge=(base,session)=>{
 const next=normalizeGarden(base);
 for(const group of ['courses','support'])for(const [id,score] of Object.entries(session[group])){
  next[group][id]=Math.max(next[group][id]??0,score);
 }
 return next;
};
// Keep the raw record from the successful read. An older hangar only owns
// its pending craft bests, not new Garden fields, newer fleet entries or
// unrelated stored values. Normalization is for rendering and scoring only.
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function patchPending(raw,base,profile,session){
 const next={...raw};
 for(const group of ['courses','support']){
  const changed=Object.keys(session[group]).filter(id=>
   !Object.hasOwn(base[group],id)||base[group][id]!==profile[group][id]);
  if(!changed.length)continue;
  // A future or corrupt container cannot be merged safely. Retain both
  // pending course and support bests rather than saving only one half.
  if(Object.hasOwn(raw,group)&&!isRecord(raw[group]))throw Error('Invalid Garden '+group+' record');
  const entries={...raw[group]};
  for(const id of changed)entries[id]=profile[group][id];
  next[group]=entries;
 }
 return next;
}
const matches=(base,next)=>['courses','support'].every(group=>
 Object.entries(next[group]).every(([id,score])=>Object.hasOwn(base[group],id)&&base[group][id]===score));

export function createMobilityRecords(getStorage){
 let session=normalizeGarden({}),lastReadable=normalizeGarden({});
 // Only unacknowledged records may be retried. Once a fresh read confirms
 // a score, do not resurrect it if a later Garden reset removes it.
 function acknowledge(base){
  const groups=['courses','support'];
  const ids=new Set(groups.flatMap(group=>Object.keys(session[group])));
  for(const id of ids){
   // A relief score and its ring evidence are acknowledged together.
   // A pending support best must never become detached from its course.
   const settled=groups.every(group=>!Object.hasOwn(session[group],id)||
    (Object.hasOwn(base[group],id)&&base[group][id]>=session[group][id]));
   if(settled)for(const group of groups)delete session[group][id];
  }
 }
 function access(){
  // Merely evaluating window.localStorage can throw on sandboxed origins.
  // Do not write if reading/decoding fails: the old Garden may still exist.
  try{
   const storage=getStorage(),raw=storage.getItem(GARDEN_KEY),value=raw==null?{}:JSON.parse(raw);
   if(!isRecord(value))throw Error('Invalid Garden record');
   lastReadable=normalizeGarden(value);
   acknowledge(lastReadable);
   return {storage,base:lastReadable,raw:value,serialized:raw};
  }catch{
   // Read-only fallback: keep already observed scores visible during a
   // temporary denial or corrupt read. The next successful read replaces
   // this snapshot; it is never used as a base for a persistent write.
   return {storage:null,base:lastReadable};
  }
 }
 function read(){
  const {storage,base}=access(),profile=merge(base,session);
  return {profile,persistent:!!storage&&matches(base,profile)};
 }
 function complete(id,cleared,supported=0){
  // Reuse the existing bounded score rules, including zero-ring records.
  // Keep only unacknowledged bests from this page; other Garden fields always
  // come from the latest readable disk state.
  session=recordMobility({getItem:()=>JSON.stringify(session),setItem(){}},id,cleared,supported);
  return retry();
 }
 // Explicit recovery uses only a fresh authoritative read. It never writes
 // the fallback snapshot, and a successful read with no pending best is a no-op.
 function retry(){
  // A second tab may change Garden between our initial read and write.
  // Rebuild once from the latest raw record if a preflight detects this.
  // localStorage has no atomic compare-and-set; this narrows, but cannot
  // eliminate, the cross-document race. Never spin or overwrite a detected
  // conflict, and keep unsaved scores available for an explicit later retry.
  for(let attempt=0;attempt<2;attempt++){
   const {storage,base,raw,serialized}=access(),profile=merge(base,session);
   const persistent=!!storage&&matches(base,profile);
   if(!storage||persistent)return {profile,persistent};
   try{
    const next=JSON.stringify(patchPending(raw,base,profile,session));
    if(storage.getItem(GARDEN_KEY)!==serialized)continue;
    storage.setItem(GARDEN_KEY,next);
    // A non-throwing write is not a receipt. Another document can replace
    // the record before readback, or a storage adapter may discard the write.
    // Confirm with a fresh read, including any newer unrelated Garden fields.
    // If confirmation fails, keep the pending bests; do not write again here.
    return read();
   }catch{return {profile,persistent:false}}
  }
  // Read only: the newest visible profile may already confirm our scores.
  return read();
 }
 return {read,complete,retry};
}
