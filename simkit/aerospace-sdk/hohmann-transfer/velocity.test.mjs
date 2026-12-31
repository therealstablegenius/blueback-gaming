import assert from 'node:assert/strict';
import test from 'node:test';
import * as sdk from './transfer.mjs';
import {diagram} from './diagram.mjs';
const {circularTransfer,atFraction,TIERS}=sdk;
const mu=4e14, near=8e6, far=16e6;
const pairs=[[near,far],[far,near],[near,near]];
function approx(a,b,eps=1e-7){assert.ok(Math.abs(a-b)<=eps*Math.max(1,Math.abs(b)),`${a} != ${b}`)}
test('velocity tangent agrees with independent central position differentiation and existing speed',()=>{
  assert.equal(typeof sdk.velocityAtFraction,'function');
  for(const [ri,rf] of pairs){
    const t=circularTransfer(mu,ri,rf);
    for(let i=1;i<100;i++){
      const fraction=i/100;
      const dt=1e-5;const a=atFraction(t,fraction-dt),b=atFraction(t,fraction+dt);
      const v=sdk.velocityAtFraction(t,fraction),p=atFraction(t,fraction);
      approx(v.vx,(b.x-a.x)/(2*dt*t.coastSeconds),5e-7);
      approx(v.vy,(b.y-a.y)/(2*dt*t.coastSeconds),5e-7);
      approx(Math.hypot(v.vx,v.vy),p.speed);
      approx(p.x*v.vy-p.y*v.vx,ri*t.ti);
    }
    const v0=sdk.velocityAtFraction(t,0),v1=sdk.velocityAtFraction(t,1);
    approx(v0.vx,0);approx(v0.vy,t.ti);approx(v1.vx,0);approx(v1.vy,-t.tf);
  }
});
test('vector is drawn at the marker and points in the physically correct screen direction at all tiers',()=>{
  for(const [ri,rf] of pairs){
    const t=circularTransfer(mu,ri,rf);
    for(const tier of Object.keys(TIERS))for(const fraction of [0,.25,.5,.75,1]){
      const s=diagram(t,fraction,tier),v=sdk.velocityAtFraction(t,fraction);
      const match=s.match(/id="velocity-vector" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/);
      assert.ok(match,'visible velocity line missing');
      const [,x1,y1,x2,y2]=match.map(Number);
      const p=atFraction(t,fraction),scale=143/Math.max(ri,rf);
      assert.ok(Math.abs(x1-(200+p.x*scale))<.001);
      assert.ok(Math.abs(y1-(162-p.y*scale))<.001);
      const k=32/Math.sqrt(mu/Math.min(ri,rf));
      assert.ok(Math.abs((x2-x1)-v.vx*k)<.0011);
      assert.ok(Math.abs((y2-y1)+v.vy*k)<.0011);
      assert.match(s,/Instantaneous velocity/);
      assert.doesNotMatch(s,/NaN|Infinity/);
    }
  }
});
