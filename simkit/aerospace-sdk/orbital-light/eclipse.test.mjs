import test from 'node:test';
import assert from 'node:assert/strict';
import {discLightFraction as f,sceneLightFraction as g} from './eclipse.mjs';

const close=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t,`expected ${a} close to ${b} ± ${t}`);
const scene=(deg, scale=1)=>g([0,0,0],[1e7*scale,0,0],46000*scale,[1e6*scale*Math.cos(deg*Math.PI/180),1e6*scale*Math.sin(deg*Math.PI/180),0],100000*scale);
// Independently integrate vertical strip intersections of the two circles,
// using the luminous disc as the unit circle and a midpoint quadrature.
function quadrature(r,d,n=24000){
 let covered=0;
 const dx=2/n;
 for(let i=0;i<n;i++){
  const x=-1+(i+.5)*dx;
  const h=Math.sqrt(Math.max(0,1-x*x));
  const k=Math.abs(x-d)<r?Math.sqrt(Math.max(0,r*r-(x-d)**2)):0;
  covered+=2*Math.min(h,k)*dx;
 }
 return 1-covered/Math.PI;
}
test('exact clear, total, annular and equal-radius contact limits',()=>{
 close(f(.01,.015,.025),1);close(f(.01,.015,.005),0);
 close(f(.01,.005,0),.75);close(f(.01,.01,0),0);
 close(f(.01,.01,.01),1-(2*Math.PI/3-Math.sqrt(3)/2)/Math.PI);
 close(f(.01,.005,.015),1);
});
test('12,012 finite bounded monotone values across radius ratios',()=>{
 for(const ratio of [.01,.1,.5,.9,1,1.01,2,10,100,250,1000,10000]){
  let a=ratio<.1?.002:.0001,b=a*ratio,prev=-1;
  for(let j=0;j<=1000;j++){
   let v=f(a,b,(a+b)*j/1000);
   assert.ok(Number.isFinite(v)&&v>=0&&v<=1);
   assert.ok(v+2e-10>=prev);
   prev=v;
  }
  close(prev,1);
 }
});
test('independent area quadrature for 60 intersecting-disc cases',()=>{
 for(const ratio of [.2,.5,1,2,10,250]){
  const start=Math.abs(1-ratio);
  for(let j=1;j<=10;j++){
   const d=start+(1+ratio-start)*j/11;
   close(f(.001,ratio*.001,d*.001),quadrature(ratio,d),2e-5);
  }
 }
});
test('stable near tangency, clear ordering, scales and rigid rotations',()=>{
 for(const ratio of [.5,1,2,250,1000,10000]){
  const a=.0001,b=ratio*a;
  for(const e of [1e-9,1e-8,1e-7,1e-6]){
   close(f(a,b,a+b-e*a),1,1e-4);
   close(f(a,b,Math.abs(a-b)+e*a),1-Math.min(1,ratio*ratio),1e-4);
  }
 }
 close(scene(0).fraction,0);
 close(scene(10).fraction,1);
 assert.ok(scene(5.739).fraction>.49&&scene(5.739).fraction<.51);
 for(const deg of [0,5.5,5.739,6,10])for(const scale of [.001,1,1000])close(scene(deg,scale).fraction,scene(deg).fraction);
 const q=5.739*Math.PI/180;
 const a=g([0,0,0],[0,1e7,0],46000,[0,1e6*Math.cos(q),1e6*Math.sin(q)],100000);
 close(a.fraction,scene(5.739).fraction);
 const rear=g([0,0,0],[1e6,0,0],4600,[1e7,0,0],100000);
 close(rear.fraction,1);
});
test('invalid unit/domain or ambiguous geometry rejects',()=>{
 for(const args of [[0,.01,0],[.01,0,0],[.01,.01,-1],[.01,.01,4],[NaN,.01,0],[.1,.01,0],[.01,2,0],[1e-5,1,0]])assert.throws(()=>f(...args),RangeError);
 for(const args of [
  [[0,0,0],[0,0,0],1,[10,0,0],1],
  [[0,0],[100,0,0],1,[10,0,0],1],
  [[0,0,0],[1000,0,0],1,[999,0,0],2],
  [[0,0,0],[1000,0,0],1,[0,0,0],2],
  [[0,0,0],[1000,0,0],Infinity,[10,0,0],1],
 ])assert.throws(()=>g(...args),RangeError);
});
