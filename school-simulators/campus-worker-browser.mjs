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
  // Use the real legacy landing source and its dependencies in local QA.
  // The rest of the game bundle is deliberately excluded.
  const result=await handle(new Request(r.url(),{method:r.method()}),env,async request=>{
   const path=new URL(request.url).pathname;
   if(path==='/casino-floor/said.json')return new Response('{"said":""}',{headers:{'content-type':'application/json'}});
   if(['/casino-floor/university-share.jpg','/casino-floor/university-commercial.mp4'].includes(path))return new Response(null,{status:204});
   if(!/^\/casino-floor\/institute(?:-catalog)?\.(?:html|js|css)$/.test(path)&&!['/casino-floor/narrator.js','/casino-floor/sexchun8.js','/casino-floor/sexchun8.css','/casino-floor/bb-music.js','/casino-floor/sexchun8-lines.js'].includes(path))return new Response('not part of the school asset bundle',{status:404});
   return new Response(await readFile(resolve('axiom0-casino/floor',path.split('/').pop())),{headers:{'content-type':mime[extname(path)]}});
  });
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
 // The landing's module graph also depends on this generated public file.
 // Check the exact school Worker response and generated catalog on every run.
 const listUrl=origin+'/bu-course-list.js';
 const list=process.env.SIMULATOR_ORIGIN
   ? await context.request.get(listUrl)
   : await handle(new Request(listUrl),env,async()=>new Response('outside school', {status:404}));
 const listStatus=typeof list.status==='function'?list.status():list.status;
 assert.equal(listStatus,200,'University landing course list is missing');
 const listHeaders=typeof list.headers==='function'?list.headers():Object.fromEntries(list.headers);
 assert.match(listHeaders['content-type']||'',/javascript/);
 const listing=(await list.text()).match(/^export const classes = (.+);\nexport const tracks = (.+);\n?$/);
 assert(listing,'Invalid generated course list');
 const classes=JSON.parse(listing[1]),tracks=JSON.parse(listing[2]);
 assert.equal(classes.length,67);
 assert.equal(new Set(classes.map(c=>c.id)).size,67);
 assert.equal(tracks.length,8);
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
 // The public directory can work while the older University landing fails.
 // Exercise its actual module graph in both local and published checks.
 await page.goto(origin+'/casino-floor/institute.html#catalog');
 await page.getByText('67 of 67 classes',{exact:true}).waitFor();
 assert.equal(await page.locator('meta[name=sx8-directory-only]').count(),1);
 assert.equal(await page.evaluate(()=>Boolean(globalThis.BBStation)),false);
 await page.locator('#tab-enroll').click();
 await page.locator('#study-class').waitFor();
 assert.equal(await page.locator('#tab-enroll').getAttribute('aria-selected'),'true');
 assert.equal(await page.locator('#study-class option').count(),68);
 console.log('PASS legacy University landing: all 67 courses and local enrollment picker.');
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 console.log('PASS campus worker: 15 rooms, 29 gallery entrances, new formative modules, mobile reflow, Azure sign-in closed and zero writes.');
}finally{await browser.close()}

// Exercise the same medical bundle locally and on the published domain.
await import('./medical/browser.mjs');
