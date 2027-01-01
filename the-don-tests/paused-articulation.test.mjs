import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
if(!existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url))){
 const three=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){
  if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.includes('/the-don/'))
   return {url:three,shortCircuit:true};
  return next(specifier,context);
 }});
}
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
const {WorldRenderer}=await import('../public/the-don/render.js');
const p={x:4,z:-6,heading:.25,hp:100};
const lipVertices=root=>[root.userData.upperLip,root.userData.lowerLip,root.userData.mouth].map(o=>Array.from(o.geometry.attributes.position.array));
const withoutAperture=s=>{const {mouthAperture,...other}=s.expression;return {...s,expression:other}};
test('paused recorded articulation releases the mouth seam without updating any other pose or scene state',t=>{
 for(const level of [.25,.75,1]){
  const root=buildCharacterRig(true),player=buildCharacterRig(false);
  updateCharacterRig(root,p,0,true,null,'checkin',true);
  updateCharacterRig(root,p,.04,false,null,'checkin',true,0,level);
  const before=rigSnapshot(root),vertices=lipVertices(root),playerBefore=rigSnapshot(player);
  let renders=0;
  const world={ally:root,player,renderGameplay(){renders++}};
  WorldRenderer.prototype.freezeNarrationPose?.call(world);
  const after=rigSnapshot(root);
  t.diagnostic(JSON.stringify({level,before:before.expression.mouthAperture,after:after.expression.mouthAperture,renders}));
  assert.equal(after.expression.mouthAperture,.004);
  assert.deepEqual(withoutAperture(after),withoutAperture(before));
  assert.notDeepEqual(lipVertices(root),vertices,'resample attached seam, do not only change proxy scale');
  assert.deepEqual(rigSnapshot(player),playerBefore);
  assert.equal(renders,1);
  WorldRenderer.prototype.freezeNarrationPose?.call(world);
  assert.equal(renders,1,'already silent: no redundant render');
  updateCharacterRig(root,p,.04,false,null,'checkin',true,0,level);
  assert.equal(rigSnapshot(root).expression.mouthAperture,before.expression.mouthAperture,'next real media sample retains the prior articulation range');
 }
});
test('muting an already silent or hurt presentation never changes expression or forces a render',()=>{
 for(const [don,hp,civilian] of [[true,20,false],[true,100,false],[false,100,false],[false,100,true]]){
  const root=buildCharacterRig(don,civilian);
  for(let i=0;i<12;i++)updateCharacterRig(root,{...p,hp},.04,false,null,'wounded',true,0,0);
  const before=rigSnapshot(root),verts=lipVertices(root);
  let renders=0;WorldRenderer.prototype.freezeNarrationPose?.call({ally:root,renderGameplay(){renders++}});
  assert.deepEqual(rigSnapshot(root),before);
  assert.deepEqual(lipVertices(root),verts);
  assert.equal(renders,0);
 }
});
test('real pause handler silences the rendered recording after pausing media, without changing the caption or stepping gameplay',()=>{
 const game=readFileSync(new URL('../public/the-don/game.js',import.meta.url),'utf8');
 const pause=game.slice(game.indexOf('function togglePause(){'),game.indexOf('function doInteraction(){'));
 const calls=[];
 const active={text:'THE DON: I am listening.'};
 const resume=Function('narration','world','captions','keys','input','$','clearShieldFeedback','caption','closeInspection','restorePlayingCaption','performance',`
 let screen='playing',playingBeforePause=false,last=0;
 ${pause}
 return {pause:togglePause,screen:()=>screen};
 `)({pause(){calls.push('pause')},resume(){calls.push('resume')},holdsGameplayCaption:()=>true},
 {freezeNarrationPose(){calls.push('freeze')}},
 {active,suspend(now,o){assert.equal(o.keepActive,true);calls.push('suspend')}},
 new Set(),{fire:true},()=>({}),()=>{},()=>calls.push('caption'),()=>{},()=>calls.push('restore'),{now:()=>123});
 resume.pause();assert.equal(resume.screen(),'paused');assert.deepEqual(calls,['suspend','pause','freeze','caption']);
 resume.pause();assert.equal(resume.screen(),'playing');assert.deepEqual(calls,['suspend','pause','freeze','caption','resume','restore']);
});
