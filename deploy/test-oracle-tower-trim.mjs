// Controlled component render using the actual built tower factory and city
// light rig. Test-only exports, not a production API or whole-game benchmark.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const before = process.env.BASELINE_ASSET;
assert.ok(before, 'Set BASELINE_ASSET to parent kc-world.js');
const root = resolve('dist-casino/casino-floor');
const out = resolve(process.env.EVIDENCE_DIR || '../oracle-tower-results');
await mkdir(out, { recursive: true });
const server = createServer(async (req,res) => {
  try {
    const u = new URL(req.url,'http://localhost');
    if (u.pathname === '/') { res.writeHead(200, {'content-type':'text/html'}); res.end('<meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;background:#020105}canvas{display:block}</style>'); return; }
    if (!['/kc-world.js','/three.module.js','/three.core.js'].includes(u.pathname)) {res.writeHead(404);res.end();return;}
    const path = u.pathname === '/kc-world.js' && u.searchParams.get('variant') === 'before' ? before : root+u.pathname;
    let code = await readFile(path,'utf8');
    if (u.pathname === '/kc-world.js') code += '\nexport {decoTower,envMap};';
    res.writeHead(200,{'content-type':'text/javascript'});res.end(code);
  } catch(e) {res.writeHead(500);res.end(String(e));}
});
await new Promise(r => server.listen(0,'127.0.0.1',r));
let browser;
try {
  browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,
    args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',...(process.env.SINGLE_PROCESS?['--single-process','--no-zygote']:[])] });
  for (const profile of (process.env.PROFILES||'desktop,mobile,low').split(',')) {
    const mobile = profile==='mobile', [width,height] = mobile?[390,520]:[640,480];
    const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:profile==='desktop'?'no-preference':'reduce'});
    const page = await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/shader error|WebGLProgram|GL_INVALID|context lost/i.test(m.text()))errors.push(m.text());});
    await page.goto('http://127.0.0.1:'+server.address().port);
    const metadata = await page.evaluate(async ({width,height,profile})=>{
      const T=await import('/three.module.js'), modules={before:await import('/kc-world.js?variant=before'),after:await import('/kc-world.js?variant=after')};
      const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,width/height,.1,250);
      scene.background=new T.Color(0x020105);scene.fog=new T.FogExp2(0x030207,.0062);
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.setPixelRatio(1);renderer.setSize(width,height);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
      document.body.appendChild(renderer.domElement);
      scene.environment=modules.before.envMap(renderer);scene.environmentIntensity=.55;
      scene.add(new T.HemisphereLight(0x3a2c55,0x080406,.35));scene.add(new T.AmbientLight(0x2a2238,.18));
      const moon=new T.DirectionalLight(0x8aa4ff,.35);moon.position.set(-60,90,40);scene.add(moon);
      const ground=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({color:0x151018,roughness:.8}));
      ground.rotation.x=-Math.PI/2;scene.add(ground);
      const coarse=matchMedia('(pointer: coarse)').matches, fine=profile!=='low'&&!coarse;
      const variants={}, stat={};
      for(const [key,mod] of Object.entries(modules)){
        let seed=5604;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        const group=new T.Group();scene.add(group);const tower=mod.decoTower(group,0,0,48,8,1,fine);
        variants[key]={group,tower};
        const stats={meshes:0,triangles:0,lights:0,farLights:0,batch:{},r:tower.r,band:tower.band,channels:[],farChannels:[],bounds:[]};
        group.updateMatrixWorld(true);
        tower.group.traverse(o=>{
          if(!o.isMesh)return;stats.meshes++;stats.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
          if(o.isInstancedMesh){stats.batch[o.name]=(stats.batch[o.name]||0)+o.count;stats.bounds.push([o.name,...o.boundingBox.min.toArray(),...o.boundingBox.max.toArray()]);}
          if(o.material===tower.chan){
            const distant=o.name==='deco-channel-far';
            stats[distant?'farLights':'lights']+=o.isInstancedMesh?o.count:1;
            const m=new T.Matrix4();
            for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
              if(o.isInstancedMesh)o.getMatrixAt(i,m);else m.copy(o.matrix);
              const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();m.decompose(p,q,s);
              stats[distant?'farChannels':'channels'].push([p.x,p.y,p.z,...q.toArray(),...(o.isInstancedMesh?s.toArray():[o.geometry.parameters.width,o.geometry.parameters.height,o.geometry.parameters.depth])].map(n=>Math.round(n*10000)/10000));
            }
          }
        });
        stat[key]=stats;group.visible=false;
      }
      const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'), pixels=new Uint8Array(4);
      window.renderTower=(version,pose='facade',energy=1)=>{
        for(const [key,v] of Object.entries(variants))v.group.visible=key===version;
        // same color math as update() in the city, with fixed synthetic band.
        variants[version].tower.chan.color.setRGB(1,.7,.24).multiplyScalar(.9+energy*3.2+.6*.6);
        if(pose==='facade'){camera.position.set(15,8,25);camera.lookAt(0,12,0);}
        else{camera.position.set(43,18,66);camera.lookAt(0,26,0);}
        const t=performance.now();renderer.render(scene,camera);gl.finish();gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        if(gl.isContextLost())throw new Error('WebGL context lost');
        return {lod:variants[version].tower.group.children.find(x=>x.isLOD)?.getCurrentLevel()??null,ms:performance.now()-t,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,pixel:[...pixels],error:gl.getError()};
      };
      window.checkWorld=(v,render)=>{
        let seed=5604;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        const cityScene=new T.Scene();
        const city=modules[v].buildKCWorld(cityScene,renderer,{LOW:profile==='low'});
        const color=()=>city.towers.map(t=>t.chan.color.toArray());
        const quiet={level:0,kick:0,mid:0,high:0,bands:Array(8).fill(0)};
        city.update(0,.016,quiet);
        const initial=color(), spin=city.halo.group.rotation.y;
        city.update(1,.016,{level:.4,kick:.6,mid:.3,high:.2,bands:[.1,.2,.3,.4,.5,.6,.7,.8]});
        const animated=color();
        const result={
          obstacles:city.obstacles,towerPoses:city.towers.map(t=>[t.x,t.z,t.r,t.band]),portals:city.portals.map(p=>[p.name,p.href,p.x,p.z]),
          disks:city.dataDisks.map(d=>[d.group.position.x,d.group.position.z]),initial,animated,haloDelta:city.halo.group.rotation.y-spin,
          fineTowers:city.towers.filter(t=>t.group.children.some(o=>o.isLOD)).length
        };
        if(render){
          camera.position.set(7,2.2,36);camera.lookAt(-11,19,4);
          renderer.render(cityScene,camera);gl.finish();gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          if(gl.isContextLost()||gl.getError()!==0)throw Error('City rendering failed');
          result.render={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
        }
        return result;
      };
      return {coarse,fine,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,buffer:[renderer.domElement.width,renderer.domElement.height],renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,stat};
    },{width,height,profile});
    assert.equal(metadata.stat.before.lights,48);assert.equal(metadata.stat.after.lights,48);
    assert.equal(metadata.stat.before.r,metadata.stat.after.r);
    assert.equal(metadata.stat.before.band,metadata.stat.after.band);
    if(metadata.fine){
      assert.deepEqual(metadata.stat.after.batch,{'deco-channel':48,'deco-pilaster':48,'deco-channel-far':48,'deco-cornice':4});
      assert.equal(metadata.stat.before.meshes-metadata.stat.after.meshes,35);
      assert.equal(metadata.stat.after.farLights,48);
      assert.deepEqual(metadata.stat.after.farChannels,metadata.stat.before.channels);
      for(let i=0;i<48;i++){
        const b=metadata.stat.before.channels[i],a=metadata.stat.after.channels[i];
        assert.deepEqual(b.slice(1,2),a.slice(1,2));assert.deepEqual(b.slice(3),a.slice(3));
        assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[2]-b[2])-.11)<.0002);
      }
    }else assert.deepEqual(metadata.stat.before,metadata.stat.after);
    const views={};
    for(const pose of ['facade','skyline']){
      const one=(v,energy=.35)=>page.evaluate(([v,p,e])=>renderTower(v,p,e),[v,pose,energy]);
      const frames={before:[],after:[]};
      for(const v of ['before','after','after','before'])await one(v);
      for(const v of ['before','after','after','before','before','after','after','before','before','after','after','before']){
        const x=await one(v);assert.equal(x.error,0);if(v==='after'&&metadata.fine)assert.equal(x.lod,pose==='facade'?0:1);frames[v].push(x);
      }
      for(const v of ['before','after']){
        await one(v);await page.locator('canvas').screenshot({path:out+'/'+profile+'-'+pose+'-'+v+'.jpg',type:'jpeg',quality:92,timeout:30000});
      }
      views[pose]=frames;
    }
    if(process.env.WORLD_CHECK){
      const graph={};
      for(const version of ['before','after']){
        graph[version]=await page.evaluate(([v,r])=>checkWorld(v,r),[version,Boolean(process.env.WORLD_RENDER)]);
        if(process.env.WORLD_RENDER)await page.locator('canvas').screenshot({path:out+'/'+profile+'-city-'+version+'.jpg',type:'jpeg',quality:92,timeout:30000});
      }
      assert.equal(graph.before.fineTowers,0);
      assert.equal(graph.after.fineTowers,metadata.fine?10:0);
      assert.equal(graph.before.towerPoses.length,17);
      for(const k of ['obstacles','towerPoses','portals','disks','initial','animated','haloDelta'])assert.deepEqual(graph.before[k],graph.after[k],k);
      assert.notDeepEqual(graph.after.initial,graph.after.animated);
      await writeFile(out+'/'+profile+'-world.json',JSON.stringify(graph,null,2));
    }
    assert.deepEqual(errors,[]);
    const data={profile,...metadata,views,errors};
    await writeFile(out+'/'+profile+'.json',JSON.stringify(data,null,2));
    console.log(JSON.stringify({profile,renderer:metadata.renderer,fine:metadata.fine,buffer:metadata.buffer,views}));
    await context.close();
  }
} finally {await browser?.close();server.close();}
