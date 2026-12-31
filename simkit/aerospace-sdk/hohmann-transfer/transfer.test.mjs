import assert from 'node:assert/strict';
import test from 'node:test';
import {circularTransfer,atFraction,sampleArc,TIERS} from './transfer.mjs';
import {diagram} from './diagram.mjs';
const mu=4e14, r1=8e6,r2=16e6;
const approx=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),`${a} != ${b}`);
test('pinned scalar expression parity across teaching interval',()=>{
  for(const ri of [8e6,9e6,2e7,3e7])for(const rf of [7e6,8e6,1.5e7,3e7]){
    const k=mu,a=(ri+rf)/2, v=Math.sqrt(k/ri), q=circularTransfer(k,ri,rf);
    approx(q.dv1,Math.sqrt(2*k/ri-k/a)-v);
    approx(q.dv2,Math.sqrt(k/rf)-Math.sqrt(2*k/rf-k/a));
    approx(q.coastSeconds,Math.PI*Math.sqrt(a**3/k));
  }
});
test('equal radius circular half-period, zero changes',()=>{const q=circularTransfer(mu,r1,r1);assert.equal(q.totalDv,0);approx(q.coastSeconds,Math.PI*Math.sqrt(r1**3/mu));for(let j=0;j<=100;j++)approx(atFraction(q,j/100).radius,r1);});
test('direction, symmetry, independent apsis angular momentum',()=>{const a=circularTransfer(mu,r1,r2),b=circularTransfer(mu,r2,r1);assert.ok(a.dv1>0&&a.dv2>0&&b.dv1<0&&b.dv2<0);approx(a.totalDv,b.totalDv);approx(a.coastSeconds,b.coastSeconds);approx(a.dv1,-b.dv2);approx(a.dv2,-b.dv1);approx(a.ri*a.ti,a.rf*a.tf);});
test('all samples satisfy focus ellipse, time equation and energy',()=>{
  let n=0;
  for(const ri of [r1,r2])for(const rf of [r1,r2]){
    const q=circularTransfer(mu,ri,rf), start=atFraction(q,0),end=atFraction(q,1);
    approx(start.x,ri);approx(end.x,-rf);approx(start.radius,ri);approx(end.radius,rf);approx(start.speed,q.ti);approx(end.speed,q.tf);let last=ri;
    for(let i=0;i<=1024;i++){const f=i/1024,p=atFraction(q,f),E=p.eccentricAnomaly;
      approx(E-q.e*Math.sin(E),Math.PI*f);approx(p.x*p.x+ p.y*p.y,p.radius*p.radius);
      approx(((p.x+q.a*q.e)/q.a)**2+(p.y/(q.a*Math.sqrt(1-q.e*q.e)))**2,1);
      approx(p.speed**2/2-mu/p.radius,-mu/(2*q.a));
      if(rf>ri)assert.ok(p.radius>=last-1e-5);else if(rf<ri)assert.ok(p.radius<=last+1e-5);
      last=p.radius;n++;
    }
  }
  assert.equal(n,4100);
});
test('equal time is not equal geometric angle for eccentric orbits',()=>{const q=circularTransfer(mu,r1,r2);assert.ok(atFraction(q,.5).eccentricAnomaly>Math.PI/2);const p=circularTransfer(mu,r2,r1);assert.ok(atFraction(p,.5).eccentricAnomaly<Math.PI/2);});
test('input domain checks',()=>{for(const bad of [null,undefined,NaN,Infinity,-1,0,'4000000'])assert.throws(()=>circularTransfer(mu,bad,r2),RangeError);assert.throws(()=>circularTransfer(mu,1e3,1e7),RangeError);for(const f of [-.01,1.01,NaN,Infinity,'0.5'])assert.throws(()=>atFraction(circularTransfer(mu,r1,r2),f),RangeError);assert.throws(()=>sampleArc(circularTransfer(mu,r1,r2),'constructor'),RangeError);});
test('tier geometry and finite safe SVG',()=>{const q=circularTransfer(mu,r1,r2);for(const [tier,n] of Object.entries(TIERS)){const arc=sampleArc(q,tier);assert.equal(arc.length,n+1);const s=diagram(q,.4,tier);assert.match(s,/viewBox="0 0 400 332"/);assert.doesNotMatch(s,/NaN|Infinity/);const path=s.match(/<polyline points="([^"]+)"/)[1];assert.equal(path.split(' ').length,n+1);}});
