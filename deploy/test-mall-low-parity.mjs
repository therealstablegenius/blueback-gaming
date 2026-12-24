// Deterministic, actual WebGL pixel/render-work parity for the unchanged low tier.
// Test-only manual animation clock and inactive campaign fixture: not a FPS test.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'),base=resolve(process.env.BASELINE_ASSET_DIR||'../mall-baseline'),out=resolve(process.env.EVIDENCE_DIR||'mall-low-parity');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{const name=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+'/'))throw Error('path');const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profiles={mobile:[390,844,true,2],compact:[320,568,true,1],landscape:[568,320,true,1],low:[960,640,false,1]};
const poses=[[0,2.5,0,0],[3,-4,-Math.PI/2,0],[12.1,-4,-Math.PI/2,0],[0,-403,Math.PI,0],[0,-32,Math.PI/4,.6]];
const results=[];
const alternating=[];
const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
async function setup(browser,profile,version,[width,height,mobile,dpr]){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr,reducedMotion:profile==='desktop'?'no-preference':'reduce',serviceWorkers:'block'});
 await ctx.addInitScript(()=>{
  let queue=[],now=100000;window.requestAnimationFrame=f=>{queue.push(f);return queue.length;};window.cancelAnimationFrame=()=>{};
  window.__mallStep=n=>{for(let i=0;i<n;i++){const callbacks=queue;queue=[];now+=16;for(const cb of callbacks)cb(now);}};
  // Deterministic wall-clock for labels; the render remains real WebGL.
  Date.now=()=>1798038000000;
  let seed=0x12345678;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 });
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))errors.push(m.text());});
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),file=u.pathname.split('/').at(-1);if(u.origin!==origin)return r.abort();if(u.pathname.endsWith('/campaign/pack.json'))return r.fulfill({contentType:'application/json',body:'{"on":false,"signs":[],"banners":[],"videos":[]}'});if(version==='before'&&['howard-mall.js','howard-mall.html','kc-people.js'].includes(file))return r.fulfill({contentType:file.endsWith('.html')?'text/html':'text/javascript',body:await readFile(resolve(base,file),'utf8')});return r.continue();});
 await p.goto(origin+'/casino-floor/howard-mall.html'+(profile==='low'?'?quality=low':''),{waitUntil:'domcontentloaded'});
 // Do not use waitForFunction's default rAF polling: the fixture controls rAF.
 await p.waitForFunction(()=>window.HowardMall&&window.BBCampaign?.pack,{},{polling:100});

 return {ctx,p,errors};
}

