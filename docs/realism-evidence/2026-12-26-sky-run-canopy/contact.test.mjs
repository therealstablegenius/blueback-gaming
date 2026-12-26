import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
const source='axiom0-casino/floor/paraglider-asset.js';
const parent='b94cec40609e96d68541e60171d65d223a67f301';
const three=pathToFileURL(resolve(process.env.THREE_MODULE||'node_modules/three/build/three.module.js')).href;
const THREE=await import(three);
assert.equal(THREE.REVISION,'170');
const base=process.env.BASELINE_ASSET?readFileSync(process.env.BASELINE_ASSET,'utf8'):execFileSync('git',['show',parent+':'+source],{encoding:'utf8'});
const candidate=readFileSync(source,'utf8');
const load=async text=>(await import('data:text/javascript;base64,'+Buffer.from(text.replace("'./three.module.js'",JSON.stringify(three))).toString('base64'))).ProceduralParagliderAsset;
const Before=await load(base),After=await load(candidate);
const output=process.env.EVIDENCE_DIR;
if(output)mkdirSync(output,{recursive:true});
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}})})};
const states=[['neutral',0,0,0,0,.05,true],['left-brake',1,0,0,100,.05,true],['right-brake',0,1,0,120,.05,true],['both-and-bar',1,1,1,200,.07,false],['asymmetric',.27,.82,.45,90,.05,false],['reduced',.4,.4,.2,55,.05,true]];
const result={};
function xyz(p,i){return new THREE.Vector3().fromBufferAttribute(p,i)}
function lookup(asset,u,v){
 const g=asset.wingGeometry,uv=g.attributes.uv,idx=g.index,half=uv.count/2;
 const px=(v+1)/2,py=u;
 // Independent UV barycentric interpolation of the actual indexed lower triangles.
 for(let t=idx.count/2;t<idx.count;t+=3){
  const a=idx.getX(t),b=idx.getX(t+1),c=idx.getX(t+2);
  assert.ok(a>=half&&b>=half&&c>=half);
  const ax=uv.getX(a),ay=uv.getY(a),bx=uv.getX(b),by=uv.getY(b),cx=uv.getX(c),cy=uv.getY(c);
  const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(Math.abs(d)<1e-12)continue;
  const A=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/d,B=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/d,C=1-A-B;
  if(Math.min(A,B,C)>=-2e-6)return {ids:[a,b,c],weights:[A,B,C]};
 }
 throw Error('No lower triangle found '+u+' '+v);
}
function exact(p,{ids,weights}){return new THREE.Vector3().addScaledVector(xyz(p,ids[0]),weights[0]).addScaledVector(xyz(p,ids[1]),weights[1]).addScaledVector(xyz(p,ids[2]),weights[2])}
function degenerate(g){const p=g.attributes.position,idx=g.index;let n=0;for(let i=0;i<idx.count;i+=3){const a=xyz(p,idx.getX(i)),b=xyz(p,idx.getX(i+1)),c=xyz(p,idx.getX(i+2));if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-18)n++;}return n;}
function measure(C,version,tier){
 const asset=new C({span:11.8,chord:2.65,cells:38,lineLength:6.7,archRadius:6.8,pod:false,detail:tier});
 const g=asset.wingGeometry;
 const anchors=asset.lineAnchors.flatMap(({anchors,geometry})=>anchors.map(({u,v},i)=>({u,v,geometry,i,ref:lookup(asset,u,v),carabiner:xyz(geometry.attributes.position,i*4)})));
 let errors=[],seams=[],deg=[];const statesOut=[];
 for(const [name,...pose] of states){
  asset.updateAeroelasticDeformation(...pose);
  const points=g.attributes.position,dist=[],gaps=[];
  for(const {geometry,i,ref,carabiner,u,v} of anchors){
   const p=geometry.attributes.position,a=xyz(p,i*4),b=xyz(p,i*4+1),c=xyz(p,i*4+2),end=xyz(p,i*4+3),target=exact(points,ref);
   const d=end.distanceTo(target);dist.push(d);gaps.push(b.distanceTo(c));assert.ok(a.distanceTo(carabiner)<1e-9);assert.ok(Number.isFinite(d));
  }
  errors.push(...dist);seams.push(...gaps);deg.push(degenerate(g));
  statesOut.push({name,maxMM:Math.max(...dist)*1000,outside1mm:dist.filter(x=>x>.001).length,degenerate:deg.at(-1)});
  if(output&&name==='left-brake') {
   const snapshot={points:Array.from(points.array),colors:Array.from(g.attributes.color.array),index:Array.from(g.index.array),lines:asset.lineAnchors.map(x=>Array.from(x.geometry.attributes.position.array)),anchors:anchors.map(({geometry,i,ref,u,v})=>({u,v,end:xyz(geometry.attributes.position,i*4+3).toArray(),target:exact(points,ref).toArray()}))};
   writeFileSync(resolve(output,version+'-'+tier+'.json'),JSON.stringify(snapshot));
  }
 }
 assert.equal(anchors.length,112);
 return {vertices:g.attributes.position.count,triangles:g.index.count/3,lines:anchors.length,segments:asset.lineAnchors.reduce((n,x)=>n+x.geometry.attributes.position.count/2,0),samples:errors.length,maxMM:Math.max(...errors)*1000,meanMM:errors.reduce((a,b)=>a+b,0)/errors.length*1000,outside1mm:errors.filter(x=>x>.001).length,maxSeamMM:Math.max(...seams)*1000,maxDegenerate:Math.max(...deg),states:statesOut};
}
for(const tier of ['high','low']){
 test(tier+' indexed cloth and line anchors: six poses, independent UV oracle',()=>{
  const before=measure(Before,'before',tier),after=measure(After,'after',tier);
  result[tier]={before,after};
  assert.ok(before.outside1mm>0);assert.ok(before.maxDegenerate>0);
  assert.equal(after.outside1mm,0);assert.ok(after.maxMM<.01);
  assert.equal(after.maxDegenerate,0);assert.equal(after.maxSeamMM,0);
  for(const n of ['vertices','triangles','segments','lines','samples'])assert.equal(after[n],before[n]);
  console.log(tier,JSON.stringify({before,after}));
 });
}
test('original upper cloth, line counts, colors, materials and reduced-motion behavior preserved',()=>{
 for(const detail of ['high','low']){
  const opt={span:11.8,chord:2.65,cells:38,lineLength:6.7,archRadius:6.8,pod:false,detail};
  const a=new Before(opt),b=new After(opt);
  const half=a.basePositions.length/2;
  assert.deepEqual(a.basePositions.slice(0,half),b.basePositions.slice(0,half));
  assert.deepEqual(a.wingGeometry.attributes.color.array,b.wingGeometry.attributes.color.array);
  assert.deepEqual(a.wingGeometry.index.array,b.wingGeometry.index.array);
  assert.equal(a.linesGroup.children.length,b.linesGroup.children.length);
  assert.equal(b.canopyGroup.children.length,1);
  assert.equal(a.canopyMaterial.type,b.canopyMaterial.type);
  assert.equal(a.canopyMaterial.roughness,b.canopyMaterial.roughness);
  assert.equal(a.canopyMaterial.metalness,b.canopyMaterial.metalness);
  assert.equal(!!a.canopyMaterial.normalMap,!!b.canopyMaterial.normalMap);
  b.updateAeroelasticDeformation(.5,.6,.3,120,.05,true);
  const before=b.wingGeometry.attributes.position.array.slice(),lines=b.lineAnchors.map(x=>x.geometry.attributes.position.array.slice());
  b.updateAeroelasticDeformation(.5,.6,.3,120,.08,true);
  assert.deepEqual(before,b.wingGeometry.attributes.position.array);
  b.lineAnchors.forEach((x,i)=>assert.deepEqual(lines[i],x.geometry.attributes.position.array));
  assert.equal(b.t,0);
 }
});
test('unchanged game integration and build allowlist',()=>{
 const game=readFileSync('axiom0-casino/floor/paramotor.js','utf8');
 const build=readFileSync('deploy/build-casino.mjs','utf8');
 assert.match(game,/new ProceduralParagliderAsset\(/);
 assert.match(game,/ud\.asset\.updateAeroelasticDeformation\(/);
 assert.match(game,/motion\.matches \|\| st\.phase !== 'fly'/);
 assert.ok(build.includes("'paraglider-asset.js'"));
});
test.after(()=>{if(output)writeFileSync(resolve(output,'metrics.json'),JSON.stringify(result,null,2));});
