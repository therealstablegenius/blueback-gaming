import test from 'node:test';
import assert from 'node:assert/strict';
import * as sdk from './transfer.mjs';
import {diagram} from './diagram.mjs';
const cases=[[8e6,16e6],[16e6,8e6],[8e6,8e6]];
const close=(a,b,eps)=>assert.ok(Math.abs(a-b)<eps,`${a} versus ${b}, tolerance ${eps}`);
test('classroom local velocity components match independent finite differences and angular momentum',()=>{
  assert.equal(typeof sdk.localVelocityAtFraction,'function');
  let checked=0,maxRadialError=0,maxAngleError=0,peak=0;
  for(const [ri,rf] of cases){
    const t=sdk.circularTransfer(4e14,ri,rf);
    for(let i=0;i<=100;i++){
      const f=i/100, p=sdk.atFraction(t,f), c=sdk.localVelocityAtFraction(t,f);
      const l=sdk.atFraction(t,Math.max(0,f-1e-6)), r=sdk.atFraction(t,Math.min(1,f+1e-6));
      const dr=i===0||i===100 ? 0 : (r.radius-l.radius)/(r.elapsedSeconds-l.elapsedSeconds);
      const h=Math.sqrt(t.mu*t.a*(1-t.e*t.e)), dt=h/p.radius;
      const angle=Math.atan2(dr,dt)*180/Math.PI;
      maxRadialError=Math.max(maxRadialError,Math.abs(c.radial-dr));
      maxAngleError=Math.max(maxAngleError,Math.abs(c.angleDegrees-angle));
      peak=Math.max(peak,Math.abs(c.angleDegrees));
      close(c.radial,dr,.0001);close(c.transverse,dt,1e-9);
      close(Math.hypot(c.radial,c.transverse),p.speed,1e-9);
      close(c.angleDegrees,angle,1e-6);
      close(c.tangentX*p.x+c.tangentY*p.y,0,1e-8);
      close(Math.hypot(c.tangentX,c.tangentY),1,1e-12);
      if(i===0||i===100||ri===rf)assert.equal(c.angleDegrees,0);
      else assert.equal(Math.sign(c.angleDegrees),Math.sign(rf-ri));
      checked++;
    }
  }
  console.log(JSON.stringify({checked,maxRadialError,maxAngleError,peak}));
});
test('all three diagram quality tiers show direction and signed angle without altering original vectors or sectors',()=>{
  let checked=0,guideCount=0,maxGuideError=0;
  for(const [ri,rf] of cases)for(const tier of Object.keys(sdk.TIERS)){
    const t=sdk.circularTransfer(4e14,ri,rf);
    for(const fraction of [0,.01,.25,.5,.75,.99,1]){
      const svg=diagram(t,fraction,tier);
      assert.match(svg,/id="flight-path-angle"/);
      const v=sdk.localVelocityAtFraction(t,fraction);
      const label=svg.match(/id="flight-path-angle"[^>]*>([^<]+)/)[1];
      const guide=svg.match(/id="local-tangent-guide" x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/);
      const expected=Math.abs(v.angleDegrees)<.05?0:v.angleDegrees;
      if(!expected){assert.equal(guide,null);assert.equal(label,'Path angle: 0.0°');assert.match(svg,/aria-label="Flight-path angle: 0.0° \(tangential\)"/);}
      else {
        assert.ok(guide);
        const [,x,y,ex,ey]=guide.map(Number), p=sdk.atFraction(t,fraction), k=143/Math.max(ri,rf);
        close(x,200+p.x*k,.00051);close(y,162-p.y*k,.00051);
        const error=Math.hypot(ex-x-34*v.tangentX,ey-y+34*v.tangentY);
        maxGuideError=Math.max(maxGuideError,error);assert.ok(error<.0015);
        assert.equal(label,`Path angle: ${expected>0?'+':'−'}${Math.abs(expected).toFixed(1)}°`);
        assert.ok(svg.includes(`aria-label="Flight-path angle: ${expected>0?'+':'−'}${Math.abs(expected).toFixed(1)}° (${expected>0?'outward':'inward'})"`));
        assert.ok(svg.indexOf('id="local-tangent-guide"')<svg.indexOf('id="velocity-vector"'));
        guideCount++;
      }
      assert.match(svg,/id="gravity-vector"/);assert.match(svg,/id="equal-time-sectors"/);
      assert.equal(svg.match(/<polyline points="([^"]+)"/)[1].split(' ').length,sdk.TIERS[tier]+1);
      checked++;
    }
  }
  console.log(JSON.stringify({checked,guideCount,maxGuideError}));
});
