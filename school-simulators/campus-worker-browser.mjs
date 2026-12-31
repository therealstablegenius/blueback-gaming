import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {handle} from './worker.mjs';
const origin=process.env.SIMULATOR_ORIGIN||'https://bluebackgaming.com';
const root=resolve('dist-school-preview');
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const env={ASSETS:{async fetch(req){const path=resolve(root,'.'+new URL(req.url).pathname);assert(path.startsWith(root+sep));try{return new Response(await readFile(path),{headers:{'content-type':mime[extname(path)]||'application/octet-stream'}})}catch{return new Response('missing',{status:404})}}}};
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage(),errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()!=='GET'&&r.method()!=='HEAD')writes.push(r.url());});
 if(!process.env.SIMULATOR_ORIGIN) await context.route('**/*',async route=>{
  const r=route.request();if(new URL(r.url()).origin!==origin)return route.abort();
  const result=await handle(new Request(r.url(),{method:r.method()}),env,async()=>new Response('not part of the school asset bundle',{status:404}));
  await route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())});
 });
 // Wait for the new directory bundle to reach the edge. The subsequent
 // navigation and all functional checks still run at the canonical public URL.
 if(process.env.SIMULATOR_ORIGIN){
   let ready=false;
   for(let attempt=0;attempt<10;attempt++){
     const res=await context.request.get(origin+'/bu-campus.js',{headers:{'cache-control':'no-cache'}});
     if(res.ok()&&(await res.text()).includes('/blueback-university/ekg.html#monitor')){ready=true;break;}
     console.log('Awaiting campus propagation',attempt+1,res.status());
     await new Promise(resolve=>setTimeout(resolve,5000));
   }
   assert(ready,'Upgraded medical links missing from the live campus bundle');
 }
 page.on('response',r=>{if(r.status()>=400)console.log('Campus response',r.status(),new URL(r.url()).pathname);});
 await page.goto(origin+'/university-directory.html#labs');
 await page.locator('a[href="/blueback-university/"]').waitFor();
 await page.locator('.lab-room').first().waitFor();assert.equal(await page.locator('.lab-room').count(),15);
 assert.equal(await page.locator('a[href="/simulation-lab/"]').count(),1);
 assert.equal(await page.locator('a[href="/simulation-lab/doctor-academy.html"]').count(),1);
 await page.goto(origin+'/university-directory.html#practice/YTH-201');
 await page.getByText('Start Study Smart Form A').waitFor();
 await page.goto(origin+'/university-directory.html#course/YTH-310');
 await page.getByRole('link',{name:'Bridge evidence lesson'}).waitFor();
 await page.goto(origin+'/university-directory.html#signin');await page.getByText('Sign-in is closed while the Azure campus is being connected.',{exact:false}).waitFor();
 assert.equal(await page.locator('input[type=email],input[type=password]').count(),0);
 await page.goto(origin+'/university-directory.html#labs');await page.locator('a[href="/simulation-lab/"]').click();await page.waitForURL('**/simulation-lab/');
 assert.equal(await page.locator('a[href^="/simulation-lab/"]').count(),29);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 console.log('PASS campus worker: 15 rooms, 29 gallery entrances, new formative modules, mobile reflow, Azure sign-in closed and zero writes.');
}finally{await browser.close()}

// Exercise the same medical bundle locally and on the published domain.
await import('./medical/browser.mjs');
