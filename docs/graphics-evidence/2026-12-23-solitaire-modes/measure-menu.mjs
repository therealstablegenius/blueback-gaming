import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const repo=resolve(import.meta.dirname,'../../..');
const require=createRequire(repo+'/package.json');
const {chromium}=require('playwright');
const {localServer,openStore}=await import(repo+'/local.mjs');
const {MachineCore}=await import(repo+'/src/machine.ts');
const out=resolve(process.env.EVIDENCE_DIR||'/tmp/bb-solitaire-menu');
await mkdir(out,{recursive:true});
const baseline=process.env.BASELINE_ASSET_DIR;
if(!baseline)throw Error('Set BASELINE_ASSET_DIR to a folder containing baseline live-room.html, live-room.js and live-room.css');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
try{
 for(const [name,width,height,mobile] of [['desktop',1280,720,false],['mobile',390,844,true],['compact',320,568,true]]){
  for(const version of ['before','after']){
   const server=localServer(new MachineCore(openStore()),{assetsDir:resolve(repo,'dist-casino')});
   await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
   const context=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
   try{
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.route('**/*',r=>{
     const u=new URL(r.request().url());
     if(u.origin!==origin||r.request().resourceType()==='media')return r.abort();
     if(version==='before'&&['/room','/room.js','/room.css'].includes(u.pathname)){
      const f=u.pathname==='/room'?'room.html':u.pathname.slice(1);
      const type=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'text/css';
      return r.fulfill({body:readFileSync(baseline+'/live-'+f),contentType:type});
     }
     return r.fallback();
    });
    const t=Date.now();await page.goto(origin+'/room?game=solitaire',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.body.classList.contains('rendered')&&document.getElementById('setup-message').textContent.includes('account'));
    const readyMs=Date.now()-t;
    const data=await page.evaluate(async()=>{
      const rects=[...document.querySelectorAll('#single-player,#solo-table,#create-table')].filter(e=>!e.hidden).map(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{label:e.textContent,top:r.y,bottom:r.bottom,height:r.height,hit:hit===e||e.contains(hit)}});
      const ctx=document.querySelector('.stage canvas')?.getContext('webgl2');const ext=ctx?.getExtension('WEBGL_debug_renderer_info');
      const frame=()=>new Promise(r=>requestAnimationFrame(r));let p=await frame();for(let i=0;i<5;i++)p=await frame();const times=[];for(let i=0;i<30;i++){const t=await frame();times.push(t-p);p=t}
      times.sort((a,b)=>a-b);
      return {rects,width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,visibleChoices:rects.filter(r=>r.top>=0&&r.bottom<=innerHeight&&r.hit).length,gpu:ext?ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,canvas:ctx?[ctx.drawingBufferWidth,ctx.drawingBufferHeight]:null,raf:{n:times.length,p50:times[15],p95:times[Math.ceil(times.length*.95)-1]}};
    });
    assert.equal(errors.length,0);
    await page.screenshot({path:out+'/'+name+'-'+version+'.jpg',type:'jpeg',quality:85});
    const row={name,version,readyMs,...data,errors};
    if(version==='after'){
     assert.equal(data.visibleChoices,3);assert.ok(data.rects.every(r=>r.height>=44));
     const start=Date.now();await (mobile?page.locator('#single-player').tap():page.locator('#single-player').click());await page.waitForFunction(()=>window.__solitaire&&document.querySelector('#splash.gone'));
     const soloReadyMs=Date.now()-start;
     const perf=await page.evaluate(async()=>{const frame=()=>new Promise(r=>requestAnimationFrame(r));let p=await frame();for(let i=0;i<5;i++)p=await frame();const d=[];for(let i=0;i<60;i++){let n=await frame();d.push(n-p);p=n;}d.sort((a,b)=>a-b);return {samples:d.length,p50:d[30],p95:d[Math.ceil(d.length*.95)-1],resourceBytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.decodedBodySize,0),navBytes:performance.getEntriesByType('navigation')[0].decodedBodySize,jsHeap:performance.memory?.usedJSHeapSize??null}});
     row.solo={readyMs:soloReadyMs,...perf};
    }
    results.push(row);console.log(name,version,JSON.stringify(row));
   }finally{await context.close();await new Promise(r=>server.close(r))}
  }
 }
 await writeFile(out+'/benchmark.json',JSON.stringify({chrome:b.version(),results},null,2)+'\n');
}finally{await b.close()}
