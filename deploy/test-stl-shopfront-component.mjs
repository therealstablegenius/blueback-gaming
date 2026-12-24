// Matched component rendering of the actual built sixth() factory up to the
// Railway Exchange store branch. Truncation is test-only because the whole
// gameplay page exhausted the available headless renderer. No gameplay claim.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('dist-casino/casino-floor'),base=process.env.BASELINE_ASSET,out=resolve(process.env.EVIDENCE_DIR||'../stl-shopfront-results');
assert.ok(base);await mkdir(out,{recursive:true});
const mime={'.js':'text/javascript','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://local'),p=resolve(root,'.'+u.pathname.replace(/^\/casino-floor/,''));
 if(u.pathname==='/casino-floor/fixture'){res.writeHead(200,{'content-type':'text/html'});res.end('<meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1c2230}canvas{display:block}</style>');return;}
 if(!p.startsWith(root+'/'))throw Error('path');
 let body=await readFile(p.endsWith('/stl-kit.js')&&u.searchParams.get('variant')==='before'?base:p);
 if(p.endsWith('/stl-kit.js')){const code=body.toString(),marker='    /* the old store: pale terra cotta';assert.ok(code.includes(marker));body=code.replace(marker,'    return; // test-only partial factory\n'+marker);}
 res.writeHead(200,{'content-type':mime[extname(p)]||'application/octet-stream'});res.end(body);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio',...(process.env.SINGLE_PROCESS?['--single-process','--no-zygote']:[])]});
 for(const profile of (process.env.PROFILES||'desktop,mobile,low').split(',')){
   const mobile=profile==='mobile',[width,height]=mobile?[390,520]:[640,480], context=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
   const origin='http://127.0.0.1:'+server.address().port;
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|context lost/i.test(m.text()))errors.push(m.text());});
   page.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))errors.push(r.status()+' '+r.url());});
   await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
   await page.goto(origin+'/casino-floor/fixture'+(profile==='low'?'?quality=low':''));
   const stats=await page.evaluate(async({width,height,profile})=>{
    const T=await import('./three.module.js'),M={before:await import('./stl-kit.js?variant=before'),after:await import('./stl-kit.js?variant=after')},S=(await import('./queen-kit.js')).SETS.sixth;
    const low=profile==='low'||matchMedia('(pointer:coarse)').matches,scene=new T.Scene(),camera=new T.PerspectiveCamera(74,width/height,.04,1400),r=new T.WebGLRenderer({antialias:!low,preserveDrawingBuffer:true});
    r.setPixelRatio(1);r.setSize(width,height);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.2;
    document.body.appendChild(r.domElement);
    scene.background=new T.Color(S.fog);scene.fog=new T.Fog(S.fog,S.near,S.far);scene.add(new T.HemisphereLight(...S.hemi));
    const moon=new T.DirectionalLight(...S.sun);scene.add(moon,moon.target);
    // Exact original street lamp coordinates and intensities, allocated to the
    // nearest 3/6 fixtures as in the real zone. No added light for the candidate.
    const bulbs=[];for(let i=0;i<12;i++){const e=i%2?1:-1,z=2-i*17.6,x=e*6.35;if(Math.abs(z+107.3)<8||Math.abs(z+196)<8||i%4===3)continue;bulbs.push({x,y:4.4,z});}
    const pool=Array.from({length:low?3:6},()=>{const l=new T.PointLight(0xffb468,48,19,1.7);scene.add(l);return l;});
    const groups={},data={},round=n=>Math.round(n*1e4)/1e4;
    for(const v of ['before','after']){
      let seed=12345;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const g=new T.Group();scene.add(g);groups[v]=g;
      // Inherited production mesh() and production sixth() geometry; stop at
      // store branch, before the expensive wax/car/facade and narrative assets.
      const stub={g,low,mesh:M[v].StlZone.prototype.mesh};
      M[v].StlZone.prototype.sixth.call(stub,{});
      g.updateMatrixWorld(true);const panels=[],far=[],near=[],lods=[],counts={mesh:0,triangles:0};
      const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();
      g.traverse(o=>{
        if(o.isLOD)lods.push(o.name);
        if(!o.isMesh)return;counts.mesh++;counts.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
        const par=o.geometry.parameters;
        if(!o.isInstancedMesh&&par?.width===.1&&par?.height===3&&par?.depth===4.6)panels.push([...o.position.toArray().map(round),.1,3,4.6,o.material.color.getHex()]);
        if(o.isInstancedMesh&&o.name.startsWith('sixth-old-'))for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);m.decompose(p,q,scale);far.push([...p.toArray().map(round),...scale.toArray().map(round),o.material.color.getHex()]);}
        if(o.isInstancedMesh&&o.name.startsWith('sixth-')&&!o.name.startsWith('sixth-old-'))near.push({name:o.name,count:o.count,box:[...o.boundingBox.min.toArray(),...o.boundingBox.max.toArray()]});
      });
      data[v]={...counts,panels:panels.sort(),far:far.sort(),near,lods:lods.length};
      g.visible=false;
    }
    const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),pixel=new Uint8Array(4);
    window.draw=(v,pose)=>{
      for(const [k,g] of Object.entries(groups))g.visible=k===v;
      if(pose==='near'){camera.position.set(4,1.62,-23);camera.lookAt(9,1.8,-27);}
      else if(pose==='street'){camera.position.set(0,1.62,9);camera.lookAt(1,2,-45);}
      else{camera.position.set(0,1.62,-78);camera.lookAt(8,3,-19);}
      moon.position.set(camera.position.x+18,34,camera.position.z+14);moon.target.position.set(camera.position.x,0,camera.position.z);
      const selected=[...bulbs].sort((a,b)=>Math.hypot(a.x-camera.position.x,a.z-camera.position.z)-Math.hypot(b.x-camera.position.x,b.z-camera.position.z)).slice(0,pool.length);
      selected.forEach((b,i)=>pool[i].position.set(b.x,b.y,b.z));
      const t=performance.now();r.render(scene,camera);gl.finish();gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      if(gl.isContextLost())throw Error('context lost');
      let near=0,far=0;groups[v].traverse(o=>{if(o.isLOD){if(o.getCurrentLevel()===0)near++;else far++;}});
      return {ms:performance.now()-t,calls:r.info.render.calls,triangles:r.info.render.triangles,near,far,pixel:[...pixel],error:gl.getError()};
    };
    return {profile,low,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,buffer:[width,height],data};
   },{width,height,profile});
   await page.waitForTimeout(600);
   if(stats.low)assert.deepEqual(stats.data.before,stats.data.after);
   else {
     assert.deepEqual(stats.data.before.panels,stats.data.after.far,'exact legacy far transforms/material colors');
     assert.ok(stats.data.after.near.length>0&&stats.data.after.lods>0);
     for(const o of stats.data.after.near)assert.ok(Math.max(Math.abs(o.box[0]),Math.abs(o.box[3]))<=.221,'within 0.22 m of facade');
   }
   const views={};
   for(const pose of ['near','street','far']){
     const one=v=>page.evaluate(([v,p])=>draw(v,p),[v,pose]);const sample={before:[],after:[]};
     for(const v of ['before','after','after','before'])await one(v);
     for(const v of ['before','after','after','before','before','after','after','before','before','after','after','before']){const x=await one(v);assert.equal(x.error,0);sample[v].push(x);}
     for(const v of ['before','after']){await one(v);await page.locator('canvas').screenshot({path:out+'/'+profile+'-'+pose+'-'+v+'.jpg',type:'jpeg',quality:94,timeout:30000});}
     views[pose]=sample;
   }
   assert.deepEqual(errors,[]);
   await writeFile(out+'/'+profile+'.json',JSON.stringify({...stats,views,errors},null,2));
   console.log(profile,JSON.stringify(Object.fromEntries(Object.entries(views).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([v,a])=>[v,{calls:a[0].calls,triangles:a[0].triangles,ms:a.map(x=>x.ms)}]))]))));
   await context.close();
 }
}finally{await browser?.close();server.close();}
