import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {buildCasino} from './deploy/build-casino.mjs';
import {siteAssetPath,sitePagePolicy,assetType} from './src/site-assets.ts';
import {GAMES} from './src/table-games.ts';
import {RULES} from './src/slot-engine.ts';
import {MachineCore,SECURITY} from './src/machine.ts';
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
 for(const path of ['/index.html','/admin.html','/casino/rooms','/spin'])assert.equal(sitePagePolicy(path),undefined);
 // The tables get the standard policy plus one thing: YouTube's player, for Sexchun 8 Radio.
 assert.equal(sitePagePolicy('/room.html').replace(' frame-src https://www.youtube-nocookie.com;',''),SECURITY['Content-Security-Policy']);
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
   // Robust check: visible badge or the stamped meta (casino-floor page is large; meta is always present)
   const hasBadge = page.includes('Build '+manifest.id+' · Check audio');
   const hasMeta = page.includes('name="blueback-build" content="'+manifest.id+'"');
   assert.ok(hasBadge || hasMeta, url + ' missing build stamp');
   if(!url.endsWith('.html'))assert.ok(page.includes('/casino-audio.js?build='+manifest.id),url);
   if(url==='/'){
    assert.deepEqual([...page.matchAll(/\/casino-audio\.js\?build=([a-f0-9]{12})/g)].map(m=>m[1]),[manifest.id], 'lobby audio script must use only the current build');
    assert.deepEqual([...page.matchAll(/\/lobby\.js\?build=([a-f0-9]{12})/g)].map(m=>m[1]),[manifest.id], 'lobby controller must use only the current build');
    assert.deepEqual([...page.matchAll(/<meta name="blueback-build" content="([a-f0-9]{12})">/g)].map(m=>m[1]),[manifest.id], 'lobby must have one current build marker');
    assert.deepEqual([...page.matchAll(/class="bb-build"[^>]*>Build ([a-f0-9]{12}) · Check audio/g)].map(m=>m[1]),[manifest.id], 'lobby must have one current audio diagnostics link');
   }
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
