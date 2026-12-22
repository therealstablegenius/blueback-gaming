/** Blueback Estates, your own body on foot: matched before/after pictures and clips, foot-sliding measurements, input, fallback and
 *  frame-time samples on local builds. Never touches the live site.
 *  BASELINE_DIR=<dist-casino of main>  PLAYWRIGHT_MODULE=<path>  CHROMIUM_EXECUTABLE_PATH=<path>  node deploy/test-character-motion-visual.mjs
 *  Pages are served with the production CSP and are not modified. ONLY=measure|shots|clip|input|fallback|tiers|auto|modes|frames runs some parts. */
import assert from 'node:assert/strict';
import {mkdir,writeFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=resolve(process.env.EVIDENCE_DIR||'docs/graphics-evidence/2026-12-22-character-motion');await mkdir(out,{recursive:true});
const only=process.env.ONLY?.split(','),want=p=>!only||only.includes(p),servers={},report={};
for(const [v,dir] of [['before',process.env.BASELINE_DIR],['after','dist-casino']]){assert.ok(dir,'BASELINE_DIR');const s=localServer(new MachineCore(openStore()),{assetsDir:resolve(dir)});await new Promise(r=>s.listen(0,'127.0.0.1',r));servers[v]={s,origin:'http://127.0.0.1:'+s.address().port};}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const DESK=[1280,720,false],PHONE=[390,844,true],NEW=/human-motion\.js|human_motion\.json/;
async function open(version,{size=DESK,query='',block=null,gpu=null,enter=true}={}){
 const [width,height,mobile]=size,{origin}=servers[version],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 const page=await ctx.newPage(),log={errors:[],shader:[],csp:[],missing:[],motion:[],kit:[],warnings:[],bytes:0};page.setDefaultTimeout(180000);
 page.on('pageerror',e=>log.errors.push(e.message));
 page.on('console',m=>{const t=m.text();if(/Content Security Policy/i.test(t))log.csp.push(t.slice(0,300));else if(/shader error|WebGLProgram|VALIDATE_STATUS|GL_INVALID|INVALID_/i.test(t))log.shader.push(t.slice(0,300));else if(/Body motion/i.test(t))log.warnings.push(t.slice(0,300));});
 page.on('response',r=>{const u=new URL(r.url());if(u.origin!==origin)return;const f=u.pathname.split('/').pop();if(r.status()>=400&&/\.(js|css|html|webp|glb|gz|json)$/.test(f)&&!block)log.missing.push(r.status()+' '+f);if(NEW.test(f)){log.motion.push(f);log.bytes+=Number(r.headers()['content-length']||0);}if(f==='i70-kit.js')log.kit.push(f);});
 await ctx.addInitScript(()=>{let n=1970;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);window.__bbTime='2026-12-21T18:00:00Z';document.addEventListener('securitypolicyviolation',e=>console.error('Content Security Policy '+e.violatedDirective+' '+e.blockedURI));});
 if(gpu)await ctx.addInitScript(gpu=>{for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){const get=C.prototype.getParameter;C.prototype.getParameter=function(p){return p===37446?gpu:get.call(this,p);};}for(const [k,v] of [['hardwareConcurrency',8],['deviceMemory',8]])Object.defineProperty(Navigator.prototype,k,{get:()=>v,configurable:true});},gpu); // a capable desktop as the page sees it
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.protocol==='blob:'||u.protocol==='data:')return r.continue();if(u.origin!==origin||u.pathname.startsWith('/api/'))return r.abort();if(block&&block.test(u.pathname))return r.fulfill({status:404,body:'missing'});return r.continue();});
 await page.goto(origin+'/casino-floor/estates.html?at=kc&offline&noimagery&flat'+query,{waitUntil:'load',timeout:180000});await page.waitForFunction(()=>window.Estates);
 if(enter){await page.evaluate(()=>{for(const b of document.querySelectorAll('button'))if(/claim the deed/i.test(b.textContent)){b.click();return;}});await page.waitForFunction(()=>Estates.st.mode==='estate');await page.evaluate(()=>document.querySelector('#es-story-go')?.click());}
 return {ctx,page,log};
}
const ready=(page,v)=>page.evaluate(()=>Estates.me.mesh.userData.humanReady).then(()=>v==='after'?page.waitForFunction(()=>Estates.gfx.state==='high'):null);
const clean=l=>{for(const k of ['errors','shader','csp','missing'])assert.deepEqual(l[k],[],k);};
// Stops the page's own clock (its frame loop keeps asking for frames but the game no longer advances), so both builds are stepped by the same amounts.
const freeze=page=>page.evaluate(()=>{const raf=window.requestAnimationFrame.bind(window);let held=null;window.requestAnimationFrame=f=>{held=f;return 0;};window.__draw=()=>new Promise(r=>raf(()=>raf(t=>{const f=held;held=null;const m=Estates.st.mode;Estates.st.mode='held';try{f?.(t);}finally{Estates.st.mode=m;}r();})));return new Promise(r=>raf(()=>raf(r)));});
const place=page=>page.evaluate(()=>{const {me,st}=Estates,spot=window.__spot||={x:me.x,z:me.z,yaw:me.yaw};Object.assign(me,{x:spot.x,z:spot.z,yaw:spot.yaw,camYaw:spot.yaw,camPitch:.05,speed:0});Estates.keys.clear();me.mesh.userData.rig.phase=0;Estates.simulateGround(2);return {...spot,estate:st.estate};});

