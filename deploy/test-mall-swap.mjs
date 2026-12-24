// Diagnostic only: same-document, alternate exact transform sets and visual
// paths of the current Mall patch; no comparison hook in production files.
// Run against built candidate after test-mall-visual.mjs (actual parent pages).
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {cpus} from 'node:os';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino'),out=resolve(process.env.EVIDENCE_DIR||'mall-swap');
await mkdir(out,{recursive:true});
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
let mall=await readFile(root+'/casino-floor/howard-mall.js','utf8');
const guard='if(Math.abs(right)>depth*tanH+marginH || Math.abs(up)>depth*tanV+marginV) return;';
assert(mall.includes(guard));
mall=mall.replace(guard,'if(!window.__mallParentProxy && (Math.abs(right)>depth*tanH+marginH || Math.abs(up)>depth*tanV+marginV)) return;');
mall=mall.replace('if(d)m.count=', 'if(d && !window.__mallParentProxy)m.count=');
mall=mall.replace('const useFar=d>(lod[i]?cutoff-2:cutoff+2);','const useFar=!window.__mallParentProxy && d>(lod[i]?cutoff-2:cutoff+2);');
mall+=`
const swapFloor=scene.children.find(m=>m.geometry?.type==='PlaneGeometry'&&m.material?.vertexColors);
const floorAfter=swapFloor.geometry,materialAfter=swapFloor.material,floorParent=new THREE.PlaneGeometry(16,len+10),materialParent=materialAfter.clone();materialParent.vertexColors=false;
const swaps=cells.filter(m=>m.material===brass||m.material===dark).map(mesh=>{
 const arr=mesh.instanceMatrix.array,after=arr.slice(),parent=new Float32Array(arr.length);let count=0;
 const full=mesh.userData.mallDetail?.full??mesh.count;
 for(let i=0;i<full;i++){const o=i*16,w=arr[o];const added=mesh.material===brass?[.09,3.62].some(v=>Math.abs(w-v)<.0001):Math.abs(w-3.68)<.0001;
 if(!added)parent.set(arr.subarray(o,o+16),16*count++);}
 return {mesh,after,parent,count,full};
});
window.__mallSwap=(parent)=>{
 window.__mallParentProxy=parent;swapFloor.geometry=parent?floorParent:floorAfter;swapFloor.material=parent?materialParent:materialAfter;
 for(const s of swaps){s.mesh.instanceMatrix.array.set(parent?s.parent:s.after);s.mesh.count=parent?s.count:s.full;s.mesh.instanceMatrix.needsUpdate=true;s.mesh.computeBoundingSphere();}
 contact.visible=!parent;moveFolk(0);cullCells();
};
`;
const server=createServer(async(req,res)=>{try{
 const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if(!path.startsWith(root+'/'))throw Error('path');
 const body=path.endsWith('/casino-floor/howard-mall.js')?mall:await readFile(path);
 res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'});res.end(body);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const result=[];
try{
 // The new fidelity path now exists only on desktop. The separate low-parity
 // test verifies unchanged coarse/explicit-low render work.
 for(const profile of (process.env.PROFILES||'desktop').split(',')){
  assert.equal(profile,'desktop','diagnostic swap applies only to the desktop fidelity tier');
  const [width,height,mobile,dpr]=({desktop:[960,640,false,1],mobile:[390,844,true,2],compact:[320,568,true,1],landscape:[568,320,true,1],low:[960,640,false,1]})[profile];
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try{
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:dpr,reducedMotion:'reduce',serviceWorkers:'block'});
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID/i.test(m.text()))errors.push(m.text());});
   await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
   await page.goto(origin+'/casino-floor/howard-mall.html'+(profile==='low'?'?quality=low':''),{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__mallSwap&&HowardMall.W.renderer.domElement.width>0);
   await page.evaluate(()=>HowardMall.W.hold=true);
   for(const [name,x,z,yaw] of [['concourse',0,2.5,0],['storefront',3,-4,-Math.PI/2],['store',12.1,-4,-Math.PI/2],['farEnd',0,-403,Math.PI]]){
    await page.evaluate(([x,z,yaw])=>Object.assign(HowardMall.eye,{x,z,yaw,pitch:0}),[x,z,yaw]);
    await page.waitForFunction(([x,z,yaw])=>{const c=HowardMall.W.camera;return Math.abs(c.position.x-x)<.01&&Math.abs(c.position.z-z)<.01&&Math.abs(c.rotation.y-yaw)<.01},[x,z,yaw]);
    const data=await page.evaluate(()=>{
     const {W}=HowardMall,r=W.renderer,gl=r.getContext(),px=new Uint8Array(4),results={parent:[],candidate:[]},stats={};
     const draw=()=>{const t=performance.now();r.render(W.scene,W.camera);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t;};
     // Warm both material/geometry paths first; alternate ABBA BAAB to
     // distribute shared-host drift. Swap time excluded (diagnostic only).
     for(const b of [true,false]){window.__mallSwap(b);draw();draw();}
     for(const b of [true,false,false,true,false,true,true,false]){
      window.__mallSwap(b);draw();const key=b?'parent':'candidate';results[key].push(draw());
      stats[key]={triangles:r.info.render.triangles,calls:r.info.render.calls};
     }
     return {buffer:[r.domElement.width,r.domElement.height],...results,stats};
    });
    result.push({profile,name,...data});console.log(JSON.stringify(result.at(-1)));
   }
   assert.deepEqual(errors,[]);await ctx.close();
  }finally{await browser.close();}
 }
}finally{await writeFile(out+'/swap.json',JSON.stringify({cpu:cpus()[0]?.model,method:'test-only geometry/material/visibility restoration in candidate page; actual full-parent page counters independently checked; alternating ABBA BAAB, warm draw then blocking readback, not FPS',result},null,2));server.close();}
