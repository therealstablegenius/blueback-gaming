// Original London authored facade maps, real WebGL, isolated metric block test.
// Both variants import the built runtime module; no user data or external media.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { cpus } from 'node:os';
const base=process.env.BASELINE_ASSET_DIR;
assert.ok(base,'BASELINE_ASSET_DIR required');
const out=resolve(process.env.EVIDENCE_DIR||'london-evidence');await mkdir(out,{recursive:true});
const before=await readFile(resolve(base,'london-environment.js'),'utf8');
const root=resolve(process.env.BUILD_DIR||'dist-casino');
let version='before';
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/fixture'){res.setHeader('content-type','text/html');return res.end('<!doctype html><meta charset=utf-8><body style="margin:0"></body>');}
 if(!path.startsWith('/casino-floor/')){res.writeHead(404);return res.end();}
 try{let body=path.endsWith('/london-environment.js')&&version==='before'?before:await readFile(resolve(root,'.'+path));
 res.setHeader('content-type',path.endsWith('.js')?'text/javascript':path.endsWith('.jpg')?'image/jpeg':'application/octet-stream');res.end(body);}
 catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const data=[];
try{
for(const low of [false,true])for(version of ['before','after']){
 const profile=low?'low':'full',ctx=await browser.newContext({viewport:{width:480,height:408},deviceScaleFactor:1,isMobile:low,hasTouch:low,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await ctx.newPage(),errors=[],bad=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)bad.push(r.url());});
 await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await page.goto(origin+'/fixture');
 const result=await page.evaluate(async({low})=>{
  const THREE=await import('/casino-floor/three.module.js'),{installLondonEnvironment}=await import('/casino-floor/london-environment.js');
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0f172a);
  const group=new THREE.Group();scene.add(group);
  const geo=new THREE.BoxGeometry(1,1,1);geo.translate(0,.5,0);
  const mat=new THREE.MeshLambertMaterial({color:0x888888}),box=new THREE.InstancedMesh(geo,mat,1);
  const b={x:0,z:0,w:24,h:20.4,d:18};box.setMatrixAt(0,new THREE.Matrix4().makeScale(b.w,b.h,b.d));box.instanceMatrix.needsUpdate=true;group.add(box);
  // Far from artificial spawn: no near prop/GLB swaps, same actual facade module.
  const atlas={worldGroup:group,mats:{asphalt:{},sidewalk:{}},_waypoints:[{worldPos:{x:1000,z:1000}}],londonBlockBatches:[{key:'brick',list:[b],mesh:box}],roadSegments:[]};
  const kit=await installLondonEnvironment(atlas,{low,wet:false});kit.tick({position:new THREE.Vector3(0,10,40)},1);
  scene.add(new THREE.AmbientLight(0xffffff,.8));const light=new THREE.DirectionalLight(0xffffff,1.5);light.position.set(0,30,40);scene.add(light);
  const r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(480,408);r.setPixelRatio(1);document.body.appendChild(r.domElement);
  const c=new THREE.OrthographicCamera(-12,12,10.2,-10.2,.1,100);c.position.set(0,10.2,40);c.lookAt(0,10.2,0);
  const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const pixels=()=>{const p=new Uint8Array(480*408*4);gl.readPixels(0,0,480,408,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};
  function score(p,dx,dy){let s=0,n=0;for(let y=4;y<408-dy-4;y++)for(let x=4;x<480-dx-4;x++)for(let j=0;j<3;j++){s+=Math.abs(p[(y*480+x)*4+j]-p[((y+dy)*480+x+dx)*4+j]);n++;}return s/n;}
  const samples=[];for(let i=0;i<12;i++){const t=performance.now();r.render(scene,c);gl.finish();pixels();if(i>=2)samples.push(performance.now()-t);}
  const p=pixels(),front={mae120:score(p,120,0),mae204:score(p,0,204),mae240:score(p,240,0),png:r.domElement.toDataURL('image/png'),calls:r.info.render.calls,triangles:r.info.render.triangles};
  c.left=-9;c.right=9;c.updateProjectionMatrix();c.position.set(40,10.2,0);c.lookAt(0,10.2,0);r.render(scene,c);gl.finish();const q=pixels();
  const side={mae160:score(q,160,0),mae204:score(q,0,204),png:r.domElement.toDataURL('image/png')};
  c.left=-12;c.right=12;c.top=9;c.bottom=-9;c.updateProjectionMatrix();c.position.set(0,50,0);c.up.set(0,0,-1);c.lookAt(0,0,0);r.render(scene,c);const roof=r.domElement.toDataURL('image/png');
  return {front,side,roof,samples,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',material:box.material.type,tex:[box.material.map.image.width,box.material.emissiveMap.image.width],memory:r.info.memory};
 },{low});
 for(const k of ['front','side']){await writeFile(resolve(out,profile+'-'+version+'-'+k+'.png'),Buffer.from(result[k].png.split(',')[1],'base64'));delete result[k].png;}
 await writeFile(resolve(out,profile+'-'+version+'-roof.png'),Buffer.from(result.roof.split(',')[1],'base64'));delete result.roof;
 assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);data.push({profile,version,browser:browser.version(),cpu:cpus()[0]?.model,resolution:[480,408],...result});
 await ctx.close();
}
for(const profile of ['low','full']){
 const a=data.find(x=>x.profile===profile&&x.version==='before'),b=data.find(x=>x.profile===profile&&x.version==='after');
 for(const face of ['front','side']){const metric=face==='front'?'mae120':'mae160';assert.ok(b[face][metric]<a[face][metric]/3,profile+' '+face+' horizontal repeat');assert.ok(b[face].mae204<a[face].mae204/3,profile+' '+face+' vertical repeat');}
 assert.equal(a.front.calls,b.front.calls);assert.equal(a.front.triangles,b.front.triangles);
 assert.deepEqual(await readFile(resolve(out,profile+'-before-roof.png')),await readFile(resolve(out,profile+'-after-roof.png')),'unchanged roof');
}
console.log(JSON.stringify(data,null,2));await writeFile(resolve(out,'metric-fixture.json'),JSON.stringify(data,null,2)+'\n');
}finally{await browser.close();await new Promise(r=>server.close(r));}
