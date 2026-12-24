import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer,parseNarrationManifest} from '../public/the-don/narration-player.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {getSave} from '../public/the-don/game-core.js';
const catalog=JSON.parse(readFileSync(new URL('../public/the-don/narration/scripts.json',import.meta.url),'utf8'));
const fixture=()=>{
 const created=[],statuses=[];
 const p=new NarrationPlayer({makeAudio:file=>{const a={file,plays:0,pauses:0,currentTime:1,play(){this.plays++},pause(){this.pauses++}};created.push(a);return a;},onStatus:s=>statuses.push(s)});
 return {p,created,statuses};
};
test('recordings are explicitly installed, safe, local and not invented on missing audio',()=>{
 const {p,created}=fixture();p.install({files:[],clips:{"caption:Hello":"line-1.mp3"}});
 assert.equal(p.status().available,0);assert.equal(p.sequence("opening"),false);assert.equal(created.length,0);
 const parsed=parseNarrationManifest({files:['opening.mp3','line-1.mp3','../bad.mp3','https://bad.test/a.mp3'],clips:{"caption:Hello":"line-1.mp3","caption:bad":"../bad.mp3","caption:missing":"missing.mp3"}});
 assert.deepEqual([...parsed],[['opening','opening.mp3'],['caption:Hello','line-1.mp3']]);
});
test('opening, episode briefing, dialogue, mission cue and ending play sequentially without overlap',()=>{
 const {p,created}=fixture();p.install({files:['opening.mp3','episode-1.mp3','line-1.mp3','cue-1.mp3','ending-1.mp3'],clips:{"caption:THE DON: Hello [fictional dialogue]":"line-1.mp3","caption:Mission complete.":"cue-1.mp3"}});
 assert.equal(p.sequence(['opening','episode-1']),true);assert.equal(created[0].file,'opening.mp3');created[0].onended();assert.equal(created[1].file,'episode-1.mp3');created[1].onended();
 p.enqueueCaption('THE DON: Hello [fictional dialogue] · Mission complete.');assert.equal(created[2].file,'line-1.mp3');created[2].onended();assert.equal(created[3].file,'cue-1.mp3');
 p.sequence('ending-1');assert.equal(created[3].pauses,1);assert.equal(created[4].file,'ending-1.mp3');
});
test('pause, resume, scene interruption, disabled preference and explicit replay are independent',()=>{
 const {p,created}=fixture();p.install({files:['opening.mp3','episode-1.mp3']});
 p.sequence(['opening','episode-1']);const stale=created[0].onended;p.pause();assert.equal(p.status().playing,false);p.resume();assert.equal(created[0].plays,2);p.sequence('episode-1');stale();assert.equal(created.length,2);
 p.setEnabled(false);assert.equal(p.sequence('opening'),false);assert.equal(p.sequence('opening',{force:true}),true);assert.equal(created.length,3);
 assert.equal(getSave({getItem:()=>null}).narration,true);assert.equal(getSave({getItem:()=>'{"narration":false}'}).narration,false);
});
test('playback failures are surfaced and pending recordings are not played as if successful',()=>{
 const {p,created}=fixture();p.install({files:['opening.mp3','episode-1.mp3']});p.sequence(['opening','episode-1']);created[0].onerror();assert.equal(p.status().playing,false);assert.ok(p.status().problem.includes('blocked'));assert.equal(created.length,1);
});
test('recording catalog has unique exact keys, all nine chapter briefings/endings, both fictional roles and no archival quotation audio',()=>{
 const keys=new Set(catalog.clips.map(c=>c.key)),files=new Set(catalog.clips.map(c=>c.file));assert.equal(keys.size,catalog.clips.length);assert.equal(files.size,catalog.clips.length);assert.ok(keys.has('opening'));assert.ok(keys.has('failure'));
 for(const e of EPISODES){assert.ok(keys.has('episode-'+e.id));assert.ok(keys.has('ending-'+e.id));assert.ok(keys.has('caption:'+e.dialogue+' [fictional dialogue]'));}
 for(const c of catalog.clips){assert.ok(c.text.trim());assert.ok(c.file.endsWith('.mp3'));if(c.voice!=='narrator')assert.ok(c.key.endsWith('[fictional dialogue]'));}
 assert.ok(catalog.clips.some(c=>c.voice==='fictional-don'));assert.ok(catalog.clips.some(c=>c.voice==='coalition-partner'));
});

