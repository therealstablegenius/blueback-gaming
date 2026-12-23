// Browser adapter for the supplied Blueback 2.0 cast. Assign file order
// round-robin to the nine acts, keeping the original district anchors intact.
// Bond names resolve from this chunk even if the other act is unavailable.
const bondNames=new WeakMap();
const clamp=x=>Math.max(0,Math.min(100,x));
function unpack(row,d){
  const [id,parts,type,role,f,age_at_turn_or_current,b,s,e,h,outfit,
    STR,DEX,CON,INT,WIS,CHA,PERCEPTION,WILL,hp,pace,traits,phobia,aim,
    rage,sorrow,hunger,moral_inhibition,p,q,r,u,v,w,tree,home_anchor,infection_stage,loot,unique_hash,links]=row;
  const class_or_role=d.roles[role],faction=d.factions[f],speed=d.speed[pace],personality=traits.map(t=>d.traits[t]);
  const fear=d.fears[phobia],goal=d.goals[aim],loot_or_trade=d.loot[loot];
  const build=d.build[b],skin=d.skin[s],eyes=d.eyes[e],hair=d.hair[h];
  const fullName=arr=>arr.map(i=>d.names[i]).join(' ');
  const name=fullName(parts),district=home_anchor.split(' - ')[0];
  const dialogue_topics={
    greeting:d.lines[p].replaceAll('{name}',d.names[parts[0]]),
    world:d.lines[q]+'. '+d.lines[r].replaceAll('{district}',district),
    fear:d.lines[u].replaceAll('{fear}',fear).replaceAll('{role}',class_or_role),
    faction:d.lines[v],goal:"Don't make me forget "+goal+'.',
    parting:d.lines[w].replaceAll('{district}',district)
  };
  const bonds=links.map(([id,index,...tokens])=>{
    const b={id,relation:d.relations[index]};bondNames.set(b,fullName(tokens));return b;
  });
  return {id,name,type,class_or_role,faction,age_at_turn_or_current,
    appearance_photorealistic:{build,skin,eyes,hair,get prompt(){
      return 'Photorealistic full-body character, '+[name,age_at_turn_or_current+' years old',
        build,skin,eyes,hair,d.outfit[outfit]].join(', ')+' -- Blueback Gaming NPC #'+id.slice(4);
    }},
    stats:{STR,DEX,CON,INT,WIS,CHA,PERCEPTION,WILL},hp,speed,personality,fear,goal,
    semi_soul_sentient_core:{
      tier:'Tier 3 - Wake-on-Talk Full',
      consciousness_model:'persistent identity + emotional state machine + long-term memory per character',
      self_model:'I am '+name+'. I remember who I was. I fear '+fear+'.',
      emotions:{rage,sorrow,hunger,trust_player:0},
      memory:{remembers_player:true,memory_file:'memory/'+id.toLowerCase()+'.json',
        learns_from_dialogue:true,persistent_across_sessions:true},
      goals_active:[goal],moral_inhibition
    },
    dialogue_seed:Object.values(dialogue_topics),dialogue_topics,bonds,pack_version:'2.0',
    behaviour_tree:[...d.trees[tree]],home_anchor,infection_stage,loot_or_trade,unique_hash
  };
}

// A local encounter count per ID, not a transcript. A private browsing mode
// may disable storage. In that case the in-memory record lasts for this page.
function recall(scope){
  const key='sh9.blueback.encounters.v1.'+scope;
  const data={visits:{},last:{},offsets:{}};
  try{
    const stored=JSON.parse(localStorage.getItem(key));
    if(stored)for(const field of Object.keys(data))
      if(stored[field]&&typeof stored[field]==='object'&&!Array.isArray(stored[field]))data[field]=stored[field];
  }catch{}
  let saved=true;
  const visits=id=>Number.isSafeInteger(data.visits[id])?Math.max(0,data.visits[id]):0;
  return {visits,last:data.last,offsets:data.offsets,get persistent(){return saved;},
    meet(id){
      const n=Math.min(65535,visits(id)+1);
      data.visits[id]=n;
      try{localStorage.setItem(key,JSON.stringify(data));}catch{saved=false;}
      return n;
    }};
}

