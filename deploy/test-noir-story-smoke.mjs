// Actual isolated built pages: other trilogy openings and Badly Broken's first chapter.
// Run after npm run build:casino. No production state, external network or camera access.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'), out=resolve(process.env.EVIDENCE_DIR||'noir-story-evidence');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{try{const name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+'/'))throw Error('path');const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const results=[];
try{
for(const [profile,viewport,mobile] of [['desktop',{width:960,height:640},false],['portrait',{width:390,height:844},true]]){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 for(const [name,path,game,goal] of [['salt2','black-salt.html?part=2','Salt','The field'],['salt3','black-salt.html?part=3','Salt','The loop mile'],['badly1','badly-broken.html','Badly','Keep the batch alive']]){
  const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
  try{
  await ctx.addInitScript(()=>{window.__cameraRequests=0;HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__cameraRequests++;return Promise.reject(Error('camera denied by test'));};});
  const page=await ctx.newPage(),errors=[],failed=[],external=[],shader=[];
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shader.push(m.text());});page.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push(r.url());});
  await page.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  await page.goto(origin+'/casino-floor/'+path,{waitUntil:'domcontentloaded'});await page.waitForFunction(g=>window[g]?.W?.renderer,game);
  const preview=await page.evaluate(g=>{const {W}=window[g];W.renderer.render(W.scene,W.camera);let n=0;W.scene.traverse(o=>{if(o.isInstancedMesh)n++;});return {batches:n,calls:W.renderer.info.render.calls};},game);
  assert(preview.batches>2&&preview.calls>0);
  await page.evaluate(g=>window[g].W.hold=true,game);await page.locator('#enter').click();await page.waitForSelector('#talk:not([hidden])');
  const line=await page.locator('#line').innerText();assert(line.trim().length>5);assert((await page.locator('#hud').innerText()).includes(goal));
  await page.evaluate(g=>{const {W}=window[g];W.renderer.render(W.scene,W.camera);W.hold=false;},game);
  await page.screenshot({path:out+'/'+profile+'-'+name+'.jpg',type:'jpeg',quality:85,timeout:90000});
  await page.locator('#picks button').first().click();
  const camera=await page.evaluate(()=>window.__cameraRequests);assert.equal(camera,0);
  assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(failed,[]);assert.deepEqual(external,[]);
  const data={profile,name,goal,line,preview,camera,errors,shader,failed,external};results.push(data);console.log(JSON.stringify(data));
  }finally{await ctx.close();}
 }
 }finally{await browser.close();}
}
}finally{await writeFile(out+'/story-smoke.json',JSON.stringify({method:'actual local built page preview and first dialogue; pointer lock stub, no camera, no production',results},null,2));server.close();}
