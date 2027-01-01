import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NarrationPlayer} from '../public/the-don/narration-player.js';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';
const source=name=>readFileSync(new URL('../public/the-don/'+name,import.meta.url),'utf8');
const game=source('game.js'), render=source('render.js'), manifest=JSON.parse(source('narration/manifest.json'));
const text=Object.keys(manifest.clips).find(k=>manifest.clips[k]==='line-0020.mp3').slice(8);
const section=(str,a,b)=>{const start=str.indexOf(a),end=str.indexOf(b,start);assert.ok(start>=0&&end>start);return str.slice(start,end)};
function fixture(initial='playing'){
 const doc=new EventTarget(),win=new EventTarget(),canvas=new EventTarget(),elements=new Map();
 const $=id=>{if(!elements.has(id))elements.set(id,{hidden:true,disabled:false});return elements.get(id)};
 let now=1000,steps=0,updates=0,freezes=0,launches=0,signals=0;
 const original={file:'',currentTime:.48,paused:true,ended:false,readyState:4,play(){this.paused=false},pause(){this.paused=true}};
 const narration=new NarrationPlayer({makeAudio(file){original.file=file;return original},now:()=>now});
 narration.install(manifest); if(initial==='playing'){narration.presentGameplayCaption(text);}
 const captions=new CaptionTimeline();
 if(initial==='playing')captions.show(text,7,'checkin',now);
 const world={renderer:{domElement:canvas},contextLost:false,freezeNarrationPose(){freezes++},endInspection(){},setDialogueContext(){},update(){updates++},setup(){launches++}};
 doc.addEventListener('don-context-lost',()=>signals++);
 // Evaluate the exact source callback, not a replacement event or invented bubble.
 const callback=section(render,"this.renderer.domElement.addEventListener('webglcontextlost'",';this.world=new');
 Function('document',callback).call(world,doc);
 const gameHandler=section(game,game.includes("document.addEventListener('don-context-lost'")?"document.addEventListener('don-context-lost'":"window.addEventListener('don-context-lost'",'async function adaptBlueback');
 const run=Function('window','document','$','narration','captions','world','initial','clock','onStep',`
 let screen=initial,playingBeforePause=false,last=clock(),keys=new Set(),input={fire:false},inspecting=false,raf=0,pad=null;
 const performance={now:clock},state={time:0,status:'playing',events:[]},character={};
 const clearShieldFeedback=()=>{},closeInspection=()=>{inspecting=false;world.endInspection()},restorePlayingCaption=()=>captions.restore(clock());
 const caption=(t,d)=>{captions.show(t,d,null,clock());$('caption').textContent=t};
 const requestAnimationFrame=()=>0,keyInput=()=>({}),step=(s,dt)=>{s.time+=dt;onStep()},observeCharacter=()=>{},updateGameplayCaption=()=>{},refreshHUD=()=>{},end=()=>{};
 ${section(game,'function togglePause(){','function doInteraction(){')}
 ${gameHandler}
 ${section(game,'let hudTime=0;','try{world=new WorldRenderer(stage)')}
 return {togglePause,tick,snapshot:()=>({screen,time:state.time})};
 `)(win,doc,$,narration,captions,world,initial,()=>now,()=>steps++);
 return {run,world,original,narration,$,
   lose(){const event=new Event('webglcontextlost',{cancelable:true});canvas.dispatchEvent(event);assert.equal(event.defaultPrevented,true);},
   advance(ms){now+=ms;run.tick(now)},counts:()=>({steps,updates,freezes,launches,signals})};
}
test('native non-bubbling graphics-loss signal pauses the actual session and recorded cue',()=>{
 const f=fixture();f.advance(16);assert.equal(f.original.paused,false);const before=f.run.snapshot();
 f.lose();f.advance(250);
 assert.equal(f.counts().signals,1);
 assert.equal(f.world.contextLost,true);
 assert.equal(f.run.snapshot().screen,'paused');
 assert.equal(f.run.snapshot().time,before.time);
 assert.equal(f.original.file,'line-0020.mp3');assert.equal(f.original.currentTime,.48);assert.equal(f.original.paused,true);
 assert.equal(f.narration.status().playing,false);
 assert.equal(f.$('graphics-loss').hidden,false);assert.equal(f.$('pause').disabled,true);assert.equal(f.$('pause').textContent,'Paused');
 assert.equal(f.$('inspect-character').disabled,true);assert.equal(f.$('gameplay-camera').disabled,true);
});
test('loss is latched until reload; Escape/map-close equivalent cannot resume or trigger a second loss action',()=>{
 const f=fixture();f.advance(16);f.lose();const snapshot=f.run.snapshot(),counts=f.counts();
 f.run.togglePause();f.advance(500);f.run.togglePause();f.lose();f.advance(500);
 assert.equal(f.run.snapshot().screen,'paused');
 assert.deepEqual(f.run.snapshot(),snapshot);assert.deepEqual(f.counts(),counts);
 assert.equal(f.original.paused,true);
});
test('loss before deployment exposes recovery notice and stops frame updates without starting a campaign',()=>{
 const f=fixture('briefing');f.advance(16);const updates=f.counts().updates;
 f.lose();f.advance(500);
 assert.equal(f.run.snapshot().screen,'briefing');
 assert.equal(f.$('graphics-loss').hidden,false);assert.equal(f.$('launch').disabled,true);
 assert.equal(f.counts().updates,updates);
 assert.ok(game.includes('function launch(){if(!world||world.contextLost)return;'));
});
test('no-loss control continues to step and render; deliberate pause/resume still works',()=>{
 const f=fixture();f.advance(16);const before=f.run.snapshot().time;
 f.run.togglePause();f.advance(200);
 assert.equal(f.run.snapshot().time,before);assert.equal(f.original.paused,true);
 f.run.togglePause();f.advance(16);
 assert.ok(f.run.snapshot().time>before);assert.equal(f.original.paused,false);
 assert.equal(f.$('graphics-loss').hidden,true);assert.equal(f.counts().steps,2);assert.equal(f.counts().updates,2);
});
