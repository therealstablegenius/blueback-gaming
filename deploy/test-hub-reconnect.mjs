// Optional local browser smoke after build:casino. Requires Playwright Chromium.
// All sockets go to an ephemeral workerd instance, with no production network.
import * as localRuntime from 'miniflare';
import {build} from "esbuild";
import {readFileSync} from "node:fs";
const c=JSON.parse(readFileSync('wrangler.production.jsonc'));
const out=await build({entryPoints:['src/index.ts'],bundle:true,write:false,format:'esm',external:['cloudflare:workers'],target:'esnext'});
const convert = localRuntime.convertV4MiniflareOptions ?? (options => options);
const mf=new localRuntime.Miniflare(convert({workers:[{name:"bb",modules:true,script:out.outputFiles[0].text,compatibilityDate:c.compatibility_date,durableObjects:{MACHINE:{className:'Machine',useSQLite:true}},bindings:c.vars}]}));
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {chromium} from 'playwright';
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base='https://bluebackgaming.com';
try{
 for (const mobile of [false,true]) {
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
  const page=await ctx.newPage(); const errors=[],seen=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(35000);
  await page.route('**/*',route=>{
   let u=new URL(route.request().url());
   if (u.origin!==origin) return route.abort();
   if(u.pathname==='/harness')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Local</title>'});
   return route.continue();
  });
  await page.routeWebSocket(/.*/,async ws=>{
   const url=new URL(ws.url()), path=url.pathname+url.search;
   try{
    // The production hostname is required by the Worker tenant and Origin checks.
    // dispatchFetch enters the local Worker, never fetches the public domain.
    const res=await mf.dispatchFetch(base+path,{headers:{Origin:base,Upgrade:'websocket'}});
    if(res.status!==101)throw Error('status '+res.status);
    const client=res.webSocket;
    ws.onMessage(msg=>{seen.push([path,JSON.parse(msg).t]);client.send(msg)});
    ws.onClose(()=>{try{client.close(1000)}catch{}});
    client.addEventListener('message',e=>ws.send(e.data));
    client.addEventListener('close',()=>ws.close());
    client.accept();
   }catch(e){errors.push(path+':'+e.message);await ws.close()}
  });
  await page.goto(origin+'/harness');
  await page.evaluate(async()=>{
   const {Presence}=await import('/casino-floor/presence.js');
   const {AxiomNetClient}=await import('/casino-floor/truth-ave-net.js');
   const scene={remove(){}};
   window.p=new Presence(scene); window.g=new AxiomNetClient(scene);
   window.chess=0;p.onChess=m=>{if(m.t==='chess-open')window.chess++};
   p.connect();g.connect({name:'Local Test',character:'marcus'});
  });
  await page.waitForFunction(()=>p.online&&g.online&&p.id&&g.id&&chess===1&&g.status==='24/7 LIVE GRID');
  await page.evaluate(()=>{p.disconnect();g.disconnect();p.connect();g.connect({name:'Local Test',character:'marcus'})});
  await page.waitForFunction(()=>p.online&&g.online&&p.id&&g.id&&chess===2);
  await page.evaluate(()=>{p.disconnect();g.disconnect()});
  await page.goto(origin+'/estates',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>!!window.Estates,{},{timeout:60000});
  const until = Date.now()+10000;
  while (!seen.some(([path,t])=>path.includes('city=sky') && t==='hello') && Date.now()<until) await page.waitForTimeout(50);
  console.log('profile',mobile?'touch':'desktop',seen,errors.slice(0,4));
  assert.equal(seen.filter(x=>x[1]==='hello'&&x[0]==='/world/ws').length,2);
  assert.equal(seen.filter(x=>x[1]==='hello'&&x[0]==='/truth-ave/ws').length,2);
  assert.equal(seen.filter(x=>x[1]==='hello'&&x[0].includes('city=sky')).length,1);
  assert.deepEqual(errors,[]);await ctx.close();
 }
}finally{await browser.close();server.close();await mf.dispose()}
