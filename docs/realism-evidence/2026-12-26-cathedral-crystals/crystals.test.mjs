import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,writeFileSync,mkdtempSync,cpSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const BASE='ecb8bfef7f3c5a297b4aba57a58c1f541297a39a';
const PATH='axiom0-casino/floor/cave-world.js';
const candidate=readFileSync(process.env.CANDIDATE_SOURCE||PATH,'utf8');
const baseline=process.env.BASELINE_SOURCE?readFileSync(process.env.BASELINE_SOURCE,'utf8'):execFileSync('git',['show',BASE+':'+PATH],{encoding:'utf8'});
const page=readFileSync(process.env.PAGE_SOURCE||'axiom0-casino/floor/cave-world-page.js','utf8');
const html=readFileSync(process.env.HTML_SOURCE||'axiom0-casino/floor/cave-world.html','utf8');
const dir=mkdtempSync(join(tmpdir(),'blueback-crystals-'));
writeFileSync(join(dir,'package.json'),'{"type":"module"}');
cpSync(process.env.THREE_SOURCE||'in-the-margin/game/js/three.module.js',join(dir,'three.module.js'));
writeFileSync(join(dir,'before.js'),baseline);writeFileSync(join(dir,'after.js'),candidate);
const load=file=>import(pathToFileURL(join(dir,file)));
const T=await load('three.module.js'), b=await load('before.js'),a=await load('after.js');
assert.equal(T.REVISION,'170');
const downward=new T.Vector3(0,-1,0), ray=new T.Raycaster(), matrix=new T.Matrix4();
const data=(c)=>{
  c.group.updateMatrixWorld(true);
  const crystals=c.group.children.filter(m=>m.isInstancedMesh&&m.geometry.type==='CylinderGeometry');
  const rock=c.group.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&m.material.vertexColors);
  const water=c.group.children.find(m=>m.material?.isShaderMaterial);
  return {crystals,rock,water};
};
const build=(f,options)=>{const scene=new T.Scene();const start=performance.now();const c=f.createCathedralCave(scene,options);return {c,ms:performance.now()-start,...data(c)}};
const options=[{seed:7},{seed:7,low:true},{seed:8},{seed:17,low:true},{seed:7,rings:350,sides:36,low:true}];
const pairs=options.map(o=>({o,b:build(b,o),a:build(a,o)}));
function metric(f){
  let rows=[];
  for(const [cluster,m] of f.crystals.entries())for(let n=0;n<m.count;n++){
    m.getMatrixAt(n,matrix);
    const q=new T.Vector3(0,-.5,0).applyMatrix4(matrix);
    const sample=f.c.samples[f.c.info(q).i];
    // Independent probe: all actual rendered rock chunks, actual root cap
    // center transformed by the instance matrix, not generator target.
    ray.set(new T.Vector3(q.x,sample.p.y,q.z),downward);
    const r=ray.intersectObjects(f.rock,false)[0]?.point,w=ray.intersectObject(f.water,false)[0]?.point;
    rows.push({cluster,n,x:q.x,y:q.y,z:q.z,rockY:r?.y??null,waterY:w?.y??null,gap:r?q.y-r.y:null,wet:!!(r&&w&&r.y<w.y+.08)});
  }
  return {rows,missing:rows.filter(r=>r.gap===null).length,hover:rows.filter(r=>r.gap>.02).length,deep:rows.filter(r=>r.gap<-.15).length,seated:rows.filter(r=>r.gap!==null&&Math.abs(r.gap+.08)<.002).length,wet:rows.filter(r=>r.wet).length,maxGap:Math.max(...rows.map(r=>r.gap)),minGap:Math.min(...rows.map(r=>r.gap)),buildMs:f.ms};
}
const metrics=pairs.map(({o,b,a})=>({options:o,before:metric(b),after:metric(a)}));
test('source scope is exactly the crystal placement and nearby light positions',()=>{
  const isolate=s=>s.replace(/  (?:\/\/ Ground the original[\s\S]*?)?for\(const t of \[\.1,\.2,\.25,\.37,\.52,\.58,\.75,\.84,\.9\]\)\{[\s\S]*?(?=  for\(const t of \[\.22,\.55,\.86\]\))/,'');
  assert.notEqual(candidate,baseline);assert.equal(isolate(candidate),isolate(baseline));
});
test('actual mesh root contact across seeds and tiers; dry bank preferred without inventing terrain',()=>{
 for(const {before,after} of metrics){
   assert.equal(before.rows.length,54);assert.equal(after.rows.length,54);
   assert.equal(before.missing,0);assert.ok(before.hover>=40);
   assert.equal(after.missing,0);assert.equal(after.hover,0);assert.equal(after.deep,0);assert.equal(after.seated,54);
   assert.ok(after.wet<=4);
 }
});
function shaArray(arr){return Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength).toString('base64');}
function geometry(m){const g=m.geometry;return {type:g.type,attrs:Object.fromEntries(Object.entries(g.attributes).map(([n,v])=>[n,shaArray(v.array)])),index:g.index?shaArray(g.index.array):null};}
function signature(f){
 return f.c.group.children.filter(m=>m.isMesh).map(m=>({geometry:geometry(m),count:m.count??1,
  // Only crystal translations may differ. All other instance matrices and
  // colors must remain bit-identical.
  instances:m.isInstancedMesh&&!f.crystals.includes(m)?shaArray(m.instanceMatrix.array):null,
  colors:m.instanceColor?shaArray(m.instanceColor.array):null,
  material:{type:m.material.type,color:m.material.color?.getHex(),roughness:m.material.roughness,metalness:m.material.metalness,emissive:m.material.emissive?.getHex(),opacity:m.material.opacity,map:m.material.map?shaArray(m.material.map.image.data):null}}));
}
test('unchanged geometry, colors, texture bytes, materials, non-crystal transforms and per-instance rotation/scale; no draw or triangle growth',()=>{
 for(const {b,a} of pairs){
  assert.deepEqual(signature(a),signature(b));
  for(let k=0;k<9;k++)for(let n=0;n<6;n++){
    a.crystals[k].getMatrixAt(n,matrix);const ma=matrix.toArray();b.crystals[k].getMatrixAt(n,matrix);const mb=matrix.toArray();
    assert.deepEqual(ma.slice(0,12),mb.slice(0,12));assert.equal(ma[15],mb[15]);
  }
 }
});
test('six chamber stops, collision/floor/water and timed/reduced motion remain unchanged',()=>{
 for(const {b,a} of pairs){
  for(const t of [.02,.20,.38,.55,.75,.86]){
    let p=b.c.teleport(t),p2=a.c.teleport(t);assert.deepEqual(p,p2);
    let at=b.c.info(p);assert.deepEqual(at,a.c.info(p2));assert.equal(a.c.floorAt(p,at.i),b.c.floorAt(p,at.i));assert.equal(a.c.waterLevelAt(at.i),b.c.waterLevelAt(at.i));
    for(const offset of [new T.Vector3(),new T.Vector3(70,-80,33),new T.Vector3(12,15,-21)]){
      const q=p.clone().add(offset);assert.deepEqual(a.c.constrain(q,at.i),b.c.constrain(q,at.i));
    }
    for(const f of [a,b]){f.c.prepareView(p);assert.ok(f.c.group.children.filter(m=>m.isLight).every(l=>Number.isFinite(l.intensity)&&l.position.toArray().every(Number.isFinite)));}
  }
  a.c.update(.25);b.c.update(.25);assert.equal(a.water.material.uniforms.time.value,b.water.material.uniforms.time.value);
 }
 for(const f of [a,b]){const c=build(f,{seed:7,rings:100,sides:24,low:true,reducedMotion:true});c.c.update(.5);assert.equal(c.water.material.uniforms.time.value,0);}
});
function cpuPage(f,touch){
 const events=()=>({handlers:new Map(),addEventListener(k,fn){if(!this.handlers.has(k))this.handlers.set(k,[]);this.handlers.get(k).push(fn);},emit(k,e={}){for(const fn of this.handlers.get(k)||[])fn({preventDefault(){},target:{closest:()=>null},...e});}});
 const el=()=>({...events(),style:{},children:[],classList:{toggle(){}},setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];},appendChild(x){this.children.push(x)},focus(){},setPointerCapture(){}});
 const doc={...events(),body:el(),hidden:false,createElement:el};
 const els=new Map();doc.getElementById=id=>{if(!els.has(id))els.set(id,el());return els.get(id)};
 const btns=[...html.matchAll(/data-key="([^"]+)"/g)].map(m=>({...el(),dataset:{key:m[1]}}));doc.querySelectorAll=()=>btns;
 const evt=events(),ticks=[],win={};let rendered=0;
 class StubRenderer{constructor(){this.domElement=el()}setPixelRatio(){}setSize(){}render(){rendered++}}
 class FixedClock{getDelta(){return .04}}
 const three={...T,WebGLRenderer:StubRenderer,Clock:FixedClock};
 const code=page.replace(/^import .*?;\n/gm,'');
 new Function('THREE','createCathedralCave','sectionName','document','window','location','matchMedia','innerWidth','innerHeight','devicePixelRatio','addEventListener','requestAnimationFrame',code)(three,f.createCathedralCave,f.sectionName,doc,win,{search:touch?'?quality=low':''},q=>({matches:touch&&q.includes('pointer')}),touch?390:1000,touch?844:650,1,evt.addEventListener.bind(evt),fn=>ticks.push(fn));
 const run=n=>{for(let i=0;i<n;i++)ticks.shift()();};
 doc.getElementById('click').emit('click');assert.equal(doc.getElementById('click').hidden,true);
 const {CAVE:c}=win;const pos=()=>c.camera.position.toArray();
 const places=[];
 for(let n=1;n<=6;n++){if(touch)doc.getElementById('stops').children[n-1].onclick();else evt.emit('keydown',{key:String(n),code:'Digit'+n});run(1);places.push(doc.getElementById('place').textContent);}
 c.go(2);run(1);const start=pos();
 const button=btns.find(x=>x.dataset.key==='KeyW');
 if(touch)button.emit('pointerdown',{pointerId:1});else evt.emit('keydown',{code:'KeyW'});
 run(10);const moved=pos();assert.ok(new T.Vector3(...start).distanceTo(new T.Vector3(...moved))>1);
 if(touch)button.emit('pointercancel',{pointerId:1});else evt.emit('blur');run(2);const stop=pos();run(4);assert.ok(new T.Vector3(...stop).distanceTo(new T.Vector3(...pos()))<.005);
 if(touch)doc.getElementById('walk-toggle').onclick();else evt.emit('keydown',{code:'KeyG'});
 run(10);assert.equal(doc.getElementById('mode').textContent,'WALKING');
 if(touch)doc.getElementById('walk-toggle').onclick();else evt.emit('keydown',{code:'KeyG'});
 assert.equal(doc.getElementById('mode').textContent,'FLYING');assert.ok(rendered>20);
 return {places,start,moved,stop,final:pos(),rendered};
}
test('paired actual cave page source CPU input: six stops, enter, motion cancellation, walk/fly, desktop/touch handlers',()=>{
 for(const touch of [false,true])assert.deepEqual(cpuPage(a,touch),cpuPage(b,touch));
});
if(process.env.EVIDENCE_DIR){
 const target=resolve(process.env.EVIDENCE_DIR);writeFileSync(join(target,'metrics.json'),JSON.stringify(metrics,null,2)+'\n');
 // Exact cross-section ray probes and projected actual crystal triangles.
 const views={};
 for(const {o,b,a} of pairs.slice(0,2))for(const [label,f] of [['before',b],['after',a]]){
  const i=Math.floor(.52*f.c.rings),s=f.c.samples[i],profile=[];
  for(let x=-s.rx-4;x<=s.rx+4;x+=.18){
   const p=s.p.clone().addScaledVector(s.N,x);ray.set(new T.Vector3(p.x,s.p.y,p.z),downward);
   const rock=ray.intersectObjects(f.rock,false)[0]?.point,water=ray.intersectObject(f.water,false)[0]?.point;
   profile.push([x,rock?rock.y-s.p.y:null,water?water.y-s.p.y:null]);
  }
  const cluster=f.crystals[4],g=cluster.geometry,idx=g.index,ps=g.attributes.position,tris=[];
  for(let n=0;n<cluster.count;n++){
   cluster.getMatrixAt(n,matrix);
   for(let t=0;t<idx.count;t+=3){let poly=[];for(let k=0;k<3;k++){const v=new T.Vector3().fromBufferAttribute(ps,idx.getX(t+k)).applyMatrix4(matrix).sub(s.p);poly.push([v.dot(s.N),v.y,v.dot(s.T)]);}tris.push(poly);}
  }
  views[(o.low?'low':'high')+'-'+label]={profile,tris};
 }
 writeFileSync(join(target,'section-data.json'),JSON.stringify(views));
}
test.after(()=>rmSync(dir,{recursive:true,force:true}));
