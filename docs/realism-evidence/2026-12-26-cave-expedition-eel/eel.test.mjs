import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const parent='bdae3717df2d7354ae58c4e24f326c01d3d21766', path='axiom0-casino/floor/cave-kit.js';
const old=process.env.BASELINE_FILE?readFileSync(process.env.BASELINE_FILE,'utf8'):execFileSync('git',['show',parent+':'+path],{encoding:'utf8'});
const next=readFileSync(process.env.CANDIDATE_FILE||path,'utf8');
const threePath=resolve(process.env.THREE_MODULE||'dist-casino/casino-floor/three.module.js');
const tmp=mkdtempSync(join(tmpdir(),'blueback-eel-'));
const threeUrl=pathToFileURL(threePath).href;
const THREE=await import(threeUrl);
const shim=join(tmp,'three.mjs');
writeFileSync(shim,`export * from ${JSON.stringify(threeUrl)};
export class WebGLRenderer {
  domElement={setAttribute(){}};
  getContext(){return {getExtension(){return null},getParameter(){return ''}}}
  setPixelRatio(){} setSize(){} render(){}
}`);
function element(){
 const handlers={};return {style:{},dataset:{},textContent:'',clientWidth:960,clientHeight:540,
 appendChild(){},setPointerCapture(){},addEventListener(k,f){(handlers[k]??=[]).push(f)},
 fire(k,e={}){for(const f of handlers[k]||[])f({preventDefault(){},target:{},pointerId:1,pointerType:'touch',button:0,...e})}};
}
const makeFixture=async(source,tier,id)=>{
 const stage=element(), nodes=Object.fromEntries(['mode-badge','prompt','o2-bar-wrap','o2-val','o2-fill','done'].map(k=>[k,element()]));
 const buttons=Object.fromEntries(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyF','Space','ShiftLeft'].map(code=>[code,Object.assign(element(),{dataset:{code}})]));
 const win=element(),doc=element();
 Object.assign(globalThis,{location:{search:'?quality='+tier},matchMedia:q=>({matches:q.includes('pointer')&&tier==='low'}),devicePixelRatio:1,
  window:win,document:Object.assign(doc,{querySelector:()=>stage,querySelectorAll:()=>Object.values(buttons),getElementById:k=>nodes[k]}),
  requestAnimationFrame(){},ResizeObserver:class{observe(){}}});
 const file=join(tmp,id+'.mjs');writeFileSync(file,source.replace("'./three.module.js'",JSON.stringify(pathToFileURL(shim).href))+
  '\nexport {eelRings,eelSides,eelGeo,eelBody,eelSegs,eelEyes,eelGroup,updateEelVisual,step,playerGroup,anchorPos,rappel,state,scene,keys,ropeMesh,camera};\n');
 const orig=Math.random;let seed=314159;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32;
 try{return {...await import(pathToFileURL(file).href),nodes,buttons,win,doc};}finally{Math.random=orig;}
};
const outcomes={}, snapshots={};
const vec=(attr,i)=>new THREE.Vector3().fromBufferAttribute(attr,i);
function inspect(f){
 const g=f.eelGeo, p=g.attributes.position, n=g.attributes.normal, idx=g.index.array;
 const welded=new Map(), ids=[];for(let i=0;i<p.count;i++){const k=vec(p,i).toArray().map(x=>Math.round(x*1e6)).join(',');if(!welded.has(k))welded.set(k,welded.size);ids.push(welded.get(k));}
 const edges=new Map();let degenerate=0,volume=0,normalInvalid=0;
 const tri=new THREE.Triangle(),closest=new THREE.Vector3(),cross=new THREE.Vector3();
 let nearest=f.eelEyes.map(()=>Infinity);
 for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2];const v=[ids[a],ids[b],ids[c]];
 for(let j=0;j<3;j++){const key=[v[j],v[(j+1)%3]].sort((a,b)=>a-b).join(',');const e=edges.get(key)||[0,0];e[0]++;e[1]+=v[j]<v[(j+1)%3]?1:-1;edges.set(key,e);}
 tri.set(vec(p,a),vec(p,b),vec(p,c));if(tri.getArea()<1e-10)degenerate++;
 volume+=tri.a.dot(cross.crossVectors(tri.b,tri.c))/6;
 for(let j=0;j<f.eelEyes.length;j++){const q=f.eelEyes[j].position.clone().add(f.eelSegs[0].position);tri.closestPointToPoint(q,closest);nearest[j]=Math.min(nearest[j],closest.distanceTo(q));}
 }
 for(let i=0;i<n.count;i++)if(Math.abs(vec(n,i).length()-1)>1e-5)normalInvalid++;
 const stride=f.eelSides+1,count=p.count;let seam=0;
 for(let i=0;i<Math.floor(count/stride);i++)seam=Math.max(seam,vec(n,i*stride).angleTo(vec(n,i*stride+f.eelSides))*180/Math.PI);
 g.computeBoundingBox();
 return {verts:p.count,triangles:idx.length/3,boundary:[...edges.values()].filter(e=>e[0]===1).length,nonManifold:[...edges.values()].filter(e=>e[0]>2).length,wrongWinding:[...edges.values()].filter(e=>e[0]===2&&e[1]!==0).length,degenerate,volume,normalInvalid,seamDegrees:seam,eyeSurfaceDistance:nearest,eyeGap:nearest.map(d=>d-.04),bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]};
}
function gameplay(f,tier){
 const samples=[];const take=()=>samples.push({mode:f.nodes['mode-badge'].textContent,player:f.playerGroup.position.toArray(),camera:f.camera.position.toArray(),oxygen:f.state.oxygen,grounded:f.state.grounded,rappel:{...f.rappel},keys:{...f.keys},eel:f.eelGroup.position.toArray(),rotation:f.eelGroup.rotation.y,rope:f.ropeMesh.scale.toArray(),end:f.nodes.done.style.display||''});
 const ticks=n=>{for(let i=0;i<n;i++)f.step(1/60);take();};
 const hold=(code,on)=>tier==='low'?f.buttons[code].fire(on?'pointerdown':'pointerup') :f.win.fire(on?'keydown':'keyup',{code});
 const toggle=()=>{if(tier==='low')f.buttons.KeyE.fire('click');else {hold('KeyE',true);hold('KeyE',false);}};
 f.playerGroup.position.set(0,12,2); toggle();hold('KeyS',true);ticks(45);hold('KeyS',false);assert.equal(f.nodes['mode-badge'].textContent,'MODE: RAPPELLING');toggle();
 f.playerGroup.position.set(0,0,-18);f.state.velY=0;hold('KeyW',true);ticks(12);assert.match(f.nodes['mode-badge'].textContent,/CRAWLING/);
 if(tier==='low')f.buttons.KeyW.fire('pointercancel');else f.win.fire('blur');assert.equal(f.keys.KeyW,false);
 f.playerGroup.position.set(0,-1.8,-48);f.state.velY=0;hold('ShiftLeft',true);ticks(20);hold('ShiftLeft',false);assert.match(f.nodes['mode-badge'].textContent,/SWIMMING/);
 f.playerGroup.position.copy(f.eelGroup.position);f.state.stunTimer=0;ticks(1);assert.ok(f.state.stunTimer>0);
 f.playerGroup.position.set(0,0,-80);f.state.velY=0;ticks(1);assert.equal(f.nodes.done.style.display,'flex');return samples;
}
test('scope fence: exact non-eel source parity; source modules parse and no new imports',()=>{
 const a=old.indexOf('    const eelRings=18'),b=old.indexOf('    updateEelVisual();',a);
 const c=next.indexOf('    const eelRings=18'),d=next.indexOf('    updateEelVisual();',c);
 assert.equal(old.slice(0,a),next.slice(0,c));assert.equal(old.slice(b),next.slice(d));assert.ok(next.includes('const eelRings=18'));
});
for(const tier of ['high','low','auto']){
 test(tier+' original body geometry preserved, closed skin, contact, seam and scoped playable handler parity',async()=>{
 const before=await makeFixture(old,tier,'before-'+tier), after=await makeFixture(next,tier,'after-'+tier);
 const metrics={before:[],after:[]};let maxShift=0;const stride=after.eelSides+1;
 for(let phase=0;phase<48;phase++){
  const t=phase*Math.PI*2/48;
  for(const f of [before,after]){for(let i=0;i<7;i++)f.eelSegs[i].position.x=Math.sin(t-i*.7)*.14;f.updateEelVisual();}
  const a=inspect(before),b=inspect(after);metrics.before.push(a);metrics.after.push(b);
  assert.equal(a.boundary,2*before.eelSides);assert.equal(b.boundary,0);assert.equal(b.nonManifold,0);assert.equal(b.wrongWinding,0);assert.equal(b.degenerate,0);assert.ok(b.volume>0);
  assert.equal(b.normalInvalid,0);assert.ok(b.seamDegrees<.03);assert.ok(b.eyeGap.every(g=>g<=0),JSON.stringify(b.eyeGap));
  const p=before.eelGeo.attributes.position,q=after.eelGeo.attributes.position;
  for(let i=0;i<p.count;i++)maxShift=Math.max(maxShift,vec(p,i).distanceTo(vec(q,i+stride)));
  if(phase===8&&(tier==='high'||tier==='low'))snapshots[tier]=Object.fromEntries([['before',before],['after',after]].map(([k,f])=>[k,{position:Array.from(f.eelGeo.attributes.position.array),index:Array.from(f.eelGeo.index.array),color:Array.from(f.eelGeo.attributes.color.array),eyeCenters:f.eelEyes.map(e=>e.position.clone().add(f.eelSegs[0].position).toArray())}]));
 }
 assert.ok(maxShift<1e-6);assert.equal(before.eelBody.material.type,after.eelBody.material.type);
 assert.equal(before.eelBody.material.color.getHex(),after.eelBody.material.color.getHex());
 assert.equal(before.eelGroup.children.length,after.eelGroup.children.length);
 for(const f of [before,after])for(let i=0;i<7;i++)f.eelSegs[i].position.x=Math.sin(f.state.time*8-i*.7)*.14;
 // Mocked DOM/renderer: original actual handlers, rule stepping and HUD, not a browser.
 // Each fixture's closures have captured the source's elements. The step completion queries global document.
 const run=f=>{globalThis.document=f.doc;const orig=Math.random;let seed=27;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32;try{return gameplay(f,tier);}finally{Math.random=orig;}};
 assert.deepEqual(run(before),run(after));
 const summarize=m=>({vertices:m[0].verts,triangles:m[0].triangles,boundaryEdges:m[0].boundary,maxSeamDegrees:Math.max(...m.map(x=>x.seamDegrees)),eyeGapsPositive:m.flatMap(x=>x.eyeGap).filter(x=>x>0).length,maxEyeGapMm:1000*Math.max(...m.flatMap(x=>x.eyeGap)),maxEyeCenterDistanceMm:1000*Math.max(...m.flatMap(x=>x.eyeSurfaceDistance)),lengthM:m[0].bounds[1][2]-m[0].bounds[0][2],nonManifold:m[0].nonManifold,wrongWinding:m[0].wrongWinding});
 outcomes[tier]={poses:48,before:summarize(metrics.before),after:summarize(metrics.after),originalRingMaxShiftM:maxShift,gameplaySnapshots:5,groupChildrenBefore:before.eelGroup.children.length,groupChildrenAfter:after.eelGroup.children.length,visibleBodyMeshesBefore:1,visibleBodyMeshesAfter:1};
 });
}
test.after(()=>{const out=process.env.EVIDENCE_DIR||'.';writeFileSync(join(out,'metrics.json'),JSON.stringify(outcomes,null,2));writeFileSync(join(out,'mesh-snapshots.json'),JSON.stringify(snapshots));rmSync(tmp,{recursive:true,force:true});});
