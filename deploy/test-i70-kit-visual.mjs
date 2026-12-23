/** I-70 road kit: matched before/after shots, input, fallback and frame-time samples on local builds. Never touches the live site.
 *  BASELINE_DIR=<dist-casino of main>  PLAYWRIGHT_MODULE=<path>  CHROMIUM_EXECUTABLE_PATH=<path>  node deploy/test-i70-kit-visual.mjs
 *  The pages are served with the production CSP and are not modified. ONLY=shots|seasons|snow|trace|cost|hitch|shadows|brakes|input|fallback|tiers|auto|frames runs one part; LOOKS=desktop-day,mobile-night picks looks for shots.
 *  brakes: at night, vehicles ahead that slow down light up and the steady ones do not; two pictures.
 *  seasons: the Kansas City date picks the season, ?season= forces one, and the traffic dealt is the same in all four; one picture each on desktop and phone.
 *  snow: only a report of snow brings it, half a thaw, and the plain look when the kit breaks. WX=snow runs shots, trace or cost in snow; SMOOTH=0 without antialiasing; AT=<ISO time> sets the clock.
 *  hitch: the longest frame when snow is first reported in the middle of a drive, in both builds.
 *  shadows: daytime cost with the sun's shadows on and off, and proof that they stand still while the car moves (that one page is served with its renderer exposed).
 *  trace: the same seed and inputs in both builds must give the same drive, to the last bit. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=resolve(process.env.EVIDENCE_DIR||'docs/graphics-evidence/2026-12-23-i70-phone-winter');await mkdir(out,{recursive:true});
const only=process.env.ONLY?.split(','),want=p=>!only||only.includes(p);
const servers={};
for(const [v,dir] of [['before',process.env.BASELINE_DIR],['after','dist-casino']]){assert.ok(dir,'BASELINE_DIR');const s=localServer(new MachineCore(openStore()),{assetsDir:resolve(dir)});await new Promise(r=>s.listen(0,'127.0.0.1',r));servers[v]={s,origin:'http://127.0.0.1:'+s.address().port};}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const DESK=[1280,720,false],PHONE=[390,844,true],WIDE=[844,390,true],report={};
async function open(version,{night=false,size=DESK,query='',block=null,gpu=null,expose=false,wx='clear',at=null,smooth=true,store=null}={}){
 const [width,height,mobile]=size,{origin}=servers[version];
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await ctx.newPage(),log={errors:[],shader:[],csp:[],missing:[],kit:[],warnings:[],bytes:0};
 page.on('pageerror',e=>log.errors.push(e.message));
 page.on('console',m=>{const t=m.text();if(/Content Security Policy/i.test(t))log.csp.push(t.slice(0,300));else if(/shader error|WebGLProgram|VALIDATE_STATUS|GL_INVALID|INVALID_/i.test(t))log.shader.push(t.slice(0,300));else if(/road kit/i.test(t))log.warnings.push(t.slice(0,300));});
 page.on('response',async r=>{const u=new URL(r.url());if(u.origin!==origin)return;const f=u.pathname.split('/').pop();if(r.status()>=400&&/\.(js|css|html|webp|glb)$/.test(f)&&!block)log.missing.push(r.status()+' '+f);if(/^i70-kit/.test(f)){log.kit.push(f);log.bytes+=Number(r.headers()['content-length']||0);}});
 await ctx.addInitScript(({t})=>{window.__seed=n=>{Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);};window.__seed(1970);window.__bbTime=t;document.addEventListener('securitypolicyviolation',e=>console.error('Content Security Policy '+e.violatedDirective+' '+e.blockedURI));},{t:at||(night?'2026-12-22T05:00:00Z':'2026-12-21T18:00:00Z')});
 if(store)await ctx.addInitScript(s=>localStorage.setItem('bb-kc-weather-v2',JSON.stringify({...s,at:Date.now()})),store[0]);
 if(!smooth)await ctx.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,o){return get.call(this,k,/webgl/.test(k)?{...o,antialias:false}:o);};});
 // a capable desktop as the page sees it; drawing still runs on the software renderer
 if(gpu)await ctx.addInitScript(gpu=>{for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const get=C.prototype.getParameter;C.prototype.getParameter=function(p){return p===37446?gpu:get.call(this,p);};}for(const [k,v] of [['hardwareConcurrency',8],['deviceMemory',8]])Object.defineProperty(Navigator.prototype,k,{get:()=>v,configurable:true});},gpu);
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.protocol==='blob:'||u.protocol==='data:')return r.continue();if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();if(block&&block.test(u.pathname))return r.fulfill({status:404,body:'missing'});return r.continue();});
 if(expose)await page.route('**/i70.js',async r=>{const x=await r.fetch(),t=await x.text();await r.fulfill({response:x,body:t.replace('window.I70 = {','window.I70 = { renderer, scene, camera, get player() { return player; },')});});
 await page.goto(origin+'/casino-floor/i70.html?night='+(night?1:0)+'&wx='+wx+query,{waitUntil:'load',timeout:90000});
 await page.waitForFunction(()=>window.I70,null,{timeout:60000});
 return {ctx,page,log};
}
// [road metres, direction]: Kansas City, Concordia, Columbia, Wentzville and St. Louis, both ways
const POSES=process.env.POSES?JSON.parse(process.env.POSES):{'kc-east':[125,1],'kc-west':[300,-1],'kc-skyline':[430,-1],'concordia-east':[3170,1],'concordia-west':[3290,-1],'columbia-east':[6905,1],'columbia-west':[7030,-1],'country-east':[4700,1],'wentzville-east':[11395,1],'wentzville-west':[11520,-1],'st-louis-east':[13540,1],'st-louis-west':[13690,-1],'traffic':[4700,1,'traffic'],'trooper-parked':[1243,1],'trooper-chase':[2260,1,'chase'],'bike':[4700,1,null,'bike'],'bike-traffic':[4880,1,'traffic','bike']};
const kitReady=p=>p.waitForFunction(()=>I70.gfx.state==='high',null,{timeout:120000});
// Reflections are made on the car's first drawn frame, which is not on the title screen. If that fell while settle() has drawing off they would stay blank
// for the whole session, so start a drive and draw a few frames first.
const drawn=p=>p.evaluate(()=>new Promise(done=>{window.__seed(42);I70.start('open','car');I70.step(1/60);I70.st.phase='paused';let n=4;const f=()=>--n?requestAnimationFrame(f):done();requestAnimationFrame(f);}));
const clean=l=>{assert.deepEqual(l.errors,[]);assert.deepEqual(l.shader,[]);assert.deepEqual(l.csp,[]);assert.deepEqual(l.missing,[]);};
// The chase camera eases after the car at most 0.05 s of travel per frame, so after a jump it needs about 3 s of that to arrive.
// Nothing is drawn while it catches up; then a few real frames are.
const settle=page=>page.evaluate(()=>new Promise(done=>{const P=WebGL2RenderingContext.prototype,names=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'],own=names.map(k=>P[k]);for(const k of names)P[k]=()=>{};
 let l=performance.now(),t=0,n=4;const f=now=>{t+=Math.min(.05,Math.max(0,now-l)/1000);l=now;if(t<4)return requestAnimationFrame(f);names.forEach((k,i)=>{P[k]=own[i];});--n?requestAnimationFrame(f):done();};requestAnimationFrame(f);}));
// Same seed, same start, same pose, clock stopped: traffic and camera are identical in both builds.
// Traffic within 50 m of the chosen spot is moved 100 m on, in both builds, so a truck can't hide the road.
// traffic scene: a car, truck or van of every body close by, on both carriageways [vehicle, metres ahead, lane, direction]
const NEAR=[[1,13,7.5,1],[2,22,14.9,1],[3,31,7.5,1],[0,44,14.9,1],[6,58,7.5,1],[4,80,14.9,1],[5,24,7.5,-1],[7,38,14.9,-1],[8,56,14.9,-1],[9,70,7.5,-1]];
const pose=async(page,at,veh='car')=>{const [s,dir,scene,ride]=Array.isArray(at)?at:[at,1],mode=dir<0?'gates':'open'; await page.evaluate(({s,veh,mode,scene,near})=>{window.__seed(42);I70.start(mode,veh);if(s!==null){I70.st.s=s;for(const c of I70.traffic)if(Math.abs(c.s-s)<50)c.s+=100;}
 if(scene==='traffic')for(const [i,ahead,r,d] of near)Object.assign(I70.traffic[i],{s:s+ahead,r,dir:d,on:true}),I70.traffic[i].mesh.visible=true;
 if(scene==='chase'){const t=I70.troopers[2];Object.assign(t,{s:s+17,r:8.5,state:'chase',v:30,close:0});}
 I70.step(1/60);I70.st.phase='paused';},{s,veh:ride||veh,mode,scene,near:NEAR});if(process.env.WX==='snow')await page.waitForFunction(()=>I70.snow.cover===1,null,{timeout:120000});await settle(page);return page.evaluate(()=>({s:I70.st.s,r:I70.st.r,traffic:I70.traffic.map(c=>[c.s,c.r,c.dir,c.on])}));};
try{
 if(want('shots')){
  const poses=POSES;
  for(const night of [false,true])for(const [name,size] of [['desktop',DESK],['mobile',PHONE],['sideways',WIDE]]){
   const seen={};if(process.env.LOOKS&&!process.env.LOOKS.split(',').includes(name+'-'+(night?'night':'day')))continue;
   for(const v of ['before','after']){
    if(process.env.VERSION&&process.env.VERSION!==v)continue;
    const {ctx,page,log}=await open(v,{night,size,wx:process.env.WX||'clear',query:'&quality=high'+(process.env.QUERY||''),smooth:process.env.SMOOTH!=='0',at:process.env.AT||null});
    if(name==='desktop'){await kitReady(page);await drawn(page);}else await page.waitForTimeout(3500);
    for(const [k,s] of Object.entries(poses)){const state=await pose(page,s);await page.screenshot({path:`${out}/${v}-${name}-${night?'night':'day'}-${k}.jpg`,type:'jpeg',quality:86,timeout:90000});if(seen[k])assert.deepEqual(state,seen[k],'same traffic and pose');seen[k]=state;}
    if(v==='after')(report.shots??={})[`${name}-${night?'night':'day'}`]={kitFiles:log.kit.length,bytes:log.bytes,info:await page.evaluate(()=>I70.kit?.info()??null)};
    if(name!=='desktop')assert.deepEqual(log.kit,[],'phones download no kit files');
    clean(log);await ctx.close();
   }}
 }
 if(want('cost')){
  // what the graphics card is asked to draw in one frame at each pose: counted at the WebGL calls, so both builds are measured alike
  for(const [name,size,query] of [['desktop high',DESK,'&quality=high'],['desktop low',DESK,'&quality=low'],['phone',PHONE,'']])for(const v of ['before','after']){
   const {ctx,page,log}=await open(v,{size,query,night:true,wx:process.env.WX||'clear'});if(name==='desktop high')await kitReady(page);const rows={};
   for(const [k,at] of Object.entries(POSES)){await pose(page,at);rows[k]=await page.evaluate(()=>new Promise(done=>{const P=WebGL2RenderingContext.prototype,own={},n={calls:0,triangles:0},tri=(mode,c,i=1)=>{n.calls++;if(mode===4)n.triangles+=c/3*i;};for(const [f,g] of [['drawElements',(m,c)=>tri(m,c)],['drawArrays',(m,a,c)=>tri(m,c)],['drawElementsInstanced',(m,c,t,o,i)=>tri(m,c,i)],['drawArraysInstanced',(m,a,c,i)=>tri(m,c,i)]]){own[f]=P[f];P[f]=function(...q){g(...q);return own[f].apply(this,q);};}
    let k=0;const f=()=>{if(++k===1){n.calls=n.triangles=0;}else if(k===2){Object.assign(P,own);return done({calls:n.calls,triangles:Math.round(n.triangles)});}requestAnimationFrame(f);};requestAnimationFrame(f);}));}
   ((report.cost??={})[name]??={})[v]=rows;clean(log);
   if(v==='after'&&name!=='desktop high')(report.setup??={})[name]=await page.evaluate(async small=>{const T=await import('./three.module.js'),C=await import('./i70-scenery.js'),B=await import('./i70-buildings.js'),t0=performance.now(),sites=C.layoutTowns(I70.STOPS,[]),t1=performance.now(),b=B.createTownBuildings({THREE:T,NIGHT:true,sites,stops:I70.STOPS,groups:sites.map(()=>new T.Group()),small}),t2=performance.now(),i=b.material.map.image,g=()=>I70.STOPS.map(()=>new T.Group()),ms=async(f,run)=>{const m=await import('./i70-'+f+'.js'),t=performance.now();run(m);return Math.round(performance.now()-t);};return {layoutMs:Math.round(t1-t0),buildMs:Math.round(t2-t1),carMs:await ms('car',m=>m.createPlayerCar({THREE:T,NIGHT:true})),bikeMs:await ms('bike',m=>m.createPlayerBike({THREE:T,NIGHT:true})),fleetMs:await ms('fleet',m=>m.createFleet({THREE:T,NIGHT:true,scene:new T.Group(),traffic:I70.traffic,troopers:I70.troopers,colors:[1]})),treesMs:await ms('trees',m=>m.createTrees({THREE:T,scene:new T.Group(),small,max:700})),skylineMs:await ms('skyline',m=>m.createSkyline({THREE:T,NIGHT:true,scene:new T.Group(),small})),downtownMs:await ms('downtown',m=>m.createDowntown({THREE:T,NIGHT:true,scene:new T.Group(),small})),lightMs:await ms('light',m=>m.createNightLight({THREE:T,scene:new T.Group(),max:45,small}).towns(sites,g())),towersMs:await ms('towers',m=>m.createTowers({THREE:T,NIGHT:true,stops:I70.STOPS,groups:g(),small})),sheet:i.width+'x'+i.height};},name==='phone');
   await ctx.close();
  }
 }
 if(want('shadows')){
  const count=page=>page.evaluate(()=>new Promise(done=>{const P=WebGL2RenderingContext.prototype,own={},n={calls:0,triangles:0},tri=(mode,c,i=1)=>{n.calls++;if(mode===4)n.triangles+=c/3*i;};for(const [f,g] of [['drawElements',(m,c)=>tri(m,c)],['drawArrays',(m,a,c)=>tri(m,c)],['drawElementsInstanced',(m,c,t,o,i)=>tri(m,c,i)],['drawArraysInstanced',(m,a,c,i)=>tri(m,c,i)]]){own[f]=P[f];P[f]=function(...q){g(...q);return own[f].apply(this,q);};}
   let k=0,t=0,ms=[];const f=now=>{if(k>1)ms.push(now-t);t=now;if(++k===1)n.calls=n.triangles=0;else if(k===2)Object.assign(P,own,{});if(k===2)done.r={calls:n.calls,triangles:Math.round(n.triangles)};if(k<9)return requestAnimationFrame(f);ms.sort((a,b)=>a-b);done({...done.r,ms:Math.round(ms[ms.length>>1])});};requestAnimationFrame(f);}));
  report.shadows={day:{}};for(const [v,name,query] of [['before','main',''],['after','off','&shadows=off'],['after','on','']]){const {ctx,page,log}=await open(v,{query:'&quality=high'+query});await kitReady(page);if(v==='after')assert.equal(await page.evaluate(()=>I70.sunShadow.on),name==='on');for(const [k,at] of Object.entries(POSES)){await pose(page,at);(report.shadows.day[k]??={})[name]=await count(page);}clean(log);await ctx.close();}
  // a camera that stands still while the map follows a car: whatever changes on the ground is swimming
  const {ctx,page,log}=await open('after',{query:'&quality=high',expose:true});await kitReady(page);report.shadows.still={};
  for(const [k,s] of [['kc',250],['columbia',6905],['country',4700]]){await pose(page,[s,1]);
   const r=await page.evaluate(({s})=>{const G=I70,S=G.sunShadow,g=G.renderer.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,shot=d=>{S.update(G.pos(s+50+d,0));G.renderer.render(G.scene,G.camera);const b=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);return b;},diff=(a,b)=>{let n=0,most=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));most=Math.max(most,d);if(d>8)n++;}return {changed:n/(a.length/4),most};};
    G.player.visible=false;const list=[],first=shot(0);for(const d of [.013,.05,.37,.81,1.6,2.9])list.push(diff(first,shot(d)));S.set(false);G.renderer.render(G.scene,G.camera);const b=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);const shadows=diff(first,b);S.set(true);G.player.visible=true;return {worst:list.reduce((a,b)=>b.changed>a.changed?b:a),pixelsInShadow:shadows.changed};},{s});
   assert.ok(r.worst.changed<.0005&&r.pixelsInShadow>.002,k+' '+JSON.stringify(r));report.shadows.still[k]=r;}
  clean(log);await ctx.close();
 }
 if(want('seasons'))for(const [name,size,query] of [['desktop',DESK,'&quality=high'],['phone',PHONE,'']]){
  let same=null;for(const force of [null,'spring','summer','fall','winter']){const {ctx,page,log}=await open('after',{size,query:query+(force?'&season='+force:'')});if(name==='desktop'){await kitReady(page);await drawn(page);}assert.equal(await page.evaluate(()=>I70.season),force??'winter');
   const state=await pose(page,[4700,1]);if(same)assert.deepEqual(state,same,'the season never touches the traffic');same=state;if(force)await page.screenshot({path:`${out}/season-${name}-${force}.jpg`,type:'jpeg',quality:86,timeout:90000});((report.seasons??={})[name]??={})[force??'by date, Dec 21']=await page.evaluate(()=>I70.season);clean(log);await ctx.close();}
 }
 if(want('hitch')){report.hitch={}; // the draw calls themselves do nothing here: on the software renderer they would drown the wait for shaders. gl: time inside shader calls in the worst frame
  for(const [look,size,query,night] of [['desktop high, day',[320,180,false],'&quality=high',false],['desktop high, night',[320,180,false],'&quality=high',true],['phone, day',[195,422,true],'',false]])for(const version of ['before','after']){
   const {ctx,page,log}=await open(version,{wx:'',size,query,night});if(!look.startsWith('phone'))await kitReady(page);await drawn(page);
   const r=await page.evaluate(async()=>{const longest=ms=>new Promise(done=>{let l=performance.now(),max=0,n=0,over=0,worst=0,programs=0,most=0;gl=linked=0;const end=l+ms,f=now=>{max=Math.max(max,now-l);if(now-l>50)over++;worst=Math.max(worst,gl);most=Math.max(most,linked);programs+=linked;gl=linked=0;n++;l=now;now<end?requestAnimationFrame(f):done({longest:Math.round(max),over50:over,mean:Math.round(ms/n*10)/10,gl:Math.round(worst),programs,mostInOneFrame:most});};requestAnimationFrame(f);});
    const P=WebGL2RenderingContext.prototype;let gl=0,linked=0;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])P[k]=()=>{};for(const k of ['compileShader','linkProgram','getProgramParameter','getProgramInfoLog','getShaderInfoLog','getActiveUniform','getActiveAttrib','getUniformLocation','getAttribLocation']){const own=P[k];P[k]=function(...a){const t=performance.now();if(k==='linkProgram')linked++;try{return own.apply(this,a);}finally{gl+=performance.now()-t;}};}
    window.__seed(42);I70.start('open','car');await longest(3000);const plain=await longest(4000);const t=performance.now();__kcSky.state.weather={ok:true,kind:'snow',tempF:28};__kcSky.refresh();let shown=null;const watch=setInterval(()=>{if(I70.snow.active&&shown===null)shown=Math.round(performance.now()-t);},20);const snow=await longest(15000);clearInterval(watch);return {plain,snow,shown,cover:I70.snow.cover};});
   assert.ok(r.shown!==null&&r.cover>0,look+' '+version+' '+JSON.stringify(r));report.hitch[look+', '+version]=r;console.log(look,version,JSON.stringify(r));clean(log);await ctx.close();}
 }
 if(want('snow')){
  const has=p=>p.evaluate(()=>({active:I70.snow.active,cover:I70.snow.cover,season:I70.season,label:document.querySelector('.bb-kcsky')?.textContent??''})),wait=(p,on)=>on?p.waitForFunction(()=>I70.snow.cover===1,null,{timeout:60000}):p.waitForTimeout(4000);report.snow={};
  // only a report of snow brings it: not cold, not winter, not a missing report. The stored reading is the one kc-sky.js keeps for ten minutes
  const reading=kind=>[{at:Date.parse('2026-12-21T18:00:00Z'),w:{ok:true,kind,code:0,tempF:4,wind:5,cloud:0,precip:0,rise:7.4,set:17,source:'test'}}];
  for(const [name,o,on] of [['clear, 4 degrees',{store:reading('clear')},false],['rain',{store:reading('rain')},false],['live snow',{store:reading('snow')},true],['no weather',{},false],['?wx=clear',{wx:'clear'},false],['?wx=snow',{wx:'snow'},true]])for(const [size,query] of [[DESK,'&quality=high'],[PHONE,'']]){
   const {ctx,page,log}=await open('after',{wx:'',size,query,...o});if(size===DESK)await kitReady(page);await wait(page,on);const r=await has(page);assert.equal(r.active,on,name);assert.equal(r.cover,on?1:0,name);report.snow[name+(size===DESK?', desktop':', phone')]=r;clean(log);await ctx.close();}
  // half way through a thaw; then the kit breaks, and the plain look it leaves is snowed on too
  for(const night of [false,true]){const {ctx,page,log}=await open('after',{wx:'snow',night,query:'&quality=high'});await kitReady(page);await drawn(page);await pose(page,[4700,1]);await page.evaluate(()=>{I70.snow.update(20,'clear',true);});await page.waitForTimeout(400);assert.ok(await page.evaluate(()=>I70.snow.cover>.5&&I70.snow.cover<.9));await page.screenshot({path:`${out}/snow-half-${night?'night':'day'}.jpg`,type:'jpeg',quality:86,timeout:90000});
   await page.evaluate(()=>{I70.kit.update=()=>{throw new Error('forced');};});await page.waitForFunction(()=>I70.gfx.state==='failed'&&I70.kit===null,null,{timeout:60000});await page.evaluate(()=>{I70.snow.update(60,'snow',true);});assert.equal(await page.evaluate(()=>I70.snow.cover),1);await settle(page);await page.screenshot({path:`${out}/snow-kit-dropped-${night?'night':'day'}.jpg`,type:'jpeg',quality:86,timeout:90000});assert.deepEqual(log.errors,[]);assert.deepEqual(log.shader,[]);assert.equal(log.warnings.length,1);await ctx.close();}
 }
 if(want('brakes'))for(const [name,size,query] of [['desktop',DESK,'&quality=high'],['phone',PHONE,'']]){
  const {ctx,page,log}=await open('after',{night:true,size,query});if(name==='desktop')await kitReady(page);await pose(page,[4700,1,'traffic']);
  // the same second twice, the drive standing still: once at a steady 28 m/s, once with the car in front losing speed
  for(const slow of [false,true]){const lamps=await page.evaluate(slow=>new Promise(done=>{const G=I70,at=G.traffic.map(c=>c.s),t0=G.st.time;let i=0,v=28,d=0;const f=()=>{if(++i<=20){G.st.time+=.05;d+=v*.05;if(slow&&i>12)v-=.6;for(const [k,c] of G.traffic.entries())c.s=at[k]+(k===1?d:28*.05*i)*c.dir;return requestAnimationFrame(f);}const on=[];for(const s of Object.values(G.fleet.batches))for(const m of Object.values(s||{}))for(let k=0;k<m.count;k++)on.push(m.geometry.attributes.live.getW(k));G.traffic.forEach((c,k)=>{c.s=at[k];});G.st.time=t0;done({drawn:on.length,braking:on.filter(w=>w>0).length});};requestAnimationFrame(f);}),slow);
   assert.ok(lamps.drawn>3);assert.equal(lamps.braking,slow?1:0,name+' only the one that slows');((report.brakes??={})[name]??={})[slow?'slowing':'steady']=lamps;}
  clean(log);await ctx.close();
 }
 if(want('trace')){
  const drives={};
  for(const v of ['before','after']){
   const {ctx,page,log}=await open(v,{wx:process.env.WX||'clear'});
   drives[v]=await page.evaluate(()=>{
    const out=[],key=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c}));
    for(const [mode,veh,seed,wild] of [['castle','car',7],['gates','car',8],['open','bike',9],['gates','bike',10],['open','dually',11],['open','car',12,true],['gates','bike',13,true]]){
     window.__seed(seed);I70.start(mode,veh);const rows=[],exits=[];let chased=0;const seen=new Set();let steer=null;
     for(let i=0;i<24000;i++){
      if(wild){ // foot down, changing lanes every 8 s, no exits: speeding, a chase and crashes
       if(I70.st.crashCd>0)I70.st.crashCd-=1/60;if(i%60===0)key('keydown','KeyW');const to=(i/480|0)%2?7.5:14.9,d=to-I70.st.r,k=Math.abs(d)<.4?null:d>0?'KeyD':'KeyA';if(k!==steer){if(steer)key('keyup',steer);steer=k;if(steer)key('keydown',steer);}
      }else if(i%240===0){if(steer)key('keyup',steer);steer=[null,'KeyA',null,'KeyD','KeyD'][(i/240)%5];if(steer)key('keydown',steer);}
      if(!wild&&i%1500===0)key('keydown','KeyW');if(!wild&&i%1500===1200)key('keyup','KeyW');
      I70.step(1/60);
      const r=I70.st.r;if(!wild)I70.tryExit();if(I70.st.phase==='stop'){const t=document.getElementById('i70-stop-title').textContent;if(seen.has(t)){I70.st.phase='drive';I70.st.stops--;}else{seen.add(t);exits.push([i,t,I70.st.s]);[...document.querySelectorAll('#i70-stop-actions button')].filter(b=>/Fill up|Back on I-70/.test(b.textContent)).forEach(b=>b.click());}}
      if(I70.st.chase)chased++;
      if(I70.st.phase!=='drive')break;
      if(i%20===0)rows.push([i,I70.st.s,I70.st.r,I70.st.v,I70.st.lv,I70.st.fuel,I70.st.dmg,I70.st.time,I70.st.tickets,I70.st.crashes,r,...I70.traffic.flatMap(c=>[c.s,c.r,c.v,c.dir,c.on]),...I70.troopers.flatMap(t=>[t.s,t.r,t.v,t.state])]);
     }
     for(const c of ['KeyW','KeyA','KeyD'])key('keyup',c);const s=I70.st;out.push({mode,veh,wild:!!wild,chased,rows,exits,end:{s:s.s,time:s.time,stops:s.stops,tickets:s.tickets,crashes:s.crashes,dmg:s.dmg,fuel:s.fuel}});I70.st.phase='paused';
    }
    return out;});
   clean(log);await ctx.close();
  }
  drives.before.forEach((b,i)=>{const a=drives.after[i];assert.deepEqual(a,b,b.mode+' '+b.veh+': same drive');(report.trace??=[]).push({drive:b.mode+' '+b.veh+(b.wild?' flat out':''),chasedSteps:b.chased,samples:b.rows.length,valuesCompared:b.rows.length*b.rows[0].length,identical:true,exits:b.exits.map(e=>e[1]),...b.end});});
  const wild=drives.after.filter(d=>d.wild);assert.ok(wild.some(d=>d.chased>60)&&wild.some(d=>d.end.crashes>0),'a chase and a crash were driven');report.traceNote='flat-out drives: '+wild.map(d=>`${d.chased} steps chased, ${d.end.tickets} tickets, ${d.end.crashes} crashes`).join('; ');
 }
 if(want('input')){
  for(const [name,size] of [['desktop',DESK],['mobile',PHONE]])for(const night of [false,true]){
   const {ctx,page,log}=await open('after',{night,size,query:'&quality=high'});if(name==='desktop')await kitReady(page);
   const tap=l=>name==='mobile'?l.tap({timeout:60000}):l.click({timeout:60000});
   await tap(page.locator('[data-mode=open]'));if(night)await tap(page.locator('[data-veh=bike]'));await tap(page.locator('#i70-go'));
   const at=()=>page.evaluate(()=>({s:I70.st.s,v:I70.st.v,r:I70.st.r,phase:I70.st.phase})),a=await at();let b,c,d;
   if(name==='mobile'){
    const cdp=await ctx.newCDPSession(page),mid=async id=>{const r=await page.locator(id).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};},g=await mid('#t-gas'),l=await mid('#t-left'),br=await mid('#t-brake');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...g,id:1}]});await page.waitForFunction(s=>I70.st.s>s+8,a.s,{timeout:60000});b=await at();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...g,id:1},{...l,id:2}]});await page.waitForFunction(r=>I70.st.r<r-.5,b.r,{timeout:60000});c=await at();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...br,id:3}]});const v=(await at()).v;await page.waitForFunction(v=>I70.st.v<v-2,v,{timeout:60000});d=await at();await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down('KeyW');await page.waitForFunction(s=>I70.st.s>s+8,a.s,{timeout:60000});b=await at();
    await page.keyboard.down('KeyA');await page.waitForFunction(r=>I70.st.r<r-.5,b.r,{timeout:60000});c=await at();await page.keyboard.up('KeyA');await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyS');const v=(await at()).v;await page.waitForFunction(v=>I70.st.v<v-2,v,{timeout:60000});d=await at();await page.keyboard.up('KeyS');
    await page.keyboard.press('KeyP');assert.equal((await at()).phase,'paused');
   }
   (report.input??={})[`${name}-${night?'night-bike':'day-car'}`]={start:a,gas:b,steer:c,brake:d,tier:await page.evaluate(()=>I70.gfx.tier)};clean(log);await ctx.close();
  }
 }
 if(want('fallback')){
  // every kit file in turn, plus the loader and the module itself
  for(const f of ['i70-kit-road.glb','i70-kit-guardrail.glb','i70-kit-guardrail-lod1.glb','i70-kit-sign-kc.glb','i70-kit-grass-base.webp','i70-kit-grass-normal.webp','i70-kit-night-env.webp','i70-kit-loaders.js','i70-kit.js']){
   const {ctx,page,log}=await open('after',{night:true,query:'&quality=high',block:new RegExp('/'+f.replaceAll('.','\\.')+'$')});
   await page.waitForFunction(()=>I70.gfx.state==='failed',null,{timeout:120000});
   const r=await page.evaluate(()=>({kit:I70.kit,...I70.gfx}));assert.equal(r.kit,null);assert.equal(log.warnings.length,1);assert.deepEqual(log.errors,[]);assert.deepEqual(log.shader,[]);assert.deepEqual(log.csp,[]);
   if(f==='i70-kit-road.glb'){await pose(page,null);await page.screenshot({path:`${out}/fallback-desktop-night-spawn.jpg`,type:'jpeg',quality:86});await page.evaluate(()=>{I70.st.phase='drive';});const s=await page.evaluate(()=>I70.st.s);await page.keyboard.down('KeyW');await page.waitForFunction(s=>I70.st.s>s+5,s,{timeout:60000});await page.keyboard.up('KeyW');}
   (report.fallback??={})[f]=r.error;await ctx.close();
  }
  // a kit that breaks mid-drive also hands back the original look
  const {ctx,page,log}=await open('after',{query:'&quality=high'});await kitReady(page);assert.equal(await page.evaluate(()=>{const detail=['townBuildings','playerCar','playerBike','fleet','trees','towers'].every(k=>I70[k].detail);I70.start('open','car');I70.kit.update=()=>{throw new Error('forced');};return detail;}),true);await page.waitForFunction(()=>I70.gfx.state==='failed'&&I70.kit===null&&['townBuildings','playerCar','playerBike','fleet','trees','towers'].every(k=>!I70[k].detail)&&!I70.sunShadow.on);await page.waitForTimeout(1500);assert.deepEqual(log.errors,[]);assert.deepEqual(log.shader,[]);report.fallback['mid-drive']='reverted';await ctx.close();
 }
 if(want('tiers')){
  for(const [k,o] of Object.entries({'software GPU, automatic':{},'quality=low':{query:'&quality=low'},'phone, quality=high':{size:PHONE,query:'&quality=high'}})){const {ctx,page,log}=await open('after',o);await page.waitForTimeout(5000);const r=await page.evaluate(()=>({...I70.gfx,fullBuildings:['townBuildings','playerCar','playerBike','fleet','trees','towers'].some(k=>I70[k].detail)||I70.sunShadow.on}));assert.equal(r.tier,'low');assert.equal(r.fullBuildings,false);assert.equal(log.kit.filter(f=>f!=='i70-kit.js').length,0);clean(log);(report.tiers??={})[k]={...r,files:log.kit};await ctx.close();}
 }
 if(want('auto')){
  const GPU='ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)',auto={},gfx=p=>p.evaluate(()=>({...I70.gfx,kit:!!I70.kit,saved:sessionStorage.getItem('bb-i70-gfx')}));
  const median=p=>p.evaluate(()=>new Promise(done=>{const a=[];let l=0;const f=n=>{if(l)a.push(n-l);l=n;a.length<9?requestAnimationFrame(f):done(+a.sort((x,y)=>x-y)[4].toFixed(1));};requestAnimationFrame(f);}));
  const scene=async p=>{await p.evaluate(()=>{document.body.style.visibility='hidden';for(const e of document.body.querySelectorAll('*'))e.style.setProperty('visibility',e.tagName==='CANVAS'?'visible':'hidden','important');});return p.screenshot({type:'jpeg',quality:86,timeout:90000});}; // the 3D view alone: the music and copilot pop-ups depend on time spent driving
  const drives=async p=>{const s=await p.evaluate(()=>I70.st.s);await p.keyboard.down('KeyW');await p.waitForFunction(s=>I70.st.s>s+8,s,{timeout:60000});await p.keyboard.up('KeyW');};
  { // sustained: picked automatically, far too slow, hands back the original look by itself and remembers
   const {ctx,page,log}=await open('after',{night:true,gpu:GPU});await kitReady(page);const t=Date.now(),picked=await gfx(page);assert.equal(picked.tier,'high');assert.equal(picked.saved,null);
   await page.evaluate(()=>{window.__seed(42);I70.start('open','car');});const kitMs=await median(page);
   await page.waitForFunction(()=>I70.gfx.state==='too slow',null,{timeout:90000});const seconds=+((Date.now()-t)/1000).toFixed(1),dropped=await gfx(page);
   assert.deepEqual(dropped,{tier:'high',state:'too slow',error:null,kit:false,shadows:'off',saved:'low'});await drives(page);const originalMs=await median(page);
   const file=`${out}/auto-too-slow-desktop-night-spawn.jpg`;await pose(page,null);await page.screenshot({path:file,type:'jpeg',quality:86,timeout:90000});const now=await scene(page);
   const b=await open('after',{night:true,gpu:GPU,query:'&quality=low'});await pose(b.page,null);const was=await scene(b.page);await b.ctx.close();
   const blank=await browser.newPage(),changed=await blank.evaluate(async([a,b])=>{const px=async s=>{const i=new Image();i.src='data:image/jpeg;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height).data;},A=await px(a),B=await px(b);let n=0;for(let i=0;i<A.length;i+=4)if(Math.max(Math.abs(A[i]-B[i]),Math.abs(A[i+1]-B[i+1]),Math.abs(A[i+2]-B[i+2]))>24)n++;return n/(A.length/4);},[now.toString('base64'),was.toString('base64')]);await blank.close();
   assert.ok(changed<.001,'original look is back, changed '+changed);
   const before=log.kit.length;await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.I70,null,{timeout:60000});await page.waitForTimeout(6000);const reloaded=await gfx(page);
   assert.deepEqual(reloaded,{tier:'low',state:'original',error:null,kit:false,shadows:'off',saved:'low'});assert.deepEqual(log.kit.slice(before).filter(f=>f!=='i70-kit.js'),[]);await page.evaluate(()=>I70.start('open','car'));await drives(page);clean(log);assert.deepEqual(log.warnings,[]);
   auto.sustained={picked,kitMs,seconds,dropped,originalMs,changedFromLowQuality:changed,reloaded};await ctx.close();
  }
  { // one stall. The software renderer can't hold 28 fps while drawing the kit, so drawing is switched off here (the kit, its
    // watch and the page's real frame clock keep running); then the main thread blocks once for 4 s
   const {ctx,page,log}=await open('after',{gpu:GPU});await kitReady(page);await page.evaluate(()=>{I70.kit.group.parent.visible=false;I70.start('open','car');});await page.waitForTimeout(3000);let quickMs=await median(page);for(let i=0;i<5&&quickMs>=30;i++){await page.waitForTimeout(1500);quickMs=await median(page);} // a busy test machine can spoil one reading
   assert.ok(quickMs<30,'ordinary frames are quick: '+quickMs);
   const stallMs=await page.evaluate(()=>new Promise(done=>{let l=0,worst=0,n=0;const f=t=>{if(l)worst=Math.max(worst,t-l);l=t;if(++n===3){const e=performance.now()+4000;while(performance.now()<e);}n<20?requestAnimationFrame(f):done(Math.round(worst));};requestAnimationFrame(f);}));
   assert.ok(stallMs>=4000,'stall seen by the frame clock');await page.waitForTimeout(16000);const after=await gfx(page);assert.deepEqual(after,{tier:'high',state:'high',error:null,kit:true,shadows:'on',saved:null});
   // the same page still falls back once every frame is slow, so the watch was running all along
   await page.evaluate(()=>{I70.kit.group.parent.visible=true;});await page.waitForFunction(()=>I70.gfx.shadows==='too slow',null,{timeout:90000});assert.deepEqual(await page.evaluate(()=>[I70.gfx.state,!!I70.kit,I70.sunShadow.on]),['high',true,false],'the shadows go first, alone');await page.waitForFunction(()=>I70.gfx.state==='too slow',null,{timeout:90000});clean(log);assert.deepEqual(log.warnings,[]);
   auto.stall={quickMs,stallMs,sixteenSecondsLater:after,thenSustained:(await gfx(page)).state};await ctx.close();
  }
  report.auto=auto;
 }
 if(want('frames')){
  for(const night of [false,true])for(const v of ['before','after','before','after']){
   const {ctx,page,log}=await open(v,{night,query:'&quality=high'});await kitReady(page);
   await page.evaluate(()=>{window.__seed(42);I70.start('open','car');});await page.keyboard.down('KeyW');await page.waitForTimeout(2000);
   const ms=await page.evaluate(()=>new Promise(done=>{const a=[];let l=performance.now();const f=n=>{a.push(n-l);l=n;a.length<60?requestAnimationFrame(f):done(a.slice(2));};requestAnimationFrame(f);}));await page.keyboard.up('KeyW');
   ms.sort((a,b)=>a-b);(((report.frames??={})[night?'night':'day']??={})[v]??=[]).push({median:+ms[ms.length>>1].toFixed(1),p95:+ms[Math.floor(ms.length*.95)].toFixed(1),n:ms.length});clean(log);await ctx.close();
  }
 }
 report.renderer=await (async()=>{const p=await browser.newPage();const r=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL);});await p.close();return r;})();
}finally{console.log(JSON.stringify(report,null,1));if(!process.env.NO_REPORT)await writeFile(`${out}/report${only?'-'+only.join('-'):''}.json`,JSON.stringify(report,null,1)+'\n');await browser.close();for(const {s} of Object.values(servers))s.close();}
