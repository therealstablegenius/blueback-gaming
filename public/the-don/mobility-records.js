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
   if(value===null||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Garden record');
   lastReadable=normalizeGarden(value);
   acknowledge(lastReadable);
   return {storage,base:lastReadable};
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
  const {storage,base}=access(),profile=merge(base,session);
  let persistent=!!storage&&matches(base,profile);
  if(storage&&!persistent){
   try{
    storage.setItem(GARDEN_KEY,JSON.stringify(profile));persistent=true;
    // Preserve a detached read-only fallback for temporary storage denial,
    // but never carry successfully saved scores into a later persistent write.
    lastReadable=normalizeGarden(profile);
    acknowledge(lastReadable);
   }catch{}
  }
  return {profile,persistent};
 }
 return {read,complete,retry};
}
