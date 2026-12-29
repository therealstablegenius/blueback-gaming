import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CaptionTimeline} from '../public/the-don/caption-timeline.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {createCharacterSession,openingLine} from '../public/the-don/character-runtime.js';

const game=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
// The actual browser handlers, with only clock, DOM, renderer and media replaced.
// The real browser regression separately verifies the displayed caption and rig.
function fixture(){
 const section=(first,last)=>game.slice(game.indexOf(first),game.indexOf(last,game.indexOf(first)));
 const captionStart=game.includes('function paintCaption')?'function paintCaption':'function caption';
 const handlers=section(captionStart,'function launch')+section('function togglePause','function doInteraction')+section('function openPanel','function setMode');
 return new Function('CaptionTimeline',`
  let narrationEnabled=true,now=1000,screen='playing',playingBeforePause=false,last=0,captionUntil=0,context=null;
  const captions=new CaptionTimeline(),media=[],elements=new Map(),performance={now:()=>now},keys=new Set(),input={fire:false};
  const $=id=>{if(!elements.has(id))elements.set(id,{textContent:'',hidden:false});return elements.get(id)};
  const narration={captionPlaybackDuration:()=>0,isPlayingGameplayCaption:()=>false,holdsGameplayCaption:()=>false,clearGameplayCaption:()=>{},presentGameplayCaption:text=>media.push(text),pause:()=>media.push('pause'),resume:()=>media.push('resume'),stop:()=>media.push('stop')};
  const world={setDialogueContext:value=>{context=value}};
  const closeInspection=()=>{},stopAudio=()=>narration.stop(),panels=[],hud=$('hud'),touch=$('touch'),document={body:{toggleAttribute(){}}};
  ${handlers}
  return {caption,togglePause,openPanel,advance:ms=>{now+=ms},snapshot:()=>({screen,text:$('caption').textContent,context,active:captions.active,suspended:captions.suspended,media:[...media]})};
 `)(CaptionTimeline);
}

test('paused captions preserve the exact remaining duration, including repeated inspection overlays',()=>{
 const c=new CaptionTimeline();
 c.show('Original fictional line',5,'attention',1000);c.suspend(2250);
 c.show('Paused',120,null,2250);c.show('Inspection',120,null,3450);
 assert.deepEqual(c.restore(9000),{text:'Original fictional line',context:'attention',until:12750});
 assert.equal(c.expired(12749),false);assert.equal(c.expired(12750),true);
 c.suspend(10000);assert.deepEqual(c.restore(13000),{text:'Original fictional line',context:'attention',until:15750});
 c.clear();assert.equal(c.restore(16000),null);
});

test('the actual game pause/resume handlers restore the exact fictional caption and facial context in all 18 role/chapter fixtures, without queuing it twice',()=>{
 for(const ep of EPISODES)for(const role of ['ally','don']){
  const session=createCharacterSession(ep,role,{version:1,episodes:{}});
  const line=openingLine(session,ep),context=session.lastContext,f=fixture();
  f.caption(line,6,context);f.advance(1250);f.togglePause();
  assert.equal(f.snapshot().context,null);
  f.caption('THE DON · Original fictional character design. Campaign paused.',120);
  f.advance(22000);f.togglePause();
  let s=f.snapshot();assert.equal(s.screen,'playing');assert.equal(s.text,line);assert.equal(s.context,context);
  assert.equal(s.active.until,1000+1250+22000+4750);
  assert.deepEqual(s.media,[line,'pause','resume']);
  f.advance(1000);f.togglePause();f.advance(3000);f.togglePause();
  s=f.snapshot();assert.equal(s.text,line);assert.equal(s.context,context);
  assert.deepEqual(s.media,[line,'pause','resume','pause','resume']);
 }
});

test('expired captions and panel transitions cannot resurrect a prior speaker or queue a bogus resume recording',()=>{
 for(const role of ['ally','don']){
  const f=fixture(),ep=EPISODES[0],s=createCharacterSession(ep,role,{version:1,episodes:{}}),line=openingLine(s,ep);
  f.caption(line,1,s.lastContext);f.advance(1100);f.togglePause();f.advance(9000);f.togglePause();
  let snap=f.snapshot();assert.equal(snap.text,'Resumed.');assert.equal(snap.context,null);assert.deepEqual(snap.media,[line,'pause','resume']);
  f.caption(line,6,s.lastContext);f.togglePause();f.openPanel('briefing');f.openPanel('playing');
  assert.equal(f.snapshot().text,'');f.togglePause();f.advance(10000);f.togglePause();
  snap=f.snapshot();assert.equal(snap.text,'Resumed.');assert.equal(snap.context,null);
  assert.equal(snap.media.filter(x=>x==='Resumed.').length,0);
 }
});
