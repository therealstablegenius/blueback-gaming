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
