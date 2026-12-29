// Blueback original fictional catalog. Quantities are game units, not field specifications.
// Planned entries are explicitly non-playable; no models or operational data are downloaded.
import {FLEET,reliefInfo,mobilityOperationHref} from './mobility-core.js';
const fleetById=new Map(FLEET.map(c=>[c.id,c]));
const fleetIds=new Set(fleetById.keys());
const make = (id,name,domain,description,silhouette,ready='concept',extra={}) =>
  Object.freeze({id,name,domain,description,silhouette,ready:ready==='concept'&&fleetIds.has(id)?'vehicle':ready,origin:'Blueback original concept',...extra});
const active=(id,name,domain,description,silhouette,charges,cooldown,effect)=>
  make(id,name,domain,description,silhouette,'utility',{charges,cooldown,effect});
const baseCatalog = [
  make('lumen-pulse','Lumen Pulse','Infantry','Baseline fictional machine-disabling emitter.','cyan emitter','baseline'),
  make('aegis-field','Aegis Field','Protection','Baseline rechargeable personal field.','blue sphere','baseline'),
  active('iris','Iris Compass','Reconnaissance','Six-second fictional objective guide with context-specific contact, escort, relief relay and extraction cues.','prismatic scanner',3,8,'scan'),
  active('echo','Echo Veil','Espionage','A brief phase shimmer that dissipates incoming synthetic pulses.','violet decoy prism',2,18,'decoy'),
  active('whisper','Whisper Bead','Communications','Recharge a portion of the fictional shield energy via a team relay.','gold compact communicator',3,16,'relay'),
  active('mender','Mender Pod','Medical','Restore up to 25 simulated health to the more injured living teammate in reach.','white relief capsule',3,20,'heal'),
  active('harbor','Harbor Lens','Protection','Momentary fictional protective field; does not stack with Aegis.','teal hexagonal lens',2,24,'barrier'),
  active('glimpse','Glimpse Tile','Espionage','An eight-second fictional scene report: survivor status, secured modules, relief relay or automaton status, according to the chapter. No real camera access.','amber optical tile',3,12,'survey'),
  active('lifeline','Lifeline Beacon','Rescue','Eight-second fictional evacuation guide showing gate direction, range and whether the chapter still needs an objective completed.','green beacon',3,10,'guide'),
  active('glyph','Glyph Key','Espionage','Recover a fictional archive pattern. Match three rotating symbols for an optional 100-point bonus; never unlocks real devices or skips objectives.','ivory ceramic dial with three glyphs',2,24,'glyph'),
  make('veil-vest','Veil Vest','Protection','Civilian-rescue armor class with game-balanced protection.','layered slate vest'),
  make('dune-mask','Dune Mask','Protection','Environmental face protection class.','sand-colored visor'),
  active('trace-gloves','Trace Gloves','Protection','Inspect two distinct already-secured fictional data modules in reach for 45 optional points each. Collection episodes only; no change to objectives or device access.','graphite gloves',2,10,'module-check'),
  active('sable-kit','Sable Kit','Infantry','Restore up to 24 game integrity points to a damaged, still-operating fictional relief beacon within five arena units. Relay episodes only.','ceramic relief support pack',2,18,'relay-repair'),
  active('bridge-guard','Bridge Guard','Infantry','Give a living companion within five arena units a four-second fictional protective shimmer that halves incoming synthetic pulse damage. Does not protect or heal the player.','large protective panel',2,20,'companion-guard'),
  active('caretaker','Caretaker','Infantry','Check in with your living companion or a survivor already following you for 30 optional points each. Two distinct recipients per attempt (one in chapters without survivors); no healing or mission progress.','white utility pack',2,12,'care-checkin'),
  make('cairn','Cairn 6','Land','Armored transport for coalition evacuation.','six-wheel angular hull'),
  make('bastion','Bastion Carrier','Land','Heavy protected relief carrier.','tracked rectangular hull'),
  make('roadrunner','Roadrunner','Land','Light reconnaissance transport.','open-wheel rover'),
  make('stoneback','Stoneback','Engineering','Tracked debris-clearance and recovery vehicle.','wide blade and lift arm'),
  make('tideway','Tideway','Sea','Amphibious-design relief carrier for fictional surface-water courses.','sealed rounded hull'),
  make('apricot','Apricot','Land','Mobile field-clinic vehicle.','high white cabin'),
  make('wren','Wren Lift','Air','Rotary-wing rescue aircraft.','twin-fin utility rotorcraft'),
  make('orchid','Orchid','Air','Heavy humanitarian lift rotorcraft.','tandem rotor silhouette'),
  make('zephyr','Zephyr','Air','Fictional swift jet for escorted travel sequences.','swept-wing jet'),
  make('cloudline','Cloudline','Air','Long-range coalition cargo aircraft concept.','high wing transporter'),
  make('kite','Kite Surveyor','Reconnaissance','Unmanned fictional aerial environment scanner.','small rounded delta'),
  make('mosaic','Mosaic Crawler','Reconnaissance','Unmanned survey ground rover.','six small wheels'),
  make('puffer','Puffer','Sea','Unmanned surface environmental survey craft.','compact catamaran'),
  make('breakwater','Breakwater','Sea','Protected harbor relief ship.','broad low deck'),
  make('albatross','Albatross','Sea','Coalition hospital and logistics ship.','tall white superstructure'),
  make('silt','Silt Skiff','Sea','Shallow-water rescue boat.','short open hull'),
  make('bluehaven','Bluehaven','Sea','Offshore support vessel.','aft work deck'),
  active('relay-tower','Relay Crown','Communications','Displays a 10-second fictional companion rendezvous guide when separated or your companion is down.','folding mast',3,14,'rendezvous'),
  active('storybox','Storybox','Communications','Archive two chapter-specific mission milestones for 50 optional points each. Records only fictional game progress; never advances an objective.','padded screen case',2,8,'archive'),
  active('supply','Supply Loom','Logistics','Deliver an optional relief crate at the staging pad and evacuation gate for 75 points each. Follow the HUD guide; never advances mission objectives.','interlocking teal relief cases',2,10,'supply'),
  active('field-grid','Field Grid','Logistics','Emergency shield reserve: restore 55 simulated shield points only at 25% or less, while no protective field is active.','stackable power cells',2,24,'reserve'),
  active('shelter','Shelter Arc','Engineering','Recover up to 18 simulated personal health and 20 shield points at the staging pad or evacuation gate. No active protective field; cannot revive.','ribbed pavilion',2,24,'shelter'),
  make('lightbridge','Lightbridge','Engineering','Temporary traversal bridge for scripted fictional stages.','folding panel span'),
  active('triage','Triage Arc','Medical','Restore up to 16 simulated health to each living injured teammate in reach (including yourself). A team-support alternative to Mender Pod.','folding clinic shelter',2,24,'triage'),
  active('medsling','MedSling','Rescue','Recover a downed fictional companion to 20 game health within five arena units. Two recoveries per attempt; cannot recover yourself or advance objectives.','soft cradle frame',2,24,'companion-recovery'),
  active('float','Float Petal','Rescue','An eight-second fictional escort-group beacon for rescue and escort chapters. Reports contacted survivors, safe arrivals and group separation without moving or securing them.','orange petal-shaped buoy',2,16,'escort-beacon')
];
// The hangar is the source of truth for craft identity. Catalog-only concepts
// stay explicitly marked; previously unlisted playable craft are discovered
// from the same fleet, rather than copying meshes or creating a second fleet.
const craftDomain=Object.freeze({air:'Air',personal:'Air',surface:'Sea',ground:'Land',land:'Land',sub:'Sea'});
const craftNotes=Object.freeze({
 aster:['Fictional escort jet with a broad airframe for arcade formation courses.','broad swept-wing airframe'],
 solstice:['Compact fictional delta jet for arcade formation courses.','compact delta-wing airframe'],
 petal:['Personal open-deck wing flyer for sky checkpoint courses.','open wing frame'],
 spark:['Personal flight bike for sky checkpoint courses.','compact bike frame'],
 veil:['Personal glider for sky checkpoint courses.','wide glider wing'],
 humming:['Personal fan board for sky checkpoint courses.','compact fan board'],
 arc:['Enclosed personal flight pod for sky checkpoint courses.','halo pod'],
 mistral:['Twin-lift personal flyer for sky checkpoint courses.','paired lift housings'],
 lark:['Open-deck sky trike for sky checkpoint courses.','three-point frame'],
 comet:['Personal jet sled for sky checkpoint courses.','low flight sled'],
 lumen:['Personal ring flyer for sky checkpoint courses.','ring flight frame'],
 drift:['Canopy flyer for sky checkpoint courses.','canopy frame'],
 tideglide:['Fictional coastal hover course craft.','broad hover hull'],
 dustkart:['Compact driver-station kart for the nine fictional cave sectors.','open cave kart'],
 shieldkart:['Protected driver-station kart for the nine fictional cave sectors.','covered cave kart'],
 deepwatch:['Fictional underwater survey craft with a separate rescue beacon action.','rounded survey submersible']
});
const catalogIds=new Set(baseCatalog.map(item=>item.id));
const connected=baseCatalog.map(item=>{
 const craft=fleetById.get(item.id);
 if(!craft||item.ready!=='vehicle')return item;
 // Retain theme/category but show the actual hangar name and available action.
 return Object.freeze({...item,name:craft.name,
  description:reliefInfo(craft.id)?.[1]??(craft.id==='cloudline'?'Fictional coalition cargo aircraft for arcade formation courses.':item.description)});
});
export const ARSENAL=Object.freeze([...connected,...FLEET.filter(c=>!catalogIds.has(c.id)).map(c=>{
 const [description,silhouette]=craftNotes[c.id]??['Fictional playable vehicle for original checkpoint courses.',c.style];
 return make(c.id,c.name,craftDomain[c.kind]??'Land',description,silhouette,'vehicle');
})]);
const byId = new Map(ARSENAL.map(item=>[item.id,item]));
export const UTILITY = Object.freeze(ARSENAL.filter(item=>item.ready==='utility'));
export const itemFor = id => byId.get(id);
// Vehicles use the actual fleet mesh; utilities and other designs use the
// existing model registry. Keep preview labels and filter results in agreement.
export const catalogCanInspect=(item,modelIds=[])=>!!item&&(item.ready==='vehicle'||modelIds.includes(item.id));
export const CATALOG_DOMAINS=Object.freeze([...new Set(ARSENAL.map(item=>item.domain))].sort());
export const CATALOG_READINESS_LABELS=Object.freeze({all:'All',vehicle:'Playable vehicles',utility:'Playable utilities','chapter-utility':'Chapter-compatible utilities',baseline:'Standard issue',concept:'All concepts',inspectable:'All 3D previews',prototype:'Prototype concepts',unmodeled:'Concepts without models'});
// Readiness, exact domain and all case-insensitive search terms must match.
// Inspection categories never imply equip, operation or simulation readiness.
// Chapter fit is a briefing-time contract, not a guarantee that a utility
// can activate at any instant. Runtime proximity, cooldown and state gates
// remain authoritative. An unavailable saved preference is never rewritten.
export function utilityChapterFit(item,chapter){
 const mode=chapter?.mode;
 if(item?.ready!=='utility'||!['rescue','escort','collect','defend','boss'].includes(mode))
  return {compatible:false,capacity:0,note:''};
 const survivors=mode==='rescue'||mode==='escort';
 if(item.effect==='escort-beacon')return survivors
  ?{compatible:true,capacity:item.charges,note:'Contact a survivor first.'}
  :{compatible:false,capacity:0,note:'Not usable in this episode. Rescue and escort chapters only.'};
 if(item.effect==='module-check')return mode==='collect'
  ?{compatible:true,capacity:item.charges,note:'Secure a fictional data module first; remain nearby to inspect it.'}
  :{compatible:false,capacity:0,note:'Not usable in this episode. Collection chapters only.'};
 if(item.effect==='relay-repair')return mode==='defend'
  ?{compatible:true,capacity:item.charges,note:'Restore a damaged, still-operating fictional relief beacon in reach.'}
  :{compatible:false,capacity:0,note:'Not usable in this episode. Relief relay chapters only.'};
 if(item.effect==='care-checkin'){
  const capacity=survivors?item.charges:1;
  return {compatible:true,capacity,note:survivors?'Check in with distinct recipients.':'Only the companion is eligible in this episode.'};
 }
 return {compatible:true,capacity:item.charges,note:''};
}
export function catalogMatches(item,readiness='all',query='',domain='all',modelIds=[],chapter=null){
 if(!item||(domain!=='all'&&domain!==item.domain))return false;
 if(readiness==='chapter-utility'){
  if(!utilityChapterFit(item,chapter).compatible)return false;
 }else if(readiness==='inspectable'){
  if(!catalogCanInspect(item,modelIds))return false;
 }else if(readiness==='prototype'||readiness==='unmodeled'){
  if(item.ready!=='concept'||catalogCanInspect(item,modelIds)!==(readiness==='prototype'))return false;
 }else if(readiness!=='all'&&readiness!==item.ready)return false;
 const words=String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
 const text=[item.name,item.domain,item.description,item.silhouette,item.id].join(' ').toLowerCase();
 return words.every(word=>text.includes(word));
}