// Project the higher-detail character metadata into the existing game rigs.
// Faction patches and colors distinguish walkers without extra model files.
const coats={
  'Free Streets':'denim-jacket-jeans','Clinic Circle':'hospital-scrubs-torn',
  'Ledger Wardens':'tactical-plate-carrier','Ember Collective':'yellow-hazmat-suit',
  'Rooftop Gardeners':'plaid-flannel-workpants','The Hollow Choir':'lab-coat-stethoscope',
  'No Faction - Lone':'leather-jacket-boots'
};
function gameWalker(character){
  const {skin,hair}=character.appearance_photorealistic;
  const tint=/olive/.test(skin)?'weathered-olive':/grey/.test(skin)?'ash-gray':
    /ebony|brown|mahogany|bronze/.test(skin)?'warm-umber':/golden|yellow/.test(skin)?'bruised-ochre':'pale-cyanosis';
  const groom=/braid|dread/.test(hair)?'braided-locs':/curly|afro/.test(hair)?'curly-afro-textured':
    /shaved|bald/.test(hair)?'receding-gray':'matted-wet';
  return {id:character.id,name:character.name,category:'zombie',archetype:character.class_or_role,
    visuals:{skin_sss_tint:tint,hair_groom:groom,wardrobe:coats[character.faction]},
    sentience:{memory_seed:parseInt(character.unique_hash.slice(0,8),16)}};
}
const speeds={'sprint burst':1.035,'lurching':.99,'human walk':1,'slow shamble':.961,'crawl':.942};

const archetype={sense_prey_or_player:'hunter',sense_player:'lurker',follow_goal_trail:'wanderer',
  greet_known_faces:'social',sense_approach:'guardian'};
