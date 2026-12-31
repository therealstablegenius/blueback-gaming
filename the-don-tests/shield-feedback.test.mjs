import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {createRun,triggerShield} from '../public/the-don/game-core.js';
import {EPISODES} from '../public/the-don/campaign.js';
const src=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../public/the-don/index.html',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../public/the-don/narration/manifest.json',import.meta.url),'utf8'));
const msg='THE DON: I am listening. What matters now is getting everyone home. [fictional dialogue]';
const hint='Protective field is recharging.';
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
function fixture(enabled=true){
 let now=1000,id=0;const timers=new Map(),elements=new Map(),made=[];
 const state=createRun(EPISODES[0],'ally');
 const narration=new NarrationPlayer({enabled,now:()=>now,makeAudio(file){
  const a={file,currentTime:0,readyState:4,paused:true,ended:false,play(){this.paused=false},pause(){this.paused=true},
    finish(){this.currentTime=6.68;this.ended=true;this.paused=true;this.onended?.()}};
  made.push(a);return a;
 }});
 narration.install(manifest);
 const get=id=>{if(!elements.has(id))elements.set(id,{textContent:''});return elements.get(id)};
 const f=new Function('CaptionTimeline','narration','state','triggerShield','clock','enabled','$','setTimeout','clearTimeout',`
 let screen='playing',narrationEnabled=enabled;
 const captions=new CaptionTimeline(),performance={now:clock},world={setDialogueContext(){}};
 ${section('function paintCaption','function launch')}
 ${section('function doShield',"window.addEventListener('keydown'")}
 caption(${JSON.stringify(msg)},5,'checkin');state.shield=0;
 return {doShield,caption,clear:()=>typeof clearShieldFeedback==='function'&&clearShieldFeedback(),
 snap:()=>({text:captions.active?.text,until:captions.active?.until,context:captions.active?.context,feedback:$('shield-feedback').textContent})};
 `)(CaptionTimeline,narration,state,triggerShield,()=>now,enabled,get,(fn,ms)=>{timers.set(++id,{fn,at:now+ms});return id},i=>timers.delete(i));
 return {...f,state,narration,made,timers,advance(ms){now+=ms;for(const [id,t] of timers)if(t.at<=now){timers.delete(id);t.fn()}}};
}
test('failed shield input during an exact recorded line keeps its caption, owner, and media clock',()=>{
 const f=fixture();const a=f.made[0];a.currentTime=.52;const before=f.snap();
 f.doShield();assert.deepEqual({...f.snap(),feedback:''},before);assert.equal(f.snap().feedback,hint);
 assert.equal(a.paused,false);assert.equal(a.currentTime,.52);assert.equal(f.narration.speechLevel(msg)>0,true);
 assert.equal(f.state.shield,0);assert.equal(f.state.shieldActive,0);assert.deepEqual(f.state.events,[]);
 f.advance(1000);f.doShield();assert.equal(f.timers.size,1);
 f.advance(2499);assert.equal(f.snap().feedback,hint);f.advance(1);assert.equal(f.snap().feedback,'');
 assert.equal(f.snap().text,msg);a.finish();assert.equal(f.narration.status().playing,false);
});
test('a failed repeat during the original field-activation recording preserves that recorded feedback too',()=>{
 const f=fixture();f.caption('Protective field active.',4);const a=f.made.at(-1);
 assert.equal(a.file,'cue-0216.mp3');a.currentTime=1;
 f.doShield();assert.equal(f.snap().text,'Protective field active.');
 assert.equal(f.snap().feedback,hint);assert.equal(a.paused,false);assert.equal(a.currentTime,1);
});
test('normal failed input outside advancing recorded audio still shows the current text caption',()=>{
 for(const kind of ['muted','buffering','ended']){
  const f=fixture(kind!=='muted');if(kind==='buffering')f.made[0].readyState=2;
  if(kind==='ended')f.made[0].finish();
  f.doShield();assert.equal(f.snap().text,hint,kind);assert.equal(f.snap().feedback,'',kind);
 }
});
test('valid shield activation still reaches the original core and clears obsolete side feedback',()=>{
 const f=fixture();f.made[0].currentTime=1;
 f.doShield();f.state.shield=60;f.doShield();
 assert.equal(f.state.shield,30);assert.equal(f.state.shieldActive,4);
 assert.deepEqual(f.state.events,['Protective field active.']);assert.equal(f.snap().feedback,'');
 assert.equal(f.timers.size,0);
});
test('the separate feedback is an accessible status and is cleared on pause and scene changes',()=>{
 assert.ok(html.includes('<div id="shield-feedback" role="status"></div>'),"missing separate live status");
 assert.match(src,/function openPanel\(id\)\{clearShieldFeedback\(\)/);
 assert.match(src,/function togglePause\(\)\{if\(screen==='playing'\)\{clearShieldFeedback\(\)/);
 const f=fixture();f.doShield();f.clear();assert.equal(f.snap().feedback,'');assert.equal(f.timers.size,0);
});
