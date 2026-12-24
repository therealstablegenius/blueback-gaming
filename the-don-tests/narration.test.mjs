import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EPISODES} from '../public/the-don/campaign.js';
import {getSave} from '../public/the-don/game-core.js';
import {createAudioDirector,cleanManifest} from '../public/the-don/audio-director.js';
const root=new URL('../public/the-don/narration/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',root)));
class MockAudio{
 constructor(src){this.src=src;this.paused=true;this.volume=1;this.listeners={};}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
 load(){}
 removeAttribute(){this.src=''}
 addEventListener(key,fn){this.listeners[key]=fn}
 emit(key){this.listeners[key]?.()}
}
const setup=()=>{const out=[],statuses=[];const a=createAudioDirector({base:root,makeAudio:u=>{const m=new MockAudio(u);out.push(m);return m},onStatus:s=>statuses.push(s)});a.install(manifest);return {a,out,statuses}};
test('manifest has all nine recorded intros and debriefs, opening, score; every listed asset is present',()=>{
 const files=new Set(manifest.files);
 assert(files.has('opening.mp3'));assert(files.has('score.mp3'));
 for(const e of EPISODES){assert(files.has('episode-'+e.id+'.mp3'));assert(files.has('ending-'+e.id+'.mp3'))}
 for(const f of files){assert(fs.statSync(new URL(f,root)).size>1000)}
 for(const f of Object.values(manifest.cues)){assert(files.has(f))}
});
test('invalid paths cannot escape local narration directory',()=>{const m=cleanManifest({files:['../x.mp3','https://a/x.mp3','valid.mp3'],cues:{bad:'../x.mp3',good:'valid.mp3'}});assert.deepEqual([...m.files],['valid.mp3']);assert.equal(m.cues.bad,undefined);assert.equal(m.cues.good,'valid.mp3')});
test('score ducks under narration and returns to normal on natural ending',async()=>{const {a,out}=setup();assert(a.beginMusic());assert(a.play('opening.mp3'));await Promise.resolve();assert.equal(out[0].loop,true);assert.equal(out[0].volume,.12);assert.equal(a.busy,true);out[1].emit('ended');assert.equal(a.busy,false);assert.equal(out[0].volume,.30)});
test('interrupt cancels obsolete speech, normal cues never overlap',async()=>{const {a,out}=setup();a.play('opening.mp3');assert.equal(a.announce('Data module secured.'),false);a.play('episode-1.mp3');assert(out[0].paused);out[0].emit('ended');assert(a.busy);out[1].emit('ended');assert(a.announce('Data module secured.'));assert.equal(a.announce('Data module secured.'),false)});
test('sound controls, pause, and page transitions stop speech and resume only the score',()=>{const {a,out}=setup();a.beginMusic();a.play('episode-1.mp3');a.suspend();assert(out.every(x=>x.paused));assert.equal(a.play('opening.mp3'),false);a.resume();assert.equal(a.busy,false);a.setNarration(false);assert.equal(a.play('opening.mp3'),false);assert(a.play('opening.mp3',{force:true}));a.setMusic(false);assert(a.busy);a.stopAll();assert(out.every(x=>x.paused))});
test('new sessions default to narration/music on and explicit user mute survives',()=>{const get=v=>getSave({getItem:()=>JSON.stringify(v)});assert.equal(get({}).narration,true);assert.equal(get({}).music,true);assert.equal(get({narration:false,music:false}).narration,false);assert.equal(get({narration:false,music:false}).music,false)});
test('play rejection releases active voice rather than leaving the queue stuck',async()=>{const a=createAudioDirector({base:root,makeAudio:u=>{let m=new MockAudio(u);m.play=()=>Promise.reject(new Error('blocked'));return m}});a.install(manifest);assert(a.play('opening.mp3'));await Promise.resolve();await Promise.resolve();assert.equal(a.busy,false)});