function mode(person){return archetype[person.behaviour_tree[1]];}
const topicOrder={
  guardian:['faction','fear','world','goal','parting','greeting'],
  social:['world','goal','faction','parting','fear','greeting'],
  wanderer:['goal','world','parting','fear','faction','greeting']
};
function seed(text){
  let value=2166136261;
  for(let i=0;i<text.length;i++)value=Math.imul(value^text.charCodeAt(i),16777619);
  return value>>>0;
}
function addIndex(index,key,actor){
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(actor);
}
export function bluebackRoster(chunks){
  const memory=recall(chunks.map(chunk=>chunk.act).join('-')),byId=new Map(),actors=[],zones=new Map();
  const byAnchor=new Map(),byFaction=new Map(),byType=new Map(),encountered=new Map();
  let fire=0,noise=.25,clock=0,drift=0;
  for(const {act,rows,dict,pack_version} of chunks){
    if(pack_version!=='2.0'||!Number.isInteger(act)||act<1||act>9||zones.has(act)||rows.length!==(act<=3?334:333))
      throw Error('Invalid Blueback area');
    const zone={npc:[],zombie:[],returning:memory.last[act],spoken:0,selected:0};
    zones.set(act,zone);
    for(const row of rows){
      const person=unpack(row,dict);
      if(byId.has(person.id)||!['npc','zombie'].includes(person.type)||!mode(person))throw Error('Invalid Blueback identity');
      zone[person.type].push(person);
      actors.push(person);byId.set(person.id,person);
      addIndex(byAnchor,person.home_anchor,person);addIndex(byFaction,person.faction,person);addIndex(byType,person.type,person);
      person.semi_soul_sentient_core.emotions.trust_player=clamp(4*memory.visits(person.id));
    }
  }
  function talk(id,topic='world'){
    const person=byId.get(id);
    if(!person)return null;
    const lines=person.dialogue_topics;
    return Object.hasOwn(lines,topic)?lines[topic]:lines.world;
  }
  function wake(id){
    const actor=byId.get(id);
    if(!actor)return null;
    const n=memory.meet(id),emotions=actor.semi_soul_sentient_core.emotions;
    emotions.trust_player=clamp(emotions.trust_player+4);
    const bonds=actor.bonds.map(b=>({...b,name:byId.get(b.id)?.name||bondNames.get(b)}));
    return {id,name:actor.name,type:actor.type,role:actor.class_or_role,faction:actor.faction,anchor:actor.home_anchor,
      line:talk(id,'greeting'),visits:n,meetings:n,trust:emotions.trust_player,emotions:{...emotions},bonds};
  }
  function rotate(act,kind){
    const list=zones.get(act)?.[kind];
    if(!list?.length)return null;
    const k=kind+act;
    const n=Number.isInteger(memory.offsets[k])?Math.abs(memory.offsets[k])%list.length:0;
    memory.offsets[k]=(n+1)%list.length;
    return list[n];
  }
  function line(act){
    const zone=zones.get(act);
    if(!zone||zone.spoken++%2===1)return '';
    let speaker=byId.get(zone.returning);
    zone.returning=null;
    if(!speaker||!zone.npc.includes(speaker)||memory.visits(speaker.id)%2===0)
      speaker=rotate(act,'npc');
    memory.last[act]=speaker.id;
    const call=wake(speaker.id);
    // Familiar contacts introduce an actual bond. Other radio turns use
    // their own role-specific topics and leave the source text unmodified.
    const order=topicOrder[mode(speaker)],index=Number(call.id.slice(4));
    const topic=order[(Math.floor((index-1)/9)+call.visits-1)%order.length];
    const friend=call.bonds[(call.visits-1)%call.bonds.length];
    let text=topic==='goal'?'I need to '+speaker.goal.replaceAll('their ','my ')+'.':talk(call.id,topic);
    if(friend&&(call.trust>=7.5||index%5===0)){
      const known=call.visits>1?'I remember you. ':'';
      text=known+'Have you seen '+friend.name+'? '+(friend.relation==='kin'?'We’re family.':'That’s my '+friend.relation+'.');
    }
    return call.name+' — '+text;
  }
  function pick(act,kind){
    const zone=zones.get(act);
    if(!zone||kind!=='Walker'||zone.selected++%2===1)return null;
    const character=rotate(act,'zombie');
    const {id,fear,speed,stats,semi_soul_sentient_core:core}=character;
    const base=(speeds[speed]??1)+.002*(stats.DEX-10),style=mode(character);
    let seen=false;
    return {entity:gameWalker(character),character,pace(){
      if(!seen){
        seen=true;
        memory.meet(id);
        encountered.set(id,core.emotions);
      }
      const e=core.emotions;
      const aversion=(fear==='fire'||fear==='being burned')?fire*.062:
        fear==='static on the radio'?noise*.032:0;
      const behavior=style==='hunter'?.019*e.hunger/100:
        style==='lurker'?.022*Math.sin(clock*3.6+stats.PERCEPTION):-.009;
      return Math.max(.82,Math.min(1.073,base-aversion+behavior+.00019*(e.rage-50)-e.trust_player*.0003));
    }};
  }
  // Slow statistical drift runs outside the per-frame pursuit loop.
  function tick(hours=1){
    if(!Number.isFinite(hours)||hours<=0)return;
    for(const person of actors){
      const e=person.semi_soul_sentient_core.emotions;
      const bias=parseInt(person.unique_hash.slice(0,4),16)/65535;
      if(person.type==='zombie'){
        e.hunger=clamp(e.hunger+hours*(2+bias*3));
        e.rage=clamp(e.rage+(e.hunger>80?2:-1)*hours);
        e.sorrow=clamp(e.sorrow-.5*hours);
      }else{
        e.hunger=clamp(e.hunger+.6*hours);
        e.trust_player=clamp(e.trust_player-.2*hours);
        e.sorrow=clamp(e.sorrow+(bias-.5)*hours);
      }
    }
  }
  function step(dt,f,n){
    if(!Number.isFinite(dt)||dt<=0)return;
    clock+=dt;drift+=dt;
    if(drift>=5){tick(drift/3600);drift=0;}
    fire=Number.isFinite(f)?Math.max(0,Math.min(1,f)):0;
    noise=Number.isFinite(n)?Math.max(0,Math.min(1,n)):.25;
    for(const state of encountered.values()){
      state.rage=clamp(state.rage+(noise*4-fire*5-1)*dt);
      state.hunger=clamp(state.hunger+.11*dt);
    }
  }
  function spawn({type,faction,anchor,role,count=10,seed:key='scene'}={}){
    const pool=anchor?byAnchor.get(anchor):faction?byFaction.get(faction):type?byType.get(type):actors;
    return (pool||[]).filter(c=>(!type||c.type===type)&&(!role||c.class_or_role===role)&&(!faction||c.faction===faction))
      .map(c=>({c,rank:seed(key+'|'+c.unique_hash)})).sort((a,b)=>a.rank-b.rank)
      .slice(0,Math.max(0,Math.trunc(count))).map(x=>x.c);
  }
  function counts(act){
    const zone=zones.get(act);
    return {npc:zone?.npc.length||0,infected:zone?.zombie.length||0};
  }
  return {actors,counts,getById:id=>byId.get(id),wake,visits:memory.visits,line,pick,step,
    talk,tick,spawn,byId,byType,byFaction,byAnchor,pack_version:'2.0'};
}

export async function loadBlueback(act){
  if(!Number.isInteger(act)||act<1||act>9)throw new RangeError('Invalid Blueback act');
  const response=await fetch(new URL('./blueback-'+act+'.json',import.meta.url));
  if(!response.ok)throw Error('Unavailable roster '+act);
  const data=await response.json();
  if(data.act!==act)throw Error('Mismatched roster '+act);
  return bluebackRoster([data]);
}
