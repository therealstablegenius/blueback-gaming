import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun} from '../public/the-don/game-core.js';
import {createCharacterSession,openingLine,nextCharacterLine,recordCompletion,sanitizeMemory,readMemory,writeMemory,characterSnapshot,completionBanter} from '../public/the-don/character-runtime.js';
import {HUMOR_LINE_COUNT,JOKE_MOTIFS,jokeCandidates,calmForHumor} from '../public/the-don/character-humor.js';
const empty={version:1,episodes:{}};
function quiet(ep,mode='ally',memory=empty,completed=[]){
 const s=createRun(ep,mode),c=createCharacterSession(ep,mode,memory,completed);
 s.drones=[];if(s.boss)s.boss.hp=0;s.time=12;
 openingLine(c,ep);return {s,c};
}
test('67 distinct authored jokes across nine episodes, both role voices and five remembered motifs',()=>{
 assert.equal(HUMOR_LINE_COUNT,67);assert.equal(JOKE_MOTIFS.length,5);
 const unique=new Set();
 for(const ep of EPISODES)for(const mode of ['ally','don']){
  const {s,c}=quiet(ep,mode);const line=nextCharacterLine(c,s,{manual:true});
  assert.equal(c.lastContext,'humor');assert.match(line,/\[fictional dialogue\]$/);
  assert.ok(line.startsWith(mode==='ally'?'THE DON: ':'COALITION PARTNER: '));
  assert.ok(c.lastJokeId.startsWith(mode+'-'+ep.id+'-'));
  for(const j of jokeCandidates(ep.id,mode,JOKE_MOTIFS))unique.add(j.text);
 }
 assert.equal(unique.size,HUMOR_LINE_COUNT-6);
});
test('jokes rotate without repeating and respect cooldown across manual and automatic dialogue',()=>{
 const {s,c}=quiet(EPISODES[0]);
 const first=nextCharacterLine(c,s,{manual:true});s.time=16;
 const second=nextCharacterLine(c,s,{manual:true});assert.notEqual(second,first);assert.notEqual(c.lastContext,'humor');
 const ids=new Set([c.lastJokeId]);
 for(let i=1;i<=8;i++){s.time=12+26*i;nextCharacterLine(c,s);
  if(c.lastContext==='humor'){assert.ok(!ids.has(c.lastJokeId));ids.add(c.lastJokeId)}}
 assert.equal(ids.size,6);assert.equal(c.jokeCount,6);
});
test('injury, separation, active machines, incoming fire, shield and low morale suppress jokes',()=>{
 const cases=[
 (s)=>s.player.hp=55,(s)=>s.ally.hp=30,(s)=>s.ally.x+=20,
 (s)=>s.drones=[{hp:20,x:s.player.x+6,z:s.player.z}],
 (s)=>s.enemyShots=[{x:s.ally.x,z:s.ally.z}],
 (s)=>s.shots=[{x:s.player.x,z:s.player.z}],
 (s)=>s.shieldActive=1,(s)=>s.damageCd=.5,(s)=>s.events=['Mission alert'],
 (s,c)=>c.morale=35,(s,c)=>c.trust=30,(s)=>s.extraction=true
 ];
 for(const change of cases){const {s,c}=quiet(EPISODES[0]);change(s,c);
 assert.equal(calmForHumor(s,c),false);nextCharacterLine(c,s,{manual:true});assert.doesNotMatch(c.lastContext||'',/^humor/);assert.equal(c.jokeCount,0)}
 const {s,c}=quiet(EPISODES[8]);s.boss.hp=270;s.boss.x=s.player.x;s.boss.z=s.player.z-12;
 nextCharacterLine(c,s);assert.equal(c.jokeCount,0);
 const defend=quiet(EPISODES[1]);defend.s.beacon.hp=55;assert.equal(calmForHumor(defend.s,defend.c),false);
});
test('remembered running jokes persist only after successful completion, never from a failed or future episode',()=>{
 const {s,c}=quiet(EPISODES[0]);nextCharacterLine(c,s,{manual:true});
 assert.equal(c.jokeMotif,'coffee');s.status='failed';
 assert.deepEqual(recordCompletion(empty,c,s),empty);
 s.status='complete';const completed=recordCompletion(empty,c,s);
 assert.equal(completed.episodes[1].jokeMotif,'coffee');
 const map=new Map();const storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
 assert.ok(writeMemory(storage,completed));const saved=readMemory(storage);
 const later=quiet(EPISODES[1],'don',saved,[1]);const line=nextCharacterLine(later.c,later.s,{manual:true});
 assert.equal(later.c.lastContext,'humor-callback');assert.match(line,/coffee proposal/);
 assert.match(line,/^COALITION PARTNER:/);assert.equal(characterSnapshot(later.c).jokeCount,1);
 const replay=quiet(EPISODES[0],'ally',saved,[1]);assert.deepEqual(replay.c.priorJokeMotifs,[]);
 const invalid=sanitizeMemory({version:1,episodes:{1:{complete:true,jokeMotif:'invented quote'},9:{complete:true,jokeMotif:'garden'}}});
 assert.equal(invalid.episodes[1].jokeMotif,undefined);
 const early=quiet(EPISODES[2],'ally',invalid,[9]);assert.deepEqual(early.c.priorJokeMotifs,[]);
});
test('no dialogue on paused, failed or completed simulation states or for downed companions',()=>{
 for(const status of ['paused','failed','complete']){const {s,c}=quiet(EPISODES[0]);s.status=status;assert.equal(nextCharacterLine(c,s),null)}
 const {s,c}=quiet(EPISODES[0]);s.ally.hp=0;assert.equal(nextCharacterLine(c,s),null);
});

test('successful healthy debriefs offer six distinct role-aware jokes, failures and injuries do not',()=>{
 const lines=new Set();
 for(const ep of EPISODES)for(const mode of ['ally','don']){
  const {s,c}=quiet(ep,mode);assert.equal(completionBanter(c,s),null);
  s.status='complete';const line=completionBanter(c,s);
  assert.ok(line.startsWith(mode==='ally'?'THE DON: ':'COALITION PARTNER: '));
  assert.match(line,/\[fictional dialogue\]$/);lines.add(line);
  s.player.hp=40;assert.equal(completionBanter(c,s),null);
  s.player.hp=100;s.status='failed';assert.equal(completionBanter(c,s),null);
 }
 assert.equal(lines.size,6);
});
