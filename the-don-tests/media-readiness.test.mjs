import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {speechEnvelope} from '../public/the-don/speech-envelope.js';

const manifest=JSON.parse(readFileSync(new URL('../public/the-don/narration/manifest.json',import.meta.url),'utf8'));
const keys=Object.entries(manifest.clips).filter(([,file])=>/^line-002[01]\.mp3$/.test(file));
function make(){
 const created=[];
 const player=new NarrationPlayer({makeAudio(file){
  const a={file,readyState:4,currentTime:0,paused:true,ended:false,seeking:false,play(){this.paused=false},pause(){this.paused=true}};
  created.push(a);return a;
 }});
 player.install(manifest);return {player,created};
}
function energizedSample(file){
 for(let i=0;i<150;i++){const t=i*.04;if(speechEnvelope(file,t)>.7)return t;}
 throw Error('No energetic sample in the approved recording envelope');
}
test('both recorded fictional lines go neutral during HAVE_CURRENT_DATA and resume at the exact unchanged media time',t=>{
 const report=[];
 for(const [key,file] of keys){
  const {player,created}=make(),text=key.slice(8);
  player.presentGameplayCaption(text);const audio=created[0];audio.currentTime=energizedSample(file);
  const playing=player.speechLevel(text);assert.ok(playing>.7);
  audio.readyState=2;
  const waiting=player.speechLevel(text);
  report.push({file,mediaTime:audio.currentTime,playing,waiting,status:player.status().playing,captionHeld:player.isPlayingGameplayCaption(text)});
  assert.equal(waiting,0);assert.equal(player.isPlayingGameplayCaption(text),false);assert.equal(player.status().playing,false);
  assert.equal(player.active,audio);assert.equal(created.length,1);
  audio.readyState=3;
  assert.equal(player.speechLevel(text),playing);assert.equal(player.isPlayingGameplayCaption(text),true);assert.equal(player.status().playing,true);
 }
 t.diagnostic(JSON.stringify(report));
});
test('notice states agree on readiness without changing explicit replay, pause, seeking or wrong caption ownership',()=>{
 const {player,created}=make();const [key,file]=keys[0],text=key.slice(8);
 player.presentGameplayCaption(text);const audio=created[0];audio.currentTime=energizedSample(file);
 for(const [prop,off,on] of [['readyState',0,4],['readyState',1,4],['readyState',2,3],['seeking',true,false],['ended',true,false],['paused',true,false]]){
  audio[prop]=off;assert.equal(player.status().playing,false,prop);
  assert.equal(player.isPlayingGameplayCaption(text),false,prop);assert.equal(player.speechLevel(text),0,prop);
  audio[prop]=on;assert.equal(player.status().playing,true,prop);
 }
 assert.equal(player.speechLevel('Unrecorded fictional text'),0);
 player.pause();assert.equal(player.status().playing,false);player.resume();assert.equal(player.status().playing,true);
 player.setEnabled(false);assert.equal(player.status().playing,false);
 assert.equal(player.sequence('opening',{force:true}),true);assert.equal(player.status().playing,true);assert.equal(player.speechLevel(text),0);
 assert.equal(created.length,2);assert.equal(created[1].file,'opening.mp3');
});
test('a superseded buffered cue is still cancelled; the next exact recording alone plays',()=>{
 const {player,created}=make(),[key,file]=keys[0],text=key.slice(8);
 player.presentGameplayCaption(text);const old=created[0];old.currentTime=energizedSample(file);old.readyState=2;
 assert.equal(player.speechLevel(text),0);
 const stale=old.onended;player.presentGameplayCaption('Protective field active.');
 assert.equal(old.paused,true);assert.equal(old.currentTime,0);stale();
 assert.equal(player.activeFile,'cue-0216.mp3');assert.equal(player.speechLevel(text),0);assert.equal(created.length,2);
});
