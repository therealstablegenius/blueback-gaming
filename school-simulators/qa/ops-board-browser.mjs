// Independent synthetic evidence-board exercise on the isolated school Worker; never a production request.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {handle} from '../worker.mjs';
const root=resolve('dist-school-preview/casino-floor'), results=[];
const env={ASSETS:{fetch:async request=>{
 try {
  const file=resolve(root,new URL(request.url).pathname.split('/').at(-1));
  assert(file.startsWith(root+sep)); const bytes=await readFile(file);
  return new Response(bytes,{headers:{'content-type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'}});
 }catch{return new Response('Missing',{status:404});}
}}};
const server=createServer(async(req,res)=>{
 try{const response=await handle(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method}),env,()=>{throw Error('No upstream permitted');});
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(e.message);}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;

async function exercise(browser,mobile){
 const viewport=mobile?{width:390,height:844}:{width:1280,height:800};
 const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 const errors=[],blocked=[];
 try{
  await context.route('**/*',r=>{const q=r.request();if(q.method()==='GET'&&new URL(q.url()).origin===origin)return r.continue();blocked.push(q.method()+' '+q.url());return r.abort();});
  await context.addInitScript(()=>{
   window.audit={draws:0,lost:0,restored:0,narration:0,frames:[]};
   const draw=WebGL2RenderingContext.prototype.drawElements;
   WebGL2RenderingContext.prototype.drawElements=function(...args){if(!this.isContextLost())window.audit.draws++;return draw.apply(this,args);};
   document.addEventListener('webglcontextlost',()=>window.audit.lost++,true);
   document.addEventListener('webglcontextrestored',()=>window.audit.restored++,true);
   if(window.speechSynthesis)speechSynthesis.speak=()=>window.audit.narration++;
   // Capture intermediate blobs from the actual export handler without triggering
   // dozens of OS download events. Real initial and final downloads stay required.
   const createURL=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;
   URL.createObjectURL=function(blob){if(window.audit.captureOnly)window.audit.blob=blob;return createURL.call(this,blob);};
   HTMLAnchorElement.prototype.click=function(){if(window.audit.captureOnly&&this.download==='blueback-metacognition_ops-practice.json')return;return click.apply(this,arguments);};
   let prior;function measure(t){if(prior!==undefined&&window.audit.frames.length<180)window.audit.frames.push(t-prior);prior=t;requestAnimationFrame(measure);}requestAnimationFrame(measure);
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});
  const res=await page.goto(origin+'/simulation-lab/specialty-school.html?track=metacognition_ops');
  assert.equal(res.status(),200);assert.match(page.url(),/practice3d.html\?lab=metacognition_ops$/);
  await page.waitForFunction(()=>window.audit.draws>0&&!document.querySelector('#action').disabled);
  assert.equal(await page.locator('input[type=radio],[data-answer]').count(),0);
  assert.equal(await page.locator('#object option').count(),6);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  const activate=s=>mobile?page.locator(s).tap():page.locator(s).press('Enter');
  const act=async()=>{if(mobile)await activate('#action');else{await page.locator('#view').focus();await page.keyboard.press('Enter');}};
  const move=dir=>activate('[data-move="'+dir+'"]');
  const select=id=>page.locator('#object').selectOption(id);
  const log=async(real=false)=>{
   let j;
   if(real){const [file]=await Promise.all([page.waitForEvent('download'),activate('#export')]);assert.equal(file.suggestedFilename(),'blueback-metacognition_ops-practice.json');j=JSON.parse(await readFile(await file.path(),'utf8'));}
   else j=await page.evaluate(async()=>{window.audit.captureOnly=true;window.audit.blob=null;try{document.querySelector('#export').click();if(!window.audit.blob)throw Error('Export handler produced no blob');return JSON.parse(await window.audit.blob.text());}finally{window.audit.captureOnly=false;window.audit.blob=null;}});
   assert.equal(j.lab,'metacognition_ops');assert.equal(j.trainingOnly,true);assert.deepEqual(Object.keys(j).sort(),['lab','paper','run','trainingOnly']);assert.equal(j.paper,null);return j.run;
  };
  const geom=await page.evaluate(async()=>{
   const [{model},THREE,{LABS}]=await Promise.all([import('/simulation-lab/practice3d-models.js'),import('/simulation-lab/three.module.js'),import('/simulation-lab/practice3d-specs.js')]);
   const cube=LABS.metacognition_ops.objects.find(o=>o.id==='team'),board=LABS.metacognition_ops.objects.find(o=>o.id==='active');
   const cb=new THREE.Box3().setFromObject(model(cube)),bb=new THREE.Box3().setFromObject(model(board));return {blockHeight:cb.max.y-cb.min.y,blockBottom:cb.min.y,blockWidth:cb.max.x-cb.min.x,top:bb.max.y};
  });
  assert.ok(Math.abs(geom.blockHeight-.95)<1e-6);assert.ok(Math.abs(geom.blockBottom)<1e-7);assert.ok(Math.abs(geom.blockWidth-1)<1e-6);assert.ok(Math.abs(geom.top-.54)<1e-6);
  await context.setOffline(true);await activate('#narrate');assert.equal((await log(true)).step,0);
  await select('reserve');await act();assert.equal((await log()).step,0);
  await select('team');await act();assert.equal((await log()).step,0);
  for(let i=0;i<12;i++)await move('right');
  const stopped=await log();assert.ok(stopped.objects.team.x<-1.4&&stopped.objects.team.x>-2);
  assert.equal(stopped.step,0);assert.deepEqual(stopped.actions,[]);
  for(let i=0;i<8;i++)await move('left');
  // Lower the low cube up to the solid board; horizontal contact cannot enter.
  for(let i=0;i<15;i++)await move('north');
  const obstructed=await log();assert.ok(obstructed.objects.team.z>-2);assert.equal(obstructed.step,0);
  await move('up');const before=await log();assert.ok(before.objects.team.y>0);
  await page.evaluate(()=>{window.loss=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');if(!window.loss)throw Error('extension missing');window.loss.loseContext();});
  await page.waitForFunction(()=>window.audit.lost===1&&document.querySelector('#action').disabled);
  assert.equal(await page.locator('[data-move="north"]').isDisabled(),true);
  await page.locator('#view').focus();await page.keyboard.press('Enter');assert.deepEqual(await log(),before);
  const draws=await page.evaluate(()=>window.audit.draws);await page.waitForTimeout(1200);await page.evaluate(()=>window.loss.restoreContext());
  await page.waitForFunction(()=>window.audit.restored===1&&document.querySelector('#graphics').textContent.includes('resume exercise'));
  assert.equal(await page.locator('#action').isDisabled(),true);assert.deepEqual(await log(),before);
  await activate('#resume-graphics');await page.waitForFunction(n=>window.audit.draws>n,draws);
  // Drive each block via actual visible move buttons. Read state only from user JSON exports.
  for(const [step,id,target] of [[1,'team','active'],[2,'reserve','contingency'],[3,'dependency','blocked']]){
   await select(id);
   let state=await log();
   for(let i=0;i<8&&state.objects[id].y<.54;i++){await move('up');state=await log();}assert.ok(state.objects[id].y>=.54);
   await move('up');await act();assert.equal((await log()).step,step-1,'airborne object rejected');
   for(let i=0;i<40;i++){
    const o=state.objects[id],t=state.objects[target];
    if(Math.abs(t.x-o.x)<=.35&&Math.abs(t.z-o.z)<=.35)break;
    await move(Math.abs(t.x-o.x)>.35?t.x>o.x?'right':'left':t.z>o.z?'south':'north');state=await log();
   }
   for(let i=0;i<8;i++){state=await log();if(state.objects[id].y<=.54+1e-7)break;await move('down');}
   state=await log();const o=state.objects[id],t=state.objects[target];
   assert.ok(Math.abs(t.x-o.x)<=.35&&Math.abs(t.z-o.z)<=.35);
   assert.ok(Math.abs(o.y-.54)<1e-7);
   await act();const after=await log();assert.equal(after.step,step);
   assert.deepEqual([after.objects[id].x,after.objects[id].z],[o.x,o.z]);
   assert.equal(after.objects[id].y,.54);assert.equal(after.objects[id].placed,true);
  }
  const complete=await log(true);assert.equal(complete.completed,true);assert.deepEqual(complete.actions.map(a=>a.id),['team','reserve','dependency']);
  await activate('#reset');const reset=await log();assert.equal(reset.step,0);assert.equal(reset.objects.team.y,0);assert.equal(reset.objects.team.placed,false);
  assert.deepEqual(await context.cookies(),[]);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  assert.deepEqual(blocked,[]);assert.deepEqual(errors,[]);
  const audit=await page.evaluate(()=>window.audit);assert.equal(audit.narration,1);
  const frames=audit.frames.slice(10).sort((a,b)=>a-b),q=p=>frames[Math.min(frames.length-1,Math.floor(frames.length*p))];
  const row={viewport,keyboard:!mobile,touch:mobile,physicalPlacements:3,lowBoardBlocked:true,airborneRejected:true,realLocalDownloads:2,intermediateExportBlobChecks:true,offlineAfterLoad:true,contextRecovered:true,geometry:geom,draws:audit.draws,frameSamples:frames.length,rafMs:{p50:q(.5),p95:q(.95),p99:q(.99)},externalRequests:blocked.length,storageEntries:0,narrationRequests:1};
  results.push(row);console.log('OPS_BOARD_PASS',JSON.stringify(row));
 }finally{await context.close();}
}
let browser;
try{
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 await exercise(browser,false);await exercise(browser,true);
}finally{
 await mkdir('ops-board-evidence',{recursive:true});await writeFile('ops-board-evidence/results.json',JSON.stringify(results,null,2));await browser?.close();await new Promise(r=>server.close(r));
}
