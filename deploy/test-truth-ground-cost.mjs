// Isolated material cost probe: one ground plane, fixed camera, software WebGL.
// This does not establish whole-game GPU frame pacing or real-device FPS.
import { resolve } from 'node:path';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const [w,h,low] of [[960,540,false],[390,844,true]]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});
  try{
   const page=await ctx.newPage();
   await page.route(origin+'/perf-fixture',r=>r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><title>Local material probe</title>'}));
   await page.goto(origin+'/perf-fixture');
   const result=await page.evaluate(async ({w,h,low,samplerStudy})=>{
    const T=await import('/casino-floor/three.module.js');
    const L=await import('/casino-floor/truth-ave-realism.js');
    const R=new T.WebGLRenderer({antialias:!low});R.setSize(w,h);document.body.appendChild(R.domElement);
    const gl=R.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
    const S=new T.Scene(),C=new T.PerspectiveCamera(75,w/h,.08,1600);
    C.position.set(0,1.75,0);C.rotation.x=-.36;
    S.add(new T.HemisphereLight(0xbddcff,0x403c31,1.1));
    const sun=new T.DirectionalLight(0xffeee0,2.1);sun.position.set(10,25,12);S.add(sun);
    // Same 4 km bounds and actual ground tier geometry. No other game systems.
    const beforeGeo=new T.PlaneGeometry(4000,4000,1,1);
    const beforeMat=new T.MeshStandardMaterial({color:0x162b20,roughness:.92,metalness:.02});
    const candidateGeo=L.colorKansasGround(new T.PlaneGeometry(4000,4000,low?24:48,low?24:48));
    const afterMat=new T.MeshStandardMaterial({...L.createKansasGroundTextures(low),vertexColors:true,roughness:.93,metalness:0});
    afterMat.normalScale.setScalar(.75);
    // Optional optimization experiment, not the shipping candidate.
    if(samplerStudy)for(const t of [afterMat.map,afterMat.normalMap])if(t){t.anisotropy=1;t.minFilter=T.LinearMipmapNearestFilter;t.needsUpdate=true}
    const meshes=[new T.Mesh(beforeGeo,beforeMat),new T.Mesh(candidateGeo,afterMat)];
    for(const m of meshes)m.rotation.x=-Math.PI/2;
    const pixel=new Uint8Array(4);
    const draw=i=>{S.remove(meshes[1-i]);S.add(meshes[i]);R.render(S,C);gl.readPixels(Math.floor(w/2),Math.floor(h/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);gl.finish();};
    for(let i=0;i<5;i++){draw(0);draw(1)}
    const values=[[],[]];
    // Alternate render order to reduce drift; readPixels + gl.finish provide a synchronous readback.
    for(let j=0;j<20;j++)for(const i of j%2?[1,0]:[0,1]){const t=performance.now();draw(i);values[i].push(performance.now()-t)}
    const stats=v=>{v.sort((a,b)=>a-b);return {median:(v[9]+v[10])/2,p95:v[18],samplesMs:v}};
    return {resolution:[w,h],low,samplerStudy,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',before:stats(values[0]),after:stats(values[1]),samplesPerVariant:20};
   },{w,h,low,samplerStudy:process.env.SAMPLER_STUDY==='1'});
   console.log(JSON.stringify(result));
  }finally{await ctx.close()}
 }
}finally{await browser.close();server.close()}
