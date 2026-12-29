import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer} from '../public/the-don/narration-player.js';

const read = name => JSON.parse(readFileSync(new URL('../public/the-don/narration/'+name,import.meta.url),'utf8'));
const manifest=read('manifest.json'), catalog=read('scripts.json').clips;
const missing=catalog.filter(c=>!Object.hasOwn(manifest.clips,c.key));
const recorded='Data module secured.';
const missingText=missing[0].key.slice(8);
const game=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const source=game.slice(game.indexOf('function soundLabel('),game.indexOf('function stopAudio('));
function make({loading=false,enabled=true,empty=false}={}){
 const media=[],button={attrs:{},setAttribute(k,v){this.attrs[k]=v}};
 const label=new Function('$','status',source+';soundLabel(status)');
 const p=new NarrationPlayer({enabled,onStatus:status=>label(()=>button,status),makeAudio(file){
  const a={file,readyState:4,paused:true,ended:false,currentTime:0,play(){this.paused=false},pause(){this.paused=true}};
  media.push(a);return a;
 }});
 if(loading)p.beginLoad();else p.install(empty?null:manifest);
 return {p,button,media};
}
test('all 201 authored but unrecorded captions are accurately distinguished from media faults',t=>{
 const f=make();let falseFaults=0,textOnly=0,heard=0;
 assert.equal(missing.length,201);
 for(const cue of missing){
  const msg=cue.key.slice(8);f.p.presentGameplayCaption(msg);
  const s=f.p.status();if(s.problem)falseFaults++;
  if(s.captionOnly&&f.button.textContent==='Text-only cue')textOnly++;
  if(s.playing||f.p.speechLevel(msg))heard++;
 }
 t.diagnostic(JSON.stringify({missing:missing.length,falseFaults,textOnly,heard,mediaCreated:f.media.length}));
 assert.equal(falseFaults,0);assert.equal(textOnly,201);assert.equal(heard,0);
 assert.equal(f.media.length,0);assert.equal(f.button.attrs['aria-pressed'],'true');
 assert.match(f.button.title,/no recording/i);
});
test('a late manifest classifies only the active missing caption, while installed cues and partial groups still play',()=>{
 const f=make({loading:true});
 f.p.presentGameplayCaption(recorded);f.p.presentGameplayCaption(missingText);
 assert.equal(f.p.status().loading,true);assert.notEqual(f.button.textContent,'Text-only cue');
 f.p.install(manifest);assert.equal(f.media.length,0);assert.equal(f.p.status().captionOnly,true);
 assert.equal(f.button.textContent,'Text-only cue');
 f.p.presentGameplayCaption(missingText+' · '+recorded);
 assert.equal(f.p.status().captionOnly,false);assert.equal(f.p.status().playing,true);
 assert.equal(f.media.length,1);assert.equal(f.media[0].file,'cue-0214.mp3');
 assert.equal(f.button.textContent,'Narration on');
});
test('missing manifest, explicit missing replay and genuine media errors remain visible; mute remains independent',()=>{
 const unavailable=make({empty:true});unavailable.p.presentGameplayCaption(missingText);
 assert.equal(unavailable.p.status().captionOnly,false);
 assert.equal(unavailable.button.textContent,'Narration unavailable');
 assert.ok(unavailable.p.status().problem);
 const f=make();f.p.sequence('unknown');assert.ok(f.p.status().problem);
 assert.equal(f.button.textContent,'Narration needs attention');
 f.p.presentGameplayCaption(recorded);assert.equal(f.p.status().playing,true);
 f.media[0].onerror();assert.ok(f.p.status().problem.includes('blocked'));
 assert.equal(f.p.status().captionOnly,false);assert.equal(f.button.textContent,'Narration needs attention');
 f.p.presentGameplayCaption(missingText);assert.equal(f.p.status().captionOnly,true);
 f.p.setEnabled(false);assert.equal(f.p.status().captionOnly,false);assert.equal(f.button.textContent,'Narration off');
 f.p.setEnabled(true);f.p.presentGameplayCaption(recorded);
 assert.equal(f.p.status().playing,true);assert.equal(f.button.textContent,'Narration on');
 f.p.clearGameplayCaption();assert.equal(f.p.status().captionOnly,false);
});
