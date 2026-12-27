// Paired exact-source WebGL component harness. No live requests or accounts.
// Run from repository root with playwright, three@0.170.0 and chess.js@1.4.0 available.
// BASE_REF, DEPS_ROOT, CHROMIUM and EVIDENCE may be set via environment.
const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), cp=require('node:child_process'), assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.cwd(), floor=path.join(root,'axiom0-casino/floor'), out=process.env.EVIDENCE||path.join(root,'docs/realism-evidence/2026-12-27-pinnacle-contact');
const deps=process.env.DEPS_ROOT||path.join(root,'node_modules');
const base=process.env.BASE_REF||'127a5cdd6cfeaf7d7ebcdef55ea1b9885a11e1a9';
const before=cp.execFileSync('git',['show',base+':axiom0-casino/floor/chess-arena.js']);
const html=fs.readFileSync(path.join(floor,'index.html'),'utf8');
const fragment=html.slice(html.indexOf('<div class="ow-panel oc-menu"'),html.indexOf('<div class="ow-flash"'));
assert(fragment.includes('id="ocPromo"'));
const htmlFixture='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#161821}canvas{display:block;touch-action:none}#ocHud,#ocMenu,#ocPromo,#ocSubs{display:none}</style></head><body>'+fragment+'</body></html>';
const server=http.createServer((req,res)=>{
 try{
  const [,mode,file]=new URL(req.url,'http://127.0.0.1').pathname.split('/');
  if(!['before','after'].includes(mode)||req.method!=='GET')return res.writeHead(404).end();
  if(!file){res.setHeader('Content-Type','text/html');return res.end(htmlFixture);}
  res.setHeader('Content-Type','text/javascript');
  if(file==='three.module.js')return res.end(fs.readFileSync(path.join(deps,'three/build/three.module.js')));
  if(file==='chess-rules.js')return res.end(fs.readFileSync(path.join(deps,'chess.js/dist/esm/chess.js')));
  if(file==='chess-arena.js')return res.end(mode==='before'?before:fs.readFileSync(path.join(floor,file)));
  if(/^chess-(game|engine|audio|tactics|oracle|broadcast)\.js$/.test(file))return res.end(fs.readFileSync(path.join(floor,file)));
  // Optional offline-only engine files intentionally unavailable. Real JS fallback.
  res.writeHead(404).end();
 }catch(e){res.writeHead(404).end();}
});
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 const rows=[];
 for(const [mode,name,w,h,touch,low] of ['before','after'].flatMap(m=>[[m,'desktop',1100,720,false,false],[m,'touch',390,844,true,true]])){
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:touch?'reduce':'no-preference'});
  await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')&&r.request().method()==='GET'?r.continue():r.abort());
  const page=await ctx.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
  const requests=[];page.on('requestfailed',r=>requests.push(new URL(r.url()).pathname));
  await page.goto(url+'/'+mode+'/');
  const metrics=await page.evaluate(async ({low})=>{
   const THREE=await import('./three.module.js'),{ChessMaster}=await import('./chess-game.js'),{squareXZ,ARENA}=await import('./chess-arena.js'),{Chess}=await import('./chess-rules.js');
   const scene=new THREE.Scene();scene.background=new THREE.Color(0x161821);
   scene.add(new THREE.HemisphereLight(0xe1eaff,0x62503f,1.4));
   const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.toneMapping=THREE.ACESFilmicToneMapping;
   document.body.append(renderer.domElement);
   const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,180);
   const master=new ChessMaster({scene,camera,renderer,LOW:low,isSoundOn:()=>false,say:()=>{}});
   // Analysis entry and move handler are production code. Only external audio,
   // server and engine calls are not exercised. No account or network input.
   master.opts.explorer=false;master.startAnalysis(new Chess().fen());
   let t=0;
   const tick=(n=1)=>{for(let i=0;i<n;i++){t+=1/60;master.arena.juice.frozenUntil=0;master.arena.update(t,1/60);}};
   tick(160);scene.updateMatrixWorld(true);
   const arena=master.arena,box=o=>{const b=new THREE.Box3().setFromObject(o);return [b.min.toArray(),b.max.toArray()]};
   const platform=arena.root.children.find(o=>o.geometry?.type==='CylinderGeometry');
   const frame=arena.root.children.find(o=>o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.width===9.2);
   const backing=arena.root.getObjectByName('pinnacle-board-backing'),plinth=arena.root.getObjectByName('pinnacle-eval-plinth');
   const pb=box(platform),mb=box(arena.monolith),fb=box(frame),bb=box(arena.board);
   const layers=plinth?.children.map(o=>({name:o.name,bounds:box(o),roughness:o.material.roughness,metalness:o.material.metalness,triangles:o.geometry.index.count/3}))||[];
   const backingBounds=backing?box(backing):null;
   const contacts=plinth?[layers[0].bounds[0][1]-pb[1][1],layers[1].bounds[0][1]-layers[0].bounds[1][1],layers[2].bounds[0][1]-layers[1].bounds[1][1],mb[0][1]-layers[2].bounds[1][1]]:[mb[0][1]-pb[1][1]];
   let rays=0;for(const f of 'abcdefgh')for(const r of '12345678'){
    const [x,z]=squareXZ(f+r), ray=new THREE.Raycaster(new THREE.Vector3(ARENA.x+x,ARENA.y+10,ARENA.z+z),new THREE.Vector3(0,-1,0));
    if(arena.squareFromRay(ray)===f+r)rays++;
   }
   const info=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
   function view(kind){
    camera.up.set(0,1,0);
    if(kind==='wide'){
     const pose=arena.cameraPose('player','w');let scale=innerWidth/innerHeight<.8?1.65:1.1;
     camera.position.copy(pose.target).addScaledVector(pose.pos.clone().sub(pose.target),scale);camera.lookAt(pose.target);
    }else if(kind==='contact'){
     camera.position.set(8.1,25.55,2.4);camera.lookAt(4.95,24.1,-.9);
    }else{
     camera.position.set(ARENA.x,ARENA.y+(innerWidth/innerHeight<.8?20:12),ARENA.z+.0001);camera.lookAt(ARENA.x,ARENA.y+.2,ARENA.z);
    }
    camera.updateMatrixWorld(true);renderer.render(scene,camera);return info();
   }
   const wide=view('wide'),gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
   // Real pointer events forwarded as in the walk renderer. No direct piece moves.
   const canvas=renderer.domElement,forward=(type,e)=>{const rect=canvas.getBoundingClientRect();master.pointer(type,new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1));};
   canvas.addEventListener('pointerdown',e=>forward('down',e));canvas.addEventListener('pointermove',e=>forward('move',e));canvas.addEventListener('pointerup',e=>forward('up',e));
   window.harness={master,view,tick,point(s){const [x,z]=squareXZ(s),v=new THREE.Vector3(ARENA.x+x,ARENA.y+.2,ARENA.z+z).project(camera);return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2};},history:()=>master.game.history(),pieces:()=>arena.pieces().length};
   return {rays,gpu,wide,layers,backingBounds,platform:pb,monolith:mb,frame:fb,board:bb,contacts,initialPieces:arena.pieces().length,reduced:arena.reducedMotion};
  },{low});
  await page.screenshot({path:path.join(out,name+'-'+mode+'-wide.jpg'),type:'jpeg',quality:92});
  metrics.close=await page.evaluate(()=>window.harness.view('contact'));
  await page.screenshot({path:path.join(out,name+'-'+mode+'-contact.jpg'),type:'jpeg',quality:92});
  await page.evaluate(()=>window.harness.view('top'));
  async function tap(s){const p=await page.evaluate(s=>window.harness.point(s),s); if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);}
  await tap('e2');await tap('e4');await tap('e7');await tap('e5');await tap('g1');await tap('f3');
  await page.waitForFunction(()=>window.harness.history().length===3,undefined,{timeout:10000});
  metrics.history=await page.evaluate(()=>window.harness.history());metrics.pieces=await page.evaluate(()=>window.harness.pieces());
  metrics.fen=await page.evaluate(()=>window.harness.master.game.fen());
  metrics.errors=errors;metrics.blockedRequests=requests;
  assert.equal(metrics.rays,64);assert.equal(metrics.initialPieces,32);assert.equal(metrics.pieces,32);
  assert.deepEqual(metrics.history,['e4','e5','Nf3']);assert.equal(metrics.reduced,touch);assert.deepEqual(errors,[]);
  if(mode==='before'){assert.equal(metrics.layers.length,0);assert(Math.abs(metrics.contacts[0]-.3)<1e-5);assert.equal(metrics.backingBounds,null);}
  else{
   assert.equal(metrics.layers.length,3);assert(metrics.contacts.every(v=>Math.abs(v)<1e-5));
   assert(metrics.backingBounds);assert(Math.abs(metrics.backingBounds[0][1]-metrics.frame[1][1])<1e-5);
   assert(Math.abs(metrics.board[0][1]-metrics.backingBounds[1][1]-.001)<1e-5);
   assert(metrics.layers[0].bounds[0][0]>metrics.frame[1][0]);
   const [lo,hi]=metrics.layers[0].bounds;
   for(const x of [lo[0],hi[0]])for(const z of [lo[2],hi[2]])assert(Math.hypot(x,z+1)<7.4,'plinth footprint lies on deck');
   for(let i=1;i<metrics.layers.length;i++)assert(metrics.layers[i].bounds[1][0]<metrics.layers[i-1].bounds[1][0]);
   assert(Math.abs(metrics.backingBounds[1][0]-metrics.backingBounds[0][0]-8)<1e-5);
   assert(Math.abs(metrics.backingBounds[1][2]-metrics.backingBounds[0][2]-8)<1e-5);
   assert.equal(metrics.layers.reduce((n,x)=>n+x.triangles,0),36);
  }
  rows.push({mode,name,...metrics});console.log(mode,name,JSON.stringify({rays:metrics.rays,contacts:metrics.contacts,wide:metrics.wide,close:metrics.close,history:metrics.history,reduced:metrics.reduced,errors}));
  await ctx.close();
 }
 for(const name of ['desktop','touch']){
  const b=rows.find(r=>r.mode==='before'&&r.name===name),a=rows.find(r=>r.mode==='after'&&r.name===name);
  assert.equal(a.fen,b.fen);assert.deepEqual(a.board,b.board);assert.deepEqual(a.frame,b.frame);assert.deepEqual(a.monolith,b.monolith);
 }
 fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify({browser:browser.version(),base,rows},null,2)+'\n');
 console.log('4/4 actual source ChessMaster analysis component cases; 256/256 ray centers; paired FEN, contact and camera checks passed.');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
