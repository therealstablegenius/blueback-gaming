/**
 * Paired source-component regression, not a full Truth Ave browser build.
 * node docs/.../check.mjs <exact-parent checkout> <candidate checkout> <output>
 * Requires pinned Three r170 and Playwright (CHROMIUM_EXECUTABLE optional).
 * The atlas label renderer & city-selection module are fixture boundaries;
 * the actual tour profiles, nightmare renderer, rules and geodesic are loaded unchanged.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile, copyFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
const [base,candidate,outArg]=process.argv.slice(2);
assert(base && candidate && outArg,'usage: check.mjs parent candidate output');
const out=resolve(outArg), tmp=await mkdtemp(join(tmpdir(),'cpt-pair-'));
await mkdir(out,{recursive:true});
const require=createRequire(join(resolve(candidate),'package.json'));
let three;
try {three=require.resolve('three');} catch {three=createRequire(import.meta.url).resolve('three');}
const threeFile=join(dirname(three),'three.module.js');
const files=['london-nightmare.js','london-nightmare-core.js','werewolf-tour.js','gnc-apn-guidance.js','truth-ave-core.js'];
const fixtureCity=`import { tourCities } from './werewolf-tour.js';
const raw=tourCities(d=>({...d,transit:[{lane:0},{lane:0},{lane:0}]}),()=>null);
export let CITY={id:'ldn',anchor:{lat:51.51,lon:-0.12},nightmares:null};
export function select(id){ CITY=id==='ldn'?{id:'ldn',anchor:{lat:51.51,lon:-0.12},nightmares:null}:raw[id]; return CITY; }`;
const fixtureAtlas=`import * as THREE from './three.module.js';
export function labelSprite(text) {
 let map=null;
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=768;c.height=96;const ctx=c.getContext('2d');
  ctx.fillStyle='#d8b4fe';ctx.font='36px sans-serif';ctx.textAlign='center';ctx.fillText(text,384,55,750);
  map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
 }
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true}));s.scale.set(5,0.625,1);s.userData.label=text;return s;
}`;
const browserHTML=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#251e21;color:white;font:14px sans-serif}canvas{display:block} .nm-count{margin-left:6px} .center-top{position:absolute;top:8px;left:8px;pointer-events:none}#next{position:absolute;bottom:10px;left:10px;min-height:48px;min-width:140px}#ldn-msgs{display:none}</style><div class=center-top></div><button id=next>Approach lit door</button>
<script type="module">
import * as THREE from './three.module.js';
import { select } from './truth-ave-city.js';
import { makeGeodesic } from './truth-ave-core.js';
import { NightmareWorld } from './london-nightmare.js';
const c=select('cpt'),geo=makeGeodesic(c.anchor),fold=geo.toMeters(c.truth.lat1,c.truth.lon);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.05,150);
scene.background=new THREE.Color(0x1d2028);scene.add(camera);
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
r.setSize(innerWidth,innerHeight);r.setPixelRatio(1);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;document.body.append(r.domElement);
const hemi=new THREE.HemisphereLight(0xffe8d0,0x504052,2.0);scene.add(hemi);
const key=new THREE.DirectionalLight(0xffe8cc,3.1);scene.add(key);
const w=new NightmareWorld({scene,camera,atlas:{latLonToMeters:geo.toMeters,truthAve:{x:fold.x,southZ:fold.z}},still:true});
let rs=0;w.run.rng=()=>[.12,.56,.91][rs++%3];
const s=w.run.scenes[0],p={x:s.x,z:s.z+2,feet:0,interact:false,swipe:false,stage:0,onFoot:true,inFold:false};
const floor=new THREE.Mesh(new THREE.PlaneGeometry(36,36),new THREE.MeshStandardMaterial({color:0x48413c,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.position.set(s.x,0,s.z);scene.add(floor);
key.position.set(s.x+2,5,s.z+3);key.target.position.set(s.x,0,s.z);scene.add(key.target);
function frame(detail=false){
  const portrait=innerWidth<500,k=portrait?1.67:1;
  const d=detail?[1.05,2.95,1.25]:[3.2*k,2.35*k,3.5*k];
  camera.position.set(s.x+d[0],d[1],s.z+d[2]);camera.lookAt(s.x,detail?2.15:1.20,s.z);
  r.render(scene,camera);
}
const eventList=w.update(1/60,p).map(e=>e.t);
frame();
function step(){const a=w.run.active;if(!a)return;const n=a.nodes.find(n=>n.lit);p.x=n.x;p.z=n.z;eventList.push(...w.update(1/60,p).map(e=>e.t));frame();}
document.querySelector('#next').addEventListener('click',step);addEventListener('keydown',e=>{if(e.key==='Enter')step()});
window.fixture={snapshot(detail=false){frame(detail);return {calls:r.info.render.calls,triangles:r.info.render.triangles,label:w.stage?.children.find(c=>c.isSprite)?.userData.label,steps:w.run.active?.step??3,done:w.run.done.has(1),stageCleared:!w.stage,events:[...eventList],gl:r.getContext().getParameter(r.getContext().VERSION)}},detail(){frame(true)}};
</script>`;
for (const [tag,root] of [['before',base],['after',candidate]]) {
 const dir=join(tmp,tag);await mkdir(dir);
 for(const n of files) await copyFile(join(root,'axiom0-casino/floor',n),join(dir,n));
 await copyFile(threeFile,join(dir,'three.module.js'));
 await writeFile(join(dir,'package.json'),'{"type":"module"}');
 await writeFile(join(dir,'truth-ave-city.js'),fixtureCity);
 await writeFile(join(dir,'truth-ave-atlas.js'),fixtureAtlas);
 await writeFile(join(dir,'index.html'),browserHTML);
}
const load=async(tag,name)=>import(pathToFileURL(join(tmp,tag,name)).href);
function signature(root) {
 const h=createHash('sha256');
 root.updateMatrixWorld(true);root.traverse(o=>{
  h.update(JSON.stringify([o.type,o.name,o.matrix.elements,o.visible,o.count,o.userData?.label]));
  const g=o.geometry,m=o.material;
  if(g){for(const a of [g.attributes.position,g.index,o.instanceMatrix].filter(Boolean))h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}
  if(m) h.update(JSON.stringify([m.color?.getHex(),m.roughness,m.metalness,m.emissive?.getHex(),m.emissiveIntensity,m.opacity]));
 });return h.digest('hex');
}
function measure(T,prop){
 prop.position.set(0,0,0);prop.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(prop);let meshes=0,tri=0,textures=0;
 const all={};prop.traverse(o=>{
  if(!o.isMesh)return;meshes++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);if(o.material.map)textures++;
  const g=o.geometry;g.computeBoundingBox();const a=[];
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){const mx=o.matrixWorld.clone();if(o.isInstancedMesh){const im=new T.Matrix4();o.getMatrixAt(i,im);mx.multiply(im);}const b=g.boundingBox.clone().applyMatrix4(mx);a.push({min:b.min.toArray(),max:b.max.toArray()})}
  all[o.name||'unnamed'+meshes]=a;
 });
 return {meshes,tri,textures,bounds:[box.min.toArray(),box.max.toArray()],all};
}
function fakeWorld(T,mod,core,geo,c,sceneId){
 const w=Object.create(mod.NightmareWorld.prototype);w.scene=new T.Scene();w.light=new T.PointLight();
 let rs=0;const fold=geo.toMeters(c.truth?.lat1??51.5,c.truth?.lon??-.12);
 w.run=new core.NightmareRun(geo.toMeters,{x:fold.x,southZ:fold.z},()=>[.12,.56,.91][rs++%3],c.nightmares);
 w.run.start(w.run.scenes[sceneId-1]);w.build();return w;
}
const results={};const keys=['ldn','dxb','cpt','tyo','anc'];
for(const tag of ['before','after']){
 const T=await load(tag,'three.module.js'),city=await load(tag,'truth-ave-city.js'),core=await load(tag,'london-nightmare-core.js'),geoMod=await load(tag,'truth-ave-core.js'),mod=await load(tag,'london-nightmare.js');
 assert.equal(T.REVISION,'170');const records={};let counter;
 for(const id of keys)for(let n=1;n<=9;n++){
  const c=city.select(id),geo=geoMod.makeGeodesic(c.anchor),w=fakeWorld(T,mod,core,geo,c,n);
  const sign=w.stage.children.find(o=>o.isSprite).userData.label;
  const sceneHash=signature(w.stage),nodes=w.nodes.map(signature),rules=JSON.stringify(w.run.active);
  records[id+':'+n]={sceneHash,sign,nodes,rules};
  if(id==='cpt'&&n===1){
   counter=measure(T,w.prop);
   if(tag==='after'){
    const roof=w.prop.getObjectByName('roof'),attr=roof.geometry.getAttribute('position');
    const near=(x,y)=>assert(Math.abs(x-y)<1e-5,`${x} vs ${y}`);
    assert.equal(attr.count,644);
    near(attr.getX(8*4)-attr.getX(0),.0762);
    near(attr.getY(0)-attr.getY(4*4),.0175);
    near(attr.getY(0)-attr.getY(1),.0015);
    near((attr.getY(0)-attr.getY(2))/1.5,Math.tan(10*Math.PI/180));
    const slope=Math.tan(10*Math.PI/180);
    for(const z of [-.56,.56]){
      const beam=w.prop.getObjectByName('purlin-'+z);
      // Check every top corner lies exactly on the sheet's underside valley plane;
      // previous horizontally aligned trial intersected the visible roof.
      for(const x of [-.5,.5]) for(const zz of [-.5,.5]){
       const corner=new T.Vector3(x,.5,zz).applyMatrix4(beam.matrixWorld);
       near(corner.y,2.20-slope*corner.z-.0175/2-.0015);
      }
      const underside=new T.Vector3(0,-.5,0).applyMatrix4(beam.matrixWorld);
      for(const xx of [-.65,.65]){
       const post=w.prop.getObjectByName('post-'+xx+'-'+z);
       near(post.position.y+post.scale.y/2, underside.y-slope*(z-underside.z));
      }
    }
    for(const name of ['cup--0.3','cup-0.3']) {
      const cup=w.prop.getObjectByName(name);
      assert.equal(cup.geometry.type,'LatheGeometry');
      assert(cup.geometry.parameters.points.some(p=>p.x===0 && p.y===.009));
    }
    assert.equal(roof.material.metalness,.62);assert.equal(roof.material.roughness,.54);
    counter.roofSpec={corrugationPitchM:.0762,corrugationDepthM:.0175,thicknessM:.0015,slopeDeg:10,metalness:roof.material.metalness,roughness:roof.material.roughness};
   }
   const asset=w.capeShebeen, first=w.prop;
   w.clear();assert(!w.stage&&!first.parent.parent);
   w.build();if(asset)assert.equal(w.capeShebeen,asset,'reuse same group and instance buffers');
   records[id+':'+n].reuse=asset===w.capeShebeen;
  }
  w.clear();assert.equal(w.scene.children.length,0);
 }
 results[tag]={counter,records};
}
const a=results.after,b=results.before;
assert.equal(b.records['cpt:1'].sign,"THE SLAUGHTERED LAMB'S COUSIN");
assert.equal(a.records['cpt:1'].sign,'THE SHEBEEN AT THE END OF THE STREET');
let unchanged=0;
for(const k of Object.keys(a.records)){
 if(k==='cpt:1'){assert.deepEqual(a.records[k].nodes,b.records[k].nodes);assert.equal(a.records[k].rules,b.records[k].rules);continue;}
 assert.deepEqual(a.records[k],b.records[k],k);unchanged++;
}
const v=a.counter.all, near=(x,y,eps=1e-5)=>assert(Math.abs(x-y)<eps,`${x} vs ${y}`);
const posts=Object.keys(v).filter(x=>x.startsWith('post-'));
assert.equal(posts.length,4);
for(const post of posts) {
 const z=post.endsWith('--0.56')?-.56:.56;
 near(v[post][0].min[1],0);
 assert(v[post][0].max[1]>=v['purlin-'+z][0].min[1]);
 assert(v[post][0].min[0]>v['purlin-'+z][0].min[0]);
 assert(v[post][0].max[0]<v['purlin-'+z][0].max[0]);
}
near(v['counter-plinth'][0].min[1],0);
near(v['counter-plinth'][0].max[1],v['counter-cabinet'][0].min[1]);
near(v['counter-cabinet'][0].max[1],v.countertop[0].min[1]);
near(v.countertop[0].max[1],1.04);
for(const name of ['cup--0.3','cup-0.3'])near(v[name][0].min[1],v.countertop[0].max[1]);
near(v.roof[0].max[0]-v.roof[0].min[0],1.524);
assert(a.counter.bounds[0][0]>=-.800001 && a.counter.bounds[1][0]<=.800001 && a.counter.bounds[0][2]>=-.800001 && a.counter.bounds[1][2]<=.800001);
assert(a.counter.tri<2000);assert.equal(a.counter.textures,0);
const report={unchangedScenePairs:unchanged,before:b.counter,after:a.counter,beforeSign:b.records['cpt:1'].sign,afterSign:a.records['cpt:1'].sign,targetRulesParity:true,targetDoorMeshesParity:true,repeatEntryReuse:a.records['cpt:1'].reuse,browser:[]};
await writeFile(join(out,'metrics.json'),JSON.stringify(report,null,2)+'\n');
console.log('CPU: 44 non-target scenes identical; target rule/door parity; support posts, plinth, countertop, seated tumblers, roof width, footprint/triangle/texture budget; repeat entrance/cleanup pass.');
let browser;
const server=createServer(async(req,res)=>{
 try{const url=new URL(req.url,'http://127.0.0.1'),name=url.pathname.slice(1);
 if(!/^(before|after)\/[a-z0-9.-]+$/i.test(name))throw Error('path');
 const body=await readFile(join(tmp,name));res.setHeader('Content-Type',name.endsWith('.html')?'text/html':'text/javascript');res.end(body);}
 catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 let p;
 try {p=require('playwright');} catch {try{p=createRequire(import.meta.url)('playwright');}catch{p=createRequire(join(resolve(candidate),'engine/axiom/package.json'))('playwright');}}
 browser=await p.chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout:20000});
 for(const [mode,viewport,hasTouch] of [['desktop',{width:960,height:640},false],['touch',{width:390,height:844},true]]){
  for(const tag of ['before','after']){
   const page=await browser.newPage({viewport,hasTouch,isMobile:hasTouch,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.abort());
   try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+tag+'/index.html',{timeout:20000});
    await page.waitForFunction(()=>!!window.fixture,undefined,{timeout:20000});
    const start=await page.evaluate(()=>fixture.snapshot());
    assert(start.events.includes('start'));assert(start.gl.includes('WebGL 2'));assert(start.calls>0);assert.equal(start.label,tag==='before'?report.beforeSign:report.afterSign);
    await page.locator('canvas').screenshot({path:join(out,mode+'-'+tag+'.jpg'),type:'jpeg',quality:75,timeout:20000});
    if(mode==='desktop'){await page.evaluate(()=>fixture.detail());await page.locator('canvas').screenshot({path:join(out,'detail-'+tag+'.jpg'),type:'jpeg',quality:80,timeout:20000});}
    for(let k=0;k<3;k++){if(hasTouch)await page.locator('#next').tap();else await page.keyboard.press('Enter');}
    const end=await page.evaluate(()=>fixture.snapshot());assert(end.done&&end.stageCleared);assert(end.events.includes('win'));assert.equal(errors.length,0,errors.join('\n'));
    report.browser.push({mode,tag,start,end,errors,passed:true});
   }catch(e){report.browser.push({mode,tag,passed:false,error:String(e),errors});}
   finally{await page.close();}
  }
 }
} catch(e){report.browser.push({passed:false,error:String(e)});}
finally{await browser?.close();server.close();}
await writeFile(join(out,'metrics.json'),JSON.stringify(report,null,2)+'\n');
console.log('Browser source-component checks:',report.browser.map(x=>[x.mode,x.tag,x.passed,x.error]));
assert.equal(report.browser.filter(x=>x.passed).length,4,'four paired browser fixture passes required');
