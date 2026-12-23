// Run after build:casino. Exercise the real Worker routing and static assets locally.
// --live performs serial, anonymous GETs only and never creates a game session.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import * as runtime from 'miniflare';
import {build} from 'esbuild';

const base='https://bluebackgaming.com';
const config=JSON.parse(readFileSync('wrangler.production.jsonc','utf8'));
const live=process.argv.includes('--live');
let mf;
if(!live){
 const bundled=await build({entryPoints:[config.main],bundle:true,write:false,format:'esm',external:['cloudflare:workers'],target:'esnext'});
 const convert=runtime.convertV4MiniflareOptions??(opts=>opts);
 mf=new runtime.Miniflare(convert({workers:[{
  name:'blueback-test',modules:true,script:bundled.outputFiles[0].text,compatibilityDate:config.compatibility_date,
  durableObjects:{MACHINE:{className:'Machine',useSQLite:true}},bindings:config.vars,
  assets:{directory:resolve(config.assets.directory),binding:config.assets.binding,
   routerConfig:{has_user_worker:true},run_worker_first:config.assets.run_worker_first,
   assetConfig:{html_handling:config.assets.html_handling}}
 }]}));
}
const cases=[
 ['/', 'text/html'], ['/room?game=solitaire','text/html'], ['/casino-floor/','text/html'],
 ['/casino-floor/estates.html','text/html'],['/casino-floor/estates.js','text/javascript'],
 ['/casino-floor/estates.css','text/css'],['/room.js','text/javascript'],['/build.json','application/json']
];
if(!live)cases.push(['/casino-floor/stockfish-19-lite-single.wasm','application/wasm'],['/manifest.webmanifest','application/manifest+json'],
 ['/casino-floor/i70-kit-road.glb','model/gltf-binary'],['/media/rooms.webp','image/webp'],['/voice/alternate.mp3','audio/mpeg'],
 ['/casino-floor/tour-share.jpg','image/jpeg'],['/casino-floor/diesel-icon-192.png','image/png'],
 ['/media/blueback-opening.mp4','video/mp4'],['/health','application/json']);
try{
 const failures=[];
 for(const [path,want] of cases){
  const url=new URL(path,base).href;
  const r=live?await fetch(url,{signal:AbortSignal.timeout(15000)}):await mf.dispatchFetch(url);
  const type=(r.headers.get('Content-Type')||'').toLowerCase();
  const essence=type.split(';')[0].trim();
  const rightType=essence===want||(want==='text/javascript'&&essence==='application/javascript');
  const safe=r.headers.get('X-Content-Type-Options')==='nosniff';
  const bytes=(await r.arrayBuffer()).byteLength;
  console.log(path,r.status,type,safe?'nosniff':'no nosniff',bytes);
  if(r.status!==200||!bytes||!rightType||type.includes(',')||!safe)failures.push(path);
 }
 assert.deepEqual(failures,[],'browser asset failures');
 if(!live&&process.argv.includes('--browser')){
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,
    args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
   for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile,
     reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block',acceptDownloads:false});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('download',()=>errors.push('Unexpected download'));
    page.on('console',m=>{if(/MIME type|refused to execute|refused to apply style/i.test(m.text()))errors.push(m.text())});
    await page.routeWebSocket('**/*',ws=>ws.close());
    await page.route('**/*',async route=>{
     const req=route.request(),url=new URL(req.url());
     if(url.origin!==base||req.method()!=='GET')return route.abort();
     const response=await mf.dispatchFetch(url.href,{redirect:'manual'});
     const headers=Object.fromEntries(response.headers);
     delete headers['content-encoding'];delete headers['content-length'];
     return route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())});
    });
    for(const [path,selector] of [['/','#lobby-tables a[href*="solitaire"]'],['/room?game=solitaire','#setup-rules-content p'],['/casino-floor/estates.html','#es-deeds button']]){
     await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:45000});
     await page.waitForSelector(selector,{state:'visible',timeout:30000});
     assert.deepEqual(errors,[]);
     console.log(mobile?'touch':'desktop',path,'rendered',selector);
    }
    await page.close();
   }
  }finally{await browser.close()}
 }
}finally{await mf?.dispose()}
