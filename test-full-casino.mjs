import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {buildCasino} from './deploy/build-casino.mjs';
import {siteAssetPath,sitePagePolicy} from './src/site-assets.ts';
import {GAMES} from './src/table-games.ts';
import {RULES} from './src/slot-engine.ts';
import {MachineCore} from './src/machine.ts';
import {openStore,localServer} from './local.mjs';
const {out}=buildCasino();
const games=['baccarat','roulette','poker','slots','blackjack','solitaire','tunk','pitty-pat','craps','dominoes'];
const read=p=>readFileSync(join(out,p),'utf8');
test('full casino build contains real media, game links, all cabinets and 3D portals',()=>{
 const lobby=read('index.html'),floor=read('casino-floor/index.html'),walk=read('casino-floor/walk.js');
 for (const game of games) {
  assert.ok(lobby.includes('/room?game='+game),game);
  assert.ok(floor.includes('/room?game='+game),game);
 }
 for(const f of ['slots.html','orbital.html','room.html','admin.html','pair.html','display.html','casino-floor/walk.js','media/rooms.webp','media/blueback-opening.mp4'])assert.ok(existsSync(join(out,f)),f);
 assert.ok(floor.includes('id="walkEnter"'));
 assert.ok(walk.includes("TextureLoader().load('/media/rooms.webp'"));
 assert.ok(walk.includes('ray.intersectObjects(portals)'));
 assert.deepEqual(readFileSync(join(out,'media/rooms.webp')),readFileSync('public/media/rooms.webp'));
 assert.equal(readFileSync(join(out,'media/blueback-opening.mp4')).subarray(4,8).toString(),'ftyp');
});
test('scope CSP only to pages requiring the existing 3D or standalone rendering',()=>{
 assert.equal(siteAssetPath('/casino-floor/'),'/casino-floor/index.html');
 assert.equal(siteAssetPath('/room'),'/room.html');
 assert.match(sitePagePolicy('/casino-floor/index.html'),/https:\/\/unpkg.com/);
 assert.match(sitePagePolicy('/slots.html'),/frame-ancestors 'none'/);
 assert.match(sitePagePolicy('/orbital.html'),/connect-src 'none'/);
 for(const path of ['/index.html','/room.html','/admin.html','/casino/rooms','/spin'])assert.equal(sitePagePolicy(path),undefined);
});
test('staged site preview serves all game URLs and the actual backend',async()=>{
 const store=openStore(),server=localServer(new MachineCore(store),{assetsDir:out});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  for(const path of ['/',...games.map(game=>'/room?game='+game),'/cabinet','/slots.html','/orbital.html','/casino-floor/','/casino-floor/walk.js','/casino-floor/three.module.js','/blueback3d.js','/doors.css','/media/rooms.webp','/admin','/display','/pair']){
   const res=await fetch(origin+path);assert.equal(res.status,200,path);await res.arrayBuffer();
  }
  const redirect=await fetch(origin+'/casino-floor',{redirect:'manual'});assert.equal(redirect.status,308);
  const floor=await fetch(origin+'/casino-floor/');assert.match(floor.headers.get('content-security-policy'),/unpkg.com/);await floor.text();
  const room=await fetch(origin+'/room');assert.doesNotMatch(room.headers.get('content-security-policy'),/unsafe-inline/);await room.text();
  const health=await fetch(origin+'/health');assert.equal(health.status,200);await health.text();
  const unauthorized=await fetch(origin+'/casino/rooms');assert.equal(unauthorized.status,401);await unauthorized.text();
  const video=await fetch(origin+'/media/blueback-opening.mp4',{headers:{Range:'bytes=0-31'}});
  assert.equal(video.status,206);assert.equal((await video.arrayBuffer()).byteLength,32);
 }finally{
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));store.db.close();
 }
});
test('served voice controls, captions and hashes belong to the stamped casino build',async()=>{
 const store=openStore(),server=localServer(new MachineCore(store),{assetsDir:out});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  const manifest=await (await fetch(origin+'/build.json')).json();
  assert.match(manifest.id,/^[a-f0-9]{12}$/);
  for(const url of ['/','/cabinet','/room','/casino-floor/','/slots.html','/orbital.html']){
   const page=await (await fetch(origin+url)).text();
   assert.ok(page.includes('Build '+manifest.id+' · Check audio'),url);
   if(!url.endsWith('.html'))assert.ok(page.includes('/casino-audio.js?build='+manifest.id),url);
  }
  assert.ok(manifest.controls['stage.js'].includes('BBAudio.bindVoice(host)'));
  const greetings=[...GAMES,...Object.keys(RULES)].map(game=>'voice/'+game+'.mp3');
  for(const file of [...greetings,...Object.keys(manifest.controls),'verify-audio.js','verify-audio.html','voice/welcome.mp3']){
   const path='/'+file;
   const res=await fetch(origin+path+(file.endsWith('.js')?'?build='+manifest.id:''));
   assert.equal(res.status,200,path);
   const bytes=Buffer.from(await res.arrayBuffer());
   if(greetings.includes(file)){
    assert.match(res.headers.get('content-type')||'',/^audio\/mpeg/,path);
    assert.ok(bytes.length>0,path);
   }
   assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.sha256[path],path);
   if(file.endsWith('.js'))assert.ok(bytes.toString().startsWith('// Blueback Gaming build '+manifest.id),path);
   for(const marker of manifest.controls[file]||[])assert.ok(bytes.includes(marker),marker);
  }
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));store.db.close()}
});

