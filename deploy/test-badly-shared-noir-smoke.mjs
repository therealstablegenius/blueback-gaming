// Actual isolated built pages: other trilogy openings and Badly Broken's first chapter.
// Run after npm run build:casino. No production state, external network or camera access.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'), out=resolve(process.env.EVIDENCE_DIR||'noir-story-evidence');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{try{const name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+'/'))throw Error('path');const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const results=[];
try{
for(const [profile,viewport,mobile] of [['desktop',{width:960,height:640},false],['portrait',{width:390,height:844},true]]){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 for(const [name,path,game,goal] of [['salt1','black-salt.html?part=1','Salt','Four things'],['salt2','black-salt.html?part=2','Salt','The field'],['salt3','black-salt.html?part=3','Salt','The loop mile'],['badly1','badly-broken.html','Badly','Keep the batch alive']]){
  const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
  try{
  await ctx.addInitScript(()=>{window.__cameraRequests=0;HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__cameraRequests++;return Promise.reject(Error('camera denied by test'));};});
  const page=await ctx.newPage(),errors=[],failed=[],external=[],shader=[];
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))shader.push(m.text());});page.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push(r.url());});
  await page.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  await page.goto(origin+'/casino-floor/'+path,{waitUntil:'domcontentloaded'});await page.waitForFunction(g=>window[g]?.W?.renderer,game);
  const preview=await page.evaluate(g=>{const {W}=window[g];W.renderer.render(W.scene,W.camera);let n=0;W.scene.traverse(o=>{if(o.isInstancedMesh)n++;});return {batches:n,calls:W.renderer.info.render.calls};},game);
  assert(preview.calls>0);
  await page.evaluate(g=>window[g].W.hold=true,game);await page.locator('#enter').click();await page.waitForSelector('#talk:not([hidden])');
  const line=await page.locator('#line').innerText();assert(line.trim().length>5);assert((await page.locator('#hud').innerText()).includes(goal));
  await page.evaluate(g=>{const {W}=window[g];W.renderer.render(W.scene,W.camera);W.hold=false;},game);
  await page.screenshot({path:out+'/'+profile+'-'+name+'.jpg',type:'jpeg',quality:85,timeout:90000});
  await page.locator('#picks button').first().click();
  const camera=await page.evaluate(()=>window.__cameraRequests);assert.equal(camera,0);
  assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(failed,[]);assert.deepEqual(external,[]);
  const data={profile,name,goal,line,preview,camera,errors,shader,failed,external};
  if(name==='badly1'){
    // Deterministic source-level contract using actual Three module, not a mock.
    const contract=await page.evaluate(async()=>{
      const N=await import('./noir-models.js'),{THREE,LOW}=await import('./walk-kit.js');
      const geometry=new THREE.BoxGeometry(2,4,2),material=new THREE.MeshStandardMaterial(),original=new THREE.InstancedMesh(geometry,material,80);
      const m=new THREE.Matrix4(),originalRows=[];
      for(let i=0;i<80;i++){m.makeTranslation((i%5)-2,2,-30*i);original.setMatrixAt(i,m);originalRows.push(m.toArray().join(','));}
      const group=N.noirCells(original,60,true);
      const rows=[],cellBounds=[];group.traverse(child=>{if(child.isInstancedMesh){for(let i=0;i<child.count;i++){child.getMatrixAt(i,m);rows.push(m.toArray().join(','));}cellBounds.push([child.boundingSphere.center.z,child.boundingSphere.radius]);}});
      const same=JSON.stringify(rows.sort())===JSON.stringify(originalRows.sort());
      const views=[0,-240,-760,-1080].map(z=>{N.noirFogCull(group,z,0.012);return {z,visible:group.children.filter(p=>p.visible).length,unsafe:group.children.filter(p=>!p.visible&&Math.abs(z-p.boundingSphere.center.z)-p.boundingSphere.radius<=3.5/0.012).length};});
      const rv=N.chaseRV({lit:false}),old=N.rv({lit:false}),bounds=new THREE.Box3().setFromObject(rv),oldBounds=new THREE.Box3().setFromObject(old);
      let invalid=0,meshes=0;rv.traverse(o=>{if(!o.isMesh)return;meshes++;const a=o.geometry.attributes;for(const attr of [a.position,a.normal,a.uv])if(!attr||!Array.from(attr.array).every(Number.isFinite))invalid++;if(o.geometry.index&&o.geometry.index.array.some(i=>i>=a.position.count))invalid++;});
      group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});geometry.dispose();material.dispose();
      for(const v of [rv,old])v.traverse(o=>o.geometry?.dispose());
      return {same,cells:cellBounds.length,views,low:LOW,bounds:[bounds.min.toArray(),bounds.max.toArray()],oldBounds:[oldBounds.min.toArray(),oldBounds.max.toArray()],invalid,meshes};
    });
    assert(contract.same);assert.equal(contract.invalid,0);assert(contract.views.every(a=>a.unsafe===0&&a.visible<contract.cells&&a.visible>0));data.contract=contract;
  }results.push(data);console.log(JSON.stringify(data));
  }finally{await ctx.close();}
 }
 }finally{await browser.close();}
}
}finally{await writeFile(out+'/story-smoke.json',JSON.stringify({method:'actual local built page preview and first dialogue; pointer lock stub, no camera, no production',results},null,2));server.close();}
