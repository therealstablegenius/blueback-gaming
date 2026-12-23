// Repeated, alternating-order matched field-only software render probes.
// Running separate isolated pages avoids shared WebGL state and shader-cache carryover.
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'),base=resolve(process.env.BASELINE_ASSET_DIR||'../salt-field-baseline'),out=resolve(process.env.EVIDENCE_DIR||'noir-timing');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+'/'))throw Error('path');const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const results=[];
try{
for(const profile of (process.env.PROFILES||'desktop,mobile,low').split(','))for(const version of (process.env.ORDER||'before,after,after,before').split(',')){
 const mobile=['mobile','compact','landscape'].includes(profile),viewport=({mobile:{width:390,height:844},compact:{width:320,height:568},landscape:{width:568,height:320}})[profile]||{width:960,height:640};
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:profile==='mobile'?2:1,reducedMotion:profile!=='desktop'?'reduce':'no-preference',serviceWorkers:'block'});
 await ctx.addInitScript(()=>{HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>Promise.reject(Error('camera forbidden'));});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);if(u.origin!==origin)return r.abort();if(version==='before'&&['black-salt.js','black-salt.css'].includes(file))return r.fulfill({contentType:file.endsWith('.css')?'text/css':'text/javascript',body:await readFile(resolve(base,file),'utf8')});return r.continue();});
 await p.goto(origin+'/casino-floor/black-salt.html'+(profile==='low'?'?quality=low':''),{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.Salt?.W?.renderer);
 await p.evaluate(()=>{Salt.W.hold=true;window.__nativeRAF=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>setTimeout(()=>window.__nativeRAF(cb),200)});
 const openingStart=Date.now();await p.locator('#enter').click();await p.waitForSelector('#talk:not([hidden])');const openingMs=Date.now()-openingStart;
 const open=await p.evaluate(()=>{window.requestAnimationFrame=window.__nativeRAF;return !document.querySelector('#veil').classList.contains('on')});assert(open);
 await p.waitForFunction(()=>Math.abs(Salt.W.camera.position.x-6.5)<0.001&&Math.abs(Salt.W.camera.position.z-8.5)<0.001);
 const probe=await p.evaluate(()=>{const {W,g}=Salt,r=W.renderer,gl=r.getContext(),px=new Uint8Array(4),samples=[];const crops=[];W.scene.traverse(o=>{if(o.isInstancedMesh&&(o.count===2600||o.count===910))crops.push(o)});if(crops.length!==1)throw Error("field batch missing");const crop=crops[0],values=new Uint32Array(crop.instanceMatrix.array.buffer);let hash=2166136261;for(const v of values)hash=Math.imul(hash^v,16777619);W.hold=true;g.mode.update=()=>{};for(let i=0;i<17;i++){const t=performance.now();r.render(W.scene,W.camera);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=5)samples.push(performance.now()-t);}return {samples,cropCount:crop.count,cropTriangles:(crop.geometry.index?.count||crop.geometry.attributes.position.count)/3,transformHash:hash>>>0,buffer:[r.domElement.width,r.domElement.height],triangles:r.info.render.triangles,calls:r.info.render.calls,position:W.camera.position.toArray()};});
 assert.deepEqual(errors,[]);assert.equal(probe.cropCount,profile==="desktop"?2600:910);assert.equal(probe.cropTriangles,version==="before"?24:15);const match=results.find(x=>x.profile===profile);if(match)assert.equal(probe.transformHash,match.transformHash);if(!results.some(x=>x.profile===profile&&x.version===version)){await p.evaluate(()=>Salt.W.hold=false);await p.screenshot({path:out+'/'+version+'-'+profile+'-field.jpg',type:'jpeg',quality:88,timeout:90000});}
 results.push({profile,version,openingMs,...probe});console.log(JSON.stringify(results.at(-1)));await ctx.close();
 }finally{await browser.close();}
}
}finally{await writeFile(out+'/field-repeated.json',JSON.stringify({method:'five warmups, twelve synchronized render + finish + 1px readback samples, two independent contexts per version in ABBA order (ORDER allows BAAB repeats); virtual software renderer only; opening measured with intentionally 200ms-throttled RAF callbacks before probe',results},null,2));server.close();}
