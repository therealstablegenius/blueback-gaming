// Interleaved A/B readback on two equal local canvas fixtures in one browser
// document. This controls run-order noise better than separate browser loads.
// Optional Playwright/Chromium; no game API, RNG, pick, wager or payment.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const baseline=process.env.BASELINE_ASSET_DIR;if(!baseline)throw Error('BASELINE_ASSET_DIR is required');
const [width,height]=(process.env.PROBE_SIZE||'980x262').split('x').map(Number);
const high=process.env.DICE_QUALITY==='high';
const parent=await readFile(resolve(baseline,'blueback3d.js')),candidate=await readFile(resolve('dist-casino/blueback3d.js'));
const out=resolve(process.env.EVIDENCE_DIR||'craps-crossover-evidence');await mkdir(out,{recursive:true});
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/before.js'||path==='/after.js'){res.setHeader('Content-Type','text/javascript');return res.end(path==='/before.js'?parent:candidate)}
 if(path==='/before'||path==='/after'){
  res.setHeader('Content-Type','text/html');
  return res.end(`<!doctype html><meta charset=utf-8><style>body{margin:0}#host{width:${width}px;height:${height}px}</style><div id=host></div><script src="${path}.js"></script><script>
  window.fixture=window.mountBlueback(document.querySelector('#host'));
  const data={game:'craps',room:{id:'synthetic',version:1,seat:0,status:'finished',state:{dice:[5,3],rolls:1,finished:true,winner:null}}};
  window.fixture(data);
  window.sample=()=>{const c=document.querySelector('canvas'),gl=c.getContext('webgl2');if(gl.isContextLost())throw Error('context lost');const p=new Uint8Array(4);const t=performance.now();window.fixture(data);gl.readPixels(c.width>>1,c.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);gl.finish();return performance.now()-t};
  </script>`);
 }
 res.setHeader('Content-Type','text/html');res.end(`<!doctype html><style>body{margin:0}iframe{display:block;width:${width}px;height:${height}px;border:0}</style><iframe id=a src=/before></iframe><iframe id=b src=/after${high?'?quality=high':''}></iframe>`);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:width+20,height:height*2+20},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(/WebGLProgram|shader error|3D unavailable/i.test(m.text()))errors.push(m.text())});
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin);await page.waitForFunction(()=>document.querySelector('#a')?.contentWindow?.sample&&document.querySelector('#b')?.contentWindow?.sample);
 const result=await page.evaluate(async()=>{
  const a=document.querySelector('#a').contentWindow,b=document.querySelector('#b').contentWindow;
  const buffer=w=>{const c=w.document.querySelector('canvas');return [c.width,c.height]};
  const data=[];for(let i=0;i<28;i++){
   // Alternate order within each pair to distribute time-varying CPU load.
   const order=i%2?['after','before']:['before','after'],ms={};
   for(const key of order)ms[key]=(key==='before'?a:b).sample();
   if(i>=4)data.push({order,...ms});await new Promise(requestAnimationFrame);
  }
  const c=a.document.querySelector('canvas'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  return {method:'two equal same-document canvases, 4 warmup pairs, 24 alternating readback pairs',beforeBuffer:buffer(a),afterBuffer:buffer(b),gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',data};
 });
 assert.deepEqual(result.beforeBuffer,[width,height]);assert.deepEqual(result.afterBuffer,[width,height]);assert.deepEqual(errors,[]);
 const sorted=a=>[...a].sort((x,y)=>x-y);const median=a=>{const b=sorted(a);return (b[11]+b[12])/2};const p95=a=>sorted(a)[22];
 const before=result.data.map(x=>x.before),after=result.data.map(x=>x.after);
 const output={...result,median:[median(before),median(after)],p95:[p95(before),p95(after)],pairedMedianDifference:median(result.data.map(x=>x.after-x.before)),errors};
 await writeFile(out+'/paired-crossover.json',JSON.stringify(output,null,2));console.log(JSON.stringify(output));
}finally{await browser.close();server.close()}
