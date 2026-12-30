// Paired read-only loopback game fixtures; never deploy or request camera access.
import { chromium } from '../../engine/axiom/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, sep, extname } from 'node:path';
import assert from 'node:assert/strict';
const out=resolve(process.argv[2]||'salt-crossing-evidence');
mkdirSync(out,{recursive:true});
const baseSHA='2d167919707197df80b547dc2fb7d3bb19e955af';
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
  const name=v+'-'+(touch?'touch':'desktop'),r={name,errors:[],external:[],failedResponses:[]};
  result.push(r);
  const ctx=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:720},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  try{
   await ctx.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base+'/'))return route.continue();r.external.push(url);return route.abort();});
   // A local-only save checkpoint resumes the actual second chapter.
   await ctx.addInitScript(()=>{try{localStorage.setItem('salt.part2','1')}catch{}});
   const p=await ctx.newPage();r.snapshot=()=>p.evaluate(()=>({x:Salt.eye.x,z:Salt.eye.z,yaw:Salt.eye.yaw,keys:[...Salt.keys],held:Salt.W.held,locked:!!document.pointerLockElement,active:document.activeElement?.tagName,near:Salt.g.near?.label||null,goal:document.querySelector('#goal')?.textContent}));
   p.on('pageerror',e=>r.errors.push(String(e)));
   p.on('console',m=>{if(m.type()==='error')r.errors.push(m.text())});
   p.on('response',response=>{if(response.status()>=400)r.failedResponses.push([response.status(),response.url()])});
   await p.goto(base+'/'+v+'/black-salt.html?part=2&kit=off',{waitUntil:'load',timeout:60000});
   await p.waitForFunction(()=>window.Salt?.PART===2,{},{timeout:60000});
   const press=async selector=>{const b=p.locator(selector);await b.waitFor({state:'visible',timeout:45000});if(touch)await b.tap();else await b.click();};
   await press('#resume');
   await p.waitForFunction(()=>Salt.g.chapter===1&&document.querySelector('#picks button'),{},{timeout:60000});
   for(let i=0;i<4;i++){await press('#picks button');await p.waitForTimeout(125);}
   await p.waitForFunction(()=>document.querySelector('#talk').hidden&&!Salt.W.held&&Salt.g.spots?.length===2,{},{timeout:45000});
   r.initial=await p.evaluate(()=>({x:Salt.eye.x,z:Salt.eye.z,yaw:Salt.eye.yaw,phase:Salt.g.chapter,spots:Salt.g.spots.map(({label,x,z,r})=>({label,x,z,r})),webgl:!Salt.W.renderer.getContext().isContextLost(),save:localStorage.getItem('salt.part2')}));
   assert.equal(r.initial.phase,1);assert.equal(r.initial.save,'1');assert.ok(r.initial.webgl);
   r.scene=await p.evaluate(async()=>{
    const T=await import('./three.module.js'),{W}=Salt;
    const road=[];
    let mark;
    W.scene.traverse(o=>{
      if(!o.isMesh)return;
      const q=o.geometry.parameters;
      if(o.name==='salt-ii-crossing-pavement'||(q?.width===7&&q.height===340)||(q?.width===6&&q.height===140))road.push(o);
      if(q?.width===8&&q.height===8&&o.material.transparent&&Math.abs(o.position.y-.05)<1e-6)mark=o;
    });
    W.scene.updateMatrixWorld(true);
    const ray=(x,z)=>{
      const q=new T.Raycaster(new T.Vector3(x,3,z),new T.Vector3(0,-1,0));
      return q.intersectObjects(road,false).map(h=>({y:h.point.y,material:h.face.materialIndex}));
    };
    const bbox=new T.Box3();
    let triangles=0;
    road.forEach(o=>{bbox.union(new T.Box3().setFromObject(o));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
    const materials=road.flatMap(o=>Array.isArray(o.material)?o.material:[o.material]).map(m=>{
      const c=m.map.image,px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let marked=0;
      for(let i=0;i<px.length;i+=4){if((px[i]===185&&px[i+1]===162&&px[i+2]===74)||(px[i]===169&&px[i+1]===169&&px[i+2]===164))marked++;}
      return {size:[c.width,c.height],roughness:m.roughness,metalness:m.metalness,marked};
    });
    W.held=true;W.hold=true;
    const camera=new T.PerspectiveCamera(50,W.camera.aspect,.08,760);
    camera.position.set(8,14,17);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
    W.renderer.render(W.scene,camera);
    return {meshes:road.length,triangles,bounds:[bbox.min.toArray(),bbox.max.toArray()],materials,
     center:ray(.2,.4),arms:[ray(.2,-25),ray(.2,25),ray(-20,.4),ray(20,.4)],outside:ray(10,10),mark:mark?.position.toArray()||null,
     diagnosticDraws:W.renderer.info.render.calls,diagnosticTriangles:W.renderer.info.render.triangles};
   });
   await p.locator('#view').screenshot({path:resolve(out,name+'-junction.png'),timeout:30000});
   await p.evaluate(()=>{Salt.W.hold=false;Salt.W.held=false;});
   assert.equal(r.scene.mark[1],.05);
   assert.ok(r.scene.arms.every(a=>a.length===1));assert.equal(r.scene.outside.length,0);
   const [lo,hi]=r.scene.bounds;
   assert.ok(Math.abs(lo[0]+70)<1e-4&&Math.abs(hi[0]-70)<1e-4&&Math.abs(lo[2]+260)<1e-4&&Math.abs(hi[2]-80)<1e-4);
   if(v==='parent'){
    assert.equal(r.scene.meshes,2);assert.equal(r.scene.triangles,4);assert.equal(r.scene.center.length,2);
    assert.ok(r.scene.materials.every(m=>m.marked>0));
    assert.ok(Math.abs(r.scene.center[0].y-r.scene.center[1].y-.005)<1e-5);
   }else{
    assert.equal(r.scene.meshes,1);assert.equal(r.scene.triangles,10);assert.equal(r.scene.center.length,1);
    assert.equal(r.scene.center[0].material,1);assert.ok(Math.abs(r.scene.center[0].y-.02)<1e-5);
    assert.ok(r.scene.arms.every(a=>a[0].material===0));
    assert.ok(r.scene.materials[0].marked>0);assert.equal(r.scene.materials[1].marked,0);
    assert.deepEqual(r.scene.materials[1].size,[96,512]);assert.ok(r.scene.materials.every(m=>m.roughness===.82&&m.metalness===0));
   }
   const cdp=touch?await ctx.newCDPSession(p):null;
   const hold=async(key,condition)=>{
     if(touch){
      const b=await p.locator('[data-k="'+key+'"]').boundingBox();assert.ok(b);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
      try{await p.waitForFunction(condition,{},{timeout:20000});}
      finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
     }else{
      const k=key.startsWith('Arrow')?key:key.slice(-1).toLowerCase();
      await p.keyboard.down(k);
      try{
        await p.waitForFunction(code=>Salt.keys.has(code),key,{timeout:5000});
        await p.waitForFunction(condition,{},{timeout:35000});
      }
      finally{await p.keyboard.up(k);}
     }
   };
   if(touch){
     r.inputStage='touch right';await hold('KeyD',()=>Salt.eye.x>-.8);
     r.inputStage='touch forward';await hold('KeyW',()=>Salt.g.near?.label==='feed the intersection');
   }else{
     // Desktop pointer-lock entry can shift yaw. Measure and navigate using
     // genuine arrow-key rotation, not a direct eye.position/yaw mutation.
     await p.bringToFront();
     await p.keyboard.press('Escape');
     r.inputStage='desktop orientation';
     r.beforeSteer=await p.evaluate(()=>{
       const {x,z,yaw}=Salt.eye, target=Math.atan2(x,z);
       const delta=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
       return {x,z,yaw,target,delta,active:document.activeElement?.tagName,locked:!!document.pointerLockElement,held:Salt.W.held};
     });
     if(Math.abs(r.beforeSteer.delta)>.12){
       await hold(r.beforeSteer.delta>0?'ArrowLeft':'ArrowRight',()=>{
         const {x,z,yaw}=Salt.eye,target=Math.atan2(x,z);
         return Math.abs(Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw)))<.12;
       });
     }
     r.inputStage='desktop forward';await hold('KeyW',()=>Salt.g.near?.label==='feed the intersection');
   }
   r.walk=await p.evaluate(()=>({x:Salt.eye.x,z:Salt.eye.z,near:Salt.g.near?.label,keys:[...Salt.keys]}));
   assert.ok(Math.hypot(r.walk.x-r.initial.x,r.walk.z-r.initial.z)>4);
   assert.equal(r.walk.near,'feed the intersection');
   if(touch)await press('#use');else await p.keyboard.press('e');
   await p.waitForFunction(()=>Salt.debt().crossed==='feed',{},{timeout:10000});
   r.choice=await p.evaluate(()=>({crossed:Salt.debt().crossed,save:localStorage.getItem('salt.part2'),camera:Salt.eyes.busy}));
   assert.deepEqual(r.choice,{crossed:'feed',save:'1',camera:false});
   assert.deepEqual(r.errors,[]);assert.deepEqual(r.external,[]);assert.deepEqual(r.failedResponses,[]);
   r.passed=true;
  }catch(e){r.passed=false;r.error=String(e);try{r.failureState=await r.snapshot?.();}catch{}console.error(name,r.inputStage,r.error);}finally{delete r.snapshot;await ctx.close();}

 }
 for(const touch of ['desktop','touch']){
   const a=result.find(r=>r.name==='parent-'+touch),b=result.find(r=>r.name==='candidate-'+touch);
   if(a?.passed&&b?.passed){
     assert.deepEqual(a.initial.spots,b.initial.spots);
     assert.deepEqual(a.scene.mark,b.scene.mark);
     assert.equal(b.scene.triangles-a.scene.triangles,6);
     assert.deepEqual(a.choice,b.choice);
   }
 }
 assert.equal(result.length,4);assert.ok(result.every(r=>r.passed),'Paired game fixture failed');
}finally{
 console.log(JSON.stringify(result,null,2));
 writeFileSync(resolve(out,'results.json'),JSON.stringify(result,null,2)+'\n');
 await browser?.close();await new Promise(ok=>server.close(ok));
}
