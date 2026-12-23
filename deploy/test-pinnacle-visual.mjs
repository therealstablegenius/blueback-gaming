// Local actual-build browser checks; no remote services, wagering or user state.
// Module benchmark separates the arena from the rest of the heavy Oracle scene.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {cpus} from 'node:os';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(process.env.ASSET_DIR||'dist-casino'),base=resolve(process.env.BASELINE_ASSET_DIR||'../chess-baseline'),out=resolve(process.env.EVIDENCE_DIR||'pinnacle-evidence');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const fixture=`<!doctype html><html><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0;background:#101016"><script type=module>
import * as THREE from '/casino-floor/three.module.js';
import {buildArena,ARENA,squareXZ} from '/casino-floor/chess-arena.js';
import {Chess} from '/casino-floor/chess-rules.js';
const LOW=new URLSearchParams(location.search).has('low');
const r=new THREE.WebGLRenderer({antialias:!LOW});r.setSize(innerWidth,innerHeight);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;document.body.append(r.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x16151b);scene.add(new THREE.HemisphereLight(0xeee8df,0x3a3230,.8),new THREE.AmbientLight(0xdddddd,.2));
const t=performance.now(),arena=buildArena(scene,{LOW}),buildMs=performance.now()-t,game=new Chess();
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,900);
arena.setPosition(game.fen());for(let i=0;i<180;i++)arena.update(i/60,1/60);
function view(which,side='w'){scene.updateMatrixWorld(true);const pose=arena.cameraPose(which,side);if(innerWidth/innerHeight<.8)pose.pos.sub(pose.target).multiplyScalar(1.55).add(pose.target);camera.position.copy(pose.pos);camera.lookAt(pose.target);camera.updateMatrixWorld();r.render(scene,camera);}
view('player');
window.F={r,scene,arena,game,squareXZ,THREE,view,buildMs};
</script></body></html>`;
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');try{
 if(u.pathname==='/__arena'){res.writeHead(200,{'content-type':'text/html'});return res.end(fixture);}
 if(u.pathname.startsWith('/api/')){res.writeHead(200,{'content-type':'application/json'});return res.end('{}');}
 let name=resolve(root,'.'+u.pathname);if(!name.startsWith(root+'/'))throw Error('path');if(u.pathname.endsWith('/'))name=resolve(name,'index.html');
 const body=await readFile(name);res.writeHead(200,{'content-type':types[extname(name)]||'application/octet-stream'});res.end(body);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profiles={desktop:[960,640,false,1,false],portrait:[390,844,true,1,true],compact:[320,568,true,1,true],landscape:[568,320,true,1,true],low:[960,640,false,1,true]};
const changed=['chess-arena.js','chess-game.js','floor.css','index.html','walk.js'];
const results=[];
async function scenario(profile,version,kind){
 const [w,h,mobile,dpr,reduced]=profiles[profile];const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try {
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block'});
  await ctx.addInitScript(()=>{HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();window.__cameraRequests=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__cameraRequests++;return Promise.reject(Error('camera forbidden'));};});
  const p=await ctx.newPage(),errors=[],shader=[],local404=[],external=[];p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/WebGLProgram|shader error|GL_INVALID|INVALID_OPERATION/i.test(m.text()))shader.push(m.text().slice(0,2000));});
  p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)local404.push(r.url().split(origin)[1]);});
  await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.push(u.hostname);return r.abort();}const name=u.pathname.endsWith('/casino-floor/')?'index.html':u.pathname.split('/').at(-1);if(version==='before'&&u.pathname.startsWith('/casino-floor/')&&changed.includes(name))return r.fulfill({path:resolve(base,name),contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'});return r.continue();});
  const file=name=>out+'/'+kind+'-'+profile+'-'+version+'-'+name+'.jpg';
  const click=async loc=>mobile?loc.tap():loc.click();
  // Baseline capture only: if a known overlapping control blocks touch, call its existing handler
  // for the matched visual pose. This is not a passing baseline interaction test.
  const visualClick=async loc=>version==='before'&&mobile&&process.env.BASELINE_INSPECT_ONLY?loc.evaluate(e=>e.click()):click(loc);
  const stage=x=>console.error(kind,profile,version,x);
  if(kind==='arena'){
   await p.goto(origin+'/__arena'+(profile==='low'?'?low':''));await p.waitForFunction(()=>window.F?.arena.pieces().length===32);
   const result=await p.evaluate(()=>{const {r,scene,arena,view,buildMs}=F,gl=r.getContext(),px=new Uint8Array(4),e=gl.getExtension('WEBGL_debug_renderer_info');
    const probe=which=>{view(which);const samples=[];for(let i=0;i<8;i++){const start=performance.now();view(which);gl.finish();gl.readPixels(r.domElement.width/2|0,r.domElement.height/2|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);if(i>=3)samples.push(performance.now()-start);}return {samples,triangles:r.info.render.triangles,calls:r.info.render.calls,textures:r.info.memory.textures,geometries:r.info.memory.geometries};};
    return {buildMs,buffer:[r.domElement.width,r.domElement.height],renderer:gl.getParameter(e.UNMASKED_RENDERER_WEBGL),player:probe('player'),top:probe('top')};
   });
   await p.evaluate(()=>F.view('player'));await p.screenshot({path:file('player'),type:'jpeg',quality:89});
   await p.evaluate(()=>F.view('top'));await p.screenshot({path:file('top'),type:'jpeg',quality:89});
   // Exercise actual arena's data/animation on legal move sequences incl. capture,
   // en passant, castling & promotion without changing its rules or renderer.
   const checks=await p.evaluate(async()=>{const {arena,game,THREE,view,squareXZ}=F;
    const step=async()=>{if(arena.juice.frozenUntil>performance.now())await new Promise(r=>setTimeout(r,60));for(let i=0;i<180;i++)arena.update(i/60,1/60);};
    const valid=()=>arena.pieces().length===game.board().flat().filter(Boolean).length&&arena.pieces().every(p=>{const q=game.get(p.square),[x,z]=squareXZ(p.square);return q?.type===p.type&&q?.color===p.color&&Math.abs(p.pos.x-x)<.015&&Math.abs(p.pos.z-z)<.015&&[p.pos.x,p.pos.y,p.pos.z].every(Number.isFinite);});
    const play=async seq=>{game.reset();arena.setPosition(game.fen());await step();for(const san of seq){const move=game.move(san);arena.setPosition(game.fen(),move);await step();if(!valid())return false;}return true;};
    const ep=await play(['e4','a6','e5','d5','exd6']);const castle=await play(['e4','e5','Nf3','Nc6','Bc4','Nf6','O-O']);
    game.load('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');arena.setPosition(game.fen());await step();let mv=game.move('a8=Q+');arena.setPosition(game.fen(),mv);await step();const promotion=valid()&&arena.pieceAt('a8').type==='q';
    game.reset();arena.setPosition(game.fen());await step();
    for(let i=0;i<3;i++){arena.setPV(game.fen(),['e2e4','e7e5'],game.constructor);arena.setPV(game.fen(),[],game.constructor);}
    arena.setSelect('e2');arena.setMarks({legal:['e3','e4']});arena.setLast('d7','d5');arena.setCheck('e8');arena.overlay(true);arena.setControl(new Uint8Array(128).fill(2));arena.lift('e2',true);arena.cue('check','e8');arena.update(3,1/60);view('top');
    const simplified=arena.reducedMotion?arena.director.shot===null&&arena.juice.trauma===0:true;
    const ray=new THREE.Raycaster(new THREE.Vector3(0.5,40,2.5),new THREE.Vector3(0,-1,0));
    return {ep,castle,promotion,simplified,boardCount:arena.pieces().length,finite:arena.pieces().every(p=>Number.isFinite(p.mesh.position.y)),picked:arena.squareFromRay(ray)};
   });
   assert(checks.ep&&checks.castle&&checks.promotion&&checks.simplified&&checks.boardCount===32&&checks.finite&&checks.picked==='e1',JSON.stringify(checks));
   await p.screenshot({path:file('marks'),type:'jpeg',quality:89});
   assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);assert.deepEqual(local404,[]);
   return {kind,profile,version,...result,checks,errors,shader,local404};
  }
  const t=Date.now();
  stage('navigate');
  await p.goto(origin+'/casino-floor/'+(profile==='low'?'?quality=low':'')+'#/chess',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.Axiom0Walk?.chess&&document.querySelector('#ocMenu')&&!document.querySelector('#ocMenu').hidden);
  const readyMs=Date.now()-t;stage('menu');await click(p.locator('#ocAnalysis'));await p.waitForFunction(()=>Axiom0Walk.chess.active&&Axiom0Walk.chess.mode==='analysis');
  stage('analysis entered');
  // Remove optional hint overlays through actual controls for comparable captures.
  if(await p.locator('#ocLines').getAttribute('aria-pressed')==='true')await visualClick(p.locator('#ocLines'));
  if(await p.locator('#ocExplorer').getAttribute('aria-pressed')==='true')await visualClick(p.locator('#ocExplorer'));
  if(await p.locator('#ocDirector').isEnabled()&&await p.locator('#ocDirector').getAttribute('aria-pressed')==='true')await visualClick(p.locator('#ocDirector'));
  await p.waitForFunction(()=>{const {camera,chess}=Axiom0Walk.debug;return camera.position.distanceTo(chess.cameraPose().pos)<.1;},null,{timeout:120000});
  const layout=()=>p.evaluate(()=>{const {camera,renderer,THREE,chess}=Axiom0Walk.debug,cast=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).add(chess.arena.root.position).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)*r.width/2,r.top+(1-v.y)*r.height/2];};
    const rect=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
    const points=[[-4,4],[-4,-4],[4,4],[4,-4]].map(([x,z])=>cast(x,.2,z));
    const board=[Math.min(...points.map(x=>x[0])),Math.min(...points.map(x=>x[1])),Math.max(...points.map(x=>x[0])),Math.max(...points.map(x=>x[1]))];
    const toolbar=document.querySelector('.oc-tools'),timeline=document.querySelector('.oc-timeline'),hdr=document.querySelector('.oc-bar');
    return {buffer:[renderer.domElement.width,renderer.domElement.height],viewport:[innerWidth,innerHeight],board,toolbar:rect(toolbar),timeline:rect(timeline),header:rect(hdr),scroll:[toolbar.clientWidth,toolbar.scrollWidth],minButton:Math.min(...[...toolbar.querySelectorAll('button:not([hidden])')].map(b=>b.getBoundingClientRect().height)),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,cinematic:chess.arena.director.enabled,turn:chess.game.turn(),view:chess.view};
  });
  stage('player camera settled');const player=await layout();await p.screenshot({path:file('player'),type:'jpeg',quality:88,timeout:120000});
  await visualClick(p.locator('#ocTop'));await p.waitForFunction(()=>{const {camera,chess}=Axiom0Walk.debug;return chess.view==='top'&&camera.position.distanceTo(chess.cameraPose().pos)<.1;},null,{timeout:120000});
  stage('top camera settled');const top=await layout();await p.screenshot({path:file('top'),type:'jpeg',quality:88,timeout:120000});
  // Pixel-coordinate real mouse/touch action at projected board square centre.
  const square=async s=>{const pos=await p.evaluate(s=>{const {renderer,camera,THREE,chess}=Axiom0Walk.debug,idx='abcdefgh'.indexOf(s[0]),v=new THREE.Vector3(idx-3.5,.2,3.5-(+s[1]-1)).add(chess.arena.root.position).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)*r.width/2,r.top+(1-v.y)*r.height/2];},s);if(mobile)await p.touchscreen.tap(...pos);else await p.mouse.click(...pos);};
  if(version==='after' || !mobile){
    stage('test moves');await square('e2');await p.waitForFunction(()=>Axiom0Walk.chess.sel==='e2');await square('e4');await p.waitForFunction(()=>Axiom0Walk.chess.game.get('e4')?.type==='p'&&Axiom0Walk.chess.game.history().length===1);
    await click(p.locator('#ocFlip'));await p.waitForFunction(()=>{const {camera,chess}=Axiom0Walk.debug;return chess.side==='b'&&camera.position.distanceTo(chess.cameraPose().pos)<.1;},null,{timeout:120000});
    await square('d7');await p.waitForFunction(()=>Axiom0Walk.chess.sel==='d7');await square('d5');await p.waitForFunction(()=>Axiom0Walk.chess.game.history().length===2);
    await square('e4');await square('d5');await p.waitForFunction(()=>Axiom0Walk.chess.game.history().length===3&&Axiom0Walk.chess.game.get('d5')?.color==='w');
    await p.screenshot({path:file('capture'),type:'jpeg',quality:88,timeout:120000});
    stage('rewind');await p.locator('#ocTimeline').fill('0');await p.waitForFunction(()=>Axiom0Walk.chess.game.history().length===0);
    if(version==='after'){
      await p.locator('#ocOverlay').focus();await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'ocTop');
      const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
      for(const v of [top,player]){assert(!overlap(v.board,v.header)&&!overlap(v.board,v.timeline)&&!overlap(v.board,v.toolbar),JSON.stringify(v));assert(!overlap(v.toolbar,v.timeline));}
      if(mobile)assert(top.minButton>=44&&player.minButton>=44);
    }
  }
  stage('exit');await visualClick(p.locator('#ocExit'));await p.waitForFunction(()=>!Axiom0Walk.chess.active&&document.querySelector('#ocHud').hidden);
  assert.equal(await p.evaluate(()=>window.__cameraRequests),0);assert.deepEqual(errors,[]);assert.deepEqual(shader,[]);
  return {kind,profile,version,readyMs,player,top,errors,shader,local404:[...new Set(local404)],blockedExternal:[...new Set(external)],interactions:version==='after'||!mobile?'e2e4, flip, d7d5, exd5, rewind, exit':process.env.BASELINE_INSPECT_ONLY?'entry via touch; visual controls invoked directly (known overlap); no move test':'entry/top/exit'};
 } finally {await browser.close();}
}
try{
 for(const kind of (process.env.KINDS||'arena,full').split(','))for(const profile of (process.env.PROFILES||'desktop,portrait,compact,landscape,low').split(','))for(const version of (process.env.VERSIONS||'before,after').split(',')){
  try{const r=await scenario(profile,version,kind);results.push(r);console.log(JSON.stringify(r));}catch(e){const r={kind,profile,version,failure:String(e.stack||e)};results.push(r);console.error(JSON.stringify(r));if(!process.env.KEEP_GOING)throw e;process.exitCode=1;}
 }
}finally{await writeFile(out+'/measurements.json',JSON.stringify({cpu:cpus()[0]?.model,browser:process.env.CHROMIUM_EXECUTABLE_PATH||'bundled',method:'arena fixture isolated actual module, 3 warmups + 5 synchronized render/gl.finish/readPixels probes; actual full built app for UI/interaction, local only',results},null,2));server.close();}
