// Killa City Arena street light: matched pictures, drawing cost, fallbacks, real input and a scripted fight against main.
// BASE_DIST=<main's dist-casino> OUT=<dir> CHROMIUM_EXECUTABLE_PATH=<chromium> PLAYWRIGHT_MODULE=<playwright-core> node deploy/test-killa-city-light.mjs
// PARTS=shots,cost,off,input,play picks parts. The page keeps its own security policy; only outside hosts and /api/ are blocked.
import {resolve} from 'node:path';import {mkdir,writeFile,readFile} from 'node:fs/promises';import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),out=process.env.OUT,parts=(process.env.PARTS||'shots,cost,off,input,play').split(',');await mkdir(out,{recursive:true});
const dist={before:resolve(process.env.BASE_DIST),after:resolve('dist-casino')},hosts={};
for(const v of ['before','after']){const s=localServer(new MachineCore(openStore()),{assetsDir:dist[v]});await new Promise(r=>s.listen(0,'127.0.0.1',r));hosts[v]='http://127.0.0.1:'+s.address().port;}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const POSES={north:[0,30,0,.05],south:[0,34,Math.PI,.05],west:[20,4,Math.PI/2,.05],shops:[-19,16,Math.PI/2,0],alley:[-22,-22,.6,.12],cover:[-6,13,.9,-.18],against:[2,19.2,0,-.1],crew:[4,-3.5,-.15,-.2]};
const problems=[],result={};
async function open(v,mobile,q='',edit){
 const c=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'}),p=await c.newPage(),o=hosts[v];
 p.on('pageerror',e=>{if(!/^A user gesture is required to request Pointer Lock/.test(e.message))problems.push(`${v} ${q} ${e.message}`);});/* a scripted deploy may not capture the mouse, on main either */p.on('console',m=>{if(/error|warn/i.test(m.type())&&/shader|webgl|THREE|Content Security|street light/i.test(m.text())&&!/ReadPixels|GPU stall|Pointer Lock/.test(m.text()))problems.push(`${v} ${q} ${m.text().slice(0,300)}`);});
 await c.addInitScript(()=>{ // one repeatable random sequence, a clock that can be stopped, and a count of what is really drawn
  let n=1970;window.__seed=k=>{n=k};Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const now=performance.now.bind(performance),date=Date.now,raf=requestAnimationFrame.bind(window),later=setTimeout.bind(window);let held=false,t=0,d=0,q=[],timers=[],id=1e6;
  performance.now=()=>held?t:now();Date.now=()=>held?Math.round(d+t):date();window.requestAnimationFrame=f=>held?(q.push(f),q.length):raf(f);
  window.__hold=()=>{t=now();d=date()-t;window.setTimeout=(f,ms=0,...a)=>{timers.push([t+ms,()=>f(...a),++id,0]);return id};window.setInterval=(f,ms=0,...a)=>{timers.push([t+ms,()=>f(...a),++id,Math.max(1,ms)]);return id};
   const drop=k=>{timers=timers.filter(e=>e[2]!==k)};window.clearTimeout=window.clearInterval=drop;t=1e6;d=1.7e12;held=true;return new Promise(r=>raf(()=>raf(()=>later(r,300))));/* every real frame in flight lands first */};
  window.__step=(ms)=>{t+=ms;for(const e of timers.filter(e=>e[0]<=t)){if(e[3])e[0]+=e[3];else timers=timers.filter(x=>x!==e);if(typeof e[1]==='function')e[1]();}const f=q;q=[];f.forEach(g=>g(t));};
  window.__gl={draws:0,tris:0,off:false};const P=WebGL2RenderingContext.prototype;
  for(const [k,ci,ii] of [['drawElements',1],['drawArrays',2],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3]]){const f=P[k];P[k]=function(...a){__gl.draws++;if(a[0]===4)__gl.tris+=a[ci]/3*(ii?a[ii]:1);if(!__gl.off)f.apply(this,a);};}});
 await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==o&&u.protocol.startsWith('http')||u.pathname.startsWith('/api/'))return r.abort();if(edit&&u.pathname.endsWith(edit[0])){const a=await r.fetch();return r.fulfill({response:a,body:edit[1](await a.text())});}return r.continue();});
 await p.goto(`${o}/casino-floor/killa-city.html?wx=${/wx=/.test(q)?q.split('wx=')[1]:'clear'}${q}`);await p.waitForFunction(()=>window.KillaCity,null,{timeout:90000});
 if(!/low|kit=off/.test(q))await p.waitForFunction(()=>window.__kcFountain&&window.__kcSkyline,null,{timeout:90000});
 await p.waitForTimeout(1500);return {c,p};}
