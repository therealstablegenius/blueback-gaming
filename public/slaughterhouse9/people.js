// Compact SH9 roster. IDs follow the original SH9-0000…2999 order.
// Names, hashes and seeds are verbatim. GPS uses microdegrees, the mask
// uses hundredths and personality scores use thousandths. All other strings
// are indexed once in the dictionary, including the supplied dialogue.
import {ENTITY_COUNT,SENTIENCE_STRIDE,SentientEntityPool3000} from './pool.js';

function expand(row,i,d){
  if(!Array.isArray(row)||row.length!==26)throw Error('Invalid SH9 roster row');
  const [uid_hash,name,category,archetype,faction,level,lat,lon,lod,tint,hair,coat,damage,mask,
    courage,aggression,trust,loyalty,curiosity,threshold,drive,moral,infection,memory_seed,voice,line]=row;
  return {
    id:'SH9-'+String(i).padStart(4,'0'),uid_hash,name,category:d.category[category],
    archetype:d.archetype[archetype],faction:d.faction[faction],level,gps:{lat:lat/1e6,lon:lon/1e6},
    visuals:{
      lod_profile:d.lod_profile[lod],skin_sss_tint:d.skin_sss_tint[tint],hair_groom:d.hair_groom[hair],
      wardrobe:d.wardrobe[coat],damage_state:d.damage_state[damage],blood_dirt_mask:mask/100
    },
    sentience:{
      courage:courage/1e3,aggression:aggression/1e3,trust:trust/1e3,loyalty:loyalty/1e3,
      curiosity:curiosity/1e3,fear_threshold:threshold/1e3,goal_drive:d.goal_drive[drive],
      moral_alignment:d.moral_alignment[moral],infection_stage:infection/1e3,memory_seed,
      voice_profile:d.voice_profile[voice],dialogue_line:d.dialogue_line[line]
    }
  };
}

