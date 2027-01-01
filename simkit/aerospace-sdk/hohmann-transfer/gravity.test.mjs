import assert from 'node:assert/strict';
import test from 'node:test';
import * as sdk from './transfer.mjs';
import {diagram} from './diagram.mjs';
const mu=4e14, near=8e6, far=16e6;
const pairs=[[near,far],[far,near],[near,near]];
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}; tolerance ${tol}`);

test('gravity points inward and agrees with independent time derivative of velocity',()=>{
  assert.equal(typeof sdk.gravityAtFraction,'function');
  let maxDerivativeError=0,maxDirectionError=0;
  for(const [ri,rf] of pairs){
    const t=sdk.circularTransfer(mu,ri,rf);
    for(let i=1;i<100;i++){
      const f=i/100,h=1e-5;
      const p=sdk.atFraction(t,f),g=sdk.gravityAtFraction(t,f);
      const v0=sdk.velocityAtFraction(t,f-h),v1=sdk.velocityAtFraction(t,f+h);
      const dt=2*h*t.coastSeconds, a=Math.hypot(g.ax,g.ay);
      const error=Math.hypot(g.ax-(v1.vx-v0.vx)/dt,g.ay-(v1.vy-v0.vy)/dt);
      maxDerivativeError=Math.max(maxDerivativeError,error);
      assert.ok(error<1e-6);
      close(a,mu/p.radius**2,1e-12);
      const dot=(g.ax*p.x+g.ay*p.y)/(a*p.radius);
      maxDirectionError=Math.max(maxDirectionError,Math.abs(dot+1));
      close(dot,-1,1e-12);
    }
    const g0=sdk.gravityAtFraction(t,0),g1=sdk.gravityAtFraction(t,1);
    close(Math.hypot(g0.ax,g0.ay),mu/ri**2,1e-12);
    close(Math.hypot(g1.ax,g1.ay),mu/rf**2,1e-12);
  }
  console.log(JSON.stringify({derivativeSamples:297,maxDerivativeError,maxDirectionError}));
});
test('visible correctly scaled gravity arrow shares spacecraft origin across all three tiers',()=>{
  let count=0,maxError=0;
  for(const [ri,rf] of pairs)for(const tier of Object.keys(sdk.TIERS))for(const f of [0,.25,.5,.75,1]){
    const t=sdk.circularTransfer(mu,ri,rf),p=sdk.atFraction(t,f),s=diagram(t,f,tier);
    const m=s.match(/id="gravity-vector" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/);
    assert.ok(m,'visible gravity line missing');
    const [,x1,y1,x2,y2]=m.map(Number);
    const k=143/Math.max(ri,rf),r=p.radius,scale=56/(mu/Math.min(ri,rf)**2);
    close(x1,200+p.x*k,.001);close(y1,162-p.y*k,.001);
    const ex=-p.x/r*mu/r**2*scale,ey=p.y/r*mu/r**2*scale;
    const error=Math.hypot(x2-x1-ex,y2-y1-ey);
    close(error,0,.0015);maxError=Math.max(maxError,error);
    assert.match(s,/Gravitational acceleration [\d.]+ metres per second squared toward the focus/);
    assert.match(s,/id="gravity-vector"[^>]+stroke-dasharray="3 2"/);
    assert.doesNotMatch(s,/NaN|Infinity/);count++;
  }
  console.log(JSON.stringify({svgStates:count,maxVectorError:maxError}));
});
test('gravity arrow stays finite in original bounded domain including tiny relative lengths',()=>{
  for(const [ri,rf] of [[1e3,1e5],[1e5,1e3],[1e8,1e10],[1e10,1e8]])for(const mu of [1e6,1e22]){
    const t=sdk.circularTransfer(mu,ri,rf);
    for(const f of [0,.5,1]){const svg=diagram(t,f,'mobile');assert.match(svg,/id="gravity-vector"/);assert.doesNotMatch(svg,/NaN|Infinity/);}
  }
});