// Index only the immutable, canonical catalog's text. Model availability and
// chapter compatibility remain call-scoped; do not cache either across visits.
const searchableCatalog=Object.freeze(ARSENAL.map(item=>Object.freeze({
 item,text:[item.name,item.domain,item.description,item.silhouette,item.id].join(' ').toLowerCase()
})));

// Each facet shows the number of entries if that option were selected while
// holding search and the other facet fixed. Readiness choices overlap; counts
// never imply that a model is playable or that a utility can activate now.
// Resolve each searchable row's membership once instead of normalizing the
// same text for every facet. Preserve catalog order and the public predicate.
export function browseEquipment({readiness='all',query='',domain='all',modelIds=[],chapter=null}={}){
 const readinessCounts=Object.fromEntries(Object.keys(CATALOG_READINESS_LABELS).map(key=>[key,0]));
 const domainCounts=Object.fromEntries(['all',...CATALOG_DOMAINS].map(key=>[key,0]));
 const words=String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
 const ids=[];
 for(const {item,text} of searchableCatalog){
  if(!words.every(word=>text.includes(word)))continue;
  const domainMatch=domain==='all'||domain===item.domain;
  const inspectable=catalogCanInspect(item,modelIds);
  const chapterCompatible=utilityChapterFit(item,chapter).compatible;
  const prototype=item.ready==='concept'&&inspectable;
  const unmodeled=item.ready==='concept'&&!inspectable;
  const readinessMatch=readiness==='all'||readiness===item.ready||
    (readiness==='inspectable'&&inspectable)||(readiness==='chapter-utility'&&chapterCompatible)||
    (readiness==='prototype'&&prototype)||(readiness==='unmodeled'&&unmodeled);
  if(readinessMatch){domainCounts.all++;domainCounts[item.domain]++;}
  if(domainMatch){
   readinessCounts.all++;readinessCounts[item.ready]++;
   if(inspectable)readinessCounts.inspectable++;
   if(chapterCompatible)readinessCounts['chapter-utility']++;
   if(prototype)readinessCounts.prototype++;
   if(unmodeled)readinessCounts.unmodeled++;
   if(readinessMatch)ids.push(item.id);
  }
 }
 return {ids,readinessCounts,domainCounts};
}

