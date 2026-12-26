const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const mode=process.env.MODE||'before',root=process.env.ASSET_ROOT||path.join(__dirname,mode),out=process.env.EVIDENCE||path.join(__dirname,'evidence');
const html='<!doctype html><html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#111}canvas{display:block}</style><body></body>';
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const srv=http.createServer(async(req,res)=>{try{const f=new URL(req.url,'http://localhost').pathname.slice(1);
 if(f===''){res.setHeader('Content-Type','text/html');return res.end(html)}
 if(!['chess-arena.js','three.module.js','chess-rules.js'].includes(f))return res.writeHead(404).end();
 res.setHeader('Content-Type','text/javascript');res.end(await fs.readFile(path.join(root,f)));
 }catch{res.writeHead(404).end()}});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 const rows=[];
 try{
 for(const [name,w,h,touch,reduce,LOW] of [['desktop',960,640,false,false,false],['portrait',390,844,true,false,false],['landscape-low',568,320,true,false,true],['reduced',390,844,true,true,true]]){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:reduce?'reduce':'no-preference'});
 await ctx.route('**/*',r=>r.request().url().startsWith(url)&&r.request().method()==='GET'?r.continue():r.abort());
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(url);
 const data=await page.evaluate(async ({LOW,reduce})=>{
 const THREE=await import('./three.module.js'),{buildArena,squareXZ,ARENA}=await import('./chess-arena.js'),{Chess}=await import('./chess-rules.js');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x121419);scene.add(new THREE.HemisphereLight(0xe1eaff,0x62503f,1.4));
 const arena=buildArena(scene,{LOW}),renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);
 const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,180);arena.root.updateMatrixWorld();
 const pose=arena.cameraPose('player','w');const scale=innerWidth/innerHeight<.8?1.65:1.1;
 camera.position.copy(pose.target).addScaledVector(pose.pos.clone().sub(pose.target),scale);camera.lookAt(pose.target);
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
 const [shadows,shards]=arena.root.children.filter(x=>x.isInstancedMesh);
 let t=0;const tick=(n=1)=>{for(let i=0;i<n;i++){t+=1/60;arena.juice.frozenUntil=0;arena.update(t,1/60);}};
 const initial=new Chess();arena.setPosition(initial.fen());tick(270);renderer.render(scene,camera);const renderInfo=()=>({triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
 const staticRender=renderInfo();
 const dv={sh:shadows.instanceMatrix.version,fx:shards.instanceMatrix.version};const timings=[];for(let i=0;i<120;i++){const st=performance.now();tick();timings.push(performance.now()-st);}
 timings.sort((a,b)=>a-b);
 const idle={shadowInvalidations:shadows.instanceMatrix.version-dv.sh,shardInvalidations:shards.instanceMatrix.version-dv.fx,medianCpuMs:timings[60],p95CpuMs:timings[113],count:shadows.count};
 const checkShadows=()=>arena.pieces().every((p,i)=>{const a=shadows.instanceMatrix.array,o=i*16;return Math.abs(a[o+12]-p.pos.x)<1e-5&&Math.abs(a[o+14]-p.pos.z)<1e-5&&Math.abs(a[o+13]-.206)<1e-5&&Math.abs(a[o]-(1+Math.min(.35,Math.max(0,p.pos.y-.2)*.2)))<1e-5;});
 let rays=0;for(const f of 'abcdefgh')for(const r of '12345678'){const s=f+r,[x,z]=squareXZ(s);const ray=new THREE.Raycaster(new THREE.Vector3(ARENA.x+x,ARENA.y+10,ARENA.z+z),new THREE.Vector3(0,-1,0));if(arena.squareFromRay(ray)===s)rays++;}
 arena.lift('e2',true);tick(20);const lift={height:arena.pieceAt('e2').pos.y,shadowsCorrect:checkShadows()};arena.lift('e2',false);tick(120);
 const testMotion=[];const validate=()=>{const g=arena.pieces(),want=initial.board().flat().filter(Boolean);return g.length===want.length&&g.every(p=>{const w=initial.get(p.square);return w&&w.type===p.type&&w.color===p.color;})&&checkShadows();};
 const move=(m)=>{const mv=initial.move(m);arena.setPosition(initial.fen(),mv);tick(120);testMotion.push({m,ok:validate()});};
 move('e4');move('d5');move('exd5');
 const resting={shadowsCorrect:checkShadows(),count:arena.pieces().length,shardCount:shards.count};
 // Force two capture bursts with different deterministic lifetimes. Seeded extremes
 // isolate expired-slot behavior, not a representative player traffic workload.
 tick(180);const orig=Math.random;
 Math.random=()=>.01;arena.shatter('a7');tick(24);
 Math.random=()=>.99;arena.shatter('d5');Math.random=orig;
 tick(66);renderer.render(scene,camera);
 const scaleAt=(i)=>{const a=shards.instanceMatrix.array,k=i*16;return Math.hypot(a[k],a[k+1],a[k+2]);};
 const partial={count:shards.count,positive:Array.from({length:shards.count},(_,i)=>scaleAt(i)).filter(n=>n>0).length,nearZero:Array.from({length:shards.count},(_,i)=>scaleAt(i)).filter(n=>n>0&&n<.06).length,renderInfo:renderInfo()};
 const colourAt=i=>Array.from(shards.instanceColor?.array.slice(i*3,i*3+3)||[]);
 partial.colourFirst=colourAt(0);partial.colourLast=colourAt(shards.count-1);
 const gold=new THREE.Color(1,.74,.3),white=new THREE.Color(0xe8dcc2);partial.colourErrors=Array.from({length:shards.count},(_,i)=>{const actual=colourAt(i),expected=i%5===0?gold:white;return actual.length!==3||actual.some((v,j)=>Math.abs(v-[expected.r,expected.g,expected.b][j])>1e-5);}).filter(Boolean).length;
 window.advance=()=>{tick(95);renderer.render(scene,camera);return {count:shards.count,shadowsCorrect:checkShadows(),renderInfo:renderInfo()};};
 const arr=[];for(let i=0;i<12;i++){Math.random=()=>.35;arena.shatter('d5');tick(1);}Math.random=orig;
 // Reset after wrap stress for a screenshot of a normal resting board.
 tick(160);renderer.render(scene,camera);const end={count:shards.count,shadowsCorrect:checkShadows(),renderInfo:renderInfo()};
 // Verify ring wrap separately: live capacity cannot exceed the configured value.
 window.wrap=()=>{for(let i=0;i<12;i++){Math.random=()=>.35;arena.shatter('d5');tick(1);}Math.random=orig;const peak=shards.count;tick(180);return {peak,end:shards.count,capacity:shards.instanceMatrix.count};};
 return {gpu,buffer:[renderer.domElement.width,renderer.domElement.height],reduce,LOW,staticRender,idle,rays,lift,testMotion,resting,partial,end,wrap:window.wrap()};
 },{LOW,reduce});
 await page.screenshot({path:path.join(out,mode+'-'+name+'.png')});
 rows.push({name,w,h,touch,...data,errors});console.log(name,JSON.stringify({idle:data.idle,rays:data.rays,partial:data.partial,end:data.end,wrap:data.wrap,errors}));
 await ctx.close();
 }
 await fs.writeFile(path.join(out,mode+'.json'),JSON.stringify(rows,null,2));
 if(mode==='after'){
 for(const r of rows){assert.equal(r.idle.shadowInvalidations,0);assert.equal(r.idle.shardInvalidations,0);assert.equal(r.rays,64);assert.ok(r.lift.height>.25&&r.lift.shadowsCorrect);assert.ok(r.testMotion.every(x=>x.ok));assert.equal(r.partial.count,r.reduce?0:48);assert.equal(r.partial.positive,r.reduce?0:48);assert.equal(r.partial.nearZero,0);assert.equal(r.partial.colourErrors,0);assert.equal(r.end.count,0);assert.ok(r.end.shadowsCorrect);assert.equal(r.wrap.end,0);assert.ok(r.wrap.peak<=r.wrap.capacity);assert.deepEqual(r.errors,[]);}
 }
 }finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
