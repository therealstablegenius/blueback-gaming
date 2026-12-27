import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source=readFileSync(new URL('../../axiom0-casino/floor/aerospace-core.js',import.meta.url),'utf8');
const {HyperAerospaceCore}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

// Independent Hamilton product q ⊗ [0, ω]; wind (m/s) cannot become spin (rad/s).
function hamilton(a,b){
 const [w,x,y,z]=a,[v,i,j,k]=b;
 return [w*v-x*i-y*j-z*k,w*i+x*v+y*k-z*j,w*j-x*k+y*v+z*i,w*k+x*j-y*i+z*v];
}
test('zero spin is zero attitude rate in nonzero wind',()=>{
 const core=new HyperAerospaceCore();
 core.state[1]=100; core.setWind(12,-3,8);
 const out=new Float64Array(13); core._evalDerivative(core.state,out);
 for(const v of out.slice(6,10)) assert.equal(Math.abs(v),0);
 assert.ok(out.every(Number.isFinite));
});
test('nonidentity quaternion uses body angular rates, not the wind vector',()=>{
 const core=new HyperAerospaceCore();
 const q=[.5,.5,.5,.5], omega=[.2,-.35,.4];
 core.state[1]=100; core.state.set(q,6); core.state.set(omega,10);
 const rates=hamilton(q,[0,...omega]).map(v=>v*.5);
 const out=new Float64Array(13);
 for(const wind of [[0,0,0],[12,-3,8],[-9,4,-17]]){
  core.setWind(...wind); core._evalDerivative(core.state,out);
  for(let i=0;i<4;i++) assert.ok(Math.abs(out[6+i]-rates[i])<1e-14);
 }
});
test('nonzero wind and spin replay exactly and retain finite unit attitude',()=>{
 const once=()=>{
  const core=new HyperAerospaceCore(1/120);
  core.state[1]=100; core.state.set([.2,-.35,.4],10); core.setWind(12,-3,8);
  for(let i=0;i<1200;i++)core.step();
  assert.ok(core.state.every(Number.isFinite));
  assert.ok(Math.abs(Math.hypot(...core.state.slice(6,10))-1)<1e-9);
  return [...core.state];
 };
 assert.deepEqual(once(),once());
});