/* Same scripts, same sampler for both builds. Every 1/30 s the lower of heel and ball (the ends of the sole) is found; if it is within
 * 3 cm of the ground the foot counts as down and the sideways and forward travel of that same point since the last step is sliding. */
const measure=(page,script)=>page.evaluate(script=>{
 const {me}=Estates,rig=me.mesh.userData.rig,V=me.mesh.position.constructor,rows=[],prev=[null,null],path=[],DT=1/30;let slid=0,down=0,still=0,seen=0,travel=0,worst=0,deepest=0,lx=me.x,lz=me.z,both=0,n=0;
 const sole=l=>[-.08,.185].map(z=>l.ankle.localToWorld(new V(0,-.0969,z)));
 for(const [secs,keys,turn=0] of script){Estates.keys.clear();for(const k of keys)Estates.keys.add(k);
  for(let i=0;i<Math.round(secs*30);i++){me.camYaw+=turn*DT;Estates.simulateGround(DT*.9);me.mesh.updateMatrixWorld(true);travel+=Math.hypot(me.x-lx,me.z-lz);lx=me.x;lz=me.z;path.push([+me.x.toFixed(4),+me.z.toFixed(4)]);n++;let air=0;
   rig.legs.forEach((l,j)=>{const p=sole(l),h=p.map(q=>q.y-Estates.ground(q.x,q.z)),k=h[0]<h[1]?0:1,q=prev[j];deepest=Math.min(deepest,h[k]);if(h[k]<.03){down++;if(q){const d=Math.hypot(p[k].x-q[k].x,p[k].z-q[k].z);slid+=d;seen++;if(d/DT<.1)still++;worst=Math.max(worst,d/DT);}}else air++;prev[j]=p;});if(air===2)both++;}}
 Estates.keys.clear();return {travel_m:+travel.toFixed(2),slid_m:+slid.toFixed(3),slide_cm_per_m:+(slid/Math.max(travel,.01)*100).toFixed(1),slide_speed_while_down:+(slid/(down*DT)).toFixed(3),share_of_contact_standing_still:+(still/Math.max(1,seen)).toFixed(2),worst_m_s:+worst.toFixed(2),deepest_cm:+(deepest*100).toFixed(1),frames_both_feet_up:+(both/n).toFixed(2),path};
},script);
const W=['KeyW'],R=['KeyW','ShiftLeft'];
const SCRIPTS={walk:[[1,W],[6,W]],run:[[1,R],[2.8,R]],'stand still':[[6,[]]],'start and stop':[[1.2,W],[1.2,[]],[1.2,W],[1.2,[]],[1,R],[1.5,[]]],'turning walk':[[1,W],[4,W,.9]],'turning run':[[1,R],[4,R,.9]],'about turn':[[1.5,W],[1.5,['KeyS']],[1.5,W]],'side steps':[[1,['KeyA']],[1,['KeyD']],[1,['KeyA']],[1,[]]]};
try{
 if(want('measure')){
  const res={};for(const v of ['before','after']){const {ctx,page,log}=await open(v,{query:'&quality=high'});await ready(page,v);await freeze(page);for(const [k,s] of Object.entries(SCRIPTS)){await place(page);(res[k]??={})[v]=await measure(page,s);}clean(log);await ctx.close();}
  for(const r of Object.values(res)){assert.deepEqual(r.after.path,r.before.path,'the body itself moves identically');r.same_path=true;delete r.after.path;delete r.before.path;}
  report.sliding=res;console.log(JSON.stringify(res,null,1));
 }
 // Side camera at a fixed distance; both builds are stepped to the same instants.
 const film=async(v,dir,{seq,every=1,side=1,dist=3.2,h=1.15,clip})=>{const {ctx,page,log}=await open(v,{query:'&quality=high'});await ready(page,v);await page.evaluate(()=>{for(const e of document.body.querySelectorAll('*'))e.style.setProperty('visibility',e.tagName==='CANVAS'&&e.width>=1000?'visible':'hidden','important');});await freeze(page);await place(page);await page.evaluate(async()=>{const {Camera}=await import('/casino-floor/three.module.js'),f=Camera.prototype.updateMatrixWorld;Camera.prototype.updateMatrixWorld=function(x){if(window.__view&&this.isPerspectiveCamera){const v=window.__view;this.position.set(v[0],v[1],v[2]);this.lookAt(v[3],v[4],v[5]);}return f.call(this,x);};});let i=0,n=0;const files=[];
  for(const [secs,keys,turn=0] of seq)for(let k=0;k<Math.round(secs*30);k++,n++){await page.evaluate(({keys,turn})=>{Estates.keys.clear();for(const x of keys)Estates.keys.add(x);Estates.me.camYaw+=turn/30;Estates.simulateGround(1/30*.9);},{keys,turn});if(n%every)continue;
   if(side!==null)await page.evaluate(({side,dist,h})=>{const {me}=Estates,a=window.__spot.yaw+side*(Math.PI/2+.35),y=Estates.ground(me.x,me.z);window.__view=[me.x+Math.sin(a)*dist,y+h,me.z+Math.cos(a)*dist,me.x,y+.92,me.z];},{side,dist,h});
   await page.evaluate(()=>__draw());const f=`${dir}/${v}-${String(i++).padStart(3,'0')}.jpg`;await page.screenshot({path:f,type:'jpeg',quality:90,clip});files.push(f);}
  clean(log);await ctx.close();return files;};
 if(want('shots')||want('clip')){
  const tmp='/tmp/motion-frames';await rm(tmp,{recursive:true,force:true});await mkdir(tmp,{recursive:true});
  const jobs={walk:{seq:[[1.5,W],[1.2,W]],from:15,every:3},run:{seq:[[1.5,R],[.7,R]],from:23,every:2},'start-stop':{seq:[[.8,W],[1.2,[]]],from:0,every:4},turn:{seq:[[1.2,W],[1,['KeyA']]],from:9,every:4},stand:{seq:[[.6,W],[10.8,[]]],from:1,every:27,side:.35}};
  if(want('shots'))for(const [k,j] of Object.entries(jobs)){if(process.env.JOB&&process.env.JOB!==k)continue;const clip={x:430,y:100,width:420,height:610};for(const v of ['before','after']){const f=(await film(v,tmp,{...j,clip})).slice(j.from,j.from+12);execFileSync('ffmpeg',['-v','error','-y',...f.flatMap(x=>['-i',x]),'-filter_complex',`${f.map((_,i)=>`[${i}]scale=210:-1[a${i}]`).join(';')};${f.map((_,i)=>`[a${i}]`).join('')}hstack=inputs=${f.length}`,'-q:v','3',`${out}/strip-${k}-${v}.jpg`]);}}
  if(want('clip')){const seq=[[.6,[]],[2.4,W],[1.1,[]],[2,R],[1.2,[]],[1.2,['KeyA']],[1,[]]];for(const [name,o] of Object.entries({side:{},game:{side:null}})){for(const v of ['before','after'])await film(v,tmp,{seq,...o,clip:{x:320,y:0,width:640,height:720}});execFileSync('ffmpeg',['-v','error','-y','-framerate','30','-i',`${tmp}/before-%03d.jpg`,'-framerate','30','-i',`${tmp}/after-%03d.jpg`,'-filter_complex','[0][1]hstack,scale=1280:-2','-c:v','libx264','-pix_fmt','yuv420p','-crf','25','-movflags','+faststart',`${out}/before-after-${name}.mp4`]);}}
 }
 if(want('input')){
  const state=p=>p.evaluate(()=>{const {me}=Estates;return {x:me.x,z:me.z,speed:me.speed,yaw:me.yaw,motion:!!Estates.motion?.live,walking:!!Estates.motion?.going};}),far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  { const {ctx,page,log}=await open('after',{query:'&quality=high'});await ready(page,'after');const a=await state(page);await page.keyboard.down('KeyW');await page.waitForFunction(()=>Estates.motion.going&&Estates.me.speed>2.2);await page.waitForFunction(a=>Math.hypot(Estates.me.x-a.x,Estates.me.z-a.z)>2,a);const b=await state(page);
    await page.keyboard.down('ShiftLeft');await page.waitForFunction(()=>Estates.me.speed>5.2);const c=await state(page);await page.keyboard.up('ShiftLeft');await page.keyboard.up('KeyW');await page.waitForFunction(()=>Estates.me.speed<.05&&!Estates.motion.going);const yaw=(await state(page)).yaw;await page.keyboard.down('KeyD');await page.waitForFunction(y=>Math.abs(Estates.me.yaw-y)>1,yaw);await page.keyboard.up('KeyD');await page.waitForFunction(()=>Estates.motion.legs.every(l=>l.on)&&Estates.me.speed<.01);
    assert.ok(far(a,b)>1.5);(report.input??={}).keyboard={start:a,walk:b,run:c,end:await state(page)};clean(log);await ctx.close(); }
  { const {ctx,page,log}=await open('after',{size:PHONE,query:'&quality=high'});await page.waitForTimeout(4000);const a=await state(page),cdp=await ctx.newCDPSession(page),t=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    await t('touchStart',90,520);await t('touchMove',90,450);await page.waitForFunction(a=>Math.hypot(Estates.me.x-a.x,Estates.me.z-a.z)>1.5,a);const b=await state(page);await t('touchEnd');await page.waitForFunction(()=>Estates.me.speed<.05);
    assert.equal(b.motion,false);assert.deepEqual(log.motion,[]);assert.deepEqual(log.kit,[]);report.input.touch={start:a,walk:b,tier:await page.evaluate(()=>Estates.gfx.tier),newFiles:0};await page.screenshot({path:`${out}/phone-after.jpg`,type:'jpeg',quality:86});clean(log);await ctx.close(); }
 }
 if(want('fallback')){
  for(const f of ['human_motion.json','human-motion.js','i70-kit.js','human_marcus.glb.gz']){const {ctx,page,log}=await open('after',{query:'&quality=high',block:new RegExp('/'+f.replaceAll('.','\\.')+'$')});
   if(f==='human_marcus.glb.gz'){await page.waitForTimeout(6000);assert.equal(await page.evaluate(()=>Estates.motion),null);}else{await page.waitForFunction(()=>Estates.gfx.state==='failed');assert.equal(log.warnings.length,1);}
   const x=await page.evaluate(()=>[Estates.me.x,Estates.me.z]);await page.keyboard.down('KeyW');await page.waitForFunction(([x,z])=>Math.hypot(Estates.me.x-x,Estates.me.z-z)>1.5,x);await page.keyboard.up('KeyW');for(const k of ['errors','shader','csp'])assert.deepEqual(log[k],[]);(report.fallback??={})[f]=await page.evaluate(()=>({...Estates.gfx}));await ctx.close();}
  const {ctx,page,log}=await open('after',{query:'&quality=high'});await ready(page,'after');await page.evaluate(()=>{Estates.simulateGround(1);Estates.motion.update=()=>{throw new Error('forced');};});await page.waitForFunction(()=>Estates.gfx.state==='failed'&&Estates.motion===null);clean(log);report.fallback['stops mid-game']='original motion restored';await ctx.close();
 }
 if(want('modes')){ // riding, driving and aiming keep exactly the poses they have on main, also straight after walking
  const poses={};for(const v of ['before','after']){const {ctx,page,log}=await open(v,{query:'&quality=high'});await ready(page,v);await freeze(page);await place(page);
   poses[v]=await page.evaluate(()=>{const E=Estates,{me,st}=E,b=E.estates?.[st.estate],o={},take=n=>{me.mesh.updateMatrixWorld(true);const r=me.mesh.userData.rig;o[n]=[r.hips,r.spine,r.chestJ,r.head,...r.arms.flatMap(a=>[a.sh,a.elbow]),...r.legs.flatMap(l=>[l.hip,l.knee,l.ankle])].flatMap(j=>[...j.quaternion.toArray(),...j.position.toArray()]).concat(r.neck.quaternion.toArray()).map(x=>+x.toFixed(3));};
    const walk=()=>{E.keys.add('KeyW');E.simulateGround(1.23);E.keys.clear();},same=()=>{me.mesh.userData.rig.phase=0;for(const k of ['breath','glance'])if(typeof me.mesh.userData.rig[k]==='number')me.mesh.userData.rig[k]=0;};
    walk();same();E.fight.active=true;for(let i=0;i<12;i++)E.simulateGround(.03);take('raid stance');E.fight.active=false;E.simulateGround(.5);o.liveAfterRaid=E.motion?E.motion.live:null; // before the ride: on main, getting off a horse leaves the shoulders slightly twisted
    const h=b.horses.find(x=>x.userData.breed&&!x.userData.away);walk();same();E.mount(h,b);E.simulateGround(.5);take('on horseback');E.dismount();E.simulateGround(.5);o.liveAgain=E.motion?E.motion.live:null;
    walk();same();E.startTractor();E.simulateGround(.3);E.endTractor();E.simulateGround(.3);
    return o;});
   clean(log);await ctx.close();}
  assert.equal(poses.after.liveAgain,true);assert.equal(poses.after.liveAfterRaid,true);report.modes={};for(const k of ['on horseback','raid stance']){const d=Math.max(...poses.after[k].map((x,i)=>Math.abs(x-poses.before[k][i])));report.modes[k]={largestJointDifferenceFromMain:d};assert.ok(d<.005,k+' '+d);}
 }
 if(want('tiers'))for(const [k,o] of Object.entries({'software GPU, automatic':{},'quality=low':{query:'&quality=low'},'phone, quality=high':{size:PHONE,query:'&quality=high'},'skinned bodies off':{query:'&quality=high&kit-off=humans'}})){const {ctx,page,log}=await open('after',o);await page.waitForTimeout(6000);const r=await page.evaluate(()=>({...Estates.gfx,on:!!Estates.motion}));assert.equal(r.on,false);assert.deepEqual(log.motion,[]);clean(log);(report.tiers??={})[k]={...r,files:log.kit};await ctx.close();}
 if(want('auto')){ // picked automatically on a "capable" desktop that is really a software renderer, so far too slow: it hands back the original motion and remembers
  const GPU='ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)',{ctx,page,log}=await open('after',{gpu:GPU});await ready(page,'after');const t=Date.now();await page.waitForFunction(()=>Estates.gfx.state==='too slow');const seconds=(Date.now()-t)/1000,saved=await page.evaluate(()=>sessionStorage.getItem('bb-estates-motion'));assert.equal(saved,'low');
  const n=log.motion.length;await page.keyboard.down('KeyW');await page.waitForFunction(()=>Estates.me.speed>2);await page.keyboard.up('KeyW');await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.Estates);await page.waitForTimeout(5000);assert.equal(log.motion.length,n,'nothing downloaded again');assert.equal(await page.evaluate(()=>Estates.motion),null);clean(log);report.auto={secondsToDrop:+seconds.toFixed(1),saved,afterReload:'original, no motion files'};await ctx.close();
 }
 if(want('frames')){ // software renderer on this machine: says nothing about a real graphics card. The second number is script time alone.
  for(let round=0;round<2;round++)for(const v of ['before','after']){const {ctx,page,log}=await open(v,{query:'&quality=high'});await ready(page,v);await page.keyboard.down('KeyW');const r=await page.evaluate(()=>new Promise(done=>{const a=[];let l=0;const f=n=>{if(l)a.push(n-l);l=n;a.length<40?requestAnimationFrame(f):done(a.sort((x,y)=>x-y));};requestAnimationFrame(f);}));await page.keyboard.up('KeyW');
   await freeze(page);await place(page);const script=await page.evaluate(()=>{Estates.keys.add('KeyW');Estates.simulateGround(2);const t=performance.now();for(let i=0;i<4;i++){Estates.me.camYaw+=Math.PI;Estates.simulateGround(5);}const ms=(performance.now()-t)/600;Estates.keys.clear();return ms;});
   ((report.frames??={})[v]??=[]).push({software_render_median_ms:+r[r.length>>1].toFixed(1),p95_ms:+r[Math.floor(r.length*.95)].toFixed(1),game_step_ms:+script.toFixed(3)});if(v==='after')report.download={files:log.motion,uncompressedBytes:log.bytes};clean(log);await ctx.close();}
 }
}finally{
 if(Object.keys(report).length){let old={};try{old=JSON.parse(await (await import('node:fs/promises')).readFile(out+'/report.json','utf8'));}catch{}await writeFile(out+'/report.json',JSON.stringify({...old,...report},null,1)+'\n');}
 await browser.close();for(const {s} of Object.values(servers))s.close();
}