try{
 for(const [profile,[width,height,mobile,dpr]] of Object.entries(profiles).filter(([k])=>!process.env.PROFILES||process.env.PROFILES.split(',').includes(k))){
  let expected;
  for(const version of ['before','after']){
   const browser=await launch();
   try{
    const {ctx,p,errors}=await setup(browser,profile,version,[width,height,mobile,dpr]);
    const frames=await p.evaluate(poses=>{
     const {W,eye}=HowardMall,r=W.renderer,gl=r.getContext(),out=[];
     W.hold=true;window.__mallStep(1);
     for(const [x,z,yaw,pitch] of poses){
      Object.assign(eye,{x,z,yaw,pitch});window.__mallStep(20);
      r.render(W.scene,W.camera);gl.finish();
      const pixels=new Uint8Array(r.domElement.width*r.domElement.height*4);
      gl.readPixels(0,0,r.domElement.width,r.domElement.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let h=2166136261;for(const b of pixels)h=Math.imul(h^b,16777619);
      const meshes=[];W.scene.traverse(m=>{if(m.isInstancedMesh&&m.geometry.getAttribute('aGait'))meshes.push(m);});
      let bodyHash=2166136261;for(const m of meshes)for(const a of [m.instanceMatrix,...['aGait','iSkin','iTop','iLeg','iHair'].map(k=>m.geometry.getAttribute(k))])for(const b of new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))bodyHash=Math.imul(bodyHash^b,16777619);
      let raw='';for(let i=0;i<pixels.length;i+=8192)raw+=String.fromCharCode(...pixels.subarray(i,i+8192));
      out.push({pose:[x,z,yaw,pitch],buffer:[r.domElement.width,r.domElement.height],rgbaHash:h>>>0,bodyHash:bodyHash>>>0,rgba:btoa(raw),triangles:r.info.render.triangles,calls:r.info.render.calls,textures:r.info.memory.textures,geometries:r.info.memory.geometries,crowd:meshes.map(m=>m.count)});
     }
     return out;
    },poses);
    assert.deepEqual(errors,[]);
    if(version==='before')expected=frames;
    else for(let i=0;i<frames.length;i++){
     const a=expected[i],b=frames[i],p0=Buffer.from(a.rgba,'base64'),p1=Buffer.from(b.rgba,'base64');
     assert.equal(p0.length,p1.length);
     let changed=0,strong=0,max=0,total=0;for(let k=0;k<p0.length;k++){const d=Math.abs(p0[k]-p1[k]);changed+=Number(d>0);strong+=Number(d>2);max=Math.max(max,d);total+=d;}
     const {rgba:ra,rgbaHash:ha,...stateA}=a,{rgba:rb,rgbaHash:hb,...stateB}=b;
     b.pixelDiff={changedChannels:changed,strongChannels:strong,maxDelta:max,meanAbsDelta:total/p0.length,channelCount:p0.length};
     console.log(JSON.stringify({profile,pose:b.pose,bodyHash:[a.bodyHash,b.bodyHash],pixelDiff:b.pixelDiff}));
     assert.deepEqual(stateA,stateB,profile+' must preserve body buffers and render workload');
     assert.equal(strong,0,profile+' framebuffer differs by >2 channel levels');
    }
    const clean=frames.map(({rgba,...f})=>f);results.push({profile,version,frames:clean,errors});console.log(JSON.stringify(results.at(-1)));
    await ctx.close();
   }finally{await browser.close();}
  }
 }
 // Exact parent and candidate, two contexts in one browser, no live frame
 // loops. Alternate ABBA and BAAB, not a timing-only parent proxy.
 if(!process.env.PROFILES||process.env.PROFILES.split(',').includes('desktop')){
  const browser=await launch();
  try{
   const pages={before:await setup(browser,'desktop','before',[960,640,false,1]),after:await setup(browser,'desktop','after',[960,640,false,1])};
   for(const {p} of Object.values(pages))await p.evaluate(()=>{HowardMall.W.hold=true;window.__mallStep(1);});
   const draw=p=>p.evaluate(()=>{const {W}=HowardMall,r=W.renderer,gl=r.getContext(),px=new Uint8Array(4);const t=performance.now();r.render(W.scene,W.camera);gl.finish();gl.readPixels(480,320,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return {ms:performance.now()-t,triangles:r.info.render.triangles,calls:r.info.render.calls,buffer:[r.domElement.width,r.domElement.height]};});
   for(const pose of poses){
    for(const {p} of Object.values(pages))await p.evaluate(([x,z,yaw,pitch])=>{Object.assign(HowardMall.eye,{x,z,yaw,pitch});window.__mallStep(20);},pose);
    for(const version of ['before','after'])for(let i=0;i<3;i++)await draw(pages[version].p);
    const data={pose,before:[],after:[]};
    for(const order of [['before','after','after','before'],['after','before','before','after'],['before','after','after','before']]){
     for(const version of order){await draw(pages[version].p);data[version].push(await draw(pages[version].p));}
    }
    alternating.push(data);console.log(JSON.stringify(data));
   }
   for(const {errors,ctx} of Object.values(pages)){assert.deepEqual(errors,[]);await ctx.close();}
  }finally{await browser.close();}
 }
}finally{await writeFile(out+'/parity.json',JSON.stringify({method:'manual deterministic animation steps in actual built Chromium WebGL; full RGBA framebuffer FNV-1a hash, no timing claim; identical empty campaign fixture; desktop exact independent pages alternating synchronized one-pixel readback',results,alternating},null,2));server.close();}
