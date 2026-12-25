import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {NarrationPlayer,parseNarrationManifest} from '../public/the-don/narration-player.js';
import {speechEnvelope,speechDuration} from '../public/the-don/speech-envelope.js';
import {OPENING,EPISODES} from '../public/the-don/campaign.js';
const dir=new URL('../public/the-don/narration/',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name,dir),'utf8'));
const catalog=read('scripts.json').clips, manifest=read('manifest.json'), evidence=read('reconciliation.json');
const clips=parseNarrationManifest(manifest);
const spoken=evidence.recordings.filter(x=>x.voice==='fictional-don');
const caption=x=>x.key.slice(8);
test('installed original narration is exact catalog/byte provenance, no music or archival recording',()=>{
 assert.equal(catalog.length,230);assert.equal(clips.size,29);
 assert.equal(manifest.files.length,29);assert.equal(new Set(manifest.files).size,29);
 assert.equal(evidence.recordings.length,29);assert.equal(spoken.length,2);
 for(const r of evidence.recordings){
  const c=catalog.find(x=>x.key===r.key);
  assert.ok(c);assert.equal(c.file,r.file);assert.equal(c.voice,r.voice);
  assert.equal(clips.get(c.key),r.file);
  const bytes=readFileSync(new URL(r.file,dir));
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,r.sourceBlob);assert.equal(bytes.length,r.bytes);
  assert.ok(r.durationSeconds>2&&r.activeFrames>5&&r.rmsDbFS>-40);
  assert.ok(!/score|archiv/i.test(r.file));
 }
 assert.equal(catalog.find(c=>c.key==='opening').text,OPENING);
 for(const e of EPISODES){
  assert.equal(clips.get('episode-'+e.id),'episode-'+e.id+'.mp3');
  assert.equal(clips.get('ending-'+e.id),'ending-'+e.id+'.mp3');
  assert.equal(catalog.find(c=>c.key==='episode-'+e.id).text,'Episode '+e.id+'. '+e.name+'. '+e.narrative+' Mission objective: '+e.brief);
  assert.equal(catalog.find(c=>c.key==='ending-'+e.id).text,e.ending);
 }
 assert.equal(clips.get('failure'),'failure.mp3');
 assert.equal(catalog.filter(c=>!clips.has(c.key)).length,201);
});
test('energy articulation uses the current media clock, never another role, narrator or stale caption',()=>{
 const audio=[];const p=new NarrationPlayer({makeAudio:file=>{
  const a={file,currentTime:0,readyState:4,paused:true,play(){this.paused=false},pause(){this.paused=true}};audio.push(a);return a;
 }});p.install(manifest);
 for(const r of spoken){
  const msg=caption(r);p.sequence(r.key);const a=audio.at(-1);
  assert.equal(p.captionSpeechDuration(msg),r.durationSeconds);
  assert.equal(p.speechLevel(msg),0);
  let nonzero=0,max=0;
  for(let t=0;t<r.durationSeconds;t+=.04){a.currentTime=t;const v=p.speechLevel(msg);assert.equal(v,speechEnvelope(r.file,t));assert.ok(v>=0&&v<=1);if(v>0)nonzero++;max=Math.max(max,v)}
  assert.ok(nonzero>=20&&max>.85);
  const t=Array.from({length:Math.floor(r.durationSeconds/.04)},(_,i)=>i*.04).find(t=>speechEnvelope(r.file,t)>.5);a.currentTime=t;
  assert.equal(p.speechLevel(msg.replace('THE DON:','COALITION PARTNER:')),0);
  assert.equal(p.speechLevel('Unrelated caption'),0);
  a.readyState=1;assert.equal(p.speechLevel(msg),0);a.readyState=4;
  a.seeking=true;assert.equal(p.speechLevel(msg),0);a.seeking=false;
  p.pause();assert.equal(p.speechLevel(msg),0);p.resume();assert.ok(p.speechLevel(msg)>.5);
  a.onended();assert.equal(p.speechLevel(msg),0);
 }
 p.sequence('episode-1');assert.equal(p.speechLevel(caption(spoken[0])),0);
 p.setEnabled(false);assert.equal(p.speechLevel(caption(spoken[0])),0);
});
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){const pinned=import.meta.resolve('three');registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};return next(specifier,context)}})}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig,rigSnapshot}=await import('../public/the-don/character-rig.js');
test('only healthy Don companion skin-conforming seam uses measured energy; silent/other-role geometry preserved',t=>{
 const actor={x:0,z:0,heading:0,hp:100};
 const rig=buildCharacterRig(true);
 let max=0,min=1,liftMin=Infinity,liftMax=-Infinity;
 for(const level of [0,.25,.5,.75,1,0]){
  updateCharacterRig(rig,actor,1/60,false,null,'checkin',true,null,level);rig.updateMatrixWorld(true);
  const u=rig.userData,ap=rigSnapshot(rig).expression.mouthAperture;
  assert.ok(Math.abs(ap-(.004+.010*level))<.00011);min=Math.min(min,ap);max=Math.max(max,ap);
  for(const part of [u.upperLip,u.lowerLip]){
   const pos=part.geometry.attributes.position;
   for(const row of [0,2,4])for(const col of [3,7,12,17,21]){
    const v=u.head.worldToLocal(part.localToWorld(new T.Vector3().fromBufferAttribute(pos,row*25+col)));
    const ray=new T.Raycaster(u.head.localToWorld(new T.Vector3(v.x,v.y,.7)),new T.Vector3(0,0,-1).transformDirection(u.head.matrixWorld));
    const hit=ray.intersectObject(u.headSkin,false)[0];assert.ok(hit);
    const lift=v.z-u.head.worldToLocal(hit.point.clone()).z;
    liftMin=Math.min(liftMin,lift);liftMax=Math.max(liftMax,lift);
    assert.ok(lift>-.004&&lift<.011);
   }
  }
 }
 for(const [isDon,companion,hp,instant] of [[true,false,100,false],[false,true,100,false],[true,true,20,false],[true,true,100,true]]){
  const r=buildCharacterRig(isDon);updateCharacterRig(r,{...actor,hp},1/60,instant,null,'checkin',companion,null,1);
  const ap=rigSnapshot(r).expression.mouthAperture;assert.ok(ap<.0073);
 }
 t.diagnostic(JSON.stringify({min,max,liftMin,liftMax,vertexChecks:180}));
});
