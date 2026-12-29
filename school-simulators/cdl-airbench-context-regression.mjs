import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve('school-simulators/cdl-airbench');
const three=resolve(process.env.THREE_MODULE||'node_modules/three/build/three.module.js');
const evidenceDir=process.env.AIRBENCH_EVIDENCE||'evidence';
import {mkdirSync} from 'node:fs';
mkdirSync(evidenceDir,{recursive:true});
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname.slice(1); if(!/^[\w.-]+$/.test(p))throw Error('bad path');const b=await readFile(p==='three.module.js'?three:resolve(root,p));res.writeHead(200,{'content-type':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html'}).end(b)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const results=[];
try{for(const m of [false,true]){
 const row={profile:m?'mobile':'desktop',errors:[],external:[]};results.push(row);
 const c=await browser.newContext({viewport:m?{width:390,height:844}:{width:1280,height:900},acceptDownloads:true,hasTouch:m,isMobile:m,reducedMotion:m?'reduce':'no-preference'});
 await c.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){row.external.push('blocked');return r.abort()}return r.continue()});
 await c.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...a){const gl=f.call(this,type,...a);if(type.startsWith('webgl')&&gl)window.__benchGL=gl;return gl}});
 const p=await c.newPage();p.on('pageerror',e=>row.errors.push(e.message));
 try{
 await p.goto(origin+'/cdl-airbench.html?qa=1');
 await p.waitForFunction(()=>window.__airbenchQA?.().renders>3,null,{timeout:30000});
 if(m)await p.locator('#pause').tap();else await p.locator('#pedal').focus();
 await p.locator('[data-fault="0"]')[m?'tap':'click']();
 await p.waitForFunction(()=>window.__airbenchQA().state.tick>20,null,{timeout:20000});
 row.before=await p.evaluate(()=>window.__airbenchQA());
 await p.evaluate(()=>{window.__benchExt=window.__benchGL.getExtension('WEBGL_lose_context');window.__benchExt.loseContext()});
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Graphics context lost'));
 row.lost=await p.evaluate(()=>window.__airbenchQA().state);
 row.resetEnabled=await p.locator('#reset').isEnabled(); row.allMutatingControlsDisabled=await p.evaluate(()=>[...document.querySelectorAll('button,input')].filter(x=>x.id!=='export').every(x=>x.disabled)); row.exportAvailable=await p.locator('#export').isEnabled();
 if(row.resetEnabled)await p.locator('#reset')[m?'tap':'click']();
 row.afterReset=await p.evaluate(()=>window.__airbenchQA().state);
 if(row.exportAvailable){const pending=p.waitForEvent('download');await p.locator('#export')[m?'tap':'click']();const file=await pending;const data=JSON.parse(await readFile(await file.path(),'utf8'));row.exportMatchesPaused=JSON.stringify(data.state)===JSON.stringify(row.afterReset)&&data.units==='normalized'&&data.schema==='blueback-fictional-airbench-1';}
 await p.evaluate(()=>window.__benchExt.restoreContext());
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Graphics restored'),null,{timeout:30000});
 let n=await p.evaluate(()=>window.__airbenchQA().renders);
 try{await p.waitForFunction(n=>window.__airbenchQA().renders>n&&window.__airbenchQA().drawCalls>0,n,{timeout:12000});row.drawRecovered=true}catch{row.drawRecovered=false}
 row.statePreserved=JSON.stringify(row.lost)===JSON.stringify(row.afterReset);
 row.after=await p.evaluate(()=>window.__airbenchQA());
 row.resetRestored=await p.locator('#reset').isEnabled();
 row.resumeEnabled=await p.locator('#pause').isEnabled();
 if(row.resumeEnabled){const tick=row.after.state.tick;await p.locator('#pause')[m?'tap':'click']();await p.waitForFunction(n=>window.__airbenchQA().state.tick>n,tick,{timeout:12000});row.actualResume=true;}
 }catch(e){row.failure=String(e.message)}
 await c.close();writeFileSync(resolve(evidenceDir,'context-results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify({profile:row.profile,resetEnabled:row.resetEnabled,statePreserved:row.statePreserved,drawRecovered:row.drawRecovered,errors:row.errors,failure:row.failure}));
}}finally{await browser.close();await new Promise(r=>server.close(r))}

if(results.length!==2||results.some(r=>r.failure||r.errors.length||r.external.length||!r.allMutatingControlsDisabled||!r.statePreserved||!r.exportMatchesPaused||!r.drawRecovered||!r.actualResume||!r.resetRestored))throw Error('Airbench graphics-loss regression failed');
