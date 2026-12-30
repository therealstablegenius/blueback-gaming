import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync,readdirSync} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_ENTRY));
const [base,candidate,output]=process.argv.slice(2).map(x=>resolve(x));
const three=resolve(process.env.THREE_BUILD);
assert(base && candidate && output);
mkdirSync(output,{recursive:true});
const files=['paseo-mansion.js','paseo-core.js','aero-models.js','truth-ave-humans.js','kc-sky.js','kc-ground.js','i70-snow.js','paseo.css'];
assert(readFileSync(join(base,'dealer-howard.jpg')).equals(readFileSync(join(candidate,'dealer-howard.jpg'))),'portrait byte equality');
const html=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="paseo.css"><style>body {margin:0;overflow:hidden} canvas {display:block;touch-action:none}</style></head><body><script type="module" src="probe.mjs"></script></body></html>`;
const script=`
import * as THREE from './three.module.js';
import {createMansion} from './paseo-mansion.js';
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.shadowMap.enabled=true;
document.body.append(renderer.domElement);
const keys=new Set();addEventListener('keydown',e=>keys.add(e.code));addEventListener('keyup',e=>keys.delete(e.code));
const save={paseo:{babies:0}},captions=[];
const game=createMansion({renderer,keys,loadSave:()=>save,patchSave:fn=>{fn(save);return save;},paseoOf:s=>s.paseo,caption:(...args)=>captions.push(args.slice(0,2)),onWin:()=>{}});
window.qaResetRandom();
const realRender=renderer.render.bind(renderer);let render=true;
renderer.render=(...args)=>{if(render)realRender(...args);};
const step=(n,dt=.1)=>{render=false;for(let i=0;i<n;i++)game.update(dt);render=true;game.update(0);};
const state=()=>({phase:game.state.phase,you:game.state.you,him:game.state.him,poss:game.state.poss,charging:game.state.charging,shot:!!game.state.shot,meter:game.state.meter,me:game.P.me.toArray(),hw:game.P.hw.toArray(),captions:captions.length,babies:save.paseo.babies});
const bounds=m=>{const b=new THREE.Box3().setFromObject(m,true);return {min:b.min.toArray(),max:b.max.toArray()};};
const summary=()=>{
 let rim,board;game.scene.traverse(o=>{if(o.geometry?.type==='TorusGeometry'&&o.geometry.parameters.radius===.23)rim=o;if(o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.width===1.8&&o.geometry.parameters.height===1.05)board=o;});
 if(!rim||!board)throw Error('original hoop and backboard not found');
 const mount=game.scene.getObjectByName('paseo-rim-mount');
 game.scene.updateMatrixWorld(true);
 const rb=bounds(rim),bb=bounds(board),mb=mount?bounds(mount):null;
 const witnesses=[];
 if(mount){
   for(let i=0;i<=24;i++){const x=mb.min[0]+(mb.max[0]-mb.min[0])*i/24;
     const z=mb.max[2], radial=Math.hypot(x-rim.getWorldPosition(new THREE.Vector3()).x,z-rim.getWorldPosition(new THREE.Vector3()).z);
     witnesses.push(Math.abs(radial-.23)<.02);
   }
 }
 return {board:bb,rim:rb,mount:mb,gap:rb.min[2]-bb.max[2],contacts:witnesses.filter(Boolean).length,shareMaterial:!!mount&&mount.material===rim.material,renderer:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles},state:state()};
};
const fixture=()=>{const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.05,40);camera.position.set(-28.65,3.62,1.30);camera.lookAt(-31,3.2,-1.02);realRender(game.scene,camera);return {metrics:summary(),camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray()};};
window.qa={fixture,step,state,summary,dispose:()=>game.dispose()};
window.qaReady=true;
`;
for(const [name,source] of [['before',base],['after',candidate]]){
 const dir=join(output,name,'site');mkdirSync(dir,{recursive:true});
 for(const file of files)cpSync(join(source,file),join(dir,file));
 for(const n of readdirSync(three).filter(n=>/^three(?:\.core|\.module)\.js$/.test(n)))cpSync(join(three,n),join(dir,n));
 assert(existsSync(join(dir,'three.module.js')));
 writeFileSync(join(dir,'index.html'),html);writeFileSync(join(dir,'probe.mjs'),script);
}
const payload={weather:{ok:true,kind:'clear',code:0,tempF:65,wind:0,cloud:0,rise:7.4,set:17.1,source:'synthetic QA fixture'}};
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/media/dealer-howard.jpg'){res.setHeader('content-type','image/jpeg');return res.end(readFileSync(join(base,'dealer-howard.jpg')));}
 if(path==='/api/kc-today'){res.setHeader('content-type','application/json');return res.end(JSON.stringify(payload));}
 if(path==='/favicon.ico'){res.writeHead(204);return res.end();}
 try{const [,variant,...segments]=path.split('/');assert(['before','after'].includes(variant));assert(segments.every(s=>s&&!s.includes('..')));
 const file=join(output,variant,'site',...segments);res.setHeader('content-type',mime[extname(file)]??'application/octet-stream');res.end(readFileSync(file));}catch{res.writeHead(404);res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
const cases=[];
try{
 for(const mode of ['desktop','touch'])for(const variant of ['before','after']){
  const touch=mode==='touch';
  const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:960,height:640},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:touch?'reduce':'no-preference'});
  const page=await context.newPage(),errors=[],bad=[],external=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)bad.push(r.url()+' '+r.status());});
  await context.route('**/*',r=>{if(r.request().url().startsWith(origin+'/')) return r.continue();external.push(r.request().url());return r.abort();});
  await page.addInitScript(()=>{let state=1234567;window.qaResetRandom=()=>{state=1234567;};Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};});
  await page.goto(origin+'/'+variant+'/index.html?sky=day&wx=clear&quality=low',{waitUntil:'load'});
  await page.waitForFunction(()=>window.qaReady,{timeout:30000});
  await page.waitForLoadState('networkidle');
  const fixture=await page.evaluate(()=>window.qa.fixture());
  await page.screenshot({path:join(output,variant,mode+'-fixture.png')});
  const m=fixture.metrics;assert(Math.abs(m.gap-.17)<.00001);
  if(variant==='after'){assert(m.mount&&m.shareMaterial);assert.equal(m.contacts,25);assert(m.mount.min[2]<m.board.max[2]);assert(m.mount.max[2]>m.rim.min[2]);assert(Math.abs(m.mount.max[2]-(m.rim.min[2]+.03))<.00001);}
  else assert.equal(m.mount,null);
  await page.evaluate(()=>window.qa.step(151));
  const initial=await page.evaluate(()=>window.qa.state());assert.equal(initial.phase,'game');assert.equal(initial.poss,'you');
  if(touch){
   const cdp=await context.newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:48,y:355,id:1}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:98,y:355,id:1}]});
   await page.evaluate(()=>window.qa.step(3));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await page.keyboard.down('KeyD');await page.evaluate(()=>window.qa.step(3));await page.keyboard.up('KeyD');
  }
  const moved=await page.evaluate(()=>window.qa.state());assert(moved.me[0]>initial.me[0]+.1,'real input moved player');
  if(touch){
   const cdp=await context.newCDPSession(page), b=await page.locator('.pm-touch [data-k="Space"]').boundingBox();assert(b);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
   await page.evaluate(()=>window.qa.step(6));assert((await page.evaluate(()=>window.qa.state())).charging);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await page.keyboard.down('Space');await page.evaluate(()=>window.qa.step(6));assert((await page.evaluate(()=>window.qa.state())).charging);await page.keyboard.up('Space');
  }
  const released=await page.evaluate(()=>window.qa.state());assert(!released.charging);
  await page.evaluate(()=>window.qa.step(18));
  const final=await page.evaluate(()=>window.qa.summary());assert.equal(final.state.phase,'game');
  await page.screenshot({path:join(output,variant,mode+'-play.png')});
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.deepEqual(external,[]);
  cases.push({mode,variant,fixture,initial,moved,released,final,errors,bad,external});
  await page.evaluate(()=>window.qa.dispose());await context.close();
 }
 for(const mode of ['desktop','touch']){
  const a=cases.find(x=>x.mode===mode&&x.variant==='before'),b=cases.find(x=>x.mode===mode&&x.variant==='after');
  assert.deepEqual(a.fixture.camera,b.fixture.camera);assert.deepEqual(a.fixture.projection,b.fixture.projection);
  for(const k of ['initial','moved','released'])assert.deepEqual(a[k],b[k]);
  assert.deepEqual(a.final.state,b.final.state);
 }
 writeFileSync(join(output,'browser-results.json'),JSON.stringify({chromium:browser.version(),cases},null,2));
 console.log(JSON.stringify(cases.map(c=>({mode:c.mode,variant:c.variant,calls:c.fixture.metrics.renderer.calls,triangles:c.fixture.metrics.renderer.triangles,state:c.final.state})),null,2));
}finally{await browser.close();server.close();}
