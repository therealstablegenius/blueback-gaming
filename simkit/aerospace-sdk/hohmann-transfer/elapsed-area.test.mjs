import test from 'node:test';
import assert from 'node:assert/strict';
import {circularTransfer,atFraction,TIERS} from './transfer.mjs';
import {diagram} from './diagram.mjs';
const cases=[[8e6,16e6],[16e6,8e6],[8e6,8e6]];
const path=s=>s.match(/<path id="elapsed-swept-area" d="M 200 162 L ([\d.-]+) ([\d.-]+) A ([\d.]+) ([\d.]+) 0 0 0 ([\d.-]+) ([\d.-]+) Z"/)?.slice(1).map(Number);
test('elapsed area has accurate endpoints and static underlying sector geometry',()=>{
  let inspected=0,maxCoordinateError=0;
  for(const [ri,rf] of cases)for(const tier of Object.keys(TIERS)){
    const t=circularTransfer(4e14,ri,rf), k=143/Math.max(ri,rf);
    const base=diagram(t,0,tier);
    assert.ok(!path(base));
    assert.match(base,/id="elapsed-area-label"[^>]*>Area swept: 0\.0%/);
    const sectors=base.match(/<g id="equal-time-sectors".*?<\/g>/)[0];
    for(const fraction of [.01,.1,.25,.49,.5,.75,.99,1]){
      const svg=diagram(t,fraction,tier),data=path(svg);
      assert.ok(data, 'missing elapsed area');
      const p=atFraction(t,fraction), a=atFraction(t,0);
      const expected=[200+a.x*k,162-a.y*k,t.a*k,t.a*Math.sqrt(1-t.e*t.e)*k,200+p.x*k,162-p.y*k];
      for(let i=0;i<6;i++){const e=Math.abs(data[i]-expected[i]);maxCoordinateError=Math.max(e,maxCoordinateError);assert.ok(e<.00051);}
      assert.equal(svg.match(/<g id="equal-time-sectors".*?<\/g>/)[0],sectors);
      assert.ok(svg.includes('Area swept: '+(fraction*100).toFixed(1)+'%'));
      assert.ok(svg.indexOf('id="elapsed-swept-area"')<svg.indexOf('<polyline'));
      inspected++;
    }
  }
  console.log({inspected,maxCoordinateError});
});
test('independent signed shoelace integral equals time fraction, including eccentric and circular coasts',()=>{
  let inspected=0,maxError=0;
  for(const [ri,rf] of cases){
    const t=circularTransfer(4e14,ri,rf),expected=Math.PI*t.a*t.a*Math.sqrt(1-t.e*t.e)/2;
    for(const fraction of [.01,.1,.25,.5,.75,.99,1]){
      const html=diagram(t,fraction);assert.ok(path(html));
      let prev=atFraction(t,0),sum=0;
      for(let j=1;j<=4096;j++){const next=atFraction(t,j*fraction/4096);sum+=prev.x*next.y-prev.y*next.x;prev=next;}
      const error=Math.abs(sum/2/expected-fraction);maxError=Math.max(error,maxError);
      assert.ok(error<2e-7);inspected++;
    }
  }
  console.log({inspected,maxError});
});
