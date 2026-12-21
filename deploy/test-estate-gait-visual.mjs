const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import {createServer} from 'node:http';import{readFile,mkdir}from'node:fs/promises';import{join,extname}from'node:path';
const root=process.cwd()+'/dist-casino';const base=process.env.BASELINE_ASSET_DIR;if(!base)throw Error('BASELINE_ASSET_DIR must contain the unchanged production estate-horses.js');const out=process.env.EVIDENCE_DIR||'estate-gait-evidence';await mkdir(out,{recursive:true});const html=`<!doctype html><style>body{margin:0;overflow:hidden}</style><script type="module">
import * as THREE from '/casino-floor/three.module.js';import * as H from '/casino-floor/estate-horses.js';import * as R from '/casino-floor/truth-ave-humans.js';
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8caac4);scene.add(new THREE.HemisphereLight(0xe0efff,0x4a6339,2));const sun=new THREE.DirectionalLight(0xffe9c9,3);sun.position.set(2,5,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshStandardMaterial({color:0x62764b,roughness:.88}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const h=H.buildHorseBreed('arabian'),r=R.buildRunner('marcus');scene.add(h,r);h.traverse(o=>{if(o.isMesh)o.castShadow=true;});r.traverse(o=>{if(o.isMesh)o.castShadow=true;});const cam=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,.1,100);cam.position.set(5,2.7,4);cam.lookAt(0,1.68,0);
function draw(t,v){H.gait(h,t,v);if(H.poseMountedRider)H.poseMountedRider(r,h,v);else {r.position.y=1.35*h.scale.x;R.animateHuman(r,.016,0,0);}renderer.render(scene,cam);renderer.getContext().finish();}
draw(0,0);window.test={draw,h,r,renderer,cam,scene,H};</script>`;
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;if(p==='/fixture'){res.setHeader('content-type','text/html');res.end(html);return}const f=join(root,p);res.setHeader('content-type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'})[extname(f)]||'application/octet-stream');res.end(await readFile(f))}catch{res.statusCode=404;res.end('missing')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const profile of [{name:'desktop',width:960,height:540},{name:'mobile',width:390,height:844}]){
for(const v of ['before','after']){
const p=await browser.newPage({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:1,reducedMotion:'reduce'});
const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&/shader|WebGL/i.test(m.text()))errors.push(m.text())});
await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(v==='before'&&u.pathname.endsWith('/estate-horses.js'))return r.fulfill({path:join(base,'estate-horses.js'),contentType:'text/javascript'});return r.continue()});
await p.goto(origin+'/fixture');await p.waitForFunction(()=>window.test);
if(profile.name==='mobile')await p.evaluate(()=>{test.cam.position.multiplyScalar(1.45);test.cam.lookAt(0,1.65,0);test.draw(0,0)});
await p.screenshot({path:join(out,'estate-'+profile.name+'-'+v+'-seated.jpg'),type:'jpeg'});
const a=await p.evaluate(()=>{const {h,r,renderer,draw}=test;for(let i=1;i<=12;i++)draw(i/60,12);const gl=renderer.getContext(),px=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);let samples=[];for(let i=13;i<=23;i++){const t=performance.now();draw(i/60,12);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,px);samples.push(performance.now()-t)}samples.sort((a,b)=>a-b);return {med:samples[5],max:samples.at(-1),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,legAngles:h.userData.legs.map(l=>l.userData.knee?.rotation.x??l.rotation.x),pelvis:r.userData.rig.hips.getWorldPosition(h.position.clone()).toArray(),riderKnees:r.userData.rig.legs.map(l=>l.knee.rotation.x),glError:gl.getError()}});
await p.screenshot({path:join(out,'estate-'+profile.name+'-'+v+'-gallop.jpg'),type:'jpeg'});
console.log(JSON.stringify({profile:profile.name,v,...a,errors}));await p.close();
}}
}finally{await browser.close();server.close()}
