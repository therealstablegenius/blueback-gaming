// Local deterministic fictional character state. Not consciousness, real biography, or an AI service.
// Campaign outcomes are independent of the existing score/unlock save and contain no user identities.
import {jokeCandidates,calmForHumor,calmForReflection,validMotif,debriefJoke} from './character-humor.js';
import {createSpirit,observeSpirit,spiritValues,spiritStance,spiritCandidates} from './character-spirit.js';
export const MEMORY_KEY = 'bb-the-don-character-v1';
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const number = (n, fallback, min, max) => typeof n === 'number' && Number.isFinite(n) ? clamp(n, min, max) : fallback;
const empty = () => ({version:1, episodes:{}});
export function sanitizeMemory(value) {
  const result = empty();
  if (value?.version !== 1 || !value.episodes || typeof value.episodes !== 'object') return result;
  for (let id=1; id<=9; id++) {
    const e = value.episodes[id];
    if (e?.complete !== true) continue;
    result.episodes[id] = {complete:true, morale:Math.round(number(e.morale,60,0,100)), trust:Math.round(number(e.trust,50,0,100))};
    if(e.spirit&&typeof e.spirit==='object'&&!Array.isArray(e.spirit))result.episodes[id].spirit=spiritValues(e.spirit);
    const motif=validMotif(e.jokeMotif);if(motif)result.episodes[id].jokeMotif=motif;
  }
  return result;
}
export function readMemory(storage) {
  try { return sanitizeMemory(JSON.parse(storage.getItem(MEMORY_KEY) || 'null')); } catch { return empty(); }
}
export function writeMemory(storage, memory) {
  try { storage.setItem(MEMORY_KEY, JSON.stringify(sanitizeMemory(memory))); return true; } catch { return false; }
}

// These are game-authored lines, never actual statements by Donald Trump.
const CHAPTER = {
  1:['The transport can wait. First, we get everyone back.','We are here for the people who need a way home.'],
  2:['The relief crew is counting on us. Keep the lights on.','The evacuation corridor has to stay open.'],
  3:['We need the evidence, not another promise.','Every recovered record brings us closer to the truth.'],
  4:['Our witness needs a safe way out.','The engineer has a story the coalition needs to hear.'],
  5:['The archive matters. People deserve to know what happened.','We came for the records; bring them back intact.'],
  6:['The volunteers are doing their part. We do ours.','We cannot let the assembly point go dark.'],
  7:['Families are waiting for us. Let us get them to the refuge.','The refuge is ready. There are still people outside.'],
  8:['These restoration modules are a chance to start over.','This garden deserves to be more than a memory.'],
  9:['The coalition came to restore control, not seize it.','When the machine stops, the people take it from there.']
};
const LINES = {
  wounded:['You look hurt. We can regroup.','Take a breath. We are going to stay together.'],
  injured:['I am shaken, but I am still here.','Give me a moment. I can keep moving.'],
  distant:['I lost sight of you. Let us regroup.','I am still with you. Do not forget your partner.'],
  progress:['Good. We are getting somewhere.','That made a difference. Let us finish the job.'],
  ready:['The coalition is waiting. We can return now.','We have what we came for. Time to head back.'],
  trust:['We have worked well together. I know I can count on you.','We made a good team. Let us keep it that way.'],
  low:['This has been hard on both of us. One step at a time.','We have a job to finish. Let us look out for each other.'],
  memory:['We have come a long way since our last assignment.','I remember what the coalition accomplished before this.'],
  checkin:['I am listening. What matters now is getting everyone home.','We are still here. Let us keep checking in.']
};
export const FICTIONAL_LINE_COUNT = Object.values(CHAPTER).flat().length + Object.values(LINES).flat().length;
// Recollections of completed fictional story objectives, never personal real-world experiences.
const MEMORY_CALLBACKS = Object.freeze({
  1:Object.freeze({ally:'I still think about the survivors we brought home. That is why we are here.',don:'We brought those stranded survivors to safety. Let us keep that promise.'}),
  2:Object.freeze({ally:'The relief beacon stayed lit. I remember the volunteers who made that possible.',don:'The relief beacon got its message through. The volunteers are counting on us again.'}),
  3:Object.freeze({ally:'We brought the evidence out of the dunes. Now we owe those records our attention.',don:'The evidence modules are with the coalition. I have not forgotten what they mean.'}),
  4:Object.freeze({ally:'Our witness made it out safely. That kind of trust matters to me.',don:'The witness reached the protected transport. We earned a little more trust that day.'}),
  5:Object.freeze({ally:'We recovered the archive. The people deserve the truth those records hold.',don:'The archival records are safe with the coalition. That work was worth doing.'}),
  6:Object.freeze({ally:'I remember those relief volunteers working together. Quite a team.',don:'The assembly point held, and the volunteers finished their preparations. We can build on that.'}),
  7:Object.freeze({ally:'Seeing those families reach the refuge is something I will carry with me.',don:'Four civilians reached the refuge. I remember the relief on that assignment.'}),
  8:Object.freeze({ally:'We brought the restoration modules back to the garden. Let us finish what we started.',don:'The restoration modules are with the garden team. Our work there still matters.'})
});
export const MEMORY_CALLBACK_COUNT = Object.values(MEMORY_CALLBACKS).reduce((n,bank)=>n+Object.keys(bank).length,0);
const GOALS = {rescue:'Evacuate survivors',escort:'Protect the witness',collect:'Recover the records',defend:'Support relief crew',boss:'Restore local control'};

