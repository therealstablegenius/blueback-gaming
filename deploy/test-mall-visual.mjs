// Paired actual-built game test. Baseline intercepts only the two changed assets.
// No remote service, real money, camera or production state is used.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {cpus} from 'node:os';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'),base=resolve(process.env.BASELINE_ASSET_DIR||'../mall-baseline'),out=resolve(process.env.EVIDENCE_DIR||'mall-evidence');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
await mkdir(out,{recursive:true});const server=createServer(async(req,res)=>{try{const name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+'/'))throw Error('path');const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profiles={desktop:[960,640,false,1,false],mobile:[390,844,true,2,true],compact:[320,568,true,1,true],landscape:[568,320,true,1,true],low:[960,640,false,1,true]};
const results=[];
try{
for(const profile of (process.env.PROFILES||'desktop,mobile,compact,landscape,low').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
 const [width,height,mobile,dpr,still]=profiles[profile];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr,reducedMotion:still?'reduce':'no-preference',serviceWorkers:'block'});
 await ctx.addInitScript(()=>{HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();window.__cameraRequests=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__cameraRequests++;return Promise.reject(Error('camera forbidden'));};});
 const p=await ctx.newPage(),errors=[],shader=[],failed=[],external=[];p.setDefaultTimeout(60000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shader.push(m.text());});p.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push(r.url());});
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);if(u.origin!==origin){external.push(u.href);return r.abort();}if(version==='before'&&['howard-mall.js','howard-mall.html'].includes(file))return r.fulfill({contentType:file.endsWith('.html')?'text/html':'text/javascript',body:await readFile(resolve(base,file),'utf8')});return r.continue();});
 const start=Date.now();await p.goto(origin+'/casino-floor/howard-mall.html'+(profile==='low'?'?quality=low':''),{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.HowardMall?.W?.renderer?.domElement?.width>0);
 const readyMs=Date.now()-start;
 await p.evaluate(()=>HowardMall.W.hold=true);await p.locator('#enter').click();await p.waitForSelector('#hud:not([hidden])');
 const layout=await p.evaluate(()=>{const h=document.querySelector('#hud').getBoundingClientRect(),t=document.querySelector('#tools').getBoundingClientRect();const inside=r=>r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;return {hud:inside(h),tools:inside(t),overlap:h.left<t.right&&h.right>t.left&&h.top<t.bottom&&h.bottom>t.top,buttons:[...document.querySelectorAll('#tools button,#tools a')].every(b=>b.getBoundingClientRect().height>=44)};});
 if(version==='after')assert(layout.hud&&layout.tools&&!layout.overlap&&layout.buttons,JSON.stringify(layout));
 const pose=async(x,z,yaw)=>{await p.evaluate(([x,z,yaw])=>{const {eye,W}=HowardMall;Object.assign(eye,{x,z,yaw,pitch:0});W.keys.clear();},[x,z,yaw]);await p.waitForFunction(([x,z,yaw])=>{const c=HowardMall.W.camera;return Math.abs(c.position.x-x)<.01&&Math.abs(c.position.z-z)<.01&&Math.abs(c.rotation.y-yaw)<.01;},[x,z,yaw]);};
 const capture=async(name)=>{const data=await p.evaluate(()=>{const {W,folk}=HowardMall,r=W.renderer,gl=r.getContext(),px=new Uint8Array(4),samples=[];const e=gl.getExtension('WEBGL_debug_renderer_info');for(let i=0;i<8;i++){const t=performance.now();r.render(W.scene,W.camera);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=3)samples.push(performance.now()-t);}let crowdDrawn=0;W.scene.traverse(m=>{if(m.isInstancedMesh&&m.geometry.getAttribute('aGait'))crowdDrawn+=m.count;});return {crowdDrawn,population:folk.length,samples,buffer:[r.domElement.width,r.domElement.height],renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',triangles:r.info.render.triangles,calls:r.info.render.calls,textures:r.info.memory.textures,geometries:r.info.memory.geometries,position:W.camera.position.toArray(),yaw:W.camera.rotation.y};});
  if(!process.env.TIMING_ONLY){await p.evaluate(()=>HowardMall.W.hold=false);await p.screenshot({path:out+'/'+version+'-'+profile+'-'+name+'.jpg',type:'jpeg',quality:89,timeout:90000});
  data.raf=await p.evaluate(()=>new Promise(resolve=>{let times=[],last,warm=0;function step(now){if(last!==undefined&&warm++>=3)times.push(now-last);last=now;times.length===8?resolve(times):requestAnimationFrame(step);}requestAnimationFrame(step);}));
  await p.evaluate(()=>HowardMall.W.hold=true);}
  return data;};
 await pose(0,2.5,0);const concourse=await capture('concourse');
 await pose(3,-4,-Math.PI/2);const storefront=await capture('storefront');
 await pose(12.1,-4,-Math.PI/2);const store=await capture('store');
 await pose(0,-403,Math.PI);const farEnd=await capture('far-end');
 const result={profile,version,readyMs,layout,concourse,storefront,store,farEnd};
 if(version==='after')assert(concourse.crowdDrawn<concourse.population&&store.crowdDrawn<store.population,JSON.stringify([concourse.crowdDrawn,store.crowdDrawn]));
 if(!process.env.TIMING_ONLY){
  // Input through the actual pad or keyboard, with real collision step.
  await pose(0,-16,0);const z=await p.evaluate(()=>HowardMall.eye.z);
  if(mobile){const f=await p.locator('[data-k=KeyW]').boundingBox(),cdp=await ctx.newCDPSession(p);assert(f&&f.width>=44&&f.height>=44);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:f.x+f.width/2,y:f.y+f.height/2,id:1}]});await p.waitForFunction(z=>HowardMall.eye.z<z-.8,z);await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});}
  else{await p.keyboard.down('KeyW');await p.waitForFunction(z=>HowardMall.eye.z<z-.8,z);await p.keyboard.up('KeyW');}
  await p.waitForFunction(()=>!HowardMall.W.keys.has('KeyW'));result.moved=z-await p.evaluate(()=>HowardMall.eye.z);
  // Fixture camera places us at a real counter, then exercise actual clerk and receipt UI.
  await pose(12.1,-4,-Math.PI/2);await p.waitForFunction(()=>HowardMall.g.near?.kind==='clerk');
  if(mobile)await p.locator('#use').tap();else await p.keyboard.press('KeyE');
  await p.getByRole('button',{name:'Take the receipt'}).click();await p.getByRole('button',{name:'Keep walking'}).click();await p.waitForFunction(()=>HowardMall.visit.stage===1);
  await p.locator('#slips').click();assert.match(await p.locator('#panel-t').innerText(),/1 of 9/);await p.locator('#panel-x').click();
  // Store palette fingerprint includes all 3600 original transforms and colors, even culled cells.
  const stock=()=>p.evaluate(()=>{const rows=[];HowardMall.W.scene.traverse(m=>{if(!m.isInstancedMesh||m.geometry.type!=='BoxGeometry'||!m.instanceColor)return;const a=m.instanceMatrix.array,c=m.instanceColor.array;for(let i=0;i<m.count;i++){const o=i*16,t=i*3; rows.push([a[o+12],a[o+13],a[o+14],a[o],a[o+5],a[o+10],c[t],c[t+1],c[t+2]].map(v=>v.toFixed(5)).join(','));}});rows.sort();let hash=2166136261;for(const row of rows)for(const c of row)hash=Math.imul(hash^c.charCodeAt(0),16777619);return {count:rows.length,hash:hash>>>0};});
  result.stock=[await stock()];assert.equal(result.stock[0].count,3600);
  for(let i=1;i<4;i++){await p.locator('#lift').click();await p.getByRole('button',{name:new RegExp('Level '+(i+1)+' ·')}).click();await p.waitForFunction(i=>HowardMall.g.level===i,i);assert.match(await p.locator('#where').innerText(),new RegExp('Level '+(i+1)));result.stock.push(await stock());assert.equal(result.stock.at(-1).count,3600);}
  await p.locator('#sound').click();assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
  result.receipt=await p.evaluate(()=>HowardMall.visit.stage);
  if(process.env.EXTENDED){
    for(let n=1;n<9;n++){
      const u=await p.evaluate(async()=>{const M=await import('./howard-mall-core.js'), {visit,units}=HowardMall;return units().find(u=>M.kindOf(u.n)&&!visit.has(M.kindOf(u.n).id));});
      assert(u);await pose(u.side*12.1,u.z,-u.side*Math.PI/2);await p.waitForFunction(n=>HowardMall.g.near?.kind==='clerk'&&HowardMall.g.near.unit.n===n,u.n);
      if(mobile)await p.locator('#use').tap();else await p.keyboard.press('KeyE');
      await p.getByRole('button',{name:'Take the receipt'}).click();await p.getByRole('button',{name:'Keep walking'}).click();await p.waitForFunction(n=>HowardMall.visit.stage===n+1,n);
    }
    assert(await p.evaluate(()=>HowardMall.visit.empty));await pose(12.1,-276,-Math.PI/2);
    await p.waitForFunction(()=>HowardMall.g.near?.kind==='last');
    if(mobile)await p.locator('#use').tap();else await p.keyboard.press('KeyE');
    await p.getByRole('button',{name:'Leave it on the counter'}).click();await p.waitForFunction(()=>HowardMall.visit.over==='leave');
    assert.match(await p.locator('#panel-t').innerText(),/leave the tag/);result.ending=true;
  }
  result.cameraRequests=await p.evaluate(()=>window.__cameraRequests);assert.equal(result.cameraRequests,0);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(failed,[]);assert.deepEqual(external,[]);
 results.push({...result,errors,shader,failed,external});console.log(JSON.stringify(results.at(-1)));await ctx.close();
 }finally{await browser.close();}
}
for(const a of results.filter(r=>r.version==='before'&&r.stock)){
 const b=results.find(r=>r.profile===a.profile&&r.version==='after');
 if(b)assert.deepEqual(b.stock,a.stock,'all four floor palette/transform fingerprints must match');
}
}finally{await writeFile(out+'/measurements.json',JSON.stringify({cpu:cpus()[0]?.model,browser:'Chromium '+(process.env.CHROMIUM_EXECUTABLE_PATH||'bundled'),method:'matched local built pages, 3 warmups and 5 synchronized renders + gl.finish +1px readback; fixed camera positions, Crowd moves during screenshot, short 8 callback intervals not FPS, no actual GPU',results},null,2));server.close();}
