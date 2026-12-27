// Local browser diagnostics only: idle rAF and action-to-next-rAF, not hardware FPS or input-to-photon.
import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const pw=await import(process.env.PLAYWRIGHT_MODULE||'playwright');const {chromium}=pw.default||pw;
const dirs={before:resolve(process.env.BASELINE_ASSET_DIR),after:resolve(process.env.CANDIDATE_ASSET_DIR)};
const server=createServer(async(req,res)=>{try{const [,side,f]=req.url.split('/');if(!dirs[side]||!['index.html','style.css','game.js','rules.js','platform.js'].includes(f))throw Error();res.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html','cache-control':'no-store'});res.end(await readFile(join(dirs[side],f)))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const results=[];
try{for(const viewport of [{width:1280,height:720},{width:390,height:844}])for(let i=0;i<3;i++)for(const side of i%2?['after','before']:['before','after']){
 const ctx=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:viewport.width===390?'reduce':'no-preference',isMobile:viewport.width===390,hasTouch:viewport.width===390,serviceWorkers:'block'});await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());const page=await ctx.newPage();
 await page.goto(origin+'/'+side+'/index.html');await page.waitForFunction(()=>window.__solitaire&&document.querySelector('#splash.gone'));await page.waitForTimeout(210);
 const result=await page.evaluate(async()=>{
  const percentile=(a,q)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.ceil(a.length*q)-1)];
  const nav=performance.getEntriesByType('navigation')[0];const intervals=[];let last;await new Promise(done=>{function frame(t){if(last!==undefined)intervals.push(t-last);last=t;if(intervals.length===60)done();else requestAnimationFrame(frame)}requestAnimationFrame(frame)});
  let start;document.addEventListener('pointerup',()=>{start=performance.now()},{capture:true,once:true});window.actionSample=new Promise(done=>document.addEventListener('pointerup',()=>requestAnimationFrame(()=>done(performance.now()-start)),{once:true}));
  const c=window.__solitaire.state.stock.at(-1);return {loadEventMs:nav.loadEventEnd,domContentLoadedMs:nav.domContentLoadedEventEnd,heapBytes:performance.memory?.usedJSHeapSize??null,rafMedianMs:percentile(intervals,.5),rafP95Ms:percentile(intervals,.95),rafMaxMs:Math.max(...intervals),stockId:c.s*13+c.r-1};
 });
 const target=page.locator('.card[data-id="'+result.stockId+'"]');if(viewport.width===390)await target.tap();else await target.click();
 const after=await page.evaluate(async()=>({nextRafMs:await window.actionSample,moves:window.__solitaire.state.moves}));results.push({side,viewport,rep:i+1,...result,...after});console.log(side,viewport.width,i+1,result.rafP95Ms,after.nextRafMs);await ctx.close();
}}finally{await browser.close();await new Promise(r=>server.close(r));await writeFile(resolve(process.env.PERF_OUT),JSON.stringify(results,null,2)+'\n')}
