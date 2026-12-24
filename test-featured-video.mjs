import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fitVideo,truthRoof,hallSite,inRange,mayEnableSound} from './axiom0-casino/floor/bb-video-billboard-core.js';

test('portrait and landscape clips fit without stretching',()=>{
  assert.deepEqual(fitVideo(1080,1920),{width:3.9375,height:7});
  assert.deepEqual(fitVideo(1920,1080),{width:12,height:6.75});
  assert.equal(fitVideo(0,1920),null);
});
test('Truth billboard is anchored to the actual built entertainment row',()=>{
  assert.deepEqual(truthRoof({x:11.5,z:-34.5}),{x:0,z:0,y:9.1,yaw:Math.PI,raise:2.2});
  assert.equal(truthRoof(null),null);
});
test('City Hall selection skips streets, occupied and unloaded candidates',()=>{
  assert.equal(hallSite({x:0,z:0},()=>false,()=>45),null);
  assert.equal(hallSite({x:0,z:0},()=>true,()=>null),null);
  assert.deepEqual(hallSite({x:0,z:0},(x,z)=>x===8&&z===30,()=>45),{x:8,z:30,y:45,yaw:0,raise:2.2});
});
test('proximity hysteresis and document visibility stop background video',()=>{
  assert.equal(inRange(180,false),false);
  assert.equal(inRange(180,true),true);
  assert.equal(inRange(201,true),false);
  assert.equal(inRange(10,true,true),false);
});
test('feature remains separate from global rotation and limited to KC',()=>{
  const truth=readFileSync('axiom0-casino/floor/truth-ave.js','utf8');
  const map=readFileSync('axiom0-casino/floor/kc-3d.js','utf8');
  const mod=readFileSync('axiom0-casino/floor/bb-video-billboard.js','utf8');
  assert.match(truth,/CITY\.id === 'kc' && atlas\.burningSpear/);
  assert.match(map,/hallSite\(hallAnchor/);
  assert.match(mod,/config\?\.enabled!==true/);
  assert.match(mod,/video\.playsInline=true/);
  assert.match(mod,/video\.muted=true/);
  assert.match(mod,/video\.loop=true/);
});

test('sound requires an active nearby screen and never bypasses mute, visibility or reduced motion',()=>{
  const ok={near:true,active:true,hidden:false,allowed:true,failed:false,reducedMotion:false};
  assert.equal(mayEnableSound(ok),true);
  for(const delta of [{near:false},{active:false},{hidden:true},{allowed:false},{failed:true},{reducedMotion:true}])
    assert.equal(mayEnableSound({...ok,...delta}),false);
});
test('unmuting is contained within the explicit billboard action; auto-start remains muted',()=>{
  const mod=readFileSync('axiom0-casino/floor/bb-video-billboard.js','utf8');
  assert.match(mod,/soundButton\.addEventListener\('click',onSoundClick\)/);
  assert.match(mod,/function toggleSound\(\)/);
  assert.equal((mod.match(/video\.muted=false/g)||[]).length,1);
  assert.match(mod,/video\.muted=true; video\.defaultMuted=true/);
  assert.match(mod,/if\(!near\) \{\s+muteSound\(\)/);
  assert.match(mod,/document\.pointerLockElement!==canvas/);
  assert.match(mod,/ray\.intersectObject\(face,false\)/);
});