const quiet=p=>p.evaluate(()=>{KillaCity.deploy(false);KillaCity.state.intermission=1e9;for(const e of document.body.children)if(e.id!=='tv-stage'&&e.tagName!=='SCRIPT')e.style.visibility='hidden';});
const crowd=p=>p.evaluate(()=>{const K=KillaCity;__seed(5);[['enforcer',2,-8.5],['marksman',6,-6],['juggernaut',10,-7]].forEach(a=>{const c=K.combat.spawnBot(...a);c.puppet=true;c.tx=c.x;c.tz=c.z;c.trot=.4});const d=K.combat.spawnBot('enforcer',4.2,-6.5);d.puppet=true;K.combat.damage(K.combat.crew.indexOf(d),1e4);d.down=1e9;});
const stand=(p,q)=>p.evaluate(([x,z,y,t])=>{KillaCity.core.setPosition(x,z);KillaCity.look(y,t);KillaCity.state.health=100},q);
try{
 if(parts.includes('shots'))for(const v of ['before','after'])for(const m of [false,true]){const {c,p}=await open(v,m);await p.evaluate(()=>__hold());await quiet(p);
  for(const [k,q] of Object.entries(POSES)){if(k==='crew')await crowd(p);await stand(p,q);await p.evaluate(()=>{for(let i=0;i<8;i++)__step(33)});await p.screenshot({path:`${out}/${v}-${m?'phone':'desktop'}-${k}.png`});}await c.close();}
 if(parts.includes('shots'))for(const w of ['rain','snow'])for(const v of ['before','after']){const {c,p}=await open(v,false,'&wx='+w);await p.evaluate(()=>__hold());await quiet(p);await stand(p,POSES.shops.with(1,24));await p.evaluate(()=>{__gl.off=true;for(let i=0;i<90;i++)__step(33);__gl.off=false;for(let i=0;i<4;i++)__step(33)});await p.screenshot({path:`${out}/${v}-${w}.png`});await c.close();}
 if(parts.includes('cost')){result.cost={};for(const [k,m,q] of [['desktop',false,''],['phone',true,''],['low',false,'&quality=low']])for(const v of ['before','after']){const {c,p}=await open(v,m,q);await p.evaluate(()=>__hold());await quiet(p);await crowd(p);const r={};
   for(const [n,q2] of Object.entries(POSES)){await stand(p,q2);r[n]=await p.evaluate(()=>{for(let i=0;i<3;i++)__step(33);__gl.draws=__gl.tris=0;__step(33);return [__gl.draws,Math.round(__gl.tris)]});}
   const mem=await p.evaluate(()=>{const s=window.KillaCity.street;return s?{buildMs:s.ms,triangles:s.triangles}:null});(result.cost[k]??={})[v]={poses:r,mean:[0,1].map(i=>Math.round(Object.values(r).reduce((a,b)=>a+b[i],0)/Object.keys(r).length)),street:mem};await c.close();}
  console.log(JSON.stringify(result.cost));assert.deepEqual(result.cost.low.before.poses,result.cost.low.after.poses,'low tier must cost the same as main');}
 if(parts.includes('off')){result.off={}; // each way of leaving it out must give main's picture back
  for(const [k,q,edit] of [['low','&quality=low'],['street off','&kit-off=street'],['facades off','&kit-off=facades'],['kit off','&kit=off'],['build fails','',['/killa-light.js',s=>s.replace('const t0 = performance.now(),',"throw Error('test'); const t0 = performance.now(),")]]]){const shot={};
   for(const v of ['before','after']){const had=problems.length,{c,p}=await open(v,false,q,v==='after'?edit:null);await p.evaluate(()=>__hold());await quiet(p);await stand(p,POSES.shops);
    shot[v]=await p.evaluate(()=>{for(let i=0;i<6;i++)__step(33);const g=KillaCity.renderer?.getContext()||document.querySelector('canvas').getContext('webgl2');const a=new Uint8Array(g.drawingBufferWidth*g.drawingBufferHeight*4);__step(33);g.readPixels(0,0,g.drawingBufferWidth,g.drawingBufferHeight,g.RGBA,g.UNSIGNED_BYTE,a);let h=2166136261,sum=0;for(const b of a){h=Math.imul(h^b,16777619)>>>0;sum+=b;}let names=0;KillaCity.scene.traverse(o=>{if(o.name==='kc-ground-shadows')names++});return {h,sum,names}});
    if(edit&&v==='after'){const w=problems.splice(had);assert.ok(w.length===1&&/street light left out/.test(w[0]),'one warning, nothing else: '+w);}await c.close();}
   result.off[k]={same:shot.before.h===shot.after.h,...shot};console.log(k,JSON.stringify(result.off[k]));assert.equal(shot.after.names,0);assert.ok(shot.before.sum>0&&shot.before.h===shot.after.h,k+' must match main exactly');}}
 if(parts.includes('input')){result.input={};for(const m of [false,true]){const {c,p}=await open('after',m);await (m?p.tap('#btn-deploy-solo'):p.click('#btn-deploy-solo'));await p.waitForFunction(()=>KillaCity.state.phase==='playing');const at=()=>p.evaluate(()=>[KillaCity.core.x,KillaCity.core.z]),a=await at();
   if(m){const b=await p.locator('#stick').boundingBox(),cdp=await c.newCDPSession(p),x=b.x+b.width/2,y=b.y+b.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<7;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*7}]});await p.waitForTimeout(5000);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await p.keyboard.down('KeyW');await p.waitForTimeout(5000);await p.keyboard.up('KeyW');}
   const b=await at(),moved=Math.hypot(b[0]-a[0],b[1]-a[1]);result.input[m?'touch':'keyboard']=+moved.toFixed(2);await p.screenshot({path:`${out}/hud-${m?'phone':'desktop'}.png`});assert.ok(moved>.3,'the runner must move');await c.close();}console.log(JSON.stringify(result.input));}
 if(parts.includes('play')){const tr={};for(const v of ['before','after']){const {c,p}=await open(v,false);
   tr[v]=await p.evaluate(async()=>{await __hold();__gl.off=true;__seed(4242);const K=KillaCity,rows=[];K.deploy(false);K.state.music=false;const key=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}));
    const moves=['KeyW','KeyA','KeyW','KeyD','KeyS','KeyA'];let last=null,down=0,most=0;
    for(let i=0;i<3000;i++){if(i%90===0){if(last)key(last,0);last=moves[i/90%6];key(last,1);}if(i%200===50){key('Space',1);}if(i%200===53)key('Space',0);if(i%600===300){key('KeyG',1);key('KeyG',0);}if(i%450===200)key('KeyR',1);if(i%500===400)key('KeyE',1);
     const b=K.combat.crew.filter(c=>!c.down).sort((a,b)=>Math.hypot(a.x-K.core.x,a.z-K.core.z)-Math.hypot(b.x-K.core.x,b.z-K.core.z))[0];if(b){const dx=b.x-K.core.x,dz=b.z-K.core.z;K.look(Math.atan2(-dx,-dz),Math.atan2(b.h*.6-K.core.y,Math.hypot(dx,dz)));}
     K.state.firing=!!b&&i%40<26;if(i%40===0)K.state.fireEdge=true;if(K.state.health<40)K.state.health=100;if(i===2200){K.state.kills=Math.max(8,K.state.kills);K.core.setPosition(0,-48);}
     __step(1000/30);down=Math.max(down,K.combat.crew.filter(c=>c.down).length);most=Math.max(most,K.combat.crew.length);
     if(i%10===9)rows.push(JSON.stringify([K.core.stateChainHash,K.core.x,K.core.y,K.core.z,K.yaw,K.state.phase,K.state.health,K.state.kills,K.state.wave,K.state.earned,K.state.zone,K.state.bossUp,K.state.reserve,K.combat.crew.map(c=>[c.type,c.x,c.z,c.hp,c.down]),K.combat.pickups.map(q=>[q.kind,q.x,q.z])]));}
    return {rows,kills:K.state.kills,wave:K.state.wave,most,down,boss:K.state.bossUp||K.state.bossDown,random:Math.random(),colliders:JSON.stringify(K.core.spatialIndex?.colliders?.length??null)};});await c.close();}
  const a=tr.before,b=tr.after,first=a.rows.findIndex((r,i)=>r!==b.rows[i]);result.play={frames:3000,samples:a.rows.length,firstDifference:first,kills:b.kills,wave:b.wave,mostBots:b.most,mostDown:b.down,boss:b.boss,sameRandomAfter:a.random===b.random,colliders:[a.colliders,b.colliders]};console.log(JSON.stringify(result.play));
  if(first>=0)console.log(a.rows[first].slice(0,900)+'\n'+b.rows[first].slice(0,900));assert.equal(first,-1);assert.ok(result.play.sameRandomAfter);assert.ok(b.kills>0&&b.most>0,'the script has to include a real fight');}
}finally{result.problems=problems;let old={};try{old=JSON.parse(await readFile(out+'/results.json','utf8'))}catch{}await writeFile(out+'/results.json',JSON.stringify({...old,...result},null,1));await browser.close();}
assert.deepEqual(problems,[]);console.log('killa city light: ok');process.exit(0);
