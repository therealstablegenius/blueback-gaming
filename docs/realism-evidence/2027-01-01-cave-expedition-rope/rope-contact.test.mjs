import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const parent='02ec9a88ddf31b000bcb5f050d77160cae208631', path='axiom0-casino/floor/cave-kit.js';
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
  '\nexport {eelRings,eelSides,eelGeo,eelBody,eelSegs,eelEyes,eelGroup,updateEelVisual,step,playerGroup,anchorPos,rappel,state,scene,keys,ropeMesh,camera,torso,hip,model};\n');
 const orig=Math.random;let seed=314159;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32;
 try{return {...await import(pathToFileURL(file).href),nodes,buttons,win,doc};}finally{Math.random=orig;}
};
function measure(f){
 const top=f.ropeMesh.localToWorld(new THREE.Vector3());
 const tip=f.ropeMesh.localToWorld(new THREE.Vector3(0,-1,0));
 const target=f.torso.localToWorld(new THREE.Vector3(0,.08,-.21));
 return {gap:tip.distanceTo(target),anchorGap:top.distanceTo(f.anchorPos),rootGap:tip.distanceTo(f.playerGroup.position),length:f.ropeMesh.scale.y};
}
function snapshot(f){
 return {player:f.playerGroup.position.toArray(),rappel:{...f.rappel},state:{...f.state},
 keys:{...f.keys},model:f.model.quaternion.toArray(),hip:f.hip.position.toArray(),
 camera:f.camera.position.toArray(),cameraRotation:f.camera.quaternion.toArray(),
 mode:f.nodes['mode-badge'].textContent,oxygen:f.nodes['o2-val'].textContent,
 done:f.nodes.done.style.display||'',eel:f.eelGroup.position.toArray(),eelVertices:f.eelGeo.attributes.position.count,
 eelTriangles:f.eelGeo.index.count/3,sceneObjects:f.scene.children.length};
}
function tick(f,tier,action,i,first){
 globalThis.document=f.doc;
 const hold=(code,on)=>tier==='low'?f.buttons[code].fire(on?'pointerdown':'pointerup'):f.win.fire(on?'keydown':'keyup',{code});
 const toggle=()=>{if(tier==='low')f.buttons.KeyE.fire('click');else{hold('KeyE',true);hold('KeyE',false);}};
 if(action==='start'){f.playerGroup.position.set(0,12,2);toggle();}
 if(action==='detach')toggle();
 if(action==='cap'){f.rappel.active=true;f.rappel.length=11.99;f.rappel.descentVel=6;}
 if(action==='crawl'&&first){f.playerGroup.position.set(0,0,-18);f.state.velY=0;}
 if(action==='swim'&&first){f.playerGroup.position.set(0,-1.8,-48);f.state.velY=0;}
 if(action==='eel'){f.playerGroup.position.copy(f.eelGroup.position);f.state.stunTimer=0;}
 if(action==='exit'){f.playerGroup.position.set(0,0,-80);f.state.velY=0;}
 const code=({descend:'KeyS',swing:'KeyD',kick:'Space',return:'KeyA',climb:'KeyW',cap:'KeyS',crawl:'KeyW',swim:'ShiftLeft'})[action];
 // Paired deterministic RNG preserves bubble placement and physics exactly.
 const orig=Math.random;let seed=i+12345;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32;
 try{if(code)hold(code,true);f.step(1/60);if(code)hold(code,false);}finally{Math.random=orig;}
 return {snapshot:snapshot(f),measure:measure(f)};
}
test('original eel geometry, map/course, materials, animation and control source remain exact outside render-only rope hunks',()=>{
 const withoutNew=next.replace(/    \/\/ Render-only attachment[\s\S]*?\n    }\n\n    const rappel/,'\n    const rappel')
   .replace("updateRopeVisual(rappel.active);\n","");
 const withoutOld=old.replace(/\/\/ Stretch rope to player[\s\S]*?ropeVec.normalize\(\)\);\n/,'')
   .replaceAll('ropeMesh.scale.set(1, 3, 1);\nropeMesh.quaternion.identity();\n','');
 assert.equal(withoutNew,withoutOld);
});
const rows=[];
for(const tier of ['high','auto','low'])test(tier+' actual source transforms retain gameplay and seat rope on animated waist',async()=>{
 const a=await makeFixture(old,tier,'base-'+tier),b=await makeFixture(next,tier,'next-'+tier);
 const acts=[['start',1],['descend',45],['swing',22],['kick',18],['return',22],['climb',25],['detach',1],['cap',1],['crawl',12],['swim',12],['eel',1],['exit',1]];
 let i=0,active=0,oldMin=Infinity,oldMax=0,newMax=0,anchorMax=0;
 for(const [action,n] of acts)for(let j=0;j<n;j++){
   const x=tick(a,tier,action,i,j===0),y=tick(b,tier,action,i,j===0);i++;
   // Crawl/swim/exit placements and the max-length boundary are explicitly isolated fixtures.
   assert.deepEqual(x.snapshot,y.snapshot);
   if(y.snapshot.rappel.active){
     active++;oldMin=Math.min(oldMin,x.measure.gap);oldMax=Math.max(oldMax,x.measure.gap);
     newMax=Math.max(newMax,y.measure.gap);anchorMax=Math.max(anchorMax,y.measure.anchorGap);
     assert.ok(x.measure.gap>.7);assert.ok(y.measure.gap<1e-6);assert.ok(y.measure.anchorGap<1e-7);
   }else{assert.equal(y.measure.length,3);if(action==='cap')assert.equal(y.snapshot.rappel.length,y.snapshot.rappel.maxLength);}
 }
 assert.ok(active>100);
 rows.push({tier,steps:i,active,oldMin,oldMax,newMax,anchorMax});
 console.log(JSON.stringify(rows.at(-1)));
});
