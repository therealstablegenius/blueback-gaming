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
   assert.ok(page.includes('Build '+manifest.id+' · Check audio'),url);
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

test('I-70 road kit ships only its own small files, keeps the lines where the game drives and never writes the drive',async()=>{
 const {i70Kit}=await import('./deploy/build-casino.mjs'),K=await import('data:text/javascript;base64,'+readFileSync('axiom0-casino/floor/i70-kit.js').toString('base64'));
 assert.deepEqual(Object.values(K.KIT_FILES).sort(),Object.keys(i70Kit).sort());
 let total=0;for(const [name,src] of Object.entries(i70Kit)){const b=readFileSync(join(out,'casino-floor',name));assert.deepEqual(b,readFileSync(join('assets/photoreal',src)));assert.ok(b.length<1.5e6,name);total+=b.length;}
 {const {streetKit}=await import('./deploy/build-casino.mjs');let full=0,phone=0;for(const [name,src] of Object.entries(streetKit)){const b=readFileSync(join(out,'casino-floor',name));assert.deepEqual(b,readFileSync(join('assets/photoreal',src)));if(name.includes('-512'))phone+=b.length;else full+=b.length;}assert.ok(full<8e5&&phone<1.6e5,`${full} ${phone}`);}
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
// the I-70 parts that import each other, as plain modules: the first one named is returned
async function loadI70(...names){const dir=mkdtempSync(join(tmpdir(),'i70-'));for(const f of names)writeFileSync(join(dir,f+'.mjs'),readFileSync(`axiom0-casino/floor/${f}.js`,'utf8').replace(/'\.\/(i70-[\w-]+)\.js'/g,"'./$1.mjs'"));return import(pathToFileURL(join(dir,names[0]+'.mjs')).href);}
test('I-70 player car: same box as the block car, same numbers dealt to the drive, looks only',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-car.js','utf8'),C=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 for(const detail of [false,true]){const b=C.buildBody(detail),w=C.buildWheel(detail);let n=w.triangles*4;assert.deepEqual(Object.keys(b).sort(),['glass','head','paint','plate','tail','trim']);assert.deepEqual(C.buildBody(detail),b,'same car every time');
  for(const p of [...Object.values(b),w]){n+=p.triangles;assert.ok([p.position,p.normal,p.color,p.uv].every(a=>a.every(Number.isFinite)));for(let i=0;i<p.position.length;i+=3)if(p!==w)assert.ok(Math.abs(p.position[i])<=C.BOX.x&&p.position[i+1]>=0&&p.position[i+1]<=C.BOX.y&&Math.abs(p.position[i+2])<=C.BOX.z,'inside the old box');}
  let out=0,r=0;for(let i=0;i<w.position.length;i+=3){out=Math.max(out,Math.abs(w.position[i]));r=Math.max(r,Math.hypot(w.position[i+1],w.position[i+2]));}assert.ok(C.WHEELS.x+out<=C.BOX.x);assert.ok(Math.abs(r-C.WHEELS.r)<1e-9,'tyres touch the road');assert.ok(n<(detail?6500:3600),'triangles '+n);}
 assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\.|import /);
 // three.js takes numbers from Math.random for every object it makes: the block car is still made, and dressing it makes nothing
 const game=readFileSync(floor+'i70.js','utf8');assert.match(game,/: makeCar\(playerColor\);[\s\S]{0,260}playerCar\.dress\(player, playerColor\);/);assert.equal(game.match(/createPlayerCar\(/g).length,1);
 assert.doesNotMatch(src.match(/dress\(group, color\) \{.*/)[0],/new THREE/);assert.doesNotMatch(src.match(/update\(dt, v, steer = 0\) \{[\s\S]*?\n    \}/)[0],/new THREE/);
});
test('I-70 motorcycle and rider: no taller or longer than the block bike, same numbers dealt to the drive, looks only',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-bike.js','utf8'),shop=readFileSync(floor+'i70-vehicle.js','utf8'),{buildBike,BOX,TYRE}=await loadI70('i70-bike','i70-car','i70-vehicle');
 for(const detail of [false,true]){const b=buildBike(detail);assert.deepEqual(buildBike(detail),b,'same bike every time');assert.ok(b.triangles<(detail?7000:3500),'triangles '+b.triangles);let low=9,gold=0;
  for(const k of ['position','normal','color','kind','axle'])assert.ok(b[k].every(Number.isFinite),k);
  for(let i=0,v=0;i<b.position.length;i+=3,v++){const [x,y,z]=b.position.slice(i,i+3);low=Math.min(low,y);if(y>1.6&&b.color[i]>.9&&b.color[i+1]<.5)gold++;assert.ok(Math.abs(x)<=BOX.x&&y>=-1e-9&&y<=BOX.y&&Math.abs(z)<=BOX.z,'inside the box');if(b.axle[v*2])assert.ok(b.axle[v*2]===TYRE.r&&Math.hypot(y-TYRE.r,z-b.axle[v*2+1])<=TYRE.r+1e-9,'only wheels turn');}
  assert.ok(low<.03,'tyres touch the road');assert.ok(gold>100,'the helmet is gold');}
 assert.ok(BOX.y<=2.06&&BOX.z<=1.19);for(const s of [src,shop])assert.doesNotMatch(s,/Math\.random|fetch\(|localStorage|\bst\./);
 const game=readFileSync(floor+'i70.js','utf8');assert.match(game,/makeBike\(playerColor\) : makeCar\(playerColor\);[\s\S]{0,420}playerBike\.dress\(player, playerColor\);/);assert.equal(game.match(/createPlayerBike\(/g).length,1);assert.match(game,/st\.veh === 'bike' \? -st\.lv \* 0\.09 : 0\)/,'same lean');
 assert.doesNotMatch(src.match(/dress\(group, color\) \{.*/)[0],/new THREE|clone\(\)\.uuid/);assert.doesNotMatch(src.match(/update\(dt, v\) \{.*/)[0],/new THREE/);
});
test('I-70 traffic and trooper cars: the old lengths and widths, no random numbers, nothing made while driving',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-fleet.js','utf8'),F=await loadI70('i70-fleet','i70-light','i70-car','i70-vehicle');
 const box=(name,b,max,{x,z0,z1,y})=>{assert.ok(b.triangles<max,name+' triangles '+b.triangles);for(const k of ['position','normal','color','kind','axle'])assert.ok(b[k].every(Number.isFinite),name+' '+k);let low=9;for(let i=0,v=0;i<b.position.length;i+=3,v++){const [px,py,pz]=b.position.slice(i,i+3);low=Math.min(low,py);assert.ok(Math.abs(px)<=x&&py>=-1e-9&&py<=y&&pz>=z0&&pz<=z1,`${name} inside its box ${px} ${py} ${pz}`);const r=b.axle[v*2];if(r)assert.ok(Math.hypot(py-r,pz-b.axle[v*2+1])<=r+1e-9,name+': only wheels turn');}assert.ok(low<.06,name+' stands on the road');};
 const car={x:F.CAR.x,z0:-F.CAR.z,z1:F.CAR.z,y:1.85},truck={x:F.TRUCK.x,z0:F.TRUCK.rear,z1:F.TRUCK.front,y:F.TRUCK.y},reds=b=>[3,4].map(n=>b.kind.filter((v,i)=>i%3===2&&v===n).length);
 for(const d of [false,true]){for(const k of F.KINDS)box(k,F.buildCar(k,d),d?3700:2300,car);box('patrol',F.buildCar('sedan',d,true),d?3900:2600,car);box('tractor',F.buildTractor(d),d?3400:2000,truck);for(const k of F.TRAILERS)box(k,F.buildTrailer(k,d),d?4300:2900,truck);}
 for(const k of [...F.KINDS,'patrol'])box('distant '+k,F.buildDistant(k),460,car);for(const k of ['tractor',...F.TRAILERS])box('distant '+k,F.buildDistant(k),560,truck);
 for(const b of [F.buildCar('sedan',false,true),F.buildCar('sedan',true,true),F.buildDistant('patrol')]){const [r,l]=reds(b);assert.ok(r>=80&&r===l,'as much red flasher as blue');}
 const looks=Array.from({length:34},(_,i)=>F.lookOf(i,i%4===0));assert.deepEqual(looks,Array.from({length:34},(_,i)=>F.lookOf(i,i%4===0)));assert.deepEqual([...new Set(looks.map(l=>l.kind))].sort(),['pickup','sedan','suv','tractor','van']);assert.deepEqual([...new Set(looks.map(l=>l.trailer).filter(Boolean))].sort(),['box','hay','tank']);for(let i=0;i<34;i+=8)assert.equal(looks[i].trailer,'box','campaign banners hang on box trailers');assert.ok(looks.every((l,i)=>(l.kind==='tractor')===(i%4===0)));
 assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\./);assert.doesNotMatch(src.match(/\n    update\(camera\) \{[\s\S]*?\n    \},/)[0],/new THREE|clone\(|mesh\.position\.(set|copy)|\.visible = (true|false)/);
 // the game's own half is as it was: who is a truck, how long each is, the order numbers are drawn in, the light bar it flashes
 const game=readFileSync(floor+'i70.js','utf8');for(const line of ["for (let i = 0; i < 34; i++) { const semi = i % 4 === 0,","len: semi ? 15 : 4.6, dir: i % 2 ? 1 : -1, r: 0, s: 0, v: 0, on: false","c.dir = Math.random() < 0.55 ? st.dir : -st.dir; c.r = Math.random() < 0.6 ? LANE_OUT : LANE_IN; if (c.semi) c.r = LANE_OUT;","c.v = c.semi ? 24 + Math.random() * 4 : 27 + Math.random() * 7;","(st.veh === 'bike' ? 1.5 : 1.95) && Math.abs(c.s - st.s) < c.len / 2 + 2.3) crash(c);","bar.red.emissiveIntensity = flash * 3; bar.blue.emissiveIntensity = (1 - flash) * (t.state === 'chase' ? 3 : 0);","scene.onBeforeRender = (_r, _s, cam) => fleet.update(cam);"])assert.ok(game.includes(line),line);
 assert.ok(!/highway patrol|state patrol|missouri/i.test(src.replace(/\/\*[\s\S]*?\*\//g,'')),'no real agency on the cars');
});
test('I-70 sun shadows: they stand still as the car moves, fade before the edge, stay with the desktop day look and never touch the drive',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-sun.js','utf8'),S=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64')),A=S.sunAxes([-300,500,200]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],step=S.SHADOW.half*2/S.SHADOW.size;
 for(const [a,b,v] of [['x','x',1],['y','y',1],['z','z',1],['x','y',0],['x','z',0],['y','z',0]])assert.ok(Math.abs(dot(A[a],A[b])-v)<1e-12);
 // wherever the car is, the map has moved by whole shadow pixels, and never far from where it was asked to be
 for(let i=0;i<4000;i++){const p=[i*1.37,0,-i*.61],c=S.snapped(p,A);for(const k of ['x','y']){const n=dot(c,A[k])/step;assert.ok(Math.abs(n-Math.round(n))<1e-5);assert.ok(Math.abs(dot(c,A[k])-dot(p,A[k]))<=step/2+1e-9);}}
 for(const [f,want] of [['i70.js',"shades(playerCar.root, { open: true }); shades(playerBike.root, { open: true })"],['i70-fleet.js','plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })']])assert.ok(readFileSync(floor+f,'utf8').includes(want),'vehicles have no floor, so both sides must stop the light: '+f);
 assert.equal(S.strength([0,0,0],[0,0,0],A),1);assert.equal(S.strength([200,0,0],[0,0,0],A),0);assert.ok(S.SHADOW.fade<1);
 // the car itself and everything for 100 m ahead is in full shadow strength, whichever way the road runs
 for(let a=0;a<360;a+=5)for(const [ahead,least] of [[-S.SHADOW.ahead,.95],[0,1],[50,.95]]){const r=a*Math.PI/180;assert.ok(S.strength([Math.cos(r)*ahead,0,Math.sin(r)*ahead],[0,0,0],A)>=least,a+' '+ahead);}
 assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\.|import /);
 const game=readFileSync(floor+'i70.js','utf8');assert.match(game,/let casts = !NIGHT && params\.get\('shadows'\) !== 'off'/);assert.equal(game.match(/sunShadow\.set\((true|casts)\)/g).length,2,'only the high look turns them on');assert.match(game,/sun\.position\.set\(c\.x - 300, 500, c\.z \+ 200\)/,'same sun');
 assert.match(game,/playerCar\.shadow\.visible = playerBike\.shadow\.visible = !\(player && sunShadow\.covers\(player\.position\)\)/);assert.match(readFileSync(floor+'i70-fleet.js','utf8'),/if \(d < 260 && !real\)/,'one shadow each');
});
test('I-70 night light is made, reads the drive only, and brakes only when a vehicle really slows',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-light.js','utf8'),N=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\.|import |SpotLight|PointLight/);
 // patches fade to nothing at every edge, or they would show as cards on the road
 for(let i=0;i<=20;i++){for(const [u,v] of [[i/20,0],[i/20,1],[0,i/20],[1,i/20]]){assert.ok(N.beamAt(u,v)<.004,'beam edge');assert.ok(N.roundAt(u,v)<.004,'round edge');}}assert.ok(N.beamAt(.5,.25)>.5&&N.roundAt(.5,.5)>.98);
 const drive=(speed,dt=1/60)=>{const w=N.brakeWatch();let s=500,t=0,seen=0;for(let i=0;i<600;i++){const v=speed(t);s+=v*dt;t+=dt;if(w(s,t))seen++;assert.equal(w(s,t),w(s,t),'asking twice changes nothing');}return seen;};
 for(const dt of [1/120,1/60,1/20]){assert.equal(drive(()=>28,dt),0,'steady');assert.equal(drive((t)=>-20-t*2,dt),0,'speeding up, westbound');assert.equal(drive((t)=>30-t*.4,dt),0,'easing off');assert.ok(drive((t)=>t<2?30:Math.max(8,30-(t-2)*8),dt)>0,'slowing');}
 {const w=N.brakeWatch();let t=0,s=0;for(let i=0;i<60;i++)w(s+=.5,t+=1/60);assert.equal(w(s=9000,t+=1/60),false,'put somewhere new');assert.equal(w(s+=.5,t+=1/60),false);assert.equal(w(s+=.5,t+=10),false,'the clock jumped');assert.equal(w(s+=.5,0),false,'a new trip');}
 for(const k of ['sedan','suv','pickup','van','patrol','tractor'])assert.ok(N.lampsOf(k).head[2]>2&&N.lampsOf(k).tail[2]<-2);for(const k of ['store','loft','ware','gas','motel','diner','elev'])assert.ok(N.spill(k,40,16).length>0,k);assert.deepEqual(N.spill('lot',40,16),[]);
 // your own tail lamps: two pools with a dark gap between them, not one mat
 for(const [x,wide,long] of Object.values(N.TAIL)){const at=(p)=>[-x,x].reduce((n,c)=>{const u=(p-c)/wide+.5;return n+(u>0&&u<1?N.roundAt(u,.5):0);},0);assert.ok(at(x)>.9&&at(-x)>.9&&at(0)<.15,'two pools: '+at(0));assert.ok(long>wide*2&&x+wide/2<2);}assert.match(src,/reds = batch\([^;]*max \+ 2\)/,'room for both');
 const game=readFileSync(floor+'i70.js','utf8');assert.ok(game.includes('const nightLight = NIGHT ? createNightLight('),'only at night');assert.ok(game.includes("if (player && !kit) light.ahead(player.matrixWorld,"),'your own beams: phones and low only');assert.ok(N.OWN.some(([w])=>w>=16)&&N.OWN.every(([w,l,,k])=>l>w&&k<=1));assert.match(game,/if \(NIGHT\) \{ asphalt\.color/,'the road is lifted at night only');assert.ok(readFileSync('deploy/build-casino.mjs','utf8').includes("'i70-light.js'"));
});
test('I-70 Kansas City skyline: invented, clear of the road and the town, one light mesh, looks only',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-skyline.js','utf8'),K=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64')),C=await loadI70('i70-scenery','i70-route','i70-exits');
 assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\.|import |fillText/);
 const feet=K.BUILDINGS.map(b=>({x:b.x,z:b.z,yaw:0,w:b.w,d:b.d})),G=K.GROUND;assert.ok(feet.length>=14);assert.ok(C.footprintGap(G)>=C.CLEAR,'downtown clear of the road');
 feet.forEach((f,i)=>{assert.ok(Math.abs(f.x-G.x)+f.w/2<=G.w/2&&Math.abs(f.z-G.z)+f.d/2<=G.d/2,'on its own ground');for(const o of feet.slice(i+1))assert.ok(!C.touching(f,o,4),'buildings '+i+' overlap');});
 const city=K.buildCity();assert.deepEqual(city,K.buildCity(),'the same city every visit');assert.ok(city.triangles>1500&&city.triangles<6000,'triangles '+city.triangles);assert.ok(city.position.every(Number.isFinite));assert.ok(city.uv.every(v=>v>=0&&v<=1));assert.equal(city.uv.length/2,city.position.length/3);
 // walls look outward: seen from the middle of its building, the lowest ring of every one faces away
 for(const [i,f] of feet.entries()){let n=0;for(let k=0;k<city.position.length;k+=9){const p=[0,1,2].map(c=>(city.position[k+c]+city.position[k+3+c]+city.position[k+6+c])/3),dx=p[0]-f.x,dz=p[2]-f.z;if(p[1]>5||p[1]<1||Math.abs(dx)>f.w/2+.1||Math.abs(dz)>f.d/2+.1)continue;n++;assert.ok(city.normal[k]*dx+city.normal[k+2]*dz>0,'inside-out wall '+i);}assert.ok(n>=8);}
 const game=readFileSync(floor+'i70.js','utf8');assert.ok(game.includes('createSkyline({ THREE, NIGHT, scene,')&&game.includes('treeStands(t, [], [DOWNTOWN])'));assert.ok(readFileSync('deploy/build-casino.mjs','utf8').includes("'i70-skyline.js'"));
});
test('I-70 downtown streets: invented, clear of the road and the buildings, one mesh, looks only',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-downtown.js','utf8'),D=await loadI70('i70-downtown','i70-skyline'),K=await loadI70('i70-skyline'),C=await loadI70('i70-scenery','i70-route','i70-exits');assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\./);
 const box=([a,b,c,d])=>({x:(a+b)/2,z:(c+d)/2,yaw:0,w:b-a,d:d-c}),G=K.GROUND,on=(x,z)=>Math.abs(x-G.x)<=G.w/2&&Math.abs(z-G.z)<=G.d/2,feet=K.BUILDINGS.map(b=>({x:b.x,z:b.z,yaw:0,w:b.w,d:b.d}));
 for(const r of [...D.STREETS,...D.LOTS,...D.LAWNS]){assert.ok(on(r[0],r[2])&&on(r[1],r[3]),'on its own ground');for(const f of feet)assert.ok(!C.touching(box(r),f,.4),'a street runs into a building '+r);}
 for(const r of [...D.LOTS,...D.LAWNS])for(const q of D.STREETS)assert.ok(!C.touching(box(r),box(q),0),'car park on a street '+r);
 for(const small of [false,true]){const d=D.buildDowntown(small),{lamps,cars,trees}=d.plan;assert.deepEqual(d,D.buildDowntown(small),'the same streets every visit');assert.ok(d.triangles<(small?9e3:17e3),'triangles '+d.triangles);assert.ok(d.position.every(Number.isFinite)&&d.uv.every(v=>v>=0&&v<=1));assert.ok(lamps.length>60&&cars.length>(small?100:200)&&trees.length>60);
  for(const o of [...lamps,...cars,...trees]){assert.ok(on(o.x,o.z),'off the ground');assert.ok(!feet.some(f=>Math.abs(o.x-f.x)<f.w/2+.5&&Math.abs(o.z-f.z)<f.d/2+.5),'inside a building');}
  for(const t of trees)assert.ok(t.oak&&!feet.some(f=>Math.abs(t.x-f.x)<f.w/2+2.4*t.size-.1&&Math.abs(t.z-f.z)<f.d/2+2.4*t.size-.1),'a tree grows into a wall');
  for(const t of [...lamps,...trees])assert.ok(!D.STREETS.some(([a,b,c,e])=>t.x>a&&t.x<b&&t.z>c&&t.z<e),'in the street');}
 const game=readFileSync(floor+'i70.js','utf8');assert.ok(game.includes('createDowntown({ THREE, NIGHT, scene,')&&game.includes('[...downtown.trees]'));assert.ok(readFileSync('deploy/build-casino.mjs','utf8').includes("'i70-downtown.js'"));
});
test('I-70 season: the Kansas City date decides, cedars stay green, summer is the old look, looks only',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-season.js','utf8'),asData=(f)=>'data:text/javascript;base64,'+Buffer.from(readFileSync(floor+f,'utf8').replace(/from '\.\/([\w-]+\.js)'/g,(_,n)=>`from '${asData(n)}'`)).toString('base64'),one=(f)=>import(asData(f)),{seasonFor,SEASONS}=await one('i70-season.js'),T=await one('i70-trees.js'),{kcClock}=await one('kc-sky.js');
 assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\.|import |new Date|Date\.now/);
 for(const [iso,name] of [['2026-12-23','winter'],['2027-01-01','winter'],['2028-02-29','winter'],['2027-04-04','winter'],['2027-04-05','spring'],['2027-05-09','spring'],['2027-05-10','summer'],['2027-07-04','summer'],['2027-10-09','summer'],['2027-10-10','fall'],['2027-11-24','fall'],['2027-11-25','winter']])assert.equal(seasonFor(kcClock(new Date(iso+'T18:00:00Z')).date).name,name,iso);
 assert.equal(seasonFor(kcClock(new Date('2027-04-05T03:00:00Z')).date).name,'winter','still April 4 in Kansas City');
 for(const k of Object.keys(SEASONS)){assert.equal(seasonFor('Sun Jul 4, 2027',k).name,k,'test hook');assert.deepEqual(seasonFor('Sun Jul 4, 2027',k),{name:k,...SEASONS[k]});}for(const bad of [null,'','monsoon','toString','__proto__'])assert.equal(seasonFor('Fri Jan 1, 2027',bad).name,'winter');assert.equal(seasonFor('no date').name,'summer');
 // summer is exactly what the game had before there were seasons
 assert.deepEqual(SEASONS.summer,{ground:[0x5d7a3a,0x1c2a18],lawn:'#5d7a3a',turf:null,oak:{dark:[20,36,12],light:[124,142,50],leaves:1}});
 for(const {oak} of Object.values(SEASONS)){for(const near of [false,true])assert.deepEqual(T.buildTree('cedar',near,oak.leaves),T.buildTree('cedar',near),'cedars do not change');
  for(const kind of ['oakA','oakB'])for(const near of [false,true]){const m=T.buildTree(kind,near,oak.leaves);for(let i=0;i<m.position.length;i+=3)assert.ok(Math.hypot(m.position[i],m.position[i+2])<=T.REACH+1e-9&&m.position[i+1]>-.06&&m.position[i+1]<=7.3,kind+' leaves its space');assert.ok(m.position.every(Number.isFinite)&&m.triangles<=(near?700:8),kind+' '+m.triangles);}}
 const game=readFileSync(floor+'i70.js','utf8');assert.equal(game.split('seasonFor(').length,2,'worked out once');assert.ok(game.includes(".date, params.get('season'))")&&game.includes("oak: SEASON.name === 'winter' ? bareOak(renderer.getContext().getContextAttributes().antialias) : SEASON.oak")&&game.includes('turf: SEASON.turf')&&game.includes('lawn: SEASON.lawn'));assert.ok(readFileSync('deploy/build-casino.mjs','utf8').includes("'i70-season.js'"));
});
test('I-70 snow lies only while it is snowing, changes slowly, and never reaches the drive',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-snow.js','utf8'),{LANES,nextCover,snowShader,createSnow}=await loadI70('i70-snow'),{bareOak,SEASONS}=await loadI70('i70-season'),T=await loadI70('i70-trees'),game=readFileSync(floor+'i70.js','utf8');
 assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\.|tempF/,'falling snow only: cold alone does nothing');assert.ok(readFileSync('deploy/build-casino.mjs','utf8').includes("'i70-snow.js'"));
 assert.ok(game.includes("snow.update(dt, kcSky.state.kind, st.phase !== 'menu', {"));assert.ok(game.includes("mode: 'weather', ground: false, flakes: false }"));assert.equal(game.match(/(?<!i70-)\bsnow\./g).length,3,'read by nothing in the drive');
 assert.equal(nextCover(0,'snow',.016,false),1,'already down when you arrive');for(const k of ['clear','partly','cloudy','fog','rain','storm',undefined])assert.equal(nextCover(0,k,1,true),0,k);
 let c=0,n=0;while(c<1){const next=nextCover(c,'snow',.05,true);assert.ok(next>c&&next-c<.0012);c=next;n++;}assert.ok(Math.abs(n*.05-LANES.fade)<.2);while(c>0)c=nextCover(c,'clear',.05,true);assert.equal(c,0);assert.equal(nextCover(.4,'snow',-5,true),.4);
 // stand-ins: what matters is who gets touched and when
 class Color{constructor(h=0){this.h=h;}clone(){return new Color(this.h);}lerpColors(a,b,k){this.h=k===0?a.h:k===1?b.h:-1;return this;}}
 const mat=()=>({needsUpdate:false,onBeforeCompile(){},customProgramCacheKey:()=>'own'}),make=()=>{const m={field:[mat()],ribbon:[mat()],roof:[mat()],tree:[mat()]},sky={colour:new Color(1),sun:{intensity:2,color:new Color(3)},fill:{intensity:1,groundColor:new Color(4)}};let told=0;return {m,sky,told:()=>told,snow:createSnow({THREE:{Color},NIGHT:false,surfaces:m,sky,onChange:()=>told++})};};
 const a=make(),before=JSON.stringify(a.sky);for(const k of ['clear','cloudy','rain','fog','storm'])for(const drive of [false,true])a.snow.update(60,k,drive);
 assert.equal(a.snow.active,false);assert.equal(JSON.stringify(a.sky),before);assert.ok(Object.values(a.m).flat().every(m=>!m.needsUpdate&&m.customProgramCacheKey()==='own'));assert.equal(a.told(),0);
 a.snow.update(1,'snow',true);assert.ok(a.snow.active&&a.snow.cover>0&&a.snow.cover<.03);assert.ok(Object.values(a.m).flat().every(m=>m.needsUpdate&&m.customProgramCacheKey().startsWith('own|i70-snow-')));
 const kit={road:[mat()],paint:[mat()],field:[mat()],roof:[mat()]},zenith=new Color(9);a.snow.dress(kit,zenith);assert.ok(Object.values(kit).filter(Array.isArray).flat().every(m=>m.needsUpdate));a.snow.update(60,'snow',true);assert.equal(a.snow.cover,1);assert.notEqual(zenith.h,9);
 a.snow.update(60,'clear',true);assert.equal(a.snow.cover,0);assert.equal(JSON.stringify(a.sky),before,'the clear sky comes back exactly');assert.equal(zenith.h,9);assert.equal(a.told(),1);a.snow.undress();a.snow.update(60,'snow',true);assert.equal(zenith.h,9,'a dropped kit is let go');
 for(const kind of ['field','road','ribbon','paint','roof','tree','bank','rail','post','sign','vehicle'])for(const night of [false,true]){const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:['color','roughnessmap','normal_fragment_maps','emissivemap','opaque'].map(x=>`#include <${/maps$/.test(x)?x:x+'_fragment'}>`).join('\n')};snowShader(kind,s,{value:1},night);assert.ok(s.uniforms.snowCover&&/snowK/.test(s.fragmentShader)&&!/undefined|NaN/.test(s.fragmentShader+s.vertexShader),kind);assert.equal(/kitR/.test(s.vertexShader),kind==='road'||kind==='paint');}
 // winter twigs: no leaves, blended only without antialiasing, a cut-out shadow; the season table and the other three seasons as they were
 assert.equal(bareOak(true).cut,0);assert.equal(bareOak(true).blend,false);assert.ok(bareOak(false).blend&&bareOak(false).cut>0);assert.ok(bareOak(true).bare&&bareOak(true).leaves===0);assert.ok(Object.values(SEASONS).every(s=>!s.oak.bare));for(const k of ['oakA','oakB'])for(const near of [false,true])assert.ok(T.buildTree(k,near,0,true).triangles<=(near?700:8));
 assert.match(readFileSync(floor+'i70-trees.js','utf8'),/if \(oak\.bare\) \{ d\.onBeforeCompile[\s\S]{0,200}discard/);
});
test('I-70 first snow compiles off to the side before anything changes, and flakes and banks stay out of clear weather and off bridges',async()=>{
 const floor='axiom0-casino/floor/',src=readFileSync(floor+'i70-snowfall.js','utf8'),{BANK,FLAKES,bankHeight,createBanks}=await loadI70('i70-snowfall'),{createSnow}=await loadI70('i70-snow'),game=readFileSync(floor+'i70.js','utf8');
 assert.doesNotMatch(src,/Math\.random\(|fetch\(|localStorage|\bst\./);assert.ok(readFileSync('deploy/build-casino.mjs','utf8').includes("'i70-snowfall.js'"));assert.ok(FLAKES.phone<FLAKES.desktop&&FLAKES.largest<.02);assert.match(readFileSync(floor+'kc-sky.js','utf8'),/flakes = true \}/,'every other game keeps its own flakes');
 for(const [d] of BANK.outer)assert.ok(d>=17&&d<21,'between the shoulder and the rail');for(const [d] of BANK.inner)assert.ok(d<=6.75&&d>4,'in the median');
 for(let k=-50;k<3500;k++)for(const side of [1,-1,4,2]){const h=bankHeight(k,side);assert.ok(h>=.2&&h<=.5&&h===bankHeight(k,side));assert.equal(bankHeight(k,side,()=>true),0);}assert.match(game,/bare: \(s\) => [^\n]*RIVERS\.some/);
 // banks: nothing until snow has built up, rows that depend only on where they are, and gone again after the thaw
 class V{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}}
 const three={Vector3:V,DynamicDrawUsage:1,BufferAttribute:class{constructor(a,n){this.array=a;this.itemSize=n;}setUsage(){return this;}},BufferGeometry:class{attributes={};setAttribute(k,a){this.attributes[k]=a;}setIndex(i){this.index=i;}},MeshLambertMaterial:class{},Mesh:class{position=new V();scale=new V(1,1,1);constructor(g,m){this.geometry=g;this.material=m;}}},added=[],banks=createBanks({THREE:three,scene:{add:o=>added.push(o)},pos:(s,d,y,o)=>o.set(d,y,s),bare:s=>s>900&&s<1000});
 assert.equal(added.length,1);const P=banks.mesh.geometry.attributes.position.array;banks.update(500,1,.1);assert.equal(banks.mesh.visible,false);assert.ok(P.every(x=>x===0),'not even built');banks.update(500,1,1);assert.ok(banks.mesh.visible&&banks.mesh.scale.y===1&&banks.info().triangles<=4000&&P.every(Number.isFinite));const first=P.slice();banks.update(900,-1,.6);assert.ok(banks.mesh.scale.y<1);assert.notDeepEqual(P,first);banks.update(500,1,1);assert.deepEqual(P,first);
 for(let i=0;i<P.length;i+=3){assert.ok(P[i+1]>=0&&P[i+1]<.62);if(P[i+2]>904&&P[i+2]<996)assert.equal(P[i+1],0);}banks.update(500,1,0);assert.equal(banks.mesh.visible,false);
 // the real materials wait for their shaders; one that fails to compile does not stop the snow
 class Color{clone(){return new Color();}lerpColors(){return this;}}const mat=()=>({type:'M',version:0,onBeforeCompile(){},customProgramCacheKey:()=>'own'}),m=mat(),kitMat=mat(),mesh={material:m},kitMesh={material:kitMat},made=[],parts=[mesh],fall={points:{visible:false},frames:0,update(){this.frames++;}};let told=0;
 const renderer={compileAsync:async o=>{o.traverse(x=>made.push(x));if(made.length===2)throw new Error('no');},properties:{get:()=>({})}},snow=createSnow({THREE:{Color},NIGHT:false,surfaces:{field:[m]},sky:{colour:new Color(),sun:{intensity:1,color:new Color()},fill:{intensity:1,groundColor:new Color()}},view:{renderer,scene:{traverse:f=>parts.forEach(f)},camera:{}},flakes:fall,onChange:()=>told++});
 snow.update(1,'clear',true,{});assert.equal(made.length,0,'no compiling on a clear day');assert.equal(fall.points.visible,false);snow.update(.1,'snow',true,{});parts.push(kitMesh);snow.dress({road:[kitMat]},new Color());assert.equal(m.customProgramCacheKey(),'own');for(let i=0;i<200&&!snow.active;i++){await new Promise(r=>setTimeout(r,10));if(!snow.active){assert.equal(m.version,0);assert.equal(m.customProgramCacheKey(),'own');assert.equal(snow.cover,0);}}
 assert.ok(snow.active);assert.equal(told,1);assert.equal(made[0],fall.points);assert.equal(made.length,3,'flakes, then one stand-in per shader');for(const o of made.slice(1))assert.ok(o!==mesh&&o!==kitMesh&&o.material!==m&&o.material.customProgramCacheKey().startsWith('own|i70-snow-'));assert.equal(m.customProgramCacheKey(),'own|i70-snow-field');assert.equal(kitMat.customProgramCacheKey(),'own|i70-snow-road');snow.update(.1,'snow',true,{});assert.ok(fall.points.visible&&fall.frames>0&&snow.cover>0&&snow.cover<.01);snow.update(1,'clear',true,{});assert.equal(fall.points.visible,false);
});
test('I-70 never folds: every bend is wider than the road, both ways, and no stretch comes near another',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'i70-')),file=join(dir,'i70-route.mjs');writeFileSync(file,readFileSync('axiom0-casino/floor/i70-route.js','utf8'));const R=await import(pathToFileURL(file).href),S=55,L=250.06*S,RAIL=22.4,STEP=.5,road=[];
 for(let s=-200;s<=L+200;s+=STEP){const p=R.gamePointAtMile(s/S,S),t=R.gameTangentAtMile(s/S,S);assert.ok(Math.abs(Math.hypot(t.x,t.z)-1)<1e-12);road.push([p.x,p.z,t.x,t.z]);}
 assert.ok(R.MIN_RADIUS>=RAIL+5);let tightest=Infinity,length=0;const cells=new Map(),cell=(x,z)=>Math.floor(x/30)*1e5+Math.floor(z/30);
 road.forEach((p,i)=>{const k=cell(p[0],p[1]);(cells.get(k)??cells.set(k,[]).get(k)).push(p);if(!i)return;const q=road[i-1],ds=Math.hypot(p[0]-q[0],p[1]-q[1]);tightest=Math.min(tightest,ds/Math.abs(Math.asin(q[2]*p[3]-q[3]*p[2])));assert.ok(ds>STEP*.8&&ds<STEP*1.01,'metres stay metres at '+(i*STEP-200));length+=ds;
  assert.ok((p[0]-q[0])*p[2]+(p[1]-q[1])*p[3]>ds*.999,'the road points where it goes');});
 assert.ok(tightest>=R.MIN_RADIUS-.2,'tightest bend '+tightest.toFixed(1)+' m');assert.ok(Math.abs(length/(L+400)-.9966)<.002,String(length/(L+400)));
 // lanes, shoulders and rails, eastbound (+) and westbound (-): each point is nearest to its own bit of centreline, and each edge always moves forward
 for(const d of [7.5,14.9,17.5,RAIL,-7.5,-14.9,-17.5,-RAIL])road.forEach(([x,z,tx,tz],i)=>{const ex=x-tz*d,ez=z+tx*d;let near=Infinity;for(const a of [-30,0,30])for(const b of [-30,0,30])for(const p of cells.get(cell(ex+a,ez+b))??[])near=Math.min(near,Math.hypot(p[0]-ex,p[1]-ez));
  assert.ok(near>Math.abs(d)-.05,`mile ${((i*STEP-200)/S).toFixed(2)}: ${d} m out is ${near.toFixed(1)} m from another stretch`);
  if(i){const q=road[i-1];assert.ok((ex-q[0]+q[3]*d)*tx+(ez-q[1]-q[2]*d)*tz>0,'edge '+d+' runs backwards');}});
});
test('I-70 scenery stands clear of the whole route at every town, both ways, and the kit keeps no road of its own',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'i70-')),floor='axiom0-casino/floor/';for(const f of ['i70-route','i70-exits','i70-scenery','i70-buildings'])writeFileSync(join(dir,f+'.mjs'),readFileSync(floor+f+'.js','utf8').replace(/'\.\/(i70-[\w-]+)\.js'/g,"'./$1.mjs'"));
 const load=f=>import(pathToFileURL(join(dir,f+'.mjs')).href),R=await load('i70-route'),X=await load('i70-exits'),C=await load('i70-scenery'),S=55,L=X.I70_LENGTH_MI;
 // an independent yardstick: the drawn centreline every metre, against points no more than a metre apart round each footprint
 const line=[];for(let s=-250;s<=L*S+450;s++){const p=R.gamePointAtMile(s/S,S);line.push([p.x,p.z]);}
 const away=(x,z)=>{let m=Infinity;for(const p of line){const dx=p[0]-x;if(dx<80&&dx>-80)m=Math.min(m,Math.hypot(dx,p[1]-z));}return m;};
 const rim=f=>{const c=C.corners(f),out=[];c.forEach((a,i)=>{const b=c[(i+1)%4],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let k=0;k<n;k++)out.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);});return out;};
 const clear=(f,name)=>{const m=Math.min(...rim(f).map(p=>away(...p)));assert.ok(m>=C.CLEAR-.01,name+' is '+m.toFixed(1)+' m from the centreline');};
 assert.ok(C.CLEAR>=C.RAIL_BACK+4&&C.RAIL_BACK>C.PAVEMENT[1]);
 const standing=[];for(let m=4,i=0;m<L-2;m+=2.9,i++)standing.push(C.boardAt(m,i%2?1:-1,34,14).footprint);for(const [m,side] of [[6,1],[61,-1],[98,1],[126,-1],[193,1]])standing.push(C.boardAt(m,side,36,17).footprint);
 standing.forEach((f,i)=>clear(f,'board '+i));
 for(const r of X.RIVERS)standing.push(...C.riverStrips(r.mile*S,60));standing.push(...C.riverStrips(L*S+150,130));
 const towns=C.layoutTowns(X.STOPS,standing),all=[...standing];{const {GROUND}=await import('data:text/javascript;base64,'+Buffer.from(readFileSync('axiom0-casino/floor/i70-skyline.js')).toString('base64'));for(const f of [...standing,...towns.map(q=>q.tower),...towns.flatMap(q=>q.buildings.map(b=>b.footprint))])assert.ok(!C.touching(GROUND,f,3),'downtown stands on something');}assert.equal(towns.length,X.STOPS.length);assert.deepEqual([...new Set(towns.map(t=>t.side))].sort(),[-1,1]);
 towns.forEach((t,i)=>{const name=X.STOPS[i].town;assert.equal(t.buildings.length,6,name);assert.equal(t.s,X.STOPS[i].mile*S);clear(t.tower,name+' water tower');t.buildings.forEach((b,k)=>{
  clear(b.footprint,name+' building '+k);assert.ok(b.moved<=60,name+' building '+k+' moved '+b.moved);
  // the group i70.js draws: tower at pos(s, side*off), turned by orient(g, s, side)
  const q=R.gameTangentAtMile(t.s/S,S),p=R.gamePointAtMile(t.s/S,S),yaw=Math.atan2(q.x*t.side,q.z*t.side),c=Math.cos(yaw),n=Math.sin(yaw),gx=p.x-q.z*t.side*t.off,gz=p.z+q.x*t.side*t.off;
  assert.ok(Math.hypot(gx+b.x*c+b.z*n-b.footprint.x,gz+b.z*c-b.x*n-b.footprint.z)<1e-6,name+' drawn where it was measured');});
  for(const b of t.buildings){for(const o of all)assert.ok(!C.touching(b.footprint,o),name+' building overlap');all.push(b.footprint);}});
 for(let k=-35;k<L+390;k++)for(const t of C.treesAt(k))assert.ok(away(t.x,t.z)>=C.RAIL_BACK+2.4*t.size,'tree at stretch '+k);
 // the trees that were moved: as clear of the road as a building has to be, touching nothing, and in front of no shop (or, for the later two, no board) from the road
 {const boards=standing.slice(0,standing.length-X.RIVERS.reduce((n,r)=>n+C.riverStrips(r.mile*S,60).length,0)-C.riverStrips(L*S+150,130).length),watch={'2:7':{from:[40,300],dir:[1],lanes:[11],see:towns.slice(0,2).flatMap(t=>t.buildings.slice(0,4)).map(b=>b.footprint)},'173:2':{around:6922},'341:3':{around:13640}};assert.deepEqual(Object.keys(C.MOVED_TREES).sort(),Object.keys(watch).sort());let looks=0;
 for(const [key,to] of Object.entries(C.MOVED_TREES)){const w=watch[key],c=R.gamePointAtMile(to[0]/S,S),q=R.gameTangentAtMile(to[0]/S,S),x=c.x-q.z*to[1],z=c.z+q.x*to[1],t=C.treesAt(+key.split(':')[0]).find(t=>Math.hypot(t.x-x,t.z-z)<1e-9),r=2.4*t.size,box={x,z,yaw:0,w:2*r,d:2*r};
  assert.ok(away(x,z)>=C.CLEAR+r,'moved tree clear of the road');assert.ok(C.treeStands(t,towns,standing));for(const f of [...standing,...towns.map(t=>t.tower)])assert.ok(!C.touching(box,f,1),'moved tree touches nothing');
  const [s0,s1]=w.from??[w.around-260,w.around+260],see=w.see??[...boards,...towns.flatMap(t=>t.buildings.map(b=>b.footprint))].filter(f=>Math.hypot(f.x-x,f.z-z)<600);
  for(let s=s0;s<=s1;s+=5)for(const dir of w.dir??[1,-1])for(const lane of w.lanes??C.LANES){const a=R.gamePointAtMile(s/S,S),u=R.gameTangentAtMile(s/S,S),e=[a.x-u.z*lane*dir,a.z+u.x*lane*dir];for(const f of see)for(let i=-2;i<=2;i++){const p=[f.x+Math.sin(f.yaw)*f.d/2+Math.cos(f.yaw)*i*f.w/5,f.z+Math.cos(f.yaw)*f.d/2-Math.sin(f.yaw)*i*f.w/5],dx=p[0]-e[0],dz=p[1]-e[1];if((dx*u.x+dz*u.z)*dir<10||Math.hypot(dx,dz)>150)continue;looks++;const h=Math.max(0,Math.min(1,((x-e[0])*dx+(z-e[1])*dz)/(dx*dx+dz*dz)));assert.ok(Math.hypot(e[0]+dx*h-x,e[1]+dz*h-z)>r,'moved tree '+key+' hides something from '+s);}}}
 assert.ok(looks>5000,'sight lines checked '+looks);}
 // water towers: inside the measured 10 x 10 m, one mesh each, and the lettering is on the skin of the tank, never a plate through it
 {const src=readFileSync(floor+'i70-towers.js','utf8'),T=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64')),sheet=T.towerSheet(X.STOPS),kinds=new Set();assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\.|import |Sprite|PlaneGeometry/);assert.ok(sheet.h<=2048&&sheet.w<=2048);
  for(const detail of [false,true]){let total=0;X.STOPS.forEach((stop,i)=>{const g=T.buildTower(stop,i,sheet,detail),[tx,ty]=sheet.at(sheet.names.indexOf(T.towerName(stop)));total+=g.triangles;kinds.add(g.kind);assert.deepEqual(T.buildTower(stop,i,sheet,detail).position,g.position);assert.ok(g.triangles<(detail?2600:1100),stop.town+' '+g.triangles);assert.ok([g.position,g.normal,g.uv,g.color].every(a=>a.every(Number.isFinite)));assert.ok(Math.max(...g.index)<g.position.length/3);
    let low=9,sides=[new Set(),new Set()];for(let k=0;k<g.position.length/3;k++){const [x,y,z]=g.position.slice(k*3,k*3+3),px=g.uv[k*2]*sheet.w,py=(1-g.uv[k*2+1])*sheet.h;low=Math.min(low,y);assert.ok(Math.abs(x)<=T.HALF_FOOT&&Math.abs(z)<=T.HALF_FOOT&&y<31,stop.town+' tower leaves its footprint');if(px>=tx&&px<=tx+T.TILE.w&&py>=ty&&py<=ty+T.TILE.h){assert.ok(y>22&&y<27&&Math.hypot(x,z)>4.5,'name is on the tank');sides[z>0?0:1].add(px.toFixed(1));}}
    assert.equal(low,0);assert.ok(sides.every(q=>q.size>6),stop.town+' reads both ways');});assert.ok(total<(detail?62000:27000),'all towers '+total);}
  assert.deepEqual([...kinds].sort(),['legs','pedestal']);assert.ok(T.towerSheet(X.STOPS).names.every(n=>!/[(·]/.test(n)));}
 // trees now show the whole way across, so none may stand in a river, a board or a water tower
 {let n=0;for(let k=-35;k<L+390;k++)for(const t of C.treesAt(k).filter(t=>C.treeStands(t,towns,standing))){n++;const w=4.8*t.size;for(const f of [...standing,...towns.map(q=>q.tower)])if(Math.hypot(f.x-t.x,f.z-t.z)<w/2+Math.hypot(f.w,f.d)/2){const c=Math.cos(f.yaw),s=Math.sin(f.yaw),dx=t.x-f.x,dz=t.z-f.z;assert.ok(Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-f.w/2),Math.max(0,Math.abs(dz*c+dx*s)-f.d/2))>=w/2-1e-6,'tree at stretch '+k+' stands in something');}}assert.ok(n>2200,'still a forest: '+n);}
 // oaks and cedars: every leaf inside the radius measured above, the same tree every visit, light far version
 {const src=readFileSync(floor+'i70-trees.js','utf8'),T=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64')),mix={};assert.equal(T.REACH,2.4);assert.doesNotMatch(src,/Math\.random|fetch\(|localStorage|\bst\.|import /);
  for(const kind of ['oakA','oakB','cedar'])for(const near of [false,true]){const m=T.buildTree(kind,near);assert.deepEqual(m.position,T.buildTree(kind,near).position);let low=9,top=0;for(let i=0;i<m.position.length;i+=3){assert.ok(Math.hypot(m.position[i],m.position[i+2])<=T.REACH+1e-9);low=Math.min(low,m.position[i+1]);top=Math.max(top,m.position[i+1]);}assert.ok([m.position,m.normal,m.uv,m.color].every(a=>a.every(Number.isFinite)));assert.ok(m.uv.every(v=>v>=0&&v<=1));assert.ok(low>-.06&&low<.06,kind+' stands on the ground');assert.ok(top>5&&top<=7.3,kind+' '+top);assert.ok(m.triangles<=(near?420:8),kind+' '+m.triangles);}
  for(let k=-35;k<L+390;k++)for(const t of C.treesAt(k)){const a=T.treeLook(t);assert.deepEqual(T.treeLook({...t}),a);assert.ok(a.wide<=t.size&&a.wide>t.size*.89);mix[a.kind]=(mix[a.kind]||0)+1;}const n=mix.oakA+mix.oakB+mix.cedar;assert.ok(mix.cedar/n>.25&&mix.cedar/n<.55&&mix.oakA/n>.2&&mix.oakB/n>.2,JSON.stringify(mix));}
 // the buildings themselves, in both versions: every corner inside its own measured plot, on the ground, finite, facing out, within budget
 const B=await load('i70-buildings'),used={city:new Set(),rural:new Set()};
 for(const detail of [false,true]){let total=0;towns.forEach((t,i)=>{const stop=X.STOPS[i],g=B.buildTown(t,stop,i,detail),same=B.buildTown(t,stop,i,detail);assert.deepEqual(same.position,g.position,'same town every visit');total+=g.triangles;
  assert.ok([g.position,g.normal,g.uv,g.color].every(a=>a.every(Number.isFinite)),stop.town);assert.ok(g.uv.every(v=>v>=0&&v<=1),stop.town+' uv');assert.equal(g.position.length/3,g.color.length/3);assert.ok(Math.max(...g.index)<g.position.length/3);assert.ok(g.triangles<(detail?13000:5000),stop.town+' triangles '+g.triangles);
  assert.equal(g.parts.length,t.buildings.length);for(const {plot,from,to} of g.parts){assert.ok(to-from>1000,plot.type+' is more than a block');(stop.city==='kc'||stop.city==='stl'?used.city:used.rural).add(plot.type);let low=9;
   for(let q=from;q<to;q+=3){low=Math.min(low,g.position[q+1]);assert.ok(Math.abs(g.position[q+2]-plot.z)<=plot.w/2+1e-6&&Math.abs(g.position[q]-plot.x)<=plot.d/2+1e-6,`${stop.town} ${plot.type} leaves its plot`);}assert.ok(low>=0&&low<.01,plot.type+' stands on the ground');}});
  assert.ok(total<(detail?240000:90000),'all towns '+total);}
 assert.deepEqual([...used.city].sort(),['diner','gas','loft','store']);assert.deepEqual([...used.rural].sort(),['diner','elev','gas','motel','store','ware']);
 X.STOPS.forEach((t,i)=>{const types=towns[i].buildings.map(b=>b.type);if(t.city==='kc'||t.city==='stl')assert.equal(types.filter(k=>k==='store'||k==='loft').length,4,t.town+' is mostly city brick');if(['CONCORDIA','ODESSA','BOONVILLE'].includes(t.town))assert.ok(types.includes('elev'),t.town);});
 for(let k=-35;k<L+390;k++)for(const t of C.treesAt(k).filter(t=>C.treeStands(t,towns)))for(const {footprint:f} of towns.flatMap(q=>q.buildings))if(Math.abs(f.x-t.x)<40&&Math.abs(f.z-t.z)<40)assert.ok(Math.min(...rim(f).map(p=>Math.hypot(p[0]-t.x,p[1]-t.z)))>=2.4*t.size-.6,'tree in a building');
 const made=readFileSync(floor+'i70-buildings.js','utf8');assert.ok(!/Math\.random|fetch\(|localStorage|\bst\.|import /.test(made),'buildings: looks only, nothing downloaded');assert.ok(Object.values(B.ATLAS.tiles).every(t=>t.x+t.w<=B.ATLAS.w&&t.y+t.h<=B.ATLAS.h)&&B.ATLAS.h<=2048);
 assert.ok(!/\b(shell|phillips|conoco|casey|quiktrip|love'?s|mobil|exxon|texaco|sinclair|kum|waffle|denny|cracker|motel 6|super 8|walmart|dollar|starbucks|mcdonald|napa|cargill|mfa|purina)\b/i.test(Object.values(B.NAMES).flat().join(' | ')),'invented names only');
 // gantries and mile markers: never in a lane, and only moved for that
 const lane=p=>{const m=away(p.x,p.z);return m>C.LANES[0]+.1&&m<C.LANES[1]-.1;},moved=[];
 for(const [mile,exit] of X.EXITS)for(const dir of [1,-1]){const s=C.gantryAt(mile,dir),off=Math.abs(s-(mile-dir*.35)*S);assert.ok(!C.gantryPosts(s,dir).some(lane),'gantry '+exit);assert.ok(off<9);if(off>1e-6)moved.push(exit+dir);}
 assert.deepEqual(moved,[]);
 // which exits get a sign: the rule in i70.js, run as written. All stops keep theirs, no two stand closer than 0.45 mi, the exit list is untouched
 {const src=readFileSync(floor+'i70.js','utf8'),rule=src.match(/const signExits = \[\]; let lastMile = -9;\nfor \(const e of EXITS\).*/)[0],signs=Function('EXITS','STOPS',rule+';return signExits;')(X.EXITS,X.STOPS);assert.ok(X.STOPS.every(t=>signs.some(e=>e[1]===t.exit)));signs.forEach((e,i)=>{if(i)assert.ok(e[0]-signs[i-1][0]>=.449,signs[i-1][1]+' and '+e[1]);});assert.equal(X.EXITS.length,108);assert.equal(signs.length,98);}
 for(let m=1;m<=L;m++)for(const dir of [1,-1]){const d=C.markerAt(m,dir),p=R.gamePointAtMile(m,S),q=R.gameTangentAtMile(m,S);assert.ok(!lane({x:p.x-q.z*dir*d,z:p.z+q.x*dir*d}),'mile marker '+m*dir);}
 // the kit and the game follow pos(); no second copy of any road curve
 for(const f of ['i70-kit.js','i70.js']){const src=readFileSync(floor+f,'utf8');assert.ok(!/curveD|(sin|cos)\(\s*(w|vKitW|s|x)(\.x)?\s*\//.test(src),f);}
 const kit=readFileSync(floor+'i70-kit.js','utf8');assert.ok(!/\/\s*(950|2600|410)\b|i70-route|gamePointAtMile/.test(kit));assert.match(kit,/attribute float kitD/);assert.ok(!/roadGap|railStands/.test(kit),'no rail or gravel is left out any more');assert.match(kit,/> 0\.035\) return 64/);assert.match(readFileSync(floor+'i70.js','utf8'),/const step = 2,/);
 const game=readFileSync(floor+'i70.js','utf8');for(const call of ['layoutTowns(STOPS, standing)','standing.push(...riverStrips(r.mile * S, 60))','treeStands(t, sites, standing)','boardAt(m,','boardAt(pb.mile','treesAt(k)','gantryAt(mile, dir)','markerAt(m, dir)','createTowers({','createTrees({'])assert.ok(game.includes(call),call);
 assert.match(game,/kit = k; gfx\.state = 'high'; townBuildings\.setDetail\(true\)/);assert.match(game,/kit = null; townBuildings\.setDetail\(false\); playerCar\.setDetail\(false\); playerBike\.setDetail\(false\); fleet\.setDetail\(false\); trees\.setDetail\(false\); towers\.setDetail\(false\)/);assert.ok(!/ConeGeometry\(2\.4|SphereGeometry\(5, 18/.test(game),'no cones, no ball towers');assert.ok(!/brickMat/.test(game),'no plain blocks left');
});

test('the university release includes all medical pages, the study guide and eight complete anatomy systems', () => {
  for (const name of ['ekg','health','surgery','surgery-focus','surgery-3d','operating-room','cranial','howard','anatomy']) {
    const path = '/blueback-university/' + name + '.html';
    assert.ok(existsSync(join(out, path)), path);
    const policy = sitePagePolicy(path);
    assert.match(policy, /worker-src 'self' blob:/);
    assert.match(policy, /script-src 'self' 'wasm-unsafe-eval'/);
    assert.match(policy, /media-src 'self' data: blob:/);
    assert.doesNotMatch(policy, /https?:|'unsafe-eval'/);
  }
  const guide = '/blueback-university/troponin-study-guide.pdf';
  assert.equal(assetType(guide, null), 'application/pdf');
  assert.equal(readFileSync(join(out, guide)).subarray(0,5).toString(), '%PDF-');
  const { systems } = JSON.parse(read('casino-floor/anatomy/manifest.json'));
  assert.equal(systems.length, 8);
  for (const { file, bytes } of systems) {
    assert.equal(readFileSync(join(out, 'casino-floor/anatomy', file)).length, bytes, file);
  }
});

const importDesk = name => import(pathToFileURL(join(out, 'casino-floor', name + '.js')).href);
test('shipped desks retain the original lesson recordings and marina controls', async t => {
  assert.equal(typeof (await importDesk('kc-truth-logistics')).TruthLogisticsLayer, 'function');
  assert.equal(typeof (await importDesk('kc-offense-copy')).fileOffenseCopy, 'function');
  assert.equal(typeof (await importDesk('kc-living-code')).createLivingCodePanel, 'function');
  const {playNarration,stopNarration} = await importDesk('flight-school-narration');
  const clips = [];
  class MockAudio {
    play() { clips.push(this.src); }
    pause() {}
    removeAttribute(key) { delete this[key]; }
  }
  const original = globalThis.Audio;
  t.after(()=>{if(original===undefined)delete globalThis.Audio;else globalThis.Audio=original;});
  globalThis.Audio = MockAudio;
  assert.equal(playNarration('fs-teach-prop'), true);
  assert.equal(playNarration('unknown'), false);
  assert.equal(playNarration('fs-teach-prop-short'), true);
  stopNarration();
  assert.deepEqual(clips, ['narration/flight-school/fs-teach-prop.mp3','narration/flight-school/fs-teach-prop-short.mp3']);
  const {createMarinasDesk}=await importDesk('kc-marinas-desk');
  const marina = createMarinasDesk({});
  assert.equal(typeof marina.open,'function');
  assert.equal(typeof marina.close,'function');
  const src = read('casino-floor/kc-marinas-desk.js');
  for (const id of ['missouri-river-market','mississippi-arch','data-launch="here"']) assert.ok(src.includes(id));
});

test('the map loads just one station and narrator and permits its own watchdog and marina styling', () => {
  const html = read('casino-floor/kc-3d.html');
  assert.equal(html.split('data-sexchun8').length-1,1);
  assert.equal(html.split('data-narrator').length-1,1);
  const policy = sitePagePolicy('/casino-floor/kc-3d.html');
  const watchdog = html.match(/<script>(\s*window\.__kcLive[\s\S]*?)<\/script>/)[1];
  const style = read('casino-floor/kc-marinas-desk.js').match(/const STYLE = `([\s\S]*?)`;/)[1];
  for(const text of [watchdog,style]) {
    assert.ok(policy.includes("'sha256-" + createHash('sha256').update(text).digest('base64') + "'"));
  }
  assert.doesNotMatch(policy,/'unsafe-inline'|'unsafe-eval'/);
});