const deferredFixture=role=>{
 const created=[],statuses=[];
 const voice=role==='ally'?'fictional-don':'coalition-partner';
 const cues=catalog.clips.filter(c=>c.voice===voice).slice(0,2);
 const p=new NarrationPlayer({makeAudio:file=>{
  const a={file,attempts:[],pauses:0,currentTime:0,
   play(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no});this.attempts.push({resolve,reject});return promise;},
   pause(){this.pauses++}
  };created.push(a);return a;
 },onStatus:s=>statuses.push(s)});
 p.install({files:cues.map(c=>c.file),clips:Object.fromEntries(cues.map(c=>[c.key,c.file]))});
 const begin=()=>p.sequence(cues.map(c=>c.key));
 return {p,created,statuses,cues,begin};
};
const flush=async()=>{await Promise.resolve();await Promise.resolve();};
test('pause invalidates an interrupted media play promise without discarding either role’s queued dialogue',async()=>{
 for(const role of ['ally','don']){
  const {p,created,cues,begin}=deferredFixture(role);
  begin();const first=created[0];p.pause();first.attempts[0].reject(new Error('AbortError'));await flush();
  assert.equal(p.status().problem,'','pause-induced rejection must be ignored: '+role);
  assert.equal(p.active,first);assert.equal(p.pending.length,1);assert.equal(p.status().playing,false);
  p.resume();assert.equal(first.attempts.length,2);
  first.attempts[1].resolve();await flush();assert.equal(p.status().playing,true);
  first.onended();assert.equal(created[1].file,cues[1].file);
  created[1].attempts[0].resolve();await flush();assert.equal(p.status().playing,true);
 }
});
test('late rejection from an older attempt cannot interrupt a successful resume in either role',async()=>{
 for(const role of ['ally','don']){
  const {p,created,cues,begin}=deferredFixture(role);
  begin();const first=created[0];p.pause();p.resume();first.attempts[1].resolve();await flush();
  first.attempts[0].reject(new Error('AbortError'));await flush();
  assert.equal(p.status().playing,true,'resumed clip remains active: '+role);
  assert.equal(p.status().problem,'');assert.equal(p.pending.length,1);
  first.onended();assert.equal(created[1].file,cues[1].file);
  created[1].attempts[0].resolve();await flush();
 }
});
test('play status waits for media confirmation and a genuine current resume failure still surfaces',async()=>{
 for(const role of ['ally','don']){
  const {p,created,statuses,begin}=deferredFixture(role);
  begin();const first=created[0];
  assert.equal(p.status().playing,false,'unresolved play promise is not playback: '+role);
  first.attempts[0].resolve();await flush();assert.equal(p.status().playing,true);
  p.pause();p.resume();assert.equal(p.status().playing,false);
  first.attempts[1].reject(new Error('NotAllowedError'));await flush();
  assert.equal(p.status().playing,false);assert.ok(p.status().problem.includes('blocked'));
  assert.equal(p.pending.length,0);assert.equal(created.length,1);assert.ok(first.pauses>=2);
  assert.equal(statuses.at(-1).playing,false);
 }
});
test('scene changes and repeated pauses suppress obsolete media resolutions and rejections',async()=>{
 for(const role of ['ally','don']){
  const {p,created,cues,begin}=deferredFixture(role);
  begin();const first=created[0];p.pause();p.resume();p.pause();
  first.attempts[1].resolve();await flush();assert.equal(p.status().playing,false);
  p.sequence(cues[1].key);const second=created[1];
  first.attempts[0].reject(new Error('AbortError'));await flush();
  assert.equal(p.active,second);assert.equal(p.status().problem,'');
  assert.equal(p.status().playing,false);
  second.attempts[0].resolve();await flush();assert.equal(p.status().playing,true);
 }
});

