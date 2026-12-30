/** Paired local asset and existing Fleet page. Set CHROMIUM_PATH if needed.
 * node deploy/fleet-cradle-pair.mjs BEFORE_FLOOR AFTER_FLOOR OUTPUT_DIR
 * The directories must contain the original fleet page and pinned three.module.js.
 */
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const req=createRequire(import.meta.url),{chromium}=req('playwright');
const dirs={before:resolve(process.argv[2]),after:resolve(process.argv[3])};
const out=resolve(process.argv[4]);await mkdir(out,{recursive:true});
const fixture=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#172937;overflow:hidden}</style><script type="module">
import * as T from './three.module.js';
import {createFleetLinerGeometry} from './fleet-ocean.js';
const compact=location.search.includes('low'),r=new T.WebGLRenderer({antialias:!compact});
r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);r.setClearColor(0x172937);
r.toneMapping=T.ACESFilmicToneMapping;document.body.append(r.domElement);
const s=new T.Scene(),c=new T.OrthographicCamera(-5.8,5.8,5.8*innerHeight/innerWidth,-5.8*innerHeight/innerWidth,.1,100);
c.position.set(-4,7.8,20);c.lookAt(-4,4.5,0);
s.add(new T.HemisphereLight(0xffe3c0,0x29515e,1.4));
const sun=new T.DirectionalLight(0xffd4a9,1.7);sun.position.set(3,10,15);s.add(sun);
const g=createFleetLinerGeometry(T),m=compact?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.66});
s.add(new T.Mesh(g,m));r.render(s,c);
const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
window.asset={camera:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),calls:r.info.render.calls,triangles:r.info.render.triangles,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};
</script>`;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{
 const [kind,...rest]=new URL(req.url,'http://localhost').pathname.split('/').filter(Boolean);
 if(!dirs[kind]||rest.some(v=>v==='..')){res.writeHead(404).end();return;}
 if(rest.join('/')==='fixture.html'){res.writeHead(200,{'Content-Type':'text/html'}).end(fixture);return;}
 if(rest.join('/')==='favicon.ico'){res.writeHead(204).end();return;}
 try{res.writeHead(200,{'Content-Type':types[extname(rest.at(-1))]||'application/octet-stream'}).end(await readFile(resolve(dirs[kind],...rest)));}
 catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const results=[];let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const touch of [false,true])for(const kind of ['before','after']){
  const record={kind,touch,errors:[],http:[],external:[]};results.push(record);
  const ctx=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await ctx.newPage();
  try{
   await page.route('**/*',route=>{if(!route.request().url().startsWith(base+'/')){record.external.push(route.request().url());return route.abort();}return route.continue();});
   page.on('pageerror',e=>record.errors.push(e.message));page.on('response',r=>{if(r.status()>=400)record.http.push(r.url()+': '+r.status());});
   await page.addInitScript(()=>{localStorage.setItem('gulf-fleet-sound','off');let s=493;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;}});
   const query=touch?'?quality=low':'?quality=high';
   await page.goto(base+'/'+kind+'/fixture.html'+query);await page.waitForFunction(()=>window.asset);
   record.fixture=await page.evaluate(()=>window.asset);
   await page.locator('canvas').screenshot({path:resolve(out,kind+'-'+(touch?'touch':'desktop')+'-asset.png')});
   await page.goto(base+'/'+kind+'/fleet.html'+query);await page.waitForFunction(()=>window.Fleet?.phase==='setup');
   await page.waitForFunction(()=>{const c=document.querySelector('#view');return c.width>200&&!!c.getContext('webgl2');});
   record.webgl=await page.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2');const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown';});
   await page.screenshot({path:resolve(out,kind+'-'+(touch?'touch':'desktop')+'-game.png')});
   const act=async(l)=>touch?l.tap():(await l.focus(),await l.press('Enter'));
   const state=()=>page.evaluate(()=>({phase:Fleet.phase,ships:Fleet.boards.map(b=>b.ships.map(s=>s.cells)),shots:Fleet.boards.map(b=>[...b.shots]),msg:document.querySelector('#msg').textContent}));
   record.initial=await state();assert.equal(record.initial.ships[0].flat().length,17);
   await act(page.locator('#shuffle'));record.shuffled=await state();
   await act(page.locator('#sail'));await page.waitForFunction(()=>Fleet.phase==='play');
   assert.equal(await page.locator('#foe button:not([disabled])').count(),100);
   await act(page.locator('#foe button').nth(10));await page.waitForFunction(()=>Fleet.phase==='play');
   record.solo=await state();assert.equal(record.solo.shots[0].length,1);assert.equal(record.solo.shots[1].length,1);
   await act(page.locator('#two'));await act(page.locator('#sail'));await act(page.locator('#ready'));await act(page.locator('#sail'));await act(page.locator('#ready'));await page.waitForFunction(()=>Fleet.phase==='play');
   await act(page.locator('#foe button').nth(42));await page.locator('#ready').waitFor({state:'visible'});await act(page.locator('#ready'));await page.waitForFunction(()=>Fleet.phase==='play');
   record.two=await state();assert.equal(record.two.shots.flat().length,1);
   const context=await page.evaluate(()=>new Promise(resolve=>{
    const canvas=document.querySelector('#view'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');
    if(!ext)return resolve('extension-unavailable');
    const id=setTimeout(()=>resolve('restore-timeout'),5000);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>ext.restoreContext(),200);},{once:true});
    canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(id);resolve('restored');},{once:true});ext.loseContext();
   }));record.context=context;assert.equal(context,'restored');
   await page.waitForFunction(()=>!document.querySelector('#view').getContext('webgl2').isContextLost());
   assert.deepEqual(await state(),record.two);
   assert.deepEqual(record.errors,[]);assert.deepEqual(record.http,[]);assert.deepEqual(record.external,[]);record.pass=true;
  }catch(e){record.pass=false;record.failure=String(e.stack||e);}
  finally{await ctx.close();}
 }
 for(const touch of [false,true]){
  const b=results.find(x=>x.touch===touch&&x.kind==='before'),a=results.find(x=>x.touch===touch&&x.kind==='after');
  if(b.pass&&a.pass){
   assert.deepEqual(b.fixture.camera,a.fixture.camera);assert.deepEqual(b.fixture.projection,a.fixture.projection);
   assert.equal(a.fixture.calls,b.fixture.calls);assert.equal(a.fixture.triangles-b.fixture.triangles,192);
   for(const k of ['initial','shuffled','solo','two'])assert.deepEqual(a[k],b[k],k);
  }
 }
}finally{await browser?.close();server.close();await writeFile(resolve(out,'browser.json'),JSON.stringify({chromium:browser?.version(),cases:results},null,2));}
if(results.length!==4||results.some(x=>!x.pass))process.exitCode=1;
