import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { handle } from './worker.mjs';

const root=resolve('axiom0-casino/floor');
const output=process.env.PREFLIGHT_OUTPUT||'/tmp/blueback-preflight-1328';
const exactSchoolHead='194eb8022aa24a0db9316f13481be3345e9e14d1';
const changed=new Set(['practice3d-models.js','practice3d-specs.js']);
const upstreamFiles=new Map();
for(const file of changed) {
  const path='axiom0-casino/floor/'+file;
  const baselineDir=process.env.PREFLIGHT_BASELINE_DIR;
  const source=baselineDir?await readFile(resolve(baselineDir,path)):execFileSync('git',['show',exactSchoolHead+':'+path]);
  upstreamFiles.set(file,source);
}
await mkdir(output,{recursive:true});
let baseline=true;
const env={ASSETS:{async fetch(request){
  const name=new URL(request.url).pathname.slice('/casino-floor/'.length);
  const path=name==='three.module.js'?resolve('node_modules/three/build/three.module.js'):resolve(root,name);
  if(name!=='three.module.js'&&!path.startsWith(root+sep))return new Response('',{status:404});
  try {
    const bytes=baseline&&changed.has(name)?upstreamFiles.get(name):await readFile(path);
    const type=name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html';
    return new Response(bytes,{headers:{'content-type':type}});
  }catch{return new Response('',{status:404});}
}}};
const server=createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://127.0.0.1:'+server.address().port);
    const response=await handle(new Request(url,{method:req.method}),env,()=>{throw new Error('Upstream request blocked');});
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch(error) {
    res.writeHead(500).end(String(error));
  }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const results=[];
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const variant of ['baseline','candidate']) {
    baseline=variant==='baseline';
    for(const device of ['desktop','mobile-emulated']){
      const mobile=device==='mobile-emulated';
      const context=await browser.newContext({
        viewport:mobile?{width:390,height:844}:{width:1152,height:860},hasTouch:mobile,isMobile:mobile,acceptDownloads:true});
      const page=await context.newPage();
      const errors=[],networkFailures=[],external=[],requests=[];
      await context.route('**/*',route=>{
        const url=route.request().url();
        if(url.startsWith(origin)) { requests.push(new URL(url).pathname); return route.continue(); }
        external.push(url);
        return route.abort();
      });
      page.on('pageerror',error=>errors.push(error.message));
      page.on('response',response=>{if(response.status()>=400)networkFailures.push(new URL(response.url()).pathname);});
      await context.addInitScript(()=>{
        window.qaDraws=0;
        for(const kind of ['drawElements','drawArrays']){
          const original=WebGL2RenderingContext.prototype[kind];
          WebGL2RenderingContext.prototype[kind]=function(...args){window.qaDraws++;return original.apply(this,args);};
        }
      });
      const action=page.locator('#action'),object=page.locator('#object'),canvas=page.locator('#view');
      const activate=async locator=>{
        if(mobile)await locator.tap();
        else {await locator.focus();await page.keyboard.press('Enter');}
      };
      const waitStep=step=>page.waitForFunction(n=>document.querySelector('#progress').value===n,step);
      const choose=async id=>{
        if(mobile)await object.selectOption(id);
        else {
          await object.focus();await page.keyboard.press('Home');
          const index=['plane','wing','wheel','tag','light'].indexOf(id);
          for(let i=0;i<index;i++)await page.keyboard.press('ArrowDown');
          await page.keyboard.press('Tab');
        }
        assert.equal(await object.inputValue(),id);
      };
      const readExport=async()=>{
        const pending=page.waitForEvent('download');
        await activate(page.locator('#export'));
        const file=await pending;
        assert.equal(file.suggestedFilename(),'blueback-airplane-preflight-practice.json');
        return JSON.parse(await readFile(await file.path(),'utf8'));
      };
      const target=origin+'/casino-floor/specialty-school.html?track=airplane-preflight';
      await page.goto(target);
      await page.waitForURL('**/simulation-lab/practice3d.html?lab=airplane-preflight');
      await page.waitForFunction(()=>window.qaDraws>0&&document.querySelector('#graphics').textContent.includes('3D workspace ready'));
      assert.equal(await page.title(),'Blueback · Aircraft walkaround');
      assert.equal(await page.locator('input[type=radio],form').count(),0);
      const modelEvidence=await page.evaluate(async()=>{
        const {LABS}=await import('/simulation-lab/practice3d-specs.js');
        const {model}=await import('/simulation-lab/practice3d-models.js');
        const {Box3}=await import('/simulation-lab/three.module.js');
        return ['airplane-preflight','cdl'].map(room=>{
          const spec=LABS[room];
          return spec.objects.filter(o=>o.model==='wheel'||o.model==='lamp').map(o=>{
            const group=model(o),name=o.model==='wheel'?'wheel-wear':'split-lens',mark=group.getObjectByName(name);
            const bounds=mark&&new Box3().setFromObject(mark);
            return {id:o.id,geometryCount:mark?.children.length??0,bounds:bounds?{min:bounds.min.toArray(),max:bounds.max.toArray()}:null};
          });
        });
      });
      assert.deepEqual(modelEvidence.map(room=>room.map(x=>x.geometryCount)),baseline?[[0,0],[0,0]]:[[8,6],[0,0]]);
      const finalNetworkCount=requests.length;
      await context.setOffline(true);
      await choose('plane');
      await activate(action);
      await waitStep(0);
      assert.match(await page.locator('#feedback').innerText(),/Select Wing sample/);
      await choose('wing');
      await activate(action);
      await waitStep(1);
      async function capture(id,step){
        await choose(id);
        await activate(page.locator('#focus'));
        for(let i=0;i<2;i++)await activate(page.locator('#zoom-in'));
        await canvas.screenshot({path:output+'/'+variant+'-'+device+'-'+id+'.png'});
        // Confirm picking the focused physical mesh from its rendered center,
        // using the same camera coordinates as the room and no test hooks.
        await choose('plane');
        await canvas.scrollIntoViewIfNeeded();
        const position=await canvas.evaluate(async(el,{id,step})=>{
          const {Vector3,PerspectiveCamera}=await import('/simulation-lab/three.module.js');
          const {LABS}=await import('/simulation-lab/practice3d-specs.js');
          const o=LABS['airplane-preflight'].objects.find(x=>x.id===id),dist=14*.8*.8,r=el.getBoundingClientRect();
          const cam=new PerspectiveCamera(45,r.width/r.height,.1,180);
          cam.position.set(o.x+Math.sin(.55)*dist*.78,dist*.73,o.z+Math.cos(.55)*dist*.78);
          cam.lookAt(o.x,0,o.z);cam.updateMatrixWorld();
          const p=new Vector3(o.x,step===1?.85:.35,o.z).project(cam);
          return {x:r.left+(p.x+1)*.5*r.width,y:r.top+(1-p.y)*.5*r.height};
        },{id,step});
        if(mobile)await page.touchscreen.tap(position.x,position.y);
        else await page.mouse.click(position.x,position.y);
        assert.equal(await object.inputValue(),id,'physical mesh should be picked');
      }
      await capture('wheel',1);
      await activate(action);
      await waitStep(2);
      await activate(action);
      await waitStep(3);
      await choose('tag');
      await activate(action);
      await waitStep(4);
      await capture('light',4);
      await activate(action);
      await waitStep(5);
      await activate(action);
      await waitStep(6);
      const exported=await readExport();
      assert.equal(exported.trainingOnly,true);
      assert.equal(exported.run.completed,true);
      assert.equal(exported.run.step,6);
      assert.deepEqual(exported.run.actions.map(({type,id})=>[type,id]),[['inspect','wing'],['inspect','wheel'],['report','wheel'],['inspect','tag'],['inspect','light'],['report','light']]);
      assert.equal(exported.run.objects.wheel.reported,true);
      assert.equal(exported.run.objects.light.reported,true);
      assert.equal(exported.paper,null);
      assert.deepEqual(Object.keys(exported),['lab','trainingOnly','run','paper']);
      assert.equal(requests.length,finalNetworkCount);
      await page.evaluate(()=>{
        const canvas=document.querySelector('#view'),gl=canvas.getContext('webgl2');
        window.qaContext=gl;window.qaLoss=gl.getExtension('WEBGL_lose_context');window.qaContextEvents=[];
        canvas.addEventListener('webglcontextlost',()=>qaContextEvents.push('lost'));
        canvas.addEventListener('webglcontextrestored',()=>qaContextEvents.push('restored'));
        qaLoss.loseContext();
      });
      await page.waitForFunction(()=>window.qaContextEvents.includes('lost')&&window.qaContext.isContextLost());
      const beforeRestoreDraws=await page.evaluate(()=>window.qaDraws);
      await page.waitForTimeout(450);
      await page.evaluate(()=>window.qaLoss.restoreContext());
      await page.waitForFunction(()=>window.qaContextEvents.includes('restored')&&!window.qaContext.isContextLost(),{},{timeout:10000});
      await page.waitForTimeout(700);
      const afterRestoreDraws=await page.evaluate(()=>window.qaDraws);
      const status=await page.locator('#graphics').innerText();
      const sameAfterLoss=JSON.stringify(await readExport())===JSON.stringify(exported);
      assert(sameAfterLoss);
      assert.deepEqual(errors,[]);
      assert.deepEqual(external,[]);
      assert.deepEqual(networkFailures,[]);
      const row={variant,device,browserVersion:browser.version(),modelEvidence,checkpoints:exported.run.step,
        physicalPicks:2,privateExports:2,networkOfflineDuringExercise:true,sameAfterLoss,drawCallsAtLoss:beforeRestoreDraws,
        drawCallsAfterRestore:afterRestoreDraws,graphicsStatus:status,renderRecovered:afterRestoreDraws>beforeRestoreDraws&&status.includes('3D workspace ready')};
      results.push(row);
      console.log(JSON.stringify(row));
      await context.close();
    }
  }
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  await writeFile(resolve(output,'preflight-browser.json'),JSON.stringify(results,null,2)+'\n');
}