test('a pending manifest retains opening and chapter narration for all nine briefings',()=>{
 for(const episode of EPISODES){
  const {p,created,statuses}=fixture();
  p.beginLoad();assert.equal(p.status().loading,true);
  assert.equal(p.sequence(['opening','episode-'+episode.id]),true);
  assert.equal(created.length,0);assert.equal(p.status().problem,'');
  p.install({files:['opening.mp3','episode-'+episode.id+'.mp3']});
  assert.equal(p.status().loading,false);assert.equal(created[0].file,'opening.mp3');
  created[0].onended();assert.equal(created[1].file,'episode-'+episode.id+'.mp3');
  assert.equal(statuses.at(-1).playing,true);
 }
});
test('scene transitions discard stale briefings, retain the current role and respect pause while loading',()=>{
 for(const role of ['ally','don']){
  const voice=role==='ally'?'fictional-don':'coalition-partner';
  const cues=catalog.clips.filter(c=>c.voice===voice).slice(0,2);
  for(const episode of EPISODES){
   const {p,created}=fixture();p.beginLoad();p.sequence(['opening','episode-'+episode.id]);
   // Launching a chapter stops the old scene and queues the playable role's line.
   p.stop();assert.equal(p.enqueueCaption(cues[0].key.slice(8)),true);
   p.pause();assert.equal(p.enqueueCaption(cues[1].key.slice(8)),true);
   p.install({files:['opening.mp3','episode-'+episode.id+'.mp3',...cues.map(c=>c.file)],clips:Object.fromEntries(cues.map(c=>[c.key,c.file]))});
   assert.equal(created.length,0);assert.equal(p.status().playing,false);
   p.resume();assert.equal(created[0].file,cues[0].file);
   created[0].onended();assert.equal(created[1].file,cues[1].file);
   assert.equal(created.length,2);
  }
 }
});
test('mute and explicit replay are respected before the manifest resolves',()=>{
 const {p,created}=fixture();p.beginLoad();p.sequence('opening');p.setEnabled(false);
 assert.equal(p.sequence('opening'),false);
 p.install({files:['opening.mp3']});assert.equal(created.length,0);
 assert.equal(p.status().enabled,false);
 const other=fixture();other.p.setEnabled(false);other.p.beginLoad();
 assert.equal(other.p.sequence('opening',{force:true}),true);
 other.p.install({files:['opening.mp3']});assert.equal(other.created[0].file,'opening.mp3');
 assert.equal(other.p.status().enabled,false);
 const cancelled=fixture();cancelled.p.beginLoad();cancelled.p.sequence('opening',{force:true});
 cancelled.p.stop();cancelled.p.install({files:['opening.mp3']});assert.equal(cancelled.created.length,0);
});
test('manifest failure is truthful and deferred requests cannot grow without bound',()=>{
 const {p,created}=fixture();p.beginLoad();
 assert.equal(p.enqueue(Array(20).fill('opening')),true);
 assert.equal(p.enqueue('opening'),false);
 assert.equal(p.waiting.length,16);
 p.install({files:['opening.mp3']});
 for(let i=0;i<16;i++)created[i].onended();
 assert.equal(created.length,16);assert.equal(p.status().playing,false);
 p.beginLoad();p.sequence('opening');p.install(null);
 assert.equal(p.status().loading,false);assert.equal(p.status().available,0);
 assert.equal(p.status().playing,false);assert.equal(p.status().problem,'Recording unavailable');
 assert.equal(created.length,16);
});
