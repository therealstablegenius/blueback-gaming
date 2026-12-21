// #23 paired probe: matched route poses, keyboard/touch gas, rAF sample, optional
// camera.near stress (0.0005) to amplify depth fighting. Localhost only.
// BASELINE_JS=<old built she-devil.js> OUT=<dir> CHROME=<chromium> node deploy/probe-she-devil-asphalt.mjs
import {resolve} from 'node:path';import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.OUT;await mkdir(out,{recursive:true});
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const cases=[['desktop',1280,720,false],['mobile',390,844,true]];
const results=[];
for (const version of ['before','after']) for (const [prof,w,h,mobile] of cases) for (const near of [null,0.0005]) {
 if(mobile&&near) continue;
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 await ctx.addInitScript(()=>{let seed=731992; Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
 const p=await ctx.newPage();const errs=[],shader=[];let bytes=0;
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/WebGL|shader/i.test(m.text()))shader.push(m.text().slice(0,200))});
 p.on('response',async r=>{try{const b=await r.body();bytes+=b.length}catch{}});
 await p.route('**/api/**',r=>r.abort());
 await p.route('**/she-devil.js',async r=>{let b=version==='before'?await readFile(process.env.BASELINE_JS,'utf8'):await readFile('dist-casino/casino-floor/she-devil.js','utf8');
   b=b.replace('camera.updateProjectionMatrix(); }\n  sun.position','if(window.__near){camera.near=window.__near;} camera.updateProjectionMatrix(); }\n  sun.position');r.fulfill({contentType:'text/javascript',body:b});});
 await p.goto(origin+'/casino-floor/she-devil.html?mission=1&sky=day&wx=cloudy',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.SheDevil,null,{timeout:30000});
 const tap=s=>mobile?p.tap(s):p.click(s);
 await tap('#sd-go');await p.waitForFunction(()=>SheDevil.run.phase==='card',null,{timeout:30000});
 await tap('#sd-card-go');await p.waitForFunction(()=>SheDevil.run.phase==='play');
 if(near) await p.evaluate(n=>{window.__near=n},near);
 // rAF sample (stationary, 3 s)
 const raf=await p.evaluate(()=>new Promise(res=>{let n=0,t0=performance.now();const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else res(+(n/((performance.now()-t0)/1000)).toFixed(1))};requestAnimationFrame(f)}));
 // input: hold gas via keyboard or touch
 let inputOk;
 if(mobile){const b=await p.locator('#sd-t-gas').boundingBox();const cdp=await ctx.newCDPSession(p);const pt={x:b.x+b.width/2,y:b.y+b.height/2};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});await p.waitForTimeout(2500);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 else {await p.keyboard.down('KeyW');await p.waitForTimeout(2500);await p.keyboard.up('KeyW');}
 const st=await p.evaluate(()=>({s:SheDevil.you.s,v:SheDevil.you.v}));inputOk=st.s>4;
 // deterministic matched frames: freeze at fixed route positions
 const tag=`${version}-${prof}${near?'-stress':''}`;
 const green=[];
 for(const [i,s] of [[0,30],[1,60],[2,90],[3,140]]){
  await p.evaluate(s=>{const y=SheDevil.you;y.s=s;y.d=4;y.v=0;y.rel=0;SheDevil.run.phase='play';},s);
  await p.waitForTimeout(900);
  const file=`${out}/${tag}-s${s}.png`;await p.screenshot({path:file});
  green.push(file);
 }
 results.push({tag,raf,inputOk,moved:+st.s.toFixed(1),errs,shader,bytes,files:green});
 console.log(JSON.stringify(results.at(-1)));
 await ctx.close();
}
await writeFile(out+'/results.json',JSON.stringify(results,null,1));
await browser.close();server.close();process.exit(0);
