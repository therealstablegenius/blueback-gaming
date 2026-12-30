// Paired read-only loopback game fixtures; never deploy or request camera access.
import { chromium } from '../../engine/axiom/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, sep, extname } from 'node:path';
import assert from 'node:assert/strict';
const out=resolve(process.argv[2]||'salt-evidence');
mkdirSync(out,{recursive:true});
const baseSHA='a17914d6b1c4fc7dc78e980da99390e6ba3d6b2b';
const floor=resolve('axiom0-casino/floor'), changed='axiom0-casino/floor/black-salt.js';
const old=execFileSync('git',['show',baseSHA+':'+changed]);
const three=resolve('engine/axiom/node_modules/three/build/three.module.js');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.jpg':'image/jpeg'};
const server=createServer((req,res)=>{
 const [_,version,...parts]=new URL(req.url,'http://localhost').pathname.split('/');
 if(!['parent','candidate'].includes(version)||!['GET','HEAD'].includes(req.method)){res.writeHead(403);return res.end();}
 const rel=parts.join('/'), file=rel==='three.module.js'?three:resolve(floor,rel);
 if(file!==three&&!file.startsWith(floor+sep)){res.writeHead(403);return res.end();}
 if(version==='parent'&&rel==='black-salt.js'){res.writeHead(200,{'Content-Type':types['.js'],'Content-Length':old.length});return res.end(req.method==='HEAD'?undefined:old);}
 try{const st=statSync(file);if(!st.isFile())throw Error('not file');res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':st.size});if(req.method==='HEAD')res.end();else createReadStream(file).pipe(res);}catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port, result=[];
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const v of ['parent','candidate'])for(const touch of [false,true]){
  const name=v+'-'+(touch?'touch':'desktop'), r={name,errors:[],external:[],failedResponses:[]};
  result.push(r);
  const ctx=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:720},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  try{
   await ctx.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base+'/'))return route.continue();r.external.push(url);return route.abort();});
   const p=await ctx.newPage();
   p.on('pageerror',e=>r.errors.push(String(e)));
   p.on('console',m=>{if(m.type()==='error')r.errors.push(m.text())});
   p.on('response',response=>{if(response.status()>=400)r.failedResponses.push([response.status(),response.url()])});
   await p.goto(base+'/'+v+'/black-salt.html?part=3&kit=off',{waitUntil:'load',timeout:60000});
   await p.waitForFunction(()=>window.Salt?.PART===3,{},{timeout:60000});
   const press=async selector=>{const b=p.locator(selector);await b.waitFor({state:'visible',timeout:45000});if(touch)await b.tap();else await b.click();};
   await press('#enter');
   await p.waitForFunction(()=>window.Salt.g.loop?.laps===1&&document.querySelector('#picks button'),{},{timeout:60000});
   for(let i=0;i<4;i++){await press('#picks button');await p.waitForTimeout(125);}
   await p.waitForFunction(()=>document.querySelector('#talk').hidden && !window.Salt.W.held,{},{timeout:45000});
   r.initial=await p.evaluate(()=>({x:Salt.g.w.x,z:Salt.g.w.z,phase:Salt.g.chapter,webgl:Salt.W.renderer.getContext().isContextLost()===false}));
   assert.equal(r.initial.phase,0);assert.ok(r.initial.webgl);
   await p.evaluate(()=>{Salt.g.fast=4;});
   const x=r.initial.x;
   if(touch){
    const b=await p.locator('[data-k="KeyA"]').boundingBox();assert.ok(b);
    const cdp=await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
    try{await p.waitForFunction(x=>Math.abs(Salt.g.w.x-x)>.2,x,{timeout:15000});}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   }else{
    await p.keyboard.down('a');
    try{await p.waitForFunction(x=>Math.abs(Salt.g.w.x-x)>.2,x,{timeout:15000});}
    finally{await p.keyboard.up('a');}
   }
   r.moved=await p.evaluate(x=>Math.abs(Salt.g.w.x-x),x);
   assert.ok(r.moved>.2);
   // Fixture-only distance jump/staged clue; the game still applies its ordinary
   // RAF, route decision, dress and wrap. Pure loop/RNG regression runs separately.
   await p.evaluate(()=>{
    const L=Salt.g.loop, original=L.next;
    L.next=function(){original.call(this);this.change=this.laps===2?Salt.C.CHANGES.find(c=>c.id==='lamp'):null;return this.change;};
    Salt.g.fast=1;
   });
   async function snapshot(label){
    const value=await p.evaluate(async(version)=>{
     const T=await import('./three.module.js');const {W,g}=Salt;
     const groups=[];W.scene.traverse(q=>{if(q.userData.ms&&q.userData.boards&&q.userData.bulb)groups.push(q)});
     groups.sort((a,b)=>a.position.z-b.position.z);
     const state=groups.map(q=>{
      const bulb=q.userData.bulb;
      const lamp=q.userData.lighting?.pole||q.children.find(c=>c.position.x===-6&&c.position.z===-330);
      const lens=q.userData.lighting?.lens||lamp.children.find(c=>c.isMesh&&c.material.isMeshBasicMaterial);
      const box=new T.Box3().setFromObject(lamp);
      let triangles=0,meshes=0;lamp.traverse(c=>{if(c.isMesh){meshes++;triangles+=(c.geometry.index?.count??c.geometry.attributes.position.count)/3;}});
      const light=bulb.getWorldPosition(new T.Vector3()),center=lens.getWorldPosition(new T.Vector3());
      return {setZ:q.position.z,point:bulb.intensity,material:lens.material.type,color:lens.material.color.getHex(),emissive:lens.material.emissiveIntensity??null,
       extent:box.getSize(new T.Vector3()).toArray(),ground:box.min.y,meshes,triangles,light:light.toArray(),center:center.toArray(),other:[q.userData.h.userData.window.material.color.getHex(),q.userData.nag.visible,...q.userData.boards.map(x=>x.visible),...q.userData.ms.map(x=>x.visible)]};
     });
     W.hold=true; // frame loop still ticks, but don't replace the diagnostic view.
     // Same camera relative to the k=0 authored pole, same real scene/render path.
     const camera=new T.PerspectiveCamera(50,W.camera.aspect,0.08,760);
     camera.position.set(-1.8,4.7,-323);camera.lookAt(-4.5,5.4,-330);camera.updateProjectionMatrix();
     W.renderer.render(W.scene,camera);
     return {lap:g.loop.laps,clue:g.loop.change?.id||null,state,device:{draws:W.renderer.info.render.calls,triangles:W.renderer.info.render.triangles}};
    },v);
    await p.locator('#view').screenshot({path:resolve(out,name+'-'+label+'.png'),timeout:30000});
    await p.evaluate(()=>{Salt.W.hold=false;});
    return value;
   }
   r.on=await snapshot('on');
   assert.equal(r.on.state.length,4);assert.ok(r.on.state.every(s=>s.point===40));
   await p.evaluate(()=>Object.assign(Salt.g.w,{x:1.6,z:-397.5,yaw:0,v:21}));
   await p.waitForFunction(()=>Salt.g.loop.laps===2&&Salt.g.loop.change?.id==='lamp',{},{timeout:30000});
   r.off=await snapshot('off');
   assert.equal(r.off.state.length,4);assert.ok(r.off.state.every(s=>s.point===0));
   for(let i=0;i<4;i++){
    const on=r.on.state[i],off=r.off.state[i];
    assert.deepEqual(on.other,off.other,'unrelated clues unchanged');
    assert.ok(Math.abs(on.ground)<1e-5);
    if(v==='parent'){assert.equal(on.material,'MeshBasicMaterial');assert.equal(off.color,on.color);}
    else {assert.equal(on.material,'MeshStandardMaterial');assert.equal(on.emissive,.85);assert.equal(off.emissive,0);assert.notEqual(off.color,on.color);assert.equal(on.meshes,5);assert.ok(Math.abs(on.light[1]-on.center[1]+.065)<1e-6);}
   }
   // Wrap must actually occur before staging the next lap threshold.
   await p.evaluate(()=>{Salt.g.fast=8;});
   await p.waitForFunction(()=>Salt.g.w.z>-100&&Salt.g.w.z<0,{},{timeout:30000});
   await p.evaluate(()=>{Salt.g.fast=1;Object.assign(Salt.g.w,{x:1.6,z:-397.5,yaw:0,v:21});});
   await p.waitForFunction(()=>Salt.g.loop.laps===3&&!Salt.g.loop.change,{},{timeout:30000});
   r.relit=await snapshot('restored');
   assert.deepEqual(r.relit.state,r.on.state);
   assert.equal(await p.evaluate(()=>Salt.eyes.busy),false);
   assert.deepEqual(r.errors,[]);assert.deepEqual(r.external,[]);assert.deepEqual(r.failedResponses,[]);
   r.passed=true;
  }catch(e){r.passed=false;r.error=String(e);console.error(name,r.error);}
  finally{await ctx.close();}
 }
 for(const touch of ['desktop','touch']){
  const a=result.find(r=>r.name==='parent-'+touch),b=result.find(r=>r.name==='candidate-'+touch);
  if(a?.passed&&b?.passed)for(let i=0;i<4;i++){assert.equal(b.on.state[i].triangles-a.on.state[i].triangles,24);assert.equal(b.on.state[i].meshes-a.on.state[i].meshes,2);}
 }
 assert.equal(result.length,4);assert.ok(result.every(r=>r.passed),'Paired game fixture failed');
}finally{
 console.log(JSON.stringify(result,null,2));
 writeFileSync(resolve(out,'results.json'),JSON.stringify(result,null,2)+'\n');
 await browser?.close();await new Promise(ok=>server.close(ok));
}