export function createCharacterSession(episode, mode, memory, completed = []) {
  const records=sanitizeMemory(memory).episodes;
  const priorEpisodes=Array.from(new Set([...Object.keys(records).map(Number),...(Array.isArray(completed)?completed:[])]))
    .filter(id=>Number.isInteger(id)&&id>=1&&id<episode.id).sort((a,b)=>a-b);
  // Campaign completion may predate character memory or survive a blocked memory write.
  // Use the latest available prior outcome, never reset a known bond merely because
  // a newer completed episode has no corresponding relationship record.
  const priorRecords=priorEpisodes.slice().reverse().map(id=>records[id]).filter(Boolean);
  const last=priorRecords[0];
  const previousSpirit=priorRecords.map(record=>record.spirit).find(Boolean);
  return {
    episode:episode.id, mode:mode==='don'?'don':'ally',
    speaker:mode==='don'?'COALITION PARTNER':'THE DON',
    goal:GOALS[episode.mode]||'Support the coalition', priorEpisodes,
    morale:last?.morale??60, trust:last?.trust??50,
    spirit:createSpirit(previousSpirit),reflections:new Set(),nextReflection:18,
    healed:false, progress:0, lastProgress:0, elapsed:0, nextAuto:9, nextTalk:0, lastUpdate:0,
    counters:{}, lastLine:'', lastContext:null,
    priorJokeMotifs:priorEpisodes.map(id=>validMotif(records[id]?.jokeMotif)).filter(Boolean),
    jokeSeen:new Set(), jokeMotif:null, nextJoke:12, jokeCount:0, lastJokeId:null
  };
}
const dist = (s) => Math.hypot(s.player.x-s.ally.x,s.player.z-s.ally.z);
export function observeCharacter(c, s) {
  const dt=clamp(s.time-c.lastUpdate,0,.1);
  c.lastUpdate=s.time;
  c.elapsed=s.time;
  const proximity=dist(s);
  const progress=s.episode.mode==='defend'?Math.floor(s.progress/10):s.episode.mode==='boss'?Math.floor(s.progress/67.5):Math.floor(s.progress);
  const gained=Math.max(0,progress-c.progress);
  let recovered=false;
  if(progress>c.progress){c.morale=clamp(c.morale+Math.min(6,(progress-c.progress)*3),0,100);c.progress=progress;}
  if(s.ally.hp<=0)c.healed=true;
  else if(c.healed && s.ally.hp>=20){c.trust=clamp(c.trust+6,0,100);c.healed=false;recovered=true;}
  c.trust=clamp(c.trust+dt*(proximity<5&&s.ally.hp>0?.20:proximity>12?-.09:0),0,100);
  c.morale=clamp(c.morale+dt*(Math.min(s.player.hp,s.ally.hp)<30?-.35:proximity<5?.08:0),0,100);
  observeSpirit(c.spirit,{dt,progress:gained,proximity,strained:Math.min(s.player.hp,s.ally.hp)<35,down:s.ally.hp<=0,recovered});
}
function context(c,s,manual) {
  if(s.player.hp<35)return 'wounded';
  if(s.ally.hp<35)return 'injured';
  if(dist(s)>10)return 'distant';
  if(s.extraction)return 'ready';
  if(c.progress>c.lastProgress)return 'progress';
  if(c.priorEpisodes.length && !c.counters.memory)return 'memory';
  if(c.morale<40)return 'low';
  if(c.trust>=65)return 'trust';
  return manual?'checkin':'chapter';
}
function maybeJoke(c,s,key) {
  // Critical context always wins. There is no joke while hurt, separated, or finishing a mission.
  if(!['checkin','chapter','trust'].includes(key)||s.time<c.nextJoke||!calmForHumor(s,c))return null;
  const joke=jokeCandidates(c.episode,c.mode,c.priorJokeMotifs).find(j=>!c.jokeSeen.has(j.id));
  if(!joke)return null;
  c.jokeSeen.add(joke.id);c.jokeCount++;c.lastJokeId=joke.id;
  c.jokeMotif=c.jokeMotif||joke.motif||null;
  c.nextJoke=s.time+26;c.lastLine=joke.text;
  c.lastContext=joke.callback?'humor-callback':'humor';
  c.lastProgress=c.progress;
  return c.speaker+': '+joke.text+' [fictional dialogue]';
}
function maybeReflection(c,s,key){
  if(!['checkin','chapter','trust','low'].includes(key)||s.time<c.nextReflection||!calmForReflection(s))return null;
  const reflection=spiritCandidates(c.episode,c.mode,spiritStance(c.spirit)).find(line=>!c.reflections.has(line.id));
  if(!reflection)return null;
  c.reflections.add(reflection.id);
  c.nextReflection=s.time+26;
  c.lastLine=reflection.text;
  c.lastContext='spirit';
  c.lastProgress=c.progress;
  return c.speaker+': '+reflection.text+' [fictional dialogue]';
}
function issue(c,key) {
  const recall=key==='memory'?MEMORY_CALLBACKS[c.priorEpisodes.at(-1)]?.[c.mode]:null;
  const lines=recall?[recall]:key==='chapter'?CHAPTER[c.episode]:LINES[key];
  const offset=c.counters[key]||0;
  let selected=lines[offset%lines.length];
  if(selected===c.lastLine)selected=lines[(offset+1)%lines.length];
  c.counters[key]=offset+1;
  c.lastLine=selected;
  c.lastContext=key;
  c.lastProgress=c.progress;
  return c.speaker+': '+selected+' [fictional dialogue]';
}
export function openingLine(c, episode) {
  // The player-as-Don hears the coalition partner; the Don's authored chapter line remains present in ally mode.
  if(c.mode==='ally' && !c.priorEpisodes.length) {
    c.lastLine=episode.dialogue.replace(/^THE DON:\s*/,'');
    c.lastContext='opening';
    return episode.dialogue+' [fictional dialogue]';
  }
  return issue(c,c.priorEpisodes.length?'memory':'chapter');
}
export function nextCharacterLine(c,s,{manual=false}={}) {
  if(s.status!=='playing'||s.ally.hp<=0)return null;
  if(manual) {
    if(dist(s)>5||s.time<c.nextTalk)return null;
    c.nextTalk=s.time+4;
    c.nextAuto=Math.max(c.nextAuto,s.time+8);
    c.trust=clamp(c.trust+1,0,100);
  } else {
    if(s.time<c.nextAuto)return null;
    c.nextAuto=s.time+12;
  }
  const key=context(c,s,manual);
  return maybeJoke(c,s,key)||maybeReflection(c,s,key)||issue(c,key);
}
// A successful debrief offers a light moment even if no calm window occurred in the arena.
export function completionBanter(c,s) {
  if(!c||s.status!=='complete'||s.episode.id!==c.episode||Math.min(s.player.hp,s.ally.hp)<60||c.morale<45)return null;
  const line=debriefJoke(c.episode,c.mode);
  return line?c.speaker+': '+line+' [fictional dialogue]':null;
}
export function recordCompletion(memory,c,s) {
  const next=sanitizeMemory(memory);
  if(s.status!=='complete'||s.episode.id!==c.episode||!Number.isInteger(c.episode)||c.episode<1||c.episode>9)return next;
  // One finalized outcome per episode. Replaying cannot farm campaign trust or rewrite later memories.
  if(!next.episodes[c.episode]){
    next.episodes[c.episode]={complete:true,morale:Math.round(clamp(c.morale,0,100)),trust:Math.round(clamp(c.trust,0,100)),spirit:spiritValues(c.spirit)};
    const motif=validMotif(c.jokeMotif);if(motif)next.episodes[c.episode].jokeMotif=motif;
  }
  return next;
}
export function characterSnapshot(c) {
  return c?{speaker:c.speaker,goal:c.goal,morale:Math.round(c.morale),trust:Math.round(c.trust),priorEpisodes:[...c.priorEpisodes],lastContext:c.lastContext, jokeCount:c.jokeCount,lastJokeId:c.lastJokeId,
    spirit:{...spiritValues(c.spirit),stance:spiritStance(c.spirit)},reflectionCount:c.reflections.size}:null;
}

// Archival records are displayed separately, never used as game dialogue or lip-sync.
export const HISTORICAL_QUOTES = Object.freeze([
  Object.freeze({text:'We also welcome astronauts Christina Koch and Peggy Whitson.',date:'December 11, 2017',context:'Signing ceremony for Space Policy Directive – 1',href:'https://trumpwhitehouse.archives.gov/briefings-statements/remarks-president-trump-vice-president-pence-signing-ceremony-space-policy-directive-1/'}),
  Object.freeze({text:'And Michael Collins, you all know flew Apollo 11 overhead.',date:'July 19, 2019',context:'Remarks commemorating the 50th anniversary of the Apollo 11 Moon landing',href:'https://trumpwhitehouse.archives.gov/briefings-statements/remarks-president-trump-commemorating-50th-anniversary-apollo-11-moon-landing/'})
]);