// Reconstruct the original visual metadata lazily without sending thousands
// of copies. No runtime image requests.
export function pbrPrompt(entity){
  const v=entity.visuals;
  return 'Photorealistic 3D character render, '+entity.archetype+', '+entity.name+', '+v.wardrobe+
    ', hair: '+v.hair_groom+', skin SSS: '+v.skin_sss_tint+', damage: '+v.damage_state+
    ', dirt/blood mask: '+(v.blood_dirt_mask===1?'1.0':v.blood_dirt_mask)+', 52 ARKit facial blendshapes, ACES filmic lighting, Kansas City limestone cave fog, 8K PBR textures';
}
function kindOf(entity) {
  if(entity.archetype.endsWith('Tiger'))return 'Tiger';
  if(entity.archetype.endsWith('Goat'))return 'Goat';
  if(entity.archetype.endsWith('Crow'))return 'Crow';
  return 'Walker';
}
const deck=()=>({list:[],cursor:0});
function next(d){const i=d.list[d.cursor];d.cursor=(d.cursor+1)%d.list.length;return i;}
// Cycle through the six recorded calls and the local profiles that own them.
const firstCall=[0,0,4,1,4,1,2,2,3,5];
export function hydratePeople(data,blueback=null){
  if(data?.v!==1||data.rows?.length!==ENTITY_COUNT)throw Error('SH9 needs exactly 3,000 profiles');
  const entities=data.rows.map((row,i)=>expand(row,i,data.dict));
  const pool=new SentientEntityPool3000();
  pool.hydrate(entities);
  pool.step(0);
  const calls=data.dict.dialogue_line.filter(s=>!s.startsWith('['));
  const byAct=Array.from({length:10},(_,act)=>({
    members:[],npc:0,infected:0,lines:calls.map(deck),call:firstCall[act],
    animals:{Walker:deck(),Goat:deck(),Tiger:deck(),Crow:deck()}
  }));
  const indices=Array.from(entities.keys());
  indices.sort((i,j)=>entities[i].sentience.memory_seed-entities[j].sentience.memory_seed);
  let zombies=0;
  for(const i of indices){
    const e=entities[i],part=byAct[e.level];
    if(!part||e.level===0||!Number.isFinite(e.gps.lat)||!Number.isFinite(e.gps.lon))throw Error('Bad SH9 location');
    part.members.push(i);
    if(e.category==='zombie'){
      part.animals[kindOf(e)].list.push(i);
      part.infected++;zombies++;
    }else if(e.category==='npc'){
      part.lines[calls.indexOf(e.sentience.dialogue_line)].list.push(i);
      part.npc++;
    }else throw Error('Unknown SH9 entity category');
  }
  if(zombies!==1500||new Set(entities.map(e=>e.uid_hash)).size!==ENTITY_COUNT)
    throw Error('SH9 entity roster mismatch');
  // The upload has one zoo species per act. A missing species can cross in
  // from the closest numbered act. Never overwrite its home GPS.
  const byDistance=Array.from({length:10},(_,a)=>[1,2,3,4,5,6,7,8,9].sort((x,y)=>Math.abs(a-x)-Math.abs(a-y)));
  function pick(act,kind){
    const visitor=blueback?.pick(act,kind);
    if(visitor)return visitor;
    for(const area of byDistance[act]||[]){
      const d=byAct[area].animals[kind];
      if(!d?.list?.length)continue;
      const i=next(d),entity=entities[i],o=i*SENTIENCE_STRIDE;
      // Keep pursuit adjustments small to preserve the reaction windows.
      return {entity,index:i,pace(){
        const p=pool.state;
        return .953+.075*p[o+1]+.018*p[o+5]-.084*p[o+3]-.026*(1-p[o+4]);
      }};
    }
    return null;
  }
  let last='';
  function line(act){
    const extra=blueback?.line(act);
    if(extra)return extra;
    const part=byAct[act];
    if(!part)return '';
    for(let j=0;j<calls.length;j++){
      const n=part.call,d=part.lines[n];
      part.call=(part.call+1)%calls.length;
      if(!d.list.length||calls[n]===last)continue;
      const i=next(d),speaker=entities[i];
      last=speaker.sentience.dialogue_line;
      const quiet=pool.state[i*SENTIENCE_STRIDE+3]>speaker.sentience.fear_threshold;
      return speaker.name+(quiet?' (whispering)':'')+' — '+last;
    }
    return '';
  }
  function summary(act){
    const part=byAct[act];if(!part)return '';
    let fleeing=0;
    for(const i of part.members) if(!pool.isZombie[i]&&pool.goalId[i]===1)fleeing++;
    const more=blueback?.counts(act);
    const count=(ENTITY_COUNT+(blueback?.actors.length||0)).toLocaleString('en-US');
    return count+' / 6,000 loaded · Here '+(part.npc+(more?.npc||0))+' NPCs / '+(part.infected+(more?.infected||0))+' infected'+(fleeing?' · '+fleeing+' fleeing':'');
  }
  return {pool,entities,blueback,pick,line,summary,available:true,step(dt,fire,noise){
    pool.step(dt,fire,noise);
    blueback?.step(dt,fire,noise);
  }};
}

const pending=new Map();
export async function loadPeople(act=1){
  if(!pending.has(act))pending.set(act,(async()=>{
    const response=await fetch(new URL('./people.json',import.meta.url));
    if(!response.ok)throw Error('SH9 roster HTTP '+response.status);
    const data=await response.json();
    const second=await import('./blueback.js').then(m=>m.loadBlueback(act)).catch(()=>null);
    return hydratePeople(data,second);
  })());
  try{return await pending.get(act);}
  catch{
    // Keep combat playable if this optional data asset is temporarily absent.
    pending.delete(act);
    return {available:false,step(){},line(){return '';},pick(){return null;},summary(){return 'Roster unavailable';}};
  }
}
