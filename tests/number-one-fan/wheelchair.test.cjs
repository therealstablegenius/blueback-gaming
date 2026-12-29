// Exact existing title functions with the pinned MIT Three.js r160, executed without network.
// BASELINE_GAME, CANDIDATE_GAME and THREE_R160 can override paths.
const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const baseline=fs.readFileSync(process.env.BASELINE_GAME||'baseline/public/misfits/number-one-fan/game.js','utf8');
const candidate=fs.readFileSync(process.env.CANDIDATE_GAME||'candidate/public/misfits/number-one-fan/game.js','utf8');
const T=require(path.resolve(process.env.THREE_R160||'three-r160.min.js'));
const beforeStart=baseline.indexOf('function buildWheelchair(');
const afterStart=candidate.indexOf('// Original generic manual wheelchair.');
function scope(src,start,end,touch,dpr){
 const ctx=vm.createContext({THREE:T,navigator:{maxTouchPoints:touch},devicePixelRatio:dpr});
 vm.runInContext(src.slice(src.indexOf('const MAT ='),src.indexOf('function collide('))+'\n'+src.slice(start,end),ctx);
 return ctx;
}
const b=scope(baseline,beforeStart,baseline.indexOf('function buildStreet('),0,1);
const c=(touch,dpr)=>scope(candidate,afterStart,candidate.indexOf('function buildStreet('),touch,dpr);
const make=(ctx,x=0,z=0)=>ctx.buildWheelchair(new T.Scene(),x,z);
function meshes(o){const out=[];o.traverse(x=>{if(x.isMesh)out.push(x)});return out;}
const dims=o=>new T.Box3().setFromObject(o,true);
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol, a+' != '+b);
const tires=o=>meshes(o).filter(x=>x.geometry.type==='TorusGeometry'&&!x.name.includes('handrim'));
const triangles=o=>meshes(o).reduce((n,m)=>n+m.geometry.index.count/3,0);
test('baseline reproduces wrong axis and two tire penetration depths',()=>{
 let m=make(b);const t=tires(m);assert.equal(t.length,4);
 for(const [i,x] of t.entries()) {
   let bb=dims(x),size=bb.getSize(new T.Vector3());assert.ok(size.z < size.x*.25);
   close(bb.min.y,i%2?-.02573775:-.045, .000001);
 }
});
for (const [tier,touch,dpr] of [['high',0,2],['medium',0,1],['mobile',5,2]]) {
 test(tier+' four-wheel physical metric contact and material separation',()=>{
   const ctx=c(touch,dpr),o=make(ctx),bb=dims(o),size=bb.getSize(new T.Vector3()); assert.equal(o.userData.qualityTier,tier);
   assert.equal(tires(o).length,4);
   for(const t of tires(o)){const r=dims(t),s=r.getSize(new T.Vector3()); close(r.min.y,0); close(s.y,s.z); assert.ok(s.x<s.y*.35); close(s.y,t.name==='rear-tire'?.61:.19);}
   const seat=dims(o.getObjectByName('seat')); close(seat.max.y,.495);close(seat.max.x-seat.min.x,.46);
   for(let side of ['L','R']){const rail=dims(o.getObjectByName('seat-rail-'+side));assert.ok(rail.intersectsBox(seat));}
   assert.ok(size.x<.72&&size.y<.92&&size.z<1.06);close(bb.min.y,0);
   const rubber=o.getObjectByName('rear-wheel-L').getObjectByName('rear-tire').material;
   const steel=o.getObjectByName('rear-axle-L').material;
   assert.ok(rubber.roughness>.8&&rubber.metalness===0&&steel.metalness>.6&&steel.roughness<.6);
   assert.ok(triangles(o)<10000);console.log(tier,triangles(o),size.toArray());
 });
 test(tier+' original placement, shared resources and visual roll by forward distance',()=>{
   let ctx=c(touch,dpr),o=make(ctx,-6.2,3.4),p=make(ctx,1,2);
   assert.deepEqual(o.position.toArray(),[-6.2,0,3.4]);
   assert.ok(meshes(o).every(m=>meshes(p).some(x=>x.geometry===m.geometry&&x.material===m.material)));
   const d=.17;ctx.rollWheelchair(o,d);
   for(const w of o.children.filter(x=>x.userData.rollRadius))close(w.rotation.x,d/w.userData.rollRadius);
   assert.deepEqual(o.position.toArray(),[-6.2,0,3.4]);ctx.rollWheelchair(o,-d);
   for(const w of o.children.filter(x=>x.userData.rollRadius))close(w.rotation.x,0);
 });
}
test('quality tiers strictly reduce triangles; mesh/material reuse fixed',()=> {
 const high=triangles(make(c(0,2))),med=triangles(make(c(0,1))),mobile=triangles(make(c(5,2)));
 assert.ok(high>med&&med>mobile);
});
test('all other source bytes remain unchanged; only chair model and visual roll are modified',()=>{
 const reduced=candidate.slice(0,afterStart)+baseline.slice(beforeStart,baseline.indexOf('function buildStreet('))+candidate.slice(candidate.indexOf('function buildStreet('));
 const a=reduced.replace(' rollWheelchair(player.vehicleChair, L.chair.speed * dt);','');
 assert.equal(a,baseline);
});
