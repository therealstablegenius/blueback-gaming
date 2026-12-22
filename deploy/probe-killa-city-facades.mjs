// Killa City facades paired probe: matched poses, keyboard/touch movement, rAF sample, bytes, errors.
// BASELINE_JS=<old killa-city.js> OUT=<dir> CHROME=<chromium> PLAYWRIGHT_MODULE=playwright-core node deploy/probe-killa-city-facades.mjs
import {resolve} from 'node:path';import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.OUT;await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases=[['desktop',1280,720,false,''],['mobile',390,844,true,''],['desktop-low',1280,720,false,'?quality=low']];
const poses=[['north',0,30,0,0.12],['south',0,30,Math.PI,0.12],['west',20,0,Math.PI/2,0.18]];
const results=[];
for (const version of ['before','after']) for (const [prof,w,h,mobile,q] of cases) {
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 await ctx.addInitScript(()=>{let seed=731992; Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
 const p=await ctx.newPage();const errs=[],shader=[];let bytes=0;
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|THREE/i.test(m.text()))shader.push(m.text().slice(0,200))});
 p.on('response',async r=>{try{const b=await r.body();bytes+=b.length}catch{}});
 await p.route('**/api/**',r=>r.abort());
 await p.route('**/killa-city.js',async r=>r.fulfill({contentType:'text/javascript',body:await readFile(version==='before'?process.env.BASELINE_JS:'dist-casino/casino-floor/killa-city.js','utf8')}));
 await p.goto(origin+'/casino-floor/killa-city.html'+q,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.KillaCity,null,{timeout:60000});
 await (mobile?p.tap('#btn-deploy-solo'):p.click('#btn-deploy-solo'));
 await p.waitForFunction(()=>KillaCity.state.phase==='playing',null,{timeout:30000});
 await p.waitForTimeout(3000);
 const facades=await p.evaluate(()=>{let n=0;KillaCity.scene.traverse(o=>{if(o.name==='kc-facade')n++});return n});
 const raf=await p.evaluate(()=>new Promise(res=>{let n=0,t0=performance.now();const f=()=>{n++;if(performance.now()-t0<4000)requestAnimationFrame(f);else res(+(n/((performance.now()-t0)/1000)).toFixed(1))};requestAnimationFrame(f)}));
 const p0=await p.evaluate(()=>({x:KillaCity.core.x,z:KillaCity.core.z}));
 if(mobile){const b=await p.locator('#stick').boundingBox();const cdp=await ctx.newCDPSession(p);const c={x:b.x+b.width/2,y:b.y+b.height/2};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[c]});
   for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x,y:c.y-i*7}]});await p.waitForTimeout(40);}
   await p.waitForTimeout(4000);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 else {await p.keyboard.down('KeyW');await p.waitForTimeout(4000);await p.keyboard.up('KeyW');}
 const p1=await p.evaluate(()=>({x:KillaCity.core.x,z:KillaCity.core.z}));
 const moved=+Math.hypot(p1.x-p0.x,p1.z-p0.z).toFixed(2);
 const tag=`${version}-${prof}`;const files=[];
 for(const [name,x,z,yaw,pitch] of poses){
  await p.evaluate(([x,z,yaw,pitch])=>{KillaCity.core.setPosition(x,z);KillaCity.look(yaw,pitch);KillaCity.state.health=100;},[x,z,yaw,pitch]);
  await p.waitForTimeout(1500);
  await p.evaluate(([x,z,yaw,pitch])=>{KillaCity.core.setPosition(x,z);KillaCity.look(yaw,pitch);},[x,z,yaw,pitch]);
  await p.waitForTimeout(700);
  const file=`${out}/${tag}-${name}.png`;await p.screenshot({path:file});files.push(file.split('/').pop());
 }
 results.push({tag,facades,raf,moved,inputOk:moved>0.3,errs,shader,bytes,files});
 console.log(JSON.stringify(results.at(-1)));
 await ctx.close();
}
await writeFile(out+'/results.json',JSON.stringify(results,null,1));
await browser.close();server.close();process.exit(0);