test('I-70 road kit ships only its own small files, keeps the lines where the game drives and never writes the drive',async()=>{
 const {i70Kit}=await import('./deploy/build-casino.mjs'),K=await import('data:text/javascript;base64,'+readFileSync('axiom0-casino/floor/i70-kit.js').toString('base64'));
 assert.deepEqual(Object.values(K.KIT_FILES).sort(),Object.keys(i70Kit).sort());
 let total=0;for(const [name,src] of Object.entries(i70Kit)){const b=readFileSync(join(out,'casino-floor',name));assert.deepEqual(b,readFileSync(join('assets/photoreal',src)));assert.ok(b.length<1.5e6,name);total+=b.length;}
 for(const f of ['i70-kit.js','i70-kit-loaders.js'])total+=readFileSync(join(out,'casino-floor',f)).length;
 assert.ok(total<3e6,'kit download '+total);assert.ok(!existsSync(join(out,'assets/photoreal')));
 // same paint and pavement edges as the original road texture
 assert.deepEqual([K.PROFILE.inner,K.PROFILE.yellow,K.PROFILE.dash,K.PROFILE.white,K.PROFILE.outer],[6.5,7.5,11.2,14.9,17.5]);assert.ok(K.PROFILE.rail>21);
 const pc={width:1280,cores:8,memory:8,maxTexture:16384,gpu:'ANGLE (NVIDIA)'};
 assert.equal(K.pickTier(pc),'high');assert.equal(K.pickTier({...pc,memory:null}),'high');
 for(const low of [{coarse:true,quality:'high'},{touch:true,quality:'high'},{quality:'low'},{saveData:true},{width:800},{cores:2},{memory:2},{maxTexture:4096},{gpu:'Google SwiftShader'}])assert.equal(K.pickTier({...pc,...low}),'low',JSON.stringify(low));
 assert.equal(K.pickTier({...pc,gpu:'SwiftShader',quality:'high'}),'high');
 assert.ok(K.retroGlow(40,0,1)>.99);assert.ok(Math.abs(K.retroGlow(40,1,1)-.35)<1e-9);assert.equal(K.retroGlow(40,0,-1),0);assert.ok(K.retroGlow(300,0,1)<K.retroGlow(100,0,1));
 // sustained slow frames trip the fallback at any speed; a lone stall or the gap after a hidden tab does not
 const runs=(w,list)=>list.findIndex(x=>w.frame(x))+1,many=(n,x)=>Array(n).fill(x);
 for(const x of [.05,.3,.7,1.5,4]){const n=runs(K.slowWatch(),many(400,x));assert.ok(n>0&&n*x<=Math.max(5*x,6+2*x)+1e-6,x+' s frames: '+n);}
 for(const stall of [.6,3,60])for(const at of [0,5,300])assert.equal(runs(K.slowWatch(),[...many(at,1/60),stall,...many(2000,1/60)]),0,'stall '+stall);
 assert.equal(runs(K.slowWatch(),many(2000,1/30)),0,'30 fps stays');
 {const w=K.slowWatch(),again=K.slowWatch();for(let i=0;i<4;i++){assert.equal(w.frame(2),false);again.frame(2);}w.skipNext();assert.equal(w.frame(2),false,'skipped');assert.equal(again.frame(2),true);assert.equal(w.frame(2),true,'counting resumes');}
 const src=readFileSync('axiom0-casino/floor/i70-kit.js','utf8');assert.doesNotMatch(src,/\bst\.\w+\s*(=(?!=)|[-+*/]=|\+\+|--)/);assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage/);
});
