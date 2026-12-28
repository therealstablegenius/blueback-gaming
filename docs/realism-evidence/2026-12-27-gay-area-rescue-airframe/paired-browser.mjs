// Run with Node from a temp installation containing playwright and @sparticuz/chromium.
// argv: staged pinned-source site root, candidate JS file, evidence output folder.
// Both versions receive exactly the same observational append (never committed runtime).
import {readFileSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import http from 'node:http';
import chromium from '@sparticuz/chromium';
import {chromium as pw} from 'playwright';
import assert from 'node:assert/strict';
const [site,candidate,out]=process.argv.slice(2).map(s=>resolve(s));
mkdirSync(out,{recursive:true});
const pagePath='/axiom0-casino/floor/the-gay-area.html',jsPath='/axiom0-casino/floor/the-gay-area.js';
let variant='before';
const observation=`
globalThis.__rescueRead=()=>({c:s.c,i:s.i,x:s.x,z:s.z,a:s.a,paused,offline:kc.offline,air:flying(),
 height:heli.position.y,visible:heli.visible,clock,heading:heli.rotation.y,rotor:rotor.rotation.y,
 screen:document.getElementById('screen-audio').hidden,world:renderer.info.render.calls,
 camera:cam.position.toArray(),rotation:cam.quaternion.toArray(),tris:(()=>{let n=0;heli.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});return n})()});
globalThis.__rescueCapture=()=>{renderer.render(world,cam);return renderer.domElement.toDataURL('image/jpeg',.9)};
`;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const path=new URL(req.url,'http://local').pathname;
 if(path===jsPath){res.setHeader('Content-Type','text/javascript');res.end(readFileSync(variant==='before'?join(site,path):candidate,'utf8')+observation);return}
 if(path==='/favicon.ico'){res.writeHead(204);res.end();return}
 const real=join(site,path);
 if(!real.startsWith(site)||!existsSync(real)||!statSync(real).isFile()){res.writeHead(404);res.end('Fixture omitted');return}
 res.setHeader('Content-Type',types[extname(real)]||'application/octet-stream');res.end(readFileSync(real));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await pw.launch({executablePath:await chromium.executablePath(),args:[...chromium.args,'--enable-unsafe-swiftshader']});
const records=[];
try{
 for(const profile of [{name:'desktop',viewport:{width:1280,height:800},hasTouch:false},{name:'touch',viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}]){
  for(variant of ['before','after']){
   const context=await browser.newContext({viewport:profile.viewport,hasTouch:profile.hasTouch,isMobile:!!profile.isMobile,deviceScaleFactor:1,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[],failed=[],consoleErrors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text().slice(0,300))});
   page.on('response',r=>{if(r.status()>=400)failed.push(new URL(r.url()).pathname)});
   await context.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
   await page.addInitScript(()=>{
    const x=342.6972511605224,z=1920.687325780886;
    localStorage.setItem('blueback.gayArea.kc2.compact',JSON.stringify({c:7,i:1,x,z,a:0,carX:x-3,carZ:z-2,driving:false,finds:[0],captures:2,voice:false,skip:true,safe:[x,z]}));
   });
   await page.goto(origin+pagePath,{waitUntil:'domcontentloaded',timeout:90000});
   await page.locator('#skip-film').click({timeout:30000});
   await page.waitForFunction(()=>typeof window.__rescueRead==='function'&&window.__rescueRead().visible,{timeout:90000});
   const initial=await page.evaluate(()=>window.__rescueRead());
   assert.equal(initial.c,7);assert.equal(initial.i,1);assert.equal(initial.air,true);assert.equal(initial.offline,true);assert.equal(initial.height,42);assert.equal(initial.paused,true);
   const uri=await page.evaluate(()=>window.__rescueCapture());writeFileSync(join(out,`${variant}-${profile.name}-flight.jpg`),Buffer.from(uri.split(',')[1],'base64'));
   await page.getByRole('button',{name:'Continue',exact:true}).click();
   await page.waitForFunction(()=>!window.__rescueRead().paused,{timeout:30000});
   const start=await page.evaluate(()=>window.__rescueRead());
   if(profile.hasTouch){
    const box=await page.locator('[data-k="w"]').boundingBox();assert.ok(box);
    const cdp=await context.newCDPSession(page),point={x:box.x+box.width/2,y:box.y+box.height/2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await page.waitForFunction(({x,z})=>Math.hypot(window.__rescueRead().x-x,window.__rescueRead().z-z)>1,start,{timeout:30000});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down('w');
    await page.waitForFunction(({x,z})=>Math.hypot(window.__rescueRead().x-x,window.__rescueRead().z-z)>1,start,{timeout:30000});
    await page.keyboard.up('w');
   }
   const end=await page.evaluate(()=>window.__rescueRead());
   await page.locator('#pause').click();await page.waitForFunction(()=>window.__rescueRead().paused,{timeout:30000});
   const pause=await page.evaluate(()=>window.__rescueRead());
   assert.equal(pause.c,7);assert.equal(pause.i,1);assert.equal(pause.air,true);assert.equal(pause.screen,true);
   assert.ok(Math.abs(end.rotor-end.clock*32)<1e-8);assert.ok(Math.abs(end.heading+end.a)<1e-8);
   const record={variant,profile:profile.name,browser:browser.version(),initial,start,end,pause,moved:Math.hypot(end.x-start.x,end.z-start.z),errors,failed:[...new Set(failed)],consoleErrors:[...new Set(consoleErrors)]};
   records.push(record);writeFileSync(join(out,'browser.json'),JSON.stringify(records,null,2)+'\n');
   console.log(JSON.stringify({variant,profile:profile.name,triangles:initial.tris,worldCalls:initial.world,moved:record.moved,pageErrors:errors,missing:record.failed}));
   assert.deepEqual(errors,[]);await context.close();
  }
 }
 for(const profile of ['desktop','touch']){
  const [a,b]=records.filter(r=>r.profile===profile);assert.deepEqual(a.initial.camera,b.initial.camera);assert.deepEqual(a.initial.rotation,b.initial.rotation);
  assert.equal(a.initial.tris,360);assert.equal(b.initial.tris,profile==='desktop'?1872:1032);
 }
 console.log('four paired local flight cases passed; camera and rotation match');
}finally{await browser.close();server.close()}
