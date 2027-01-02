// Actual title HTML/CSS/Three and source. No production/network/API writes.
// Uninstrumented actual input smoke, then test-only exposed step for paired repeatable gameplay states.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root=resolve(process.argv[2]),out=resolve(process.argv[3]);await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const files=new Set(['cave-kit.html','cave-kit.css','cave-kit.js','three.module.js']);
const server=createServer(async(req,res)=>{
 try{
  const p=new URL(req.url,'http://localhost').pathname.split('/').filter(Boolean);
  const [variant,mode,file]=p;
  if(req.method!=='GET'||!['before','after'].includes(variant)||!['normal','fixed'].includes(mode)||!files.has(file)){res.writeHead(404).end();return;}
  let data=await readFile(resolve(root,variant,file));
  if(mode==='fixed'&&file==='cave-kit.js'){
   const source=data.toString(),end='\nanimate();';
   assert.ok(source.trimEnd().endsWith(end.trimStart()));
   data=source.replace(/\nanimate\(\);\s*$/, `\nglobalThis.__caveQA={THREE,scene,camera,renderer,step,playerGroup,state,rappel,eelGroup,eelSegs,eelGeo,eelEyes,keys,waterLevelY};\nstep(0);\n`);
  }
  res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-store'}).end(data);
 }catch(e){res.writeHead(500).end(String(e))}
});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rows=[];
try{
for(const profile of [{name:'desktop',width:960,height:600,touch:false,quality:'auto'},{name:'touch',width:390,height:844,touch:true,quality:'low'}]){
 for(const variant of ['before','after']){
  const {name,width,height,touch,quality}=profile;
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[],httpErrors=[],blocked=[];
  try{
   const page=await ctx.newPage();page.setDefaultTimeout(30000);
   page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE',String(e));});
   page.on('console',m=>{if(/shader error|GL_INVALID|WebGLProgram/i.test(m.text()))errors.push(m.text());});
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))httpErrors.push([r.status(),r.url()]);});
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue(): (blocked.push(r.request().url()),r.abort()));
   await page.addInitScript(()=>{let n=8913;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);});
   const btn=key=>page.locator('button[data-code="'+key+'"]');
   const cdp=touch?await ctx.newCDPSession(page):null;
   const down=async key=>{
    if(touch){const b=await btn(key).boundingBox();assert.ok(b);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});}
    else await page.keyboard.down(key);
   };
   const up=async key=>{if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up(key)};
   const rope=async()=>{if(touch){await page.waitForTimeout(250);await btn('KeyE').tap();}else await page.keyboard.press('KeyE')};
   const goto=mode=>page.goto(origin+'/'+variant+'/'+mode+'/cave-kit.html?quality='+quality,{waitUntil:'domcontentloaded',timeout:90000});
   console.log('BOOT',name,variant,'normal');
   await goto('normal');await page.locator('#stage canvas').waitFor();
   await page.waitForFunction(()=>document.getElementById('prompt').textContent.includes('Rope to attach'));
   await down('KeyW');try{await page.locator('#prompt').waitFor({state:'visible',timeout:12000});}finally{await up('KeyW')}
   await rope();if(touch&&!(await page.locator('#mode-badge').textContent()).includes('RAPPELLING')){await page.waitForTimeout(400);}
   await page.waitForFunction(()=>document.getElementById('mode-badge').textContent.includes('RAPPELLING'),null,{timeout:12000});
   console.log('LIVE INPUT SMOKE',name,variant,'RAPPELLING');
   await goto('fixed');await page.waitForFunction(()=>!!window.__caveQA);
   const step=async(n=1,dt=.05)=>page.evaluate(([n,dt])=>{for(let i=0;i<n;i++)__caveQA.step(dt)},[n,dt]);
   const snap=()=>page.evaluate(()=>{const q=__caveQA;return {p:q.playerGroup.position.toArray(),oxygen:q.state.oxygen,stun:q.state.stunTimer,time:q.state.time,rappel:q.rappel.active,length:q.rappel.length,mode:document.getElementById('mode-badge').textContent,oxygenHUD:document.getElementById('o2-val').textContent,done:getComputedStyle(document.getElementById('done')).display,keys:Object.fromEntries(Object.entries(q.keys).filter(([,v])=>v))}});
   let initial=await snap();
   await down('KeyW');await step(6);await up('KeyW');let ledge=await snap();
   assert.ok(ledge.p[2]<initial.p[2]-.5);
   await rope();await step();let attached=await snap();assert.ok(attached.rappel);assert.match(attached.mode,/RAPPELLING/);
   await down('KeyS');await step(10);await up('KeyS');let descent=await snap();assert.ok(descent.length>attached.length);
   await rope();await step(1,0);assert.equal((await snap()).rappel,false);
   // Same existing flooded pocket, bounded test setup avoids lengthy full-path traversal;
   // movement, swim/current, shock and oxygen logic are actual original title code.
   await page.evaluate(()=>{let q=__caveQA;q.playerGroup.position.set(0,-2.5,-48);q.state.velY=0;q.state.oxygen=100;q.state.stunTimer=0;q.state.time=0;});
   await down('KeyW');await step(10);await up('KeyW');const swim=await snap();
   assert.match(swim.mode,/SWIMMING/);assert.ok(swim.p[2]<-48);assert.ok(swim.oxygen<100);
   const poses=await page.evaluate(()=>{
    const q=__caveQA,T=q.THREE,rows=[];
    for(let i=0;i<12;i++){
     q.state.time=i/12*2*Math.PI/1.5;q.playerGroup.position.set(-2.5,-2.5,-49);q.state.stunTimer=1;q.state.velY=0;q.step(0);
     q.eelGroup.updateMatrixWorld(true);
     const a=q.state.time*1.5,heading=new T.Vector3(0,0,-1).applyQuaternion(q.eelGroup.quaternion),tangent=new T.Vector3(Math.cos(a),0,-Math.sin(a));
     const gl=q.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
     const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(q.camera.projectionMatrix,q.camera.matrixWorldInverse));
     const eyesRendered=q.eelEyes.filter(e=>frustum.intersectsObject(e)).length,eyeTris=q.eelEyes[0].geometry.index.count/3;
     rows.push({dot:heading.dot(tangent),center:q.eelGroup.position.toArray(),localTail:q.eelSegs.map(s=>s.position.toArray()),localVertices:Array.from(q.eelGeo.attributes.position.array),indices:q.eelGeo.index.count,eyes:q.eelEyes.map(e=>e.position.toArray()),eyesRendered,eyeTris,calls:q.renderer.info.render.calls,tris:q.renderer.info.render.triangles,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)});
    }return rows;
   });
   for(const row of poses)assert.ok(variant==='after'?row.dot>1-1e-8:row.dot<-1+1e-8);
   // Matched actual title scene inspection with an identical camera, not a standalone asset.
   const image=await page.evaluate(()=>{let q=__caveQA;q.state.time=0;q.playerGroup.position.set(-2.5,-2.5,-49);q.step(0);q.camera.position.set(3,-.4,-48.5);q.camera.lookAt(q.eelGroup.position);q.renderer.render(q.scene,q.camera);return {data:q.renderer.domElement.toDataURL('image/jpeg',.92),calls:q.renderer.info.render.calls,tris:q.renderer.info.render.triangles}});
   await writeFile(out+'/'+name+'-'+variant+'-eel.jpg',Buffer.from(image.data.split(',')[1],'base64'));delete image.data;
   await page.evaluate(()=>{const q=__caveQA;q.state.time=0;q.state.oxygen=100;q.state.stunTimer=0;q.state.velY=0;q.playerGroup.position.set(0,-2.5,-52);q.step(0)});
   const shock=await snap();assert.equal(shock.oxygen,85);assert.equal(shock.stun,1);
   await step(1,0);const noRepeat=await snap();assert.equal(noRepeat.oxygen,85);
   await page.evaluate(()=>{const q=__caveQA;q.playerGroup.position.set(-2.5,-2.5,-49);q.state.oxygen=.01;q.state.stunTimer=0;q.state.velY=0;q.step(.05)});
   const respawn=await snap();assert.deepEqual(respawn.p,[0,1.5,-35]);assert.equal(respawn.oxygen,100);
   await page.evaluate(()=>{const q=__caveQA;q.playerGroup.position.set(0,0,-77);q.step(0)});
   const goal=await snap();assert.equal(goal.done,'flex');
   assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);assert.deepEqual(blocked,[]);
   const row={profile:name,variant,normal:'rappel input verified',initial,ledge,attached,descent,swim,shock,noRepeat,respawn,goal,poses,image,errors,httpErrors};
   rows.push(row);await writeFile(out+'/results.json',JSON.stringify(rows,null,2));console.log('PASS',name,variant,'dots',poses[0].dot,poses[11].dot,'draws/tris',image.calls,image.tris,'oxygen',swim.oxygen,'shock',shock.oxygen);
  }finally{await ctx.close()}
 }
}
for(const name of ['desktop','touch']){
 const a=rows.find(r=>r.profile===name&&r.variant==='before'),b=rows.find(r=>r.profile===name&&r.variant==='after');
 for(const key of ['initial','ledge','attached','descent','swim','shock','noRepeat','respawn','goal','image']) assert.deepEqual(a[key],b[key],name+' '+key);
 for(let i=0;i<12;i++){
  const {dot:old,calls:oldCalls,tris:oldTris,eyesRendered:oldEyes,...x}=a.poses[i];
  const {dot:newDot,calls:newCalls,tris:newTris,eyesRendered:newEyes,...y}=b.poses[i];
  assert.deepEqual(x,y,name+' local geometry/state parity '+i);
  // Rotating the existing eye meshes may move one across the camera frustum.
  // Budget changes must exactly match the existing eye culling, not new geometry.
  assert.equal(newCalls-oldCalls,newEyes-oldEyes,name+' visibility-only draw parity '+i);
  assert.equal(newTris-oldTris,(newEyes-oldEyes)*x.eyeTris,name+' visibility-only triangle parity '+i);
 }
 assert.equal(Math.max(...a.poses.map(p=>p.calls)),Math.max(...b.poses.map(p=>p.calls)));
 assert.equal(Math.max(...a.poses.map(p=>p.tris)),Math.max(...b.poses.map(p=>p.tris)));
}
}finally{await browser.close();server.close()}