export function vehicleOperationHref(id,role,episode){
 if(!fleetIds.has(id))return null;
 return mobilityOperationHref({vehicle:id,role,episode});
}
export const STORE_KEY = 'bb-the-don-loadout-v1';
export const defaultUtility = mode => mode==='don'?'harbor':'mender';
export function validUtility(id) { return byId.get(id)?.ready==='utility'; }
export function readLoadout(storage) {
  let saved;try{saved=JSON.parse(storage?.getItem(STORE_KEY)||'{}')}catch{}
  return Object.fromEntries(['don','ally'].map(role=>[role,validUtility(saved?.[role])?saved[role]:defaultUtility(role)]));
}
export function writeLoadout(storage,loadout) {
  try{
   const raw=storage.getItem(STORE_KEY),previous=raw==null?{}:JSON.parse(raw);
   if(!previous||typeof previous!=='object'||Array.isArray(previous))return false;
   // Legacy callers may still update both defaults, but cannot erase pins.
   storage.setItem(STORE_KEY,JSON.stringify({...previous,...Object.fromEntries(['don','ally'].map(role=>[role,validUtility(loadout?.[role])?loadout[role]:defaultUtility(role)]))}));
   return true;
  }catch{return false}
}
// The locker can be open in multiple tabs. Refresh only at briefing/equip
// boundaries so the chosen utility cannot silently change between display
// and launch. Keep at most one unsaved choice per role for this page session.
export function createLoadoutSession(storage) {
 const roles=['don','ally'],current=Object.fromEntries(roles.map(role=>[role,defaultUtility(role)]));
 const pending=new Set();
 const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
 const validEpisode=episode=>Number.isInteger(episode)&&episode>=1&&episode<=9;
 const validScope=(role,episode)=>roles.includes(role)&&validEpisode(episode);
 const overrides={don:{},ally:{}},pendingOverrides={don:new Map(),ally:new Map()};
 let readable=false,hasHealthySnapshot=false;
 function refresh(){
  let record;
  try{
   const raw=storage.getItem(STORE_KEY);
   record=raw==null?{}:JSON.parse(raw);
   if(!isRecord(record))throw Error('Invalid loadout record');
  }catch{readable=false;return null;}
  // Legacy root role defaults are unchanged. A malformed optional pin
  // container must not be replaced by a new object on an attempted save.
  const pins=record.episodeOverrides;
  const malformedPins=pins!==undefined&&(!isRecord(pins)||roles.some(role=>pins[role]!==undefined&&!isRecord(pins[role])));
  // A coherent prior snapshot must not mix new defaults from a rejected
  // record with old episode pins. On first open only, salvage known legacy
  // defaults if there is no coherent pin snapshot yet. Pending edits win.
  if(!malformedPins||!hasHealthySnapshot)
   for(const role of roles)if(!pending.has(role))current[role]=validUtility(record[role])?record[role]:defaultUtility(role);
  if(malformedPins){readable=false;return null;}
  readable=true;hasHealthySnapshot=true;
  for(const role of roles){
   const next={};
   for(let episode=1;episode<=9;episode++){
    const id=pendingOverrides[role].has(episode)?pendingOverrides[role].get(episode):pins?.[role]?.[episode];
    if(validUtility(id))next[episode]=id;
   }
   overrides[role]=next;
  }
  return record;
 }
 function persist(){
  // Read the latest record before writing any pending slots. A corrupt or
  // denied read cannot be replaced with defaults. An explicit edit wins
  // only the same slot; unrelated role/chapter pins are retained.
  const record=refresh();
  if(!record)return false;
  // Materialize missing legacy defaults as before, but never rewrite an
  // existing unrecognized role value merely because the active build displays
  // its fallback. A newer build or another tab may own that preference.
  const next={...record};
  for(const role of roles)if(pending.has(role)||!Object.hasOwn(record,role))next[role]=current[role];
  if(roles.some(role=>pendingOverrides[role].size)){
   const pins={...record.episodeOverrides};
   for(const role of roles)if(pendingOverrides[role].size){
    const entries={...pins[role]};
    for(const [episode,id] of pendingOverrides[role]){
     if(id===null)delete entries[episode];else entries[episode]=id;
    }
    pins[role]=entries;
   }
   next.episodeOverrides=pins;
  }
  try{
   storage.setItem(STORE_KEY,JSON.stringify(next));
   pending.clear();for(const role of roles)pendingOverrides[role].clear();return true;
  }catch{return false;}
 }
 function equip(role,id){
  if(!roles.includes(role)||!validUtility(id))return false;
  current[role]=id;pending.add(role);
  return persist();
 }
 function equipEpisode(role,episode,id){
  if(!validScope(role,episode)||!validUtility(id))return false;
  overrides[role][episode]=id;pendingOverrides[role].set(episode,id);
  return persist();
 }
 function clearEpisode(role,episode){
  if(!validScope(role,episode)||!Object.hasOwn(overrides[role],episode))return false;
  delete overrides[role][episode];pendingOverrides[role].set(episode,null);
  return persist();
 }
 refresh();
 const roleFor=mode=>mode==='don'?'don':'ally';
 const hasPending=()=>pending.size>0||roles.some(role=>pendingOverrides[role].size>0);
 // Explicit retry only: no write on read-only browsing, no attempt to
 // repair a malformed record, and no need to change an equipped choice.
 const retrySave=()=>hasPending()&&persist();
 // A detached, deterministic receipt of explicit unsaved intentions. Never
 // read storage or expose opaque future record fields to the briefing.
 const pendingChanges=()=>roles.flatMap(role=>[
  ...(pending.has(role)?[{role,episode:null,id:current[role]}]:[]),
  ...[...pendingOverrides[role]].sort(([a],[b])=>a-b).map(([episode,id])=>({role,episode,id}))
 ]);
 return {refresh,equip,equipEpisode,clearEpisode,hasPending,retrySave,pendingChanges,
  hasOverride:(mode,episode)=>validEpisode(episode)&&Object.hasOwn(overrides[roleFor(mode)],episode),
  selection:(mode,episode)=>validEpisode(episode)?overrides[roleFor(mode)][episode]??current[roleFor(mode)]:current[roleFor(mode)],
  saved:()=>readable&&!hasPending()};
}
export function createInventory(mode,id) {
  const item=itemFor(validUtility(id)?id:defaultUtility(mode));
  return {id:item.id,charges:item.charges,nextAt:0,effect:null,activatedAt:null,receipt:{playerHealth:0,companionHealth:0,shield:0,points:0,patterns:0,recoveries:0,...(item.effect==='relay-repair'?{relayIntegrity:0}:{})},...(item.effect==='supply'?{deliveries:[]}: {}),...(item.effect==='archive'?{entries:[]}: {}),...(item.effect==='care-checkin'?{checkIns:[]}: {}),...(item.effect==='module-check'?{moduleChecks:[]}: {})};
}
// Integration seam for the campaign/realism branch: create the utility slot
// exactly once on a fresh attempt. It deliberately preserves the actor,
// narrative/recovery state, RNG, episode, terrain and all other game fields.
// A second setup call must not refill charges or replace a live inventory,
// even when it arrives before the first simulation tick.
export function attachUtilityInventory(state,id) {
  if(!state||typeof state!=='object'||state.status!=='playing'||state.time!==0||
    !['don','ally'].includes(state.mode)||!state.episode||
    'inventory' in state||!Object.isExtensible(state))return false;
  state.inventory=createInventory(state.mode,id);
  return true;
}
// Two existing fictional arena landmarks, never geographic coordinates.
const SUPPLY_SITES=Object.freeze([
  Object.freeze({id:'staging',name:'Staging pad',x:0,z:31}),
  Object.freeze({id:'evacuation',name:'Evacuation gate',x:0,z:-34})
]);
const SUPPLY_RANGE=5;
function nextSupply(s){
  if(s.inventory?.id!=='supply')return null;
  const deliveries=s.inventory.deliveries;
  const pending=SUPPLY_SITES.filter(site=>!deliveries.includes(site.id));
  const site=pending.reduce((best,p)=>!best||distance(s.player,p)<distance(s.player,best)?p:best,null);
  if(!site)return {delivered:deliveries.length,total:SUPPLY_SITES.length,target:null,inRange:false,range:null,direction:null};
  const range=distance(s.player,site);
  return {delivered:deliveries.length,total:SUPPLY_SITES.length,target:site.id,name:site.name,
    inRange:range<=SUPPLY_RANGE,range:Math.ceil(range),direction:boundedDirection(s.player,site)};
}
// Stationary restorative aid at an existing fictional arena landmark. This
// reuses the supply landmarks without adding terrain or physical structures.
function shelterContext(s){
 const site=SUPPLY_SITES.reduce((best,p)=>distance(s.player,p)<distance(s.player,best)?p:best);
 const range=distance(s.player,site);
 return {name:site.name,inRange:range<=SUPPLY_RANGE,range:Math.ceil(range),
  direction:boundedDirection(s.player,site),
  health:s.player.hp>0?Math.max(0,Math.min(18,100-s.player.hp)):0,
  shield:Math.max(0,Math.min(20,100-s.shield))};
}
const shelterGainLabel=({health,shield})=>[health>0?'+'+Number(health.toFixed(1))+' health':null,shield>0?'+'+Number(shield.toFixed(1))+' shield':null].filter(Boolean).join(' · ');
// Storybox captures only completed in-game milestones, not conversations,
// people, location data or external camera/audio feeds. Two fixed records per
// attempt; no persisted telemetry, mission progress changes or objective shortcuts.
const ARCHIVE_REWARD=50;
function archiveMilestones(s){
 const mode=s.episode.mode;
 if(mode==='defend')return [
  {id:'relay-started',label:'Relief relay established',ready:s.progress>=s.episode.count/3},
  {id:'relay-sustained',label:'Relief relay sustained',ready:s.progress>=2*s.episode.count/3}
 ];
 if(mode==='boss')return [
  {id:'automaton-check',label:'Automaton weakened',ready:!!s.boss&&s.boss.hp<=s.boss.maxHp*2/3},
  {id:'automaton-safe',label:'Automaton disabled',ready:!!s.boss&&s.boss.hp<=0}
 ];
 if(mode==='collect')return [
  {id:'evidence-found',label:'First module secured',ready:s.objects.some(o=>o.kind==='data'&&o.state==='secured')},
  {id:'evidence-complete',label:'All modules secured',ready:s.objects.length>0&&s.objects.every(o=>o.kind==='data'&&o.state==='secured')}
 ];
 if(mode==='rescue'||mode==='escort')return [
  {id:'contact',label:'Survivor contact established',ready:s.objects.some(o=>o.kind==='civilian'&&['following','secured'].includes(o.state))},
  {id:'safe',label:'First survivor safe',ready:s.objects.some(o=>o.kind==='civilian'&&o.state==='secured')}
 ];
 return [];
}
function archiveStatus(s){
 if(s.inventory?.id!=='storybox')return null;
 const milestones=archiveMilestones(s),entries=s.inventory.entries;
 const next=milestones.find(m=>!entries.some(e=>e.id===m.id));
 // Return copies so the HUD/debug snapshot cannot edit an earned record.
 return {entries:entries.map(e=>({...e})),total:milestones.length,
  next:next?.label??null,ready:!!next?.ready};
}
function archiveGuide(s){
 const a=archiveStatus(s);
 if(!a)return '';
 const last=a.entries.at(-1);
 const summary='Storybox '+a.entries.length+'/'+a.total+(last?' · Recorded: '+last.label:'');
 if(!a.next)return summary+' · Archive complete';
 const cue=!a.ready?'Awaiting: ':s.time<s.inventory.nextAt?'Unlocked, on cooldown: ':'Ready to record: ';
 return summary+' · '+cue+a.next;
}
const GLYPHS=Object.freeze(['Sun','Wave','Leaf']);
const GLYPH_INTERVAL=1.5, GLYPH_WINDOW=21;
function glyphState(s) {
  const e=s.inventory?.effect;
  if(e?.kind!=='glyph'||e.until<=s.time)return null;
  const dial=GLYPHS[(e.offset+Math.floor(Math.max(0,s.time-e.started)/GLYPH_INTERVAL))%GLYPHS.length];
  return {dial,target:GLYPHS[(e.offset+e.matched+1)%GLYPHS.length],matched:e.matched,remaining:Math.ceil(e.until-s.time)};
}
export function utilityStatus(s) {
  const inv=s.inventory;if(!inv)return null;
  const effectRemaining=Math.max(0,(inv.effect?.until??s.time)-s.time);
  return {id:inv.id,charges:inv.charges,cooldown:Math.max(0,inv.nextAt-s.time),effect:effectRemaining>0?inv.effect.kind:null,effectRemaining,glyph:glyphState(s),supply:nextSupply(s),archive:archiveStatus(s),care:caretakerStatus(s),inspection:traceStatus(s),repair:relayRepairStatus(s),navigation:navigationStatus(s)};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Navigation describes only the active fictional arena. The gate is the
// same existing game-space landmark; never expose coordinates or derive a
// real-world route. Priority favors delivering the survivor already in care
// before suggesting another contact. Text cues do not move any actor.
function navigationStatus(s){
  const e=s.inventory?.effect;
  if(!['playing','paused'].includes(s.status)||!['scan','guide'].includes(e?.kind)||!(e.until>s.time))return null;
  const mode=s.episode.mode,gate={x:0,z:-34};
  const escort=mode==='rescue'||mode==='escort';
  const following=escort&&s.objects.some(o=>o.kind==='civilian'&&o.state==='following');
  let target=gate,label='Extraction gate',kind='gate',threshold=5;
  if(e.kind==='guide'){
    if(mode==='defend'){label='Gate not required · Relief relay objective';}
    else if(s.extraction){label='Extraction gate open';}
    else if(following){label='Escort to evacuation gate';}
    else{label='Gate · Objective pending';}
  }else if(mode==='defend'){
    target=s.beacon;kind='relay';label='Relief beacon';threshold=11;
  }else if(mode==='boss'&&s.boss?.hp>0){
    target=s.boss;kind='challenge';label='Fictional automaton objective';threshold=null;
  }else if(following){
    label='Escort to evacuation gate';
  }else if(!s.extraction){
    const waiting=s.objects.filter(o=>o.state==='waiting'&&o.kind===(mode==='collect'?'data':'civilian'));
    if(waiting.length){
      target=waiting.reduce((a,b)=>distance(s.player,a)<=distance(s.player,b)?a:b);
      kind=mode==='collect'?'module':'contact';label=mode==='collect'?'Data module':'Survivor contact';threshold=4;
    }
  }
  const range=distance(s.player,target);
  return {kind,label,direction:boundedDirection(s.player,target),range:Math.ceil(range),
    inReach:threshold===null?null:range<threshold};
}
function boundedDirection(from,to){
  const dx=to.x-from.x,dz=to.z-from.z;
  if(Math.hypot(dx,dz)<1)return 'here';
  return ['N','NE','E','SE','S','SW','W','NW'][((Math.round(Math.atan2(dx,-dz)/(Math.PI/4))%8)+8)%8];
}
// Trace Gloves performs optional inspection of already-secured fictional
// arena objects. It reads only game state, never real devices or data;
// inspection does not affect access, objectives, actors or extraction.
const TRACE_RANGE=4, TRACE_REWARD=45;
function traceStatus(s){
 if(s.inventory?.id!=='trace-gloves')return null;
 const inv=s.inventory,compatible=s.episode.mode==='collect';
 const eligible=compatible?s.objects.filter(o=>o.kind==='data'&&o.state==='secured'&&!inv.moduleChecks.includes(o.id)):[];
 const nearest=eligible.reduce((best,o)=>!best||distance(s.player,o)<distance(s.player,best)?o:best,null);
 const range=nearest?distance(s.player,nearest):null;
 return {compatible,checked:inv.moduleChecks.length,total:compatible?itemFor(inv.id).charges:0,
  target:nearest?.id??null,inRange:range!==null&&range<=TRACE_RANGE,
  range:range===null?null:Math.ceil(range),direction:nearest?boundedDirection(s.player,nearest):null};
}
function traceReadiness(s){
 const v=traceStatus(s);
 const blocked=(code,reason,hint)=>({available:false,code,reason,hint});
 if(!v.compatible)return blocked('collection-only','Trace Gloves are usable only in collection episodes.','Trace Gloves · Collection chapters only');
 if(!(s.player.hp>0))return blocked('player-down','Trace Gloves require an active player.','Trace Gloves · Player down');
 const summary='Trace inspections '+v.checked+'/'+v.total;
 if(!v.target)return blocked('no-module','Secure another fictional module first.',summary+' · Secure a module first');
 if(!v.inRange)return blocked('module-range','Move within four arena units of a secured module.',summary+' · Secured module · '+v.direction+' · '+v.range+' arena units');
 return {available:true,code:'ready',reason:'',hint:summary+' · Inspection ready'};
}
// Sable Kit affects only the authored relief beacon's game integrity
// counter. No real infrastructure, tools, repair procedure or access.
const RELAY_REPAIR_RANGE=5, RELAY_REPAIR_GAIN=24;
function relayRepairStatus(s){
 if(s.inventory?.id!=='sable-kit')return null;
 const compatible=s.episode.mode==='defend',relay=compatible?s.beacon:null;
 const integrity=Number.isFinite(relay?.hp)?relay.hp:null;
 const range=relay?distance(s.player,relay):null;
 return {compatible,integrity,range:range===null?null:Math.ceil(range),
  direction:relay?boundedDirection(s.player,relay):null,inRange:range!==null&&range<=RELAY_REPAIR_RANGE,
  restoration:integrity>0&&integrity<100?Math.min(RELAY_REPAIR_GAIN,100-integrity):0};
}
function relayRepairReadiness(s){
 const r=relayRepairStatus(s),blocked=(code,reason,hint=reason)=>({available:false,code,reason,hint});
 if(!r.compatible)return blocked('relay-only','Sable Kit is usable only in relief relay chapters.');
 if(!(s.player.hp>0))return blocked('player-down','Sable Kit requires an active player.');
 if(!(r.integrity>0))return blocked('relay-offline','A failed relief beacon cannot be restored.');
 if(!r.restoration)return blocked('relay-full','Relief beacon integrity is already full.');
 const label='Relief beacon · '+Math.ceil(r.integrity)+'% integrity';
 if(!r.inRange)return blocked('relay-range','Move within five arena units of the relief beacon.',
  label+' · '+r.direction+' · '+r.range+' arena units');
 return {available:true,code:'ready',reason:'',hint:label+' · Restore '+receiptAmount(r.restoration)+' game integrity'};
}
// Only the two existing fictional team actors are involved. This is a
// text alternative to interpreting the arena radar, not a locator network.
const companionNearby=s=>distance(s.player,s.ally)<3;
function rendezvousGuide(s){
  const down=s.ally.hp<=0, label=down?'Companion down':'Companion';
  if(companionNearby(s))return label+' · Nearby'+(down?' · Stay close to assist':'');
  return label+' · '+boundedDirection(s.player,s.ally)+' · '+Math.ceil(distance(s.player,s.ally))+' arena units';
}
// Caretaker records optional check-ins with existing fictional actors only.
// It neither contacts waiting survivors nor changes their AI, health, location
// or objective state. A recipient may be checked in exactly once per attempt.
const CARE_RANGE=4.5, CARE_REWARD=30;
function caretakerStatus(s){
 if(s.inventory?.id!=='caretaker')return null;
 const inv=s.inventory,checked=inv.checkIns;
 const survivors=s.objects.filter(o=>o.kind==='civilian');
 const recipients=[
  ...(s.ally.hp>0?[{id:'companion',name:'Companion',actor:s.ally}]:[]),
  ...survivors.filter(o=>o.state==='following').map(o=>({id:'civilian:'+o.id,name:'Escorted survivor',actor:o}))
 ].filter(o=>!checked.includes(o.id));
 const nearest=recipients.reduce((best,p)=>!best||distance(s.player,p.actor)<distance(s.player,best.actor)?p:best,null);
 const range=nearest?distance(s.player,nearest.actor):null;
 return {checked:checked.length,limit:Math.min(itemFor(inv.id).charges,1+survivors.length),
  target:nearest?.id??null,name:nearest?.name??null,inRange:range!==null&&range<=CARE_RANGE,
  range:range===null?null:Math.ceil(range),direction:nearest?boundedDirection(s.player,nearest.actor):null,
  waiting:survivors.some(o=>o.state==='waiting')};
}
function caretakerReadiness(s){
 const care=caretakerStatus(s),summary='Care '+care.checked+'/'+care.limit;
 if(!(s.player.hp>0))return {available:false,code:'player-down',reason:'Caretaker requires an active player.',hint:summary};
 if(care.checked>=care.limit)return {available:false,code:'care-complete',reason:'All available Caretaker check-ins recorded.',hint:summary+' · Complete'};
 if(!care.target)return {available:false,code:'care-awaiting',reason:'No unchecked living teammate or contacted survivor is available.',
  hint:summary+' · '+(care.waiting?'Contact a survivor first':'No unchecked recipient')};
 if(!care.inRange)return {available:false,code:'care-range',reason:'Move within 4.5 arena units of the indicated recipient.',
  hint:summary+' · '+care.name+' · '+care.direction+' · '+care.range+' units'};
 return {available:true,code:'ready',reason:'',hint:summary+' · '+care.name+' in reach · +30 pts'};
}
// Float Petal converts the existing original buoy design into an abstract
// escort-status beacon. Only already-contacted fictional survivors are
// examined; no external sensors, communications, routes, or coordinates.
const PETAL_WINDOW=8, PETAL_GROUP_RANGE=6;
function petalGroup(s){
 const people=s.objects.filter(o=>o.kind==='civilian');
 const group=people.filter(o=>o.state==='following');
 let separated=0;
 for(const person of group)if(distance(s.player,person)>PETAL_GROUP_RANGE)separated++;
 return {following:group.length,separated,safe:people.filter(o=>o.state==='secured').length,total:people.length};
}
function petalReadiness(s){
 if(!utilityChapterFit(itemFor('float'),s.episode).compatible)
  return {available:false,code:'escort-only',reason:'Float Petal is for rescue and escort chapters.',hint:'Choose Float Petal for survivor chapters.'};
 if(!(s.player.hp>0))return {available:false,code:'player-down',reason:'Float Petal requires an active player.',hint:''};
 const group=petalGroup(s);
 if(group.safe===group.total)return {available:false,code:'escort-complete',reason:'All survivors are safe.',hint:'All survivors safe.'};
 if(!group.following)return {available:false,code:'no-escort',reason:'Contact a survivor before activating Float Petal.',hint:'Contact a survivor first.'};
 return {available:true,code:'ready',reason:'',hint:'Float Petal ready · 8s escort-group status'};
}
function petalGuide(s){
 const group=petalGroup(s);
 if(group.safe===group.total)return 'Float Petal · All '+group.total+' safe';
 const separation=group.following?group.separated?group.separated+' separated':'Group together':'No active escort';
 return 'Escort '+group.following+' · '+separation+' · '+group.safe+'/'+group.total+' safe';
}
// Shared read-only readiness contract: the HUD and activation path use the
// same rules so a contextual restriction cannot look like an available charge.
function healingTarget(s){
  const {player,ally}=s;
  const playerEligible=player.hp>0&&player.hp<100;
  const allyEligible=ally.hp>0&&ally.hp<100&&distance(player,ally)<=5;
  if(playerEligible&&(!allyEligible||player.hp<=ally.hp))return player;
  return allyEligible?ally:null;
}
// The Triage Arc is an abstract cooperation bonus. It uses only the two
// existing game actors and game health points; it cannot revive or heal
// objectives, civilians or remote teammates.
function triageRestorations(s){
 const {player,ally}=s;
 return [['You',player],['Companion',ally]].filter(([,target])=>
  target.hp>0&&target.hp<100&&(target===player||distance(player,target)<=5)
 ).map(([name,target])=>({name,target,amount:Math.min(16,100-target.hp)}));
}
// A limited, fictional companion recovery alternative to the free close-range
// campaign recovery. No treatment procedure or player resurrection is modeled.
const MEDSLING_RANGE=5, MEDSLING_HEALTH=20;
function medslingReadiness(s){
 if(!(s.player.hp>0))return {available:false,code:'player-down',reason:'MedSling cannot recover the player.',hint:''};
 if(s.ally.hp!==0)return {available:false,code:'companion-standing',reason:'Companion is not down.',hint:'MedSling: needs a downed companion.'};
 const range=distance(s.player,s.ally);
 if(!(range<=MEDSLING_RANGE))return {available:false,code:'companion-range',reason:'Move within five arena units of your companion.',
  hint:'MedSling · Companion down · '+boundedDirection(s.player,s.ally)+' · '+Math.ceil(range)+' arena units'};
 return {available:true,code:'ready',reason:'',hint:'MedSling ready · Recover companion to '+MEDSLING_HEALTH+' game health'};
}
// Game-only companion protection. Absolute simulation time freezes naturally
// when paused; no real material, equipment or defensive procedures are modeled.
const GUARD_RANGE=5, GUARD_WINDOW=4;
export function companionGuardActive(s){
 const e=s?.inventory?.effect;
 return s?.inventory?.id==='bridge-guard'&&e?.kind==='companion-guard'&&
   e.until>s.time&&s.ally.hp>0;
}
function bridgeGuardReadiness(s){
 if(!(s.player.hp>0))return {available:false,code:'player-down',reason:'Bridge Guard requires an active player.',hint:'Bridge Guard · Player down'};
 if(!(s.ally.hp>0))return {available:false,code:'companion-down',reason:'Bridge Guard cannot recover a downed companion.',hint:'Bridge Guard · Companion down'};
 const range=distance(s.player,s.ally);
 if(!(range<=GUARD_RANGE))return {available:false,code:'companion-range',reason:'Move within five arena units of your companion.',
  hint:'Bridge Guard · Companion · '+boundedDirection(s.player,s.ally)+' · '+Math.ceil(range)+' units'};
 return {available:true,code:'ready',reason:'',hint:'Bridge Guard ready · Companion protection for '+GUARD_WINDOW+'s'};
}
const triageLabel=targets=>targets.map(({name,amount})=>name+' +'+Number(amount.toFixed(1))).join(' · ');
export function utilityAvailability(s){
  const inv=s?.inventory,item=itemFor(inv?.id);
  const blocked=(code,reason,hint='')=>({available:false,code,reason,hint});
  if(s?.status!=='playing'||!item||item.ready!=='utility')return blocked('inactive','Utility unavailable.');
  // Starting a puzzle consumes a charge; matching its symbols does not.
  if(item.effect==='glyph'&&glyphState(s))return {available:true,code:'matching',reason:'',hint:''};
  if(item.effect==='care-checkin'){const care=caretakerStatus(s);if(care.checked>=care.limit)return caretakerReadiness(s);}
  if(item.effect==='module-check'&&s.episode.mode!=='collect')return traceReadiness(s);
  if(item.effect==='relay-repair'&&s.episode.mode!=='defend')return relayRepairReadiness(s);
  if(inv.charges<=0)return blocked('empty','No charges remaining this attempt.');
  if(s.time<inv.nextAt)return blocked('cooldown','Utility on cooldown.');
  if(item.effect==='companion-recovery')return medslingReadiness(s);
  if(item.effect==='companion-guard')return bridgeGuardReadiness(s);
  if(item.effect==='care-checkin')return caretakerReadiness(s);
  if(item.effect==='escort-beacon')return petalReadiness(s);
  if(item.effect==='module-check')return traceReadiness(s);
  if(item.effect==='relay-repair')return relayRepairReadiness(s);
  if(item.effect==='heal'&&!healingTarget(s))return blocked('no-injury','No injured teammate in reach.','Needs an injured teammate in reach.');
  if(item.effect==='triage'){
    const targets=triageRestorations(s);
    if(!targets.length)return blocked('no-injury','No injured teammate in reach.','Triage Arc: needs a living, injured teammate in reach.');
    return {available:true,code:'ready',reason:'',hint:'Triage ready · '+triageLabel(targets)+' simulated health'};
  }
  if(item.effect==='reserve'){
    if(s.shield>25)return blocked('reserve-high','Emergency reserve requires shield at 25% or less.','Field Grid: available at 25% shield or less.');
    if(s.shieldActive>0)return blocked('field-active','Wait for the active protective field to expire.','Field Grid: wait for the active field to expire.');
    return {available:true,code:'ready',reason:'',hint:'Field Grid ready · +55 shield points'};
  }
  if(item.effect==='shelter'){
    if(s.player.hp<=0)return blocked('player-down','Shelter Arc cannot revive a downed player.');
    const site=shelterContext(s);
    if(!site.inRange)return blocked('shelter-range','Shelter Arc: move to '+site.name+'.',
      'Shelter Arc · '+site.name+' · '+site.direction+' · '+site.range+' arena units');
    if(s.shieldActive>0)return blocked('field-active','Wait for the active protective field to expire.','Shelter Arc: wait for the active field to expire.');
    if(!site.health&&!site.shield)return blocked('full-reserves','Personal health and shield are full.','Shelter Arc · '+site.name+' · reserves full');
    return {available:true,code:'ready',reason:'',hint:'Shelter Arc · '+site.name+' · '+shelterGainLabel(site)};
  }
  if(item.effect==='relay'&&s.shield>=100)return blocked('full-shield','Shield energy is already full.','Shield reserve full.');
  if(item.effect==='rendezvous'&&s.ally.hp>0&&companionNearby(s))return blocked('companion-near','Companion is already nearby.','Companion is already nearby.');
  if((item.effect==='barrier'||item.effect==='decoy')&&s.shieldActive>0)return blocked('field-active','Protective field already active.','Protective field active.');
  if(item.effect==='archive'){
    const archive=archiveStatus(s);
    if(!archive?.ready)return blocked('archive-awaiting',archive?.next?'Storybox: complete the next milestone first.':'Storybox archive complete.',archiveGuide(s));
    return {available:true,code:'ready',reason:'',hint:archiveGuide(s)};
  }
  if(item.effect==='supply'){
    const supply=nextSupply(s);
    if(!supply?.inRange)return blocked('supply-range',supply?.name?'Supply Loom: move to '+supply.name+'.':'Both relief deliveries complete.');
  }
  return {available:true,code:'ready',reason:'',hint:''};
}
// Attempt-local accounting: record only synchronous positive changes from a
// successful utility activation, never passive regeneration, mission score,
// speculative damage prevention, or externally persisted data.
function utilityImpact(s){return {playerHealth:s.player.hp,companionHealth:s.ally.hp,shield:s.shield,points:s.score};}
function recordUtilityImpact(s,before,{pattern=false,recovery=false}={}){
  const receipt=s.inventory.receipt,after=utilityImpact(s);
  for(const key of Object.keys(before)){
    // Recovery is counted separately, not as ordinary companion healing.
    if(recovery&&key==='companionHealth')continue;
    receipt[key]+=Math.max(0,after[key]-before[key]);
  }
  if(pattern)receipt.patterns++;
  if(recovery)receipt.recoveries++;
}
const receiptAmount=n=>n>0&&n<.1?'less than 0.1':String(Math.round(n*10)/10);
export function utilityDebrief(s){
  if(!['complete','failed'].includes(s?.status))return null;
  const inv=s.inventory,item=itemFor(inv?.id);
  if(item?.ready!=='utility'||!inv.receipt)return null;
  const fit=utilityChapterFit(item,s.episode),care=item.effect==='care-checkin';
  const used=fit.compatible?(care?inv.checkIns.length:item.charges-inv.charges):0;
  const noun=care?'check-in':'charge',capacity=fit.capacity;
  const count=fit.compatible?used+'/'+capacity+' '+noun+(capacity===1?'':'s')+' used':'Not usable in this episode';
  const receipt=inv.receipt,benefits=[];
  if(receipt.playerHealth>0)benefits.push('Your health restored: '+receiptAmount(receipt.playerHealth));
  if(receipt.companionHealth>0)benefits.push('Companion health restored: '+receiptAmount(receipt.companionHealth));
  if(receipt.relayIntegrity>0)benefits.push('Relief beacon integrity restored: '+receiptAmount(receipt.relayIntegrity));
  if(receipt.shield>0)benefits.push('Shield restored: '+receiptAmount(receipt.shield));
  if(receipt.recoveries>0)benefits.push('Companion recoveries: '+receipt.recoveries);
  if(item.effect==='glyph'&&used>0)benefits.push('Archive patterns completed: '+receipt.patterns);
  if(item.effect==='module-check'&&used>0)benefits.push('Fictional module inspections: '+inv.moduleChecks.length);
  if(receipt.points>0)benefits.push('Optional utility points: +'+receipt.points);
  // The active effect, if any, ends with the attempt. A spent charge is not
  // proof of an objective cleared or of damage actually prevented.
  return {name:item.name,compatible:fit.compatible,used,capacity,summary:item.name+' · '+count,
    detail:benefits.join(' · ')};
}
export function useUtility(s) {
  const readiness=utilityAvailability(s);
  if(!readiness.available)return {ok:false,reason:readiness.reason};
  const inv=s.inventory,item=itemFor(inv.id);
  // A live puzzle continues even when its last starting charge was spent.
  // The remaining cooldown blocks a new puzzle, not matching symbols in this one.
  const glyph=item.effect==='glyph'?glyphState(s):null;
  if(glyph){
    if(glyph.dial!==glyph.target)return {ok:false,reason:'Glyph Key: wait for '+glyph.target+' on the dial.'};
    inv.effect.matched++;
    inv.activatedAt=s.time;
    if(inv.effect.matched===GLYPHS.length){
      const before=utilityImpact(s);inv.effect=null;s.score+=100;recordUtilityImpact(s,before,{pattern:true});
      return {ok:true,reason:'Glyph Key: archive pattern recovered · +100 points.'};
    }
    return {ok:true,reason:'Glyph Key: '+inv.effect.matched+'/3 symbols matched.'};
  }
  const before=utilityImpact(s);
  let message='',effect=null;
  if(item.effect==='relay-repair'){
    const gain=relayRepairStatus(s).restoration,old=s.beacon.hp;
    s.beacon.hp=Math.min(100,old+gain);
    const restored=s.beacon.hp-old;
    inv.receipt.relayIntegrity+=restored;
    message='Sable Kit: +'+receiptAmount(restored)+' relief beacon integrity.';
  }else if(item.effect==='module-check'){
    const v=traceStatus(s);
    inv.moduleChecks.push(v.target);s.score+=TRACE_REWARD;
    message='Trace Gloves: fictional module inspected · +'+TRACE_REWARD+' points.';
  }else if(item.effect==='care-checkin'){
    const care=caretakerStatus(s);
    inv.checkIns.push(care.target);s.score+=CARE_REWARD;
    message='Care check-in +'+CARE_REWARD+' pts';
  }else if(item.effect==='escort-beacon'){
    effect={kind:'escort-beacon',until:s.time+PETAL_WINDOW};
    message='Float Petal: escort-group beacon active.';
  }else if(item.effect==='companion-guard'){
    effect={kind:'companion-guard',until:s.time+GUARD_WINDOW};
    message='Companion guard active · 4s';
  }else if(item.effect==='companion-recovery'){
    s.ally.hp=MEDSLING_HEALTH;
    // Newer campaign recovery builds track a separate progress meter.
    // Reset that existing field without adding it to older save/state shapes.
    if(Object.hasOwn(s.ally,'reviveProgress'))s.ally.reviveProgress=0;
    message='Companion +'+MEDSLING_HEALTH+' HP';
  }else if(item.effect==='heal'){
    const target=healingTarget(s);target.hp=Math.min(100,target.hp+25);message='Mender Pod: teammate restored.';
  }else if(item.effect==='triage'){
    const targets=triageRestorations(s);
    for(const {target,amount} of targets)target.hp=Math.min(100,target.hp+amount);
    message='Triage Arc: '+triageLabel(targets)+' simulated health.';
  }else if(item.effect==='reserve'){
    s.shield=Math.min(100,s.shield+55);message='Field Grid: +55 simulated shield points.';
  }else if(item.effect==='shelter'){
    const site=shelterContext(s);
    s.player.hp=Math.min(100,s.player.hp+site.health);s.shield=Math.min(100,s.shield+site.shield);
    message='Shelter Arc: '+shelterGainLabel(site)+' at '+site.name+'.';
  }else if(item.effect==='relay'){
    s.shield=Math.min(100,s.shield+30);message='Whisper Bead: shield reserve restored.';
  }else if(item.effect==='barrier'||item.effect==='decoy'){
    s.shieldActive=item.effect==='barrier'?3:1.5;message=item.name+': protective shimmer active.';
    effect={kind:item.effect,until:s.time+s.shieldActive};
  }else if(item.effect==='scan'){
    effect={kind:'scan',until:s.time+6};message='Iris Compass: objective guide active.';
  }else if(item.effect==='survey'){
    effect={kind:'survey',until:s.time+8};message='Glimpse Tile: fictional scene report active.';
  }else if(item.effect==='rendezvous'){
    effect={kind:'rendezvous',until:s.time+10};message='Relay Crown: companion guide active.';
  }else if(item.effect==='glyph'){
    // An invented 3-symbol matching game; not a simulation of security/access systems.
    const offset=(s.episode.id+inv.charges)%GLYPHS.length;
    effect={kind:'glyph',started:s.time,until:s.time+GLYPH_WINDOW,offset,matched:0};
    message='Glyph Key: match the target when it appears on the dial.';
  }else if(item.effect==='archive'){
    const next=archiveMilestones(s).find(m=>!inv.entries.some(e=>e.id===m.id));
    if(!next?.ready)return {ok:false,reason:'Storybox: no new milestone.'};
    inv.entries.push({id:next.id,label:next.label,at:Math.floor(s.time)});
    s.score+=ARCHIVE_REWARD;
    message='Storybox: '+next.label+' archived · +'+ARCHIVE_REWARD+' points.';
  }else if(item.effect==='supply'){
    const supply=nextSupply(s);
    inv.deliveries.push(supply.target);s.score+=75;
    message='Supply Loom: '+supply.name+' supplied · +75 points.';
  }else if(item.effect==='guide'){
    effect={kind:'guide',until:s.time+8};message='Lifeline Beacon: evacuation guide active.';
  }else return {ok:false,reason:'Utility not implemented.'};
  inv.charges--;inv.nextAt=s.time+item.cooldown;inv.activatedAt=s.time;inv.effect=effect;
  recordUtilityImpact(s,before,{recovery:item.effect==='companion-recovery'});
  return {ok:true,reason:message};
}
// Glimpse reports only the authored arena's current game state. Count each
// object once and use chapter-specific labels; do not touch the mission,
// reveal a position, retain a recording, or access a real camera.
function glimpseReport(s){
  const mode=s.episode.mode;
  if(mode==='defend')
    return 'Relay: '+Math.floor(s.progress)+'/'+s.episode.count+'s · Beacon '+Math.round(s.beacon.hp)+'%';
  if(mode==='boss')
    return s.boss?.hp>0?'Automaton active · Integrity '+Math.ceil(100*s.boss.hp/s.boss.maxHp)+'%':'Automaton disabled · Extraction';
  let total=0,waiting=0,following=0,secured=0;
  const kind=mode==='collect'?'data':'civilian';
  for(const object of s.objects){
    if(object.kind!==kind)continue;
    total++;
    if(object.state==='secured')secured++;
    else if(object.state==='following')following++;
    else if(object.state==='waiting')waiting++;
  }
  if(mode==='collect')return 'Modules: '+secured+'/'+total+' secured · '+(total-secured)+' remaining';
  return 'Survivors: '+waiting+' waiting · '+following+' following · '+secured+'/'+total+' safe';
}
export function utilityGuide(s) {
  if(s.inventory?.id==='storybox')return archiveGuide(s);
  if(s.inventory?.id==='sable-kit'){
    const r=relayRepairStatus(s);
    if(!r.compatible)return relayRepairReadiness(s).hint;
    if(s.inventory.charges<=0)return 'Sable Kit · Repair capacity used';
    if(s.time<s.inventory.nextAt)return 'Sable Kit · Relief beacon '+Math.ceil(r.integrity??0)+'% · Cooldown';
    return relayRepairReadiness(s).hint;
  }
  if(s.inventory?.id==='trace-gloves'){
    const v=traceStatus(s),summary='Trace inspections '+v.checked+'/'+v.total;
    if(!v.compatible)return traceReadiness(s).hint;
    if(v.checked>=v.total)return summary+' · Complete';
    if(s.time<s.inventory.nextAt)return summary+' · Cooldown';
    return traceReadiness(s).hint;
  }
  if(s.inventory?.id==='caretaker'){
    const care=caretakerStatus(s),summary='Care '+care.checked+'/'+care.limit;
    if(care.checked>=care.limit)return summary+' · Complete';
    if(s.time<s.inventory.nextAt)return summary+' · Cooldown';
    return caretakerReadiness(s).hint;
  }
  const supply=nextSupply(s);
  if(supply){
    const progress='Relief deliveries '+supply.delivered+'/'+supply.total;
    return supply.target?progress+' · '+supply.name+' · '+(supply.inRange?'In reach':supply.direction+' · '+supply.range+' arena units'):progress+' · Complete';
  }
  const effect=s.inventory?.effect;
  if(!effect)return '';
  if(effect.kind==='glyph'){
    const g=glyphState(s);
    return g?'Glyph '+(g.matched+1)+'/3 · Target: '+g.target+' · Dial: '+g.dial+' · '+g.remaining+'s'+(g.dial===g.target?' · MATCH NOW':''):(s.time<s.inventory.nextAt?'Glyph sequence expired.':'');
  }
  if(effect.until<=s.time)return '';
  if(effect.kind==='rendezvous')return rendezvousGuide(s);
  if(effect.kind==='escort-beacon')return petalGuide(s);
  if(effect.kind==='companion-guard')return companionGuardActive(s)?'Companion guard · Half pulse damage · '+Math.ceil(effect.until-s.time)+'s':'';
  if(effect.kind==='survey')return glimpseReport(s);
  if(effect.kind==='scan'||effect.kind==='guide'){
    const nav=navigationStatus(s);
    if(!nav)return '';
    return (effect.kind==='guide'?'Evacuation':'Objective')+' · '+nav.label+' · '+nav.direction+' · '+nav.range+' arena unit'+(nav.range===1?'':'s')+
      (nav.inReach?' · In reach':'');
  }
  return '';
}



